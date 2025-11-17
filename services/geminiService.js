import { geminiModel, geminiConfig } from '../config/gemini.config.js';
import { buildReviewPrompt, buildConversationPrompt, parseLLMResponse } from '../utils/promptBuilder.js';
import { retryLLMOperation } from '../utils/retryHandler.js';
import { parseDiff, getAdditions } from '../utils/diffParser.js';

/**
 * Gemini LLM service
 * Analyzes code and generates review comments
 */

/**
 * Analyze code changes and identify issues
 */
export async function analyzeCode(file) {
  return retryLLMOperation(async () => {
    // Parse diff to get changes
    const changes = parseDiff(file.patch);
    const additions = getAdditions(changes);

    if (additions.length === 0) {
      console.log(`⏭️  Skipping ${file.filename} - no additions`);
      return { issues: [] };
    }

    // Build prompt
    const prompt = buildReviewPrompt(file, changes);
    
    if (!prompt) {
      return { issues: [] };
    }

    console.log(`🤖 Analyzing ${file.filename} (${additions.length} additions)...`);

    // Call Gemini API with timeout
    const timeoutPromise = new Promise((_, reject) => 
      setTimeout(() => reject(new Error('LLM timeout')), geminiConfig.timeout)
    );

    const analysisPromise = geminiModel.generateContent(prompt);

    const result = await Promise.race([analysisPromise, timeoutPromise]);
    const responseText = result.response.text();

    // Parse response
    const parsed = parseLLMResponse(responseText);
    
    console.log(`✅ Analysis complete: ${parsed.issues.length} issue(s) found`);

    return {
      issues: parsed.issues,
      changes: changes,
      additions: additions
    };
  }, `Analyze ${file.filename}`);
}

/**
 * Generate conversational response for developer replies
 */
export async function generateConversationResponse(originalComment, userReply, codeContext) {
  return retryLLMOperation(async () => {
    const prompt = buildConversationPrompt(originalComment, userReply, codeContext);

    console.log('🤖 Generating conversation response...');

    const result = await geminiModel.generateContent(prompt);
    const response = result.response.text();

    console.log('✅ Conversation response generated');
    return response.trim();
  }, 'Generate conversation response');
}

/**
 * Batch analyze multiple files
 */
export async function analyzeMultipleFiles(files, maxFileSize) {
  const results = [];
  const errors = [];

  for (const file of files) {
    try {
      // Skip large files
      if (file.changes > maxFileSize) {
        console.log(`⏭️  Skipping ${file.filename} - too large (${file.changes} lines)`);
        continue;
      }

      // Skip files without patches
      if (!file.patch) {
        console.log(`⏭️  Skipping ${file.filename} - no patch data`);
        continue;
      }

      const analysis = await analyzeCode(file);
      
      if (analysis.issues.length > 0) {
        results.push({
          file: file.filename,
          analysis
        });
      }
    } catch (error) {
      console.error(`❌ Failed to analyze ${file.filename}:`, error.message);
      errors.push({
        file: file.filename,
        error: error.message
      });
    }
  }

  return { results, errors };
}

/**
 * Generate summary comment for PR
 */
export async function generateSummary(analysisResults) {
  const totalIssues = analysisResults.reduce((sum, r) => sum + r.analysis.issues.length, 0);
  
  if (totalIssues === 0) {
    return `## ✅ Code Review Summary\n\nGreat work! No issues found in the code changes.\n\n*Powered by AI Code Review Bot*`;
  }

  const issuesBySeverity = {
    high: 0,
    medium: 0,
    low: 0
  };

  analysisResults.forEach(r => {
    r.analysis.issues.forEach(issue => {
      issuesBySeverity[issue.severity]++;
    });
  });

  return `## 🔍 Code Review Summary

**Total Issues Found:** ${totalIssues}

- 🔴 High: ${issuesBySeverity.high}
- 🟡 Medium: ${issuesBySeverity.medium}
- 🟢 Low: ${issuesBySeverity.low}

**Files Reviewed:** ${analysisResults.length}

Please review the inline comments for details.

*Powered by AI Code Review Bot*`;
}
/**
 * Analyze code or generate conversational response
 */
export async function analyzeWithGemini(input, mode = 'code') {
  const retryDelays = [2000, 4000, 8000];
  let lastError;

  for (let attempt = 0; attempt < retryDelays.length; attempt++) {
    try {
      if (attempt > 0) {
        const delay = retryDelays[attempt - 1];
        console.log(`Retry attempt ${attempt}/${retryDelays.length - 1} after ${delay}ms`);
        await new Promise(resolve => setTimeout(resolve, delay));
      }

      let prompt;
      
      if (mode === 'conversation') {
        // Conversational mode - direct prompt
        prompt = input;
      } else {
        // Code review mode - use structured prompt
        prompt = buildPrompt(input);
      }

      const result = await geminiModel.generateContent(prompt);
      const response = result.response;
      const text = response.text();

      if (mode === 'conversation') {
        // Return raw text for conversations
        return text.trim();
      } else {
        // Parse JSON for code reviews
        return parseLLMResponse(text);
      }

    } catch (error) {
      lastError = error;
      console.error(`Error (attempt ${attempt + 1}):`, error.message);
      
      if (attempt === retryDelays.length - 1) {
        throw new Error(`Gemini analysis failed after ${retryDelays.length} attempts: ${lastError.message}`);
      }
    }
  }

  throw lastError;
}

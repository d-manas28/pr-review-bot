import { getPRDetails, getPRFiles, postReviewComment, postPRComment } from './githubService.js';
import { analyzeMultipleFiles, generateSummary } from './geminiService.js';
import { isProcessed, markProcessed, logEvent } from './storageService.js';
import { parseDiff, getPositionForLine } from '../utils/diffParser.js';
import { appConfig } from '../config/app.config.js';

/**
 * Review Service - Main orchestrator
 * Coordinates the entire PR review process
 */

/**
 * Process a PR review job
 */
export async function processReview(job) {
  const { owner, repo, prNumber, installationId, action } = job;

  console.log(`\n🔍 Starting review for ${owner}/${repo}#${prNumber}`);
  console.log(`   Action: ${action}`);

  // Check if already processed
  if (await isProcessed(owner, repo, prNumber)) {
    console.log(`⏭️  PR already reviewed, skipping`);
    return;
  }

  await logEvent('review_started', { owner, repo, prNumber });

  try {
    // Step 1: Get PR details
    console.log('📥 Fetching PR details...');
    const pr = await getPRDetails(owner, repo, prNumber, installationId);
    console.log(`   Title: ${pr.title}`);
    console.log(`   Author: ${pr.user.login}`);
    console.log(`   Base: ${pr.base.ref} ← Head: ${pr.head.ref}`);

    // Step 2: Get changed files
    console.log('\n📄 Fetching changed files...');
    const files = await getPRFiles(owner, repo, prNumber, installationId);
    console.log(`   Files changed: ${files.length}`);

    // Filter files by size
    const reviewableFiles = files.filter(f => f.changes <= appConfig.maxFileSize);
    console.log(`   Reviewable files: ${reviewableFiles.length}`);

    if (reviewableFiles.length === 0) {
      await postPRComment(
        owner, 
        repo, 
        prNumber, 
        '👋 No reviewable files found. Files may be too large or have no code changes.',
        installationId
      );
      await markProcessed(owner, repo, prNumber, { status: 'no_files' });
      return;
    }

    // Step 3: Analyze files with LLM
    console.log('\n🤖 Analyzing code with Gemini...');
    const { results, errors } = await analyzeMultipleFiles(
      reviewableFiles, 
      appConfig.maxFileSize
    );

    console.log(`\n📊 Analysis Results:`);
    console.log(`   Files analyzed: ${results.length}`);
    console.log(`   Errors: ${errors.length}`);

    // Step 4: Post review comments
    if (results.length > 0) {
      console.log('\n💬 Posting review comments...');
      let commentsPosted = 0;

      for (const result of results) {
        const file = reviewableFiles.find(f => f.filename === result.file);
        
        if (!file) continue;

        for (const issue of result.analysis.issues) {
          try {
            // Get position in diff for the issue line
            const position = getPositionForLine(result.analysis.changes, issue.line);

            if (!position) {
              console.warn(`⚠️  Could not find position for line ${issue.line} in ${file.filename}`);
              continue;
            }

            // Format comment
            const comment = formatReviewComment(issue);

            // Post comment
            await postReviewComment(
              owner,
              repo,
              prNumber,
              pr.head.sha,
              file.filename,
              position,
              comment,
              installationId
            );

            commentsPosted++;

            // Brief pause to avoid rate limits
            await new Promise(resolve => setTimeout(resolve, 500));

          } catch (error) {
            console.error(`❌ Failed to post comment on ${file.filename}:${issue.line}`);
            console.error(`   Error: ${error.message}`);
          }
        }
      }

      console.log(`\n✅ Posted ${commentsPosted} review comment(s)`);

      // Step 5: Post summary comment
      console.log('\n📝 Posting summary...');
      const summary = await generateSummary(results);
      await postPRComment(owner, repo, prNumber, summary, installationId);

    } else {
      // No issues found
      console.log('\n✅ No issues found - posting success comment');
      await postPRComment(
        owner,
        repo,
        prNumber,
        `## ✅ Code Review Complete\n\nGreat work! No issues found in the code changes.\n\n*Powered by AI Code Review Bot*`,
        installationId
      );
    }

    // Mark as processed
    await markProcessed(owner, repo, prNumber, {
      status: 'completed',
      filesAnalyzed: results.length,
      issuesFound: results.reduce((sum, r) => sum + r.analysis.issues.length, 0)
    });

    await logEvent('review_completed', { 
      owner, 
      repo, 
      prNumber,
      filesAnalyzed: results.length
    });

    console.log(`\n✅ Review completed for ${owner}/${repo}#${prNumber}\n`);

  } catch (error) {
    console.error(`\n❌ Review failed for ${owner}/${repo}#${prNumber}`);
    console.error(`   Error: ${error.message}\n`);

    // Try to post error comment
    try {
      await postPRComment(
        owner,
        repo,
        prNumber,
        `## ❌ Review Failed\n\nSorry, the automated review encountered an error:\n\`\`\`\n${error.message}\n\`\`\`\n\nPlease try again or contact support.`,
        installationId
      );
    } catch (commentError) {
      console.error('Failed to post error comment:', commentError.message);
    }

    await logEvent('review_failed', { owner, repo, prNumber, error: error.message });

    throw error; // Re-throw for queue retry logic
  }
}

/**
 * Handle conversation (bonus feature)
 */
export async function handleConversation(job) {
  const { owner, repo, prNumber, commentId, installationId, userReply } = job;

  console.log(`\n💬 Handling conversation on ${owner}/${repo}#${prNumber}`);

  try {
    // Get original comment context
    const { getComment, replyToComment } = await import('./githubService.js');
    const comment = await getComment(owner, repo, commentId, installationId);

    // Generate response using Gemini
    const { generateConversationResponse } = await import('./geminiService.js');
    const response = await generateConversationResponse(
      comment.body,
      userReply,
      comment.diff_hunk || 'No code context'
    );

    // Reply to comment
    await replyToComment(owner, repo, prNumber, commentId, response, installationId);

    console.log(`✅ Conversation reply posted`);

    await logEvent('conversation_handled', { owner, repo, prNumber, commentId });

  } catch (error) {
    console.error(`❌ Conversation handling failed:`, error.message);
    throw error;
  }
}

/**
 * Format review comment with severity emoji and structure
 */
function formatReviewComment(issue) {
  const severityEmoji = {
    high: '🔴',
    medium: '🟡',
    low: '🟢'
  };

  const categoryEmoji = {
    bug: '🐛',
    security: '🔒',
    performance: '⚡',
    quality: '✨'
  };

  const emoji = severityEmoji[issue.severity] || '💡';
  const catEmoji = categoryEmoji[issue.category] || '📝';

  return `${emoji} **${issue.severity.toUpperCase()}** ${catEmoji} ${issue.category.toUpperCase()}

**Issue:** ${issue.message}

**Suggestion:** ${issue.suggestion}

---
*AI Code Review Bot*`;
}

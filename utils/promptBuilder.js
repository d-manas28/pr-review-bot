/**
 * Build prompts for LLM code review
 */

export function buildReviewPrompt(file, changes) {
  const additions = changes.filter(c => c.type === 'addition');
  
  if (additions.length === 0) {
    return null; // No additions to review
  }

  const fileExtension = file.filename.split('.').pop();
  const language = detectLanguage(fileExtension);

  const changedCode = additions
    .map(c => `Line ${c.lineNumber}: ${c.content}`)
    .join('\n');

  return `You are an expert code reviewer working as a Lead Software Engineer with over 10 Years of experience of building and reviewing codebases. Analyze the following ${language} code changes adhering to the business requirement and identify potential issues. There could be a possibility that the code is very well written and there are no issues. In that case, respond with an empty issues array.

File: ${file.filename}
Language: ${language}
Changed lines:
${changedCode}

Focus on:
1. **Bugs**: Logic errors, null pointer exceptions, edge cases
2. **Security**: SQL injection, XSS, authentication issues
3. **Performance**: Inefficient algorithms, memory leaks, unnecessary loops
4. **Code Quality**: Naming, complexity, best practices

For each issue found, respond in this JSON format:
{
  "issues": [
    {
      "line": <line_number>,
      "severity": "high" | "medium" | "low",
      "category": "bug" | "security" | "performance" | "quality",
      "message": "Brief description of the issue",
      "suggestion": "How to fix it"
    }
  ]
}

If no issues found, return: {"issues": []}

Only review the added lines (starting with +). Be concise and actionable.`;
}

/**
 * Build prompt for conversational response
 */
export function buildConversationPrompt(originalComment, userReply, codeContext) {
  return `You are a code review assistant. A developer replied to your previous review comment.

Your original comment:
"${originalComment}"

Developer's reply:
"${userReply}"

Code context:
${codeContext}

Respond helpfully:
- If they fixed the issue, acknowledge it
- If they have questions, answer them
- If they disagree, explain your reasoning
- Keep responses under 3 sentences

Your response:`;
}

/**
 * Detect programming language from file extension
 */
function detectLanguage(extension) {
  const languageMap = {
    js: 'JavaScript',
    jsx: 'React JSX',
    ts: 'TypeScript',
    tsx: 'React TSX',
    py: 'Python',
    java: 'Java',
    cpp: 'C++',
    c: 'C',
    go: 'Go',
    rs: 'Rust',
    rb: 'Ruby',
    php: 'PHP',
    cs: 'C#',
    swift: 'Swift',
    kt: 'Kotlin',
    sql: 'SQL',
    html: 'HTML',
    css: 'CSS',
    json: 'JSON',
    md: 'Markdown'
  };

  return languageMap[extension] || 'Code';
}

/**
 * Validate and sanitize LLM response
 */
export function parseLLMResponse(responseText) {
  try {
    // Extract JSON if wrapped in markdown code blocks
    // More flexible regex to handle variations
    const jsonMatch = responseText.match(/```(?:json)?\s*\n?([\s\S]*?)\n?```/);
    const jsonText = jsonMatch ? jsonMatch[1] : responseText;

    const parsed = JSON.parse(jsonText.trim());
    
    // Validate structure
    if (!parsed.issues || !Array.isArray(parsed.issues)) {
      return { issues: [] };
    }

    // Sanitize issues
    return {
      issues: parsed.issues.map(issue => ({
        line: parseInt(issue.line),
        severity: issue.severity || 'low',
        category: issue.category || 'quality',
        message: issue.message || 'No message',
        suggestion: issue.suggestion || ''
      }))
    };
  } catch (error) {
    console.error('Failed to parse LLM response:', error.message);
    return { issues: [] };  // Safe fallback
  }
}


/**
 * Parse GitHub diff/patch format
 * Returns array of changed lines with position mapping
 */

export function parseDiff(patchString) {
  if (!patchString) return [];

  const lines = patchString.split('\n');
  const changes = [];
  let currentPosition = 0;
  let newLineNumber = 0;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    
    // Parse hunk header: @@ -oldStart,oldCount +newStart,newCount @@
    if (line.startsWith('@@')) {
      const match = line.match(/^@@ -\d+,?\d* \+(\d+),?\d* @@/);
      if (match) {
        newLineNumber = parseInt(match[1]);
        currentPosition = i + 1; // Position in diff (not file line number)
      }
      continue;
    }

    currentPosition++;

    // Added line
    if (line.startsWith('+') && !line.startsWith('+++')) {
      changes.push({
        type: 'addition',
        lineNumber: newLineNumber,
        position: currentPosition,
        content: line.substring(1),
        originalLine: line
      });
      newLineNumber++;
    }
    // Removed line
    else if (line.startsWith('-') && !line.startsWith('---')) {
      changes.push({
        type: 'deletion',
        position: currentPosition,
        content: line.substring(1),
        originalLine: line
      });
    }
    // Context line (unchanged)
    else if (line.startsWith(' ')) {
      newLineNumber++;
    }
  }

  return changes;
}

/**
 * Get diff position for a specific line number
 * GitHub requires position in diff, not file line number
 */
export function getPositionForLine(changes, lineNumber) {
  const change = changes.find(c => c.lineNumber === lineNumber && c.type === 'addition');
  return change ? change.position : null;
}

/**
 * Extract context around a changed line
 */
export function getChangeContext(patchString, targetLine, contextLines = 3) {
  const lines = patchString.split('\n');
  const targetIndex = lines.findIndex(l => 
    l.startsWith('+') && l.includes(targetLine)
  );

  if (targetIndex === -1) return null;

  const start = Math.max(0, targetIndex - contextLines);
  const end = Math.min(lines.length, targetIndex + contextLines + 1);

  return lines.slice(start, end).join('\n');
}

/**
 * Filter only additions (for review focus)
 */
export function getAdditions(changes) {
  return changes.filter(c => c.type === 'addition');
}

/**
 * Get summary statistics
 */
export function getDiffStats(changes) {
  return {
    additions: changes.filter(c => c.type === 'addition').length,
    deletions: changes.filter(c => c.type === 'deletion').length,
    total: changes.length
  };
}

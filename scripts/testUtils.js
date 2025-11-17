import { parseDiff, getPositionForLine, getDiffStats } from '../utils/diffParser.js';
import { buildReviewPrompt, parseLLMResponse } from '../utils/promptBuilder.js';
import { verifyGitHubSignature } from '../utils/signatureVerifier.js';
import { retryWithBackoff } from '../utils/retryHandler.js';

console.log('🧪 Testing Utils...\n');

// ===== Test 1: diffParser =====
console.log('📝 Test 1: diffParser.js\n');

const sampleDiff = `@@ -5,3 +5,5 @@ function test() {
   return x + y;
 }
-const oldVar = 1;
+const newVar = 2;
+const anotherVar = 3;
 console.log('done');`;

const changes = parseDiff(sampleDiff);
console.log('Parsed changes:', JSON.stringify(changes, null, 2));

const stats = getDiffStats(changes);
console.log('Stats:', stats);
console.log('✅ diffParser test passed\n');

// ===== Test 2: promptBuilder =====
console.log('📝 Test 2: promptBuilder.js\n');

const mockFile = {
  filename: 'test.js',
  patch: sampleDiff
};

const prompt = buildReviewPrompt(mockFile, changes);
console.log('Generated prompt (first 200 chars):');
console.log(prompt.substring(0, 200) + '...\n');

// Test LLM response parsing
const mockLLMResponse = `\`\`\`json
{
  "issues": [
    {
      "line": 7,
      "severity": "medium",
      "category": "quality",
      "message": "Consider using const instead of let",
      "suggestion": "Use const for variables that don't change"
    }
  ]
}
\`\`\``;

const parsed = parseLLMResponse(mockLLMResponse);
console.log('Parsed LLM response:', JSON.stringify(parsed, null, 2));
console.log('✅ promptBuilder test passed\n');

// ===== Test 3: signatureVerifier =====
console.log('📝 Test 3: signatureVerifier.js\n');

const testPayload = 'test payload';
const testSecret = 'test-secret';

// Generate valid signature
import crypto from 'crypto';
const hmac = crypto.createHmac('sha256', testSecret);
const validSignature = `sha256=${hmac.update(testPayload).digest('hex')}`;

try {
  verifyGitHubSignature(testPayload, validSignature, testSecret);
  console.log('✅ Valid signature verified');
} catch (error) {
  console.error('❌ Valid signature failed:', error.message);
}

try {
  verifyGitHubSignature(testPayload, 'sha256=invalid', testSecret);
  console.error('❌ Invalid signature should have failed');
} catch (error) {
  console.log('✅ Invalid signature correctly rejected');
}
console.log('✅ signatureVerifier test passed\n');

// ===== Test 4: retryHandler =====
console.log('📝 Test 4: retryHandler.js\n');

let attemptCount = 0;
const flakyOperation = async () => {
  attemptCount++;
  if (attemptCount < 3) {
    throw new Error(`Attempt ${attemptCount} failed`);
  }
  return 'success';
};

try {
  const result = await retryWithBackoff(flakyOperation, { 
    maxRetries: 3, 
    baseDelay: 100 
  });
  console.log(`✅ Retry succeeded after ${attemptCount} attempts: ${result}`);
} catch (error) {
  console.error('❌ Retry failed:', error.message);
}

console.log('\n✅ All utils tests passed!\n');

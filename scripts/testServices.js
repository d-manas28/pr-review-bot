import 'dotenv/config';
import { validateEnv } from '../utils/validateEnv.js';

validateEnv();

console.log('🧪 Testing Services Integration...\n');

// ===== Test 1: Storage Service =====
console.log('📝 Test 1: Storage Service\n');

import { markProcessed, isProcessed, logEvent, clearProcessed } from '../services/storageService.js';

await clearProcessed();

const testOwner = 'test-owner';
const testRepo = 'test-repo';
const testPR = 123;

console.log('Testing markProcessed...');
await markProcessed(testOwner, testRepo, testPR, { test: true });

console.log('Testing isProcessed...');
const processed = await isProcessed(testOwner, testRepo, testPR);
console.log(`Is processed: ${processed}`);

if (!processed) {
  console.error('❌ Storage test failed - PR should be marked as processed');
  process.exit(1);
}

console.log('Testing logEvent...');
await logEvent('test_event', { message: 'Test log' });

console.log('✅ Storage service test passed\n');

// ===== Test 2: GitHub Service =====
console.log('📝 Test 2: GitHub Service\n');

import { app } from '../config/github.config.js';
import { getPRDetails, getPRFiles, checkRateLimit } from '../services/githubService.js';

try {
  // Get installations
   const response = await app.octokit.request('GET /app/installations');
   const installations = response.data;
  
  if (installations.length === 0) {
    console.error('❌ No installations found. Install the GitHub App on a repository first.');
    process.exit(1);
  }

  const installationId = installations[0].id;
  console.log(`✅ Found installation ID: ${installationId}\n`);

  // Check rate limit
  console.log('Testing checkRateLimit...');
  await checkRateLimit(installationId);

  console.log('\n⚠️  GitHub Service needs a real PR to test fully');
  console.log('   To test: Create a PR in your repo and run:');
  console.log('   node scripts/testServices.js --pr <PR_NUMBER>\n');

  console.log('✅ GitHub service basic test passed\n');

} catch (error) {
  console.error('❌ GitHub service test failed:', error.message);
  process.exit(1);
}

// ===== Test 3: Gemini Service =====
console.log('📝 Test 3: Gemini Service\n');

import { analyzeCode } from '../services/geminiService.js';

const mockFile = {
  filename: 'test.js',
  changes: 5,
  patch: `@@ -1,3 +1,4 @@
 function test() {
-  var x = 1;
+  let x = 1;
+  console.log(x);
   return x;
 }`
};

console.log('Testing analyzeCode...');
try {
  const result = await analyzeCode(mockFile);
  console.log(`Analysis result:`, JSON.stringify(result, null, 2));
  console.log('✅ Gemini service test passed\n');
} catch (error) {
  console.error('❌ Gemini service test failed:', error.message);
  process.exit(1);
}

// ===== Test 4: Queue Service =====
console.log('📝 Test 4: Queue Service\n');

import { addJob, getQueueStatus, clearQueue } from '../services/queueService.js';

clearQueue();

const testJob = {
  owner: testOwner,
  repo: testRepo,
  prNumber: testPR,
  installationId: 12345,
  action: 'opened'
};

console.log('Testing addJob...');
const added = addJob(testJob);
console.log(`Job added: ${added}`);

const status = getQueueStatus();
console.log(`Queue status:`, status);

if (status.queueSize !== 1) {
  console.error('❌ Queue test failed - queue size should be 1');
  process.exit(1);
}

console.log('✅ Queue service test passed\n');

// ===== Test 5: Review Service (mock) =====
console.log('📝 Test 5: Review Service\n');

console.log('⚠️  Review service requires a real PR to test');
console.log('   It will be tested in end-to-end testing\n');

console.log('✅ All service tests completed!\n');

console.log('📋 Summary:');
console.log('   ✅ Storage Service - Working');
console.log('   ✅ GitHub Service - Basic checks passed');
console.log('   ✅ Gemini Service - Working');
console.log('   ✅ Queue Service - Working');
console.log('   ⏭️  Review Service - Needs E2E test\n');

console.log('🎯 Next Steps:');
console.log('   1. Complete webhookController');
console.log('   2. Create a test PR in your repository');
console.log('   3. Trigger webhook to test full flow\n');

process.exit(0);

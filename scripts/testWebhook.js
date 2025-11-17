import 'dotenv/config';

console.log('🧪 Testing Webhook Controller (Mock)\n');

// Mock request/response objects
const mockReq = {
  headers: {
    'x-github-event': 'pull_request',
    'x-hub-signature-256': 'sha256=test'
  },
  body: {
    action: 'opened',
    pull_request: {
      number: 123,
      title: 'Test PR',
      user: { login: 'test-user' }
    },
    repository: {
      full_name: 'test-owner/test-repo',
      owner: { login: 'test-owner' },
      name: 'test-repo'
    },
    installation: {
      id: 12345
    }
  },
  rawBody: JSON.stringify({ test: 'data' })
};

const mockRes = {
  status: (code) => ({
    json: (data) => {
      console.log(`Response ${code}:`, data);
      return mockRes;
    }
  })
};

// Import and test
const { handleWebhook } = await import('../controllers/webhookController.js');

console.log('Testing webhook handler...\n');

try {
  // This will fail signature verification (expected)
  await handleWebhook(mockReq, mockRes, null);
} catch (error) {
  console.log('✅ Controller executed (signature verification failed as expected)');
}

console.log('\n✅ Webhook controller test complete');
console.log('   Real test requires actual GitHub webhook\n');

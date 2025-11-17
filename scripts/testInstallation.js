import 'dotenv/config';
import { getOctokitForInstallation } from '../config/github.config.js';

console.log('🔍 Testing Updated GitHub Config...\n');

const installationId = 95160460;

try {
  console.log(`🔐 Getting Octokit for installation ${installationId}...`);
  
  const octokit = await getOctokitForInstallation(installationId);
  
  console.log('✅ Octokit created');
  console.log(`Has .rest property: ${!!octokit.rest}`);
  console.log(`Has .rest.pulls: ${!!octokit.rest?.pulls}`);
  
  // Test actual PR fetch with full response logging
  console.log('\n📡 Testing PR fetch...');
  
  const response = await octokit.rest.pulls.get({
    owner: 'd-manas28',
    repo: 'pr-review-bot',
    pull_number: 1
  });
  
  console.log('Response status:', response.status);
  console.log('Response data exists:', !!response.data);
  console.log('Response data keys:', Object.keys(response.data || {}));
  
  if (response.data) {
    console.log(`✅ Successfully fetched PR: ${response.data.title}`);
    console.log(`   State: ${response.data.state}`);
    console.log(`   Author: ${response.data.user.login}`);
  } else {
    console.log('❌ Response has no data property');
    console.log('Full response:', JSON.stringify(response, null, 2));
  }
  
  console.log('\n✅ All tests passed!');
  
} catch (error) {
  console.error('❌ Test failed:', error.message);
  console.error('Error status:', error.status);
  if (error.response) {
    console.error('Response status:', error.response.status);
    console.error('Response ', error.response.data);
  }
  console.error('Full error:', error);
}

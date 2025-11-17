import 'dotenv/config';
import { app, getOctokitForInstallation } from '../config/github.config.js';

async function testGitHubAuth() {
  console.log('🔐 Testing GitHub App authentication...\n');

  try {
    // Test 1: Generate JWT (authenticate as app)
    const response1 = await app.octokit.request('GET /app');
    console.log('✅ GitHub App JWT generated successfully.\n Printing response', response1);

    const appInfo = response1.data;  // ← Fix: use .data
    
    console.log(`✅ Authenticated as GitHub App: ${appInfo.name}`);
    console.log(`   App ID: ${appInfo.id}`);
    console.log(`   Slug: ${appInfo.slug}\n`);

    // Test 2: List installations
    const response2 = await app.octokit.request('GET /app/installations');
    const installations = response2.data;  // ← Fix: use .data
    
    console.log(`✅ Found ${installations.length} installation(s):\n`);
    
    installations.forEach(inst => {
      console.log(`   - Installation ID: ${inst.id}`);
      console.log(`     Account: ${inst.account.login}`);
      console.log(`     Type: ${inst.account.type}\n`);
    });

    // Test 3: Get installation token
    if (installations.length > 0) {
      const installationId = installations[0].id;
      const octokit = await getOctokitForInstallation(installationId);
      
      const response3 = await octokit.request('GET /installation/repositories');
      const repos = response3.data;  // ← Fix: use .data
      
      console.log(`✅ Accessible repositories (${repos.total_count}):\n`);
      
      repos.repositories.slice(0, 5).forEach(repo => {
        console.log(`   - ${repo.full_name}`);
      });
    }

    console.log('\n✅ All GitHub authentication tests passed!\n');
  } catch (error) {
    console.error('❌ GitHub authentication failed:');
    console.error(`   ${error.message}\n`);
    if (error.status) {
      console.error(`   Status: ${error.status}`);
    }
    if (error.response?.data) {
      console.error(`   Response: ${JSON.stringify(error.response.data, null, 2)}`);
    }
    process.exit(1);
  }
}

testGitHubAuth();

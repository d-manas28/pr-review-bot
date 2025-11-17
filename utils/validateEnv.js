import assert from 'assert';
import fs from 'fs';

export function validateEnv() {
  console.log('🔍 Validating environment variables...\n');

  const required = [
    'GITHUB_APP_ID',
    'GITHUB_PRIVATE_KEY_PATH',
    'GITHUB_WEBHOOK_SECRET',
    'GEMINI_API_KEY'
  ];

  const errors = [];

  // Check required variables
  required.forEach(key => {
    if (!process.env[key]) {
      errors.push(`❌ Missing: ${key}`);
    } else {
      console.log(`✅ ${key}: Set`);
    }
  });

  // Validate private key file exists
  if (process.env.GITHUB_PRIVATE_KEY_PATH) {
    if (!fs.existsSync(process.env.GITHUB_PRIVATE_KEY_PATH)) {
      errors.push(`❌ Private key file not found: ${process.env.GITHUB_PRIVATE_KEY_PATH}`);
    } else {
      console.log(`✅ Private key file: Found`);
    }
  }

  // Optional but warn if missing
  const optional = ['GITHUB_OWNER', 'GITHUB_REPO', 'PORT'];
  optional.forEach(key => {
    if (!process.env[key]) {
      console.log(`⚠️  Optional: ${key} not set (using defaults)`);
    }
  });

  if (errors.length > 0) {
    console.error('\n❌ Environment validation failed:\n');
    errors.forEach(err => console.error(err));
    console.error('\nCheck your .env file and try again.\n');
    process.exit(1);
  }

  console.log('\n✅ All required environment variables validated!\n');
}

import { App } from '@octokit/app';
import { Octokit } from '@octokit/rest';
import { createAppAuth } from '@octokit/auth-app';
import fs from 'fs';

// Load private key from file
const privateKey = fs.readFileSync(
  process.env.GITHUB_PRIVATE_KEY_PATH,
  'utf-8'
);

// Create GitHub App instance (for webhook handling)
export const app = new App({
  appId: process.env.GITHUB_APP_ID,
  privateKey: privateKey,
  webhooks: {
    secret: process.env.GITHUB_WEBHOOK_SECRET
  },
  Octokit: Octokit  // ← Important: use @octokit/rest
});

/**
 * Get authenticated Octokit instance for installation
 * Returns Octokit with .rest API
 */
export async function getOctokitForInstallation(installationId) {
  const octokit = new Octokit({
    authStrategy: createAppAuth,
    auth: {
      appId: process.env.GITHUB_APP_ID,
      privateKey: privateKey,
      installationId: installationId
    }
  });
  
  return octokit;
}

// Export config values
export const githubConfig = {
  appId: process.env.GITHUB_APP_ID,
  webhookSecret: process.env.GITHUB_WEBHOOK_SECRET
};

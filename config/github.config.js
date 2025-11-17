import { App } from '@octokit/app';
import { Octokit } from '@octokit/rest';
import fs from 'fs';

// Load private key from file
const privateKey = fs.readFileSync(
  process.env.GITHUB_PRIVATE_KEY_PATH,
  'utf-8'
);

// Create GitHub App instance
export const app = new App({
  appId: process.env.GITHUB_APP_ID,
  privateKey: privateKey,
  webhooks: {
    secret: process.env.GITHUB_WEBHOOK_SECRET
  }
});

// Get authenticated Octokit instance for installation
export async function getOctokitForInstallation(installationId) {
  return await app.getInstallationOctokit(installationId);
}

// Export config values
export const githubConfig = {
  appId: process.env.GITHUB_APP_ID,
  webhookSecret: process.env.GITHUB_WEBHOOK_SECRET,
  owner: process.env.GITHUB_OWNER,
  repo: process.env.GITHUB_REPO
};

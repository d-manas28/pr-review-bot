import { app, getOctokitForInstallation } from '../config/github.config.js';
import { retryGitHubOperation } from '../utils/retryHandler.js';

/**
 * GitHub API service
 * Handles all interactions with GitHub
 */

let octokitCache = null;

/**
 * Get authenticated Octokit instance
 */
async function getOctokit(installationId) {
    if (!octokitCache) {
        octokitCache = await getOctokitForInstallation(installationId);
    }
    return octokitCache;
}

/**
 * Get PR details
 */
export async function getPRDetails(owner, repo, prNumber, installationId) {
    return retryGitHubOperation(async () => {
        const octokit = await getOctokit(installationId);
        const { data } = await octokit.rest.pulls.get({
            owner,
            repo,
            pull_number: prNumber
        });
        return data;
    }, 'Get PR details');
}

/**
 * Get PR files with diffs
 */
export async function getPRFiles(owner, repo, prNumber, installationId) {
    return retryGitHubOperation(async () => {
        const octokit = await getOctokit(installationId);
        const { data } = await octokit.rest.pulls.listFiles({
            owner,
            repo,
            pull_number: prNumber
        });
        return data;
    }, 'Get PR files');
}

/**
 * Post review comment on specific line
 */
export async function postReviewComment(
    owner,
    repo,
    prNumber,
    commitId,
    path,
    position,
    body,
    installationId
) {
    return retryGitHubOperation(async () => {
        const octokit = await getOctokit(installationId);
        const { data } = await octokit.rest.pulls.createReviewComment({
            owner,
            repo,
            pull_number: prNumber,
            commit_id: commitId,
            path,
            position,
            body
        });
        console.log(`✅ Posted comment on ${path}:${position}`);
        return data;
    }, 'Post review comment');
}

/**
 * Post general PR comment (not line-specific)
 */
export async function postPRComment(owner, repo, prNumber, body, installationId) {
    return retryGitHubOperation(async () => {
        const octokit = await getOctokit(installationId);
        const { data } = await octokit.rest.issues.createComment({
            owner,
            repo,
            issue_number: prNumber,
            body
        });
        console.log(`✅ Posted general comment on PR #${prNumber}`);
        return data;
    }, 'Post PR comment');
}

/**
 * Get comment details (for conversation feature)
 */
export async function getComment(owner, repo, commentId, installationId) {
    return retryGitHubOperation(async () => {
        const octokit = await getOctokit(installationId);
        const { data } = await octokit.rest.pulls.getReviewComment({
            owner,
            repo,
            comment_id: commentId
        });
        return data;
    }, 'Get comment');
}

/**
 * Reply to review comment
 */
export async function replyToComment(
    owner,
    repo,
    prNumber,
    commentId,
    body,
    installationId
) {
    return retryGitHubOperation(async () => {
        const octokit = await getOctokit(installationId);
        const { data } = await octokit.rest.pulls.createReplyForReviewComment({
            owner,
            repo,
            pull_number: prNumber,
            comment_id: commentId,
            body
        });
        console.log(`✅ Replied to comment ${commentId}`);
        return data;
    }, 'Reply to comment');
}

/**
 * Check rate limit status
 */
export async function checkRateLimit(installationId) {
  const octokit = await getOctokit(installationId);
  
  // Use direct request() instead of rest.rateLimit.get()
  const { data } = await octokit.request('GET /rate_limit');
  
  const rateData = data.resources?.core || data.rate;
  
  if (!rateData) {
    console.error('⚠️  Could not retrieve rate limit data');
    return null;
  }
  
  const { remaining, limit, reset } = rateData;
  const resetDate = new Date(reset * 1000);
  
  console.log(`📊 GitHub Rate Limit: ${remaining}/${limit} (resets at ${resetDate.toLocaleTimeString()})`);
  
  if (remaining < 100) {
    console.warn('⚠️  GitHub rate limit running low!');
  }
  
  return { remaining, limit, reset: resetDate };
}

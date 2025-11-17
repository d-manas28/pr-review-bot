import { verifyGitHubSignature } from '../utils/signatureVerifier.js';
import { addJob } from '../services/queueService.js';
import { isProcessed, logEvent } from '../services/storageService.js';
import { githubConfig } from '../config/github.config.js';

/**
 * Webhook Controller
 * Handles incoming GitHub webhook events
 */

/**
 * Main webhook handler
 */
export async function handleWebhook(req, res, webhooks) {
  const signature = req.headers['x-hub-signature-256'];
  const event = req.headers['x-github-event'];
  const payload = req.body;

  console.log(`\n📨 Webhook received: ${event}`);

  try {
    // Step 1: Verify webhook signature
    verifyGitHubSignature(
      req.rawBody,
      signature,
      githubConfig.webhookSecret
    );

    // Step 2: Log event
    await logEvent('webhook_received', {
      event,
      action: payload.action,
      repository: payload.repository?.full_name
    });

    // Step 3: Route based on event type
    switch (event) {
      case 'pull_request':
        await handlePullRequest(payload);
        break;

      case 'pull_request_review_comment':
        await handleReviewComment(payload);
        break;

      case 'ping':
        console.log('✅ Webhook ping received');
        return res.status(200).json({ message: 'Pong! Webhook configured correctly.' });

      default:
        console.log(`⏭️  Ignoring event: ${event}`);
        return res.status(200).json({ message: 'Event not supported' });
    }

    res.status(200).json({ message: 'Webhook processed successfully' });

  } catch (error) {
    console.error('❌ Webhook processing failed:', error.message);
    
    // Don't expose internal errors to GitHub
    return res.status(500).json({ error: 'Internal server error' });
  }
}

/**
 * Handle pull_request events
 */
async function handlePullRequest(payload) {
  const { action, pull_request, repository, installation } = payload;

  console.log(`   Action: ${action}`);
  console.log(`   PR #${pull_request.number}: ${pull_request.title}`);
  console.log(`   Repository: ${repository.full_name}`);

  // Only process opened, reopened, and synchronize (new commits)
  const supportedActions = ['opened', 'reopened', 'synchronize'];
  
  if (!supportedActions.includes(action)) {
    console.log(`⏭️  Skipping action: ${action}`);
    return;
  }

  // Add job to queue
  const job = {
    type: 'review',
    owner: repository.owner.login,
    repo: repository.name,
    prNumber: pull_request.number,
    installationId: installation.id,
    action: action,
    prTitle: pull_request.title,
    prAuthor: pull_request.user.login,
    timestamp: new Date().toISOString()
  };

  const added = addJob(job);
  
  if (added) {
    console.log(`✅ PR review job queued for #${pull_request.number}`);
  } else {
    console.log(`⏭️  PR #${pull_request.number} already queued`);
  }
}

/**
 * Handle pull_request_review_comment events (bonus feature)
 */
/**
 * Handle pull_request_review_comment events (conversation feature)
 */
/**
 * Handle pull_request_review_comment events (conversation feature)
 */
async function handleReviewComment(payload) {
  const { action, comment, pull_request, repository, installation } = payload;

  console.log(`   Action: ${action}`);
  console.log(`   Comment on PR #${pull_request.number}`);

  // Only process replies to bot comments
  if (action !== 'created') {
    console.log(`⏭️  Skipping comment action: ${action}`);
    return;
  }

  // Check if comment is a reply to existing comment
  if (!comment.in_reply_to_id) {
    console.log(`⏭️  Not a reply to existing comment`);
    return;
  }

  // FIX: Ignore bot's own comments (prevent infinite loop)
  const botUsername = `${repository.name.toLowerCase()}-pr-review-bot`;
  if (comment.user.login === botUsername || comment.user.type === 'Bot') {
    console.log(`⏭️  Ignoring bot's own comment`);
    return;
  }

  console.log(`💬 User replied to review comment - conversation feature`);
  console.log(`   User: ${comment.user.login}`);

  // Add conversation job to queue
  const job = {
    type: 'conversation',
    owner: repository.owner.login,
    repo: repository.name,
    prNumber: pull_request.number,
    commentId: comment.in_reply_to_id,  // The comment being replied to
    userReply: comment.body,
    installationId: installation.id,
    timestamp: new Date().toISOString(),
    key: `${repository.owner.login}/${repository.name}#${pull_request.number}:${comment.id}`
  };

  addJob(job);
  console.log(`✅ Conversation job queued for comment ${comment.id}`);
}


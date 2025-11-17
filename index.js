import 'dotenv/config';
import { validateEnv } from './utils/validateEnv.js';

validateEnv();

import express from 'express';
import { Webhooks } from '@octokit/webhooks';
import { requestLogger, debugLogger } from './middleware/logger.js';
import { notFoundHandler, globalErrorHandler, asyncHandler } from './middleware/errorHandler.js';
import { handleWebhook } from './controllers/webhookController.js';
import { startWorker, getQueueStatus } from './services/queueService.js';

const app = express();
const PORT = process.env.PORT || 3000;

const webhooks = new Webhooks({
  secret: process.env.GITHUB_WEBHOOK_SECRET
});

// Apply logging middleware to all routes
app.use(requestLogger);
if (process.env.DEBUG === 'true') {
  app.use(debugLogger);
}

// Health check
app.get('/health', (req, res) => {
  res.status(200).json({ 
    status: 'ok', 
    message: 'PR Review Bot is running',
    timestamp: new Date().toISOString()
  });
});

// Queue status endpoint (for monitoring)
app.get('/status', (req, res) => {
  const queueStatus = getQueueStatus();
  res.status(200).json({
    status: 'running',
    queue: queueStatus,
    timestamp: new Date().toISOString()
  });
});

// Webhook endpoint with async error handling
app.post(
  '/webhook',
  express.json({ 
    verify: (req, res, buf) => {
      req.rawBody = buf.toString('utf8');
    }
  }),
  asyncHandler(async (req, res) => {
    await handleWebhook(req, res, webhooks);
  })
);

// 404 handler (must be after all routes)
app.use(notFoundHandler);

// Global error handler (must be last)
app.use(globalErrorHandler);

// Start server
const server = app.listen(PORT, () => {
  console.log(`🚀 PR Review Bot running on port ${PORT}`);
  console.log(`📍 Webhook endpoint: http://localhost:${PORT}/webhook`);
  console.log(`💚 Health check: http://localhost:${PORT}/health`);
  console.log(`📊 Queue status: http://localhost:${PORT}/status`);
  
  startWorker();
  console.log('⚙️  Queue worker started\n');
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('\nSIGTERM received, shutting down gracefully...');
  server.close(() => {
    console.log('Server closed');
    process.exit(0);
  });
});

process.on('SIGINT', () => {
  console.log('\nSIGINT received, shutting down gracefully...');
  server.close(() => {
    console.log('Server closed');
    process.exit(0);
  });
});

export default app;

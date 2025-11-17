import fs from 'fs/promises';
import { appConfig } from '../config/app.config.js';

/**
 * Simple JSON-based storage for event logs and tracking
 */

// Ensure data directory exists
async function ensureDataDir() {
  try {
    await fs.access(appConfig.dataDir);
  } catch {
    await fs.mkdir(appConfig.dataDir, { recursive: true });
  }
}

// Initialize storage files
async function initializeFile(filePath, defaultContent = '[]') {
  try {
    await fs.access(filePath);
  } catch {
    await fs.writeFile(filePath, defaultContent, 'utf8');
  }
}

// Read JSON file
async function readJSON(filePath) {
  try {
    const content = await fs.readFile(filePath, 'utf8');
    return JSON.parse(content);
  } catch (error) {
    console.error(`Error reading ${filePath}:`, error.message);
    return [];
  }
}

// Write JSON file
async function writeJSON(filePath, data) {
  try {
    await fs.writeFile(filePath, JSON.stringify(data, null, 2), 'utf8');
  } catch (error) {
    console.error(`Error writing ${filePath}:`, error.message);
  }
}

/**
 * Check if PR has been processed
 */
export async function isProcessed(owner, repo, prNumber) {
  await ensureDataDir();
  await initializeFile(appConfig.processedPRsFile);
  
  const processed = await readJSON(appConfig.processedPRsFile);
  const key = `${owner}/${repo}#${prNumber}`;
  
  return processed.some(pr => pr.key === key);
}

/**
 * Mark PR as processed
 */
export async function markProcessed(owner, repo, prNumber, metadata = {}) {
  await ensureDataDir();
  await initializeFile(appConfig.processedPRsFile);
  
  const processed = await readJSON(appConfig.processedPRsFile);
  const key = `${owner}/${repo}#${prNumber}`;
  
  processed.push({
    key,
    owner,
    repo,
    prNumber,
    timestamp: new Date().toISOString(),
    ...metadata
  });
  
  await writeJSON(appConfig.processedPRsFile, processed);
  console.log(`✅ Marked as processed: ${key}`);
}

/**
 * Log an event
 */
export async function logEvent(type, data) {
  await ensureDataDir();
  await initializeFile(appConfig.eventLogsFile);
  
  const logs = await readJSON(appConfig.eventLogsFile);
  
  logs.push({
    type,
    timestamp: new Date().toISOString(),
    data
  });
  
  // Keep only last 1000 events
  if (logs.length > 1000) {
    logs.shift();
  }
  
  await writeJSON(appConfig.eventLogsFile, logs);
}

/**
 * Store failed job for retry
 */
export async function storeFailedJob(job, error) {
  await ensureDataDir();
  await initializeFile(appConfig.failedJobsFile);
  
  const failed = await readJSON(appConfig.failedJobsFile);
  
  failed.push({
    job,
    error: error.message,
    timestamp: new Date().toISOString(),
    retryCount: job.retryCount || 0
  });
  
  await writeJSON(appConfig.failedJobsFile, failed);
  console.error(`❌ Stored failed job: ${job.prNumber}`);
}

/**
 * Get recent events
 */
export async function getRecentEvents(limit = 50) {
  await initializeFile(appConfig.eventLogsFile);
  const logs = await readJSON(appConfig.eventLogsFile);
  return logs.slice(-limit);
}

/**
 * Clear processed PRs (for testing)
 */
export async function clearProcessed() {
  await writeJSON(appConfig.processedPRsFile, []);
  console.log('🧹 Cleared processed PRs');
}

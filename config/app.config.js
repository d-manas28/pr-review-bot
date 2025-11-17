export const appConfig = {
  port: process.env.PORT || 3000,
  nodeEnv: process.env.NODE_ENV || 'development',
  
  // Processing limits
  maxFileSize: parseInt(process.env.MAX_FILE_SIZE) || 500,
  maxRetries: parseInt(process.env.MAX_RETRIES) || 3,
  workerDelayMs: parseInt(process.env.WORKER_DELAY_MS) || 1000,
  llmTimeoutMs: parseInt(process.env.LLM_TIMEOUT_MS) || 15000,
  
  // Storage paths
  dataDir: './data',
  processedPRsFile: './data/processed_prs.json',
  eventLogsFile: './data/event_logs.json',
  failedJobsFile: './data/failed_jobs.json'
};

/**
 * Retry with exponential backoff
 * Handles transient failures (network, rate limits, etc.)
 */

/**
 * Sleep for specified milliseconds
 */
function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

/**
 * Calculate delay with exponential backoff and jitter
 */
function calculateDelay(attempt, baseDelay = 1000, maxDelay = 30000) {
  // Exponential: delay = baseDelay * 2^attempt
  const exponentialDelay = baseDelay * Math.pow(2, attempt);
  
  // Add jitter (randomness) to prevent thundering herd
  const jitter = Math.random() * 1000;
  
  // Cap at maxDelay
  return Math.min(exponentialDelay + jitter, maxDelay);
}

/**
 * Retry an async operation with exponential backoff
 * 
 * @param {Function} operation - Async function to retry
 * @param {Object} options - Retry configuration
 * @returns {Promise} - Result of successful operation
 */
export async function retryWithBackoff(operation, options = {}) {
  const {
    maxRetries = 3,
    baseDelay = 1000,
    maxDelay = 30000,
    onRetry = null,
    shouldRetry = (error) => true
  } = options;

  let lastError;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      // Attempt the operation
      return await operation();
    } catch (error) {
      lastError = error;

      // Check if we should retry this error
      if (!shouldRetry(error)) {
        throw error;
      }

      // If last attempt, throw error
      if (attempt === maxRetries) {
        console.error(`Max retries (${maxRetries}) reached for operation`);
        throw error;
      }

      // Calculate delay
      const delay = calculateDelay(attempt, baseDelay, maxDelay);

      console.log(`Retry attempt ${attempt + 1}/${maxRetries} after ${Math.round(delay)}ms`);
      console.log(`Error: ${error.message}`);

      // Call retry callback if provided
      if (onRetry) {
        await onRetry(attempt, error, delay);
      }

      // Wait before next retry
      await sleep(delay);
    }
  }

  throw lastError;
}

/**
 * Retry specifically for GitHub API rate limits
 */
export async function retryGitHubOperation(operation, context = 'GitHub operation') {
  return retryWithBackoff(operation, {
    maxRetries: 3,
    baseDelay: 2000,
    shouldRetry: (error) => {
      // Retry on rate limits and server errors
      if (error.status === 403 && error.message?.includes('rate limit')) {
        console.log('GitHub rate limit hit, retrying...');
        return true;
      }
      if (error.status >= 500) {
        console.log('GitHub server error, retrying...');
        return true;
      }
      return false;
    },
    onRetry: (attempt, error, delay) => {
      console.log(`${context}: Retry ${attempt + 1} after ${Math.round(delay)}ms`);
    }
  });
}

/**
 * Retry specifically for LLM API calls
 */
export async function retryLLMOperation(operation, context = 'LLM operation') {
  return retryWithBackoff(operation, {
    maxRetries: 2, // Less retries for LLM (costs tokens)
    baseDelay: 3000,
    maxDelay: 15000,
    shouldRetry: (error) => {
      // Retry on timeouts and server errors
      if (error.message?.includes('timeout')) {
        return true;
      }
      if (error.message?.includes('503') || error.message?.includes('429')) {
        return true;
      }
      return false;
    },
    onRetry: (attempt, error) => {
      console.log(`${context}: Retry ${attempt + 1}`);
    }
  });
}

/**
 * Batch retry - retry multiple operations with backoff
 */
export async function retryBatch(operations, options = {}) {
  const results = [];
  const errors = [];

  for (const [index, operation] of operations.entries()) {
    try {
      const result = await retryWithBackoff(operation, {
        ...options,
        onRetry: (attempt, error, delay) => {
          console.log(`Batch operation ${index + 1}: Retry ${attempt + 1}`);
        }
      });
      results.push({ index, success: true, result });
    } catch (error) {
      errors.push({ index, success: false, error });
    }
  }

  return { results, errors };
}

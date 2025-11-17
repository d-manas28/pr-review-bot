import { appConfig } from '../config/app.config.js';
import { logEvent, storeFailedJob, isProcessed } from './storageService.js';

/**
 * Simple in-memory job queue
 * Processes PR review jobs asynchronously
 */

class JobQueue {
    constructor() {
        this.jobs = [];
        this.processing = false;
        this.processedKeys = new Set();
    }

    /**
     * Add job to queue
     */
    /**
 * Add job to queue
 */
    addJob(job) {
        // Use provided key or generate one
        const key = job.key || `${job.owner}/${job.repo}#${job.prNumber}`;

        if (this.processedKeys.has(key)) {
            console.log(`⏭️  Job already queued/processed: ${key}`);
            return false;
        }

        this.jobs.push({
            ...job,
            key,  // Keep the unique key
            timestamp: new Date().toISOString(),
            retryCount: 0
        });

        this.processedKeys.add(key);

        console.log(`✅ Job added to queue: ${key} (Queue size: ${this.jobs.length})`);

        logEvent('job_queued', { key, prNumber: job.prNumber });

        // Trigger worker if not running
        if (!this.processing) {
            setTimeout(() => this.startWorker(), 100);
        }

        return true;
    }


    /**
     * Start processing queue
     */
    startWorker() {
        if (this.processing) {
            console.log('⚙️  Worker already running');
            return;
        }

        this.processing = true;
        console.log('⚙️  Queue worker started');

        this.processQueue();
    }

    /**
     * Process jobs from queue
     */
    async processQueue() {
        while (this.jobs.length > 0 || this.processing) {
            if (this.jobs.length === 0) {
                // Wait a bit before checking again
                await new Promise(resolve =>
                    setTimeout(resolve, appConfig.workerDelayMs)
                );
                continue;
            }

            const job = this.jobs.shift();

            console.log(`\n🔄 Processing job: ${job.key}`);
            console.log(`   Queue remaining: ${this.jobs.length}`);

            try {
                // Import reviewService dynamically to avoid circular dependency
                const { processReview, handleConversation } = await import('./reviewService.js');

                if (job.type === 'conversation') {
                    console.log(`   → Handling conversation`);
                    await handleConversation(job);
                } else {
                    console.log(`   → Processing review`);
                    if (await isProcessed(job.owner, job.repo, job.prNumber)) {
                        console.log(`⏭️  Review already completed, skipping`);
                        continue;
                    }
                    await processReview(job);
                }

                console.log(`✅ Job completed: ${job.key}\n`);


                await logEvent('job_completed', {
                    key: job.key,
                    type: job.type,
                    prNumber: job.prNumber
                });

            } catch (error) {
                console.error(`❌ Job failed: ${job.key}`);
                console.error(`   Error: ${error.message}\n`);

                // Retry logic
                if (job.retryCount < appConfig.maxRetries) {
                    job.retryCount++;
                    console.log(`🔄 Retrying job (attempt ${job.retryCount}/${appConfig.maxRetries})`);

                    // Re-add to queue
                    this.jobs.push(job);

                    await logEvent('job_retry', {
                        key: job.key,
                        attempt: job.retryCount
                    });
                } else {
                    console.error(`❌ Max retries reached for ${job.key}`);

                    await storeFailedJob(job, error);
                    await logEvent('job_failed', {
                        key: job.key,
                        error: error.message
                    });
                }
            }

            // Brief pause between jobs
            await new Promise(resolve =>
                setTimeout(resolve, appConfig.workerDelayMs)
            );
        }
    }

    /**
     * Stop worker
     */
    stopWorker() {
        this.processing = false;
        console.log('⏸️  Queue worker stopped');
    }

    /**
     * Get queue status
     */
    getStatus() {
        return {
            queueSize: this.jobs.length,
            processing: this.processing,
            processedCount: this.processedKeys.size
        };
    }

    /**
     * Clear queue (for testing)
     */
    clear() {
        this.jobs = [];
        this.processedKeys.clear();
        console.log('🧹 Queue cleared');
    }
}

// Singleton instance
const queue = new JobQueue();

// Exported functions
export function addJob(job) {
    return queue.addJob(job);
}

export function startWorker() {
    return queue.startWorker();
}

export function stopWorker() {
    return queue.stopWorker();
}

export function getQueueStatus() {
    return queue.getStatus();
}

export function clearQueue() {
    return queue.clear();
}

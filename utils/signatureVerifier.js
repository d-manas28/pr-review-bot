import crypto from 'crypto';

/**
 * Verify GitHub webhook signature
 * Prevents unauthorized webhook requests
 */
export function verifyGitHubSignature(payload, signature, secret) {
  if (!signature) {
    throw new Error('No signature provided');
  }

  // GitHub sends signature as: sha256=<hash>
  const [algorithm, hash] = signature.split('=');
  
  if (algorithm !== 'sha256') {
    throw new Error(`Unsupported signature algorithm: ${algorithm}`);
  }

  // Calculate expected signature
  const hmac = crypto.createHmac('sha256', secret);
  const digest = hmac.update(payload, 'utf8').digest('hex');
  const expectedSignature = `sha256=${digest}`;

  // Timing-safe comparison to prevent timing attacks
  const signatureBuffer = Buffer.from(signature, 'utf8');
  const expectedBuffer = Buffer.from(expectedSignature, 'utf8');

  if (signatureBuffer.length !== expectedBuffer.length) {
    throw new Error('Signature length mismatch');
  }

  if (!crypto.timingSafeEqual(signatureBuffer, expectedBuffer)) {
    throw new Error('Signature verification failed');
  }

  return true;
}

/**
 * Express middleware for webhook verification
 */
export function webhookVerificationMiddleware(secret) {
  return (req, res, next) => {
    try {
      const signature = req.headers['x-hub-signature-256'];
      const payload = req.rawBody || JSON.stringify(req.body);

      verifyGitHubSignature(payload, signature, secret);
      next();
    } catch (error) {
      console.error('Webhook verification failed:', error.message);
      return res.status(401).json({ 
        error: 'Unauthorized',
        message: 'Webhook signature verification failed'
      });
    }
  };
}

/**
 * Validate webhook event type
 */
export function isValidEvent(event, allowedEvents = ['pull_request', 'pull_request_review_comment']) {
  return allowedEvents.includes(event);
}

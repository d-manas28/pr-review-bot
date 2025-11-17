/**
 * Request/Response logging middleware
 */

export function requestLogger(req, res, next) {
  const start = Date.now();
  const timestamp = new Date().toISOString();
  const method = req.method;
  const url = req.url;
  const event = req.headers['x-github-event'] || 'N/A';
  
  // Log incoming request
  console.log(`\n[${timestamp}] ${method} ${url}`);
  if (event !== 'N/A') {
    console.log(`   Event: ${event}`);
  }
  
  // Capture response
  const originalSend = res.send;
  res.send = function(data) {
    const duration = Date.now() - start;
    console.log(`   Status: ${res.statusCode} | Duration: ${duration}ms`);
    originalSend.call(this, data);
  };
  
  next();
}

/**
 * Detailed debug logger (optional - enable with DEBUG env var)
 */
export function debugLogger(req, res, next) {
  if (process.env.DEBUG === 'true') {
    console.log('\n📋 Debug Info:');
    console.log('   Headers:', JSON.stringify(req.headers, null, 2));
    console.log('   Body:', JSON.stringify(req.body, null, 2));
  }
  next();
}

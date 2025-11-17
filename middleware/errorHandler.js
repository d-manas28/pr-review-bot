/**
 * Global error handling middleware
 */

/**
 * Not Found (404) handler
 */
export function notFoundHandler(req, res, next) {
  const error = new Error(`Route not found: ${req.method} ${req.url}`);
  error.status = 404;
  next(error);
}

/**
 * Global error handler
 * Must be last middleware
 */
export function globalErrorHandler(err, req, res, next) {
  const status = err.status || 500;
  const message = err.message || 'Internal server error';
  
  console.error('\n❌ Error occurred:');
  console.error(`   Status: ${status}`);
  console.error(`   Message: ${message}`);
  console.error(`   Stack: ${err.stack}`);
  
  // Don't expose stack trace in production
  const response = {
    error: status === 500 ? 'Internal server error' : message,
    status: status
  };
  
  // Include stack trace in development
  if (process.env.NODE_ENV === 'development') {
    response.stack = err.stack;
  }
  
  res.status(status).json(response);
}

/**
 * Async error wrapper
 * Catches async errors in route handlers
 */
export function asyncHandler(fn) {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

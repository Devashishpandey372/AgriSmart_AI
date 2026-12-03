import env from '../config/env.js';

export function notFoundHandler(req, res, _next) {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
}

export function errorHandler(err, _req, res, _next) {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal server error';
  let errors = err.errors || undefined;

  if (err.name === 'MulterError') {
    statusCode = 400;
    message =
      err.code === 'LIMIT_FILE_SIZE'
        ? 'Uploaded image exceeds the 5 MB size limit.'
        : err.message;
  } else if (err.name === 'CastError') {
    statusCode = 400;
    message = `Invalid ${err.path}: ${err.value}`;
  } else if (err.code === 11000) {
    statusCode = 409;
    const field = Object.keys(err.keyValue || {})[0] || 'field';
    message = `An account with this ${field} already exists.`;
  } else if (err.name === 'ValidationError') {
    statusCode = 400;
    errors = {};
    for (const [field, valErr] of Object.entries(err.errors)) {
      errors[field] = valErr.message;
    }
    message = Object.values(errors)[0] || 'Validation failed';
  }

  const response = {
    success: false,
    message,
  };

  if (err.code && typeof err.code === 'string') {
    response.code = err.code;
  }

  if (errors) {
    response.errors = errors;
  }

  if (env.nodeEnv === 'development' && err.stack && statusCode >= 500) {
    response.stack = err.stack;
  }

  res.status(statusCode).json(response);
}

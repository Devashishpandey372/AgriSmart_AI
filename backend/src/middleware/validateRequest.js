import { validationResult } from 'express-validator';

export function validateRequest(req, res, next) {
  const result = validationResult(req);
  if (result.isEmpty()) {
    return next();
  }

  const fieldErrors = {};
  for (const err of result.array({ onlyFirstError: true })) {
    fieldErrors[err.path] = err.msg;
  }

  return res.status(400).json({
    success: false,
    message: Object.values(fieldErrors)[0] || 'Validation failed',
    errors: fieldErrors,
  });
}

const { validationResult } = require('express-validator');
const { error } = require('../utils/response');

/**
 * Middleware to validate request data against validation rules
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * @param {Function} next - Express next function
 * @returns {Object} Response with validation errors or proceeds to next middleware
 */
const validate = (req, res, next) => {
  const errors = validationResult(req);
  
  if (errors.isEmpty()) {
    return next();
  }
  
  const extractedErrors = [];
  errors.array().map(err => extractedErrors.push({ [err.path]: err.msg }));
  
  return error(res, {
    message: 'Validation failed',
    errors: extractedErrors
  }, 422);
};

module.exports = validate;
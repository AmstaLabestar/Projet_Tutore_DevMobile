const { validationResult } = require('express-validator');
const { ValidationError } = require('../utils/AppError');

class ValidationMiddleware {
  static validate(req, res, next) {
    const errors = validationResult(req);

    if (!errors.isEmpty()) {
      const formattedErrors = errors.array().map(err => ({
        field: err.path || err.param,
        message: err.msg
      }));

      throw new ValidationError('Erreurs de validation', formattedErrors);
    }

    next();
  }
}

module.exports = ValidationMiddleware; 

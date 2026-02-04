// src/middlewares/errorHandler.middleware.js

const ResponseHandler = require('../utils/responseHandler');
const { HTTP_STATUS } = require('../utils/constants');

class ErrorHandlerMiddleware {
  static handle(err, req, res, next) {
    console.error('Error:', err);

    // Erreurs opérationnelles prévues (AppError)
    if (err.isOperational) {
      return ResponseHandler.error(
        res,
        err.message,
        err.statusCode,
        err.errors
      );
    }

    // JWT Errors
    if (err.name === 'JsonWebTokenError') {
      return ResponseHandler.error(res, 'Token invalide', HTTP_STATUS.UNAUTHORIZED);
    }

    if (err.name === 'TokenExpiredError') {
      return ResponseHandler.error(
        res,
        'Token expiré, veuillez vous reconnecter',
        HTTP_STATUS.UNAUTHORIZED
      );
    }

    // Mongoose Errors
    if (err.name === 'CastError') {
      return ResponseHandler.error(res, 'ID invalide', HTTP_STATUS.BAD_REQUEST);
    }

    if (err.code === 11000) {
      const field = Object.keys(err.keyPattern)[0];
      return ResponseHandler.error(
        res,
        `${field} existe déjà`,
        HTTP_STATUS.BAD_REQUEST
      );
    }

    // Erreur générique
    return ResponseHandler.error(
      res,
      'Une erreur interne est survenue',
      HTTP_STATUS.INTERNAL_SERVER_ERROR
    );
  }
}

module.exports = ErrorHandlerMiddleware;
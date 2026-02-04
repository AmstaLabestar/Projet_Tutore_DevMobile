class ResponseHandler {
  static success(res, data = null, message = null, statusCode = 200) {
    return res.status(statusCode).json({
      status: 'success',
      message,
      data
    });
  }

  static error(res, message, statusCode = 500, errors = null) {
    return res.status(statusCode).json({
      status: 'error',
      message,
      errors
    });
  }
}

module.exports = ResponseHandler;
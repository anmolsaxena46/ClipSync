// Throwable error carrying an HTTP status; handled in middleware/errorHandler.js
class HttpError extends Error {
  constructor(status, message, code) {
    super(message);
    this.status = status;
    this.code = code;
  }
}
module.exports = HttpError;

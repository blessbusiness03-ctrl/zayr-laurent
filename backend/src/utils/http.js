// Error jiska status code customer ko dikhana hai (400, 404, 409 ...)
export class HttpError extends Error {
  constructor(status, message, errors) {
    super(message);
    this.status = status;
    this.errors = errors;
  }
}

// async route ke errors ko Express ke error handler tak pahunchao
export const ah = fn => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

export class HttpError extends Error {
  readonly statusCode: number;
  constructor(message: string, statusCode: number) {
    super(message);
    this.statusCode = statusCode;
    this.name = new.target.name;
  }
}

export class BadRequestError extends HttpError {
  constructor(message: string) {
    super(message, 400);
  }
}

export class UnauthorizedError extends HttpError {
  constructor(message: string) {
    super(message, 401);
  }
}

export class NotFoundError extends HttpError {
  constructor(message: string) {
    super(message, 404);
  }
}

export class TooManyRequestsError extends HttpError {
  constructor(message: string) {
    super(message, 429);
  }
}

export class BadGatewayError extends HttpError {
  constructor(message: string) {
    super(message, 502);
  }
}

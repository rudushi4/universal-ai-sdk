/**
 * Error classes compatible with @anthropic-ai/sdk
 */

export class APIError extends Error {
  constructor(
    public status: number,
    message: string
  ) {
    super(message);
    this.name = 'APIError';
  }
}

export class AuthenticationError extends APIError {
  constructor(message: string) {
    super(401, message);
    this.name = 'AuthenticationError';
  }
}

export class RateLimitError extends APIError {
  constructor(message: string) {
    super(429, message);
    this.name = 'RateLimitError';
  }
}

export class BadRequestError extends APIError {
  constructor(message: string) {
    super(400, message);
    this.name = 'BadRequestError';
  }
}

export class NotFoundError extends APIError {
  constructor(message: string) {
    super(404, message);
    this.name = 'NotFoundError';
  }
}

export class InternalServerError extends APIError {
  constructor(message: string) {
    super(500, message);
    this.name = 'InternalServerError';
  }
}

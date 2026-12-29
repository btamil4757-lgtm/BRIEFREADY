export class AppError extends Error {
  constructor(message, statusCode = 500, code = 'INTERNAL_ERROR') {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.code = code;
  }
}

export class MissingApiKeyError extends AppError {
  constructor() {
    super(
      'Gemini API key is not configured on the server. Add GEMINI_API_KEY to server/.env and restart the backend.',
      500,
      'MISSING_API_KEY',
    );
    this.name = 'MissingApiKeyError';
  }
}

export class ValidationError extends AppError {
  constructor(message) {
    super(message, 400, 'VALIDATION_ERROR');
    this.name = 'ValidationError';
  }
}

export class InvalidAIResponseError extends AppError {
  constructor(message = 'Gemini returned an invalid or incomplete analysis structure.') {
    super(message, 502, 'INVALID_AI_RESPONSE');
    this.name = 'InvalidAIResponseError';
  }
}

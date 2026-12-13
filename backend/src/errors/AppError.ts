/**
 * Application-level error carrying an HTTP status code for clean separation
 * between domain/service logic and Express HTTP error handling.
 */
export class AppError extends Error {
  public readonly statusCode: number;

  constructor(statusCode: number, message: string) {
    super(message);
    this.statusCode = statusCode;
    this.name = "AppError";
  }
}

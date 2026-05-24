export class UserFacingError extends Error {
  constructor(message: string, readonly hint?: string) {
    super(message);
    this.name = "UserFacingError";
  }
}

export function toUserFacingError(error: unknown): UserFacingError {
  if (error instanceof UserFacingError) {
    return error;
  }
  if (error instanceof Error) {
    return new UserFacingError(error.message);
  }
  return new UserFacingError("An unknown error occurred");
}

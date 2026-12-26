export class AuthenticationError extends Error {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  constructor(message: string, options?: any) {
    super(message, options);
    this.name = 'AuthenticationError';
  }
}

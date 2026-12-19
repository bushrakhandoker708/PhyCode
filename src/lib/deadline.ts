export class DeadlineError extends Error {
  code = "deadline-exceeded";
  constructor() {
    super("The request took too long");
    this.name = "DeadlineError";
    Object.setPrototypeOf(this, DeadlineError.prototype);
  }
}

/** Rejects when the promise is not settled in time. The timer never outlives the promise. */
export function withDeadline<T>(promise: Promise<T>, ms: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout>;
  const limit = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new DeadlineError()), ms);
  });
  return Promise.race([promise, limit]).finally(() => clearTimeout(timer));
}

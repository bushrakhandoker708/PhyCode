/** Where to go after signing in. Only a path on this site is accepted, so a link cannot send a student elsewhere. */
export function nextPath(value: unknown): string {
  if (typeof value !== "string" || !/^\/(?![/\\])/.test(value) || /[\\\u0000-\u001f]/.test(value)) return "/";
  return /^\/(login|register|forgot-password|logout|auth)(?=[/?#]|$)/.test(value) ? "/" : value;
}

export const withNext = (page: string, from: string) => (nextPath(from) === "/" ? page : `${page}?next=${encodeURIComponent(nextPath(from))}`);

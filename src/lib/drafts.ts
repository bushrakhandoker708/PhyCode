/** Where the editor keeps a signed-in student's code in this browser. */
export const draftKey = (uid: string, problemId: string) => `code-${uid}-${problemId}`;

export function hasDraft(uid: string, problemId: string): boolean {
  try {
    return localStorage.getItem(draftKey(uid, problemId)) !== null;
  } catch {
    return false;
  }
}

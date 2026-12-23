import {
  createUserWithEmailAndPassword,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
  type ActionCodeSettings,
  type Auth,
  type User,
} from "firebase/auth";
import { authErrorCode, isContinueUrlError } from "@/lib/authErrors";
import { withDeadline } from "@/lib/deadline";
import { auth } from "./firebase";
import { ensureUserProfile, saveDisplayName } from "./profile";

const LIMIT = 15000;

function requireAuth(): Auth {
  if (!auth) throw { code: "auth/not-configured" };
  return auth;
}

// Firebase hosts the pages that finish a reset or a verification. The continue link only adds
// a way back. If the project does not allow this address, send the email without the link.
async function sendWithReturnLink(send: (settings?: ActionCodeSettings) => Promise<void>) {
  try {
    await withDeadline(send({ url: `${window.location.origin}/auth` }), LIMIT);
  } catch (error) {
    if (!isContinueUrlError(error)) throw error;
    await withDeadline(send(), LIMIT);
  }
}

export async function logIn(email: string, password: string): Promise<User> {
  return (await withDeadline(signInWithEmailAndPassword(requireAuth(), email.trim(), password), LIMIT)).user;
}

export async function logOut(): Promise<void> {
  if (auth) await withDeadline(signOut(auth), LIMIT);
}

export interface SignUpResult {
  profileSaved: boolean;
  emailSent: boolean;
}

/** Once the account exists, a later step that fails is reported and can be repeated. It never undoes the account. */
export async function signUp(email: string, displayName: string, password: string): Promise<SignUpResult> {
  const { user } = await withDeadline(createUserWithEmailAndPassword(requireAuth(), email.trim(), password), LIMIT);
  const name = displayName.trim();
  await withDeadline(updateProfile(user, { displayName: name }), LIMIT).catch(() => undefined);
  const done = (step: Promise<void>) => step.then(() => true, () => false);
  const [profileSaved, emailSent] = await Promise.all([done(ensureUserProfile(user, name)), done(sendVerification(user))]);
  return { profileSaved, emailSent };
}

export const sendVerification = (user: User) => sendWithReturnLink((settings) => sendEmailVerification(user, settings));

/** Resolves for unknown addresses too, so the form cannot be used to find out who has an account. */
export async function requestPasswordReset(email: string): Promise<void> {
  const service = requireAuth();
  try {
    await sendWithReturnLink((settings) => sendPasswordResetEmail(service, email.trim(), settings));
  } catch (error) {
    if (authErrorCode(error) !== "user-not-found") throw error;
  }
}

/** The profile is saved first. The name on the account is what the menu shows, so it follows. */
export async function changeDisplayName(user: User, displayName: string): Promise<void> {
  const name = displayName.trim();
  await saveDisplayName(user, name);
  await withDeadline(updateProfile(user, { displayName: name }), LIMIT);
}

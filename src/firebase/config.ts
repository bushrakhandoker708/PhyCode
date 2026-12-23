// Reads and checks the public Firebase settings. Messages name the setting, never its value.

export interface FirebaseSettings {
  apiKey: string;
  authDomain: string;
  projectId: string;
  storageBucket?: string;
  messagingSenderId?: string;
  appId?: string;
}

// Next.js only inlines these when each one is written out in full.
const raw: Record<string, string | undefined> = {
  NEXT_PUBLIC_FIREBASE_API_KEY: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  NEXT_PUBLIC_FIREBASE_PROJECT_ID: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  NEXT_PUBLIC_FIREBASE_APP_ID: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

const PLACEHOLDER = /^(your[-_ ]|<|change[-_ ]?me|replace|xxx|todo|undefined$|null$|not-configured$)/i;

const FORMAT: Record<string, RegExp> = {
  NEXT_PUBLIC_FIREBASE_API_KEY: /^AIza[\w-]{35}$/,
  NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN: /^[a-z0-9-]+(\.[a-z0-9-]+)+$/i,
  NEXT_PUBLIC_FIREBASE_PROJECT_ID: /^[a-z][a-z0-9-]{4,29}$/,
};

/** Test emulator. Only a "demo-" project can use it, so it can never stand in for a real one. */
export const emulatorMode =
  process.env.NEXT_PUBLIC_FIREBASE_EMULATOR === "true" &&
  (raw.NEXT_PUBLIC_FIREBASE_PROJECT_ID ?? "").startsWith("demo-");

export function checkSettings(env: Record<string, string | undefined>, emulator = false): string[] {
  const problems: string[] = [];
  for (const name of Object.keys(FORMAT)) {
    const value = env[name]?.trim();
    if (!value) problems.push(`${name} is missing`);
    else if (PLACEHOLDER.test(value)) problems.push(`${name} still holds a placeholder`);
    else if (!emulator && !FORMAT[name].test(value)) problems.push(`${name} has the wrong format`);
  }
  return problems;
}

export const configProblems = checkSettings(raw, emulatorMode);
export const firebaseConfigured = configProblems.length === 0;

export function getSettings(): FirebaseSettings | null {
  if (!firebaseConfigured) return null;
  const read = (name: string) => raw[name]?.trim() || undefined;
  return {
    apiKey: read("NEXT_PUBLIC_FIREBASE_API_KEY")!,
    authDomain: read("NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN")!,
    projectId: read("NEXT_PUBLIC_FIREBASE_PROJECT_ID")!,
    storageBucket: read("NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET"),
    messagingSenderId: read("NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID"),
    appId: read("NEXT_PUBLIC_FIREBASE_APP_ID"),
  };
}

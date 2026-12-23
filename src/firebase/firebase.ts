import { getApp, getApps, initializeApp, type FirebaseApp } from "firebase/app";
import { connectAuthEmulator, getAuth, type Auth } from "firebase/auth";
import { connectFirestoreEmulator, disableNetwork, enableNetwork, getFirestore, initializeFirestore, type Firestore } from "firebase/firestore";
import { configProblems, firebaseConfigured, getSettings, emulatorMode } from "./config";

// With missing or wrong settings nothing is initialised and these stay null.
// Every caller has to handle that, so pages that need no Firebase keep working.
let app: FirebaseApp | null = null;
let auth: Auth | null = null;
let firestore: Firestore | null = null;

// WebKit (Safari, and every iPhone browser) can hold back small streamed replies,
// so a second read waits until it times out. Long polling ends each reply at once.
function isWebKit() {
  return typeof navigator !== "undefined" && /AppleWebKit/.test(navigator.userAgent) && !/Chrome|Chromium|Android/.test(navigator.userAgent);
}

const settings = getSettings();
if (settings) {
  const firstRun = getApps().length === 0;
  app = firstRun ? initializeApp(settings) : getApp();
  auth = getAuth(app);
  firestore = firstRun && isWebKit() ? initializeFirestore(app, { experimentalForceLongPolling: true }) : getFirestore(app);
  if (firstRun && emulatorMode) {
    const [authPort, dbPort] = (process.env.NEXT_PUBLIC_FIREBASE_EMULATOR_PORTS || "9099,8080").split(",");
    connectAuthEmulator(auth, `http://127.0.0.1:${authPort}`, { disableWarnings: true });
    connectFirestoreEmulator(firestore, "127.0.0.1", Number(dbPort));
  }
} else if (process.env.NODE_ENV !== "production") {
  console.info(`Firebase is off: ${configProblems.join("; ")}. Copy .env.example to .env.local, then restart.`);
}

/** Drops a stuck connection. Without this, a retry would wait on the same dead stream. */
export async function reconnect() {
  if (!firestore) return;
  await disableNetwork(firestore);
  await enableNetwork(firestore);
}

export { app, auth, firestore, firebaseConfigured };

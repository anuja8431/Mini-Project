import { initializeApp, getApps, FirebaseApp, FirebaseOptions } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import { getFirestore, doc, getDocFromServer } from 'firebase/firestore';
import { getFunctions } from 'firebase/functions';
import { SupportedLanguage, translateKey } from './i18n';

/**
 * Firebase configuration loaded from environment variables.
 * Never hardcode private server credentials in frontend code.
 * Required environment variables:
 *   VITE_FIREBASE_API_KEY
 *   VITE_FIREBASE_AUTH_DOMAIN
 *   VITE_FIREBASE_PROJECT_ID
 *   VITE_FIREBASE_STORAGE_BUCKET
 *   VITE_FIREBASE_MESSAGING_SENDER_ID
 *   VITE_FIREBASE_APP_ID
 *   VITE_FIREBASE_DATABASE_ID
 *   VITE_FIREBASE_MEASUREMENT_ID (optional)
 */
const requiredFirebaseConfigKeys = [
  'VITE_FIREBASE_API_KEY',
  'VITE_FIREBASE_AUTH_DOMAIN',
  'VITE_FIREBASE_PROJECT_ID',
  'VITE_FIREBASE_STORAGE_BUCKET',
  'VITE_FIREBASE_MESSAGING_SENDER_ID',
  'VITE_FIREBASE_APP_ID',
] as const;

function loadFirebaseConfig(): FirebaseOptions {
  const missing = requiredFirebaseConfigKeys.filter((key) => !import.meta.env[key]);
  if (missing.length > 0) {
    throw new Error(
      `Missing required Firebase configuration environment variables: ${missing.join(', ')}. ` +
        'Please copy .env.example to .env and fill in your Firebase project values.'
    );
  }

  return {
    apiKey: import.meta.env.VITE_FIREBASE_API_KEY!,
    authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN!,
    projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID!,
    storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET!,
    messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID!,
    appId: import.meta.env.VITE_FIREBASE_APP_ID!,
    measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID || undefined,
  };
}

/**
 * Prevents duplicate Firebase initialization.
 * Returns the existing app if already initialized, otherwise initializes a new one.
 */
function getOrInitializeApp(config: FirebaseOptions): FirebaseApp {
  const existingApps = getApps();
  if (existingApps.length > 0) {
    return existingApps[0];
  }
  return initializeApp(config);
}

const firebaseConfig = loadFirebaseConfig();

// Initialize the Firebase app using configuration credentials (with duplicate-init protection)
export const app: FirebaseApp = getOrInitializeApp(firebaseConfig);

// Initialize the Firestore instance (uses default DB unless a custom database ID is provided)
const configuredDbId = import.meta.env.VITE_FIREBASE_DATABASE_ID;
export const db =
  configuredDbId && configuredDbId !== '(default)'
    ? getFirestore(app, configuredDbId)
    : getFirestore(app);

// Initialize Firebase Authentication, Google Provider, and Cloud Functions
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });
export const functions = getFunctions(app);

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

// Standardized error handler providing diagnostic context
export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo: auth.currentUser?.providerData?.map((provider) => ({
        providerId: provider.providerId,
        email: provider.email,
      })) || []
    },
    operationType,
    path
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

/**
 * Converts a Firestore write failure into a message suitable for display in the UI.
 * The full diagnostic payload is still written to the console by handleFirestoreError.
 */
function getActiveLanguageForErrors(): SupportedLanguage {
  try {
    const saved = localStorage.getItem('yogya_aahar_language');
    if (saved === 'en' || saved === 'kn' || saved === 'hi' || saved === 'mr') return saved;
  } catch {
    // ignore
  }
  return 'en';
}

export function getReadableFirestoreError(error: unknown): string {
  const lang = getActiveLanguageForErrors();
  const raw = error instanceof Error ? error.message : String(error);
  try {
    const parsed = JSON.parse(raw) as { error?: string };
    const detail = parsed.error || '';
    if (detail.includes('permission-denied') || detail.includes('Missing or insufficient permissions')) {
      return translateKey(lang, 'errors.permissionDenied');
    }
    if (detail.includes('offline') || detail.includes('network-request-failed')) {
      return translateKey(lang, 'errors.offlineError');
    }
    if (detail.includes('Unsupported field value') || detail.includes('invalid data')) {
      return translateKey(lang, 'errors.invalidDataError');
    }
    return detail || raw;
  } catch {
    if (raw.includes('permission-denied') || raw.includes('Missing or insufficient permissions')) {
      return translateKey(lang, 'errors.permissionDenied');
    }
    if (raw.includes('offline') || raw.includes('network-request-failed')) {
      return translateKey(lang, 'errors.offlineError');
    }
    return raw;
  }
}

// Test connection on boot per Firebase guidelines
export async function testConnection(): Promise<boolean> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    return true;
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.warn('Firebase client is offline or network restricted.');
      return false;
    }
    // Re-throw so callers can distinguish connection failure from success
    throw error;
  }
}

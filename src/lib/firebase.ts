import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  initializeAppCheck,
  ReCaptchaV3Provider,
  AppCheck,
} from 'firebase/app-check';
import {
  getAuth,
  browserLocalPersistence,
  setPersistence,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  User,
} from 'firebase/auth';
import {
  getFirestore,
  collection,
  doc,
  getDocFromServer,
  onSnapshot,
  setDoc,
  updateDoc,
  serverTimestamp,
  Timestamp,
  Unsubscribe,
} from 'firebase/firestore';
import appletFirebaseConfig from '../../firebase-applet-config.json';
import { verifyAdminClaimsOrUid } from './security';

export const FIREBASE_REQUIRED_ENV_VARS = [
  'VITE_FIREBASE_API_KEY',
  'VITE_FIREBASE_AUTH_DOMAIN',
  'VITE_FIREBASE_PROJECT_ID',
  'VITE_FIREBASE_STORAGE_BUCKET',
  'VITE_FIREBASE_MESSAGING_SENDER_ID',
  'VITE_FIREBASE_APP_ID',
  'VITE_FIREBASE_FIRESTORE_DATABASE_ID',
] as const;

export const FIREBASE_OPTIONAL_SECURITY_ENV_VARS = [
  'VITE_FIREBASE_APP_CHECK_SITE_KEY',
] as const;

const LITERAL_PLACEHOLDERS = new Set([
  'apikey',
  'authdomain',
  'projectid',
  'storagebucket',
  'messagingsenderid',
  'appid',
  'firestoredatabaseid',
  'databaseid',
  'recaptchasitekey',
  'sitekey',
  'undefined',
  'null',
  'none',
  'placeholder',
  'changeme',
]);

function isUnsetOrPlaceholder(val: unknown): boolean {
  if (typeof val !== 'string') return true;
  const trimmed = val.trim();
  const lower = trimmed.toLowerCase();
  return (
    !trimmed ||
    LITERAL_PLACEHOLDERS.has(lower) ||
    trimmed.startsWith('YOUR_') ||
    trimmed.startsWith('MY_') ||
    trimmed.startsWith('REPLACE_') ||
    trimmed.startsWith('remixed-') ||
    (trimmed.startsWith('<') && trimmed.endsWith('>'))
  );
}

function readEnvOrFallback(
  envVal: unknown,
  fallback: string,
  validator?: (val: string) => boolean
): string {
  if (!isUnsetOrPlaceholder(envVal)) {
    const trimmed = (envVal as string).trim();
    if (!validator || validator(trimmed)) {
      return trimmed;
    }
  }
  return fallback;
}

const rawDatabaseId = readEnvOrFallback(
  import.meta.env.VITE_FIREBASE_FIRESTORE_DATABASE_ID,
  appletFirebaseConfig.firestoreDatabaseId
);
const resolvedDatabaseId =
  !rawDatabaseId || rawDatabaseId.toLowerCase() === 'default'
    ? '(default)'
    : rawDatabaseId;

const resolvedAppCheckSiteKey = readEnvOrFallback(
  import.meta.env.VITE_FIREBASE_APP_CHECK_SITE_KEY,
  appletFirebaseConfig.recaptchaSiteKey || '',
  (v) => v.length >= 20
);

const firebaseConfig = {
  apiKey: readEnvOrFallback(
    import.meta.env.VITE_FIREBASE_API_KEY,
    appletFirebaseConfig.apiKey,
    (v) => v.startsWith('AIza') && v.length >= 20
  ),
  authDomain: readEnvOrFallback(
    import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
    appletFirebaseConfig.authDomain,
    (v) => v.includes('.')
  ),
  projectId: readEnvOrFallback(
    import.meta.env.VITE_FIREBASE_PROJECT_ID,
    appletFirebaseConfig.projectId,
    (v) => /^[a-z0-9-]+$/.test(v) && v.length >= 4
  ),
  storageBucket: readEnvOrFallback(
    import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
    appletFirebaseConfig.storageBucket,
    (v) => v.includes('.')
  ),
  messagingSenderId: readEnvOrFallback(
    import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
    appletFirebaseConfig.messagingSenderId,
    (v) => /^\d{6,}$/.test(v)
  ),
  appId: readEnvOrFallback(
    import.meta.env.VITE_FIREBASE_APP_ID,
    appletFirebaseConfig.appId,
    (v) => v.startsWith('1:') && v.includes(':')
  ),
};

const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);

const isAppCheckExplicitlyDisabled =
  String(import.meta.env.VITE_FIREBASE_APP_CHECK_ENABLED ?? '')
    .trim()
    .toLowerCase() === 'false';

// Firebase App Check (Spark Free Plan: reCAPTCHA v3 attestation)
// Safely skipped whenever no site key is configured or VITE_FIREBASE_APP_CHECK_ENABLED="false".
let appCheckInstance: AppCheck | null = null;
if (typeof window !== 'undefined' && resolvedAppCheckSiteKey && !isAppCheckExplicitlyDisabled) {
  try {
    const debugToken = import.meta.env.VITE_FIREBASE_APP_CHECK_DEBUG_TOKEN;
    if (!isUnsetOrPlaceholder(debugToken)) {
      (window as unknown as { FIREBASE_APPCHECK_DEBUG_TOKEN?: string | boolean }).FIREBASE_APPCHECK_DEBUG_TOKEN =
        debugToken === 'true' ? true : String(debugToken).trim();
    }
    appCheckInstance = initializeAppCheck(app, {
      provider: new ReCaptchaV3Provider(resolvedAppCheckSiteKey),
      isTokenAutoRefreshEnabled: true,
    });
  } catch (err) {
    console.warn('Firebase App Check initialization note:', err);
  }
}

export const appCheck = appCheckInstance;

export function getAppCheckStatus() {
  return {
    configured: Boolean(resolvedAppCheckSiteKey),
    enabled: !isAppCheckExplicitlyDisabled,
    initialized: Boolean(appCheckInstance),
    provider: 'reCAPTCHA v3 (Spark Free Plan)',
  };
}

export function getFirebaseConfigStatus() {
  const missingEnvVars = FIREBASE_REQUIRED_ENV_VARS.filter((key) =>
    isUnsetOrPlaceholder(import.meta.env[key])
  );
  const missingConfigFields = (
    ['apiKey', 'authDomain', 'projectId', 'appId'] as const
  ).filter((field) => !firebaseConfig[field]);

  return {
    missingEnvVars,
    missingConfigFields,
    isComplete: missingConfigFields.length === 0,
    projectId: firebaseConfig.projectId,
    databaseId: resolvedDatabaseId || '(default)',
    appCheck: getAppCheckStatus(),
  };
}

export const db = resolvedDatabaseId && resolvedDatabaseId !== '(default)'
  ? getFirestore(app, resolvedDatabaseId)
  : getFirestore(app);
export const auth = getAuth(app);

// Ensure persistent customer & admin sessions across page reloads on Spark Plan
void setPersistence(auth, browserLocalPersistence).catch((err) => {
  console.warn('Auth persistence initialization note:', err);
});

export const VALID_DOC_ID_REGEX = /^[a-zA-Z0-9_\-]+$/;

export function sanitizeDocId(rawId: string, fallbackPrefix = 'doc'): string {
  const cleaned = (rawId || '')
    .trim()
    .replace(/[^a-zA-Z0-9_\-]/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 128);
  return cleaned && VALID_DOC_ID_REGEX.test(cleaned)
    ? cleaned
    : `${fallbackPrefix}-${Date.now()}`;
}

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

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export function extractFriendlyFirestoreError(err: unknown, fallback: string): string {
  if (!(err instanceof Error)) return fallback;
  try {
    const parsed = JSON.parse(err.message) as FirestoreErrorInfo;
    if (parsed && typeof parsed.error === 'string') {
      if (parsed.error.includes('Quota exceeded')) {
        return 'Daily free-tier Firestore quota reached. Quota resets tomorrow.';
      }
      if (parsed.error.toLowerCase().includes('permission')) {
        return 'Missing or insufficient permissions for this action.';
      }
      return parsed.error;
    }
  } catch {
    // Plain error string
  }
  return err.message || fallback;
}

async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}
void testConnection();

export interface OrderInternalNoteRecord {
  orderId: string;
  orderNumber: string;
  note: string;
  updatedByUid: string;
  updatedByEmail: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export async function signInAdminWithGoogle(): Promise<User> {
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  const credential = await signInWithPopup(auth, provider);
  const isAdmin = await verifyAdminClaimsOrUid(credential.user, true);
  if (!isAdmin) {
    await signOut(auth).catch(() => undefined);
    throw new Error('Access denied: This Google account does not have administrator privileges.');
  }
  return credential.user;
}

export async function signOutAdminAuth(): Promise<void> {
  await signOut(auth);
}

export function subscribeOrderInternalNotes(
  onUpdate: (notesMap: Record<string, OrderInternalNoteRecord>) => void,
  onPermissionOrFetchError?: (message: string) => void
): Unsubscribe {
  const path = 'orderInternalNotes';
  return onSnapshot(
    collection(db, path),
    (snapshot) => {
      const nextMap: Record<string, OrderInternalNoteRecord> = {};
      snapshot.forEach((docSnap) => {
        const data = docSnap.data() as OrderInternalNoteRecord;
        nextMap[docSnap.id] = {
          orderId: data.orderId || docSnap.id,
          orderNumber: data.orderNumber || '',
          note: typeof data.note === 'string' ? data.note : '',
          updatedByUid: data.updatedByUid || '',
          updatedByEmail: data.updatedByEmail || '',
          createdAt: data.createdAt || null,
          updatedAt: data.updatedAt || null,
        };
      });
      onUpdate(nextMap);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (structuredErr) {
        const msg =
          structuredErr instanceof Error
            ? structuredErr.message
            : 'Missing or insufficient permissions to read internal notes.';
        if (onPermissionOrFetchError) {
          onPermissionOrFetchError(msg);
        }
      }
    }
  );
}

export async function saveOrderInternalNoteToFirestore(params: {
  orderId: string;
  orderNumber: string;
  note: string;
  exists: boolean;
}): Promise<void> {
  const currentUser = auth.currentUser;
  const isAdmin = await verifyAdminClaimsOrUid(currentUser);
  if (!currentUser || !currentUser.email || !isAdmin) {
    throw new Error('Unauthorized: Administrator authentication (admin: true claim or configured admin UID) is required.');
  }

  const sanitizedOrderId = params.orderId.trim().slice(0, 128);
  if (!VALID_DOC_ID_REGEX.test(sanitizedOrderId)) {
    throw new Error('Invalid order identifier format.');
  }

  const sanitizedOrderNumber = (params.orderNumber || sanitizedOrderId).trim().slice(0, 64);
  const sanitizedNote = params.note.trim().slice(0, 1000);
  const docPath = `orderInternalNotes/${sanitizedOrderId}`;
  const docRef = doc(db, 'orderInternalNotes', sanitizedOrderId);

  if (params.exists) {
    try {
      await updateDoc(docRef, {
        orderNumber: sanitizedOrderNumber,
        note: sanitizedNote,
        updatedByUid: currentUser.uid,
        updatedByEmail: currentUser.email,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, docPath);
    }
  } else {
    try {
      await setDoc(docRef, {
        orderId: sanitizedOrderId,
        orderNumber: sanitizedOrderNumber,
        note: sanitizedNote,
        updatedByUid: currentUser.uid,
        updatedByEmail: currentUser.email,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, docPath);
    }
  }
}

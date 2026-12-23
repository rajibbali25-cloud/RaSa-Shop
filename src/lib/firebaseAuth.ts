import {
  User,
  GoogleAuthProvider,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  sendPasswordResetEmail,
  sendEmailVerification,
  updateProfile,
} from 'firebase/auth';
import {
  doc,
  getDoc,
  setDoc,
  updateDoc,
  serverTimestamp,
  Timestamp,
} from 'firebase/firestore';
import {
  auth,
  db,
  OperationType,
  handleFirestoreError,
  sanitizeDocId,
} from './firebase';
import {
  ADMIN_EMAIL,
  ADMIN_UID,
  clearLoginAttempts,
  evaluateStrongPassword,
  getLoginThrottleState,
  isBootstrappedAdminIdentity,
  LoginScope,
  recordFailedLoginAttempt,
  verifyAdminClaimsOrUid,
} from './security';
import { Address, UserProfile } from '../types';

export { ADMIN_UID, ADMIN_EMAIL };

function timestampToIso(ts: unknown): string {
  if (ts instanceof Timestamp) {
    return ts.toDate().toISOString();
  }
  if (typeof ts === 'string' && ts) return ts;
  return new Date().toISOString();
}

export function formatFirebaseAuthError(error: unknown): string {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code)
      : '';
  switch (code) {
    case 'auth/email-already-in-use':
      return 'An account with this email already exists. Please sign in instead.';
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/weak-password':
      return 'Password does not meet security requirements (minimum 8 characters with uppercase, lowercase, number, and special character).';
    case 'auth/user-not-found':
    case 'auth/wrong-password':
    case 'auth/invalid-credential':
      return 'Incorrect email or password. Please check your credentials.';
    case 'auth/user-disabled':
      return 'This account has been disabled. Please contact store support.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Please wait a few minutes and try again.';
    case 'auth/popup-closed-by-user':
      return 'Sign-in popup was closed before completing.';
    case 'auth/cancelled-popup-request':
      return 'Sign-in request was cancelled. Please click Continue with Google once and complete sign-in.';
    case 'auth/popup-blocked':
      return 'Sign-in popup was blocked by your browser. Please allow popups for this site and try again.';
    case 'auth/unauthorized-domain':
      return 'This domain is not yet authorized in Firebase Console -> Authentication -> Settings -> Authorized domains.';
    case 'auth/account-exists-with-different-credential':
      return 'An account already exists with this email using a different sign-in method.';
    case 'auth/app-check-token-is-invalid':
      return 'Security verification (App Check) failed. Please refresh the page and try again.';
    case 'auth/network-request-failed':
      return 'Network error while contacting Firebase Authentication. Please check your connection.';
    case 'auth/operation-not-allowed':
      return 'This sign-in provider (Google or Email/Password) is not enabled in Firebase Console -> Authentication -> Sign-in method.';
    case 'auth/requires-recent-login':
      return 'Please sign in again to complete this security-sensitive action.';
    default:
      return error instanceof Error ? error.message : 'Authentication failed. Please try again.';
  }
}

export async function checkIsVerifiedAdmin(
  user: User | null,
  forceTokenRefresh = false
): Promise<boolean> {
  if (!user) return false;
  if (await verifyAdminClaimsOrUid(user, forceTokenRefresh)) {
    return true;
  }
  if (!user.emailVerified) return false;
  const safeUid = sanitizeDocId(user.uid, 'usr');
  try {
    const adminSnap = await getDoc(doc(db, 'admins', safeUid));
    return adminSnap.exists();
  } catch {
    return false;
  }
}

function sanitizeAddresses(addresses: Address[] | undefined): Address[] {
  if (!Array.isArray(addresses)) return [];
  return addresses.slice(0, 20).map((addr, idx) => ({
    id: String(addr.id || `addr-${idx + 1}`).slice(0, 64),
    title: String(addr.title || 'Home').slice(0, 60),
    name: String(addr.name || '').slice(0, 120),
    phone: String(addr.phone || '').slice(0, 40),
    division: String(addr.division || 'Dhaka').slice(0, 64),
    district: String(addr.district || 'Dhaka').slice(0, 64),
    thana: String(addr.thana || '').slice(0, 64),
    streetAddress: String(addr.streetAddress || '').slice(0, 400),
    isDefault: Boolean(addr.isDefault),
  }));
}

export class AuthSessionAbortedError extends Error {
  constructor(message = 'Authentication session ended before profile sync completed.') {
    super(message);
    this.name = 'AuthSessionAbortedError';
  }
}

export function isAuthSessionAbortedError(error: unknown): boolean {
  if (error instanceof AuthSessionAbortedError) return true;
  return error instanceof Error && error.name === 'AuthSessionAbortedError';
}

function isUserSessionActive(user: User | null | undefined): user is User {
  return Boolean(user && auth.currentUser && auth.currentUser.uid === user.uid);
}

async function resolveTokenEmailVerified(user: User): Promise<boolean | undefined> {
  try {
    const tokenResult = await user.getIdTokenResult();
    if (typeof tokenResult.claims?.email_verified === 'boolean') {
      return tokenResult.claims.email_verified;
    }
  } catch {
    // Ignore token claim inspection failures
  }
  return undefined;
}

const inFlightProfileHydrations = new Map<string, Promise<UserProfile>>();

export async function hydrateOrCreateUserProfile(
  user: User,
  isAdmin: boolean
): Promise<UserProfile> {
  if (!isUserSessionActive(user)) {
    throw new AuthSessionAbortedError();
  }

  const safeUid = sanitizeDocId(user.uid, 'usr');
  const existingInFlight = inFlightProfileHydrations.get(safeUid);
  if (existingInFlight) {
    const existingProfile = await existingInFlight;
    return {
      ...existingProfile,
      role: isAdmin ? 'admin' : 'customer',
    };
  }

  const userPath = `users/${safeUid}`;
  const userRef = doc(db, 'users', safeUid);

  const task = (async (): Promise<UserProfile> => {
    try {
      if (!isUserSessionActive(user)) {
        throw new AuthSessionAbortedError();
      }

      const snap = await getDoc(userRef);
      if (!isUserSessionActive(user)) {
        throw new AuthSessionAbortedError();
      }

      const tokenEmailVerified = await resolveTokenEmailVerified(user);
      if (!isUserSessionActive(user)) {
        throw new AuthSessionAbortedError();
      }

      if (snap.exists()) {
        const data = snap.data();
        // Sync emailVerified only when token claim explicitly matches and differs from stored doc
        if (
          typeof tokenEmailVerified === 'boolean' &&
          data.emailVerified !== tokenEmailVerified &&
          isUserSessionActive(user)
        ) {
          await updateDoc(userRef, {
            emailVerified: tokenEmailVerified,
            updatedAt: serverTimestamp(),
          }).catch(() => undefined);
        }

        return {
          id: safeUid,
          name: String(data.name || user.displayName || user.email?.split('@')[0] || 'Customer'),
          email: String(data.email || user.email || ''),
          phone: String(data.phone || ''),
          division: data.division ? String(data.division) : undefined,
          district: data.district ? String(data.district) : undefined,
          thana: data.thana ? String(data.thana) : undefined,
          address: data.address ? String(data.address) : undefined,
          photo: data.photo ? String(data.photo) : (user.photoURL || undefined),
          role: isAdmin ? 'admin' : 'customer',
          emailVerified: Boolean(tokenEmailVerified ?? user.emailVerified),
          createdAt: timestampToIso(data.createdAt),
          updatedAt: timestampToIso(data.updatedAt),
          savedAddresses: Array.isArray(data.savedAddresses) ? (data.savedAddresses as Address[]) : [],
        };
      }

      const displayName = (user.displayName || user.email?.split('@')[0] || 'Customer').trim().slice(0, 120);
      const payload: Record<string, unknown> = {
        uid: safeUid,
        name: displayName || 'Customer',
        email: (user.email || '').trim().slice(0, 254),
        phone: (user.phoneNumber || '').trim().slice(0, 40),
        savedAddresses: [],
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (typeof tokenEmailVerified === 'boolean') {
        payload.emailVerified = tokenEmailVerified;
      }
      if (user.photoURL && user.photoURL.length <= 350000) {
        payload.photo = user.photoURL;
      }

      if (!isUserSessionActive(user)) {
        throw new AuthSessionAbortedError();
      }

      await setDoc(userRef, payload);

      return {
        id: safeUid,
        name: String(payload.name),
        email: String(payload.email),
        phone: String(payload.phone),
        photo: user.photoURL || undefined,
        role: isAdmin ? 'admin' : 'customer',
        emailVerified: Boolean(tokenEmailVerified ?? user.emailVerified),
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        savedAddresses: [],
      };
    } catch (error) {
      if (isAuthSessionAbortedError(error) || !isUserSessionActive(user)) {
        throw new AuthSessionAbortedError();
      }
      handleFirestoreError(error, OperationType.WRITE, userPath);
    }
  })();

  inFlightProfileHydrations.set(safeUid, task);
  try {
    return await task;
  } finally {
    inFlightProfileHydrations.delete(safeUid);
  }
}

export async function updateCustomerProfileInFirestore(
  uid: string,
  updates: Partial<UserProfile>
): Promise<void> {
  const safeUid = sanitizeDocId(uid, 'usr');
  if (!auth.currentUser || sanitizeDocId(auth.currentUser.uid, 'usr') !== safeUid) {
    return;
  }

  const userPath = `users/${safeUid}`;
  const userRef = doc(db, 'users', safeUid);

  const sanitizedUpdates: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };

  if (typeof updates.name === 'string' && updates.name.trim()) {
    sanitizedUpdates.name = updates.name.trim().slice(0, 120);
  }
  if (typeof updates.email === 'string') {
    sanitizedUpdates.email = updates.email.trim().slice(0, 254);
  }
  if (typeof updates.phone === 'string') {
    sanitizedUpdates.phone = updates.phone.trim().slice(0, 40);
  }
  if (typeof updates.division === 'string') {
    sanitizedUpdates.division = updates.division.trim().slice(0, 64);
  }
  if (typeof updates.district === 'string') {
    sanitizedUpdates.district = updates.district.trim().slice(0, 64);
  }
  if (typeof updates.thana === 'string') {
    sanitizedUpdates.thana = updates.thana.trim().slice(0, 64);
  }
  if (typeof updates.address === 'string') {
    sanitizedUpdates.address = updates.address.trim().slice(0, 500);
  }
  if (typeof updates.photo === 'string') {
    sanitizedUpdates.photo = updates.photo.slice(0, 350000);
  }
  if (typeof updates.emailVerified === 'boolean') {
    const tokenEmailVerified = await resolveTokenEmailVerified(auth.currentUser);
    if (tokenEmailVerified === updates.emailVerified) {
      sanitizedUpdates.emailVerified = updates.emailVerified;
    }
  }
  if (Array.isArray(updates.savedAddresses)) {
    sanitizedUpdates.savedAddresses = sanitizeAddresses(updates.savedAddresses);
  }

  try {
    if (!auth.currentUser || sanitizeDocId(auth.currentUser.uid, 'usr') !== safeUid) {
      return;
    }
    await updateDoc(userRef, sanitizedUpdates);
    if (auth.currentUser && typeof updates.name === 'string' && updates.name.trim()) {
      await updateProfile(auth.currentUser, {
        displayName: updates.name.trim().slice(0, 120),
      }).catch(() => undefined);
    }
  } catch (error) {
    if (!auth.currentUser || sanitizeDocId(auth.currentUser.uid, 'usr') !== safeUid) {
      return;
    }
    handleFirestoreError(error, OperationType.UPDATE, userPath);
  }
}

export async function registerCustomerWithEmail(params: {
  name: string;
  email: string;
  password: string;
  phone?: string;
}): Promise<{ user: User; profile: UserProfile; verificationSent: boolean }> {
  const passwordAudit = evaluateStrongPassword(params.password, params.email);
  if (!passwordAudit.isValid) {
    throw new Error(
      passwordAudit.errorMessage ||
        'Password must be at least 8 characters and include uppercase, lowercase, number, and special character.'
    );
  }

  const credential = await createUserWithEmailAndPassword(
    auth,
    params.email.trim(),
    params.password
  );
  const displayName = params.name.trim().slice(0, 120) || 'Customer';
  await updateProfile(credential.user, { displayName });

  let verificationSent = false;
  try {
    await sendEmailVerification(credential.user);
    verificationSent = true;
  } catch (err) {
    console.warn('Email verification could not be dispatched:', err);
  }

  const safeUid = sanitizeDocId(credential.user.uid, 'usr');
  const userRef = doc(db, 'users', safeUid);
  const emailValue = params.email.trim().slice(0, 254);
  const phoneValue = (params.phone || '').trim().slice(0, 40);

  // Wait for any concurrent onAuthStateChanged hydration for this UID so we don't race setDoc
  const pendingHydration = inFlightProfileHydrations.get(safeUid);
  if (pendingHydration) {
    await pendingHydration.catch(() => undefined);
  }

  if (!isUserSessionActive(credential.user)) {
    throw new AuthSessionAbortedError();
  }

  const tokenEmailVerified = await resolveTokenEmailVerified(credential.user);
  const initialPayload: Record<string, unknown> = {
    uid: safeUid,
    name: displayName,
    email: emailValue,
    phone: phoneValue,
    savedAddresses: [],
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  if (typeof tokenEmailVerified === 'boolean') {
    initialPayload.emailVerified = tokenEmailVerified;
  }

  try {
    const existingSnap = await getDoc(userRef);
    if (!isUserSessionActive(credential.user)) {
      throw new AuthSessionAbortedError();
    }
    if (existingSnap.exists()) {
      const updateFields: Record<string, unknown> = {
        name: displayName,
        email: emailValue,
        phone: phoneValue,
        updatedAt: serverTimestamp(),
      };
      if (typeof tokenEmailVerified === 'boolean') {
        updateFields.emailVerified = tokenEmailVerified;
      }
      await updateDoc(userRef, updateFields);
    } else {
      await setDoc(userRef, initialPayload);
    }
  } catch (error) {
    if (isAuthSessionAbortedError(error) || !isUserSessionActive(credential.user)) {
      throw new AuthSessionAbortedError();
    }
    handleFirestoreError(error, OperationType.CREATE, `users/${safeUid}`);
  }

  return {
    user: credential.user,
    verificationSent,
    profile: {
      id: safeUid,
      name: displayName,
      email: emailValue,
      phone: phoneValue,
      role: 'customer',
      emailVerified: Boolean(tokenEmailVerified ?? credential.user.emailVerified),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      savedAddresses: [],
    },
  };
}

export async function loginCustomerWithEmail(
  email: string,
  password: string,
  scope: LoginScope = 'customer'
): Promise<{ user: User; isAdmin: boolean }> {
  const throttle = getLoginThrottleState(scope);
  if (throttle.isLocked) {
    throw new Error(
      `Too many failed sign-in attempts. Please wait ${throttle.remainingSeconds}s before trying again.`
    );
  }

  try {
    const credential = await signInWithEmailAndPassword(auth, email.trim(), password);
    const isAdmin = await checkIsVerifiedAdmin(credential.user, scope === 'admin');
    if (scope === 'admin' && !isAdmin && !isBootstrappedAdminIdentity(credential.user)) {
      await signOut(auth).catch(() => undefined);
      recordFailedLoginAttempt('admin');
      throw new Error(
        'Access denied: This account is not an authorized administrator.'
      );
    }
    clearLoginAttempts(scope);
    return { user: credential.user, isAdmin };
  } catch (error) {
    if (
      error instanceof Error &&
      error.message.startsWith('Access denied:')
    ) {
      throw error;
    }
    const updated = recordFailedLoginAttempt(scope);
    if (updated.isLocked) {
      throw new Error(
        `Too many failed sign-in attempts. Temporarily locked for ${updated.remainingSeconds} seconds.`
      );
    }
    throw error;
  }
}

export async function signInWithGooglePopup(
  scope: LoginScope = 'customer'
): Promise<{ user: User; isAdmin: boolean }> {
  const provider = new GoogleAuthProvider();
  provider.addScope('email');
  provider.addScope('profile');
  provider.setCustomParameters({ prompt: 'select_account' });
  const credential = await signInWithPopup(auth, provider);
  const isAdmin = await checkIsVerifiedAdmin(credential.user, scope === 'admin');
  if (scope === 'admin' && !isAdmin && !isBootstrappedAdminIdentity(credential.user)) {
    await signOut(auth).catch(() => undefined);
    recordFailedLoginAttempt('admin');
    throw new Error(
      'Access denied: This Google account does not have administrator privileges.'
    );
  }
  clearLoginAttempts('customer');
  clearLoginAttempts('admin');
  return { user: credential.user, isAdmin };
}

export async function sendCustomerPasswordReset(email: string): Promise<void> {
  await sendPasswordResetEmail(auth, email.trim());
}

export async function resendCustomerVerificationEmail(): Promise<void> {
  if (!auth.currentUser) {
    throw new Error('Please sign in first to resend the verification email.');
  }
  await sendEmailVerification(auth.currentUser);
}

export async function reloadCustomerVerificationStatus(): Promise<boolean> {
  if (!auth.currentUser) return false;
  await auth.currentUser.reload();
  const verified = Boolean(auth.currentUser?.emailVerified);
  if (verified && auth.currentUser) {
    await auth.currentUser.getIdToken(true).catch(() => undefined);
    await updateCustomerProfileInFirestore(auth.currentUser.uid, { emailVerified: true }).catch(() => undefined);
  }
  return verified;
}

export async function signOutFirebaseCustomer(): Promise<void> {
  await signOut(auth);
}

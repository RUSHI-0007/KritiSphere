import { initializeApp, getApps, FirebaseApp } from 'firebase/app';
import {
  getAuth,
  Auth,
  GoogleAuthProvider,
  signInWithPopup,
  RecaptchaVerifier,
  signInWithPhoneNumber,
  ConfirmationResult,
  linkWithPopup,
  linkWithCredential,
  PhoneAuthProvider,
  User as FirebaseUser,
  signOut as firebaseSignOut,
  onAuthStateChanged,
} from 'firebase/auth';

// Get Firebase config from environment variables or runtime localStorage
export function getFirebaseConfig() {
  try {
    const saved = localStorage.getItem('kritisphere_firebase_config');
    if (saved) {
      const parsed = JSON.parse(saved);
      if (parsed.apiKey && parsed.projectId) {
        return parsed;
      }
    }
  } catch (e) {}

  return {
    apiKey: import.meta.env.VITE_FIREBASE_API_KEY || 'AIzaSyDqIhWlusIUV-uH_qMn6F3u8g1dtORYet8',
    authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || 'kritisphere.firebaseapp.com',
    projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || 'kritisphere',
    storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || 'kritisphere.firebasestorage.app',
    messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '472100305928',
    appId: import.meta.env.VITE_FIREBASE_APP_ID || '1:472100305928:web:f1abb8e24c9cf8f8f125bd',
    measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID || 'G-RMTPSFXGET',
  };
}

let app: FirebaseApp | null = null;
let auth: Auth | null = null;

export function isFirebaseConfigured(): boolean {
  const cfg = getFirebaseConfig();
  return !!(
    cfg.apiKey &&
    cfg.apiKey !== 'YOUR_FIREBASE_API_KEY_HERE' &&
    cfg.projectId &&
    cfg.projectId !== 'your-app-id'
  );
}

export function initializeFirebaseRuntime(): Auth | null {
  const cfg = getFirebaseConfig();
  if (isFirebaseConfigured()) {
    try {
      if (!getApps().length) {
        app = initializeApp(cfg);
      } else {
        app = getApps()[0];
      }
      auth = getAuth(app);
      return auth;
    } catch (err) {
      console.warn('[Firebase] Initialization warning:', err);
    }
  }
  return null;
}

// Initialize on load
initializeFirebaseRuntime();

export { auth };

// Recaptcha verifier cache for Phone Auth
let recaptchaVerifier: RecaptchaVerifier | null = null;

/**
 * Format phone number to E.164 (e.g., +91 99234 55667 -> +919923455667)
 */
export function normalizePhoneNumber(phone: string, defaultCountryCode = '+91'): string {
  const digits = phone.replace(/[^\d+]/g, '');
  if (digits.startsWith('+')) {
    return digits;
  }
  const cleanDigits = digits.replace(/^0+/, '');
  const code = defaultCountryCode.startsWith('+') ? defaultCountryCode : `+${defaultCountryCode}`;
  return `${code}${cleanDigits}`;
}

/**
 * Mask phone number for security display (e.g. +91 99*** **667)
 */
export function maskPhoneNumber(phone: string): string {
  const clean = phone.trim();
  if (clean.length < 8) return clean;
  const prefix = clean.substring(0, 5);
  const suffix = clean.substring(clean.length - 3);
  return `${prefix}*** **${suffix}`;
}

/**
 * Sign in with Google OAuth Popup
 */
export async function signInWithGoogle(): Promise<{
  success: boolean;
  user?: { uid: string; email: string; displayName: string; photoURL: string };
  error?: string;
}> {
  if (isFirebaseConfigured() && auth) {
    try {
      const provider = new GoogleAuthProvider();
      provider.addScope('profile');
      provider.addScope('email');
      const result = await signInWithPopup(auth, provider);
      const user = result.user;
      return {
        success: true,
        user: {
          uid: user.uid,
          email: user.email || '',
          displayName: user.displayName || 'Google User',
          photoURL: user.photoURL || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=250',
        },
      };
    } catch (err: any) {
      console.error('[Firebase Auth] Google Sign-in error:', err);
      let friendlyError = err.message || 'Google Authentication failed. Please try again.';
      if (err.code === 'auth/operation-not-allowed') {
        friendlyError = "Google Authentication is disabled in your Firebase Console. Go to Firebase Console -> Authentication -> Sign-in method -> Click Google -> Toggle Enable -> Save.";
      } else if (err.code === 'auth/unauthorized-domain') {
        friendlyError = `Domain '${window.location.hostname}' is not authorized in Firebase. Go to Firebase Console -> Authentication -> Settings -> Authorized domains -> Add Domain.`;
      }
      return {
        success: false,
        error: friendlyError,
      };
    }
  }

  // Simulated Google Auth Flow for local test mode
  await new Promise((resolve) => setTimeout(resolve, 800));
  const mockUid = `google-${Date.now()}`;
  return {
    success: true,
    user: {
      uid: mockUid,
      email: 'builder.google@krtisphere.com',
      displayName: 'Google Verified User',
      photoURL: 'https://images.unsplash.com/photo-1560250097-0b93528c311a?auto=format&fit=crop&q=80&w=250',
    },
  };
}

/**
 * Setup reCAPTCHA container for Phone Auth
 */
export function setupRecaptcha(containerId: string): RecaptchaVerifier | null {
  if (!isFirebaseConfigured() || !auth) return null;
  try {
    if (recaptchaVerifier) {
      try {
        recaptchaVerifier.clear();
      } catch (e) {}
    }
    recaptchaVerifier = new RecaptchaVerifier(auth, containerId, {
      size: 'invisible',
      callback: () => {
        // reCAPTCHA solved
      },
      'expired-callback': () => {
        console.warn('[Firebase Auth] reCAPTCHA expired');
      },
    });
    return recaptchaVerifier;
  } catch (err) {
    console.error('[Firebase Auth] reCAPTCHA setup error:', err);
    return null;
  }
}

/**
 * Send Phone OTP Code
 */
export async function sendPhoneOtp(
  phoneNumber: string,
  containerId = 'recaptcha-container'
): Promise<{
  success: boolean;
  confirmationResult?: ConfirmationResult | any;
  normalizedPhone: string;
  error?: string;
}> {
  const normalizedPhone = normalizePhoneNumber(phoneNumber);

  if (isFirebaseConfigured() && auth) {
    try {
      const verifier = setupRecaptcha(containerId);
      if (!verifier) {
        throw new Error('reCAPTCHA initialization failed');
      }
      const confirmationResult = await signInWithPhoneNumber(auth, normalizedPhone, verifier);
      return {
        success: true,
        confirmationResult,
        normalizedPhone,
      };
    } catch (err: any) {
      console.error('[Firebase Auth] Send OTP error:', err);
      let friendlyError = err.message || 'Failed to send SMS OTP code.';
      if (err.code === 'auth/operation-not-allowed') {
        friendlyError = "Phone Authentication is disabled in your Firebase Console. Go to Firebase Console -> Authentication -> Sign-in method -> Click Phone -> Toggle Enable -> Save.";
      } else if (err.code === 'auth/unauthorized-domain') {
        friendlyError = `Domain '${window.location.hostname}' is not authorized in Firebase. Go to Firebase Console -> Authentication -> Settings -> Authorized domains -> Add Domain.`;
      } else if (err.code === 'auth/invalid-phone-number') {
        friendlyError = 'Invalid phone number format. Please enter a valid 10-digit mobile number with country code.';
      }
      return {
        success: false,
        normalizedPhone,
        error: friendlyError,
      };
    }
  }

  // Simulated OTP Flow for local demo mode
  await new Promise((resolve) => setTimeout(resolve, 700));
  const mockConfirmation = {
    phoneNumber: normalizedPhone,
    confirm: async (otp: string) => {
      await new Promise((resolve) => setTimeout(resolve, 500));
      // Accepts 123456 or any 6-digit number in demo mode
      if (!/^\d{6}$/.test(otp)) {
        throw new Error('Invalid OTP format. Enter 6 digits.');
      }
      return {
        user: {
          uid: `phone-${Date.now()}`,
          phoneNumber: normalizedPhone,
        },
      };
    },
  };

  return {
    success: true,
    confirmationResult: mockConfirmation,
    normalizedPhone,
  };
}

/**
 * Verify Received OTP Code
 */
export async function verifyPhoneOtp(
  confirmationResult: any,
  otpCode: string
): Promise<{
  success: boolean;
  user?: { uid: string; phoneNumber: string };
  error?: string;
}> {
  if (!confirmationResult || typeof confirmationResult.confirm !== 'function') {
    return { success: false, error: 'OTP session expired. Please request a new OTP.' };
  }

  try {
    const result = await confirmationResult.confirm(otpCode);
    const user = result.user;
    return {
      success: true,
      user: {
        uid: user.uid,
        phoneNumber: user.phoneNumber || confirmationResult.phoneNumber || '',
      },
    };
  } catch (err: any) {
    console.error('[Firebase Auth] Verify OTP error:', err);
    return {
      success: false,
      error: err.message || 'Invalid or expired OTP code. Please try again.',
    };
  }
}

/**
 * Link Google Account to existing user session
 */
export async function linkGoogleToCurrentUser(): Promise<{
  success: boolean;
  email?: string;
  displayName?: string;
  error?: string;
}> {
  if (isFirebaseConfigured() && auth && auth.currentUser) {
    try {
      const provider = new GoogleAuthProvider();
      const result = await linkWithPopup(auth.currentUser, provider);
      return {
        success: true,
        email: result.user.email || '',
        displayName: result.user.displayName || '',
      };
    } catch (err: any) {
      console.error('[Firebase Auth] Link Google error:', err);
      return {
        success: false,
        error: err.message || 'Account linking failed or Google account is already linked.',
      };
    }
  }

  await new Promise((resolve) => setTimeout(resolve, 600));
  return {
    success: true,
    email: 'linked.google@krtisphere.com',
    displayName: 'Google Linked Account',
  };
}

/**
 * Sign out from Firebase Auth
 */
export async function firebaseLogout(): Promise<void> {
  if (isFirebaseConfigured() && auth) {
    try {
      await firebaseSignOut(auth);
    } catch (err) {
      console.warn('[Firebase Auth] Logout error:', err);
    }
  }
}

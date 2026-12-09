import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  browserLocalPersistence,
  browserSessionPersistence,
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  onAuthStateChanged,
  sendPasswordResetEmail,
  setPersistence,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import { auth, isDevDemoAuthAllowed, isFirebaseConfigured } from '../services/firebase';
import { fetchUserLanguage, fetchUserSettings, saveUserProfile } from '../services/firestoreService';
import { useLanguage } from './LanguageContext';
import type { LanguageCode, UserProfile, UserSafetyPreferences } from '../types';

const DEMO_USER_STORAGE_KEY = 'hs_local_demo_user';

interface AuthContextValue {
  user: UserProfile | null;
  firebaseUser: User | null;
  loading: boolean;
  isFirebaseConfigured: boolean;
  isDevDemoAuthAllowed: boolean;
  login: (email: string, password: string, rememberMe: boolean) => Promise<void>;
  signup: (fullName: string, email: string, password: string, rememberMe: boolean) => Promise<void>;
  loginWithGoogle: (rememberMe?: boolean) => Promise<void>;
  sendPasswordReset: (email: string) => Promise<void>;
  enterLocalDemoMode: (name?: string, email?: string) => void;
  updateUserProfile: (updates: {
    displayName: string;
    phoneNumber?: string;
    language: LanguageCode;
    preferences?: UserSafetyPreferences;
  }) => Promise<void>;
  logout: () => Promise<void>;
  getIdToken: () => Promise<string | null>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function mapFirebaseError(err: unknown): string {
  const code = (err as { code?: string })?.code ?? '';
  switch (code) {
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/user-disabled':
      return 'This account has been disabled. Contact support.';
    case 'auth/user-not-found':
    case 'auth/wrong-password':
    case 'auth/invalid-credential':
      return 'Incorrect email or password. Please verify and try again.';
    case 'auth/email-already-in-use':
      return 'An account with this email already exists. Try logging in instead.';
    case 'auth/weak-password':
      return 'Password must be at least 6 characters long.';
    case 'auth/popup-closed-by-user':
      return 'Google sign-in popup was closed before completion.';
    case 'auth/popup-blocked':
      return 'Popup was blocked by your browser. Please allow popups and try again.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Please wait a moment before trying again.';
    case 'auth/network-request-failed':
      return 'Network error while reaching Firebase Authentication.';
    default:
      return err instanceof Error ? err.message : 'Authentication failed. Please try again.';
  }
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { language, setLanguage, wasExplicitlyChosen } = useLanguage();
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    if (!isFirebaseConfigured || !auth) {
      try {
        const storedDemo = localStorage.getItem(DEMO_USER_STORAGE_KEY);
        if (storedDemo) {
          setUser(JSON.parse(storedDemo) as UserProfile);
        }
      } catch {
        // Ignore parse issues
      }
      setLoading(false);
      return;
    }

    const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
      setFirebaseUser(fbUser);
      if (fbUser) {
        const profile: UserProfile = {
          uid: fbUser.uid,
          email: fbUser.email || '',
          displayName: fbUser.displayName || fbUser.email?.split('@')[0] || 'User',
          language,
          isDemoUser: false,
        };
        setUser(profile);
        try {
          if (wasExplicitlyChosen()) {
            await saveUserProfile(fbUser.uid, {
              email: profile.email,
              displayName: profile.displayName,
              language,
            });
          } else {
            const remoteLang = await fetchUserLanguage(fbUser.uid);
            if (remoteLang) {
              setLanguage(remoteLang, false);
            } else {
              await saveUserProfile(fbUser.uid, {
                email: profile.email,
                displayName: profile.displayName,
                language,
              });
            }
          }
          const remoteSettings = await fetchUserSettings(fbUser.uid).catch(() => null);
          if (remoteSettings && (remoteSettings.phoneNumber || remoteSettings.displayName)) {
            setUser((prev) =>
              prev
                ? {
                    ...prev,
                    displayName: remoteSettings.displayName || prev.displayName,
                    phoneNumber: remoteSettings.phoneNumber || fbUser.phoneNumber || undefined,
                  }
                : prev,
            );
          }
        } catch {
          // Non-fatal if Firestore rules/project aren't deployed yet
        }
      } else {
        setUser(null);
      }
      setLoading(false);
    });

    return () => unsubscribe();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const login = async (email: string, password: string, rememberMe: boolean) => {
    if (!isFirebaseConfigured || !auth) {
      throw new Error(
        'Firebase is not configured in frontend/.env. Add VITE_FIREBASE_* keys or use Local Prototype Mode.',
      );
    }
    await setPersistence(auth, rememberMe ? browserLocalPersistence : browserSessionPersistence);
    const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
    await saveUserProfile(cred.user.uid, {
      email: cred.user.email || email.trim(),
      displayName: cred.user.displayName || email.trim().split('@')[0],
      language,
    }).catch(() => undefined);
  };

  const signup = async (
    fullName: string,
    email: string,
    password: string,
    rememberMe: boolean,
  ) => {
    if (!isFirebaseConfigured || !auth) {
      throw new Error(
        'Firebase is not configured in frontend/.env. Add VITE_FIREBASE_* keys or use Local Prototype Mode.',
      );
    }
    await setPersistence(auth, rememberMe ? browserLocalPersistence : browserSessionPersistence);
    const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
    const cleanName = fullName.trim();
    if (cleanName) {
      await updateProfile(cred.user, { displayName: cleanName });
    }
    const profile: UserProfile = {
      uid: cred.user.uid,
      email: cred.user.email || email.trim(),
      displayName: cleanName || email.trim().split('@')[0],
      language,
      isDemoUser: false,
    };
    setUser(profile);
    await saveUserProfile(cred.user.uid, {
      email: profile.email,
      displayName: profile.displayName,
      language,
    }).catch(() => undefined);
  };

  const loginWithGoogle = async (rememberMe = true) => {
    if (!isFirebaseConfigured || !auth) {
      throw new Error(
        'Firebase is not configured in frontend/.env. Add VITE_FIREBASE_* keys or use Local Prototype Mode.',
      );
    }
    await setPersistence(auth, rememberMe ? browserLocalPersistence : browserSessionPersistence);
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });
    const cred = await signInWithPopup(auth, provider);
    await saveUserProfile(cred.user.uid, {
      email: cred.user.email || '',
      displayName: cred.user.displayName || cred.user.email?.split('@')[0] || 'User',
      language,
    }).catch(() => undefined);
  };

  const sendPasswordReset = async (email: string) => {
    if (!isFirebaseConfigured || !auth) {
      throw new Error('Firebase is not configured; password reset requires Firebase Auth.');
    }
    await sendPasswordResetEmail(auth, email.trim());
  };

  const enterLocalDemoMode = (name = 'Prototype User', email = 'demo@huntersshield.local') => {
    if (!isDevDemoAuthAllowed) return;
    const demoUser: UserProfile = {
      uid: 'local-demo-user',
      email,
      displayName: name.trim() || 'Prototype User',
      language,
      isDemoUser: true,
    };
    try {
      localStorage.setItem(DEMO_USER_STORAGE_KEY, JSON.stringify(demoUser));
    } catch {
      // Ignore storage failures
    }
    setUser(demoUser);
  };

  const updateUserProfile = async (updates: {
    displayName: string;
    phoneNumber?: string;
    language: LanguageCode;
    preferences?: UserSafetyPreferences;
  }) => {
    const cleanName = updates.displayName.trim() || user?.displayName || 'User';
    const cleanPhone = updates.phoneNumber?.trim() ?? '';

    if (user?.isDemoUser) {
      const nextUser: UserProfile = {
        ...user,
        displayName: cleanName,
        phoneNumber: cleanPhone || undefined,
        language: updates.language,
      };
      try {
        localStorage.setItem(DEMO_USER_STORAGE_KEY, JSON.stringify(nextUser));
      } catch {
        // Ignore storage failures
      }
      setUser(nextUser);
      return;
    }

    if (firebaseUser) {
      if (cleanName !== (firebaseUser.displayName || '')) {
        await updateProfile(firebaseUser, { displayName: cleanName }).catch(() => undefined);
      }
      await saveUserProfile(firebaseUser.uid, {
        email: firebaseUser.email || user?.email || '',
        displayName: cleanName,
        language: updates.language,
        phoneNumber: cleanPhone,
        preferences: updates.preferences,
      });
      setUser((prev) =>
        prev
          ? {
              ...prev,
              displayName: cleanName,
              phoneNumber: cleanPhone || undefined,
              language: updates.language,
            }
          : prev,
      );
    }
  };

  const logout = async () => {
    try {
      localStorage.removeItem(DEMO_USER_STORAGE_KEY);
    } catch {
      // Ignore
    }
    if (isFirebaseConfigured && auth && firebaseUser) {
      await signOut(auth);
    }
    setUser(null);
  };

  const getIdToken = async (): Promise<string | null> => {
    if (firebaseUser) {
      return firebaseUser.getIdToken();
    }
    if (user?.isDemoUser) {
      return 'DEV_LOCAL_DEMO_TOKEN';
    }
    return null;
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        firebaseUser,
        loading,
        isFirebaseConfigured,
        isDevDemoAuthAllowed,
        login,
        signup,
        loginWithGoogle,
        sendPasswordReset,
        enterLocalDemoMode,
        updateUserProfile,
        logout,
        getIdToken,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}

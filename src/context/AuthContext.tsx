import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import type { User as FirebaseUser } from 'firebase/auth';
import {
  onAuthStateChanged,
  signInWithPopup,
  signInWithEmailAndPassword,
  signOut as firebaseSignOut
} from 'firebase/auth';
import { doc, getDoc, onSnapshot, runTransaction } from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';
import { auth, googleProvider, db, functions } from '../firebase';
import { UserProfile, UserRole } from '../types';
import { translateKey, SupportedLanguage } from '../i18n';

export const BOOTSTRAPPED_ADMIN_EMAIL = 'pranalib2026@gmail.com';

export type AuthStatus =
  | 'loading'
  | 'unauthenticated'
  | 'unauthorized_unknown'
  | 'unauthorized_inactive'
  | 'unauthorized_unverified'
  | 'unauthorized_role'
  | 'unauthorized_permission'
  | 'auth_network_error'
  | 'authenticated';

export function getRoleDashboardPath(role: UserRole): string {
  switch (role) {
    case 'admin':
      return '/admin/dashboard';
    case 'teacher':
      return '/teacher/dashboard';
    case 'parent':
      return '/parent/dashboard';
    case 'officer':
      return '/officer/dashboard';
  }
}

export interface AuthContextType {
  firebaseUser: FirebaseUser | null;
  userProfile: UserProfile | null;
  authStatus: AuthStatus;
  loading: boolean;
  authError: string | null;
  signInWithGoogle: () => Promise<boolean>;
  signInWithEmail: (email: string, password: string) => Promise<boolean>;
  signOut: () => Promise<void>;
  refreshUserProfile: () => Promise<void>;
  clearAuthError: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

function getSavedLanguage(): SupportedLanguage {
  try {
    const saved = localStorage.getItem('yogya_aahar_language');
    if (saved === 'en' || saved === 'kn' || saved === 'hi' || saved === 'mr') return saved;
  } catch {
    // ignore
  }
  return 'en';
}

function formatFirebaseAuthError(error: unknown): string {
  const lang = getSavedLanguage();
  const msg = error instanceof Error ? error.message : String(error);

  if (msg.includes('auth/unauthorized-domain')) {
    const domain =
      typeof window !== 'undefined' && window.location?.hostname
        ? window.location.hostname
        : 'localhost';
    return translateKey(lang, 'auth.unauthorizedDomain', { domain });
  }
  if (
    msg.includes('auth/invalid-credential') ||
    msg.includes('auth/user-not-found') ||
    msg.includes('auth/wrong-password') ||
    msg.includes('auth/invalid-email')
  ) {
    return translateKey(lang, 'auth.invalidCredentials');
  }
  if (msg.includes('auth/operation-not-allowed')) {
    return translateKey(lang, 'auth.operationNotAllowed');
  }
  if (msg.includes('auth/too-many-requests')) {
    return translateKey(lang, 'auth.tooManyRequests');
  }
  if (msg.includes('auth/popup-closed-by-user')) {
    return translateKey(lang, 'auth.popupClosed');
  }
  if (msg.includes('auth/popup-blocked')) {
    return translateKey(lang, 'auth.popupBlocked');
  }
  if (msg.includes('network-request-failed') || msg.includes('client is offline')) {
    return translateKey(lang, 'auth.networkError');
  }
  return msg;
}

/**
 * Fallback provisioning via Firestore Security Rules-enforced atomic transaction
 * when Cloud Functions are not deployed in the current environment.
 * Unknown Gmail accounts are still rejected both here and by firestore.rules.
 */
async function provisionViaFirestoreTransaction(user: FirebaseUser): Promise<UserProfile | null> {
  const emailLower = (user.email || '').trim().toLowerCase();
  if (!emailLower) return null;

  const now = new Date().toISOString();
  const userRef = doc(db, 'users', user.uid);
  const inviteRef = doc(db, 'userInvites', emailLower);

  return await runTransaction(db, async (tx) => {
    const existingUserSnap = await tx.get(userRef);
    if (existingUserSnap.exists()) {
      const data = existingUserSnap.data() as UserProfile;
      return {
        ...data,
        uid: user.uid,
        active: data.active !== false
      };
    }

    if (emailLower === BOOTSTRAPPED_ADMIN_EMAIL) {
      const adminProfile: UserProfile = {
        uid: user.uid,
        email: emailLower,
        displayName: user.displayName || 'State Administrator',
        role: 'admin',
        active: true,
        linkedStudentIds: [],
        createdAt: now,
        updatedAt: now,
        ...(user.photoURL ? { photoURL: user.photoURL } : {})
      };
      tx.set(userRef, adminProfile);
      return adminProfile;
    }

    const inviteSnap = await tx.get(inviteRef);
    if (!inviteSnap.exists()) {
      return null;
    }

    const invite = inviteSnap.data() as {
      displayName?: string;
      assignedRole: UserRole;
      centreId?: string | null;
      centreName?: string | null;
      district?: string | null;
      linkedStudentIds?: string[];
      active: boolean;
      status: string;
    };

    const newProfile: UserProfile = {
      uid: user.uid,
      email: emailLower,
      displayName: invite.displayName || user.displayName || emailLower.split('@')[0],
      role: invite.assignedRole,
      active: invite.active !== false,
      linkedStudentIds: Array.isArray(invite.linkedStudentIds) ? invite.linkedStudentIds : [],
      createdAt: now,
      updatedAt: now,
      ...(invite.centreId ? { centreId: invite.centreId } : {}),
      ...(invite.centreName ? { centreName: invite.centreName } : {}),
      ...(invite.district ? { district: invite.district } : {}),
      ...(user.photoURL ? { photoURL: user.photoURL } : {})
    };

    tx.set(userRef, newProfile);
    if (invite.status === 'pending' && invite.active === true) {
      tx.update(inviteRef, {
        status: 'claimed',
        claimedByUid: user.uid,
        claimedAt: now,
        updatedAt: now
      });
    }

    return newProfile;
  });
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [authStatus, setAuthStatus] = useState<AuthStatus>('loading');
  const [authError, setAuthError] = useState<string | null>(null);

  const resolveAndProvisionUser = useCallback(async (user: FirebaseUser): Promise<UserProfile | null> => {
    const emailLower = (user.email || '').trim().toLowerCase();
    if (!emailLower) {
      setUserProfile(null);
      setAuthStatus('unauthorized_unverified');
      return null;
    }

    try {
      // 1. Check existing Firestore profile first (supports both Google and Admin-created Email/Password users)
      const userSnap = await getDoc(doc(db, 'users', user.uid));
      if (userSnap.exists()) {
        const profile = { ...(userSnap.data() as UserProfile), uid: user.uid };
        if (!['admin', 'teacher', 'parent', 'officer'].includes(profile.role)) {
          setUserProfile(null);
          setAuthStatus('unauthorized_role');
          return null;
        }
        setUserProfile(profile);
        setAuthStatus(profile.active === true ? 'authenticated' : 'unauthorized_inactive');
        return profile;
      }

      if (!user.emailVerified) {
        setUserProfile(null);
        setAuthStatus('unauthorized_unverified');
        return null;
      }

      // 2. First-time sign-in: try trusted Cloud Function first
      let provisioned: UserProfile | null = null;
      try {
        const provisionFn = httpsCallable<undefined, { profile: UserProfile }>(
          functions,
          'provisionAuthenticatedUser'
        );
        const result = await provisionFn();
        provisioned = result.data?.profile || null;
      } catch (fnErr: unknown) {
        const errCode = (fnErr as { code?: string })?.code || '';
        const errMsg = fnErr instanceof Error ? fnErr.message : String(fnErr);

        // If Cloud Function explicitly denied an unknown Gmail account, do not fall back
        if (
          errCode.includes('permission-denied') ||
          errMsg.includes('not registered or invited')
        ) {
          setUserProfile(null);
          setAuthStatus('unauthorized_unknown');
          return null;
        }

        // Cloud Function not deployed / unavailable -> use Firestore-rules-enforced invite claim
        provisioned = await provisionViaFirestoreTransaction(user);
      }

      if (!provisioned) {
        setUserProfile(null);
        setAuthStatus('unauthorized_unknown');
        return null;
      }

      setUserProfile(provisioned);
      setAuthStatus(provisioned.active === true ? 'authenticated' : 'unauthorized_inactive');
      return provisioned;
    } catch (err) {
      console.error('Error verifying user profile:', err);
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.includes('permission-denied') || msg.includes('insufficient permissions')) {
        setAuthError(formatFirebaseAuthError(err));
        setUserProfile(null);
        setAuthStatus('unauthorized_permission');
        return null;
      }
      if (
        msg.includes('network-request-failed') ||
        msg.includes('client is offline') ||
        msg.includes('unavailable')
      ) {
        setAuthError(formatFirebaseAuthError(err));
        setUserProfile(null);
        setAuthStatus('auth_network_error');
        return null;
      }
      setAuthError(formatFirebaseAuthError(err));
      setUserProfile(null);
      setAuthStatus('unauthorized_unknown');
      return null;
    }
  }, []);

  useEffect(() => {
    let unsubscribeProfile: (() => void) | null = null;

    const unsubscribeAuth = onAuthStateChanged(auth, async (user: FirebaseUser | null) => {
      if (unsubscribeProfile) {
        unsubscribeProfile();
        unsubscribeProfile = null;
      }

      setFirebaseUser(user);

      if (!user) {
        setUserProfile(null);
        setAuthStatus('unauthenticated');
        return;
      }

      setAuthStatus('loading');
      const profile = await resolveAndProvisionUser(user);

      if (profile) {
        // Real-time listener on users/{uid} so role/centre/activation changes apply immediately
        unsubscribeProfile = onSnapshot(
          doc(db, 'users', user.uid),
          (snap) => {
            if (!snap.exists()) {
              setUserProfile(null);
              setAuthStatus('unauthorized_unknown');
              return;
            }
            const liveProfile = { ...(snap.data() as UserProfile), uid: user.uid };
            setUserProfile(liveProfile);
            setAuthStatus(liveProfile.active === true ? 'authenticated' : 'unauthorized_inactive');
          },
          (err) => {
            console.warn('User profile subscription error:', err);
          }
        );
      }
    });

    return () => {
      unsubscribeAuth();
      if (unsubscribeProfile) unsubscribeProfile();
    };
  }, [resolveAndProvisionUser]);

  const signInWithGoogle = useCallback(async (): Promise<boolean> => {
    try {
      setAuthError(null);
      setAuthStatus('loading');
      const credential = await signInWithPopup(auth, googleProvider);
      if (!credential.user) {
        setAuthStatus('unauthenticated');
        return false;
      }
      const profile = await resolveAndProvisionUser(credential.user);
      return Boolean(profile && profile.active === true);
    } catch (err) {
      console.warn('Google sign-in failed:', err);
      setAuthError(formatFirebaseAuthError(err));
      setAuthStatus(auth.currentUser ? 'unauthorized_unknown' : 'unauthenticated');
      return false;
    }
  }, [resolveAndProvisionUser]);

  const signInWithEmail = useCallback(
    async (email: string, password: string): Promise<boolean> => {
      try {
        setAuthError(null);
        setAuthStatus('loading');
        const credential = await signInWithEmailAndPassword(auth, email.trim(), password);
        if (!credential.user) {
          setAuthStatus('unauthenticated');
          return false;
        }
        const profile = await resolveAndProvisionUser(credential.user);
        return Boolean(profile && profile.active === true);
      } catch (err) {
        console.warn('Email/password sign-in failed:', err);
        setAuthError(formatFirebaseAuthError(err));
        setAuthStatus(auth.currentUser ? 'unauthorized_unknown' : 'unauthenticated');
        return false;
      }
    },
    [resolveAndProvisionUser]
  );

  const signOut = useCallback(async (): Promise<void> => {
    try {
      await firebaseSignOut(auth);
    } finally {
      setFirebaseUser(null);
      setUserProfile(null);
      setAuthError(null);
      setAuthStatus('unauthenticated');
    }
  }, []);

  const refreshUserProfile = useCallback(async (): Promise<void> => {
    if (auth.currentUser) {
      await resolveAndProvisionUser(auth.currentUser);
    }
  }, [resolveAndProvisionUser]);

  const clearAuthError = useCallback(() => setAuthError(null), []);

  const loading = authStatus === 'loading';

  return (
    <AuthContext.Provider
      value={{
        firebaseUser,
        userProfile,
        authStatus,
        loading,
        authError,
        signInWithGoogle,
        signInWithEmail,
        signOut,
        refreshUserProfile,
        clearAuthError
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

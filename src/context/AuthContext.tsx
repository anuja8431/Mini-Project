import React, { createContext, useContext, useEffect, useState, useMemo, useCallback } from 'react';
import {
  User as FirebaseUser,
  onAuthStateChanged,
  signInWithPopup,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut as firebaseSignOut
} from 'firebase/auth';
import { doc, getDoc, setDoc, updateDoc } from 'firebase/firestore';
import { auth, googleProvider, db, testConnection } from '../firebase';
import { UserProfile, UserRole, AnganwadiCentre } from '../types';
import { initializeSeedDataIfEmpty, getCentres } from '../services/dataService';

export interface AuthContextType {
  firebaseUser: FirebaseUser | null;
  userProfile: UserProfile | null;
  loading: boolean;
  authError: string | null;
  registrationError: string | null;
  activeRole: UserRole;
  isDemoMode: boolean;
  isAdmin: boolean;
  isTeacher: boolean;
  isParent: boolean;
  isOfficer: boolean;
  availableCentres: AnganwadiCentre[];
  selectedCentre: AnganwadiCentre | null;
  signInWithGoogle: () => Promise<boolean>;
  signInWithEmail: (email: string, password: string) => Promise<boolean>;
  signUpWithEmail: (
    email: string,
    password: string,
    displayName: string,
    role?: UserRole,
    centreId?: string,
    centreName?: string
  ) => Promise<boolean>;
  signOut: () => Promise<void>;
  switchRole: (role: UserRole, centreId?: string) => void;
  updateUserRole: (newRole: UserRole, centreId?: string, centreName?: string) => Promise<boolean>;
  verifyUserProfile: (
    uid: string,
    fallbackEmail?: string | null,
    fallbackDisplayName?: string | null
  ) => Promise<UserProfile | null>;
  ensureAuthenticated: (requiredRole?: UserRole) => boolean;
  setSelectedCentre: (centre: AnganwadiCentre | null) => void;
  refreshData: () => Promise<void>;
  clearAuthError: () => void;
  clearRegistrationError: () => void;
  isHelpOpen: boolean;
  setIsHelpOpen: (open: boolean) => void;
  openHelp: () => void;
  closeHelp: () => void;
  toggleHelp: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// Pre-defined personas for each role for instant demonstration & evaluation
export const DEMO_PERSONAS: Record<UserRole, { profile: UserProfile; centreCode: string }> = {
  admin: {
    profile: {
      uid: 'demo_admin_uid',
      email: 'admin.poshan@anganwadi.gov.in',
      displayName: 'State Administrator (WCD)',
      role: 'admin',
      phone: '+91 99880 12345',
      createdAt: new Date().toISOString()
    },
    centreCode: 'ALL'
  },
  teacher: {
    profile: {
      uid: 'teacher_sunita_104',
      email: 'sunita.teacher@anganwadi.gov.in',
      displayName: 'Sunita Devi (Anganwadi Worker)',
      role: 'teacher',
      centreId: '', // Filled dynamically
      centreName: 'Rampur Model Anganwadi Centre',
      phone: '+91 98765 43210',
      createdAt: new Date().toISOString()
    },
    centreCode: 'AWC-RAM-104'
  },
  parent: {
    profile: {
      uid: 'parent_meena_202',
      email: 'meena.sharma.parent@gmail.com',
      displayName: 'Meena Sharma (Parent of Aarav, 4y)',
      role: 'parent',
      centreId: '', // Filled dynamically
      centreName: 'Rampur Model Anganwadi Centre',
      phone: '+91 91234 56789',
      createdAt: new Date().toISOString()
    },
    centreCode: 'AWC-RAM-104'
  },
  officer: {
    profile: {
      uid: 'officer_rajesh_cdpo',
      email: 'rajesh.kumar.cdpo@gov.in',
      displayName: 'Rajesh Kumar (CDPO / District Officer)',
      role: 'officer',
      phone: '+91 94150 98765',
      createdAt: new Date().toISOString()
    },
    centreCode: 'ALL'
  }
};

/**
 * Standardized mapping of Firebase Auth and Firestore error codes to human-readable user messages
 */
export function formatAuthError(error: unknown): string {
  if (!error) return 'An unexpected authentication error occurred.';
  const rawMsg = error instanceof Error ? error.message : String(error);

  // Email already in use
  if (
    rawMsg.includes('auth/email-already-in-use') ||
    rawMsg.includes('email-already-in-use') ||
    rawMsg.includes('already exists')
  ) {
    return 'This email address is already in use. Please sign in with your password, or use Google sign-in.';
  }

  // Permissions / Firestore security rules
  if (
    rawMsg.includes('permission-denied') ||
    rawMsg.includes('Missing or insufficient permissions') ||
    rawMsg.includes('missing-permissions')
  ) {
    return 'You do not have sufficient permissions to access or update this data. Please sign in with an authorized account.';
  }

  // Invalid credentials or user not found
  if (
    rawMsg.includes('auth/invalid-credential') ||
    rawMsg.includes('auth/user-not-found') ||
    rawMsg.includes('user-not-found') ||
    rawMsg.includes('invalid-credential')
  ) {
    return 'Invalid email address or password. Please verify your credentials and try again.';
  }

  // Wrong password
  if (rawMsg.includes('auth/wrong-password') || rawMsg.includes('wrong-password')) {
    return 'Incorrect password. Please verify your password and try again.';
  }

  // Weak password
  if (rawMsg.includes('auth/weak-password') || rawMsg.includes('weak-password')) {
    return 'Password is too weak. Please choose a password with at least 6 characters.';
  }

  // Invalid email format
  if (rawMsg.includes('auth/invalid-email') || rawMsg.includes('invalid-email')) {
    return 'The email format is invalid. Please enter a valid email address (e.g., name@example.com).';
  }

  // Rate limiting / too many requests
  if (rawMsg.includes('auth/too-many-requests') || rawMsg.includes('too-many-requests')) {
    return 'Access has been temporarily restricted due to multiple failed login attempts. Please try again in a few minutes.';
  }

  // Operation not allowed (e.g. provider disabled)
  if (rawMsg.includes('auth/operation-not-allowed') || rawMsg.includes('operation-not-allowed')) {
    return 'Email/Password sign-in is disabled in Firebase Console. Please enable Email/Password under Authentication > Sign-in method.';
  }

  // Popups
  if (rawMsg.includes('auth/popup-closed-by-user') || rawMsg.includes('popup-closed-by-user')) {
    return 'Sign-in popup was closed before completing authentication.';
  }

  if (rawMsg.includes('auth/popup-blocked') || rawMsg.includes('popup-blocked')) {
    return 'Sign-in popup was blocked by your browser. Please allow popups for this site.';
  }

  // Network offline
  if (rawMsg.includes('network-request-failed') || rawMsg.includes('client is offline')) {
    return 'Network connection issue. Please check your internet connection.';
  }

  return rawMsg;
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [activeRole, setActiveRole] = useState<UserRole>('admin');
  const [isDemoMode, setIsDemoMode] = useState<boolean>(true);
  const [loading, setLoading] = useState<boolean>(true);
  const [authError, setAuthError] = useState<string | null>(null);
  const [registrationError, setRegistrationError] = useState<string | null>(null);
  const [availableCentres, setAvailableCentres] = useState<AnganwadiCentre[]>([]);
  const [selectedCentre, setSelectedCentre] = useState<AnganwadiCentre | null>(null);
  const [isHelpOpen, setIsHelpOpen] = useState<boolean>(false);
  const openHelp = () => setIsHelpOpen(true);
  const closeHelp = () => setIsHelpOpen(false);
  const toggleHelp = () => setIsHelpOpen((prev) => !prev);

  // Load registered centres & initial seed data safely
  const loadCentresAndInitialData = async () => {
    try {
      await testConnection();
      await initializeSeedDataIfEmpty();
      const centres = await getCentres();
      setAvailableCentres(centres);

      if (centres.length > 0) {
        const primary = centres[0];
        DEMO_PERSONAS.teacher.profile.centreId = primary.id;
        DEMO_PERSONAS.teacher.profile.centreName = primary.name;
        DEMO_PERSONAS.parent.profile.centreId = primary.id;
        DEMO_PERSONAS.parent.profile.centreName = primary.name;

        setSelectedCentre((prev) => prev || primary);
      }
    } catch (err) {
      console.warn('Notice: Loading centres fallback:', err);
    }
  };

  /**
   * Pre-flight Guard: ensures users are properly authenticated before attempting
   * to fetch or mutate sensitive data from Firestore.
   */
  const ensureAuthenticated = useCallback(
    (requiredRole?: UserRole): boolean => {
      if (!auth.currentUser) {
        setAuthError('Authentication required: Please sign in to access or modify this data.');
        return false;
      }

      if (requiredRole && activeRole !== requiredRole && activeRole !== 'admin') {
        setAuthError(`Access restricted: This action requires the "${requiredRole}" role.`);
        return false;
      }

      return true;
    },
    [activeRole]
  );

  /**
   * Verify and load user profile against the 'users' Firestore collection upon login.
   * Ensures user is authenticated before attempting sensitive read.
   */
  const verifyUserProfile = useCallback(
    async (
      uid: string,
      fallbackEmail?: string | null,
      fallbackDisplayName?: string | null
    ): Promise<UserProfile | null> => {
      // Check: Ensure user is authenticated before attempting Firestore read
      if (!auth.currentUser && !uid) {
        setAuthError('Authentication required to verify profile data.');
        return null;
      }

      try {
        const userDocRef = doc(db, 'users', uid);
        const snap = await getDoc(userDocRef);

        const isBootstrappedAdmin =
          fallbackEmail === 'pranalib2026@gmail.com' ||
          auth.currentUser?.email === 'pranalib2026@gmail.com';

        if (snap.exists()) {
          const data = snap.data() as UserProfile;

          // Verify role integrity
          let verifiedRole: UserRole = data.role;
          const validRoles: UserRole[] = ['admin', 'teacher', 'parent', 'officer'];
          if (!validRoles.includes(verifiedRole)) {
            verifiedRole = 'parent';
          }

          // Auto-upgrade authorized system administrator
          if (isBootstrappedAdmin && verifiedRole !== 'admin') {
            verifiedRole = 'admin';
            try {
              await updateDoc(userDocRef, { role: 'admin' });
            } catch (updateErr) {
              console.warn('Could not update admin role flag in Firestore:', updateErr);
            }
          }

          const verifiedProfile: UserProfile = {
            ...data,
            uid,
            role: verifiedRole,
            email: data.email || fallbackEmail || auth.currentUser?.email || ''
          };

          setUserProfile(verifiedProfile);
          setActiveRole(verifiedRole);
          return verifiedProfile;
        } else {
          // Document missing in 'users' collection: provision fresh record safely
          const newProfile: UserProfile = {
            uid,
            email: fallbackEmail || auth.currentUser?.email || 'user@anganwadi.gov.in',
            displayName:
              fallbackDisplayName ||
              auth.currentUser?.displayName ||
              fallbackEmail?.split('@')[0] ||
              'Authorized User',
            role: isBootstrappedAdmin ? 'admin' : 'parent',
            createdAt: new Date().toISOString(),
            photoURL: auth.currentUser?.photoURL || undefined
          };

          try {
            await setDoc(userDocRef, newProfile);
          } catch (writeErr) {
            console.warn('Could not write initial user profile document:', writeErr);
          }

          setUserProfile(newProfile);
          setActiveRole(newProfile.role);
          return newProfile;
        }
      } catch (err: unknown) {
        console.warn('Notice: Firestore user profile verification issue:', err);
        const friendly = formatAuthError(err);
        setAuthError(friendly);

        // Safe fallback profile
        const isBootstrappedAdmin =
          fallbackEmail === 'pranalib2026@gmail.com' ||
          auth.currentUser?.email === 'pranalib2026@gmail.com';
        const fallback: UserProfile = {
          uid,
          email: fallbackEmail || auth.currentUser?.email || '',
          displayName: fallbackDisplayName || auth.currentUser?.displayName || 'Authorized User',
          role: isBootstrappedAdmin ? 'admin' : 'parent',
          createdAt: new Date().toISOString()
        };
        setUserProfile(fallback);
        setActiveRole(fallback.role);
        return fallback;
      }
    },
    []
  );

  useEffect(() => {
    loadCentresAndInitialData();

    // Listen to Firebase Auth state changes
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);

      if (user) {
        setIsDemoMode(false);
        await verifyUserProfile(user.uid, user.email, user.displayName);
      } else {
        // Fallback to Demo Admin for previewing capabilities safely
        setIsDemoMode(true);
        setUserProfile(DEMO_PERSONAS.admin.profile);
        setActiveRole('admin');
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, [verifyUserProfile]);

  /**
   * Sign in using Email and Password with mapped user-friendly error state
   */
  const signInWithEmail = async (email: string, password: string): Promise<boolean> => {
    try {
      setLoading(true);
      setAuthError(null);
      setRegistrationError(null);

      const userCredential = await signInWithEmailAndPassword(auth, email.trim(), password);
      const user = userCredential.user;

      // Verify user profile against 'users' collection in Firestore
      await verifyUserProfile(user.uid, user.email, user.displayName);
      setIsDemoMode(false);
      return true;
    } catch (err: unknown) {
      console.warn('Email/Password Sign-In failed:', err);
      const friendlyMsg = formatAuthError(err);
      setAuthError(friendlyMsg);
      return false;
    } finally {
      setLoading(false);
    }
  };

  /**
   * Register a new user with Email and Password.
   * Maps error codes like 'auth/email-already-in-use' and exposes them via registrationError state.
   */
  const signUpWithEmail = async (
    email: string,
    password: string,
    displayName: string,
    role: UserRole = 'parent',
    centreId?: string,
    centreName?: string
  ): Promise<boolean> => {
    try {
      setLoading(true);
      setAuthError(null);
      setRegistrationError(null);

      const userCredential = await createUserWithEmailAndPassword(auth, email.trim(), password);
      const user = userCredential.user;

      const isBootstrappedAdmin = email.trim() === 'pranalib2026@gmail.com';
      const assignedRole = isBootstrappedAdmin ? 'admin' : role;

      const profile: UserProfile = {
        uid: user.uid,
        email: user.email || email.trim(),
        displayName: displayName.trim() || email.split('@')[0],
        role: assignedRole,
        centreId: centreId || undefined,
        centreName: centreName || undefined,
        createdAt: new Date().toISOString()
      };

      // Store verified profile in 'users' collection
      try {
        await setDoc(doc(db, 'users', user.uid), profile);
      } catch (writeErr) {
        console.warn('Notice: Could not write new user profile to Firestore:', writeErr);
      }

      setUserProfile(profile);
      setActiveRole(profile.role);
      setIsDemoMode(false);
      return true;
    } catch (err: unknown) {
      console.warn('Email Registration failed:', err);
      const friendlyMsg = formatAuthError(err);
      // Expose to dedicated registrationError state for UI components
      setRegistrationError(friendlyMsg);
      setAuthError(friendlyMsg);
      return false;
    } finally {
      setLoading(false);
    }
  };

  /**
   * Google Authentication popup login with human-readable error messages
   */
  const signInWithGoogle = async (): Promise<boolean> => {
    try {
      setLoading(true);
      setAuthError(null);
      setRegistrationError(null);
      const userCredential = await signInWithPopup(auth, googleProvider);
      const user = userCredential.user;

      // Verify user profile against 'users' collection in Firestore
      await verifyUserProfile(user.uid, user.email, user.displayName);
      setIsDemoMode(false);
      return true;
    } catch (err: unknown) {
      console.warn('Google Sign In error:', err);
      const friendlyMsg = formatAuthError(err);
      setAuthError(friendlyMsg);
      return false;
    } finally {
      setLoading(false);
    }
  };

  /**
   * Sign out of Firebase Auth cleanly and reset errors
   */
  const signOut = async (): Promise<void> => {
    try {
      setLoading(true);
      await firebaseSignOut(auth);
      setFirebaseUser(null);
      setIsDemoMode(true);
      setUserProfile(DEMO_PERSONAS.admin.profile);
      setActiveRole('admin');
      setAuthError(null);
      setRegistrationError(null);
    } catch (err) {
      console.warn('Sign Out failed:', err);
    } finally {
      setLoading(false);
    }
  };

  // Switch demo persona or active role view
  const switchRole = (role: UserRole, targetCentreId?: string) => {
    setAuthError(null);
    setRegistrationError(null);
    setActiveRole(role);
    const persona = DEMO_PERSONAS[role];

    let targetCentre = selectedCentre;
    if (targetCentreId && availableCentres.length > 0) {
      const found = availableCentres.find((c) => c.id === targetCentreId);
      if (found) targetCentre = found;
    } else if (availableCentres.length > 0 && !targetCentre) {
      targetCentre = availableCentres[0];
    }

    if (targetCentre) {
      setSelectedCentre(targetCentre);
    }

    const updatedProfile: UserProfile = {
      ...(userProfile || persona.profile),
      role,
      displayName: isDemoMode ? persona.profile.displayName : (userProfile?.displayName || persona.profile.displayName),
      email: isDemoMode ? persona.profile.email : (userProfile?.email || persona.profile.email),
      centreId: targetCentre?.id || persona.profile.centreId,
      centreName: targetCentre?.name || persona.profile.centreName
    };

    setUserProfile(updatedProfile);
  };

  // Persist user role changes to Firestore safely with authentication check
  const updateUserRole = async (
    newRole: UserRole,
    centreId?: string,
    centreName?: string
  ): Promise<boolean> => {
    if (!ensureAuthenticated('admin')) {
      return false;
    }

    try {
      if (firebaseUser) {
        const userDocRef = doc(db, 'users', firebaseUser.uid);
        const updates: Partial<UserProfile> = { role: newRole };
        if (centreId !== undefined) updates.centreId = centreId;
        if (centreName !== undefined) updates.centreName = centreName;

        await updateDoc(userDocRef, updates);
      }

      setActiveRole(newRole);
      setUserProfile((prev) => (prev ? { ...prev, role: newRole, centreId, centreName } : null));
      return true;
    } catch (err: unknown) {
      console.warn('Failed to update user role:', err);
      const friendlyMsg = formatAuthError(err);
      setAuthError(friendlyMsg);
      return false;
    }
  };

  const clearAuthError = () => {
    setAuthError(null);
  };

  const clearRegistrationError = () => {
    setRegistrationError(null);
  };

  const refreshData = async () => {
    await loadCentresAndInitialData();
  };

  // Role boolean helper getters
  const isAdmin = useMemo(() => activeRole === 'admin', [activeRole]);
  const isTeacher = useMemo(() => activeRole === 'teacher', [activeRole]);
  const isParent = useMemo(() => activeRole === 'parent', [activeRole]);
  const isOfficer = useMemo(() => activeRole === 'officer', [activeRole]);

  return (
    <AuthContext.Provider
      value={{
        firebaseUser,
        userProfile,
        loading,
        authError,
        registrationError,
        activeRole,
        isDemoMode,
        isAdmin,
        isTeacher,
        isParent,
        isOfficer,
        availableCentres,
        selectedCentre,
        signInWithGoogle,
        signInWithEmail,
        signUpWithEmail,
        signOut,
        switchRole,
        updateUserRole,
        verifyUserProfile,
        ensureAuthenticated,
        setSelectedCentre,
        refreshData,
        clearAuthError,
        clearRegistrationError,
        isHelpOpen,
        setIsHelpOpen,
        openHelp,
        closeHelp,
        toggleHelp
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

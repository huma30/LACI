import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import {
  User,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut as firebaseSignOut,
  sendPasswordResetEmail,
  createUserWithEmailAndPassword,
  sendEmailVerification,
  updateProfile,
} from 'firebase/auth';
import { initializeApp, getApps } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { deleteDoc, doc, onSnapshot, setDoc } from 'firebase/firestore';
import { auth, db, FIREBASE_CONFIG } from '../services/firebase';
import { AdminUser, Role } from '../types';
import { OperationType, reportFirestoreError } from '../services/errorService';
import {
  canAssignStaffRole,
  canManageStaffMember,
  OWNER_EMAIL,
  resolveTenantId,
} from '../utils/authHelpers';

export { OWNER_EMAIL };

export interface CreateStaffResult {
  uid: string;
  verificationSent: boolean;
}

interface AuthContextType {
  currentUser: User | null;
  adminProfile: AdminUser | null;
  tenantId: string;
  pendingVerificationEmail: string | null;
  isLoading: boolean;
  isAuthReady: boolean;
  isFirestoreAuthorized: boolean;
  isLoginOpen: boolean;
  authError: string | null;
  openLogin: () => void;
  closeLogin: () => void;
  signIn: (email: string, pass: string) => Promise<void>;
  signInWithGoogle: () => Promise<void>;
  registerWithPassword: (email: string, pass: string, name: string) => Promise<void>;
  resendVerificationEmail: () => Promise<void>;
  refreshVerificationStatus: () => Promise<boolean>;
  signOut: () => Promise<void>;
  sendPasswordReset: (email: string) => Promise<void>;
  createStaffAccount: (
    email: string,
    pass: string,
    name: string,
    role: Role
  ) => Promise<CreateStaffResult>;
  updateStaffAccount: (
    target: AdminUser,
    updates: { role?: Role; isActive?: boolean; name?: string }
  ) => Promise<void>;
  deleteStaffAccount: (target: AdminUser) => Promise<void>;
  hasRole: (allowedRoles: Role[]) => boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [adminProfile, setAdminProfile] = useState<AdminUser | null>(null);
  const [pendingVerificationEmail, setPendingVerificationEmail] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isAuthReady, setIsAuthReady] = useState(false);
  const [isLoginOpen, setIsLoginOpen] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const profileUnsubRef = useRef<(() => void) | null>(null);
  const lastLoginSyncedUidRef = useRef<string | null>(null);
  const retainLoginOnSignOutRef = useRef<boolean>(false);

  const cleanupProfileListener = useCallback(() => {
    if (profileUnsubRef.current) {
      profileUnsubRef.current();
      profileUnsubRef.current = null;
    }
  }, []);

  const rejectSession = useCallback(
    async (message: string, shouldSignOutFirebase: boolean) => {
      cleanupProfileListener();
      setAuthError(message);
      setAdminProfile(null);
      setIsLoginOpen(true);
      setIsLoading(false);
      setIsAuthReady(true);

      if (shouldSignOutFirebase && auth.currentUser) {
        retainLoginOnSignOutRef.current = true;
        try {
          await firebaseSignOut(auth);
        } catch {
          // Ignore sign-out errors while rejecting access
        }
      }
    },
    [cleanupProfileListener]
  );

  const attachRealtimeAdminProfile = useCallback(
    (user: User) => {
      const startListener = (allowTokenRefreshRetry: boolean) => {
        cleanupProfileListener();

        if (!user.emailVerified) {
          setPendingVerificationEmail(user.email || null);
          setAdminProfile(null);
          setIsLoading(false);
          setIsAuthReady(true);
          return;
        }

        setPendingVerificationEmail(null);
        const adminRef = doc(db, 'admins', user.uid);
        let ownerBootstrapAttempted = false;

        profileUnsubRef.current = onSnapshot(
          adminRef,
          (adminSnap) => {
            if (adminSnap.exists()) {
              const raw = adminSnap.data() as Omit<AdminUser, 'id'>;
              if (!raw.isActive) {
                void rejectSession(
                  'Akun kasir/admin Anda saat ini dinonaktifkan oleh Owner/Admin.',
                  true
                );
                return;
              }

              const hydratedProfile: AdminUser = {
                id: adminSnap.id,
                uid: raw.uid || user.uid,
                tenantId: resolveTenantId(raw.tenantId),
                email: raw.email,
                name: raw.name,
                role: raw.role,
                isActive: raw.isActive,
                lastLoginAt: raw.lastLoginAt,
                createdAt: raw.createdAt,
                updatedAt: raw.updatedAt,
              };

              setAuthError(null);
              setIsLoginOpen(false);
              setAdminProfile(hydratedProfile);
              setIsLoading(false);
              setIsAuthReady(true);

              // Sync lastLoginAt once per sign-in session (outside snapshot recursion)
              if (lastLoginSyncedUidRef.current !== user.uid) {
                lastLoginSyncedUidRef.current = user.uid;
                const now = new Date().toISOString();
                void setDoc(
                  adminRef,
                  {
                    tenantId: hydratedProfile.tenantId,
                    lastLoginAt: now,
                    updatedAt: now,
                  },
                  { merge: true }
                ).catch((err) => {
                  reportFirestoreError(err, OperationType.UPDATE, `admins/${user.uid}`);
                });
              }
            } else {
              const isOwner = user.email?.toLowerCase() === OWNER_EMAIL.toLowerCase();
              if (isOwner && !ownerBootstrapAttempted) {
                ownerBootstrapAttempted = true;
                const now = new Date().toISOString();
                const newOwnerPayload = {
                  uid: user.uid,
                  tenantId: resolveTenantId(undefined),
                  email: (user.email || OWNER_EMAIL).trim().toLowerCase(),
                  name: (user.displayName || '').trim().slice(0, 100) || 'Owner LACI',
                  role: 'SUPER_ADMIN' as Role,
                  isActive: true,
                  lastLoginAt: now,
                  createdAt: now,
                  updatedAt: now,
                };
                lastLoginSyncedUidRef.current = user.uid;
                void setDoc(adminRef, newOwnerPayload).catch((err) => {
                  reportFirestoreError(err, OperationType.CREATE, `admins/${user.uid}`);
                  void rejectSession('Gagal membuat profil Owner di server.', true);
                });
                return;
              }

              void rejectSession(
                'Akun ini belum terdaftar atau aksesnya telah dicabut. Minta Owner/Admin mengaktifkan akun Anda.',
                true
              );
            }
          },
          (err) => {
            const code =
              typeof err === 'object' && err !== null && 'code' in err
                ? String((err as { code?: unknown }).code || '')
                : '';
            if (code === 'permission-denied' && allowTokenRefreshRetry) {
              cleanupProfileListener();
              void user
                .reload()
                .then(() => user.getIdToken(true))
                .then(() => {
                  if (auth.currentUser?.uid === user.uid) {
                    startListener(false);
                  }
                })
                .catch(() => {
                  reportFirestoreError(err, OperationType.GET, `admins/${user.uid}`);
                  void rejectSession(
                    'Gagal memverifikasi status otoritas akun secara real-time dari server.',
                    false
                  );
                });
              return;
            }

            reportFirestoreError(err, OperationType.GET, `admins/${user.uid}`);
            void rejectSession(
              'Gagal memverifikasi status otoritas akun secara real-time dari server.',
              false
            );
          }
        );
      };

      startListener(true);
    },
    [cleanupProfileListener, rejectSession]
  );

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setCurrentUser(user);

      if (user) {
        retainLoginOnSignOutRef.current = false;
        setAuthError(null);
        attachRealtimeAdminProfile(user);
      } else {
        cleanupProfileListener();
        lastLoginSyncedUidRef.current = null;
        setPendingVerificationEmail(null);
        setAdminProfile(null);

        if (retainLoginOnSignOutRef.current) {
          retainLoginOnSignOutRef.current = false;
        } else {
          setAuthError(null);
        }
        setIsLoginOpen(true);
        setIsLoading(false);
        setIsAuthReady(true);
      }
    });

    return () => {
      cleanupProfileListener();
      unsubscribe();
    };
  }, [attachRealtimeAdminProfile, cleanupProfileListener]);

  const openLogin = () => {
    setAuthError(null);
    setIsLoginOpen(true);
  };

  const closeLogin = () => {
    setAuthError(null);
    if (Boolean(currentUser && currentUser.emailVerified && adminProfile?.isActive)) {
      setIsLoginOpen(false);
    }
  };

  const signIn = async (email: string, pass: string) => {
    setAuthError(null);
    retainLoginOnSignOutRef.current = true;
    try {
      await signInWithEmailAndPassword(auth, email.trim(), pass);
    } catch (err) {
      setAdminProfile(null);
      setIsLoginOpen(true);
      throw err;
    }
  };

  const signInWithGoogle = async () => {
    setAuthError(null);
    retainLoginOnSignOutRef.current = true;
    try {
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account' });
      const result = await signInWithPopup(auth, provider);
      await result.user.getIdToken(true);
    } catch (err) {
      setAdminProfile(null);
      setIsLoginOpen(true);
      throw err;
    }
  };

  const registerWithPassword = async (email: string, pass: string, name: string) => {
    setAuthError(null);
    retainLoginOnSignOutRef.current = true;
    const cred = await createUserWithEmailAndPassword(auth, email.trim(), pass);
    if (name.trim()) {
      await updateProfile(cred.user, { displayName: name.trim() });
    }
    await sendEmailVerification(cred.user);
    setPendingVerificationEmail(cred.user.email || email.trim());
    setAdminProfile(null);
  };

  const resendVerificationEmail = async () => {
    if (auth.currentUser) {
      await sendEmailVerification(auth.currentUser);
    }
  };

  const refreshVerificationStatus = async (): Promise<boolean> => {
    if (!auth.currentUser) return false;
    await auth.currentUser.reload();
    if (auth.currentUser.emailVerified) {
      await auth.currentUser.getIdToken(true);
      attachRealtimeAdminProfile(auth.currentUser);
      return true;
    }
    return false;
  };

  const signOut = async () => {
    cleanupProfileListener();
    lastLoginSyncedUidRef.current = null;
    setPendingVerificationEmail(null);
    setAuthError(null);
    retainLoginOnSignOutRef.current = true;
    setAdminProfile(null);
    setIsLoginOpen(true);

    if (auth.currentUser) {
      await firebaseSignOut(auth);
    }
  };

  const sendPasswordReset = async (email: string) => {
    await sendPasswordResetEmail(auth, email.trim());
  };

  const createStaffAccount = async (
    email: string,
    pass: string,
    name: string,
    role: Role
  ): Promise<CreateStaffResult> => {
    const roleCheck = canAssignStaffRole(adminProfile, null, role);
    if (!roleCheck.allowed) {
      throw new Error(roleCheck.reason || 'Anda tidak memiliki izin menambahkan peran tersebut.');
    }

    const appName = 'laci-staff-creator';
    const existingApp = getApps().find((a) => a.name === appName);
    const secondaryApp = existingApp || initializeApp(FIREBASE_CONFIG, appName);
    const secondaryAuth = getAuth(secondaryApp);

    let uid = '';
    let verificationSent = false;

    try {
      const cred = await createUserWithEmailAndPassword(secondaryAuth, email.trim(), pass);
      uid = cred.user.uid;
      if (name.trim()) {
        await updateProfile(cred.user, { displayName: name.trim() });
      }
      try {
        await sendEmailVerification(cred.user);
        verificationSent = true;
      } catch (verifyErr) {
        console.warn('[LACI POS] Failed to send verification email to staff:', verifyErr);
        verificationSent = false;
      }

      const now = new Date().toISOString();
      await setDoc(doc(db, 'admins', uid), {
        uid,
        tenantId: resolveTenantId(adminProfile?.tenantId),
        email: email.trim(),
        name: name.trim(),
        role,
        isActive: true,
        createdAt: now,
        updatedAt: now,
      });
    } finally {
      await firebaseSignOut(secondaryAuth).catch(() => {});
    }

    return { uid, verificationSent };
  };

  const updateStaffAccount = async (
    target: AdminUser,
    updates: { role?: Role; isActive?: boolean; name?: string }
  ) => {
    const manageCheck = canManageStaffMember(adminProfile, target);
    if (!manageCheck.allowed) {
      throw new Error(manageCheck.reason || 'Tidak memiliki izin mengubah akun staf ini.');
    }

    if (updates.role !== undefined) {
      const roleCheck = canAssignStaffRole(adminProfile, target, updates.role);
      if (!roleCheck.allowed) {
        throw new Error(roleCheck.reason || 'Role tidak diizinkan untuk staf ini.');
      }
    }

    const now = new Date().toISOString();
    const payload = {
      uid: target.uid || target.id,
      tenantId: resolveTenantId(target.tenantId ?? adminProfile?.tenantId),
      email: target.email,
      name: (updates.name !== undefined ? updates.name : target.name).trim(),
      role: updates.role ?? target.role,
      isActive: updates.isActive ?? target.isActive,
      ...(target.createdAt ? { createdAt: target.createdAt } : {}),
      ...(target.lastLoginAt ? { lastLoginAt: target.lastLoginAt } : {}),
      updatedAt: now,
    };

    try {
      await setDoc(doc(db, 'admins', target.id), payload);
    } catch (err) {
      reportFirestoreError(err, OperationType.UPDATE, `admins/${target.id}`);
      throw err;
    }
  };

  const deleteStaffAccount = async (target: AdminUser) => {
    const manageCheck = canManageStaffMember(adminProfile, target);
    if (!manageCheck.allowed) {
      throw new Error(manageCheck.reason || 'Tidak memiliki izin menghapus akun staf ini.');
    }

    try {
      await deleteDoc(doc(db, 'admins', target.id));
    } catch (err) {
      reportFirestoreError(err, OperationType.DELETE, `admins/${target.id}`);
      throw err;
    }
  };

  const hasRole = (allowedRoles: Role[]) => {
    if (!adminProfile || !adminProfile.isActive) return false;
    return allowedRoles.includes(adminProfile.role);
  };

  const tenantId = resolveTenantId(adminProfile?.tenantId);
  const isFirestoreAuthorized = Boolean(
    currentUser && currentUser.emailVerified && adminProfile && adminProfile.isActive
  );

  return (
    <AuthContext.Provider
      value={{
        currentUser,
        adminProfile,
        tenantId,
        pendingVerificationEmail,
        isLoading,
        isAuthReady,
        isFirestoreAuthorized,
        isLoginOpen,
        authError,
        openLogin,
        closeLogin,
        signIn,
        signInWithGoogle,
        registerWithPassword,
        resendVerificationEmail,
        refreshVerificationStatus,
        signOut,
        sendPasswordReset,
        createStaffAccount,
        updateStaffAccount,
        deleteStaffAccount,
        hasRole,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextType => {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
};

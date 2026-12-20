import { AdminUser, OrderStatus, Role } from '../types';
import { FIREBASE_REPOSITORY_ID } from '../services/firebaseRepo';

export const OWNER_EMAIL = 'huma301123@gmail.com';
export const DEFAULT_TENANT_ID = FIREBASE_REPOSITORY_ID;

export type AdminTab =
  | 'OVERVIEW'
  | 'ORDERS'
  | 'PRODUCTS'
  | 'CATEGORIES'
  | 'PROMOS'
  | 'STAFF'
  | 'SETTINGS';

const ALL_ADMIN_TABS: AdminTab[] = [
  'OVERVIEW',
  'ORDERS',
  'PRODUCTS',
  'CATEGORIES',
  'PROMOS',
  'STAFF',
  'SETTINGS',
];

const MANAGER_TABS: AdminTab[] = [
  'OVERVIEW',
  'ORDERS',
  'PRODUCTS',
  'CATEGORIES',
  'PROMOS',
];

export interface DevEnvLike {
  DEV?: boolean;
  VITE_DEV_FREE_ACCESS?: string;
}

/**
 * Explicit development flag controlling temporary Free Access Mode.
 * Always returns false in production builds (`DEV !== true`) and can be
 * disabled during development via `VITE_DEV_FREE_ACCESS=false` to test
 * strict mandatory-login flows.
 */
export function isDevFreeAccessEnabled(env?: DevEnvLike): boolean {
  const source: DevEnvLike =
    env ??
    (typeof import.meta !== 'undefined' && (import.meta as unknown as { env?: DevEnvLike }).env
      ? (import.meta as unknown as { env: DevEnvLike }).env
      : {});
  return source.DEV === true && source.VITE_DEV_FREE_ACCESS !== 'false';
}

export function resolveTenantId(tenantId?: string | null): string {
  const clean = (tenantId || '').trim();
  return clean || DEFAULT_TENANT_ID;
}

export function isOwnerUser(
  user?: Pick<AdminUser, 'role' | 'email'> | null
): boolean {
  if (!user) return false;
  return (
    user.role === 'SUPER_ADMIN' ||
    (user.email || '').trim().toLowerCase() === OWNER_EMAIL.toLowerCase()
  );
}

export function getRoleDisplayLabel(role?: Role | null): string {
  switch (role) {
    case 'SUPER_ADMIN':
      return 'Owner (Super Admin)';
    case 'ADMIN':
      return 'Admin';
    case 'MANAGER':
      return 'Manager';
    case 'CASHIER':
      return 'Kasir';
    default:
      return 'Kasir';
  }
}

export function canAccessAdminPanel(
  profile: Pick<AdminUser, 'role' | 'isActive'> | null,
  isFreeAccess: boolean
): boolean {
  if (isFreeAccess) return true;
  if (!profile || !profile.isActive) return false;
  return (
    profile.role === 'SUPER_ADMIN' ||
    profile.role === 'ADMIN' ||
    profile.role === 'MANAGER'
  );
}

export function getAllowedAdminTabs(
  profile: Pick<AdminUser, 'role' | 'isActive'> | null,
  isFreeAccess: boolean
): AdminTab[] {
  if (isFreeAccess) return [...ALL_ADMIN_TABS];
  if (!profile || !profile.isActive) return [];

  switch (profile.role) {
    case 'SUPER_ADMIN':
    case 'ADMIN':
      return [...ALL_ADMIN_TABS];
    case 'MANAGER':
      return [...MANAGER_TABS];
    case 'CASHIER':
    default:
      return [];
  }
}

export function canManageStoreSettings(
  profile: Pick<AdminUser, 'role' | 'isActive'> | null,
  isFreeAccess: boolean
): boolean {
  if (isFreeAccess) return true;
  return Boolean(
    profile?.isActive &&
      (profile.role === 'SUPER_ADMIN' || profile.role === 'ADMIN')
  );
}

export function canManageCatalogMaster(
  profile: Pick<AdminUser, 'role' | 'isActive'> | null,
  isFreeAccess: boolean
): boolean {
  if (isFreeAccess) return true;
  return Boolean(
    profile?.isActive &&
      (profile.role === 'SUPER_ADMIN' || profile.role === 'ADMIN')
  );
}

export function canAdjustOperationalStock(
  profile: Pick<AdminUser, 'role' | 'isActive'> | null,
  isFreeAccess: boolean
): boolean {
  if (isFreeAccess) return true;
  return Boolean(
    profile?.isActive &&
      (profile.role === 'SUPER_ADMIN' ||
        profile.role === 'ADMIN' ||
        profile.role === 'MANAGER')
  );
}

export function canEditPromos(
  profile: Pick<AdminUser, 'role' | 'isActive'> | null,
  isFreeAccess: boolean
): boolean {
  if (isFreeAccess) return true;
  return Boolean(
    profile?.isActive &&
      (profile.role === 'SUPER_ADMIN' ||
        profile.role === 'ADMIN' ||
        profile.role === 'MANAGER')
  );
}

export function canDeletePromos(
  profile: Pick<AdminUser, 'role' | 'isActive'> | null,
  isFreeAccess: boolean
): boolean {
  if (isFreeAccess) return true;
  return Boolean(
    profile?.isActive &&
      (profile.role === 'SUPER_ADMIN' || profile.role === 'ADMIN')
  );
}

export function canCancelOrVoidOrder(
  profile: Pick<AdminUser, 'role' | 'isActive'> | null,
  isFreeAccess: boolean
): boolean {
  if (isFreeAccess) return true;
  return Boolean(
    profile?.isActive &&
      (profile.role === 'SUPER_ADMIN' || profile.role === 'ADMIN')
  );
}

export function getAllowedOrderStatusOptionsForRole(
  profile: Pick<AdminUser, 'role' | 'isActive'> | null,
  isFreeAccess: boolean
): OrderStatus[] {
  const operational: OrderStatus[] = [
    'PENDING',
    'CONFIRMED',
    'PREPARING',
    'READY',
    'COMPLETED',
  ];
  if (canCancelOrVoidOrder(profile, isFreeAccess)) {
    return [...operational, 'CANCELLED'];
  }
  return operational;
}

export function getAssignableStaffRoles(actorRole?: Role | null): Role[] {
  if (actorRole === 'SUPER_ADMIN') {
    return ['ADMIN', 'MANAGER', 'CASHIER'];
  }
  if (actorRole === 'ADMIN') {
    return ['MANAGER', 'CASHIER'];
  }
  return [];
}

export function canManageStaffMember(
  actor: Pick<AdminUser, 'id' | 'role' | 'email' | 'isActive'> | null,
  target: Pick<AdminUser, 'id' | 'role' | 'email'>
): { allowed: boolean; reason?: string } {
  if (!actor || !actor.isActive) {
    return { allowed: false, reason: 'Sesi staf tidak aktif.' };
  }
  if (actor.role !== 'SUPER_ADMIN' && actor.role !== 'ADMIN') {
    return {
      allowed: false,
      reason: 'Hanya Owner atau Admin yang dapat mengelola akun staf.',
    };
  }
  if (actor.id === target.id) {
    return {
      allowed: false,
      reason: 'Anda tidak dapat mengubah atau menonaktifkan akun Anda sendiri.',
    };
  }
  if (isOwnerUser(target)) {
    return {
      allowed: false,
      reason: 'Akun Owner dilindungi dan tidak dapat diubah, dinonaktifkan, atau dihapus.',
    };
  }
  if (actor.role === 'ADMIN' && target.role === 'ADMIN') {
    return {
      allowed: false,
      reason: 'Admin hanya dapat mengelola akun Manager dan Kasir.',
    };
  }
  return { allowed: true };
}

export function canAssignStaffRole(
  actor: Pick<AdminUser, 'id' | 'role' | 'email' | 'isActive'> | null,
  target: Pick<AdminUser, 'id' | 'role' | 'email'> | null,
  nextRole: Role
): { allowed: boolean; reason?: string } {
  if (!actor || !actor.isActive) {
    return { allowed: false, reason: 'Sesi staf tidak aktif.' };
  }
  const assignable = getAssignableStaffRoles(actor.role);
  if (nextRole === 'SUPER_ADMIN') {
    return {
      allowed: false,
      reason: 'Role Owner (SUPER_ADMIN) tidak dapat diberikan kepada akun lain.',
    };
  }
  if (!assignable.includes(nextRole)) {
    return {
      allowed: false,
      reason:
        actor.role === 'ADMIN'
          ? 'Admin hanya boleh menetapkan role Manager atau Kasir.'
          : 'Anda tidak memiliki izin menetapkan role tersebut.',
    };
  }
  if (target) {
    return canManageStaffMember(actor, target);
  }
  return { allowed: true };
}

export function shouldInitializeFirestoreData(params: {
  isAuthReady: boolean;
  isFirestoreAuthorized: boolean;
}): boolean {
  return params.isAuthReady && params.isFirestoreAuthorized;
}

export function canSeedCatalog(
  profile: Pick<AdminUser, 'role' | 'isActive'> | null,
  isFreeAccess: boolean
): boolean {
  if (isFreeAccess) return true;
  return Boolean(
    profile?.isActive &&
      (profile.role === 'SUPER_ADMIN' || profile.role === 'ADMIN')
  );
}

export function validatePasswordCredentials(
  email: string,
  password: string,
  confirmPassword?: string
): string | null {
  const cleanEmail = email.trim();
  if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    return 'Masukkan alamat email yang valid.';
  }
  if (!password) {
    return 'Masukkan password akun Anda.';
  }
  if (confirmPassword !== undefined) {
    if (password.length < 6) {
      return 'Password minimal 6 karakter.';
    }
    if (password !== confirmPassword) {
      return 'Konfirmasi password tidak cocok.';
    }
  }
  return null;
}

export function mapFirebaseAuthErrorMessage(err: unknown): string {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: unknown }).code || '')
      : '';

  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
    case 'auth/invalid-email':
      return 'Email atau password salah.';
    case 'auth/email-already-in-use':
      return 'Email ini sudah terdaftar. Silakan masuk menggunakan password Anda.';
    case 'auth/weak-password':
      return 'Password terlalu lemah. Gunakan minimal 6 karakter.';
    case 'auth/operation-not-allowed':
      return 'Login Email/Password belum diaktifkan di Firebase Console (Authentication → Sign-in method).';
    case 'auth/too-many-requests':
      return 'Terlalu banyak percobaan masuk. Coba lagi beberapa saat.';
    case 'auth/network-request-failed':
      return 'Koneksi internet bermasalah. Periksa jaringan Anda lalu coba lagi.';
    default:
      if (err instanceof Error && err.message) {
        return err.message;
      }
      return 'Gagal memproses autentikasi akun.';
  }
}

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
  profile: Pick<AdminUser, 'role' | 'isActive'> | null
): boolean {
  if (!profile || !profile.isActive) return false;
  return (
    profile.role === 'SUPER_ADMIN' ||
    profile.role === 'ADMIN' ||
    profile.role === 'MANAGER'
  );
}

export function getAllowedAdminTabs(
  profile: Pick<AdminUser, 'role' | 'isActive'> | null
): AdminTab[] {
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
  profile: Pick<AdminUser, 'role' | 'isActive'> | null
): boolean {
  return Boolean(
    profile?.isActive &&
      (profile.role === 'SUPER_ADMIN' || profile.role === 'ADMIN')
  );
}

export function canManageCatalogMaster(
  profile: Pick<AdminUser, 'role' | 'isActive'> | null
): boolean {
  return Boolean(
    profile?.isActive &&
      (profile.role === 'SUPER_ADMIN' || profile.role === 'ADMIN')
  );
}

export function canAdjustOperationalStock(
  profile: Pick<AdminUser, 'role' | 'isActive'> | null
): boolean {
  return Boolean(
    profile?.isActive &&
      (profile.role === 'SUPER_ADMIN' ||
        profile.role === 'ADMIN' ||
        profile.role === 'MANAGER')
  );
}

export function canEditPromos(
  profile: Pick<AdminUser, 'role' | 'isActive'> | null
): boolean {
  return Boolean(
    profile?.isActive &&
      (profile.role === 'SUPER_ADMIN' ||
        profile.role === 'ADMIN' ||
        profile.role === 'MANAGER')
  );
}

export function canDeletePromos(
  profile: Pick<AdminUser, 'role' | 'isActive'> | null
): boolean {
  return Boolean(
    profile?.isActive &&
      (profile.role === 'SUPER_ADMIN' || profile.role === 'ADMIN')
  );
}

export function canCancelOrVoidOrder(
  profile: Pick<AdminUser, 'role' | 'isActive'> | null
): boolean {
  return Boolean(
    profile?.isActive &&
      (profile.role === 'SUPER_ADMIN' || profile.role === 'ADMIN')
  );
}

export const ORDER_TERMINAL_STATUSES: readonly OrderStatus[] = ['CANCELLED', 'VOIDED'];

const FORWARD_ORDER_TRANSITIONS: Record<OrderStatus, readonly OrderStatus[]> = {
  PENDING: ['CONFIRMED', 'PREPARING', 'READY', 'COMPLETED'],
  CONFIRMED: ['PREPARING', 'READY', 'COMPLETED'],
  PREPARING: ['READY', 'COMPLETED'],
  READY: ['COMPLETED'],
  COMPLETED: [],
  CANCELLED: [],
  VOIDED: [],
};

export function requiresCancellationReason(status: OrderStatus): boolean {
  return status === 'CANCELLED' || status === 'VOIDED';
}

export function getAllowedOrderStatusOptionsForRole(
  profile: Pick<AdminUser, 'role' | 'isActive'> | null
): OrderStatus[] {
  const operational: OrderStatus[] = [
    'PENDING',
    'CONFIRMED',
    'PREPARING',
    'READY',
    'COMPLETED',
  ];
  if (canCancelOrVoidOrder(profile)) {
    return [...operational, 'CANCELLED', 'VOIDED'];
  }
  return operational;
}

export function canTransitionOrderStatus(
  profile: Pick<AdminUser, 'role' | 'isActive'> | null,
  fromStatus: OrderStatus,
  toStatus: OrderStatus,
  reason?: string
): { allowed: boolean; reason?: string } {
  if (!profile || !profile.isActive) {
    return { allowed: false, reason: 'Sesi staf tidak aktif.' };
  }
  if (fromStatus === toStatus) {
    return { allowed: true };
  }
  if (ORDER_TERMINAL_STATUSES.includes(fromStatus)) {
    return {
      allowed: false,
      reason: 'Pesanan yang sudah dibatalkan atau di-void tidak dapat dibuka kembali.',
    };
  }
  if (toStatus === 'CANCELLED') {
    if (!canCancelOrVoidOrder(profile)) {
      return {
        allowed: false,
        reason: 'Hanya Owner atau Admin yang dapat membatalkan pesanan.',
      };
    }
    if (fromStatus === 'COMPLETED') {
      return {
        allowed: false,
        reason: 'Pesanan yang sudah selesai harus menggunakan status Void dengan alasan tercatat.',
      };
    }
    if (!reason || reason.trim().length < 3) {
      return {
        allowed: false,
        reason: 'Alasan pembatalan wajib diisi minimal 3 karakter.',
      };
    }
    return { allowed: true };
  }
  if (toStatus === 'VOIDED') {
    if (!canCancelOrVoidOrder(profile)) {
      return {
        allowed: false,
        reason: 'Hanya Owner atau Admin yang dapat melakukan void pesanan.',
      };
    }
    if (!reason || reason.trim().length < 3) {
      return {
        allowed: false,
        reason: 'Alasan void transaksi wajib diisi minimal 3 karakter.',
      };
    }
    return { allowed: true };
  }

  const allowedNext = FORWARD_ORDER_TRANSITIONS[fromStatus] || [];
  if (!allowedNext.includes(toStatus)) {
    return {
      allowed: false,
      reason: `Transisi status dari ${fromStatus} ke ${toStatus} tidak diizinkan.`,
    };
  }
  return { allowed: true };
}

export function sanitizeOrderIdempotencyDocId(idempotencyKey?: string | null): string | null {
  const clean = (idempotencyKey || '').trim();
  if (!clean) return null;
  if (!/^[a-zA-Z0-9_-]{8,128}$/.test(clean)) return null;
  return clean;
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
  profile: Pick<AdminUser, 'role' | 'isActive'> | null
): boolean {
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
    case 'auth/popup-closed-by-user':
      return 'Jendela login Google ditutup sebelum selesai.';
    case 'auth/popup-blocked':
      return 'Popup login Google diblokir browser. Izinkan popup untuk situs ini lalu coba lagi.';
    case 'auth/cancelled-popup-request':
      return 'Permintaan login Google dibatalkan. Silakan coba lagi.';
    case 'auth/unauthorized-domain':
      return 'Domain situs ini belum didaftarkan di Firebase Console (Authentication → Settings → Authorized domains).';
    case 'auth/account-exists-with-different-credential':
      return 'Email ini sudah terdaftar dengan metode masuk lain. Masuk menggunakan Email & Password Anda.';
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

import test from 'node:test';
import assert from 'node:assert/strict';
import {
  canAccessAdminPanel,
  canAdjustOperationalStock,
  canAssignStaffRole,
  canCancelOrVoidOrder,
  canDeletePromos,
  canEditPromos,
  canManageCatalogMaster,
  canManageStaffMember,
  canManageStoreSettings,
  canSeedCatalog,
  canTransitionOrderStatus,
  getAllowedAdminTabs,
  getAllowedOrderStatusOptionsForRole,
  getAssignableStaffRoles,
  isOwnerUser,
  mapFirebaseAuthErrorMessage,
  OWNER_EMAIL,
  requiresCancellationReason,
  resolveTenantId,
  sanitizeOrderIdempotencyDocId,
  shouldInitializeFirestoreData,
  validatePasswordCredentials,
} from './authHelpers';
import { AdminUser } from '../types';

const ownerProfile: AdminUser = {
  id: 'uid-owner',
  email: OWNER_EMAIL,
  name: 'Owner LACI',
  role: 'SUPER_ADMIN',
  isActive: true,
};

const adminProfile: AdminUser = {
  id: 'uid-admin',
  email: 'admin@lacipos.id',
  name: 'Admin Toko',
  role: 'ADMIN',
  isActive: true,
};

const managerProfile: AdminUser = {
  id: 'uid-manager',
  email: 'manager@lacipos.id',
  name: 'Manager Operasional',
  role: 'MANAGER',
  isActive: true,
};

const cashierProfile: AdminUser = {
  id: 'uid-cashier',
  email: 'kasir@lacipos.id',
  name: 'Kasir Shift 1',
  role: 'CASHIER',
  isActive: true,
};

test('resolveTenantId falls back to laci and trims non-empty tenant ids', () => {
  assert.equal(resolveTenantId(undefined), 'laci');
  assert.equal(resolveTenantId(''), 'laci');
  assert.equal(resolveTenantId('  '), 'laci');
  assert.equal(resolveTenantId('laci'), 'laci');
  assert.equal(resolveTenantId('cabang-2'), 'cabang-2');
});

test('role access to Admin Panel and tabs strictly isolates CASHIER, MANAGER, and unauthenticated users', () => {
  assert.equal(canAccessAdminPanel(ownerProfile), true);
  assert.equal(canAccessAdminPanel(adminProfile), true);
  assert.equal(canAccessAdminPanel(managerProfile), true);
  assert.equal(canAccessAdminPanel(cashierProfile), false);
  assert.equal(canAccessAdminPanel({ ...adminProfile, isActive: false }), false);
  assert.equal(canAccessAdminPanel(null), false);

  assert.deepEqual(getAllowedAdminTabs(null), []);
  assert.deepEqual(getAllowedAdminTabs(cashierProfile), []);
  assert.deepEqual(getAllowedAdminTabs(managerProfile), [
    'OVERVIEW',
    'ORDERS',
    'PRODUCTS',
    'CATEGORIES',
    'PROMOS',
  ]);
  assert.equal(getAllowedAdminTabs(adminProfile).includes('STAFF'), true);
  assert.equal(getAllowedAdminTabs(ownerProfile).includes('SETTINGS'), true);
});

test('operational permissions isolate unauthenticated users and MANAGER from settings, deletes, and voiding', () => {
  assert.equal(canManageStoreSettings(null), false);
  assert.equal(canManageCatalogMaster(null), false);
  assert.equal(canAdjustOperationalStock(null), false);
  assert.equal(canEditPromos(null), false);
  assert.equal(canDeletePromos(null), false);
  assert.equal(canCancelOrVoidOrder(null), false);
  assert.equal(canSeedCatalog(null), false);

  assert.equal(canManageStoreSettings(managerProfile), false);
  assert.equal(canManageCatalogMaster(managerProfile), false);
  assert.equal(canAdjustOperationalStock(managerProfile), true);
  assert.equal(canEditPromos(managerProfile), true);
  assert.equal(canDeletePromos(managerProfile), false);
  assert.equal(canCancelOrVoidOrder(managerProfile), false);
  assert.equal(
    getAllowedOrderStatusOptionsForRole(managerProfile).includes('CANCELLED'),
    false
  );

  assert.equal(canManageStoreSettings(adminProfile), true);
  assert.equal(canManageCatalogMaster(adminProfile), true);
  assert.equal(canCancelOrVoidOrder(adminProfile), true);
  assert.equal(
    getAllowedOrderStatusOptionsForRole(ownerProfile).includes('CANCELLED'),
    true
  );
  assert.equal(canSeedCatalog(cashierProfile), false);
  assert.equal(canSeedCatalog(adminProfile), true);
});

test('OWNER cannot be modified, deactivated, or deleted by ADMIN or MANAGER', () => {
  assert.equal(isOwnerUser(ownerProfile), true);
  assert.equal(isOwnerUser(adminProfile), false);

  assert.equal(canManageStaffMember(adminProfile, ownerProfile).allowed, false);
  assert.equal(canManageStaffMember(managerProfile, ownerProfile).allowed, false);
  assert.equal(canManageStaffMember(adminProfile, { ...adminProfile, id: 'other-admin' }).allowed, false);
  assert.equal(canManageStaffMember(ownerProfile, ownerProfile).allowed, false);

  // ADMIN can manage MANAGER and CASHIER, but never SUPER_ADMIN or ADMIN
  assert.deepEqual(getAssignableStaffRoles('ADMIN'), ['MANAGER', 'CASHIER']);
  assert.deepEqual(getAssignableStaffRoles('SUPER_ADMIN'), ['ADMIN', 'MANAGER', 'CASHIER']);
  assert.deepEqual(getAssignableStaffRoles('MANAGER'), []);
  assert.deepEqual(getAssignableStaffRoles('CASHIER'), []);

  assert.equal(canManageStaffMember(adminProfile, managerProfile).allowed, true);
  assert.equal(canManageStaffMember(adminProfile, cashierProfile).allowed, true);
  assert.equal(canAssignStaffRole(adminProfile, cashierProfile, 'MANAGER').allowed, true);
  assert.equal(canAssignStaffRole(adminProfile, cashierProfile, 'SUPER_ADMIN').allowed, false);
  assert.equal(canAssignStaffRole(adminProfile, cashierProfile, 'ADMIN').allowed, false);
  assert.equal(canAssignStaffRole(ownerProfile, cashierProfile, 'ADMIN').allowed, true);
  assert.equal(canAssignStaffRole(ownerProfile, cashierProfile, 'SUPER_ADMIN').allowed, false);
});

test('shouldInitializeFirestoreData enforces auth-readiness gate', () => {
  assert.equal(
    shouldInitializeFirestoreData({ isAuthReady: false, isFirestoreAuthorized: true }),
    false
  );
  assert.equal(
    shouldInitializeFirestoreData({ isAuthReady: true, isFirestoreAuthorized: false }),
    false
  );
  assert.equal(
    shouldInitializeFirestoreData({ isAuthReady: true, isFirestoreAuthorized: true }),
    true
  );
});

test('validatePasswordCredentials validates login and registration inputs', () => {
  assert.equal(validatePasswordCredentials('', '123456'), 'Masukkan alamat email yang valid.');
  assert.equal(validatePasswordCredentials('kasir@laci.id', ''), 'Masukkan password akun Anda.');
  assert.equal(validatePasswordCredentials('kasir@laci.id', 'rahasia'), null);

  assert.equal(
    validatePasswordCredentials('kasir@laci.id', '123', '123'),
    'Password minimal 6 karakter.'
  );
  assert.equal(
    validatePasswordCredentials('kasir@laci.id', '123456', '654321'),
    'Konfirmasi password tidak cocok.'
  );
  assert.equal(validatePasswordCredentials('kasir@laci.id', '123456', '123456'), null);
});

test('mapFirebaseAuthErrorMessage returns friendly Indonesian guidance', () => {
  assert.equal(
    mapFirebaseAuthErrorMessage({ code: 'auth/invalid-credential' }),
    'Email atau password salah.'
  );
  assert.ok(
    mapFirebaseAuthErrorMessage({ code: 'auth/operation-not-allowed' }).includes(
      'Firebase Console'
    )
  );
  assert.equal(
    mapFirebaseAuthErrorMessage({ code: 'auth/email-already-in-use' }),
    'Email ini sudah terdaftar. Silakan masuk menggunakan password Anda.'
  );
  assert.ok(
    mapFirebaseAuthErrorMessage({ code: 'auth/popup-blocked' }).includes('Popup login Google')
  );
  assert.ok(
    mapFirebaseAuthErrorMessage({ code: 'auth/unauthorized-domain' }).includes('Authorized domains')
  );
});

test('order status state machine enforces forward flow, admin-only cancel/void with reason, and terminal locks', () => {
  assert.equal(getAllowedOrderStatusOptionsForRole(ownerProfile).includes('VOIDED'), true);
  assert.equal(getAllowedOrderStatusOptionsForRole(managerProfile).includes('VOIDED'), false);
  assert.equal(requiresCancellationReason('CANCELLED'), true);
  assert.equal(requiresCancellationReason('VOIDED'), true);
  assert.equal(requiresCancellationReason('COMPLETED'), false);

  // Forward operational progression allowed for MANAGER and ADMIN
  assert.equal(canTransitionOrderStatus(managerProfile, 'PENDING', 'CONFIRMED').allowed, true);
  assert.equal(canTransitionOrderStatus(managerProfile, 'PREPARING', 'COMPLETED').allowed, true);

  // Backward transition blocked
  assert.equal(canTransitionOrderStatus(adminProfile, 'COMPLETED', 'PENDING').allowed, false);
  assert.equal(canTransitionOrderStatus(managerProfile, 'READY', 'CONFIRMED').allowed, false);

  // Terminal states cannot be reopened even by OWNER
  assert.equal(canTransitionOrderStatus(ownerProfile, 'CANCELLED', 'CONFIRMED').allowed, false);
  assert.equal(canTransitionOrderStatus(ownerProfile, 'VOIDED', 'COMPLETED').allowed, false);

  // MANAGER cannot cancel or void
  assert.equal(
    canTransitionOrderStatus(managerProfile, 'PENDING', 'CANCELLED', 'Salah input').allowed,
    false
  );
  assert.equal(
    canTransitionOrderStatus(managerProfile, 'COMPLETED', 'VOIDED', 'Salah bayar').allowed,
    false
  );

  // ADMIN/OWNER must provide >= 3 char reason for CANCELLED or VOIDED
  assert.equal(canTransitionOrderStatus(adminProfile, 'PENDING', 'CANCELLED', '').allowed, false);
  assert.equal(
    canTransitionOrderStatus(adminProfile, 'PENDING', 'CANCELLED', 'Pelanggan batal').allowed,
    true
  );
  assert.equal(canTransitionOrderStatus(ownerProfile, 'COMPLETED', 'VOIDED', 'ab').allowed, false);
  assert.equal(
    canTransitionOrderStatus(ownerProfile, 'COMPLETED', 'VOIDED', 'Double input kasir').allowed,
    true
  );
});

test('sanitizeOrderIdempotencyDocId accepts safe deterministic keys and rejects unsafe strings', () => {
  assert.equal(sanitizeOrderIdempotencyDocId('pos_1730000000_ab12cd'), 'pos_1730000000_ab12cd');
  assert.equal(sanitizeOrderIdempotencyDocId('short'), null);
  assert.equal(sanitizeOrderIdempotencyDocId('../bad/path'), null);
  assert.equal(sanitizeOrderIdempotencyDocId(undefined), null);
});


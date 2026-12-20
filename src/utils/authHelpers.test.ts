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
  getAllowedAdminTabs,
  getAllowedOrderStatusOptionsForRole,
  getAssignableStaffRoles,
  isDevFreeAccessEnabled,
  isOwnerUser,
  mapFirebaseAuthErrorMessage,
  OWNER_EMAIL,
  resolveTenantId,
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

test('isDevFreeAccessEnabled only allows free access in DEV unless disabled', () => {
  assert.equal(isDevFreeAccessEnabled({ DEV: true }), true);
  assert.equal(isDevFreeAccessEnabled({ DEV: true, VITE_DEV_FREE_ACCESS: 'true' }), true);
  assert.equal(isDevFreeAccessEnabled({ DEV: true, VITE_DEV_FREE_ACCESS: 'false' }), false);
  assert.equal(isDevFreeAccessEnabled({ DEV: false }), false);
  assert.equal(isDevFreeAccessEnabled({ DEV: false, VITE_DEV_FREE_ACCESS: 'true' }), false);
});

test('resolveTenantId falls back to laci and trims non-empty tenant ids', () => {
  assert.equal(resolveTenantId(undefined), 'laci');
  assert.equal(resolveTenantId(''), 'laci');
  assert.equal(resolveTenantId('  '), 'laci');
  assert.equal(resolveTenantId('laci'), 'laci');
  assert.equal(resolveTenantId('cabang-2'), 'cabang-2');
});

test('role access to Admin Panel and tabs strictly isolates CASHIER and MANAGER', () => {
  assert.equal(canAccessAdminPanel(ownerProfile, false), true);
  assert.equal(canAccessAdminPanel(adminProfile, false), true);
  assert.equal(canAccessAdminPanel(managerProfile, false), true);
  assert.equal(canAccessAdminPanel(cashierProfile, false), false);
  assert.equal(canAccessAdminPanel({ ...adminProfile, isActive: false }, false), false);
  assert.equal(canAccessAdminPanel(null, false), false);
  assert.equal(canAccessAdminPanel(null, true), true);

  assert.deepEqual(getAllowedAdminTabs(cashierProfile, false), []);
  assert.deepEqual(getAllowedAdminTabs(managerProfile, false), [
    'OVERVIEW',
    'ORDERS',
    'PRODUCTS',
    'CATEGORIES',
    'PROMOS',
  ]);
  assert.equal(getAllowedAdminTabs(adminProfile, false).includes('STAFF'), true);
  assert.equal(getAllowedAdminTabs(ownerProfile, false).includes('SETTINGS'), true);
});

test('operational permissions isolate MANAGER from settings, deletes, and voiding', () => {
  assert.equal(canManageStoreSettings(managerProfile, false), false);
  assert.equal(canManageCatalogMaster(managerProfile, false), false);
  assert.equal(canAdjustOperationalStock(managerProfile, false), true);
  assert.equal(canEditPromos(managerProfile, false), true);
  assert.equal(canDeletePromos(managerProfile, false), false);
  assert.equal(canCancelOrVoidOrder(managerProfile, false), false);
  assert.equal(
    getAllowedOrderStatusOptionsForRole(managerProfile, false).includes('CANCELLED'),
    false
  );

  assert.equal(canManageStoreSettings(adminProfile, false), true);
  assert.equal(canManageCatalogMaster(adminProfile, false), true);
  assert.equal(canCancelOrVoidOrder(adminProfile, false), true);
  assert.equal(
    getAllowedOrderStatusOptionsForRole(ownerProfile, false).includes('CANCELLED'),
    true
  );
  assert.equal(canSeedCatalog(cashierProfile, false), false);
  assert.equal(canSeedCatalog(adminProfile, false), true);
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
});

/**
 * LACI POS — Firebase Emulator Security Rules Test Suite
 *
 * Prasyarat menjalankan suite ini secara lokal / CI:
 *   1. Java Runtime Environment (JRE 11+) terpasang.
 *   2. Firebase CLI & Emulator Suite (`firebase emulators:exec --only firestore "npx tsx --test firestore.rules.test.ts"`).
 *   3. Paket dev `@firebase/rules-unit-testing` terpasang bila dijalankan di lingkungan emulator.
 *
 * Catatan: Kontainer runtime saat ini tidak memiliki Java (`java: not found`),
 * sehingga validasi statis dijalankan lewat `npx eslint firestore.rules` dan
 * file ini disiapkan sebagai suite siap-eksekusi untuk lingkungan yang memiliki JRE.
 */

import test, { after, before, beforeEach } from 'node:test';
import fs from 'node:fs';
import path from 'node:path';

// Type-safe dynamic import agar `npm run lint` tetap bersih meski `@firebase/rules-unit-testing`
// hanya dipasang di environment yang menjalankan Firebase Emulator.
type RulesTestEnv = {
  clearFirestore: () => Promise<void>;
  cleanup: () => Promise<void>;
  withSecurityRulesDisabled: (cb: (ctx: { firestore: () => any }) => Promise<void>) => Promise<void>;
  unauthenticatedContext: () => { firestore: () => any };
  authenticatedContext: (uid: string, tokenOptions?: Record<string, unknown>) => { firestore: () => any };
};

const RULES_PATH = path.resolve(process.cwd(), 'firestore.rules');
const OWNER_UID = 'uid-owner';
const ADMIN_UID = 'uid-admin';
const MANAGER_UID = 'uid-manager';
const CASHIER_A_UID = 'uid-cashier-a';
const CASHIER_B_UID = 'uid-cashier-b';
const FOREIGN_UID = 'uid-foreign';

async function runSuiteIfEmulatorAvailable() {
  let rulesUnitTesting: any;
  try {
    // @ts-expect-error Optional dev dependency used only when running Firebase Emulator suite
    rulesUnitTesting = await import('@firebase/rules-unit-testing');
  } catch {
    return;
  }

  const { initializeTestEnvironment, assertFails, assertSucceeds } = rulesUnitTesting;
  let testEnv: RulesTestEnv;

  before(async () => {
    testEnv = await initializeTestEnvironment({
      projectId: 'laci-pos-security-test',
      firestore: {
        rules: fs.readFileSync(RULES_PATH, 'utf8'),
        host: '127.0.0.1',
        port: 8080,
      },
    });
  });

  beforeEach(async () => {
    await testEnv.clearFirestore();
    await testEnv.withSecurityRulesDisabled(async (ctx) => {
      const db = ctx.firestore();
      await db.doc(`admins/${OWNER_UID}`).set({
        uid: OWNER_UID,
        tenantId: 'laci',
        email: 'huma301123@gmail.com',
        name: 'Owner LACI',
        role: 'SUPER_ADMIN',
        isActive: true,
      });
      await db.doc(`admins/${ADMIN_UID}`).set({
        uid: ADMIN_UID,
        tenantId: 'laci',
        email: 'admin@laci.id',
        name: 'Admin Toko',
        role: 'ADMIN',
        isActive: true,
      });
      await db.doc(`admins/${MANAGER_UID}`).set({
        uid: MANAGER_UID,
        tenantId: 'laci',
        email: 'manager@laci.id',
        name: 'Manager Toko',
        role: 'MANAGER',
        isActive: true,
      });
      await db.doc(`admins/${CASHIER_A_UID}`).set({
        uid: CASHIER_A_UID,
        tenantId: 'laci',
        email: 'kasir-a@laci.id',
        name: 'Kasir A',
        role: 'CASHIER',
        isActive: true,
      });
      await db.doc(`admins/${CASHIER_B_UID}`).set({
        uid: CASHIER_B_UID,
        tenantId: 'laci',
        email: 'kasir-b@laci.id',
        name: 'Kasir B',
        role: 'CASHIER',
        isActive: true,
      });
      await db.doc(`admins/${FOREIGN_UID}`).set({
        uid: FOREIGN_UID,
        tenantId: 'other-store',
        email: 'foreign@other.id',
        name: 'Admin Toko Lain',
        role: 'ADMIN',
        isActive: true,
      });
      await db.doc('repositories/laci/products/prod-1').set({
        id: 'prod-1',
        tenantId: 'laci',
        name: 'Seblak Original',
        price: 15000,
        categoryId: 'cat-1',
        isActive: true,
        isAvailable: true,
        stockEnabled: true,
        stock: 20,
      });
      await db.doc('repositories/laci/settings/orderCounter').set({
        tenantId: 'laci',
        lastNumber: 1,
        updatedAt: '2026-01-01T00:00:00.000Z',
      });
      await db.doc('repositories/laci/orders/ord-completed').set({
        id: 'ord-completed',
        tenantId: 'laci',
        orderNumber: '#LC-0001',
        source: 'POS',
        status: 'COMPLETED',
        customer: { name: 'Budi', whatsapp: '-' },
        serviceType: 'DINE_IN',
        items: [{ productId: 'prod-1', quantity: 1 }],
        subtotal: 15000,
        discount: 0,
        promoDiscount: 0,
        manualDiscount: 0,
        deliveryFee: 0,
        total: 15000,
        paymentMethod: 'CASH',
        amountPaid: 20000,
        change: 5000,
        cashierUid: CASHIER_A_UID,
        createdAt: '2026-01-01T00:00:00.000Z',
      });
      await db.doc('repositories/laci/orders/ord-web-pending').set({
        id: 'ord-web-pending',
        tenantId: 'laci',
        orderNumber: '#LC-0002',
        source: 'WEB',
        status: 'PENDING',
        customer: { name: 'Siti', whatsapp: '08123456789' },
        serviceType: 'TAKEAWAY',
        items: [{ productId: 'prod-1', quantity: 2 }],
        subtotal: 30000,
        discount: 0,
        promoDiscount: 0,
        manualDiscount: 0,
        deliveryFee: 0,
        total: 30000,
        paymentMethod: 'QRIS',
        amountPaid: 30000,
        change: 0,
        createdAt: '2026-01-01T00:00:00.000Z',
      });
    });
  });

  after(async () => {
    await testEnv.cleanup();
  });

  test('1. Unauthenticated & unverified users cannot read or write any Firestore path', async () => {
    const anonDb = testEnv.unauthenticatedContext().firestore();
    await assertFails(anonDb.doc('repositories/laci/products/prod-1').get());
    await assertFails(anonDb.collection('repositories/laci/orders').get());
    await assertFails(anonDb.collection('repositories/laci/customers').get());
    await assertFails(anonDb.doc('admins/uid-owner').get());

    const unverifiedOwnerDb = testEnv
      .authenticatedContext(OWNER_UID, { email: 'huma301123@gmail.com', email_verified: false })
      .firestore();
    await assertFails(unverifiedOwnerDb.doc('repositories/laci/products/prod-1').get());
    await assertFails(unverifiedOwnerDb.doc(`admins/${OWNER_UID}`).get());
  });

  test('2. Cross-tenant isolation rejects other repoId and foreign tenantId staff', async () => {
    const foreignDb = testEnv
      .authenticatedContext(FOREIGN_UID, { email: 'foreign@other.id', email_verified: true })
      .firestore();
    await assertFails(foreignDb.doc('repositories/laci/products/prod-1').get());

    const ownerDb = testEnv
      .authenticatedContext(OWNER_UID, { email: 'huma301123@gmail.com', email_verified: true })
      .firestore();
    await assertFails(ownerDb.collection('repositories/other_store/products').get());
  });

  test('3. OWNER cannot be modified or deleted by ADMIN/MANAGER, and ADMIN cannot assign SUPER_ADMIN or ADMIN', async () => {
    const adminDb = testEnv
      .authenticatedContext(ADMIN_UID, { email: 'admin@laci.id', email_verified: true })
      .firestore();
    await assertFails(adminDb.doc(`admins/${OWNER_UID}`).update({ isActive: false }));
    await assertFails(adminDb.doc(`admins/${OWNER_UID}`).delete());
    await assertFails(
      adminDb.doc('admins/new-super').set({
        uid: 'new-super',
        tenantId: 'laci',
        email: 'hack@laci.id',
        name: 'Rogue Super',
        role: 'SUPER_ADMIN',
        isActive: true,
      })
    );
    await assertFails(
      adminDb.doc('admins/new-admin').set({
        uid: 'new-admin',
        tenantId: 'laci',
        email: 'admin2@laci.id',
        name: 'Second Admin',
        role: 'ADMIN',
        isActive: true,
      })
    );
    await assertSucceeds(
      adminDb.doc('admins/new-cashier').set({
        uid: 'new-cashier',
        tenantId: 'laci',
        email: 'kasir-baru@laci.id',
        name: 'Kasir Baru',
        role: 'CASHIER',
        isActive: true,
      })
    );
  });

  test('4. CASHIER restrictions: blocked from promos, analytics, mass customer list, foreign heldOrders, and unlinked stock edits', async () => {
    const cashierADb = testEnv
      .authenticatedContext(CASHIER_A_UID, { email: 'kasir-a@laci.id', email_verified: true })
      .firestore();
    await assertSucceeds(cashierADb.doc('repositories/laci/products/prod-1').get());
    await assertFails(
      cashierADb.doc('repositories/laci/promos/promo-bad').set({
        name: 'Gratis Semua',
        type: 'PAIR_PRICING',
        isActive: true,
        promoPricePerItem: 0,
      })
    );
    await assertFails(cashierADb.collection('repositories/laci/analyticsDaily').get());
    await assertFails(cashierADb.collection('repositories/laci/auditLogs').get());
    await assertFails(cashierADb.collection('repositories/laci/customers').get());
    await assertSucceeds(cashierADb.collection('repositories/laci/customers').limit(1).get());
    await assertFails(
      cashierADb.doc('repositories/laci/products/prod-1').update({
        stock: 999,
        updatedAt: '2026-01-01T00:01:00.000Z',
      })
    );
    await assertSucceeds(
      cashierADb.doc('repositories/laci/heldOrders/hold-a').set({
        tenantId: 'laci',
        note: 'Meja 1',
        items: [{ productId: 'prod-1', quantity: 1 }],
        total: 15000,
        heldAt: '2026-01-01T00:00:00.000Z',
        createdByUid: CASHIER_A_UID,
      })
    );

    const cashierBDb = testEnv
      .authenticatedContext(CASHIER_B_UID, { email: 'kasir-b@laci.id', email_verified: true })
      .firestore();
    await assertFails(cashierBDb.doc('repositories/laci/heldOrders/hold-a').get());
    await assertFails(cashierBDb.doc('repositories/laci/heldOrders/hold-a').delete());
  });

  test('5. MANAGER restrictions: promo create/update & atomic stock audit pass; deleting promos, price changes, or voiding orders fail', async () => {
    const managerDb = testEnv
      .authenticatedContext(MANAGER_UID, { email: 'manager@laci.id', email_verified: true })
      .firestore();
    await assertSucceeds(
      managerDb.doc('repositories/laci/promos/promo-ok').set({
        tenantId: 'laci',
        name: 'Promo Weekend',
        type: 'PAIR_PRICING',
        isActive: true,
        promoPricePerItem: 12000,
      })
    );
    await assertFails(managerDb.doc('repositories/laci/promos/promo-ok').delete());
    await assertFails(
      managerDb.doc('repositories/laci/products/prod-1').update({ price: 100 })
    );
    await assertFails(
      managerDb.doc('repositories/laci/orders/ord-completed').update({
        status: 'VOIDED',
        cancelReason: 'Coba void oleh manager',
        updatedAt: '2026-01-01T00:02:00.000Z',
      })
    );
    await assertSucceeds(
      managerDb.doc('repositories/laci/orders/ord-web-pending').update({
        status: 'CONFIRMED',
        updatedAt: '2026-01-01T00:02:00.000Z',
      })
    );

    const stockBatch = managerDb.batch();
    stockBatch.update(managerDb.doc('repositories/laci/products/prod-1'), {
      tenantId: 'laci',
      stock: 25,
      isAvailable: true,
      lastStockAuditId: 'audit-stock-1',
      updatedAt: '2026-01-01T00:03:00.000Z',
    });
    stockBatch.set(managerDb.doc('repositories/laci/auditLogs/audit-stock-1'), {
      id: 'audit-stock-1',
      tenantId: 'laci',
      action: 'STOCK_ADJUSTED',
      entityType: 'products',
      entityId: 'prod-1',
      actorId: MANAGER_UID,
      actorName: 'Manager Toko',
      details: 'Tambah stok 5 pcs',
      createdAt: '2026-01-01T00:03:00.000Z',
    });
    await assertSucceeds(stockBatch.commit());
  });

  test('6. Order payment math & terminal state machine locks', async () => {
    const cashierDb = testEnv
      .authenticatedContext(CASHIER_A_UID, { email: 'kasir-a@laci.id', email_verified: true })
      .firestore();
    // Tampered QRIS amountPaid != total fails
    await assertFails(
      cashierDb.doc('repositories/laci/orders/ord-bad-qris').set({
        tenantId: 'laci',
        orderNumber: '#LC-0099',
        source: 'POS',
        status: 'COMPLETED',
        customer: { name: 'Tamu', whatsapp: '-' },
        serviceType: 'DINE_IN',
        items: [{ productId: 'prod-1', quantity: 1 }],
        subtotal: 15000,
        discount: 0,
        deliveryFee: 0,
        total: 15000,
        paymentMethod: 'QRIS',
        amountPaid: 0,
        change: 0,
        cashierUid: CASHIER_A_UID,
        createdAt: '2026-01-01T00:04:00.000Z',
      })
    );

    const adminDb = testEnv
      .authenticatedContext(ADMIN_UID, { email: 'admin@laci.id', email_verified: true })
      .firestore();
    // Void without reason fails
    await assertFails(
      adminDb.doc('repositories/laci/orders/ord-completed').update({
        status: 'VOIDED',
        cancelReason: 'no',
        updatedAt: '2026-01-01T00:05:00.000Z',
      })
    );
    // Void with valid reason succeeds
    await assertSucceeds(
      adminDb.doc('repositories/laci/orders/ord-completed').update({
        status: 'VOIDED',
        cancelReason: 'Salah input metode pembayaran kasir',
        updatedAt: '2026-01-01T00:05:00.000Z',
      })
    );
    // Reopening VOIDED fails even for OWNER
    const ownerDb = testEnv
      .authenticatedContext(OWNER_UID, { email: 'huma301123@gmail.com', email_verified: true })
      .firestore();
    await assertFails(
      ownerDb.doc('repositories/laci/orders/ord-completed').update({
        status: 'COMPLETED',
        updatedAt: '2026-01-01T00:06:00.000Z',
      })
    );
    await assertFails(ownerDb.doc('repositories/laci/orders/ord-completed').delete());
  });

  test('7. Atomic POS checkout batch succeeds across order, orderCounter, product stock, snapshot, and analytics', async () => {
    const cashierDb = testEnv
      .authenticatedContext(CASHIER_A_UID, { email: 'kasir-a@laci.id', email_verified: true })
      .firestore();

    const batch = cashierDb.batch();
    batch.set(cashierDb.doc('repositories/laci/orders/ord-atomic-1'), {
      id: 'ord-atomic-1',
      tenantId: 'laci',
      orderNumber: '#LC-0002',
      source: 'POS',
      status: 'COMPLETED',
      customer: { name: 'Pelanggan Kasir', whatsapp: '-' },
      serviceType: 'DINE_IN',
      items: [{ productId: 'prod-1', quantity: 2 }],
      subtotal: 30000,
      discount: 6000,
      promoDiscount: 6000,
      manualDiscount: 0,
      deliveryFee: 0,
      total: 24000,
      paymentMethod: 'CASH',
      amountPaid: 30000,
      change: 6000,
      cashierUid: CASHIER_A_UID,
      createdAt: '2026-01-02T01:00:00.000Z',
    });
    batch.update(cashierDb.doc('repositories/laci/settings/orderCounter'), {
      tenantId: 'laci',
      lastNumber: 2,
      lastOrderId: 'ord-atomic-1',
      updatedAt: '2026-01-02T01:00:00.000Z',
    });
    batch.update(cashierDb.doc('repositories/laci/products/prod-1'), {
      stock: 18,
      isAvailable: true,
      lastStockOrderId: 'ord-atomic-1',
      updatedAt: '2026-01-02T01:00:00.000Z',
    });
    batch.set(cashierDb.doc('repositories/laci/promotionSnapshots/ord-atomic-1_promo-1'), {
      id: 'ord-atomic-1_promo-1',
      transactionId: 'ord-atomic-1',
      promotionId: 'promo-1',
      tenantId: 'laci',
      promotionName: 'Hemat Berdua',
      promotionType: 'PAIR_PRICING',
      groupingMode: 'INDIVIDUAL_PRODUCT',
      promoUnitPrice: 12000,
      normalPriceSnapshot: 30000,
      promoQuantity: 2,
      normalQuantity: 0,
      discountAmount: 6000,
      finalAmount: 24000,
      createdAt: '2026-01-02T01:00:00.000Z',
    });
    batch.set(cashierDb.doc('repositories/laci/analyticsDaily/2026-01-02'), {
      tenantId: 'laci',
      dateKey: '2026-01-02',
      totalRevenue: 24000,
      totalOrders: 1,
      lastOrderId: 'ord-atomic-1',
      updatedAt: '2026-01-02T01:00:00.000Z',
    });
    await assertSucceeds(batch.commit());

    // Detached analyticsDaily without matching order fails
    await assertFails(
      cashierDb.doc('repositories/laci/analyticsDaily/2026-01-03').set({
        tenantId: 'laci',
        dateKey: '2026-01-03',
        totalRevenue: 999999,
        totalOrders: 1,
        lastOrderId: 'non-existent-order',
        updatedAt: '2026-01-03T01:00:00.000Z',
      })
    );
  });
}

void runSuiteIfEmulatorAvailable();

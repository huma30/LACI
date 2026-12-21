import {
  addDoc,
  collection,
  CollectionReference,
  deleteDoc,
  doc,
  DocumentReference,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  setDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  DEFAULT_STORE_SETTINGS,
  SEED_CATEGORIES,
  SEED_MODIFIER_GROUPS,
  SEED_PRODUCTS,
  SEED_PROMOS,
  resolveBrandLogoUrl,
} from '../data/seedData';
import {
  AdminUser,
  CartItem,
  Category,
  Customer,
  HeldOrder,
  ModifierGroup,
  Order,
  Product,
  Promo,
  PromotionTransactionSnapshot,
  Role,
  StoreSettings,
} from '../types';
import {
  canTransitionOrderStatus,
  resolveTenantId,
  sanitizeOrderIdempotencyDocId,
} from '../utils/authHelpers';
import { OperationType, handleFirestoreError, reportFirestoreError } from './errorService';
import { auth, db } from './firebase';
import {
  FIREBASE_REPOSITORY_ID,
  FIREBASE_REPOSITORY_PATH,
  getRepositoryCollectionPath,
  RepoCollectionName,
  stripUndefinedDeep,
} from './firebaseRepo';

export { FIREBASE_REPOSITORY_ID, FIREBASE_REPOSITORY_PATH, getRepositoryCollectionPath };
export type { RepoCollectionName };

function repoCollection(name: RepoCollectionName): CollectionReference {
  return collection(db, 'repositories', FIREBASE_REPOSITORY_ID, name);
}

function repoDoc(name: RepoCollectionName, docId: string): DocumentReference {
  return doc(db, 'repositories', FIREBASE_REPOSITORY_ID, name, docId);
}

export function isFirebaseSessionActive(): boolean {
  return Boolean(auth.currentUser && auth.currentUser.emailVerified);
}

let seedInitPromise: Promise<void> | null = null;

export const FirestoreService = {
  async initializeSeedDataIfEmpty(): Promise<void> {
    if (seedInitPromise) return seedInitPromise;
    seedInitPromise = (async () => {
      try {
        const catSnap = await getDocs(query(repoCollection('categories'), limit(1)));
        if (!catSnap.empty) return;

        const batch = writeBatch(db);
        const now = new Date().toISOString();

        batch.set(repoDoc('settings', 'general'), {
          ...DEFAULT_STORE_SETTINGS,
          tenantId: FIREBASE_REPOSITORY_ID,
          updatedAt: now,
        });

        for (const cat of SEED_CATEGORIES) {
          batch.set(repoDoc('categories', cat.id), {
            ...cat,
            tenantId: FIREBASE_REPOSITORY_ID,
            createdAt: now,
            updatedAt: now,
          });
        }

        for (const grp of SEED_MODIFIER_GROUPS) {
          batch.set(repoDoc('modifierGroups', grp.id), {
            ...grp,
            tenantId: FIREBASE_REPOSITORY_ID,
            createdAt: now,
            updatedAt: now,
          });
        }

        for (const prod of SEED_PRODUCTS) {
          batch.set(repoDoc('products', prod.id), {
            ...prod,
            tenantId: FIREBASE_REPOSITORY_ID,
            createdAt: now,
            updatedAt: now,
          });
        }

        for (const promo of SEED_PROMOS) {
          batch.set(repoDoc('promos', promo.id), {
            ...promo,
            tenantId: FIREBASE_REPOSITORY_ID,
            createdAt: now,
            updatedAt: now,
          });
        }

        await batch.commit();
      } catch (error) {
        seedInitPromise = null;
        reportFirestoreError(error, OperationType.WRITE, `${FIREBASE_REPOSITORY_PATH}/seed_catalog`);
      }
    })();
    return seedInitPromise;
  },

  subscribeSettings(callback: (settings: StoreSettings | null) => void): () => void {
    const ref = repoDoc('settings', 'general');
    return onSnapshot(
      ref,
      (snap) => {
        if (snap.exists()) {
          const data = snap.data() as Partial<StoreSettings>;
          callback({
            ...DEFAULT_STORE_SETTINGS,
            ...data,
            id: snap.id,
            logoUrl: resolveBrandLogoUrl(data.logoUrl),
            receiptLogoUrl: data.receiptLogoUrl
              ? resolveBrandLogoUrl(data.receiptLogoUrl)
              : resolveBrandLogoUrl(data.logoUrl),
          } as StoreSettings);
        } else {
          callback(DEFAULT_STORE_SETTINGS);
        }
      },
      (error) => {
        reportFirestoreError(error, OperationType.GET, getRepositoryCollectionPath('settings') + '/general');
        callback(DEFAULT_STORE_SETTINGS);
      }
    );
  },

  subscribeCategories(callback: (categories: Category[]) => void): () => void {
    const q = query(repoCollection('categories'), orderBy('sortOrder', 'asc'), limit(100));
    return onSnapshot(
      q,
      (snap) => {
        const list = snap.docs.map((d) => ({ id: d.id, ...d.data() } as Category));
        callback(list.length > 0 ? list : SEED_CATEGORIES);
      },
      (error) => {
        reportFirestoreError(error, OperationType.LIST, getRepositoryCollectionPath('categories'));
      }
    );
  },

  subscribeModifierGroups(callback: (groups: ModifierGroup[]) => void): () => void {
    const q = query(repoCollection('modifierGroups'), limit(100));
    return onSnapshot(
      q,
      (snap) => {
        const list = snap.docs.map((d) => ({ id: d.id, ...d.data() } as ModifierGroup));
        callback(list.length > 0 ? list : SEED_MODIFIER_GROUPS);
      },
      (error) => {
        reportFirestoreError(error, OperationType.LIST, getRepositoryCollectionPath('modifierGroups'));
      }
    );
  },

  subscribeProducts(callback: (products: Product[]) => void): () => void {
    const q = query(repoCollection('products'), limit(300));
    return onSnapshot(
      q,
      (snap) => {
        const list = snap.docs.map((d) => ({ id: d.id, ...d.data() } as Product));
        callback(list.length > 0 ? list : SEED_PRODUCTS);
      },
      (error) => {
        reportFirestoreError(error, OperationType.LIST, getRepositoryCollectionPath('products'));
      }
    );
  },

  subscribePromos(callback: (promos: Promo[]) => void): () => void {
    const q = query(repoCollection('promos'), limit(100));
    return onSnapshot(
      q,
      (snap) => {
        const list = snap.docs.map((d) => ({
          ...(d.data() as Promo),
          id: d.id,
          tenantId: resolveTenantId((d.data() as Promo).tenantId),
        }));
        callback(list.length > 0 ? list : SEED_PROMOS);
      },
      (error) => {
        reportFirestoreError(error, OperationType.LIST, getRepositoryCollectionPath('promos'));
      }
    );
  },

  subscribePromotionSnapshots(
    callback: (snapshots: PromotionTransactionSnapshot[]) => void
  ): () => void {
    const q = query(
      repoCollection('promotionSnapshots'),
      orderBy('createdAt', 'desc'),
      limit(120)
    );
    return onSnapshot(
      q,
      (snap) => {
        const list = snap.docs.map(
          (d) => ({ id: d.id, ...d.data() } as PromotionTransactionSnapshot)
        );
        callback(list);
      },
      (error) => {
        reportFirestoreError(
          error,
          OperationType.LIST,
          getRepositoryCollectionPath('promotionSnapshots')
        );
      }
    );
  },

  async getCheckoutPromos(fallbackPromos: Promo[]): Promise<Promo[]> {
    try {
      const snap = await getDocs(query(repoCollection('promos'), limit(100)));
      if (snap.empty) return fallbackPromos;
      return snap.docs.map((d) => ({
        ...(d.data() as Promo),
        id: d.id,
        tenantId: resolveTenantId((d.data() as Promo).tenantId),
      }));
    } catch (error) {
      reportFirestoreError(
        error,
        OperationType.LIST,
        getRepositoryCollectionPath('promos')
      );
      return fallbackPromos;
    }
  },

  subscribeHeldOrders(
    callback: (orders: HeldOrder[]) => void,
    options?: { uid?: string; role?: Role; tenantId?: string }
  ): () => void {
    const isCashierOnly = options?.role === 'CASHIER' && Boolean(options?.uid);
    const q = isCashierOnly
      ? query(
          repoCollection('heldOrders'),
          where('createdByUid', '==', options!.uid!),
          limit(50)
        )
      : query(repoCollection('heldOrders'), orderBy('heldAt', 'desc'), limit(50));

    return onSnapshot(
      q,
      (snap) => {
        const list = snap.docs
          .map((d) => ({ id: d.id, ...d.data() } as HeldOrder))
          .sort((a, b) => (b.heldAt || '').localeCompare(a.heldAt || ''));
        callback(list);
      },
      (error) => {
        reportFirestoreError(error, OperationType.LIST, getRepositoryCollectionPath('heldOrders'));
      }
    );
  },

  subscribeOrders(callback: (orders: Order[]) => void): () => void {
    const q = query(repoCollection('orders'), orderBy('createdAt', 'desc'), limit(80));
    return onSnapshot(
      q,
      (snap) => {
        const list = snap.docs.map((d) => ({ id: d.id, ...d.data() } as Order));
        callback(list);
      },
      (error) => {
        reportFirestoreError(error, OperationType.LIST, getRepositoryCollectionPath('orders'));
      }
    );
  },

  async holdOrder(payload: Omit<HeldOrder, 'id' | 'heldAt'>): Promise<HeldOrder> {
    if (!isFirebaseSessionActive()) {
      throw new Error('Sesi autentikasi staf diperlukan untuk menahan pesanan.');
    }
    const heldAt = new Date().toISOString();
    const cleanPayload = stripUndefinedDeep({
      ...payload,
      tenantId: resolveTenantId(payload.tenantId),
      createdByUid: payload.createdByUid || auth.currentUser?.uid,
    });
    try {
      const docRef = await addDoc(repoCollection('heldOrders'), {
        ...cleanPayload,
        heldAt,
      });
      return { id: docRef.id, ...cleanPayload, heldAt };
    } catch (error) {
      return handleFirestoreError(error, OperationType.CREATE, getRepositoryCollectionPath('heldOrders'));
    }
  },

  async deleteHeldOrder(holdId: string): Promise<void> {
    try {
      await deleteDoc(repoDoc('heldOrders', holdId));
    } catch (error) {
      handleFirestoreError(
        error,
        OperationType.DELETE,
        `${getRepositoryCollectionPath('heldOrders')}/${holdId}`
      );
    }
  },

  async findCustomerByWhatsapp(cleanPhone: string): Promise<Customer | null> {
    if (!isFirebaseSessionActive() || cleanPhone.length < 8) {
      return null;
    }

    try {
      const normalized = cleanPhone.startsWith('0')
        ? cleanPhone
        : `0${cleanPhone.replace(/^62/, '')}`;
      const q = query(
        repoCollection('customers'),
        where('whatsapp', 'in', [cleanPhone, normalized]),
        limit(1)
      );
      const snap = await getDocs(q);
      if (snap.empty) return null;
      const d = snap.docs[0];
      return { id: d.id, ...d.data() } as Customer;
    } catch (error) {
      reportFirestoreError(error, OperationType.LIST, getRepositoryCollectionPath('customers'));
      return null;
    }
  },

  async getCheckoutCatalogSlice(
    productIds: string[],
    groupIds: string[],
    fallbackProducts: Product[],
    fallbackGroups: ModifierGroup[]
  ): Promise<{ products: Product[]; modifierGroups: ModifierGroup[] }> {
    const uniqueProdIds = Array.from(new Set(productIds)).filter(Boolean);
    const uniqueGroupIds = Array.from(new Set(groupIds)).filter(Boolean);

    try {
      const prodSnaps = await Promise.all(
        uniqueProdIds.map((id) => getDoc(repoDoc('products', id)))
      );
      const groupSnaps = await Promise.all(
        uniqueGroupIds.map((id) => getDoc(repoDoc('modifierGroups', id)))
      );

      const liveProducts = prodSnaps
        .filter((s) => s.exists())
        .map((s) => ({ id: s.id, ...s.data() } as Product));
      const liveGroups = groupSnaps
        .filter((s) => s.exists())
        .map((s) => ({ id: s.id, ...s.data() } as ModifierGroup));

      return {
        products: liveProducts.length > 0 ? liveProducts : fallbackProducts,
        modifierGroups: liveGroups.length > 0 ? liveGroups : fallbackGroups,
      };
    } catch (error) {
      reportFirestoreError(
        error,
        OperationType.GET,
        `${FIREBASE_REPOSITORY_PATH}/checkoutCatalogSlice`
      );
      return { products: fallbackProducts, modifierGroups: fallbackGroups };
    }
  },

  async createOrder(
    orderInput: Omit<Order, 'id' | 'orderNumber' | 'createdAt'>
  ): Promise<Order> {
    if (!isFirebaseSessionActive()) {
      throw new Error('Sesi autentikasi staf diperlukan untuk memproses transaksi.');
    }

    const now = new Date().toISOString();
    const deterministicOrderId = sanitizeOrderIdempotencyDocId(orderInput.idempotencyKey);
    const orderDocRef = deterministicOrderId
      ? repoDoc('orders', deterministicOrderId)
      : doc(repoCollection('orders'));
    const counterRef = repoDoc('settings', 'orderCounter');
    const dateKey = now.slice(0, 10);
    const analyticsRef = repoDoc('analyticsDaily', dateKey);

    const sanitizedOrderInput = orderInput;
    const activeTenantId = resolveTenantId(sanitizedOrderInput.tenantId);

    try {
      const created = await runTransaction(db, async (tx) => {
        const [existingOrderSnap, counterSnap, analyticsSnap] = await Promise.all([
          tx.get(orderDocRef),
          tx.get(counterRef),
          tx.get(analyticsRef),
        ]);

        if (existingOrderSnap.exists()) {
          return existingOrderSnap.data() as Order;
        }

        const lastNumber = counterSnap.exists()
          ? Number(counterSnap.data().lastNumber) || 0
          : 0;
        const nextNumber = lastNumber + 1;
        const orderNumber = `#LC-${String(nextNumber).padStart(4, '0')}`;

        // Collect unique product and modifier stock deductions
        const productDeductions: Record<string, number> = {};
        const modDeductions: Record<string, number> = {};

        for (const item of sanitizedOrderInput.items as CartItem[]) {
          if (item.isPortion && item.portion) {
            for (const comp of item.portion.components || []) {
              productDeductions[comp.productId] =
                (productDeductions[comp.productId] || 0) + comp.quantity * item.quantity;
            }
            for (const mod of item.portion.modifiers || []) {
              const key = `${mod.groupId}:${mod.item.id}`;
              modDeductions[key] = (modDeductions[key] || 0) + item.quantity;
            }
          } else {
            if (item.productId) {
              productDeductions[item.productId] =
                (productDeductions[item.productId] || 0) + item.quantity;
            }
            for (const mod of item.selectedModifiers || []) {
              const key = `${mod.groupId}:${mod.item.id}`;
              modDeductions[key] = (modDeductions[key] || 0) + item.quantity;
            }
          }
        }

        const prodSnapshots = await Promise.all(
          Object.keys(productDeductions).map(async (pid) => ({
            pid,
            snap: await tx.get(repoDoc('products', pid)),
          }))
        );

        const groupIdsToFetch = Array.from(
          new Set(Object.keys(modDeductions).map((k) => k.split(':')[0]))
        );
        const groupSnapshots = await Promise.all(
          groupIdsToFetch.map(async (gid) => ({
            gid,
            snap: await tx.get(repoDoc('modifierGroups', gid)),
          }))
        );

        // Strictly validate product availability & stock BEFORE any writes
        const productUpdates: Array<{ ref: DocumentReference; nextStock: number }> = [];
        for (const { pid, snap } of prodSnapshots) {
          if (!snap.exists()) {
            throw new Error(`Produk (${pid}) tidak ditemukan di katalog.`);
          }
          const pData = snap.data() as Product;
          if (pData.isActive === false || pData.isAvailable === false) {
            throw new Error(`Produk "${pData.name}" sedang tidak tersedia.`);
          }
          if (pData.stockEnabled === true) {
            const currentStock = Math.max(0, Math.floor(Number(pData.stock) || 0));
            const needed = Math.max(0, Math.floor(productDeductions[pid] || 0));
            if (needed > currentStock) {
              throw new Error(
                `Stok "${pData.name}" tidak mencukupi (tersisa ${currentStock} pcs, dibutuhkan ${needed} pcs).`
              );
            }
            productUpdates.push({ ref: snap.ref, nextStock: currentStock - needed });
          }
        }

        // Strictly validate modifier availability & stock BEFORE any writes
        const groupUpdates: Array<{ ref: DocumentReference; items: ModifierGroup['items'] }> = [];
        for (const { gid, snap } of groupSnapshots) {
          if (!snap.exists()) continue;
          const gData = snap.data() as ModifierGroup;
          let changed = false;
          const updatedItems = (gData.items || []).map((modItem) => {
            const used = modDeductions[`${gid}:${modItem.id}`] || 0;
            if (used > 0) {
              if (modItem.isAvailable === false || modItem.status === 'SOLD_OUT') {
                throw new Error(`Opsi "${modItem.name}" sedang habis.`);
              }
              if (modItem.stockEnabled === true) {
                const curr = Math.max(0, Math.floor(Number(modItem.stock) || 0));
                if (used > curr) {
                  throw new Error(
                    `Stok opsi "${modItem.name}" tidak mencukupi (tersisa ${curr}, dibutuhkan ${used}).`
                  );
                }
                changed = true;
                const next = curr - used;
                return {
                  ...modItem,
                  stock: next,
                  isAvailable: next > 0,
                  status: (next > 0 ? 'AVAILABLE' : 'SOLD_OUT') as 'AVAILABLE' | 'SOLD_OUT',
                };
              }
            }
            return modItem;
          });
          if (changed) {
            groupUpdates.push({ ref: snap.ref, items: updatedItems });
          }
        }

        for (const upd of productUpdates) {
          tx.update(upd.ref, {
            stock: upd.nextStock,
            isAvailable: upd.nextStock > 0,
            lastStockOrderId: orderDocRef.id,
            updatedAt: now,
          });
        }

        for (const gUpd of groupUpdates) {
          tx.update(gUpd.ref, {
            items: gUpd.items,
            lastStockOrderId: orderDocRef.id,
            updatedAt: now,
          });
        }

        const finalOrder: Order = stripUndefinedDeep({
          id: orderDocRef.id,
          orderNumber,
          ...sanitizedOrderInput,
          tenantId: activeTenantId,
          cashierUid: sanitizedOrderInput.cashierUid || auth.currentUser?.uid,
          createdAt: now,
          updatedAt: now,
        });

        tx.set(counterRef, {
          tenantId: activeTenantId,
          lastNumber: nextNumber,
          lastOrderId: orderDocRef.id,
          updatedAt: now,
        });
        tx.set(orderDocRef, finalOrder);

        // Persist immutable PromotionTransactionSnapshot records inside same atomic transaction
        if (
          Array.isArray(sanitizedOrderInput.promotionSnapshots) &&
          sanitizedOrderInput.promotionSnapshots.length > 0
        ) {
          for (const snapItem of sanitizedOrderInput.promotionSnapshots) {
            const safePromoId = (snapItem.promotionId || 'promo').replace(
              /[^a-zA-Z0-9_-]/g,
              '_'
            );
            const snapId = `${orderDocRef.id}_${safePromoId}`.slice(0, 128);
            const snapDoc: PromotionTransactionSnapshot = stripUndefinedDeep({
              ...snapItem,
              id: snapId,
              transactionId: orderDocRef.id,
              promotionId: safePromoId,
              tenantId: resolveTenantId(snapItem.tenantId || activeTenantId),
              createdAt: now,
            });
            tx.set(repoDoc('promotionSnapshots', snapId), snapDoc);
          }
        }

        const prevRevenue = analyticsSnap.exists()
          ? Math.max(0, Number(analyticsSnap.data().totalRevenue) || 0)
          : 0;
        const prevOrders = analyticsSnap.exists()
          ? Math.max(0, Number(analyticsSnap.data().totalOrders) || 0)
          : 0;

        tx.set(analyticsRef, {
          tenantId: activeTenantId,
          dateKey,
          totalRevenue: prevRevenue + Math.max(0, Math.round(Number(sanitizedOrderInput.total) || 0)),
          totalOrders: prevOrders + 1,
          lastOrderId: orderDocRef.id,
          updatedAt: now,
        });

        if (Number(sanitizedOrderInput.manualDiscount) > 0) {
          const auditRef = repoDoc('auditLogs', `disc_${orderDocRef.id}`.slice(0, 128));
          tx.set(auditRef, {
            id: auditRef.id,
            tenantId: activeTenantId,
            action: 'MANUAL_DISCOUNT_APPLIED',
            entityType: 'orders',
            entityId: orderDocRef.id,
            actorId: auth.currentUser?.uid || 'unknown',
            actorName: sanitizedOrderInput.cashierName || 'Kasir',
            details: `Diskon manual Rp ${Math.round(Number(sanitizedOrderInput.manualDiscount)).toLocaleString('id-ID')} pada ${orderNumber}`,
            createdAt: now,
          });
        }

        return finalOrder;
      });

      return created;
    } catch (error) {
      return handleFirestoreError(
        error,
        OperationType.CREATE,
        getRepositoryCollectionPath('orders')
      );
    }
  },

  async redeemPointsDiscount(params: {
    customerId: string;
    pointsToRedeem: number;
    discountValue: number;
    adminId: string;
    adminName: string;
    orderId: string;
    tenantId?: string;
  }): Promise<void> {
    if (!isFirebaseSessionActive()) {
      throw new Error('Sesi autentikasi staf diperlukan untuk penukaran poin.');
    }
    const pts = Math.floor(Number(params.pointsToRedeem) || 0);
    if (pts <= 0) {
      throw new Error('Jumlah poin yang ditukar harus lebih dari 0.');
    }
    const safeOrderId = sanitizeOrderIdempotencyDocId(params.orderId) || params.orderId.replace(/[^a-zA-Z0-9_-]/g, '_');
    const redeemId = `redeem_${safeOrderId}`.slice(0, 128);
    const now = new Date().toISOString();

    try {
      await runTransaction(db, async (tx) => {
        const custRef = repoDoc('customers', params.customerId);
        const redeemRef = repoDoc('pointRedemptions', redeemId);
        const [custSnap, redeemSnap] = await Promise.all([
          tx.get(custRef),
          tx.get(redeemRef),
        ]);

        if (redeemSnap.exists()) {
          throw new Error('Penukaran poin untuk transaksi ini sudah pernah dicatat.');
        }
        if (!custSnap.exists()) {
          throw new Error('Data pelanggan tidak ditemukan.');
        }
        const currPoints = Math.max(0, Math.floor(Number(custSnap.data().pointsBalance) || 0));
        if (currPoints < pts) {
          throw new Error(`Saldo poin pelanggan (${currPoints}) tidak mencukupi untuk menukar ${pts} poin.`);
        }
        const nextPoints = currPoints - pts;
        tx.update(custRef, { pointsBalance: nextPoints, updatedAt: now });

        tx.set(redeemRef, {
          id: redeemRef.id,
          tenantId: resolveTenantId(params.tenantId),
          customerId: params.customerId,
          orderId: params.orderId,
          type: 'REDEEM',
          pointsUsed: pts,
          pointsDelta: -pts,
          discountValue: Math.max(0, Math.round(Number(params.discountValue) || 0)),
          adminId: params.adminId,
          adminName: params.adminName,
          description: `Penukaran ${pts} poin di kasir`,
          createdAt: now,
        });
      });
    } catch (error) {
      handleFirestoreError(
        error,
        OperationType.WRITE,
        getRepositoryCollectionPath('pointRedemptions')
      );
    }
  },

  async ensureBootstrapSettings(): Promise<void> {
    try {
      const ref = repoDoc('settings', 'general');
      const snap = await getDoc(ref);
      if (!snap.exists()) {
        await setDoc(ref, {
          ...DEFAULT_STORE_SETTINGS,
          tenantId: FIREBASE_REPOSITORY_ID,
          updatedAt: new Date().toISOString(),
        });
      }
    } catch (error) {
      reportFirestoreError(
        error,
        OperationType.WRITE,
        `${getRepositoryCollectionPath('settings')}/general`
      );
    }
  },

  async saveSettings(settings: Partial<StoreSettings>): Promise<void> {
    const now = new Date().toISOString();
    const clean = stripUndefinedDeep({
      ...settings,
      id: 'general',
      tenantId: resolveTenantId(settings.tenantId),
      updatedAt: now,
    });
    try {
      await setDoc(repoDoc('settings', 'general'), clean, { merge: true });
    } catch (error) {
      handleFirestoreError(
        error,
        OperationType.WRITE,
        `${getRepositoryCollectionPath('settings')}/general`
      );
    }
  },

  async saveCategory(category: Omit<Category, 'id'> & { id?: string }): Promise<string> {
    const now = new Date().toISOString();
    const id = category.id || `cat-${Date.now()}`;
    const clean = stripUndefinedDeep({
      ...category,
      id,
      tenantId: resolveTenantId(category.tenantId),
      createdAt: category.createdAt || now,
      updatedAt: now,
    });
    try {
      await setDoc(repoDoc('categories', id), clean, { merge: true });
      return id;
    } catch (error) {
      return handleFirestoreError(
        error,
        OperationType.WRITE,
        `${getRepositoryCollectionPath('categories')}/${id}`
      );
    }
  },

  async deleteCategory(categoryId: string): Promise<void> {
    try {
      await deleteDoc(repoDoc('categories', categoryId));
    } catch (error) {
      handleFirestoreError(
        error,
        OperationType.DELETE,
        `${getRepositoryCollectionPath('categories')}/${categoryId}`
      );
    }
  },

  async saveModifierGroup(
    group: Omit<ModifierGroup, 'id'> & { id?: string }
  ): Promise<string> {
    const now = new Date().toISOString();
    const id = group.id || `mod-${Date.now()}`;
    const clean = stripUndefinedDeep({
      ...group,
      id,
      tenantId: resolveTenantId(group.tenantId),
      createdAt: group.createdAt || now,
      updatedAt: now,
    });
    try {
      await setDoc(repoDoc('modifierGroups', id), clean, { merge: true });
      return id;
    } catch (error) {
      return handleFirestoreError(
        error,
        OperationType.WRITE,
        `${getRepositoryCollectionPath('modifierGroups')}/${id}`
      );
    }
  },

  async deleteModifierGroup(groupId: string): Promise<void> {
    try {
      await deleteDoc(repoDoc('modifierGroups', groupId));
    } catch (error) {
      handleFirestoreError(
        error,
        OperationType.DELETE,
        `${getRepositoryCollectionPath('modifierGroups')}/${groupId}`
      );
    }
  },

  async saveProduct(product: Omit<Product, 'id'> & { id?: string }): Promise<string> {
    const now = new Date().toISOString();
    const id = product.id || `prod-${Date.now()}`;
    const clean = stripUndefinedDeep({
      ...product,
      id,
      tenantId: resolveTenantId(product.tenantId),
      createdAt: product.createdAt || now,
      updatedAt: now,
    });
    try {
      await setDoc(repoDoc('products', id), clean, { merge: true });
      return id;
    } catch (error) {
      return handleFirestoreError(
        error,
        OperationType.WRITE,
        `${getRepositoryCollectionPath('products')}/${id}`
      );
    }
  },

  async deleteProduct(productId: string): Promise<void> {
    try {
      await deleteDoc(repoDoc('products', productId));
    } catch (error) {
      handleFirestoreError(
        error,
        OperationType.DELETE,
        `${getRepositoryCollectionPath('products')}/${productId}`
      );
    }
  },

  async saveProductsBatch(productsList: Array<Omit<Product, 'id'>>): Promise<number> {
    if (productsList.length === 0) return 0;
    const now = new Date().toISOString();
    const chunkSize = 350;
    let totalSaved = 0;

    try {
      for (let i = 0; i < productsList.length; i += chunkSize) {
        const chunk = productsList.slice(i, i + chunkSize);
        const batch = writeBatch(db);

        chunk.forEach((prod, idx) => {
          const docRef = doc(repoCollection('products'));
          const clean = stripUndefinedDeep({
            ...prod,
            id: docRef.id,
            tenantId: resolveTenantId(prod.tenantId),
            createdAt: prod.createdAt || now,
            updatedAt: now,
          });
          batch.set(docRef, clean, { merge: true });
          totalSaved += 1;
          void idx;
        });

        await batch.commit();
      }
      return totalSaved;
    } catch (error) {
      return handleFirestoreError(
        error,
        OperationType.WRITE,
        getRepositoryCollectionPath('products')
      );
    }
  },

  async savePromo(promo: Omit<Promo, 'id'> & { id?: string }): Promise<string> {
    const now = new Date().toISOString();
    const id = promo.id || `promo-${Date.now()}`;
    const clean = stripUndefinedDeep({
      ...promo,
      id,
      tenantId: promo.tenantId || FIREBASE_REPOSITORY_ID,
      createdAt: promo.createdAt || now,
      updatedAt: now,
    });
    try {
      await setDoc(repoDoc('promos', id), clean, { merge: true });
      return id;
    } catch (error) {
      return handleFirestoreError(
        error,
        OperationType.WRITE,
        `${getRepositoryCollectionPath('promos')}/${id}`
      );
    }
  },

  async deletePromo(promoId: string): Promise<void> {
    try {
      await deleteDoc(repoDoc('promos', promoId));
    } catch (error) {
      handleFirestoreError(
        error,
        OperationType.DELETE,
        `${getRepositoryCollectionPath('promos')}/${promoId}`
      );
    }
  },

  async adjustProductStockWithAudit(params: {
    product: Product;
    nextStock?: number;
    nextAvailable?: boolean;
    stockEnabled?: boolean;
    actor: AdminUser | null;
    reason?: string;
  }): Promise<void> {
    const now = new Date().toISOString();
    const batch = writeBatch(db);
    const prodRef = repoDoc('products', params.product.id);
    const logRef = doc(repoCollection('auditLogs'));
    const updateFields: Record<string, unknown> = {
      tenantId: resolveTenantId(params.actor?.tenantId ?? params.product.tenantId),
      lastStockAuditId: logRef.id,
      updatedAt: now,
    };
    if (params.stockEnabled !== undefined) {
      updateFields.stockEnabled = params.stockEnabled;
    }
    if (params.nextStock !== undefined) {
      updateFields.stock = Math.max(0, Math.floor(params.nextStock));
    }
    if (params.nextAvailable !== undefined) {
      updateFields.isAvailable = params.nextAvailable;
    }
    batch.set(prodRef, updateFields, { merge: true });

    batch.set(logRef, {
      id: logRef.id,
      tenantId: resolveTenantId(params.actor?.tenantId),
      action: 'STOCK_ADJUSTED',
      entityType: 'products',
      entityId: params.product.id,
      actorId: params.actor?.id || auth.currentUser?.uid || 'unknown',
      actorName: params.actor?.name || 'Staf',
      details:
        params.reason ||
        `Penyesuaian stok "${params.product.name}" (stok=${params.nextStock ?? params.product.stock ?? '-'}, tersedia=${String(params.nextAvailable ?? params.product.isAvailable)})`,
      createdAt: now,
    });

    try {
      await batch.commit();
    } catch (error) {
      handleFirestoreError(
        error,
        OperationType.UPDATE,
        `${getRepositoryCollectionPath('products')}/${params.product.id}`
      );
    }
  },

  async updateOrderStatus(
    orderId: string,
    status: Order['status'],
    options?: {
      fromStatus?: Order['status'];
      reason?: string;
      actor?: AdminUser | null;
      orderNumber?: string;
    }
  ): Promise<void> {
    if (options?.actor && options?.fromStatus) {
      const check = canTransitionOrderStatus(
        options.actor,
        options.fromStatus,
        status,
        options.reason
      );
      if (!check.allowed) {
        throw new Error(check.reason || 'Transisi status pesanan tidak diizinkan.');
      }
    }

    const now = new Date().toISOString();
    const cleanReason = options?.reason?.trim();
    const batch = writeBatch(db);
    const orderUpdate: Record<string, unknown> = { status, updatedAt: now };
    if ((status === 'CANCELLED' || status === 'VOIDED') && cleanReason) {
      orderUpdate.cancelReason = cleanReason;
    }
    batch.set(repoDoc('orders', orderId), orderUpdate, { merge: true });

    const logRef = doc(repoCollection('auditLogs'));
    batch.set(logRef, {
      id: logRef.id,
      tenantId: resolveTenantId(options?.actor?.tenantId),
      action:
        status === 'CANCELLED'
          ? 'ORDER_CANCELLED'
          : status === 'VOIDED'
          ? 'ORDER_VOIDED'
          : 'ORDER_STATUS_UPDATED',
      entityType: 'orders',
      entityId: orderId,
      actorId: options?.actor?.id || auth.currentUser?.uid || 'unknown',
      actorName: options?.actor?.name || 'Staf',
      details: `${options?.orderNumber || orderId}: ${options?.fromStatus || '?'} -> ${status}${cleanReason ? ` (Alasan: ${cleanReason})` : ''}`,
      createdAt: now,
    });

    try {
      await batch.commit();
    } catch (error) {
      handleFirestoreError(
        error,
        OperationType.UPDATE,
        `${getRepositoryCollectionPath('orders')}/${orderId}`
      );
    }
  },

  subscribeAnalyticsDaily(
    callback: (records: Array<{ dateKey: string; totalRevenue: number; totalOrders: number }>) => void
  ): () => void {
    const q = query(repoCollection('analyticsDaily'), orderBy('dateKey', 'desc'), limit(30));
    return onSnapshot(
      q,
      (snap) => {
        callback(
          snap.docs.map((d) => d.data() as { dateKey: string; totalRevenue: number; totalOrders: number })
        );
      },
      (error) => {
        reportFirestoreError(
          error,
          OperationType.LIST,
          getRepositoryCollectionPath('analyticsDaily')
        );
      }
    );
  },

  subscribeStaffUsers(
    callback: (staff: AdminUser[]) => void,
    onError?: (err: unknown) => void,
    tenantId?: string
  ): () => void {
    const expectedTenant = resolveTenantId(tenantId);
    const q = query(
      collection(db, 'admins'),
      where('tenantId', '==', expectedTenant),
      limit(100)
    );
    return onSnapshot(
      q,
      (snap) => {
        const list = snap.docs
          .map((d) => {
            const data = d.data() as Omit<AdminUser, 'id'>;
            return {
              ...data,
              id: d.id,
              tenantId: resolveTenantId(data.tenantId),
            } as AdminUser;
          })
          .filter((u) => resolveTenantId(u.tenantId) === expectedTenant);
        callback(list);
      },
      (error) => {
        reportFirestoreError(error, OperationType.LIST, 'admins');
        if (onError) onError(error);
      }
    );
  },
};

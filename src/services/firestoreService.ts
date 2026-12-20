import {
  addDoc,
  collection,
  CollectionReference,
  deleteDoc,
  doc,
  DocumentReference,
  getDoc,
  getDocs,
  increment,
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
  StoreSettings,
} from '../types';
import { resolveTenantId } from '../utils/authHelpers';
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
          updatedAt: now,
        });

        for (const cat of SEED_CATEGORIES) {
          batch.set(repoDoc('categories', cat.id), {
            ...cat,
            createdAt: now,
            updatedAt: now,
          });
        }

        for (const grp of SEED_MODIFIER_GROUPS) {
          batch.set(repoDoc('modifierGroups', grp.id), {
            ...grp,
            createdAt: now,
            updatedAt: now,
          });
        }

        for (const prod of SEED_PRODUCTS) {
          batch.set(repoDoc('products', prod.id), {
            ...prod,
            createdAt: now,
            updatedAt: now,
          });
        }

        for (const promo of SEED_PROMOS) {
          batch.set(repoDoc('promos', promo.id), {
            ...promo,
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

  subscribeHeldOrders(callback: (orders: HeldOrder[]) => void): () => void {
    const q = query(repoCollection('heldOrders'), orderBy('heldAt', 'desc'), limit(50));
    return onSnapshot(
      q,
      (snap) => {
        const list = snap.docs.map((d) => ({ id: d.id, ...d.data() } as HeldOrder));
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
    const heldAt = new Date().toISOString();
    const cleanPayload = stripUndefinedDeep(payload);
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
    const now = new Date().toISOString();
    const orderDocRef = doc(repoCollection('orders'));
    const counterRef = repoDoc('settings', 'orderCounter');
    const dateKey = now.slice(0, 10);
    const analyticsRef = repoDoc('analyticsDaily', dateKey);

    if (!isFirebaseSessionActive()) {
      throw new Error('Sesi login terverifikasi diperlukan untuk membuat transaksi.');
    }
    const sanitizedOrderInput: Omit<Order, 'id' | 'orderNumber' | 'createdAt'> = orderInput;

    try {
      const created = await runTransaction(db, async (tx) => {
        const counterSnap = await tx.get(counterRef);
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

        // Apply product stock updates
        for (const { pid, snap } of prodSnapshots) {
          if (!snap.exists()) {
            throw new Error(`Produk ${pid} tidak ditemukan. Muat ulang katalog sebelum checkout.`);
          }
          const pData = snap.data() as Product;
          if (pData.stockEnabled === true) {
            const currentStock = Math.max(0, Math.floor(Number(pData.stock) || 0));
            const requiredStock = productDeductions[pid] || 0;
            if (!Number.isInteger(requiredStock) || requiredStock <= 0 || currentStock < requiredStock) {
              throw new Error(`Stok produk "${pData.name}" tidak mencukupi. Stok tersedia: ${currentStock}.`);
            }
            const nextStock = currentStock - requiredStock;
            tx.update(snap.ref, {
              stock: nextStock,
              isAvailable: nextStock > 0,
              updatedAt: now,
            });
          }
        }

        // Apply modifier option stock updates
        for (const { gid, snap } of groupSnapshots) {
          if (!snap.exists()) {
            throw new Error(`Grup modifier ${gid} tidak ditemukan. Muat ulang katalog sebelum checkout.`);
          }
          const gData = snap.data() as ModifierGroup;
          let changed = false;
          const updatedItems = (gData.items || []).map((modItem) => {
            const used = modDeductions[`${gid}:${modItem.id}`] || 0;
            if (used > 0 && modItem.stockEnabled === true) {
              changed = true;
              const curr = Math.max(0, Math.floor(Number(modItem.stock) || 0));
              if (!Number.isInteger(used) || used <= 0 || curr < used) {
                throw new Error(`Stok modifier "${modItem.name}" tidak mencukupi. Stok tersedia: ${curr}.`);
              }
              const next = curr - used;
              return {
                ...modItem,
                stock: next,
                isAvailable: next > 0,
                status: next > 0 ? 'AVAILABLE' : 'SOLD_OUT',
              };
            }
            return modItem;
          });
          if (changed) {
            tx.update(snap.ref, { items: updatedItems, updatedAt: now });
          }
        }

        const finalOrder: Order = stripUndefinedDeep({
          id: orderDocRef.id,
          orderNumber,
          ...sanitizedOrderInput,
          createdAt: now,
          updatedAt: now,
        });

        tx.set(counterRef, { lastNumber: nextNumber, updatedAt: now });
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
              tenantId: resolveTenantId(snapItem.tenantId),
              createdAt: now,
            });
            tx.set(repoDoc('promotionSnapshots', snapId), snapDoc);
          }
        }

        tx.set(
          analyticsRef,
          {
            dateKey,
            totalRevenue: increment(sanitizedOrderInput.total),
            totalOrders: increment(1),
            updatedAt: now,
          },
          { merge: true }
        );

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
  }): Promise<void> {
    if (!isFirebaseSessionActive()) {
      throw new Error('Sesi login terverifikasi diperlukan untuk menukar poin.');
    }
    const pointsToRedeem = Number(params.pointsToRedeem);
    const discountValue = Number(params.discountValue);
    if (
      !Number.isSafeInteger(pointsToRedeem) ||
      pointsToRedeem <= 0 ||
      !Number.isSafeInteger(discountValue) ||
      discountValue <= 0 ||
      !params.customerId ||
      !params.orderId ||
      !params.adminId ||
      params.adminId !== auth.currentUser?.uid
    ) {
      throw new Error('Data penukaran poin tidak valid.');
    }
    const now = new Date().toISOString();
    try {
      await runTransaction(db, async (tx) => {
        const custRef = repoDoc('customers', params.customerId);
        const redeemRef = repoDoc('pointRedemptions', `redeem-${params.orderId}`);
        const [custSnap, redeemSnap] = await Promise.all([tx.get(custRef), tx.get(redeemRef)]);
        if (redeemSnap.exists()) return;
        if (!custSnap.exists()) throw new Error('Pelanggan tidak ditemukan.');
        const currPoints = Number(custSnap.data().pointsBalance) || 0;
        if (!Number.isSafeInteger(currPoints) || currPoints < pointsToRedeem) {
          throw new Error(`Poin tidak mencukupi. Saldo tersedia: ${currPoints}.`);
        }
        const nextPoints = currPoints - pointsToRedeem;
        tx.update(custRef, {
          pointsBalance: nextPoints,
          lastRedeemOrderId: params.orderId,
          updatedAt: now,
        });

        tx.set(redeemRef, {
          id: redeemRef.id,
          customerId: params.customerId,
          orderId: params.orderId,
          type: 'REDEEM',
          pointsUsed: pointsToRedeem,
          pointsDelta: -pointsToRedeem,
          discountValue,
          adminId: params.adminId,
          adminName: params.adminName,
          description: `Penukaran ${pointsToRedeem} poin di kasir`,
          createdAt: now,
        });
      });
    } catch (error) {
      reportFirestoreError(
        error,
        OperationType.WRITE,
        getRepositoryCollectionPath('pointRedemptions')
      );
      throw error;
    }
  },

  async ensureBootstrapSettings(): Promise<void> {
    try {
      const ref = repoDoc('settings', 'general');
      const snap = await getDoc(ref);
      if (!snap.exists()) {
        await setDoc(ref, {
          ...DEFAULT_STORE_SETTINGS,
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

  async updateOrderStatus(orderId: string, status: Order['status']): Promise<void> {
    const now = new Date().toISOString();
    try {
      await setDoc(repoDoc('orders', orderId), { status, updatedAt: now }, { merge: true });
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
    onError?: (err: unknown) => void
  ): () => void {
    const q = query(collection(db, 'admins'), limit(100));
    return onSnapshot(
      q,
      (snap) => {
        const list = snap.docs.map((d) => {
          const data = d.data() as Omit<AdminUser, 'id'>;
          return {
            ...data,
            id: d.id,
            tenantId: resolveTenantId(data.tenantId),
          } as AdminUser;
        });
        callback(list);
      },
      (error) => {
        reportFirestoreError(error, OperationType.LIST, 'admins');
        if (onError) onError(error);
      }
    );
  },
};

import {
  CartItem,
  MixMatchPromoProgress,
  Product,
  Promo,
  PromoGroupingMode,
  PromotionAppliedProductDetail,
  PromotionTransactionSnapshot,
} from '../types';

export const DEFAULT_TENANT_ID = 'laci';

export type PromoRuntimeStatus = 'ACTIVE' | 'SCHEDULED' | 'EXPIRED' | 'INACTIVE';

export interface PromoProductConflict {
  promoId: string;
  promoName: string;
  priority: number;
  conflictingProductIds: string[];
}

export interface PromoValidationResult {
  isValid: boolean;
  errors: string[];
  conflicts: PromoProductConflict[];
  normalizedProductIds: string[];
}

export interface CartPromotionEvaluation {
  totalDiscount: number;
  appliedPromoNames: string[];
  snapshots: PromotionTransactionSnapshot[];
  progressList: MixMatchPromoProgress[];
}

interface CartUnitSlot {
  slotIndex: number;
  productId: string;
  productName: string;
  categoryId: string;
  normalUnitPrice: number;
}

export function toIntRupiah(value: unknown): number {
  const num = Number(value);
  if (!Number.isFinite(num)) return 0;
  return Math.max(0, Math.round(num));
}

export function parsePromoBoundaryMs(
  dateStr?: string,
  boundary: 'start' | 'end' = 'start'
): number | null {
  const raw = (dateStr || '').trim();
  if (!raw) return null;

  if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) {
    const suffix = boundary === 'start' ? 'T00:00:00.000' : 'T23:59:59.999';
    const ms = new Date(`${raw}${suffix}`).getTime();
    return Number.isFinite(ms) ? ms : null;
  }

  const ms = new Date(raw).getTime();
  return Number.isFinite(ms) ? ms : null;
}

export function getPromoRuntimeStatus(
  promo: Pick<Promo, 'isActive' | 'startAt' | 'endAt'>,
  now: Date = new Date()
): PromoRuntimeStatus {
  if (!promo.isActive) return 'INACTIVE';
  const nowMs = now.getTime();
  const startMs = parsePromoBoundaryMs(promo.startAt, 'start');
  const endMs = parsePromoBoundaryMs(promo.endAt, 'end');

  if (startMs !== null && nowMs < startMs) return 'SCHEDULED';
  if (endMs !== null && nowMs > endMs) return 'EXPIRED';
  return 'ACTIVE';
}

export function isPromoEligibleNow(
  promo: Promo,
  tenantId: string = DEFAULT_TENANT_ID,
  now: Date = new Date()
): boolean {
  if (promo.tenantId && promo.tenantId !== tenantId) {
    return false;
  }
  return getPromoRuntimeStatus(promo, now) === 'ACTIVE';
}

export function periodsOverlap(
  startA?: string,
  endA?: string,
  startB?: string,
  endB?: string
): boolean {
  const aStart = parsePromoBoundaryMs(startA, 'start') ?? Number.NEGATIVE_INFINITY;
  const aEnd = parsePromoBoundaryMs(endA, 'end') ?? Number.POSITIVE_INFINITY;
  const bStart = parsePromoBoundaryMs(startB, 'start') ?? Number.NEGATIVE_INFINITY;
  const bEnd = parsePromoBoundaryMs(endB, 'end') ?? Number.POSITIVE_INFINITY;

  return aStart <= bEnd && bStart <= aEnd;
}

export function resolvePromoEffectiveProductIds(
  promo: Pick<Promo, 'eligibleProductIds' | 'eligibleCategoryIds'>,
  products: Product[]
): string[] {
  if (Array.isArray(promo.eligibleProductIds) && promo.eligibleProductIds.length > 0) {
    return Array.from(new Set(promo.eligibleProductIds.filter(Boolean)));
  }
  if (Array.isArray(promo.eligibleCategoryIds) && promo.eligibleCategoryIds.length > 0) {
    const catSet = new Set(promo.eligibleCategoryIds);
    return products
      .filter((p) => p.isActive && catSet.has(p.categoryId))
      .map((p) => p.id);
  }
  return [];
}

export function detectPromoProductConflicts(
  candidate: Partial<Promo>,
  existingPromos: Promo[],
  products: Product[],
  tenantId: string = DEFAULT_TENANT_ID
): PromoProductConflict[] {
  const candidateProductIds = resolvePromoEffectiveProductIds(
    {
      eligibleProductIds: candidate.eligibleProductIds,
      eligibleCategoryIds: candidate.eligibleCategoryIds,
    },
    products
  );
  if (candidateProductIds.length === 0) return [];
  const candSet = new Set(candidateProductIds);

  const conflicts: PromoProductConflict[] = [];
  for (const other of existingPromos) {
    if (candidate.id && other.id === candidate.id) continue;
    if (!other.isActive) continue;
    if (other.tenantId && other.tenantId !== tenantId) continue;

    if (!periodsOverlap(candidate.startAt, candidate.endAt, other.startAt, other.endAt)) {
      continue;
    }

    const otherIds = resolvePromoEffectiveProductIds(other, products);
    const overlap = otherIds.filter((pid) => candSet.has(pid));
    if (overlap.length > 0) {
      conflicts.push({
        promoId: other.id,
        promoName: other.name,
        priority: Number(other.priority) || 10,
        conflictingProductIds: overlap,
      });
    }
  }

  return conflicts;
}

export function validatePromoConfig(
  candidate: Partial<Promo>,
  existingPromos: Promo[],
  products: Product[],
  tenantId: string = DEFAULT_TENANT_ID
): PromoValidationResult {
  const errors: string[] = [];

  if (!candidate.name || !candidate.name.trim()) {
    errors.push('Nama promo wajib diisi.');
  } else if (candidate.name.trim().length > 100) {
    errors.push('Nama promo maksimal 100 karakter.');
  }

  if (candidate.tenantId && candidate.tenantId !== tenantId) {
    errors.push('Promo tidak boleh diterapkan lintas toko (tenant).');
  }

  const rawProductIds = candidate.eligibleProductIds || [];
  const normalizedProductIds = Array.from(new Set(rawProductIds.filter(Boolean)));
  const hasCategoryFallback = (candidate.eligibleCategoryIds || []).length > 0;

  if (normalizedProductIds.length === 0 && !hasCategoryFallback) {
    errors.push('Pilih minimal satu produk untuk mengikuti promo.');
  }

  const productMap = new Map(products.map((p) => [p.id, p]));
  for (const pid of normalizedProductIds) {
    const prod = productMap.get(pid);
    if (prod && !prod.isActive) {
      errors.push(`Produk nonaktif "${prod.name}" tidak dapat ditambahkan ke promo.`);
    }
  }

  if (candidate.type === 'BUNDLE_DISCOUNT') {
    const dType = candidate.discountType || 'FIXED_AMOUNT';
    if (dType !== 'PERCENTAGE' && dType !== 'FIXED_AMOUNT') {
      errors.push('Jenis diskon bundle tidak valid.');
    }
    const dVal = Number(candidate.discountValue);
    if (
      candidate.discountValue === undefined ||
      candidate.discountValue === null ||
      !Number.isFinite(dVal) ||
      dVal <= 0
    ) {
      errors.push('Nilai diskon bundle harus lebih dari 0.');
    } else if (dType === 'PERCENTAGE' && dVal > 100) {
      errors.push('Persentase diskon bundle maksimal 100%.');
    }
  } else {
    const priceNum = Number(candidate.promoPricePerItem);
    if (
      candidate.promoPricePerItem === undefined ||
      candidate.promoPricePerItem === null ||
      !Number.isFinite(priceNum) ||
      priceNum < 0 ||
      !Number.isInteger(priceNum)
    ) {
      errors.push('Harga promo harus berupa angka bulat rupiah (>= 0).');
    }
  }

  if (candidate.minTotalQuantity !== undefined && candidate.minTotalQuantity !== null) {
    const minQ = Number(candidate.minTotalQuantity);
    if (!Number.isFinite(minQ) || minQ < 2 || !Number.isInteger(minQ)) {
      errors.push('Minimal kuantitas promo harus berupa bilangan bulat (>= 2).');
    }
  }

  const startMs = parsePromoBoundaryMs(candidate.startAt, 'start');
  const endMs = parsePromoBoundaryMs(candidate.endAt, 'end');
  if (startMs !== null && endMs !== null && endMs < startMs) {
    errors.push('Tanggal berakhir tidak boleh mendahului tanggal mulai.');
  }

  const conflicts = detectPromoProductConflicts(
    {
      ...candidate,
      eligibleProductIds: normalizedProductIds,
    },
    existingPromos,
    products,
    tenantId
  );

  if (candidate.isActive !== false && candidate.conflictPolicy === 'EXCLUSIVE' && conflicts.length > 0) {
    const conflictNames = conflicts.map((c) => `"${c.promoName}"`).join(', ');
    errors.push(
      `Konflik produk dengan promo aktif lain (${conflictNames}). Nonaktifkan mode Eksklusif atau ubah daftar produk.`
    );
  }

  return {
    isValid: errors.length === 0,
    errors,
    conflicts,
    normalizedProductIds,
  };
}

function isPairPricingRule(promo: Promo): boolean {
  if (promo.type === 'BUNDLE_DISCOUNT') return false;
  if (promo.type === 'PAIR_PRICING') return true;
  if (promo.groupingMode !== undefined) {
    const minQty = Number(promo.minTotalQuantity);
    return !Number.isFinite(minQty) || minQty <= 2;
  }
  const minQty = Number(promo.minTotalQuantity);
  if (!Number.isFinite(minQty) || minQty <= 2) return true;
  return false;
}

function resolveGroupingMode(promo: Promo): PromoGroupingMode {
  if (promo.groupingMode === 'INDIVIDUAL_PRODUCT' || promo.groupingMode === 'SHARED_MIX_MATCH') {
    return promo.groupingMode;
  }
  return 'SHARED_MIX_MATCH';
}

function expandCartUnitSlots(items: CartItem[]): CartUnitSlot[] {
  const slots: CartUnitSlot[] = [];
  for (const item of items) {
    if (item.quantity <= 0) continue;
    if (item.isPortion && item.portion) {
      for (const comp of item.portion.components || []) {
        const count = Math.max(0, Math.floor(comp.quantity * item.quantity));
        const price = toIntRupiah(comp.unitPrice);
        for (let i = 0; i < count; i += 1) {
          slots.push({
            slotIndex: slots.length,
            productId: comp.productId,
            productName: comp.productName,
            categoryId: comp.categoryId,
            normalUnitPrice: price,
          });
        }
      }
    } else if (item.productId) {
      const count = Math.max(0, Math.floor(item.quantity));
      const price = toIntRupiah(item.unitPrice);
      for (let i = 0; i < count; i += 1) {
        slots.push({
          slotIndex: slots.length,
          productId: item.productId,
          productName: item.productName,
          categoryId: item.categoryId,
          normalUnitPrice: price,
        });
      }
    }
  }
  return slots;
}

function matchesPromo(slot: CartUnitSlot, promo: Promo): boolean {
  if (Array.isArray(promo.eligibleProductIds) && promo.eligibleProductIds.length > 0) {
    return promo.eligibleProductIds.includes(slot.productId);
  }
  if (Array.isArray(promo.eligibleCategoryIds) && promo.eligibleCategoryIds.length > 0) {
    return promo.eligibleCategoryIds.includes(slot.categoryId);
  }
  return false;
}

function sortPromosDeterministically(promos: Promo[]): Promo[] {
  return [...promos].sort((a, b) => {
    const priA = Number.isFinite(Number(a.priority)) ? Number(a.priority) : 10;
    const priB = Number.isFinite(Number(b.priority)) ? Number(b.priority) : 10;
    if (priA !== priB) return priA - priB;
    const cA = a.createdAt || '';
    const cB = b.createdAt || '';
    if (cA !== cB) return cA.localeCompare(cB);
    return a.id.localeCompare(b.id);
  });
}

function buildBreakdownFromAssignedUnits(
  units: Array<CartUnitSlot & { isPromoUnit: boolean; effectivePrice: number }>,
  promoUnitPrice: number
): PromotionAppliedProductDetail[] {
  const orderedProductIds: string[] = [];
  const map = new Map<string, PromotionAppliedProductDetail>();

  for (const unit of units) {
    if (!map.has(unit.productId)) {
      orderedProductIds.push(unit.productId);
      map.set(unit.productId, {
        productId: unit.productId,
        productName: unit.productName,
        normalPrice: unit.normalUnitPrice,
        promoUnitPrice,
        totalQuantity: 0,
        promoQuantity: 0,
        normalQuantity: 0,
        discountAmount: 0,
        finalAmount: 0,
      });
    }
    const detail = map.get(unit.productId)!;
    detail.totalQuantity += 1;
    if (unit.isPromoUnit) {
      detail.promoQuantity += 1;
    } else {
      detail.normalQuantity += 1;
    }
    detail.finalAmount += unit.effectivePrice;
    detail.discountAmount += Math.max(0, unit.normalUnitPrice - unit.effectivePrice);
  }

  return orderedProductIds.map((pid) => map.get(pid)!);
}

export function evaluateCartPromotions(
  items: CartItem[],
  promos: Promo[],
  options?: {
    tenantId?: string;
    now?: Date;
  }
): CartPromotionEvaluation {
  const tenantId = options?.tenantId || DEFAULT_TENANT_ID;
  const now = options?.now || new Date();

  const unitSlots = expandCartUnitSlots(items);
  const eligiblePromos = sortPromosDeterministically(
    promos.filter(
      (p) =>
        (p.type === 'PAIR_PRICING' ||
          p.type === 'MIX_MATCH' ||
          p.type === 'BUNDLE_DISCOUNT') &&
        isPromoEligibleNow(p, tenantId, now)
    )
  );

  const claimedSlotIds = new Set<number>();
  const progressList: MixMatchPromoProgress[] = [];
  const snapshots: PromotionTransactionSnapshot[] = [];
  const appliedPromoNames: string[] = [];
  let totalDiscount = 0;

  const assignBundleSlots = (
    slots: CartUnitSlot[],
    minQty: number,
    discountType: 'PERCENTAGE' | 'FIXED_AMOUNT',
    discountValue: number
  ): Array<CartUnitSlot & { isPromoUnit: boolean; effectivePrice: number }> => {
    const bundleCount = Math.floor(slots.length / minQty);
    const promoQty = bundleCount * minQty;
    const out: Array<CartUnitSlot & { isPromoUnit: boolean; effectivePrice: number }> = [];

    for (let b = 0; b < bundleCount; b += 1) {
      const bundle = slots.slice(b * minQty, (b + 1) * minQty);
      const bundleNormalSum = bundle.reduce((s, u) => s + u.normalUnitPrice, 0);

      if (discountType === 'PERCENTAGE') {
        const pct = Math.max(0, Math.min(100, discountValue));
        for (const slot of bundle) {
          const disc = Math.min(slot.normalUnitPrice, Math.round((slot.normalUnitPrice * pct) / 100));
          out.push({
            ...slot,
            isPromoUnit: disc > 0,
            effectivePrice: Math.max(0, slot.normalUnitPrice - disc),
          });
        }
      } else {
        const totalBundleDisc = Math.min(bundleNormalSum, toIntRupiah(discountValue));
        const unitDiscounts = bundle.map((slot) =>
          bundleNormalSum > 0
            ? Math.min(
                slot.normalUnitPrice,
                Math.floor((slot.normalUnitPrice * totalBundleDisc) / bundleNormalSum)
              )
            : 0
        );
        let remaining = totalBundleDisc - unitDiscounts.reduce((s, d) => s + d, 0);
        for (let i = 0; i < bundle.length && remaining > 0; i += 1) {
          const headroom = bundle[i].normalUnitPrice - unitDiscounts[i];
          const add = Math.min(headroom, remaining);
          unitDiscounts[i] += add;
          remaining -= add;
        }
        bundle.forEach((slot, idx) => {
          const disc = unitDiscounts[idx];
          out.push({
            ...slot,
            isPromoUnit: totalBundleDisc > 0,
            effectivePrice: Math.max(0, slot.normalUnitPrice - disc),
          });
        });
      }
    }

    for (let i = promoQty; i < slots.length; i += 1) {
      out.push({
        ...slots[i],
        isPromoUnit: false,
        effectivePrice: slots[i].normalUnitPrice,
      });
    }

    return out;
  };

  for (const promo of eligiblePromos) {
    const isBundleDiscount = promo.type === 'BUNDLE_DISCOUNT';
    const promoUnitPrice = toIntRupiah(promo.promoPricePerItem);
    const groupingMode = resolveGroupingMode(promo);
    const pairRule = isPairPricingRule(promo);
    const minQty = pairRule
      ? 2
      : Math.max(2, toIntRupiah(promo.minTotalQuantity) || 2);

    const matchedSlots = unitSlots.filter(
      (slot) => matchesPromo(slot, promo) && !claimedSlotIds.has(slot.slotIndex)
    );

    const currentEligibleQty = matchedSlots.length;
    const assignedUnits: Array<CartUnitSlot & { isPromoUnit: boolean; effectivePrice: number }> = [];

    if (isBundleDiscount) {
      const dType = promo.discountType || 'FIXED_AMOUNT';
      const dVal = Number(promo.discountValue) || 0;
      if (groupingMode === 'INDIVIDUAL_PRODUCT') {
        const productOrder: string[] = [];
        const byProduct = new Map<string, CartUnitSlot[]>();
        for (const slot of matchedSlots) {
          if (!byProduct.has(slot.productId)) {
            productOrder.push(slot.productId);
            byProduct.set(slot.productId, []);
          }
          byProduct.get(slot.productId)!.push(slot);
        }
        for (const pid of productOrder) {
          assignedUnits.push(
            ...assignBundleSlots(byProduct.get(pid)!, minQty, dType, dVal)
          );
        }
      } else {
        assignedUnits.push(...assignBundleSlots(matchedSlots, minQty, dType, dVal));
      }
    } else if (pairRule) {
      if (groupingMode === 'INDIVIDUAL_PRODUCT') {
        const productOrder: string[] = [];
        const byProduct = new Map<string, CartUnitSlot[]>();
        for (const slot of matchedSlots) {
          if (!byProduct.has(slot.productId)) {
            productOrder.push(slot.productId);
            byProduct.set(slot.productId, []);
          }
          byProduct.get(slot.productId)!.push(slot);
        }

        for (const pid of productOrder) {
          const groupSlots = byProduct.get(pid)!;
          const pairCount = Math.floor(groupSlots.length / 2);
          const promoQty = pairCount * 2;
          groupSlots.forEach((slot, idx) => {
            const isPromoUnit = idx < promoQty && promoUnitPrice < slot.normalUnitPrice;
            assignedUnits.push({
              ...slot,
              isPromoUnit,
              effectivePrice: isPromoUnit ? promoUnitPrice : slot.normalUnitPrice,
            });
          });
        }
      } else {
        // SHARED_MIX_MATCH: deterministic cart insertion order across all matched products
        const pairCount = Math.floor(matchedSlots.length / 2);
        const promoQty = pairCount * 2;
        matchedSlots.forEach((slot, idx) => {
          const isPromoUnit = idx < promoQty && promoUnitPrice < slot.normalUnitPrice;
          assignedUnits.push({
            ...slot,
            isPromoUnit,
            effectivePrice: isPromoUnit ? promoUnitPrice : slot.normalUnitPrice,
          });
        });
      }
    } else {
      // Legacy threshold Mix & Match (e.g. minTotalQuantity >= 3)
      const isThresholdMet = matchedSlots.length >= minQty;
      matchedSlots.forEach((slot) => {
        const isPromoUnit = isThresholdMet && promoUnitPrice < slot.normalUnitPrice;
        assignedUnits.push({
          ...slot,
          isPromoUnit,
          effectivePrice: isPromoUnit ? promoUnitPrice : slot.normalUnitPrice,
        });
      });
    }

    const promoUnits = assignedUnits.filter((u) => u.isPromoUnit);
    const promoQuantity = promoUnits.length;
    const normalQuantity = assignedUnits.length - promoQuantity;
    const normalTotalAmount = assignedUnits.reduce((s, u) => s + u.normalUnitPrice, 0);
    const finalAmount = assignedUnits.reduce((s, u) => s + u.effectivePrice, 0);
    const actualDiscount = Math.max(0, normalTotalAmount - finalAmount);
    const snapshotPromoUnitPrice = isBundleDiscount
      ? promoQuantity > 0
        ? Math.round(
            promoUnits.reduce((s, u) => s + u.effectivePrice, 0) / promoQuantity
          )
        : 0
      : promoUnitPrice;
    const potentialSavings = isBundleDiscount
      ? actualDiscount
      : matchedSlots.reduce(
          (s, u) => s + Math.max(0, u.normalUnitPrice - promoUnitPrice),
          0
        );

    const isMet = promoQuantity > 0 && actualDiscount > 0;
    if (isMet) {
      for (const slot of promoUnits) {
        claimedSlotIds.add(slot.slotIndex);
      }
    }
    let remainingQty = 0;
    if (!isMet) {
      if (groupingMode === 'INDIVIDUAL_PRODUCT' && (pairRule || isBundleDiscount)) {
        if (currentEligibleQty === 0) {
          remainingQty = minQty;
        } else {
          const counts = new Map<string, number>();
          for (const slot of matchedSlots) {
            counts.set(slot.productId, (counts.get(slot.productId) || 0) + 1);
          }
          remainingQty = Math.min(
            ...Array.from(counts.values()).map((c) => Math.max(0, minQty - c))
          );
        }
      } else {
        remainingQty = Math.max(0, minQty - currentEligibleQty);
      }
    }

    const itemBreakdown = isMet
      ? buildBreakdownFromAssignedUnits(assignedUnits, snapshotPromoUnitPrice)
      : [];

    const snapshot: PromotionTransactionSnapshot | undefined = isMet
      ? {
          promotionId: promo.id,
          tenantId: promo.tenantId || tenantId,
          promotionName: promo.name,
          promotionType: promo.type,
          groupingMode,
          promoUnitPrice: snapshotPromoUnitPrice,
          normalPriceSnapshot: normalTotalAmount,
          promoQuantity,
          normalQuantity,
          discountAmount: actualDiscount,
          finalAmount,
          priority: Number.isFinite(Number(promo.priority)) ? Number(promo.priority) : 10,
          startAt: promo.startAt,
          endAt: promo.endAt,
          itemBreakdown,
        }
      : undefined;

    progressList.push({
      promo,
      currentEligibleQty,
      minQty,
      remainingQty,
      isMet,
      promoPricePerItem: snapshotPromoUnitPrice,
      potentialSavings,
      actualDiscount,
      snapshot,
    });

    if (isMet && snapshot) {
      totalDiscount += actualDiscount;
      appliedPromoNames.push(promo.name);
      snapshots.push(snapshot);
    }
  }

  return {
    totalDiscount,
    appliedPromoNames,
    snapshots,
    progressList,
  };
}

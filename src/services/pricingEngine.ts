import {
  CartItem,
  MixMatchPromoProgress,
  Product,
  Promo,
  PromotionTransactionSnapshot,
  SelectedModifier,
} from '../types';
import {
  DEFAULT_TENANT_ID,
  evaluateCartPromotions,
  isPromoEligibleNow,
} from './promotionEngine';

export interface CartTotals {
  subtotal: number;
  mixMatchDiscount: number;
  promoDiscount: number;
  manualDiscount: number;
  totalDiscount: number;
  deliveryFee: number;
  total: number;
  appliedPromoNames: string[];
  promotionSnapshots: PromotionTransactionSnapshot[];
  discountReason?: string;
}

export interface CashValidationResult {
  isValid: boolean;
  change: number;
  shortage: number;
  message?: string;
}

export class PricingEngine {
  static calculateUnitPrice(product: Product, quantity: number): number {
    const qty = Math.max(1, Math.floor(quantity || 1));
    let bestPrice = Math.max(0, Math.round(product.price || 0));

    if (Array.isArray(product.wholesaleTiers) && product.wholesaleTiers.length > 0) {
      for (const tier of product.wholesaleTiers) {
        const minOk = qty >= tier.minQty;
        const maxOk = tier.maxQty === undefined || qty <= tier.maxQty;
        const tierPrice = Math.max(0, Math.round(tier.price || 0));
        if (minOk && maxOk && tierPrice < bestPrice) {
          bestPrice = tierPrice;
        }
      }
    }

    return bestPrice;
  }

  static calculateModifiersPrice(selectedModifiers: SelectedModifier[] = []): number {
    return selectedModifiers.reduce(
      (sum, mod) => sum + Math.max(0, Math.round(Number(mod.item?.price) || 0)),
      0
    );
  }

  static calculateItemSubtotal(item: CartItem): number {
    if (item.isPortion && item.portion) {
      return Math.max(0, Math.round(item.portion.portionTotal * item.quantity));
    }
    const perUnit = Math.round(item.unitPrice) + Math.round(item.modifiersPrice);
    return Math.max(0, Math.round(perUnit * item.quantity));
  }

  static getProductMixMatchPromo(
    product: Product,
    promos: Promo[],
    options?: { tenantId?: string; now?: Date }
  ): Promo | null {
    const tenantId = options?.tenantId || DEFAULT_TENANT_ID;
    const now = options?.now || new Date();
    const sorted = [...promos].sort((a, b) => {
      const pA = Number.isFinite(Number(a.priority)) ? Number(a.priority) : 10;
      const pB = Number.isFinite(Number(b.priority)) ? Number(b.priority) : 10;
      return pA - pB || a.id.localeCompare(b.id);
    });

    for (const promo of sorted) {
      if (
        promo.type !== 'MIX_MATCH' &&
        promo.type !== 'PAIR_PRICING' &&
        promo.type !== 'BUNDLE_DISCOUNT'
      ) {
        continue;
      }
      if (!isPromoEligibleNow(promo, tenantId, now)) continue;
      if (Array.isArray(promo.eligibleProductIds) && promo.eligibleProductIds.length > 0) {
        if (promo.eligibleProductIds.includes(product.id)) return promo;
      } else if (
        Array.isArray(promo.eligibleCategoryIds) &&
        promo.eligibleCategoryIds.includes(product.categoryId)
      ) {
        return promo;
      }
    }
    return null;
  }

  static getMixMatchProgress(
    items: CartItem[],
    promos: Promo[],
    options?: { tenantId?: string; now?: Date }
  ): MixMatchPromoProgress[] {
    return evaluateCartPromotions(items, promos, options).progressList;
  }

  static calculateMixMatchDiscount(
    items: CartItem[],
    promos: Promo[],
    options?: { tenantId?: string; now?: Date }
  ): {
    totalDiscount: number;
    appliedPromoNames: string[];
    promotionSnapshots: PromotionTransactionSnapshot[];
  } {
    const evaluated = evaluateCartPromotions(items, promos, options);
    return {
      totalDiscount: evaluated.totalDiscount,
      appliedPromoNames: evaluated.appliedPromoNames,
      promotionSnapshots: evaluated.snapshots,
    };
  }

  static calculateCartTotals(
    items: CartItem[],
    promos: Promo[] = [],
    manualDiscountInput = 0,
    discountReason?: string,
    deliveryFee = 0,
    options?: { tenantId?: string; now?: Date }
  ): CartTotals {
    const subtotal = items.reduce((sum, item) => sum + this.calculateItemSubtotal(item), 0);
    const {
      totalDiscount: mixMatchDiscount,
      appliedPromoNames,
      promotionSnapshots,
    } = this.calculateMixMatchDiscount(items, promos, options);

    const safeManual = Math.max(0, Math.round(manualDiscountInput || 0));
    const cappedMixMatch = Math.min(subtotal, mixMatchDiscount);
    const remainingAfterPromo = Math.max(0, subtotal - cappedMixMatch);
    const effectiveManual = Math.min(remainingAfterPromo, safeManual);
    const totalDiscount = cappedMixMatch + effectiveManual;
    const safeDelivery = Math.max(0, Math.round(deliveryFee || 0));
    const total = Math.max(0, subtotal - totalDiscount + safeDelivery);

    return {
      subtotal,
      mixMatchDiscount: cappedMixMatch,
      promoDiscount: cappedMixMatch,
      manualDiscount: effectiveManual,
      totalDiscount,
      deliveryFee: safeDelivery,
      total,
      appliedPromoNames,
      promotionSnapshots,
      discountReason,
    };
  }

  static validateCashPayment(total: number, cashReceived: number): CashValidationResult {
    const cleanTotal = Math.max(0, Math.round(total || 0));
    const cleanCash = Math.max(0, Math.round(cashReceived || 0));

    if (cleanCash < cleanTotal) {
      const shortage = cleanTotal - cleanCash;
      return {
        isValid: false,
        change: 0,
        shortage,
        message: `Nominal uang tunai kurang Rp ${shortage.toLocaleString('id-ID')}.`,
      };
    }

    return {
      isValid: true,
      change: cleanCash - cleanTotal,
      shortage: 0,
    };
  }
}

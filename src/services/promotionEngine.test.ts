import test from 'node:test';
import assert from 'node:assert/strict';
import { PricingEngine } from './pricingEngine';
import {
  DEFAULT_TENANT_ID,
  evaluateCartPromotions,
  getPromoRuntimeStatus,
  validatePromoConfig,
} from './promotionEngine';
import { CartItem, Product, Promo } from '../types';

function makeProduct(
  id: string,
  name: string,
  price = 2000,
  categoryId = 'cat-snack',
  isActive = true
): Product {
  return {
    id,
    name,
    sku: `SKU-${id.toUpperCase()}`,
    description: '',
    price,
    categoryId,
    isActive,
    isAvailable: true,
  };
}

function makeCartItem(product: Product, quantity: number, idx = 1): CartItem {
  return {
    cartItemId: `ci-${product.id}-${idx}`,
    productId: product.id,
    productName: product.name,
    categoryId: product.categoryId,
    basePrice: product.price,
    unitPrice: product.price,
    quantity,
    selectedModifiers: [],
    modifiersPrice: 0,
    subtotal: product.price * quantity,
  };
}

const prodA = makeProduct('prod-a', 'Produk A', 2000);
const prodB = makeProduct('prod-b', 'Produk B', 2000);
const prodC = makeProduct('prod-c', 'Produk C', 2000);
const prodNonPromo = makeProduct('prod-x', 'Produk Non-Promo', 5000, 'cat-other');
const prodInactive = makeProduct('prod-off', 'Produk Nonaktif', 2000, 'cat-snack', false);

const individualPromo: Promo = {
  id: 'promo-ind',
  tenantId: DEFAULT_TENANT_ID,
  name: 'Pair Pricing Individual Rp1.500',
  description: 'Kelipatan 2 per produk sama',
  type: 'PAIR_PRICING',
  groupingMode: 'INDIVIDUAL_PRODUCT',
  isActive: true,
  eligibleProductIds: ['prod-a', 'prod-b'],
  promoPricePerItem: 1500,
  priority: 10,
  conflictPolicy: 'HIGHEST_PRIORITY',
};

const sharedPromo: Promo = {
  id: 'promo-shared',
  tenantId: DEFAULT_TENANT_ID,
  name: 'Mix & Match Rp1.500',
  description: 'Gabung lintas produk kelipatan 2',
  type: 'PAIR_PRICING',
  groupingMode: 'SHARED_MIX_MATCH',
  isActive: true,
  eligibleProductIds: ['prod-a', 'prod-b', 'prod-c'],
  promoPricePerItem: 1500,
  priority: 10,
  conflictPolicy: 'HIGHEST_PRIORITY',
};

test('Mode 1 (INDIVIDUAL_PRODUCT): exact qty 1 to 10 & 1 to 20 pair totals', () => {
  const expectedTotals = [
    2000, 3000, 5000, 6000, 8000, 9000, 11000, 12000, 14000, 15000,
  ];

  for (let qty = 1; qty <= 10; qty += 1) {
    const totals = PricingEngine.calculateCartTotals(
      [makeCartItem(prodA, qty)],
      [individualPromo]
    );
    assert.equal(totals.total, expectedTotals[qty - 1], `Qty ${qty} failed`);
  }

  for (let qty = 1; qty <= 20; qty += 1) {
    const promoQty = Math.floor(qty / 2) * 2;
    const normalQty = qty % 2;
    const expectedTotal = promoQty * 1500 + normalQty * 2000;
    const totals = PricingEngine.calculateCartTotals(
      [makeCartItem(prodA, qty)],
      [individualPromo]
    );
    assert.equal(totals.total, expectedTotal, `Qty ${qty} mismatch`);
  }
});

test('Mode 1 (INDIVIDUAL_PRODUCT): A(1) + B(1) does NOT combine across products', () => {
  const totals = PricingEngine.calculateCartTotals(
    [makeCartItem(prodA, 1), makeCartItem(prodB, 1)],
    [individualPromo]
  );
  assert.equal(totals.subtotal, 4000);
  assert.equal(totals.promoDiscount, 0);
  assert.equal(totals.total, 4000);
  assert.equal(totals.promotionSnapshots.length, 0);
});

test('Mode 2 (SHARED_MIX_MATCH): combines across products in exact pairs', () => {
  // A(1) + B(1) = 3000
  let res = PricingEngine.calculateCartTotals(
    [makeCartItem(prodA, 1), makeCartItem(prodB, 1)],
    [sharedPromo]
  );
  assert.equal(res.total, 3000);
  assert.equal(res.promoDiscount, 1000);

  // A(2) + B(1) = 5000
  res = PricingEngine.calculateCartTotals(
    [makeCartItem(prodA, 2), makeCartItem(prodB, 1)],
    [sharedPromo]
  );
  assert.equal(res.total, 5000);
  assert.equal(res.promoDiscount, 1000);

  // A(2) + B(2) = 6000
  res = PricingEngine.calculateCartTotals(
    [makeCartItem(prodA, 2), makeCartItem(prodB, 2)],
    [sharedPromo]
  );
  assert.equal(res.total, 6000);
  assert.equal(res.promoDiscount, 2000);

  // A(3) + B(2) = 8000
  res = PricingEngine.calculateCartTotals(
    [makeCartItem(prodA, 3), makeCartItem(prodB, 2)],
    [sharedPromo]
  );
  assert.equal(res.total, 8000);
  assert.equal(res.promoDiscount, 2000);

  // A(1) + B(1) + C(1) = 5000
  res = PricingEngine.calculateCartTotals(
    [makeCartItem(prodA, 1), makeCartItem(prodB, 1), makeCartItem(prodC, 1)],
    [sharedPromo]
  );
  assert.equal(res.total, 5000);
  assert.equal(res.promoDiscount, 1000);
});

test('Mode 2 (SHARED_MIX_MATCH): deterministic cart-insertion order for differing normal prices & snapshot balance', () => {
  const cheapA = makeProduct('prod-a', 'Produk A', 2000);
  const priceyB = makeProduct('prod-b', 'Produk B', 3000);
  const midC = makeProduct('prod-c', 'Produk C', 2500);

  // Order in cart: A(1), B(1), C(1) -> pairs take A & B (promo 1500 each), C stays normal (2500)
  // Subtotal = 7500, final = 1500 + 1500 + 2500 = 5500, discount = 2000
  const cart = [makeCartItem(cheapA, 1), makeCartItem(priceyB, 1), makeCartItem(midC, 1)];
  const eval1 = evaluateCartPromotions(cart, [sharedPromo]);
  const eval2 = evaluateCartPromotions(cart, [sharedPromo]);

  assert.deepEqual(eval1.snapshots, eval2.snapshots);
  assert.equal(eval1.totalDiscount, 2000);

  const snap = eval1.snapshots[0];
  assert.equal(snap.promoQuantity, 2);
  assert.equal(snap.normalQuantity, 1);
  assert.equal(snap.normalPriceSnapshot, 7500);
  assert.equal(snap.finalAmount, 5500);
  assert.equal(snap.discountAmount, 2000);
  assert.equal(snap.finalAmount + snap.discountAmount, snap.normalPriceSnapshot);

  const thirdProductBreakdown = snap.itemBreakdown.find((d) => d.productId === midC.id);
  assert.ok(thirdProductBreakdown);
  assert.equal(thirdProductBreakdown.promoQuantity, 0);
  assert.equal(thirdProductBreakdown.normalQuantity, 1);
  assert.equal(thirdProductBreakdown.discountAmount, 0);
  assert.equal(thirdProductBreakdown.finalAmount, 2500);
});

test('Non-promo products stay at normal price and dynamic cart qty updates recalculate cleanly', () => {
  const initialCart = [makeCartItem(prodA, 1), makeCartItem(prodNonPromo, 2)];
  const before = PricingEngine.calculateCartTotals(initialCart, [sharedPromo]);
  assert.equal(before.total, 2000 + 10000);
  assert.equal(before.promoDiscount, 0);

  // Add B(1) -> A+B pair triggers
  const withB = [...initialCart, makeCartItem(prodB, 1)];
  const afterAdd = PricingEngine.calculateCartTotals(withB, [sharedPromo]);
  assert.equal(afterAdd.promoDiscount, 1000);
  assert.equal(afterAdd.total, 3000 + 10000);

  // Remove A -> B alone reverts to normal price
  const afterRemove = PricingEngine.calculateCartTotals(
    [makeCartItem(prodNonPromo, 2), makeCartItem(prodB, 1)],
    [sharedPromo]
  );
  assert.equal(afterRemove.promoDiscount, 0);
  assert.equal(afterRemove.total, 12000);
});

test('Date schedule, expiration, inactive status, and tenant isolation are enforced', () => {
  const fixedNow = new Date('2026-06-15T12:00:00.000Z');
  const cart = [makeCartItem(prodA, 2)];

  const expired: Promo = { ...sharedPromo, id: 'p-exp', endAt: '2026-06-10' };
  const scheduled: Promo = { ...sharedPromo, id: 'p-sched', startAt: '2026-06-20' };
  const inactive: Promo = { ...sharedPromo, id: 'p-off', isActive: false };
  const foreignTenant: Promo = { ...sharedPromo, id: 'p-other', tenantId: 'toko-lain' };
  const activeToday: Promo = {
    ...sharedPromo,
    id: 'p-ok',
    startAt: '2026-06-01',
    endAt: '2026-06-30',
  };

  assert.equal(getPromoRuntimeStatus(expired, fixedNow), 'EXPIRED');
  assert.equal(getPromoRuntimeStatus(scheduled, fixedNow), 'SCHEDULED');
  assert.equal(getPromoRuntimeStatus(inactive, fixedNow), 'INACTIVE');
  assert.equal(getPromoRuntimeStatus(activeToday, fixedNow), 'ACTIVE');

  assert.equal(
    evaluateCartPromotions(cart, [expired, scheduled, inactive, foreignTenant], {
      tenantId: DEFAULT_TENANT_ID,
      now: fixedNow,
    }).totalDiscount,
    0
  );

  assert.equal(
    evaluateCartPromotions(cart, [activeToday], {
      tenantId: DEFAULT_TENANT_ID,
      now: fixedNow,
    }).totalDiscount,
    1000
  );
});

test('Priority conflict resolution prevents double discounting deterministically', () => {
  const highPriorityPromo: Promo = {
    ...sharedPromo,
    id: 'promo-vip',
    name: 'VIP Rp1.200',
    promoPricePerItem: 1200,
    priority: 1,
    createdAt: '2026-01-02T00:00:00.000Z',
  };
  const lowPriorityPromo: Promo = {
    ...sharedPromo,
    id: 'promo-std',
    name: 'Standard Rp1.500',
    promoPricePerItem: 1500,
    priority: 10,
    createdAt: '2026-01-01T00:00:00.000Z',
  };

  const cart = [makeCartItem(prodA, 2)];

  const order1 = evaluateCartPromotions(cart, [lowPriorityPromo, highPriorityPromo]);
  const order2 = evaluateCartPromotions(cart, [highPriorityPromo, lowPriorityPromo]);

  // Expected: VIP promo wins -> 2 * (2000 - 1200) = 1600 discount, NOT stacked!
  assert.equal(order1.totalDiscount, 1600);
  assert.equal(order2.totalDiscount, 1600);
  assert.deepEqual(order1.appliedPromoNames, ['VIP Rp1.200']);
  assert.deepEqual(order2.appliedPromoNames, ['VIP Rp1.200']);
});

test('validatePromoConfig enforces all rules including inactive products, invalid prices, dates, and exclusive conflicts', () => {
  const allProducts = [prodA, prodB, prodC, prodInactive];

  const badValidation = validatePromoConfig(
    {
      name: '',
      promoPricePerItem: -100,
      eligibleProductIds: ['prod-off'],
      startAt: '2026-07-10',
      endAt: '2026-07-01',
    },
    [sharedPromo],
    allProducts
  );
  assert.equal(badValidation.isValid, false);
  assert.ok(badValidation.errors.length >= 4);

  const exclusiveConflict = validatePromoConfig(
    {
      name: 'Konflik Eksklusif',
      promoPricePerItem: 1400,
      eligibleProductIds: ['prod-a'],
      conflictPolicy: 'EXCLUSIVE',
      isActive: true,
    },
    [sharedPromo],
    allProducts
  );
  assert.equal(exclusiveConflict.isValid, false);
  assert.ok(exclusiveConflict.conflicts.length === 1);

  const validConfig = validatePromoConfig(
    {
      name: 'Mix & Match Valid',
      promoPricePerItem: 1500,
      eligibleProductIds: ['prod-a', 'prod-b'],
      conflictPolicy: 'HIGHEST_PRIORITY',
      isActive: true,
    },
    [sharedPromo],
    allProducts
  );
  assert.equal(validConfig.isValid, true);
  assert.equal(validConfig.conflicts.length, 1);
});

test('BUNDLE_DISCOUNT supports PERCENTAGE and FIXED_AMOUNT in both SHARED_MIX_MATCH and INDIVIDUAL_PRODUCT modes', () => {
  const bundlePercentShared: Promo = {
    id: 'bundle-pct',
    tenantId: DEFAULT_TENANT_ID,
    name: 'Bundle Hemat 20%',
    description: 'Diskon 20% tiap 3 item',
    type: 'BUNDLE_DISCOUNT',
    groupingMode: 'SHARED_MIX_MATCH',
    isActive: true,
    eligibleProductIds: ['prod-a', 'prod-b'],
    minTotalQuantity: 3,
    discountType: 'PERCENTAGE',
    discountValue: 20,
    priority: 10,
    conflictPolicy: 'HIGHEST_PRIORITY',
  };

  // A(2) + B(2) @ Rp2000 -> 1 bundle of 3 gets 20% off (6000 * 0.2 = 1200), 1 leftover stays normal
  const resPct = PricingEngine.calculateCartTotals(
    [makeCartItem(prodA, 2), makeCartItem(prodB, 2)],
    [bundlePercentShared]
  );
  assert.equal(resPct.subtotal, 8000);
  assert.equal(resPct.promoDiscount, 1200);
  assert.equal(resPct.total, 6800);
  assert.equal(resPct.promotionSnapshots.length, 1);
  assert.equal(resPct.promotionSnapshots[0].promoQuantity, 3);
  assert.equal(resPct.promotionSnapshots[0].normalQuantity, 1);
  assert.equal(
    resPct.promotionSnapshots[0].finalAmount + resPct.promotionSnapshots[0].discountAmount,
    resPct.promotionSnapshots[0].normalPriceSnapshot
  );

  // FIXED_AMOUNT with non-divisible rupiah & INDIVIDUAL_PRODUCT mode
  const priceyB = makeProduct('prod-b', 'Produk B', 3000);
  const bundleFixedInd: Promo = {
    id: 'bundle-fix',
    tenantId: DEFAULT_TENANT_ID,
    name: 'Potongan Rp1.000 / 2 pcs',
    description: 'Diskon Rp1.000 tiap 2 pcs produk sama',
    type: 'BUNDLE_DISCOUNT',
    groupingMode: 'INDIVIDUAL_PRODUCT',
    isActive: true,
    eligibleProductIds: ['prod-a', 'prod-b'],
    minTotalQuantity: 2,
    discountType: 'FIXED_AMOUNT',
    discountValue: 1000,
    priority: 10,
    conflictPolicy: 'HIGHEST_PRIORITY',
  };

  // A(2) qualifies (disc 1000), B(1) does NOT qualify -> total = 4000 + 3000 - 1000 = 6000
  const resFix = PricingEngine.calculateCartTotals(
    [makeCartItem(prodA, 2), makeCartItem(priceyB, 1)],
    [bundleFixedInd]
  );
  assert.equal(resFix.promoDiscount, 1000);
  assert.equal(resFix.total, 6000);
  assert.equal(resFix.promotionSnapshots[0].promoQuantity, 2);
  assert.equal(resFix.promotionSnapshots[0].normalQuantity, 1);
  assert.equal(
    resFix.promotionSnapshots[0].finalAmount + resFix.promotionSnapshots[0].discountAmount,
    resFix.promotionSnapshots[0].normalPriceSnapshot
  );
});

test('validatePromoConfig enforces BUNDLE_DISCOUNT and minTotalQuantity rules', () => {
  const allProducts = [prodA, prodB];

  const badBundle = validatePromoConfig(
    {
      name: 'Bundle Salah',
      type: 'BUNDLE_DISCOUNT',
      eligibleProductIds: ['prod-a', 'prod-b'],
      minTotalQuantity: 1,
      discountType: 'PERCENTAGE',
      discountValue: 120,
      isActive: true,
    },
    [],
    allProducts
  );
  assert.equal(badBundle.isValid, false);
  assert.ok(badBundle.errors.some((e) => e.includes('100%')));
  assert.ok(badBundle.errors.some((e) => e.includes('>= 2')));

  const goodBundle = validatePromoConfig(
    {
      name: 'Bundle Benar',
      type: 'BUNDLE_DISCOUNT',
      eligibleProductIds: ['prod-a', 'prod-b'],
      minTotalQuantity: 3,
      discountType: 'FIXED_AMOUNT',
      discountValue: 1500,
      isActive: true,
    },
    [],
    allProducts
  );
  assert.equal(goodBundle.isValid, true);
});

test('Legacy MIX_MATCH (minTotalQuantity >= 3) is upgraded to Pair Pricing & wholesale tier interaction avoids double deduction', () => {
  const tahu = makeProduct('prod-tahu', 'Tahu Crispy', 2500, 'cat-gorengan');
  const legacyGorenganPromo: Promo = {
    id: 'promo-gorengan-hemat',
    tenantId: DEFAULT_TENANT_ID,
    name: 'Mix & Match Gorengan Hemat',
    description: 'Pair pricing Rp 2.000/pcs',
    type: 'MIX_MATCH',
    groupingMode: 'SHARED_MIX_MATCH',
    isActive: true,
    eligibleCategoryIds: ['cat-gorengan'],
    minTotalQuantity: 3,
    promoPricePerItem: 2000,
  };

  // Qty 2 pairs under new Pair Pricing rule even with legacy minTotalQuantity: 3 field
  const twoPcs = PricingEngine.calculateCartTotals([makeCartItem(tahu, 2)], [legacyGorenganPromo]);
  assert.equal(twoPcs.promoDiscount, 1000);
  assert.equal(twoPcs.total, 4000);

  // Qty 3 leaves 3rd item at normal price: (2 * 2000) + (1 * 2500) = 6500
  const threePcs = PricingEngine.calculateCartTotals([makeCartItem(tahu, 3)], [legacyGorenganPromo]);
  assert.equal(threePcs.promoDiscount, 1000);
  assert.equal(threePcs.total, 6500);

  // Wholesale price already drops unitPrice to 2000 for 5 pcs -> promo discount is 0 (no double deduction)
  const wholesaleItem: CartItem = {
    ...makeCartItem(tahu, 5),
    unitPrice: 2000,
    subtotal: 10000,
    wholesaleApplied: true,
  };
  const withWholesale = PricingEngine.calculateCartTotals([wholesaleItem], [legacyGorenganPromo]);
  assert.equal(withWholesale.subtotal, 10000);
  assert.equal(withWholesale.promoDiscount, 0);
  assert.equal(withWholesale.total, 10000);
});

test('Unmet high-priority promo NEVER claims or blocks lower-priority eligible promo', () => {
  const unmetHighPromo: Promo = {
    ...sharedPromo,
    id: 'promo-high-bundle4',
    name: 'Bundle 4 pcs Diskon Rp1.500',
    type: 'BUNDLE_DISCOUNT',
    minTotalQuantity: 4,
    discountType: 'FIXED_AMOUNT',
    discountValue: 1500,
    promoPricePerItem: undefined,
    priority: 1,
  };
  const fallbackLowPromo: Promo = {
    ...sharedPromo,
    id: 'promo-low-pair',
    name: 'Pair Rp1.500',
    type: 'PAIR_PRICING',
    promoPricePerItem: 1500,
    priority: 10,
  };

  // Cart has 2 pcs -> high priority (bundle min 4) is NOT met, so low priority (pair min 2) must apply cleanly
  const res = evaluateCartPromotions([makeCartItem(prodA, 2)], [unmetHighPromo, fallbackLowPromo]);
  assert.equal(res.totalDiscount, 1000);
  assert.deepEqual(res.appliedPromoNames, ['Pair Rp1.500']);
  assert.equal(res.snapshots.length, 1);
  assert.equal(res.snapshots[0].promoQuantity, 2);
});

test('Unpaired residual units cascade to lower-priority promo without double discounting', () => {
  const priority1Ind: Promo = {
    ...individualPromo,
    id: 'p1-ind',
    name: 'Individual Rp1.300',
    promoPricePerItem: 1300,
    priority: 1,
    eligibleProductIds: ['prod-a', 'prod-b'],
  };
  const priority2Shared: Promo = {
    ...sharedPromo,
    id: 'p2-shared',
    name: 'Shared Sisa Rp1.500',
    promoPricePerItem: 1500,
    priority: 5,
    eligibleProductIds: ['prod-a', 'prod-b'],
  };

  // A(3) + B(1) @ Rp2.000 = Rp8.000
  // P1 (Individual) pairs 2x A -> 2 * (2000 - 1300) = 1400 discount; leaves A(1) + B(1) unclaimed!
  // P2 (Shared) pairs residual A(1) + B(1) -> 2 * (2000 - 1500) = 1000 discount!
  // Total discount = 2400, Total = 5600, no unit discounted twice.
  const totals = PricingEngine.calculateCartTotals(
    [makeCartItem(prodA, 3), makeCartItem(prodB, 1)],
    [priority1Ind, priority2Shared]
  );
  assert.equal(totals.subtotal, 8000);
  assert.equal(totals.promoDiscount, 2400);
  assert.equal(totals.total, 5600);
  assert.equal(totals.promotionSnapshots.length, 2);
  assert.deepEqual(totals.appliedPromoNames, ['Individual Rp1.300', 'Shared Sisa Rp1.500']);
});

test('PAIR_PRICING + SHARED_MIX_MATCH matches exact 1-to-5 pcs schedule (normal 2000, promo 1500) for same and mixed items', () => {
  const cases: Array<{ label: string; items: CartItem[]; promoQty: number; normalQty: number; expectedTotal: number }> = [
    { label: '1 pcs sejenis', items: [makeCartItem(prodA, 1)], promoQty: 0, normalQty: 1, expectedTotal: 2000 },
    { label: '2 pcs sejenis', items: [makeCartItem(prodA, 2)], promoQty: 2, normalQty: 0, expectedTotal: 3000 },
    { label: '2 pcs campur', items: [makeCartItem(prodA, 1), makeCartItem(prodB, 1)], promoQty: 2, normalQty: 0, expectedTotal: 3000 },
    { label: '3 pcs sejenis', items: [makeCartItem(prodA, 3)], promoQty: 2, normalQty: 1, expectedTotal: 5000 },
    { label: '3 pcs campur (A2+B1)', items: [makeCartItem(prodA, 2), makeCartItem(prodB, 1)], promoQty: 2, normalQty: 1, expectedTotal: 5000 },
    { label: '3 pcs campur (A1+B1+C1)', items: [makeCartItem(prodA, 1), makeCartItem(prodB, 1), makeCartItem(prodC, 1)], promoQty: 2, normalQty: 1, expectedTotal: 5000 },
    { label: '4 pcs sejenis', items: [makeCartItem(prodA, 4)], promoQty: 4, normalQty: 0, expectedTotal: 6000 },
    { label: '4 pcs campur (A2+B2)', items: [makeCartItem(prodA, 2), makeCartItem(prodB, 2)], promoQty: 4, normalQty: 0, expectedTotal: 6000 },
    { label: '5 pcs sejenis', items: [makeCartItem(prodA, 5)], promoQty: 4, normalQty: 1, expectedTotal: 8000 },
    { label: '5 pcs campur (A2+B2+C1)', items: [makeCartItem(prodA, 2), makeCartItem(prodB, 2), makeCartItem(prodC, 1)], promoQty: 4, normalQty: 1, expectedTotal: 8000 },
  ];

  for (const c of cases) {
    const totals = PricingEngine.calculateCartTotals(c.items, [sharedPromo]);
    assert.equal(totals.total, c.expectedTotal, `${c.label}: total mismatch`);
    if (c.promoQty === 0) {
      assert.equal(totals.promotionSnapshots.length, 0, `${c.label}: expected no snapshot`);
    } else {
      assert.equal(totals.promotionSnapshots.length, 1, `${c.label}: expected 1 snapshot`);
      const snap = totals.promotionSnapshots[0];
      assert.equal(snap.promoQuantity, c.promoQty, `${c.label}: promoQuantity mismatch`);
      assert.equal(snap.normalQuantity, c.normalQty, `${c.label}: normalQuantity mismatch`);
      assert.equal(snap.finalAmount, c.expectedTotal, `${c.label}: snapshot finalAmount mismatch`);
    }
  }
});


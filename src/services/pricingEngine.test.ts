import test from 'node:test';
import assert from 'node:assert/strict';
import { PricingEngine } from './pricingEngine';
import { CartItem, Product, Promo } from '../types';

const sampleProduct: Product = {
  id: 'prod-mie',
  name: 'Mie Jebew',
  description: 'Mie chili oil',
  price: 16000,
  categoryId: 'cat-mie',
  isActive: true,
  isAvailable: true,
  wholesaleTiers: [
    { minQty: 3, price: 14500 },
    { minQty: 6, price: 13500 },
  ],
};

const samplePromo: Promo = {
  id: 'promo-mix',
  name: 'Mix & Match Gorengan',
  description: 'Min 3 pcs Rp 2.000/pcs',
  type: 'MIX_MATCH',
  isActive: true,
  eligibleCategoryIds: ['cat-gorengan'],
  minTotalQuantity: 3,
  promoPricePerItem: 2000,
};

test('PricingEngine applies wholesale tiers accurately', () => {
  assert.equal(PricingEngine.calculateUnitPrice(sampleProduct, 1), 16000);
  assert.equal(PricingEngine.calculateUnitPrice(sampleProduct, 3), 14500);
  assert.equal(PricingEngine.calculateUnitPrice(sampleProduct, 6), 13500);
});

test('PricingEngine computes Mix & Match discount across portion components', () => {
  const portionCart: CartItem[] = [
    {
      cartItemId: 'p1',
      productId: 'portion_1',
      productName: 'Porsi 01 • Aneka Gorengan',
      categoryId: 'cat-gorengan',
      basePrice: 8000,
      unitPrice: 8000,
      quantity: 1,
      selectedModifiers: [],
      modifiersPrice: 0,
      subtotal: 8000,
      isPortion: true,
      portion: {
        portionId: 'portion_1',
        portionName: 'Porsi 01',
        categoryId: 'cat-gorengan',
        categoryName: 'Aneka Gorengan',
        components: [
          {
            productId: 'tahu',
            productName: 'Tahu',
            categoryId: 'cat-gorengan',
            quantity: 2,
            unitPrice: 2500,
            subtotal: 5000,
          },
          {
            productId: 'otak',
            productName: 'Otak-Otak',
            categoryId: 'cat-gorengan',
            quantity: 1,
            unitPrice: 3000,
            subtotal: 3000,
          },
        ],
        modifiers: [],
        totalPieces: 3,
        itemsSubtotal: 8000,
        modifiersSubtotal: 0,
        portionTotal: 8000,
      },
    },
  ];

  const totals = PricingEngine.calculateCartTotals(portionCart, [samplePromo], 500);
  // Pair Pricing pairs first 2 items (2x Tahu @ 2500 -> 2000 = 1000 savings), 3rd item (Otak-Otak 3000) stays normal
  assert.equal(totals.subtotal, 8000);
  assert.equal(totals.mixMatchDiscount, 1000);
  assert.equal(totals.manualDiscount, 500);
  assert.equal(totals.total, 6500);
});

test('PricingEngine validates cash payment exact & underpayment', () => {
  const shortRes = PricingEngine.validateCashPayment(25000, 20000);
  assert.equal(shortRes.isValid, false);
  assert.equal(shortRes.shortage, 5000);

  const okRes = PricingEngine.validateCashPayment(25000, 50000);
  assert.equal(okRes.isValid, true);
  assert.equal(okRes.change, 25000);
});

test('PricingEngine enforces lowest-price-wins between wholesale tiers and promotions while excluding modifiers', () => {
  const snackProd: Product = {
    id: 'prod-snack',
    name: 'Snack Goreng',
    description: '',
    price: 2500,
    categoryId: 'cat-gorengan',
    isActive: true,
    isAvailable: true,
    wholesaleTiers: [
      { minQty: 2, price: 2200 },
      { minQty: 5, price: 1800 },
    ],
  };

  // Case A: wholesale qty 2 = Rp 2.200 > promo Rp 2.000 -> promo wins (discount 200/unit) + modifier excluded
  const wholesale2Unit = PricingEngine.calculateUnitPrice(snackProd, 2);
  assert.equal(wholesale2Unit, 2200);
  const cartA: CartItem[] = [
    {
      cartItemId: 'c1',
      productId: snackProd.id,
      productName: snackProd.name,
      categoryId: snackProd.categoryId,
      basePrice: snackProd.price,
      unitPrice: wholesale2Unit,
      quantity: 3,
      selectedModifiers: [
        {
          groupId: 'g1',
          groupName: 'Saus',
          item: { id: 'm1', name: 'Keju', price: 1000, isAvailable: true },
        },
      ],
      modifiersPrice: 1000,
      subtotal: (wholesale2Unit + 1000) * 3,
      wholesaleApplied: true,
    },
  ];
  const resA = PricingEngine.calculateCartTotals(cartA, [samplePromo]);
  assert.equal(resA.subtotal, 9600); // 3 * (2200 + 1000)
  assert.equal(resA.promoDiscount, 400); // 2 * (2200 - 2000), 3rd stays normal (2200), modifiers untouched
  assert.equal(resA.total, 9200); // 2 * 2000 + 2200 + 3 * 1000

  // Case B: wholesale qty 5 = Rp 1.800 < promo Rp 2.000 -> wholesale stays (no upward pricing, promoDiscount = 0)
  const wholesale5Unit = PricingEngine.calculateUnitPrice(snackProd, 5);
  assert.equal(wholesale5Unit, 1800);
  const cartB: CartItem[] = [
    {
      ...cartA[0],
      unitPrice: wholesale5Unit,
      quantity: 5,
      subtotal: (wholesale5Unit + 1000) * 5,
    },
  ];
  const resB = PricingEngine.calculateCartTotals(cartB, [samplePromo]);
  assert.equal(resB.subtotal, 14000); // 5 * (1800 + 1000)
  assert.equal(resB.promoDiscount, 0);
  assert.equal(resB.total, 14000);
});


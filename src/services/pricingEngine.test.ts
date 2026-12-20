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
  // Eligible qty = 3 -> savings = 2*(2500-2000) + 1*(3000-2000) = 2000
  assert.equal(totals.subtotal, 8000);
  assert.equal(totals.mixMatchDiscount, 2000);
  assert.equal(totals.manualDiscount, 500);
  assert.equal(totals.total, 5500);
});

test('PricingEngine validates cash payment exact & underpayment', () => {
  const shortRes = PricingEngine.validateCashPayment(25000, 20000);
  assert.equal(shortRes.isValid, false);
  assert.equal(shortRes.shortage, 5000);

  const okRes = PricingEngine.validateCashPayment(25000, 50000);
  assert.equal(okRes.isValid, true);
  assert.equal(okRes.change, 25000);
});

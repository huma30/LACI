import test from 'node:test';
import assert from 'node:assert/strict';
import { createPortionCartItem, revalidateCartForCheckout } from './portionService';
import { PricingEngine } from './pricingEngine';
import { DEFAULT_TENANT_ID } from './promotionEngine';
import { Category, ModifierGroup, Product, Promo } from '../types';

const gorenganCategory: Category = {
  id: 'cat-gorengan',
  name: 'Aneka Gorengan',
  sortOrder: 3,
  isActive: true,
  batchModifierEnabled: true,
  batchModifierGroupId: 'mod-bumbu',
  batchModifierRequired: true,
  batchModifierMinSelection: 1,
  batchModifierMaxSelection: 2,
};

const bumbuGroup: ModifierGroup = {
  id: 'mod-bumbu',
  name: 'Bumbu Tabur',
  selectionType: 'MULTIPLE',
  minSelection: 1,
  maxSelection: 2,
  isRequired: true,
  isActive: true,
  items: [
    { id: 'bmb-keju', name: 'Keju Gurih', price: 1000, isAvailable: true, status: 'AVAILABLE' },
  ],
};

const tahu: Product = {
  id: 'prod-tahu',
  name: 'Tahu Crispy',
  description: '',
  price: 2500,
  categoryId: 'cat-gorengan',
  isActive: true,
  isAvailable: true,
  stockEnabled: true,
  stock: 20,
};

const tempe: Product = {
  id: 'prod-tempe',
  name: 'Tempe Mendoan',
  description: '',
  price: 2500,
  categoryId: 'cat-gorengan',
  isActive: true,
  isAvailable: true,
  stockEnabled: true,
  stock: 20,
};

const pairPromo: Promo = {
  id: 'promo-pair-gorengan',
  tenantId: DEFAULT_TENANT_ID,
  name: 'Pair Gorengan Rp1.500',
  description: '2 pcs gorengan @ Rp1.500',
  type: 'PAIR_PRICING',
  groupingMode: 'SHARED_MIX_MATCH',
  isActive: true,
  eligibleProductIds: ['prod-tahu', 'prod-tempe'],
  promoPricePerItem: 1500,
  priority: 5,
  conflictPolicy: 'HIGHEST_PRIORITY',
};

test('Portion items expand components into promotion calculation and keep batch modifier price intact', () => {
  const portionItem = createPortionCartItem({
    category: gorenganCategory,
    components: [
      {
        productId: tahu.id,
        productName: tahu.name,
        categoryId: tahu.categoryId,
        quantity: 1,
        unitPrice: tahu.price,
        subtotal: 2500,
      },
      {
        productId: tempe.id,
        productName: tempe.name,
        categoryId: tempe.categoryId,
        quantity: 1,
        unitPrice: tempe.price,
        subtotal: 2500,
      },
    ],
    modifiers: [
      {
        groupId: bumbuGroup.id,
        groupName: bumbuGroup.name,
        item: bumbuGroup.items[0],
      },
    ],
  });

  // Portion subtotal = 2500 + 2500 + 1000 bumbu = 6000; Pair promo cuts 2*2500 -> 2*1500 (discount 2000), bumbu stays +1000 -> total 4000
  const totals = PricingEngine.calculateCartTotals([portionItem], [pairPromo]);
  assert.equal(totals.subtotal, 6000);
  assert.equal(totals.promoDiscount, 2000);
  assert.equal(totals.total, 4000);
  assert.equal(totals.promotionSnapshots.length, 1);
  assert.equal(totals.promotionSnapshots[0].promoQuantity, 2);
});

test('Checkout revalidation updates portion and standalone totals when live prices or promos change', () => {
  const portionItem = createPortionCartItem({
    category: gorenganCategory,
    components: [
      {
        productId: tahu.id,
        productName: tahu.name,
        categoryId: tahu.categoryId,
        quantity: 2,
        unitPrice: tahu.price,
        subtotal: 5000,
      },
    ],
    modifiers: [],
  });

  // Simulate live product price update on server (2500 -> 3000) and promo expiration
  const liveTahu: Product = { ...tahu, price: 3000 };
  const expiredPromo: Promo = { ...pairPromo, endAt: '2025-01-01' };

  const reval = revalidateCartForCheckout([portionItem], [liveTahu, tempe], [bumbuGroup]);
  assert.equal(reval.isValid, true);
  assert.equal(reval.revalidatedItems[0].subtotal, 6000);

  const liveTotals = PricingEngine.calculateCartTotals(
    reval.revalidatedItems,
    [expiredPromo],
    0,
    undefined,
    0,
    { tenantId: DEFAULT_TENANT_ID, now: new Date('2026-12-20T00:00:00Z') }
  );
  assert.equal(liveTotals.subtotal, 6000);
  assert.equal(liveTotals.promoDiscount, 0);
  assert.equal(liveTotals.total, 6000);
});

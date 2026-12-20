import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createPortionCartItem,
  getAllocatedProductQuantities,
  getRemainingStockForProduct,
  revalidateCartForCheckout,
} from './portionService';
import { Category, Product } from '../types';

const gorenganCat: Category = {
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

const tahuProduct: Product = {
  id: 'prod-tahu',
  name: 'Tahu Crispy',
  description: 'Tahu',
  price: 2500,
  categoryId: 'cat-gorengan',
  isActive: true,
  isAvailable: true,
  stockEnabled: true,
  stock: 5,
};

test('createPortionCartItem generates sequential Porsi titles and tracks stock across cart', () => {
  const porsi1 = createPortionCartItem({
    category: gorenganCat,
    components: [
      {
        productId: 'prod-tahu',
        productName: 'Tahu Crispy',
        categoryId: 'cat-gorengan',
        quantity: 3,
        unitPrice: 2500,
        subtotal: 7500,
      },
    ],
    modifiers: [],
    existingCartItems: [],
  });

  assert.equal(porsi1.portion?.portionName, 'Porsi 01');
  assert.equal(getAllocatedProductQuantities([porsi1])['prod-tahu'], 3);
  assert.equal(getRemainingStockForProduct(tahuProduct, [porsi1]), 2);

  const porsi2 = createPortionCartItem({
    category: gorenganCat,
    components: [
      {
        productId: 'prod-tahu',
        productName: 'Tahu Crispy',
        categoryId: 'cat-gorengan',
        quantity: 3,
        unitPrice: 2500,
        subtotal: 7500,
      },
    ],
    modifiers: [],
    existingCartItems: [porsi1],
  });

  assert.equal(porsi2.portion?.portionName, 'Porsi 02');
  const reval = revalidateCartForCheckout([porsi1, porsi2], [tahuProduct], []);
  assert.equal(reval.isValid, false);
  assert.ok(reval.errors[0].includes('hanya tersisa 5 pcs'));
});

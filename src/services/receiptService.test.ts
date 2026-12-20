import test from 'node:test';
import assert from 'node:assert/strict';
import { generateThermalReceiptText } from './receiptService';
import { Order, StoreSettings } from '../types';

const sampleOrder: Order = {
  id: 'ord-1',
  orderNumber: '#LC-0007',
  source: 'POS',
  status: 'COMPLETED',
  customer: { name: 'Budi Santoso', whatsapp: '08123456789' },
  serviceType: 'DINE_IN',
  items: [
    {
      cartItemId: 'item-1',
      productId: 'prod-seblak',
      productName: 'Seblak Komplit',
      categoryId: 'cat-seblak',
      basePrice: 18000,
      unitPrice: 18000,
      quantity: 2,
      selectedModifiers: [
        {
          groupId: 'mod-level',
          groupName: 'Level',
          item: { id: 'l2', name: 'Level 2', price: 1000, isAvailable: true },
        },
      ],
      modifiersPrice: 1000,
      subtotal: 38000,
    },
  ],
  subtotal: 38000,
  discount: 2000,
  deliveryFee: 0,
  total: 36000,
  paymentMethod: 'CASH',
  amountPaid: 50000,
  change: 14000,
  cashierName: 'Kasir LACI',
  createdAt: '2026-12-18T07:00:00.000Z',
};

const sampleSettings: StoreSettings = {
  id: 'general',
  storeName: 'LACI POS Kasir',
  storeTagline: 'Fast POS',
  address: 'Jl. Merdeka 88',
  phone: '081234567890',
  whatsappAdmin: '6281234567890',
  paperWidth: '58mm',
  autoCutEnabled: true,
  isOpen: true,
  isPointsEnabled: true,
  pointsEarnRate: 10000,
  pointsRedeemRate: 100,
  minPointRedemption: 10,
};

test('generateThermalReceiptText formats order header, modifiers, and payment totals', () => {
  const txt = generateThermalReceiptText(sampleOrder, sampleSettings, '58mm');
  assert.ok(txt.includes('LACI POS KASIR'));
  assert.ok(txt.includes('#LC-0007'));
  assert.ok(txt.includes('2x Seblak Komplit'));
  assert.ok(txt.includes('+ Level 2'));
  assert.ok(txt.includes('Rp 36.000'));
  assert.ok(txt.includes('Rp 14.000'));
});

test('generateThermalReceiptText prints delivery address and ongkir for DELIVERY orders', () => {
  const deliveryOrder: Order = {
    ...sampleOrder,
    serviceType: 'DELIVERY',
    deliveryFee: 8000,
    total: 44000,
    customer: {
      name: 'Siti Aminah',
      whatsapp: '-',
      address: 'Jl. Asia Afrika No. 45, Bandung',
    },
  };
  const txt = generateThermalReceiptText(deliveryOrder, sampleSettings, '58mm');
  assert.ok(txt.includes('Alamat: Jl. Asia Afrika'));
  assert.ok(txt.includes('Bandung'));
  assert.ok(txt.includes('Ongkir'));
  assert.ok(txt.includes('Rp 8.000'));
  assert.ok(txt.includes('Rp 44.000'));
});

test('generateThermalReceiptText prints applied Mix & Match promotion snapshot details', () => {
  const promoOrder: Order = {
    ...sampleOrder,
    subtotal: 6000,
    discount: 1000,
    promoDiscount: 1000,
    manualDiscount: 0,
    total: 5000,
    promotionSnapshots: [
      {
        promotionId: 'promo-shared',
        tenantId: 'laci',
        promotionName: 'Mix & Match Rp1.500',
        promotionType: 'PAIR_PRICING',
        groupingMode: 'SHARED_MIX_MATCH',
        promoUnitPrice: 1500,
        normalPriceSnapshot: 6000,
        promoQuantity: 2,
        normalQuantity: 1,
        discountAmount: 1000,
        finalAmount: 5000,
        priority: 10,
        itemBreakdown: [],
      },
    ],
  };
  const txt = generateThermalReceiptText(promoOrder, sampleSettings, '58mm');
  assert.ok(txt.includes('Promo: Mix & Match'));
  assert.ok(txt.includes('-Rp 1.000'));
  assert.ok(txt.includes('2x @ Rp 1.500, 1x normal'));
  assert.ok(txt.includes('Total Hemat'));
  assert.ok(txt.includes('Rp 5.000'));
});

test('generateThermalReceiptText formats BUNDLE_DISCOUNT snapshot without misleading promo unit price', () => {
  const bundleOrder: Order = {
    ...sampleOrder,
    subtotal: 8000,
    discount: 1200,
    promoDiscount: 1200,
    manualDiscount: 0,
    total: 6800,
    promotionSnapshots: [
      {
        promotionId: 'bundle-pct',
        tenantId: 'laci',
        promotionName: 'Bundle Hemat 20%',
        promotionType: 'BUNDLE_DISCOUNT',
        groupingMode: 'SHARED_MIX_MATCH',
        promoUnitPrice: 1600,
        normalPriceSnapshot: 8000,
        promoQuantity: 3,
        normalQuantity: 1,
        discountAmount: 1200,
        finalAmount: 6800,
        priority: 10,
        itemBreakdown: [],
      },
    ],
  };
  const txt = generateThermalReceiptText(bundleOrder, sampleSettings, '58mm');
  assert.ok(txt.includes('Promo: Bundle Hemat'));
  assert.ok(txt.includes('-Rp 1.200'));
  assert.ok(txt.includes('3x item bundle, 1x normal'));
  assert.ok(!txt.includes('@ Rp 1.600'));

  const fullBundleOrder: Order = {
    ...bundleOrder,
    promotionSnapshots: [
      {
        ...bundleOrder.promotionSnapshots![0],
        promoQuantity: 3,
        normalQuantity: 0,
      },
    ],
  };
  const fullTxt = generateThermalReceiptText(fullBundleOrder, sampleSettings, '58mm');
  assert.ok(fullTxt.includes('3x item bundle hemat'));
});


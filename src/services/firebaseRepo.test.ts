import test from 'node:test';
import assert from 'node:assert/strict';
import {
  FIREBASE_REPOSITORY_ID,
  FIREBASE_REPOSITORY_PATH,
  getRepositoryCollectionPath,
  sanitizeFreeAccessOrderCustomer,
  stripUndefinedDeep,
} from './firebaseRepo.ts';

test('uses repositories/laci namespace for all LACI Firebase collections', () => {
  assert.equal(FIREBASE_REPOSITORY_ID, 'laci');
  assert.equal(FIREBASE_REPOSITORY_PATH, 'repositories/laci');
  assert.equal(getRepositoryCollectionPath('products'), 'repositories/laci/products');
  assert.equal(getRepositoryCollectionPath('orders'), 'repositories/laci/orders');
  assert.equal(getRepositoryCollectionPath('settings'), 'repositories/laci/settings');
});

test('sanitizes Free Access order customer info without exposing phone PII and preserves delivery address', () => {
  const sanitized = sanitizeFreeAccessOrderCustomer({
    name: '  Meja 3  ',
    whatsapp: '081234567890',
    address: '  Jl. Braga No. 12 Bandung  ',
  });
  assert.deepEqual(sanitized, {
    name: 'Meja 3',
    whatsapp: '-',
    address: 'Jl. Braga No. 12 Bandung',
  });

  const fallback = sanitizeFreeAccessOrderCustomer({ name: '   ', address: '   ' });
  assert.deepEqual(fallback, { name: 'Pelanggan Kasir', whatsapp: '-' });
});

test('stripUndefinedDeep removes undefined keys recursively for Firestore writes', () => {
  const payload = {
    id: 'ord-1',
    notes: undefined,
    items: [
      {
        name: 'Es Teh',
        notes: undefined,
        imageUrl: '/img.jpg',
        modifiers: [{ id: 'm1', extra: undefined }],
      },
    ],
  };

  const clean = stripUndefinedDeep(payload);
  assert.deepEqual(clean, {
    id: 'ord-1',
    items: [
      {
        name: 'Es Teh',
        imageUrl: '/img.jpg',
        modifiers: [{ id: 'm1' }],
      },
    ],
  });
  assert.equal('notes' in clean, false);
});

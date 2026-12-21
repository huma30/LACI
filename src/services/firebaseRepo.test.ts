import test from 'node:test';
import assert from 'node:assert/strict';
import {
  FIREBASE_REPOSITORY_ID,
  FIREBASE_REPOSITORY_PATH,
  getRepositoryCollectionPath,
  stripUndefinedDeep,
} from './firebaseRepo.ts';

test('uses repositories/laci namespace for all LACI Firebase collections', () => {
  assert.equal(FIREBASE_REPOSITORY_ID, 'laci');
  assert.equal(FIREBASE_REPOSITORY_PATH, 'repositories/laci');
  assert.equal(getRepositoryCollectionPath('products'), 'repositories/laci/products');
  assert.equal(getRepositoryCollectionPath('orders'), 'repositories/laci/orders');
  assert.equal(getRepositoryCollectionPath('settings'), 'repositories/laci/settings');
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

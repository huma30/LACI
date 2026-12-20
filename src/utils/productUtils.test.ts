import test from 'node:test';
import assert from 'node:assert/strict';
import { generateSku, normalizeNameKey, normalizeSkuKey } from './productUtils';

test('generateSku builds consistent LACI SKU codes', () => {
  assert.equal(generateSku('Seblak Komplit', 1), 'LC-SEB-KOM-001');
  assert.equal(generateSku('Tahu', 12), 'LC-TAH-012');
});

test('normalizeNameKey and normalizeSkuKey normalize strings safely', () => {
  assert.equal(normalizeNameKey('  Seblak  Komplit!! '), 'seblak_komplit');
  assert.equal(normalizeSkuKey(' lc-sbl-001 '), 'LC-SBL-001');
});

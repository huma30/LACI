import test from 'node:test';
import assert from 'node:assert/strict';
import * as XLSX from 'xlsx';
import {
  buildExcelProductTemplateBuffer,
  parseProductImportRows,
} from './excelProductImport';
import { Category } from '../types';

const sampleCategories: Category[] = [
  { id: 'cat-seblak', name: 'Seblak Prasmanan', sortOrder: 1, isActive: true },
  { id: 'cat-minuman', name: 'Minuman Segar', sortOrder: 2, isActive: true },
];

test('parseProductImportRows parses Indonesian and English Excel headers accurately', () => {
  const rows = [
    {
      'Nama Produk': 'Seblak Tulang Spesial',
      Kategori: 'Seblak Prasmanan',
      'Harga Jual': 'Rp 22.000',
      SKU: 'LC-SBK-099',
      Stok: 15,
      Deskripsi: 'Pedas mantap',
      Tersedia: 'Ya',
    },
    {
      name: 'Es Jeruk Peras',
      category: 'Minuman Segar',
      price: 9000,
      stok: '',
      available: 'Ya',
    },
    {
      'Nama Produk': '',
      'Harga Jual': 5000,
    },
  ];

  const result = parseProductImportRows(rows, sampleCategories, 'cat-seblak', 10);
  assert.equal(result.validProducts.length, 2);
  assert.equal(result.errorCount, 1);

  assert.equal(result.validProducts[0].name, 'Seblak Tulang Spesial');
  assert.equal(result.validProducts[0].categoryId, 'cat-seblak');
  assert.equal(result.validProducts[0].price, 22000);
  assert.equal(result.validProducts[0].stockEnabled, true);
  assert.equal(result.validProducts[0].stock, 15);

  assert.equal(result.validProducts[1].name, 'Es Jeruk Peras');
  assert.equal(result.validProducts[1].categoryId, 'cat-minuman');
  assert.equal(result.validProducts[1].stockEnabled, false);
  assert.ok(result.validProducts[1].sku && result.validProducts[1].sku.startsWith('LC-'));
});

test('buildExcelProductTemplateBuffer generates a valid XLSX workbook readable by SheetJS', () => {
  const buf = buildExcelProductTemplateBuffer(sampleCategories);
  const wb = XLSX.read(buf, { type: 'array' });
  assert.ok(wb.SheetNames.includes('Produk LACI'));
  const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(wb.Sheets['Produk LACI']);
  assert.equal(rows.length, 2);
  assert.equal(rows[0]['Nama Produk'], 'Seblak Ceker Special');
});

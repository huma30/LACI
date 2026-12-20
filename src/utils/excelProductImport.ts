import * as XLSX from 'xlsx';
import { Category, Product } from '../types';
import { generateSku } from './productUtils';

export interface ParsedImportProductRow {
  rowNumber: number;
  name: string;
  sku: string;
  categoryId: string;
  categoryLabel: string;
  price: number;
  stockEnabled: boolean;
  stock?: number;
  description: string;
  isAvailable: boolean;
  error?: string;
}

export interface ExcelProductImportResult {
  validProducts: Array<Omit<Product, 'id'>>;
  previewRows: ParsedImportProductRow[];
  errorCount: number;
}

function normalizeHeaderKey(key: string): string {
  return key
    .toLowerCase()
    .trim()
    .replace(/[\s_\-()./]+/g, '');
}

function parseNumberValue(raw: unknown): number {
  if (typeof raw === 'number' && Number.isFinite(raw)) {
    return raw;
  }
  const str = String(raw ?? '')
    .trim()
    .replace(/^rp\.?\s*/i, '')
    .replace(/\s+/g, '');
  if (!str) return NaN;

  let normalized = str;
  if (/^-?\d{1,3}(?:\.\d{3})+(?:,\d+)?$/.test(normalized)) {
    // Format Indonesia: 22.000 atau 1.250.000,50
    normalized = normalized.replace(/\./g, '').replace(',', '.');
  } else if (/^-?\d{1,3}(?:,\d{3})+(?:\.\d+)?$/.test(normalized)) {
    // Format US/Excel: 22,000 atau 1,250.50
    normalized = normalized.replace(/,/g, '');
  } else {
    normalized = normalized.replace(/[^0-9.,-]/g, '').replace(',', '.');
  }

  if (!normalized) return NaN;
  const parsed = Number(normalized);
  return Number.isFinite(parsed) ? parsed : NaN;
}

function parseBooleanAvailable(raw: unknown): boolean {
  if (typeof raw === 'boolean') return raw;
  const str = String(raw ?? '').trim().toLowerCase();
  if (!str) return true;
  if (['0', 'false', 'tidak', 'no', 'habis', 'nonaktif', 'off'].includes(str)) {
    return false;
  }
  return true;
}

export function parseProductImportRows(
  rawRows: Array<Record<string, unknown>>,
  categories: Category[],
  fallbackCategoryId?: string,
  existingProductCount = 0
): ExcelProductImportResult {
  const defaultCat =
    categories.find((c) => c.id === fallbackCategoryId) || categories[0];

  const previewRows: ParsedImportProductRow[] = [];
  const validProducts: Array<Omit<Product, 'id'>> = [];

  rawRows.forEach((rawRow, idx) => {
    const normalized: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(rawRow)) {
      normalized[normalizeHeaderKey(k)] = v;
    }

    const nameRaw =
      normalized.namaproduk ??
      normalized.nama ??
      normalized.name ??
      normalized.productname ??
      normalized.menu ??
      '';
    const name = String(nameRaw).trim().slice(0, 120);

    const priceRaw =
      normalized.hargajual ??
      normalized.harga ??
      normalized.price ??
      normalized.hargarp ??
      '';
    const parsedPrice = parseNumberValue(priceRaw);

    const categoryRaw = String(
      normalized.kategori ??
        normalized.category ??
        normalized.categoryid ??
        normalized.namakategori ??
        ''
    ).trim();

    let resolvedCategory: Category | undefined;
    if (categoryRaw) {
      resolvedCategory = categories.find(
        (c) =>
          c.id.toLowerCase() === categoryRaw.toLowerCase() ||
          c.name.toLowerCase() === categoryRaw.toLowerCase() ||
          c.name.toLowerCase().includes(categoryRaw.toLowerCase())
      );
    }
    if (!resolvedCategory) {
      resolvedCategory = defaultCat;
    }

    const skuRaw = String(
      normalized.sku ?? normalized.kodesku ?? normalized.kode ?? ''
    )
      .trim()
      .slice(0, 64);

    const stockRaw =
      normalized.stok ?? normalized.stock ?? normalized.jumlahstok ?? '';
    const stockStr = String(stockRaw ?? '').trim();
    const parsedStock = stockStr ? parseNumberValue(stockStr) : NaN;
    const stockEnabled = stockStr !== '' && Number.isFinite(parsedStock) && parsedStock >= 0;
    const stock = stockEnabled ? Math.floor(parsedStock) : undefined;

    const description = String(
      normalized.deskripsi ?? normalized.description ?? normalized.keterangan ?? ''
    )
      .trim()
      .slice(0, 500);

    const isAvailable = parseBooleanAvailable(
      normalized.tersedia ?? normalized.available ?? normalized.status ?? 'ya'
    );

    const sku =
      skuRaw || generateSku(name || 'ITEM', existingProductCount + idx + 1);

    let error: string | undefined;
    if (!name) {
      error = 'Nama produk kosong';
    } else if (!Number.isFinite(parsedPrice) || parsedPrice < 0) {
      error = 'Harga tidak valid';
    } else if (!resolvedCategory?.id) {
      error = 'Kategori belum tersedia';
    }

    const finalPrice = Number.isFinite(parsedPrice) && parsedPrice >= 0 ? Math.round(parsedPrice) : 0;

    const rowSummary: ParsedImportProductRow = {
      rowNumber: idx + 2,
      name: name || '(Kosong)',
      sku,
      categoryId: resolvedCategory?.id || '',
      categoryLabel: resolvedCategory?.name || categoryRaw || '-',
      price: finalPrice,
      stockEnabled,
      stock,
      description,
      isAvailable,
      error,
    };
    previewRows.push(rowSummary);

    if (!error && resolvedCategory) {
      validProducts.push({
        name,
        sku,
        categoryId: resolvedCategory.id,
        price: finalPrice,
        description,
        imageUrl: '',
        isActive: true,
        isAvailable: stockEnabled ? (stock ?? 0) > 0 && isAvailable : isAvailable,
        stockEnabled,
        ...(stockEnabled ? { stock } : {}),
        modifierGroupIds: [],
        wholesaleTiers: [],
      });
    }
  });

  return {
    validProducts,
    previewRows,
    errorCount: previewRows.filter((r) => Boolean(r.error)).length,
  };
}

export async function parseExcelProductFile(
  file: File,
  categories: Category[],
  fallbackCategoryId?: string,
  existingProductCount = 0
): Promise<ExcelProductImportResult> {
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: 'array' });
  const firstSheetName = workbook.SheetNames[0];
  if (!firstSheetName) {
    throw new Error('File Excel/CSV tidak memiliki lembar data.');
  }
  const sheet = workbook.Sheets[firstSheetName];
  const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, {
    defval: '',
  });
  if (rows.length === 0) {
    throw new Error('Lembar Excel/CSV kosong. Isi minimal 1 baris produk.');
  }
  return parseProductImportRows(
    rows,
    categories,
    fallbackCategoryId,
    existingProductCount
  );
}

export function buildExcelProductTemplateBuffer(categories: Category[]): ArrayBuffer {
  const cat1 = categories[0]?.name || 'Seblak Prasmanan';
  const cat2 = categories[1]?.name || cat1;

  const sampleRows = [
    {
      'Nama Produk': 'Seblak Ceker Special',
      Kategori: cat1,
      'Harga Jual': 18000,
      SKU: 'LC-SBK-101',
      Stok: 25,
      Deskripsi: 'Seblak kuah pedas gurih dengan ceker empuk',
      Tersedia: 'Ya',
    },
    {
      'Nama Produk': 'Es Teh Lemon Segar',
      Kategori: cat2,
      'Harga Jual': 8000,
      SKU: 'LC-MIN-102',
      Stok: '',
      Deskripsi: 'Teh manis segar perasan lemon asli',
      Tersedia: 'Ya',
    },
  ];

  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.json_to_sheet(sampleRows);
  XLSX.utils.book_append_sheet(wb, ws, 'Produk LACI');
  return XLSX.write(wb, { bookType: 'xlsx', type: 'array' }) as ArrayBuffer;
}

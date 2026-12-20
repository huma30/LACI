export function generateSku(name: string, fallbackIndex = 1): string {
  const cleaned = name
    .toUpperCase()
    .replace(/[^A-Z0-9\s]/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  const prefix = cleaned
    .slice(0, 2)
    .map((word) => word.slice(0, 3))
    .join('-');

  const suffix = String(fallbackIndex).padStart(3, '0');
  return prefix ? `LC-${prefix}-${suffix}` : `LC-ITEM-${suffix}`;
}

export function normalizeNameKey(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
}

export function normalizeSkuKey(sku: string): string {
  return sku
    .toUpperCase()
    .trim()
    .replace(/[^A-Z0-9\-_]/g, '');
}

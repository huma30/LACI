import React, { useMemo, useState } from 'react';
import { AlertTriangle, CheckSquare, Search, Square, Trash2, X } from 'lucide-react';
import { Category, Product, Promo } from '../../types';
import { detectPromoProductConflicts, resolvePromoEffectiveProductIds } from '../../services/promotionEngine';

interface PromoProductSelectorProps {
  products: Product[];
  categories: Category[];
  existingPromos: Promo[];
  editingPromoId?: string;
  selectedProductIds: string[];
  onChange: (nextIds: string[]) => void;
  promoStartAt?: string;
  promoEndAt?: string;
}

export const PromoProductSelector: React.FC<PromoProductSelectorProps> = ({
  products,
  categories,
  existingPromos,
  editingPromoId,
  selectedProductIds,
  onChange,
  promoStartAt,
  promoEndAt,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');

  const categoryNameMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const c of categories) {
      map.set(c.id, c.name);
    }
    return map;
  }, [categories]);

  const productConflictMap = useMemo(() => {
    const map = new Map<string, string[]>();
    const conflicts = detectPromoProductConflicts(
      {
        id: editingPromoId,
        eligibleProductIds: products.filter((p) => p.isActive).map((p) => p.id),
        startAt: promoStartAt,
        endAt: promoEndAt,
        isActive: true,
      },
      existingPromos,
      products
    );
    for (const conflict of conflicts) {
      for (const pid of conflict.conflictingProductIds) {
        const current = map.get(pid) || [];
        current.push(conflict.promoName);
        map.set(pid, current);
      }
    }
    return map;
  }, [editingPromoId, existingPromos, products, promoStartAt, promoEndAt]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products
      .filter((p) => {
        if (categoryFilter !== 'ALL' && p.categoryId !== categoryFilter) return false;
        if (q) {
          const matchName = p.name.toLowerCase().includes(q);
          const matchSku = (p.sku || '').toLowerCase().includes(q);
          return matchName || matchSku;
        }
        return true;
      })
      .sort((a, b) => {
        if (a.isActive !== b.isActive) return a.isActive ? -1 : 1;
        return a.name.localeCompare(b.name, 'id');
      });
  }, [products, categoryFilter, searchQuery]);

  const selectedSet = useMemo(() => new Set(selectedProductIds), [selectedProductIds]);

  const activeProducts = useMemo(
    () => products.filter((p) => p.isActive),
    [products]
  );

  const selectedProducts = useMemo(() => {
    const prodMap = new Map(products.map((p) => [p.id, p]));
    return selectedProductIds
      .map((id) => prodMap.get(id))
      .filter((p): p is Product => Boolean(p));
  }, [products, selectedProductIds]);

  const handleToggleProduct = (product: Product) => {
    if (!product.isActive) return;
    if (selectedSet.has(product.id)) {
      onChange(selectedProductIds.filter((id) => id !== product.id));
    } else {
      onChange([...selectedProductIds, product.id]);
    }
  };

  const handleSelectAllActive = () => {
    const targetIds = filteredProducts
      .filter((p) => p.isActive)
      .map((p) => p.id);
    const merged = Array.from(new Set([...selectedProductIds, ...targetIds]));
    onChange(merged);
  };

  const handleSelectCategory = (catId: string) => {
    if (catId === 'ALL') {
      onChange(Array.from(new Set(activeProducts.map((p) => p.id))));
      return;
    }
    const catIds = products
      .filter((p) => p.isActive && p.categoryId === catId)
      .map((p) => p.id);
    onChange(Array.from(new Set([...selectedProductIds, ...catIds])));
  };

  const handleClearAll = () => {
    onChange([]);
  };

  const activeSelectedCount = selectedProducts.length;
  const filteredActiveCount = filteredProducts.filter((p) => p.isActive).length;

  return (
    <div className="rounded-2xl bg-[#16161B] border border-white/10 p-3.5 space-y-3">
      {/* Header & Selection Counter */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <span className="text-xs font-extrabold text-[#F5F5F7]">
            Pemilihan Produk Promo
          </span>
          <p className="text-[11px] text-[#9A9AA6]">
            <span className="font-bold text-[#FF7847] tabular-nums">
              {activeSelectedCount} produk dipilih
            </span>{' '}
            dari {activeProducts.length} produk aktif
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={handleSelectAllActive}
            disabled={filteredActiveCount === 0}
            className="px-2.5 py-1.5 rounded-xl bg-[#202028] border border-white/12 hover:border-[#FF4500]/50 text-[11px] font-bold text-[#F5F5F7] disabled:opacity-40 cursor-pointer"
          >
            {categoryFilter === 'ALL' ? 'Pilih Semua' : 'Pilih Semua di Filter'}
          </button>
          <button
            type="button"
            onClick={handleClearAll}
            disabled={selectedProductIds.length === 0}
            className="px-2.5 py-1.5 rounded-xl bg-rose-500/10 border border-rose-500/25 hover:bg-rose-500/20 text-[11px] font-bold text-rose-300 disabled:opacity-40 cursor-pointer"
          >
            Batalkan Semua
          </button>
        </div>
      </div>

      {/* Selected Product Chips (Remove one by one) */}
      {selectedProducts.length > 0 && (
        <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto pr-1 py-0.5">
          {selectedProducts.map((p) => (
            <span
              key={p.id}
              className="inline-flex items-center gap-1.5 pl-2.5 pr-1.5 py-1 rounded-full bg-[#FF4500]/15 border border-[#FF4500]/35 text-[11px] font-bold text-[#F5F5F7]"
            >
              <span className="truncate max-w-[140px]">{p.name}</span>
              <span className="text-[10px] text-[#FF8A5C] tabular-nums">
                Rp {p.price.toLocaleString('id-ID')}
              </span>
              <button
                type="button"
                onClick={() =>
                  onChange(selectedProductIds.filter((id) => id !== p.id))
                }
                aria-label={`Hapus ${p.name} dari daftar promo`}
                className="w-4 h-4 rounded-full bg-black/30 hover:bg-rose-500/40 flex items-center justify-center text-[#D1D1DA] cursor-pointer"
              >
                <X className="w-2.5 h-2.5" />
              </button>
            </span>
          ))}
        </div>
      )}

      {/* Search & Category Controls */}
      <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
        <div className="sm:col-span-6 relative">
          <Search className="w-3.5 h-3.5 text-[#9A9AA6] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari nama produk atau SKU..."
            className="w-full pl-8 pr-3 py-2 rounded-xl bg-[#1C1C22] border border-white/10 text-xs text-[#F5F5F7] placeholder:text-[#6E6E7A] focus:outline-hidden focus:border-[#FF4500]"
          />
        </div>
        <div className="sm:col-span-4">
          <select
            aria-label="Filter kategori produk promo"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="w-full px-3 py-2 rounded-xl bg-[#1C1C22] border border-white/10 text-xs text-[#F5F5F7] font-semibold focus:outline-hidden focus:border-[#FF4500]"
          >
            <option value="ALL">Semua Kategori</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.name}
              </option>
            ))}
          </select>
        </div>
        <div className="sm:col-span-2">
          <button
            type="button"
            disabled={categoryFilter === 'ALL'}
            onClick={() => handleSelectCategory(categoryFilter)}
            title="Pilih semua produk aktif pada kategori terpilih"
            className="w-full h-full px-2.5 py-2 rounded-xl bg-[#FF4500]/15 border border-[#FF4500]/35 text-[11px] font-bold text-[#FF8A5C] hover:bg-[#FF4500]/25 disabled:opacity-40 cursor-pointer"
          >
            + Kategori
          </button>
        </div>
      </div>

      {/* Product Selector List */}
      <div className="max-h-60 overflow-y-auto rounded-xl border border-white/8 divide-y divide-white/6 bg-[#121216]">
        {filteredProducts.length === 0 ? (
          <div className="py-8 text-center text-xs text-[#787885]">
            Produk tidak ditemukan untuk filter ini.
          </div>
        ) : (
          filteredProducts.map((product) => {
            const checked = selectedSet.has(product.id);
            const categoryLabel = categoryNameMap.get(product.categoryId) || '-';
            const conflictPromoNames = productConflictMap.get(product.id) || [];
            const isDisabled = !product.isActive;

            return (
              <label
                key={product.id}
                className={`flex items-center justify-between gap-2.5 px-3 py-2 text-xs transition-colors ${
                  isDisabled
                    ? 'opacity-45 cursor-not-allowed bg-[#101013]'
                    : checked
                    ? 'bg-[#FF4500]/10 cursor-pointer'
                    : 'hover:bg-white/[0.03] cursor-pointer'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0 flex-1">
                  <input
                    type="checkbox"
                    checked={checked}
                    disabled={isDisabled}
                    onChange={() => handleToggleProduct(product)}
                    className="sr-only"
                  />
                  {checked ? (
                    <CheckSquare className="w-4 h-4 text-[#FF5A1F] shrink-0" />
                  ) : (
                    <Square className="w-4 h-4 text-[#6E6E7A] shrink-0" />
                  )}

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="font-bold text-[#F5F5F7] truncate">
                        {product.name}
                      </span>
                      {product.sku && (
                        <span className="px-1.5 py-0.5 rounded bg-white/6 text-[10px] font-mono text-[#9A9AA6]">
                          {product.sku}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2 text-[10px] text-[#9A9AA6] mt-0.5">
                      <span>{categoryLabel}</span>
                      {!product.isActive ? (
                        <span className="text-rose-400 font-bold">Nonaktif</span>
                      ) : conflictPromoNames.length > 0 ? (
                        <span className="inline-flex items-center gap-1 text-amber-300 font-semibold">
                          <AlertTriangle className="w-2.5 h-2.5" />
                          <span>Di promo: {conflictPromoNames[0]}</span>
                        </span>
                      ) : checked ? (
                        <span className="text-emerald-300 font-bold">Ikut Promo</span>
                      ) : (
                        <span>Normal</span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <span className="font-heading font-extrabold text-[#F5F5F7] tabular-nums">
                    Rp {product.price.toLocaleString('id-ID')}
                  </span>
                  {checked && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.preventDefault();
                        onChange(selectedProductIds.filter((id) => id !== product.id));
                      }}
                      aria-label={`Keluarkan ${product.name}`}
                      className="p-1 rounded-lg text-[#9A9AA6] hover:text-rose-300 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </label>
            );
          })
        )}
      </div>
    </div>
  );
};

export function getInitialPromoProductIds(promo: Promo | null, products: Product[]): string[] {
  if (!promo) return [];
  return resolvePromoEffectiveProductIds(promo, products);
}

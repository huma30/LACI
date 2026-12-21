import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  Calendar,
  ChevronDown,
  ChevronUp,
  Edit3,
  Eye,
  Layers,
  Plus,
  ShieldAlert,
  Tag,
  Trash2,
} from 'lucide-react';
import { FirestoreService } from '../../services/firestoreService';
import {
  DEFAULT_TENANT_ID,
  getPromoRuntimeStatus,
  isPromoEligibleNow,
  periodsOverlap,
  PromoRuntimeStatus,
  resolvePromoEffectiveProductIds,
  sortPromosDeterministically,
  validatePromoConfig,
} from '../../services/promotionEngine';
import {
  Category,
  Product,
  Promo,
  PromoConflictPolicy,
  PromoGroupingMode,
  PromotionTransactionSnapshot,
  PromoType,
} from '../../types';
import { resolveTenantId } from '../../utils/authHelpers';
import { Modal } from '../common/Modal';
import { PromoProductSelector, getInitialPromoProductIds } from './PromoProductSelector';

interface PromotionManagementTabProps {
  promos: Promo[];
  products: Product[];
  categories: Category[];
  snapshots: PromotionTransactionSnapshot[];
  tenantId?: string;
  canEditPromos?: boolean;
  canDeletePromos?: boolean;
  onToast: (msg: string) => void;
  onRequestDelete: (opts: {
    title: string;
    message: string;
    onConfirm: () => Promise<void>;
  }) => void;
}

function getRuntimeStatusBadge(status: PromoRuntimeStatus): {
  label: string;
  classes: string;
} {
  switch (status) {
    case 'ACTIVE':
      return {
        label: 'Aktif',
        classes: 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300',
      };
    case 'SCHEDULED':
      return {
        label: 'Terjadwal',
        classes: 'bg-sky-500/15 border-sky-500/35 text-sky-300',
      };
    case 'EXPIRED':
      return {
        label: 'Kedaluwarsa',
        classes: 'bg-amber-500/15 border-amber-500/35 text-amber-300',
      };
    default:
      return {
        label: 'Nonaktif',
        classes: 'bg-[#1C1C22] border-white/10 text-[#9A9AA6]',
      };
  }
}

function formatPromoTypeLabel(promo: Pick<Promo, 'type' | 'minTotalQuantity'>): string {
  switch (promo.type) {
    case 'BUNDLE_DISCOUNT':
      return 'Bundle Diskon';
    case 'MIX_MATCH':
    case 'PAIR_PRICING':
    default:
      return 'Pair Pricing (Kelipatan 2)';
  }
}

function formatGroupingModeLabel(mode?: PromoGroupingMode): string {
  return mode === 'INDIVIDUAL_PRODUCT'
    ? 'Individual (Per Produk)'
    : 'Shared Mix & Match';
}

function formatPeriodText(startAt?: string, endAt?: string): string {
  if (!startAt && !endAt) return 'Tanpa batas waktu';
  if (startAt && endAt) return `${startAt} s/d ${endAt}`;
  if (startAt) return `Mulai ${startAt}`;
  return `Berakhir ${endAt}`;
}

export const PromotionManagementTab: React.FC<PromotionManagementTabProps> = ({
  promos,
  products,
  categories,
  snapshots,
  tenantId,
  canEditPromos = true,
  canDeletePromos = true,
  onToast,
  onRequestDelete,
}) => {
  const effectiveTenantId = resolveTenantId(tenantId);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [detailPromo, setDetailPromo] = useState<Promo | null>(null);
  const [editingPromo, setEditingPromo] = useState<Promo | null>(null);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [submitAttempted, setSubmitAttempted] = useState(false);

  // Form Fields (Phase 2)
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [promoType, setPromoType] = useState<PromoType>('PAIR_PRICING');
  const [groupingMode, setGroupingMode] = useState<PromoGroupingMode>('SHARED_MIX_MATCH');
  const [promoPriceStr, setPromoPriceStr] = useState('1500');
  const [minQtyStr, setMinQtyStr] = useState('2');
  const [discountType, setDiscountType] = useState<'PERCENTAGE' | 'FIXED_AMOUNT'>('FIXED_AMOUNT');
  const [discountValueStr, setDiscountValueStr] = useState('2000');
  const [selectedProductIds, setSelectedProductIds] = useState<string[]>([]);
  const [startAt, setStartAt] = useState('');
  const [endAt, setEndAt] = useState('');
  const [isActive, setIsActive] = useState(true);
  const [priorityStr, setPriorityStr] = useState('10');
  const [conflictPolicy, setConflictPolicy] = useState<PromoConflictPolicy>('HIGHEST_PRIORITY');

  const productMap = useMemo(() => new Map(products.map((p) => [p.id, p])), [products]);

  const activeOverrideWinnersMap = useMemo(() => {
    const map = new Map<string, Promo[]>();
    const activePromos = sortPromosDeterministically(
      promos.filter((p) => isPromoEligibleNow(p, effectiveTenantId))
    );
    const effectiveIdsByPromo = new Map<string, Set<string>>();
    for (const p of activePromos) {
      effectiveIdsByPromo.set(p.id, new Set(resolvePromoEffectiveProductIds(p, products)));
    }
    for (let i = 0; i < activePromos.length; i += 1) {
      const candidate = activePromos[i];
      const candIds = effectiveIdsByPromo.get(candidate.id) || new Set<string>();
      if (candIds.size === 0) continue;
      const winners: Promo[] = [];
      for (let j = 0; j < i; j += 1) {
        const earlier = activePromos[j];
        if (
          !periodsOverlap(
            candidate.startAt,
            candidate.endAt,
            earlier.startAt,
            earlier.endAt
          )
        ) {
          continue;
        }
        const earlierIds = effectiveIdsByPromo.get(earlier.id);
        if (!earlierIds) continue;
        const hasOverlap = Array.from(candIds).some((pid) => earlierIds.has(pid));
        if (hasOverlap) {
          winners.push(earlier);
        }
      }
      if (winners.length > 0) {
        map.set(candidate.id, winners);
      }
    }
    return map;
  }, [promos, products, effectiveTenantId]);

  const sampleNormalPrice = useMemo(() => {
    for (const pid of selectedProductIds) {
      const prod = productMap.get(pid);
      if (prod && prod.price > 0) return prod.price;
    }
    return 2000;
  }, [selectedProductIds, productMap]);

  const promoUsageMap = useMemo(() => {
    const map = new Map<string, { count: number; totalDiscount: number }>();
    for (const snap of snapshots) {
      const prev = map.get(snap.promotionId) || { count: 0, totalDiscount: 0 };
      map.set(snap.promotionId, {
        count: prev.count + 1,
        totalDiscount: prev.totalDiscount + (Number(snap.discountAmount) || 0),
      });
    }
    return map;
  }, [snapshots]);

  const validation = useMemo(() => {
    const parsedPrice = promoPriceStr.trim() === '' ? Number.NaN : Number(promoPriceStr);
    const parsedMinQty = minQtyStr.trim() === '' ? 2 : Number(minQtyStr);
    const parsedDiscVal =
      discountValueStr.trim() === '' ? Number.NaN : Number(discountValueStr);
    return validatePromoConfig(
      {
        id: editingPromo?.id,
        tenantId: editingPromo?.tenantId || effectiveTenantId,
        name,
        description,
        type: promoType,
        groupingMode,
        minTotalQuantity: promoType === 'PAIR_PRICING' ? 2 : parsedMinQty,
        promoPricePerItem: promoType === 'BUNDLE_DISCOUNT' ? undefined : parsedPrice,
        discountType: promoType === 'BUNDLE_DISCOUNT' ? discountType : undefined,
        discountValue: promoType === 'BUNDLE_DISCOUNT' ? parsedDiscVal : undefined,
        eligibleProductIds: selectedProductIds,
        startAt: startAt || undefined,
        endAt: endAt || undefined,
        isActive,
        priority: Math.max(1, Number(priorityStr) || 10),
        conflictPolicy,
      },
      promos,
      products,
      effectiveTenantId
    );
  }, [
    editingPromo,
    effectiveTenantId,
    name,
    description,
    promoType,
    groupingMode,
    promoPriceStr,
    minQtyStr,
    discountType,
    discountValueStr,
    selectedProductIds,
    startAt,
    endAt,
    isActive,
    priorityStr,
    conflictPolicy,
    promos,
    products,
  ]);

  const openCreateForm = () => {
    setEditingPromo(null);
    setName('');
    setDescription('');
    setPromoType('PAIR_PRICING');
    setGroupingMode('SHARED_MIX_MATCH');
    setPromoPriceStr('1500');
    setMinQtyStr('2');
    setDiscountType('FIXED_AMOUNT');
    setDiscountValueStr('2000');
    setSelectedProductIds([]);
    setStartAt('');
    setEndAt('');
    setIsActive(true);
    setPriorityStr('10');
    setConflictPolicy('HIGHEST_PRIORITY');
    setShowAdvanced(false);
    setSubmitAttempted(false);
    setIsFormOpen(true);
  };

  const openEditForm = (promo: Promo) => {
    const normalizedType: PromoType =
      promo.type === 'BUNDLE_DISCOUNT' ? 'BUNDLE_DISCOUNT' : 'PAIR_PRICING';
    setEditingPromo(promo);
    setName(promo.name);
    setDescription(promo.description || '');
    setPromoType(normalizedType);
    setGroupingMode(promo.groupingMode || 'SHARED_MIX_MATCH');
    setPromoPriceStr(String(promo.promoPricePerItem ?? 1500));
    setMinQtyStr(
      normalizedType === 'PAIR_PRICING'
        ? '2'
        : String(promo.minTotalQuantity ?? 2)
    );
    setDiscountType(promo.discountType || 'FIXED_AMOUNT');
    setDiscountValueStr(String(promo.discountValue ?? 2000));
    setSelectedProductIds(getInitialPromoProductIds(promo, products));
    setStartAt(promo.startAt || '');
    setEndAt(promo.endAt || '');
    setIsActive(promo.isActive);
    setPriorityStr(String(promo.priority ?? 10));
    setConflictPolicy(promo.conflictPolicy || 'HIGHEST_PRIORITY');
    setShowAdvanced(false);
    setSubmitAttempted(false);
    setIsFormOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitAttempted(true);
    if (!validation.isValid) return;

    const preservedCategoryIds =
      editingPromo?.eligibleCategoryIds &&
      editingPromo.eligibleCategoryIds.length > 0 &&
      (!editingPromo.eligibleProductIds || editingPromo.eligibleProductIds.length === 0)
        ? (() => {
            const catProdIds = products
              .filter(
                (p) =>
                  p.isActive && editingPromo.eligibleCategoryIds!.includes(p.categoryId)
              )
              .map((p) => p.id);
            const matchesExactCategory =
              catProdIds.length === validation.normalizedProductIds.length &&
              catProdIds.every((id) => validation.normalizedProductIds.includes(id));
            return matchesExactCategory ? editingPromo.eligibleCategoryIds : [];
          })()
        : [];

    const effectiveMinQty =
      promoType === 'PAIR_PRICING'
        ? 2
        : Math.max(2, Math.round(Number(minQtyStr) || 2));

    try {
      setIsSaving(true);
      await FirestoreService.savePromo({
        id: editingPromo?.id,
        tenantId: editingPromo?.tenantId || effectiveTenantId,
        name: name.trim(),
        description: description.trim(),
        type: promoType,
        groupingMode,
        isActive,
        minTotalQuantity: effectiveMinQty,
        promoPricePerItem:
          promoType === 'BUNDLE_DISCOUNT'
            ? undefined
            : Math.max(0, Math.round(Number(promoPriceStr))),
        discountType: promoType === 'BUNDLE_DISCOUNT' ? discountType : undefined,
        discountValue:
          promoType === 'BUNDLE_DISCOUNT'
            ? Math.max(1, Math.round(Number(discountValueStr)))
            : undefined,
        eligibleProductIds:
          preservedCategoryIds.length > 0 ? [] : validation.normalizedProductIds,
        eligibleCategoryIds: preservedCategoryIds,
        startAt: startAt.trim() || undefined,
        endAt: endAt.trim() || undefined,
        priority: Math.max(1, Math.min(1000, Math.round(Number(priorityStr) || 10))),
        conflictPolicy,
        createdAt: editingPromo?.createdAt,
      });

      setIsFormOpen(false);
      onToast(
        editingPromo
          ? `Promo "${name.trim()}" diperbarui.`
          : `Promo "${name.trim()}" ditambahkan.`
      );
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Gagal menyimpan promo.';
      onToast(msg);
    } finally {
      setIsSaving(false);
    }
  };

  const handleToggleActive = async (promo: Promo) => {
    if (!canEditPromos) return;
    try {
      await FirestoreService.savePromo({
        ...promo,
        tenantId: promo.tenantId || effectiveTenantId,
        isActive: !promo.isActive,
      });
      onToast(
        `Promo "${promo.name}" ${!promo.isActive ? 'diaktifkan' : 'dinonaktifkan'}.`
      );
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Gagal memperbarui status promo.';
      onToast(msg);
    }
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-heading text-xl sm:text-2xl font-extrabold text-[#F5F5F7]">
            Manajemen Promo
          </h2>
          <p className="text-xs text-[#9A9AA6]">
            Kelola aturan Pair Pricing &amp; Mix &amp; Match per item tanpa mengubah harga normal katalog.
          </p>
        </div>
        {canEditPromos && (
          <button
            type="button"
            onClick={openCreateForm}
            className="clay-button-primary px-4 py-2.5 text-xs flex items-center gap-2 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Buat Promo</span>
          </button>
        )}
      </div>

      {/* Promotion List */}
      {promos.length === 0 ? (
        <div className="clay-card rounded-2xl p-10 text-center space-y-2">
          <Tag className="w-8 h-8 text-[#787885] mx-auto" />
          <p className="text-sm font-bold text-[#D1D1DA]">Belum ada promo</p>
          <p className="text-xs text-[#787885]">
            Buat promo Pair Pricing atau Mix &amp; Match pertama untuk meningkatkan transaksi.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {promos.map((promo) => {
            const status = getPromoRuntimeStatus(promo);
            const badge = getRuntimeStatusBadge(status);
            const effectiveProductIds = resolvePromoEffectiveProductIds(promo, products);
            const usage = promoUsageMap.get(promo.id);
            const overrideWinners = activeOverrideWinnersMap.get(promo.id) || [];

            return (
              <div
                key={promo.id}
                className="clay-card rounded-2xl p-4 space-y-3 flex flex-col justify-between"
              >
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="px-2 py-0.5 rounded-md bg-[#FF4500]/15 border border-[#FF4500]/30 text-[10px] font-extrabold text-[#FF8A5C]">
                          {formatPromoTypeLabel(promo)}
                        </span>
                        <span className="px-2 py-0.5 rounded-md bg-white/6 text-[10px] font-bold text-[#D1D1DA]">
                          {formatGroupingModeLabel(promo.groupingMode)}
                        </span>
                      </div>
                      <h3 className="font-heading text-sm sm:text-base font-extrabold text-[#F5F5F7] mt-1.5 truncate">
                        {promo.name}
                      </h3>
                      {promo.description && (
                        <p className="text-xs text-[#9A9AA6] line-clamp-2 mt-0.5">
                          {promo.description}
                        </p>
                      )}
                    </div>

                    <button
                      type="button"
                      disabled={!canEditPromos}
                      onClick={() => void handleToggleActive(promo)}
                      aria-label={`Ubah status promo ${promo.name}`}
                      className={`px-2.5 py-1 rounded-full text-[10px] font-extrabold border shrink-0 ${
                        canEditPromos ? 'cursor-pointer' : 'cursor-default opacity-85'
                      } ${badge.classes}`}
                    >
                      {badge.label}
                    </button>
                  </div>

                  <div className="grid grid-cols-3 gap-2 text-[11px] bg-[#141418] rounded-xl p-2.5 border border-white/8">
                    <div>
                      <span className="text-[#787885] block">
                        {promo.type === 'BUNDLE_DISCOUNT' ? 'Diskon Bundle' : 'Harga Promo'}
                      </span>
                      <span className="font-heading font-extrabold text-[#FF5A1F] tabular-nums">
                        {promo.type === 'BUNDLE_DISCOUNT'
                          ? promo.discountType === 'PERCENTAGE'
                            ? `${promo.discountValue || 0}% / ${promo.minTotalQuantity ?? 2} item`
                            : `-Rp ${(promo.discountValue || 0).toLocaleString('id-ID')} / ${promo.minTotalQuantity ?? 2} item`
                          : `Rp ${(promo.promoPricePerItem || 0).toLocaleString('id-ID')}/item`}
                      </span>
                    </div>
                    <div>
                      <span className="text-[#787885] block">Produk Ikut</span>
                      <span className="font-bold text-[#F5F5F7] tabular-nums">
                        {effectiveProductIds.length} produk
                      </span>
                    </div>
                    <div>
                      <span className="text-[#787885] block">Prioritas</span>
                      <span className="font-bold text-[#F5F5F7] tabular-nums">
                        #{promo.priority ?? 10}
                      </span>
                    </div>
                  </div>

                  {overrideWinners.length > 0 && (
                    <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-[11px] text-amber-200 flex items-start gap-2">
                      <AlertTriangle className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
                      <p className="leading-snug">
                        Produk bentrok dengan promo aktif{' '}
                        <span className="font-bold">
                          &ldquo;{overrideWinners[0].name}&rdquo; (#{overrideWinners[0].priority ?? 10})
                        </span>{' '}
                        yang dievaluasi lebih dulu. Nonaktifkan salah satu agar tidak tertimpa.
                      </p>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#9A9AA6]">
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5 text-[#787885]" />
                      <span>{formatPeriodText(promo.startAt, promo.endAt)}</span>
                    </span>
                    {usage && usage.count > 0 && (
                      <span className="font-bold text-emerald-300 tabular-nums">
                        {usage.count}x dipakai (-Rp {usage.totalDiscount.toLocaleString('id-ID')})
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-end gap-1.5 pt-2.5 border-t border-white/8">
                  <button
                    type="button"
                    onClick={() => setDetailPromo(promo)}
                    aria-label={`Detail promo ${promo.name}`}
                    className="px-2.5 py-1.5 rounded-xl bg-[#1C1C22] border border-white/10 hover:border-white/25 text-xs font-bold text-[#D1D1DA] flex items-center gap-1 cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>Detail</span>
                  </button>
                  {canEditPromos && (
                    <button
                      type="button"
                      onClick={() => openEditForm(promo)}
                      aria-label={`Edit promo ${promo.name}`}
                      className="px-2.5 py-1.5 rounded-xl bg-[#1C1C22] border border-white/10 hover:border-[#FF4500]/50 text-xs font-bold text-[#F5F5F7] flex items-center gap-1 cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5 text-[#FF5A1F]" />
                      <span>Edit</span>
                    </button>
                  )}
                  {canDeletePromos && (
                    <button
                      type="button"
                      onClick={() =>
                        onRequestDelete({
                          title: 'Hapus Promo',
                          message: `Hapus promo "${promo.name}"? Riwayat transaksi lama tetap mempertahankan snapshot diskon yang sudah terjadi.`,
                          onConfirm: async () => {
                            await FirestoreService.deletePromo(promo.id);
                            onToast(`Promo "${promo.name}" dihapus.`);
                          },
                        })
                      }
                      aria-label={`Hapus promo ${promo.name}`}
                      className="p-2 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-300 hover:bg-rose-500/20 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create / Edit Promotion Modal */}
      <Modal
        isOpen={isFormOpen}
        onClose={() => !isSaving && setIsFormOpen(false)}
        title={editingPromo ? 'Edit Promo' : 'Buat Promo Baru'}
        subtitle="Pair Pricing / Mix & Match otomatis per kelipatan 2 pcs"
        maxWidth="max-w-2xl"
      >
        <form onSubmit={handleSave} className="space-y-4 max-h-[78vh] overflow-y-auto pr-1">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="promo-name"
                className="block text-xs font-bold text-[#D1D1DA] mb-1"
              >
                Nama Promo
              </label>
              <input
                id="promo-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Contoh: Mix & Match Rp1.500"
                className="w-full px-3 py-2.5 rounded-xl bg-[#1C1C22] border border-white/10 text-xs text-[#F5F5F7] focus:outline-hidden focus:border-[#FF4500]"
              />
            </div>

            {promoType === 'BUNDLE_DISCOUNT' ? (
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label
                    htmlFor="promo-discount-type"
                    className="block text-xs font-bold text-[#D1D1DA] mb-1"
                  >
                    Tipe Diskon
                  </label>
                  <select
                    id="promo-discount-type"
                    value={discountType}
                    onChange={(e) =>
                      setDiscountType(e.target.value as 'PERCENTAGE' | 'FIXED_AMOUNT')
                    }
                    className="w-full px-2.5 py-2.5 rounded-xl bg-[#1C1C22] border border-white/10 text-xs text-[#F5F5F7] font-semibold"
                  >
                    <option value="FIXED_AMOUNT">Nominal (Rp)</option>
                    <option value="PERCENTAGE">Persen (%)</option>
                  </select>
                </div>
                <div>
                  <label
                    htmlFor="promo-discount-value"
                    className="block text-xs font-bold text-[#D1D1DA] mb-1"
                  >
                    {discountType === 'PERCENTAGE' ? 'Diskon (%)' : 'Potongan (Rp)'}
                  </label>
                  <input
                    id="promo-discount-value"
                    type="number"
                    min={1}
                    max={discountType === 'PERCENTAGE' ? 100 : undefined}
                    step={1}
                    value={discountValueStr}
                    onChange={(e) => setDiscountValueStr(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl bg-[#1C1C22] border border-white/10 text-xs font-bold text-[#FF7847] tabular-nums focus:outline-hidden focus:border-[#FF4500]"
                  />
                </div>
              </div>
            ) : (
              <div>
                <label
                  htmlFor="promo-unit-price"
                  className="block text-xs font-bold text-[#D1D1DA] mb-1"
                >
                  Harga Promo per Item (Rp)
                </label>
                <input
                  id="promo-unit-price"
                  type="number"
                  min={0}
                  step={1}
                  value={promoPriceStr}
                  onChange={(e) => setPromoPriceStr(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl bg-[#1C1C22] border border-white/10 text-xs font-bold text-[#FF7847] tabular-nums focus:outline-hidden focus:border-[#FF4500]"
                />
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="promo-type"
                className="block text-xs font-bold text-[#D1D1DA] mb-1"
              >
                Jenis Promo
              </label>
              <select
                id="promo-type"
                value={promoType}
                onChange={(e) => {
                  const nextType = e.target.value as PromoType;
                  setPromoType(nextType);
                  if (nextType === 'PAIR_PRICING') {
                    setMinQtyStr('2');
                  }
                }}
                className="w-full px-3 py-2.5 rounded-xl bg-[#1C1C22] border border-white/10 text-xs text-[#F5F5F7] font-semibold"
              >
                <option value="PAIR_PRICING">Pair Pricing / Mix &amp; Match (Kelipatan 2 — ke-3 normal)</option>
                <option value="BUNDLE_DISCOUNT">Bundle Diskon</option>
              </select>
              <p className="text-[10px] text-[#9A9AA6] mt-1 leading-snug">
                {promoType === 'PAIR_PRICING'
                  ? 'Kelipatan 2 dapat harga promo; item ke-3 atau sisa ganjil otomatis harga normal (sejenis maupun campur).'
                  : 'Diskon diterapkan per paket kelipatan minimal item.'}
              </p>
            </div>

            {promoType !== 'PAIR_PRICING' ? (
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label
                    htmlFor="promo-min-qty"
                    className="block text-xs font-bold text-[#D1D1DA] mb-1"
                  >
                    Minimal Item
                  </label>
                  <input
                    id="promo-min-qty"
                    type="number"
                    min={2}
                    step={1}
                    value={minQtyStr}
                    onChange={(e) => setMinQtyStr(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl bg-[#1C1C22] border border-white/10 text-xs font-bold text-[#F5F5F7] tabular-nums"
                  />
                </div>
                <div>
                  <label
                    htmlFor="promo-desc"
                    className="block text-xs font-bold text-[#D1D1DA] mb-1"
                  >
                    Deskripsi
                  </label>
                  <input
                    id="promo-desc"
                    type="text"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Catatan singkat"
                    className="w-full px-3 py-2.5 rounded-xl bg-[#1C1C22] border border-white/10 text-xs text-[#F5F5F7]"
                  />
                </div>
              </div>
            ) : (
              <div>
                <label
                  htmlFor="promo-desc"
                  className="block text-xs font-bold text-[#D1D1DA] mb-1"
                >
                  Deskripsi (Opsional)
                </label>
                <input
                  id="promo-desc"
                  type="text"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Catatan singkat promo"
                  className="w-full px-3 py-2.5 rounded-xl bg-[#1C1C22] border border-white/10 text-xs text-[#F5F5F7]"
                />
              </div>
            )}
          </div>

          {/* Grouping Mode Selector (Mode 1 vs Mode 2) */}
          <div className="space-y-1.5">
            <span className="block text-xs font-bold text-[#D1D1DA]">
              Mode Pengelompokan
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                aria-pressed={groupingMode === 'SHARED_MIX_MATCH'}
                onClick={() => setGroupingMode('SHARED_MIX_MATCH')}
                className={`p-3 rounded-2xl border text-left transition-colors cursor-pointer ${
                  groupingMode === 'SHARED_MIX_MATCH'
                    ? 'bg-[#FF4500]/15 border-[#FF4500] text-[#F5F5F7]'
                    : 'bg-[#1C1C22] border-white/10 text-[#9A9AA6] hover:text-[#F5F5F7]'
                }`}
              >
                <div className="flex items-center gap-2 font-extrabold text-xs">
                  <Layers className="w-3.5 h-3.5 text-[#FF5A1F]" />
                  <span>Shared Mix &amp; Match</span>
                </div>
                <p className="text-[11px] text-[#9A9AA6] mt-1">
                  Produk berbeda dalam promo ini dapat digabung (A + B = 2 pcs harga promo).
                </p>
              </button>

              <button
                type="button"
                aria-pressed={groupingMode === 'INDIVIDUAL_PRODUCT'}
                onClick={() => setGroupingMode('INDIVIDUAL_PRODUCT')}
                className={`p-3 rounded-2xl border text-left transition-colors cursor-pointer ${
                  groupingMode === 'INDIVIDUAL_PRODUCT'
                    ? 'bg-[#FF4500]/15 border-[#FF4500] text-[#F5F5F7]'
                    : 'bg-[#1C1C22] border-white/10 text-[#9A9AA6] hover:text-[#F5F5F7]'
                }`}
              >
                <div className="flex items-center gap-2 font-extrabold text-xs">
                  <Tag className="w-3.5 h-3.5 text-[#FF5A1F]" />
                  <span>Individual (Per Produk)</span>
                </div>
                <p className="text-[11px] text-[#9A9AA6] mt-1">
                  Pasangan dihitung terpisah per produk (A 2 pcs promo; A+B tetap normal).
                </p>
              </button>
            </div>
          </div>

          {promoType === 'PAIR_PRICING' && (
            <div className="rounded-2xl bg-[#141418] border border-white/10 p-3 space-y-1.5 text-[11px]">
              {(() => {
                const previewPromo = Math.max(
                  0,
                  Math.round(Number(promoPriceStr) || 0)
                );
                const previewNormal = sampleNormalPrice;
                return (
                  <>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-extrabold text-[#F5F5F7]">
                        Simulasi Skema Harga (Normal Rp{' '}
                        {previewNormal.toLocaleString('id-ID')} &rarr; Promo Rp{' '}
                        {previewPromo.toLocaleString('id-ID')})
                      </span>
                      <span className="text-[10px] font-bold text-emerald-300">
                        {groupingMode === 'SHARED_MIX_MATCH'
                          ? 'Sejenis & Campur'
                          : 'Hanya Sejenis'}
                      </span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1 text-[10px] text-[#D1D1DA] tabular-nums">
                      <span>
                        1 pcs = 1 &times; {previewNormal.toLocaleString('id-ID')} ={' '}
                        <strong className="text-[#F5F5F7]">
                          Rp {previewNormal.toLocaleString('id-ID')}
                        </strong>
                      </span>
                      <span>
                        2 pcs = 2 &times; {previewPromo.toLocaleString('id-ID')} ={' '}
                        <strong className="text-emerald-300">
                          Rp {(2 * previewPromo).toLocaleString('id-ID')}
                        </strong>
                      </span>
                      <span>
                        3 pcs = (2 &times; {previewPromo.toLocaleString('id-ID')}) + (1 &times;{' '}
                        {previewNormal.toLocaleString('id-ID')}) ={' '}
                        <strong className="text-emerald-300">
                          Rp {(2 * previewPromo + previewNormal).toLocaleString('id-ID')}
                        </strong>
                      </span>
                      <span>
                        4 pcs = 4 &times; {previewPromo.toLocaleString('id-ID')} ={' '}
                        <strong className="text-emerald-300">
                          Rp {(4 * previewPromo).toLocaleString('id-ID')}
                        </strong>
                      </span>
                      <span className="sm:col-span-2">
                        5 pcs = (4 &times; {previewPromo.toLocaleString('id-ID')}) + (1 &times;{' '}
                        {previewNormal.toLocaleString('id-ID')}) ={' '}
                        <strong className="text-emerald-300">
                          Rp {(4 * previewPromo + previewNormal).toLocaleString('id-ID')}
                        </strong>
                      </span>
                    </div>
                  </>
                );
              })()}
            </div>
          )}

          {/* Dates & Active Toggle */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 items-end">
            <div>
              <label
                htmlFor="promo-start-at"
                className="block text-[11px] font-bold text-[#D1D1DA] mb-1"
              >
                Tanggal Mulai (Opsional)
              </label>
              <input
                id="promo-start-at"
                type="date"
                value={startAt}
                onChange={(e) => setStartAt(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[#1C1C22] border border-white/10 text-xs text-[#F5F5F7]"
              />
            </div>

            <div>
              <label
                htmlFor="promo-end-at"
                className="block text-[11px] font-bold text-[#D1D1DA] mb-1"
              >
                Tanggal Berakhir (Opsional)
              </label>
              <input
                id="promo-end-at"
                type="date"
                value={endAt}
                onChange={(e) => setEndAt(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[#1C1C22] border border-white/10 text-xs text-[#F5F5F7]"
              />
            </div>

            <label className="px-3 py-2 rounded-xl bg-[#1C1C22] border border-white/10 flex items-center justify-between text-xs font-bold cursor-pointer h-[38px]">
              <span>Status Aktif</span>
              <input
                type="checkbox"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
                className="accent-[#FF4500]"
              />
            </label>
          </div>

          {/* Product Selector (Phase 3) */}
          <PromoProductSelector
            products={products}
            categories={categories}
            existingPromos={promos}
            editingPromoId={editingPromo?.id}
            selectedProductIds={selectedProductIds}
            onChange={setSelectedProductIds}
            promoStartAt={startAt || undefined}
            promoEndAt={endAt || undefined}
          />

          {/* Collapsible Advanced Settings (Phase 9 Priority & Conflict) */}
          <div className="rounded-2xl bg-[#16161B] border border-white/10 overflow-hidden">
            <button
              type="button"
              onClick={() => setShowAdvanced((v) => !v)}
              className="w-full px-3.5 py-2.5 flex items-center justify-between text-xs font-bold text-[#D1D1DA] hover:text-white cursor-pointer"
            >
              <span className="flex items-center gap-2">
                <ShieldAlert className="w-3.5 h-3.5 text-[#FF5A1F]" />
                <span>Pengaturan Lanjutan (Prioritas &amp; Konflik)</span>
              </span>
              {showAdvanced ? (
                <ChevronUp className="w-4 h-4" />
              ) : (
                <ChevronDown className="w-4 h-4" />
              )}
            </button>

            {showAdvanced && (
              <div className="px-3.5 pb-3.5 pt-1 border-t border-white/8 grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="promo-priority"
                    className="block text-[11px] font-bold text-[#D1D1DA] mb-1"
                  >
                    Prioritas (1 = Tertinggi)
                  </label>
                  <input
                    id="promo-priority"
                    type="number"
                    min={1}
                    max={1000}
                    value={priorityStr}
                    onChange={(e) => setPriorityStr(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-[#1C1C22] border border-white/10 text-xs text-[#F5F5F7] tabular-nums"
                  />
                </div>
                <div>
                  <label
                    htmlFor="promo-conflict-policy"
                    className="block text-[11px] font-bold text-[#D1D1DA] mb-1"
                  >
                    Aturan Konflik Produk
                  </label>
                  <select
                    id="promo-conflict-policy"
                    value={conflictPolicy}
                    onChange={(e) =>
                      setConflictPolicy(e.target.value as PromoConflictPolicy)
                    }
                    className="w-full px-3 py-2 rounded-xl bg-[#1C1C22] border border-white/10 text-xs text-[#F5F5F7] font-semibold"
                  >
                    <option value="HIGHEST_PRIORITY">
                      Prioritas Tertinggi Menang (Tidak Stack)
                    </option>
                    <option value="EXCLUSIVE">
                      Eksklusif (Tolak Jika Bentrok Produk)
                    </option>
                  </select>
                </div>
              </div>
            )}
          </div>

          {/* Conflict Warning Banner (when non-exclusive conflict exists) */}
          {validation.conflicts.length > 0 && conflictPolicy !== 'EXCLUSIVE' && (
            <div className="p-3 rounded-xl bg-amber-500/12 border border-amber-500/35 text-xs text-amber-200 flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold">Produk tumpang tindih dengan promo aktif lain:</p>
                <p className="text-[11px] text-amber-200/85 mt-0.5">
                  {validation.conflicts
                    .map(
                      (c) =>
                        `${c.promoName} (${c.conflictingProductIds.length} produk, prioritas #${c.priority})`
                    )
                    .join(' · ')}
                  . Saat checkout hanya 1 promo prioritas tertinggi yang diterapkan.
                </p>
              </div>
            </div>
          )}

          {/* Validation Errors */}
          {submitAttempted && validation.errors.length > 0 && (
            <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/35 text-xs text-rose-200 space-y-1">
              {validation.errors.map((errMsg, idx) => (
                <div key={idx} className="flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                  <span>{errMsg}</span>
                </div>
              ))}
            </div>
          )}

          <div className="pt-2 flex gap-2.5">
            <button
              type="button"
              disabled={isSaving}
              onClick={() => setIsFormOpen(false)}
              className="clay-button-secondary py-2.5 px-4 text-xs cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="flex-1 clay-button-primary py-2.5 px-4 text-xs cursor-pointer"
            >
              {isSaving ? 'Menyimpan...' : editingPromo ? 'Simpan Perubahan' : 'Simpan Promo'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Promotion Detail Modal */}
      <Modal
        isOpen={Boolean(detailPromo)}
        onClose={() => setDetailPromo(null)}
        title={detailPromo?.name || 'Detail Promo'}
        subtitle={detailPromo ? formatPromoTypeLabel(detailPromo) : undefined}
        maxWidth="max-w-lg"
      >
        {detailPromo && (
          <div className="space-y-4 max-h-[75vh] overflow-y-auto pr-1 text-xs">
            <div className="grid grid-cols-2 gap-2.5">
              <div className="p-3 rounded-xl bg-[#1C1C22] border border-white/8">
                <span className="text-[#9A9AA6] block text-[11px]">
                  {detailPromo.type === 'BUNDLE_DISCOUNT' ? 'Diskon Bundle' : 'Harga Promo'}
                </span>
                <span className="font-heading text-sm font-black text-[#FF5A1F] tabular-nums">
                  {detailPromo.type === 'BUNDLE_DISCOUNT'
                    ? detailPromo.discountType === 'PERCENTAGE'
                      ? `${detailPromo.discountValue || 0}% (min ${detailPromo.minTotalQuantity ?? 2} item)`
                      : `-Rp ${(detailPromo.discountValue || 0).toLocaleString('id-ID')} / ${detailPromo.minTotalQuantity ?? 2} item`
                    : `Rp ${(detailPromo.promoPricePerItem || 0).toLocaleString('id-ID')}/item`}
                </span>
              </div>
              <div className="p-3 rounded-xl bg-[#1C1C22] border border-white/8">
                <span className="text-[#9A9AA6] block text-[11px]">Mode</span>
                <span className="font-bold text-[#F5F5F7]">
                  {formatGroupingModeLabel(detailPromo.groupingMode)}
                </span>
              </div>
              <div className="p-3 rounded-xl bg-[#1C1C22] border border-white/8">
                <span className="text-[#9A9AA6] block text-[11px]">Periode</span>
                <span className="font-bold text-[#F5F5F7]">
                  {formatPeriodText(detailPromo.startAt, detailPromo.endAt)}
                </span>
              </div>
              <div className="p-3 rounded-xl bg-[#1C1C22] border border-white/8">
                <span className="text-[#9A9AA6] block text-[11px]">Prioritas &amp; Konflik</span>
                <span className="font-bold text-[#F5F5F7]">
                  #{detailPromo.priority ?? 10} ·{' '}
                  {detailPromo.conflictPolicy === 'EXCLUSIVE'
                    ? 'Eksklusif'
                    : 'Prioritas Tertinggi'}
                </span>
              </div>
            </div>

            <div className="space-y-2">
              <h4 className="font-bold text-[#F5F5F7]">
                Daftar Produk Promo (
                {resolvePromoEffectiveProductIds(detailPromo, products).length})
              </h4>
              <div className="max-h-52 overflow-y-auto rounded-xl border border-white/8 divide-y divide-white/6 bg-[#141418]">
                {resolvePromoEffectiveProductIds(detailPromo, products).map((pid) => {
                  const p = productMap.get(pid);
                  if (!p) return null;
                  const normalPrice = p.price;
                  const promoPrice = detailPromo.promoPricePerItem || 0;
                  const savingPerPair = Math.max(0, (normalPrice - promoPrice) * 2);
                  return (
                    <div
                      key={pid}
                      className="flex items-center justify-between px-3 py-2 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="font-bold text-[#F5F5F7] truncate">{p.name}</p>
                        {p.sku && (
                          <p className="text-[10px] font-mono text-[#787885]">{p.sku}</p>
                        )}
                      </div>
                      <div className="text-right tabular-nums shrink-0">
                        <p className="font-bold text-[#F5F5F7]">
                          Normal Rp {normalPrice.toLocaleString('id-ID')}
                        </p>
                        {detailPromo.type !== 'BUNDLE_DISCOUNT' && savingPerPair > 0 && (
                          <p className="text-[10px] text-emerald-300">
                            Hemat Rp {savingPerPair.toLocaleString('id-ID')}/pasang
                          </p>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  const target = detailPromo;
                  setDetailPromo(null);
                  openEditForm(target);
                }}
                className="clay-button-primary py-2.5 px-4 text-xs cursor-pointer"
              >
                Edit Promo
              </button>
              <button
                type="button"
                onClick={() => setDetailPromo(null)}
                className="clay-button-secondary py-2.5 px-4 text-xs cursor-pointer"
              >
                Tutup
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

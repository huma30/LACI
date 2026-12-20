import React, { useEffect, useMemo, useState } from 'react';
import { AlertCircle, Check, Minus, Plus } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { LACI_BRAND_LOGO } from '../../data/seedData';
import {
  getAllocatedModifierQuantities,
  getAllocatedProductQuantities,
  getEffectiveCategoryModifierGroupId,
  isPortionEnabledCategory,
} from '../../services/portionService';
import { PricingEngine } from '../../services/pricingEngine';
import {
  CartItem,
  Category,
  ModifierGroup,
  ModifierItem,
  Product,
  Promo,
  SelectedModifier,
} from '../../types';
import { Modal } from '../common/Modal';

interface ProductModifierModalProps {
  product: Product | null;
  modifierGroups: ModifierGroup[];
  categories?: Category[];
  cartItems?: CartItem[];
  promos?: Promo[];
  isOpen: boolean;
  onClose: () => void;
  onAddToCart: (
    product: Product,
    quantity: number,
    selectedModifiers: SelectedModifier[],
    notes?: string
  ) => void;
}

export const ProductModifierModal: React.FC<ProductModifierModalProps> = ({
  product,
  modifierGroups,
  categories,
  cartItems = [],
  isOpen,
  onClose,
  onAddToCart,
}) => {
  const shouldReduceMotion = useReducedMotion();
  const [cachedProduct, setCachedProduct] = useState<Product | null>(product);
  const [quantity, setQuantity] = useState<number>(1);
  const [selectedModifiers, setSelectedModifiers] = useState<SelectedModifier[]>([]);
  const [notes, setNotes] = useState<string>('');
  const [validationError, setValidationError] = useState<string | null>(null);

  useEffect(() => {
    if (product) setCachedProduct(product);
  }, [product]);

  useEffect(() => {
    if (isOpen && product) {
      setQuantity(1);
      setSelectedModifiers([]);
      setNotes('');
      setValidationError(null);
    }
  }, [isOpen, product?.id]);

  const activeProduct = product || cachedProduct;
  const category = categories?.find((c) => c.id === activeProduct?.categoryId);
  const isBatchCategory = isPortionEnabledCategory(category, modifierGroups);
  const effectiveBatchGroupId = getEffectiveCategoryModifierGroupId(category);

  const relevantGroups = useMemo(() => {
    if (!activeProduct) return [];
    return modifierGroups.filter((g) => {
      if (!activeProduct.modifierGroupIds?.includes(g.id) || !g.isActive) return false;
      if (isBatchCategory && g.id === effectiveBatchGroupId) return false;
      return true;
    });
  }, [activeProduct, modifierGroups, isBatchCategory, effectiveBatchGroupId]);

  const unitPrice = useMemo(() => {
    if (!activeProduct) return 0;
    return PricingEngine.calculateUnitPrice(activeProduct, quantity);
  }, [activeProduct, quantity]);

  const modifiersPrice = useMemo(
    () => PricingEngine.calculateModifiersPrice(selectedModifiers),
    [selectedModifiers]
  );

  const totalCalculated = (unitPrice + modifiersPrice) * quantity;

  const allocatedProductMap = useMemo(
    () => getAllocatedProductQuantities(cartItems),
    [cartItems]
  );

  const allocatedModifierMap = useMemo(
    () => getAllocatedModifierQuantities(cartItems),
    [cartItems]
  );

  const remainingProductStock = useMemo(() => {
    if (!activeProduct || activeProduct.stockEnabled !== true) return Infinity;
    const totalStock = Math.max(0, Math.floor(Number(activeProduct.stock) || 0));
    const alreadyAllocated = allocatedProductMap[activeProduct.id] || 0;
    return Math.max(0, totalStock - alreadyAllocated);
  }, [activeProduct, allocatedProductMap]);

  const handleToggleModifier = (group: ModifierGroup, item: ModifierItem) => {
    setValidationError(null);
    const isAvail = item.isAvailable !== false && item.status !== 'SOLD_OUT';
    if (!isAvail) {
      setValidationError(`Opsi "${item.name}" saat ini sedang habis.`);
      return;
    }

    const existingIndex = selectedModifiers.findIndex(
      (m) => m.groupId === group.id && m.item.id === item.id
    );

    if (existingIndex > -1) {
      setSelectedModifiers((prev) =>
        prev.filter((m) => !(m.groupId === group.id && m.item.id === item.id))
      );
      return;
    }

    const currentInGroup = selectedModifiers.filter((m) => m.groupId === group.id);
    if (group.maxSelection === 1) {
      setSelectedModifiers((prev) => [
        ...prev.filter((m) => m.groupId !== group.id),
        { groupId: group.id, groupName: group.name, item },
      ]);
      return;
    }

    if (currentInGroup.length >= group.maxSelection) {
      setValidationError(`Maksimal ${group.maxSelection} pilihan untuk "${group.name}".`);
      return;
    }

    setSelectedModifiers((prev) => [
      ...prev,
      { groupId: group.id, groupName: group.name, item },
    ]);
  };

  const handleConfirm = () => {
    if (!activeProduct) return;

    if (activeProduct.stockEnabled === true && quantity > remainingProductStock) {
      setValidationError(
        remainingProductStock <= 0
          ? `Stok "${activeProduct.name}" sudah habis atau terpakai penuh di keranjang.`
          : `Stok "${activeProduct.name}" tersisa ${remainingProductStock} pcs lagi.`
      );
      return;
    }

    const soldOutItem = selectedModifiers.find((m) => {
      const isStockControlled = m.item.stockEnabled === true;
      const totalStock = Math.max(0, Math.floor(Number(m.item.stock) || 0));
      const alreadyAllocated = allocatedModifierMap[`${m.groupId}:${m.item.id}`] || 0;
      const remainingMod = Math.max(0, totalStock - alreadyAllocated);
      const isOutOfStock = isStockControlled && remainingMod < quantity;
      return m.item.isAvailable === false || m.item.status === 'SOLD_OUT' || isOutOfStock;
    });

    if (soldOutItem) {
      setValidationError(
        `Opsi "${soldOutItem.item.name}" stoknya tidak mencukupi untuk ${quantity} porsi.`
      );
      return;
    }

    for (const group of relevantGroups) {
      const selectedInGroup = selectedModifiers.filter((m) => m.groupId === group.id);
      if (group.isRequired && selectedInGroup.length < group.minSelection) {
        setValidationError(
          `Mohon pilih minimal ${group.minSelection} opsi pada "${group.name}".`
        );
        return;
      }
    }

    onAddToCart(activeProduct, quantity, selectedModifiers, notes);
    setQuantity(1);
    setSelectedModifiers([]);
    setNotes('');
    setValidationError(null);
    onClose();
  };

  return (
    <Modal isOpen={isOpen && !!product} onClose={onClose} maxWidth="max-w-md" floating>
      {activeProduct && (
        <div className="flex flex-col max-h-[82vh]">
          <motion.div
            initial={shouldReduceMotion ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
            className="flex gap-3 pb-3 border-b border-white/10"
          >
            <img
              src={activeProduct.imageUrl || LACI_BRAND_LOGO}
              alt={activeProduct.name || 'Produk LACI'}
              onError={(e) => {
                (e.target as HTMLImageElement).src = LACI_BRAND_LOGO;
              }}
              className="w-20 h-20 rounded-2xl object-cover shadow-sm shrink-0 bg-[#1C1C22]"
            />
            <div className="flex-1 min-w-0">
              <h3 className="font-heading font-extrabold text-base sm:text-lg text-[#F5F5F7] truncate">
                {activeProduct.name}
              </h3>
              <p className="text-xs text-[#9A9AA6] line-clamp-2 mt-0.5">
                {activeProduct.description}
              </p>
              <div className="mt-1.5 flex items-center gap-2 flex-wrap">
                <span className="font-heading font-extrabold text-[#FF5A1F] text-sm tabular-nums">
                  Rp {unitPrice.toLocaleString('id-ID')}
                </span>
                {unitPrice < activeProduct.price && (
                  <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                    Harga Grosir
                  </span>
                )}
                {activeProduct.stockEnabled && (
                  <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-[#1C1C22] border border-white/10 text-[#B4B4BE]">
                    Sisa {remainingProductStock === Infinity ? '-' : remainingProductStock}
                  </span>
                )}
              </div>
            </div>
          </motion.div>

          <div className="flex-1 overflow-y-auto py-3 pr-1 space-y-3.5">
            {activeProduct.wholesaleTiers && activeProduct.wholesaleTiers.length > 0 && (
              <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/25 text-xs space-y-1">
                <p className="font-bold text-amber-200">Harga Grosir Bertingkat:</p>
                <div className="flex flex-wrap gap-1.5">
                  {activeProduct.wholesaleTiers.map((tier, idx) => (
                    <span
                      key={idx}
                      className={`px-2 py-0.5 rounded-md text-[10px] font-bold tabular-nums border ${
                        quantity >= tier.minQty
                          ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-200'
                          : 'bg-[#1C1C22] border-white/10 text-[#9A9AA6]'
                      }`}
                    >
                      Min {tier.minQty}x: Rp {tier.price.toLocaleString('id-ID')}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {relevantGroups.map((group) => (
              <div
                key={group.id}
                className="bg-[#1C1C22]/85 p-3 rounded-2xl border border-white/10 space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h4 className="font-heading font-bold text-xs text-[#F5F5F7]">
                      {group.name}
                    </h4>
                    <p className="text-[10px] text-[#9A9AA6]">
                      {group.maxSelection === 1
                        ? 'Pilih 1 opsi'
                        : `Pilih hingga ${group.maxSelection} opsi`}
                    </p>
                  </div>
                  <span
                    className={`text-[10px] font-extrabold px-2 py-0.5 rounded-md ${
                      group.isRequired
                        ? 'bg-[#FF4500]/15 text-[#FF7847] border border-[#FF4500]/30'
                        : 'bg-white/6 text-[#9A9AA6]'
                    }`}
                  >
                    {group.isRequired ? 'Wajib' : 'Opsional'}
                  </span>
                </div>

                <div className="space-y-1.5">
                  {group.items.map((item) => {
                    const isSelected = selectedModifiers.some(
                      (m) => m.groupId === group.id && m.item.id === item.id
                    );
                    const isStockControlled = item.stockEnabled === true;
                    const totalStock = Math.max(0, Math.floor(Number(item.stock) || 0));
                    const alreadyUsed = allocatedModifierMap[`${group.id}:${item.id}`] || 0;
                    const remainingMod = isStockControlled
                      ? Math.max(0, totalStock - alreadyUsed)
                      : Infinity;
                    const isAvail =
                      item.isAvailable !== false &&
                      item.status !== 'SOLD_OUT' &&
                      (!isStockControlled || remainingMod > 0);

                    return (
                      <button
                        key={item.id}
                        type="button"
                        disabled={!isAvail && !isSelected}
                        onClick={() => handleToggleModifier(group, item)}
                        className={`w-full flex items-center justify-between p-2.5 rounded-xl text-left text-xs transition-colors ${
                          !isAvail && !isSelected
                            ? 'bg-[#141418] border border-white/5 text-[#646470] opacity-60 cursor-not-allowed'
                            : isSelected
                            ? 'bg-[#FF4500]/12 border-2 border-[#FF4500] cursor-pointer'
                            : 'bg-[#141418] border border-white/10 hover:bg-[#22222A] cursor-pointer'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div
                            className={`w-4 h-4 ${
                              group.maxSelection === 1 ? 'rounded-full' : 'rounded-md'
                            } flex items-center justify-center border shrink-0 ${
                              isSelected
                                ? 'bg-[#FF4500] border-[#FF4500] text-white'
                                : 'border-white/25 bg-[#1C1C22]'
                            }`}
                          >
                            <AnimatePresence>
                              {isSelected && (
                                <motion.span
                                  initial={shouldReduceMotion ? false : { scale: 0 }}
                                  animate={{ scale: 1 }}
                                  exit={{ scale: 0 }}
                                >
                                  <Check className="w-3 h-3 stroke-[3]" />
                                </motion.span>
                              )}
                            </AnimatePresence>
                          </div>
                          <span className="font-semibold text-[#F5F5F7] truncate">
                            {item.name}
                          </span>
                        </div>
                        <span className="font-bold text-[#FF5A1F] tabular-nums shrink-0">
                          {item.price > 0 ? `+Rp ${item.price.toLocaleString('id-ID')}` : 'Gratis'}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}

            <div>
              <label
                htmlFor="product-notes-input"
                className="block text-xs font-bold text-[#F5F5F7] mb-1"
              >
                Catatan
              </label>
              <input
                id="product-notes-input"
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Contoh: kuah dipisah"
                className="w-full text-xs px-3 py-2 rounded-xl bg-[#1C1C22] text-[#F5F5F7] placeholder:text-[#787885] border border-white/10 focus:outline-hidden focus:border-[#FF4500]"
              />
            </div>

            {validationError && (
              <div className="p-2.5 bg-rose-500/15 border border-rose-500/35 rounded-xl flex items-center gap-2 text-rose-300 text-xs font-semibold">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{validationError}</span>
              </div>
            )}
          </div>

          <div className="pt-3 mt-2 border-t border-white/10 flex items-center justify-between gap-2.5">
            <div className="flex items-center gap-1.5 bg-[#1C1C22] border border-white/10 rounded-xl p-1 shrink-0">
              <button
                type="button"
                aria-label="Kurangi jumlah item"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                disabled={quantity <= 1}
                className="w-8 h-8 rounded-lg bg-[#25252E] text-[#F5F5F7] flex items-center justify-center disabled:opacity-40 cursor-pointer"
              >
                <Minus className="w-3.5 h-3.5" />
              </button>
              <span className="w-7 text-center text-xs font-extrabold text-[#F5F5F7] tabular-nums">
                {quantity}
              </span>
              <button
                type="button"
                aria-label="Tambah jumlah item"
                onClick={() =>
                  setQuantity((q) =>
                    activeProduct.stockEnabled === true
                      ? Math.min(remainingProductStock, q + 1)
                      : q + 1
                  )
                }
                disabled={
                  activeProduct.stockEnabled === true && quantity >= remainingProductStock
                }
                className="w-8 h-8 rounded-lg bg-[#FF4500] text-white flex items-center justify-center disabled:opacity-40 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>

            <button
              type="button"
              onClick={handleConfirm}
              className="flex-1 clay-button-primary py-3 px-4 text-xs sm:text-sm flex items-center justify-between gap-2 cursor-pointer"
            >
              <span className="font-extrabold">Tambah Pesanan</span>
              <span className="font-extrabold tabular-nums">
                Rp {totalCalculated.toLocaleString('id-ID')}
              </span>
            </button>
          </div>
        </div>
      )}
    </Modal>
  );
};

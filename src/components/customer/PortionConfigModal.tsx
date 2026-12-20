import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Check,
  Flame,
  Minus,
  Plus,
  UtensilsCrossed,
} from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { LACI_BRAND_LOGO } from '../../data/seedData';
import {
  buildPortionConfigForCategory,
  createPortionCartItem,
  getAllocatedModifierQuantities,
  getAllocatedProductQuantities,
} from '../../services/portionService';
import { PricingEngine } from '../../services/pricingEngine';
import {
  CartItem,
  Category,
  ModifierGroup,
  ModifierItem,
  PortionComponent,
  Product,
  Promo,
  SelectedModifier,
} from '../../types';
import { Modal } from '../common/Modal';

interface PortionConfigModalProps {
  isOpen: boolean;
  onClose: () => void;
  category: Category | null;
  products: Product[];
  modifierGroups: ModifierGroup[];
  cartItems: CartItem[];
  promos?: Promo[];
  editingPortion?: CartItem | null;
  editingPortionNumber?: number;
  initialProductId?: string | null;
  onSavePortion: (portionItem: CartItem) => void;
}

export const PortionConfigModal: React.FC<PortionConfigModalProps> = ({
  isOpen,
  onClose,
  category,
  products,
  modifierGroups,
  cartItems,
  promos = [],
  editingPortion,
  editingPortionNumber,
  initialProductId,
  onSavePortion,
}) => {
  const shouldReduceMotion = useReducedMotion();
  const [cachedCategory, setCachedCategory] = useState<Category | null>(category);
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [selectedModifiers, setSelectedModifiers] = useState<SelectedModifier[]>([]);
  const [notes, setNotes] = useState('');
  const [validationError, setValidationError] = useState<string | null>(null);
  const [highlightBumbu, setHighlightBumbu] = useState(false);

  const bumbuSectionRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (category) setCachedCategory(category);
  }, [category]);

  const activeCategory = category || cachedCategory;

  const config = useMemo(() => {
    if (!activeCategory) return null;
    return buildPortionConfigForCategory(activeCategory, products, modifierGroups);
  }, [activeCategory, products, modifierGroups]);

  const allocatedByOtherProducts = useMemo(
    () => getAllocatedProductQuantities(cartItems, editingPortion?.cartItemId),
    [cartItems, editingPortion?.cartItemId]
  );

  const allocatedByOtherModifiers = useMemo(
    () => getAllocatedModifierQuantities(cartItems, editingPortion?.cartItemId),
    [cartItems, editingPortion?.cartItemId]
  );

  useEffect(() => {
    if (!isOpen || !activeCategory) return;

    setValidationError(null);
    setHighlightBumbu(false);

    if (editingPortion?.portion) {
      const nextQty: Record<string, number> = {};
      for (const comp of editingPortion.portion.components) {
        nextQty[comp.productId] = comp.quantity;
      }
      setQuantities(nextQty);
      setSelectedModifiers(editingPortion.portion.modifiers || []);
      setNotes(editingPortion.portion.notes || '');
    } else {
      const nextQty: Record<string, number> = {};
      if (initialProductId) {
        const target = products.find((p) => p.id === initialProductId);
        if (target && target.isAvailable) {
          const used = allocatedByOtherProducts[target.id] || 0;
          const totalStock =
            target.stockEnabled === true
              ? Math.max(0, Math.floor(Number(target.stock) || 0))
              : Infinity;
          if (totalStock - used > 0) {
            nextQty[target.id] = 1;
          }
        }
      }
      setQuantities(nextQty);
      setSelectedModifiers([]);
      setNotes('');
    }
  }, [isOpen, activeCategory?.id, editingPortion?.cartItemId, initialProductId]);

  const draftComponents = useMemo<PortionComponent[]>(() => {
    if (!config) return [];
    const list: PortionComponent[] = [];
    for (const prod of config.products) {
      const qty = quantities[prod.id] || 0;
      if (qty > 0) {
        const unitPrice = PricingEngine.calculateUnitPrice(prod, qty);
        list.push({
          productId: prod.id,
          productName: prod.name,
          categoryId: prod.categoryId,
          quantity: qty,
          unitPrice,
          subtotal: unitPrice * qty,
          imageUrl: prod.imageUrl,
        });
      }
    }
    return list;
  }, [config, quantities]);

  const totalPcs = useMemo(
    () => draftComponents.reduce((sum, c) => sum + c.quantity, 0),
    [draftComponents]
  );

  const itemsSubtotal = useMemo(
    () => draftComponents.reduce((sum, c) => sum + c.subtotal, 0),
    [draftComponents]
  );

  const modifiersSubtotal = useMemo(
    () => PricingEngine.calculateModifiersPrice(selectedModifiers),
    [selectedModifiers]
  );

  const portionSubtotal = itemsSubtotal + modifiersSubtotal;

  const relevantMixMatchProgress = useMemo(() => {
    if (!config || promos.length === 0) return [];
    const catPromoIds = new Set(
      config.products
        .map((p) => PricingEngine.getProductMixMatchPromo(p, promos)?.id)
        .filter(Boolean)
    );
    if (catPromoIds.size === 0) return [];

    const draftCartItem: CartItem = {
      cartItemId: editingPortion?.cartItemId || 'draft_portion_preview',
      productId: 'draft_portion',
      productName: 'Draft Porsi',
      categoryId: config.category.id,
      basePrice: portionSubtotal,
      unitPrice: portionSubtotal,
      quantity: 1,
      selectedModifiers,
      modifiersPrice: modifiersSubtotal,
      subtotal: portionSubtotal,
      isPortion: true,
      portion: {
        portionId: 'draft_portion',
        portionName: 'Draft',
        categoryId: config.category.id,
        categoryName: config.category.name,
        components: draftComponents,
        modifiers: selectedModifiers,
        totalPieces: totalPcs,
        itemsSubtotal,
        modifiersSubtotal,
        portionTotal: portionSubtotal,
      },
    };

    const otherItems = cartItems.filter((i) => i.cartItemId !== editingPortion?.cartItemId);
    const merged = draftComponents.length > 0 ? [...otherItems, draftCartItem] : otherItems;

    return PricingEngine.getMixMatchProgress(merged, promos).filter((p) =>
      catPromoIds.has(p.promo.id)
    );
  }, [
    config,
    promos,
    draftComponents,
    selectedModifiers,
    totalPcs,
    itemsSubtotal,
    modifiersSubtotal,
    portionSubtotal,
    cartItems,
    editingPortion?.cartItemId,
  ]);

  const portionMixMatchSavings = useMemo(() => {
    if (!config || promos.length === 0 || draftComponents.length === 0) return 0;
    const otherItems = cartItems.filter((i) => i.cartItemId !== editingPortion?.cartItemId);
    const draftCartItem: CartItem = {
      cartItemId: editingPortion?.cartItemId || 'draft_portion_preview',
      productId: 'draft_portion',
      productName: 'Draft Porsi',
      categoryId: config.category.id,
      basePrice: portionSubtotal,
      unitPrice: portionSubtotal,
      quantity: 1,
      selectedModifiers,
      modifiersPrice: modifiersSubtotal,
      subtotal: portionSubtotal,
      isPortion: true,
      portion: {
        portionId: 'draft_portion',
        portionName: 'Draft',
        categoryId: config.category.id,
        categoryName: config.category.name,
        components: draftComponents,
        modifiers: selectedModifiers,
        totalPieces: totalPcs,
        itemsSubtotal,
        modifiersSubtotal,
        portionTotal: portionSubtotal,
      },
    };
    const baseDiscount = PricingEngine.calculateMixMatchDiscount(otherItems, promos).totalDiscount;
    const mergedDiscount = PricingEngine.calculateMixMatchDiscount(
      [...otherItems, draftCartItem],
      promos
    ).totalDiscount;
    return Math.max(0, mergedDiscount - baseDiscount);
  }, [
    config,
    promos,
    draftComponents,
    cartItems,
    editingPortion?.cartItemId,
    portionSubtotal,
    selectedModifiers,
    modifiersSubtotal,
    totalPcs,
    itemsSubtotal,
  ]);

  const effectivePortionTotal = Math.max(0, portionSubtotal - portionMixMatchSavings);

  const bumbuStatus = useMemo(() => {
    const hasModifierSections = Boolean(config?.bumbuGroup || (config?.extraGroups.length || 0) > 0);
    const selectedCount = selectedModifiers.length;
    const bumbuCount = config?.bumbuGroup
      ? selectedModifiers.filter((m) => m.groupId === config.bumbuGroup?.id).length
      : 0;
    const needsRequiredBumbu = Boolean(
      config?.bumbuGroup && config.bumbuRequired && bumbuCount < (config.bumbuMin || 1)
    );
    return { hasModifierSections, selectedCount, needsRequiredBumbu };
  }, [config, selectedModifiers]);

  const handleAdjustProductQty = (prod: Product, delta: number) => {
    setValidationError(null);
    const curr = quantities[prod.id] || 0;
    const next = Math.max(0, curr + delta);

    if (delta > 0 && prod.stockEnabled === true) {
      const totalStock = Math.max(0, Math.floor(Number(prod.stock) || 0));
      const used = allocatedByOtherProducts[prod.id] || 0;
      const maxAllowed = Math.max(0, totalStock - used);
      if (next > maxAllowed) {
        setValidationError(`Stok "${prod.name}" hanya tersisa ${maxAllowed} pcs.`);
        return;
      }
    }

    setQuantities((prev) => ({ ...prev, [prod.id]: next }));
  };

  const handleToggleModifier = (
    group: ModifierGroup,
    item: ModifierItem,
    effectiveMax: number
  ) => {
    setValidationError(null);
    const isAvail = item.isAvailable !== false && item.status !== 'SOLD_OUT';
    if (!isAvail) {
      setValidationError(`Opsi "${item.name}" saat ini sedang habis.`);
      return;
    }

    const exists = selectedModifiers.some(
      (m) => m.groupId === group.id && m.item.id === item.id
    );

    if (exists) {
      setSelectedModifiers((prev) =>
        prev.filter((m) => !(m.groupId === group.id && m.item.id === item.id))
      );
      return;
    }

    const inGroup = selectedModifiers.filter((m) => m.groupId === group.id);
    if (effectiveMax === 1) {
      setSelectedModifiers((prev) => [
        ...prev.filter((m) => m.groupId !== group.id),
        { groupId: group.id, groupName: group.name, item },
      ]);
      return;
    }

    if (effectiveMax > 0 && inGroup.length >= effectiveMax) {
      setValidationError(`Maksimal ${effectiveMax} pilihan pada "${group.name}".`);
      return;
    }

    setSelectedModifiers((prev) => [
      ...prev,
      { groupId: group.id, groupName: group.name, item },
    ]);
  };

  const handleJumpToBumbu = () => {
    if (!bumbuSectionRef.current) return;
    bumbuSectionRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    setHighlightBumbu(true);
    setTimeout(() => setHighlightBumbu(false), 1200);
  };

  const handleConfirm = () => {
    if (!config) return;
    if (draftComponents.length === 0) {
      setValidationError('Pilih minimal 1 item untuk membuat porsi.');
      return;
    }

    if (config.bumbuGroup && config.bumbuRequired) {
      const selectedBumbu = selectedModifiers.filter(
        (m) => m.groupId === config.bumbuGroup?.id
      );
      const minNeed = Math.max(1, config.bumbuMin || 1);
      if (selectedBumbu.length < minNeed) {
        setValidationError(
          `Pilih minimal ${minNeed} opsi pada "${config.bumbuGroup.name}".`
        );
        handleJumpToBumbu();
        return;
      }
    }

    for (const grp of config.extraGroups) {
      if (grp.isRequired) {
        const count = selectedModifiers.filter((m) => m.groupId === grp.id).length;
        const minNeed = Math.max(1, grp.minSelection || 1);
        if (count < minNeed) {
          setValidationError(`Pilih minimal ${minNeed} opsi pada "${grp.name}".`);
          return;
        }
      }
    }

    const builtItem = createPortionCartItem({
      category: config.category,
      components: draftComponents,
      modifiers: selectedModifiers,
      notes,
      existingCartItems: cartItems,
      editingItem: editingPortion,
    });

    onSavePortion(builtItem);
    onClose();
  };

  const renderModifierGroupSection = (
    group: ModifierGroup,
    isRequired: boolean,
    minSel: number,
    maxSel: number,
    idx: number
  ) => {
    const effectiveMax = maxSel || (group.selectionType === 'SINGLE' ? 1 : 5);
    return (
      <motion.div
        key={group.id}
        initial={shouldReduceMotion ? false : { opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2, delay: idx * 0.04 }}
        className="bg-[#1C1C22]/85 p-3 rounded-2xl border border-white/10 space-y-2"
      >
        <div className="flex items-center justify-between gap-2">
          <div>
            <h5 className="font-heading font-bold text-xs text-[#F5F5F7]">
              {group.name}
            </h5>
            <p className="text-[10px] text-[#9A9AA6]">
              {effectiveMax === 1
                ? 'Pilih 1 opsi'
                : `Pilih hingga ${effectiveMax} opsi`}
              {minSel > 0 ? ` (Min ${minSel})` : ''}
            </p>
          </div>
          <span
            className={`text-[10px] font-extrabold px-2 py-0.5 rounded-md ${
              isRequired
                ? 'bg-[#FF4500]/15 text-[#FF7847] border border-[#FF4500]/30'
                : 'bg-white/6 text-[#9A9AA6]'
            }`}
          >
            {isRequired ? 'Wajib' : 'Opsional'}
          </span>
        </div>

        <div className="space-y-1.5">
          {(group.items || []).map((item) => {
            const isSelected = selectedModifiers.some(
              (m) => m.groupId === group.id && m.item.id === item.id
            );
            const isStockControlled = item.stockEnabled === true;
            const totalStock = Math.max(0, Math.floor(Number(item.stock) || 0));
            const usedOthers = allocatedByOtherModifiers[`${group.id}:${item.id}`] || 0;
            const remaining = isStockControlled
              ? Math.max(0, totalStock - usedOthers)
              : Infinity;
            const isOutOfStock = isStockControlled && remaining <= 0;
            const isAvail =
              item.isAvailable !== false && item.status !== 'SOLD_OUT' && !isOutOfStock;

            return (
              <motion.button
                key={item.id}
                type="button"
                disabled={!isAvail && !isSelected}
                onClick={() => handleToggleModifier(group, item, effectiveMax)}
                whileHover={
                  (isAvail || isSelected) && !shouldReduceMotion ? { y: -1 } : undefined
                }
                whileTap={
                  (isAvail || isSelected) && !shouldReduceMotion ? { scale: 0.985 } : undefined
                }
                className={`w-full flex items-center justify-between p-2.5 rounded-xl text-left text-xs transition-colors ${
                  !isAvail && !isSelected
                    ? 'bg-[#141418] border border-white/5 text-[#646470] opacity-60 cursor-not-allowed'
                    : isSelected
                    ? 'bg-[#FF4500]/12 border-2 border-[#FF4500] shadow-xs cursor-pointer'
                    : 'bg-[#141418] border border-white/10 hover:bg-[#22222A] cursor-pointer'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div
                    className={`w-4 h-4 ${
                      effectiveMax === 1 ? 'rounded-full' : 'rounded-md'
                    } flex items-center justify-center border shrink-0 transition-colors ${
                      !isAvail && !isSelected
                        ? 'border-white/15 bg-white/5 text-white/30'
                        : isSelected
                        ? 'bg-[#FF4500] border-[#FF4500] text-white'
                        : 'border-white/25 bg-[#1C1C22]'
                    }`}
                  >
                    <AnimatePresence>
                      {isSelected && (
                        <motion.span
                          initial={shouldReduceMotion ? false : { scale: 0, opacity: 0 }}
                          animate={{ scale: 1, opacity: 1 }}
                          exit={{ scale: 0, opacity: 0 }}
                          transition={{ type: 'spring', stiffness: 500, damping: 24 }}
                          className="flex items-center justify-center"
                        >
                          <Check className="w-3 h-3 stroke-[3]" />
                        </motion.span>
                      )}
                    </AnimatePresence>
                  </div>
                  <span
                    className={`font-semibold truncate ${
                      !isAvail && !isSelected ? 'text-[#646470] line-through' : 'text-[#F5F5F7]'
                    }`}
                  >
                    {item.name}
                  </span>
                  {isStockControlled && (
                    <span
                      className={`text-[10px] font-bold px-1.5 py-0.5 rounded-md shrink-0 ${
                        remaining > 0
                          ? 'bg-amber-500/15 text-amber-300'
                          : 'bg-rose-500/15 text-rose-300'
                      }`}
                    >
                      {remaining > 0 ? `Sisa ${remaining}` : 'Stok Habis'}
                    </span>
                  )}
                </div>
                <span
                  className={`font-bold shrink-0 tabular-nums ${
                    !isAvail && !isSelected ? 'text-[#646470]' : 'text-[#FF5A1F]'
                  }`}
                >
                  {item.price > 0 ? `+Rp ${item.price.toLocaleString('id-ID')}` : 'Gratis'}
                </span>
              </motion.button>
            );
          })}
        </div>
      </motion.div>
    );
  };

  const modalTitle = editingPortion
    ? `Edit Porsi ${String(editingPortionNumber || 1).padStart(2, '0')} — ${activeCategory?.name || 'Menu'}`
    : `Atur Porsi — ${activeCategory?.name || 'Menu'}`;

  return (
    <Modal
      isOpen={isOpen && !!activeCategory}
      onClose={onClose}
      title={modalTitle}
      maxWidth="max-w-lg"
      floating
      zIndexClass="z-[60]"
    >
      {config && (
        <div className="flex flex-col max-h-[78vh]">
          <div className="flex-1 overflow-y-auto pr-1 space-y-4">
            <div className="bg-[#1C1C22]/85 p-3 rounded-2xl border border-white/10 space-y-2.5">
              <div className="flex items-center justify-between">
                <h5 className="font-heading font-bold text-xs text-[#F5F5F7] flex items-center gap-1.5">
                  <UtensilsCrossed className="w-3.5 h-3.5 text-[#FF4500]" />
                  <span>Isi Porsi</span>
                </h5>
                <span className="text-[11px] font-bold text-[#FF7847] bg-[#FF4500]/12 border border-[#FF4500]/25 px-2 py-0.5 rounded-full tabular-nums">
                  {totalPcs} item dipilih
                </span>
              </div>

              <div className="space-y-2">
                {config.products.map((prod) => {
                  const qty = quantities[prod.id] || 0;
                  const unitPrice = PricingEngine.calculateUnitPrice(prod, Math.max(1, qty));
                  const isStockControlled = prod.stockEnabled === true;
                  const totalStock = Math.max(0, Math.floor(Number(prod.stock) || 0));
                  const usedOthers = allocatedByOtherProducts[prod.id] || 0;
                  const remaining = isStockControlled
                    ? Math.max(0, totalStock - usedOthers)
                    : Infinity;
                  const isUnavailable = !prod.isAvailable || (isStockControlled && remaining <= 0);
                  const canIncrement = prod.isAvailable && (!isStockControlled || qty < remaining);

                  return (
                    <div
                      key={prod.id}
                      className={`p-2.5 rounded-xl border flex items-center justify-between gap-2.5 transition-colors ${
                        qty > 0
                          ? 'bg-[#FF4500]/10 border-[#FF4500]/60'
                          : isUnavailable
                          ? 'bg-[#141418] border-white/5 opacity-60'
                          : 'bg-[#141418] border-white/10'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <img
                          src={prod.imageUrl || LACI_BRAND_LOGO}
                          alt={prod.name}
                          onError={(e) => {
                            (e.target as HTMLImageElement).src = LACI_BRAND_LOGO;
                          }}
                          className="w-11 h-11 rounded-lg object-cover shrink-0 bg-[#1C1C22]"
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="text-xs font-bold text-[#F5F5F7] truncate">
                              {prod.name}
                            </span>
                            {isStockControlled && (
                              <span
                                className={`text-[10px] font-bold px-1.5 py-0.5 rounded-md ${
                                  remaining > 0
                                    ? 'bg-emerald-500/15 text-emerald-300'
                                    : 'bg-rose-500/15 text-rose-300'
                                }`}
                              >
                                {remaining > 0 ? `Sisa ${remaining}` : 'Habis'}
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-1.5 text-[11px] mt-0.5">
                            <span className="font-bold text-[#FF7847] tabular-nums">
                              Rp {unitPrice.toLocaleString('id-ID')}
                            </span>
                            {unitPrice < prod.price && (
                              <span className="text-[10px] text-emerald-300 font-semibold">
                                (Grosir)
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 bg-[#1C1C22] border border-white/10 rounded-xl p-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleAdjustProductQty(prod, -1)}
                          disabled={qty <= 0}
                          aria-label={`Kurangi ${prod.name}`}
                          className="w-7 h-7 rounded-lg bg-[#25252E] flex items-center justify-center text-[#F5F5F7] disabled:opacity-35 hover:bg-[#2F2F3B] active:scale-95 transition-all cursor-pointer"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="w-6 text-center text-xs font-extrabold text-[#F5F5F7] tabular-nums">
                          {qty}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleAdjustProductQty(prod, 1)}
                          disabled={!canIncrement}
                          aria-label={`Tambah ${prod.name}`}
                          className="w-7 h-7 rounded-lg bg-[#FF4500] hover:bg-[#FF5A1F] flex items-center justify-center text-white disabled:opacity-35 disabled:bg-[#25252E] active:scale-95 transition-all cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {bumbuStatus.hasModifierSections && (
              <div
                ref={bumbuSectionRef}
                id="portion-bumbu-section"
                className={`scroll-mt-2 space-y-4 rounded-2xl transition-all duration-300 ${
                  highlightBumbu
                    ? 'ring-2 ring-[#FF4500] shadow-[0_0_24px_rgba(255,69,0,0.28)]'
                    : ''
                }`}
              >
                {config.bumbuGroup &&
                  renderModifierGroupSection(
                    config.bumbuGroup,
                    config.bumbuRequired,
                    config.bumbuMin,
                    config.bumbuMax,
                    0
                  )}

                {config.extraGroups.map((grp, idx) =>
                  renderModifierGroupSection(
                    grp,
                    grp.isRequired,
                    grp.minSelection || (grp.isRequired ? 1 : 0),
                    grp.maxSelection,
                    idx + 1
                  )
                )}
              </div>
            )}

            <div className="pt-0.5">
              <label
                htmlFor="portion-notes-input"
                className="block text-xs font-bold text-[#F5F5F7] mb-1"
              >
                Catatan
              </label>
              <input
                id="portion-notes-input"
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Contoh: goreng garing, bumbu pisah"
                className="w-full text-xs px-3 py-2 rounded-xl bg-[#1C1C22] text-[#F5F5F7] placeholder:text-[#787885] border border-white/10 focus:outline-hidden focus:ring-2 focus:ring-[#FF4500]/35 focus:border-[#FF4500]"
              />
            </div>

            {validationError && (
              <div className="p-2.5 bg-rose-500/15 border border-rose-500/35 rounded-xl flex items-center gap-2 text-rose-300 text-xs font-semibold">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{validationError}</span>
              </div>
            )}
          </div>

          <div className="pt-3 mt-3 border-t border-white/10 flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={onClose}
              className="py-3 px-2.5 sm:px-3.5 rounded-2xl border border-white/12 text-[#B4B4BE] text-xs font-bold hover:bg-white/5 hover:text-[#F5F5F7] transition-colors shrink-0 cursor-pointer"
            >
              Batal
            </button>

            {bumbuStatus.hasModifierSections && (
              <motion.button
                id="btn-jump-to-bumbu"
                type="button"
                onClick={handleJumpToBumbu}
                whileHover={shouldReduceMotion ? undefined : { y: -1 }}
                whileTap={shouldReduceMotion ? undefined : { scale: 0.97 }}
                title="Langsung ke pilihan bumbu"
                className={`py-3 px-2.5 sm:px-3.5 rounded-2xl border text-xs font-bold flex items-center gap-1.5 shrink-0 whitespace-nowrap transition-colors cursor-pointer ${
                  bumbuStatus.needsRequiredBumbu
                    ? 'bg-[#FF4500]/15 border-[#FF4500]/55 text-[#FF7847] hover:bg-[#FF4500]/25'
                    : bumbuStatus.selectedCount > 0
                    ? 'bg-emerald-500/15 border-emerald-500/45 text-emerald-300 hover:bg-emerald-500/25'
                    : 'bg-[#1C1C22] border-white/15 text-[#F5F5F7] hover:bg-white/8'
                }`}
              >
                <Flame className="w-3.5 h-3.5 shrink-0" />
                <span>Bumbu</span>
                {bumbuStatus.selectedCount > 0 && (
                  <span className="px-1.5 py-0.5 rounded-full text-[10px] font-extrabold bg-black/30 tabular-nums">
                    {bumbuStatus.selectedCount}
                  </span>
                )}
              </motion.button>
            )}

            <motion.button
              id="btn-save-portion"
              type="button"
              onClick={handleConfirm}
              whileHover={shouldReduceMotion ? undefined : { y: -1.5, scale: 1.005 }}
              whileTap={shouldReduceMotion ? undefined : { scale: 0.985 }}
              className="flex-1 min-w-0 clay-button-primary py-3 px-3 sm:px-4 text-[11px] sm:text-sm flex items-center justify-between gap-1.5 cursor-pointer"
            >
              <span className="font-extrabold min-w-0 leading-tight text-left truncate sm:whitespace-normal">
                {editingPortion ? 'Simpan Perubahan' : 'Tambah ke Keranjang'}
              </span>
              <span className="flex items-center gap-1.5 font-extrabold tabular-nums whitespace-nowrap shrink-0">
                {portionMixMatchSavings > 0 && (
                  <span className="text-[10px] opacity-75 line-through font-normal">
                    Rp {portionSubtotal.toLocaleString('id-ID')}
                  </span>
                )}
                <span>Rp {effectivePortionTotal.toLocaleString('id-ID')}</span>
              </span>
            </motion.button>
          </div>
        </div>
      )}
    </Modal>
  );
};

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Clock,
  Edit3,
  LogOut,
  Minus,
  Package,
  PauseCircle,
  Percent,
  Plus,
  Receipt,
  Search,
  ShoppingBag,
  Tag,
  Trash2,
  User,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import { AnimatePresence, motion, stagger, useAnimate } from 'motion/react';
import { LACI_BRAND_LOGO, resolveBrandLogoUrl } from '../../data/seedData';
import { useAuth } from '../../context/AuthContext';
import { soundService } from '../../services/audioNotification';
import { FirestoreService } from '../../services/firestoreService';
import {
  canEditPromos,
  canSeedCatalog,
  getRoleDisplayLabel,
  resolveTenantId,
  shouldInitializeFirestoreData,
} from '../../utils/authHelpers';
import {
  getRemainingStockForProduct,
  isPortionEnabledCategory,
} from '../../services/portionService';
import { PricingEngine } from '../../services/pricingEngine';
import {
  CartItem,
  Category,
  HeldOrder,
  ModifierGroup,
  Order,
  Product,
  Promo,
  SelectedModifier,
  StoreSettings,
} from '../../types';
import { Modal } from '../common/Modal';
import { PortionConfigModal } from '../customer/PortionConfigModal';
import { ProductModifierModal } from '../customer/ProductModifierModal';
import { PosHoldOrdersModal } from './PosHoldOrdersModal';
import { PosPaymentModal } from './PosPaymentModal';
import { ThermalReceiptModal } from './ThermalReceiptModal';
import { formatPaymentLabel, formatServiceLabel } from '../../utils/orderDisplay';

interface PosLayoutProps {
  onOpenAdmin?: () => void;
  onFloatingBottomOffsetChange?: (hasMobileStickyBar: boolean) => void;
}

export const PosLayout: React.FC<PosLayoutProps> = ({
  onOpenAdmin,
  onFloatingBottomOffsetChange,
}) => {
  const {
    currentUser,
    adminProfile,
    tenantId,
    isAuthReady,
    isFirestoreAuthorized,
    signOut,
  } = useAuth();
  const activeTenantId = resolveTenantId(tenantId);

  const [settings, setSettings] = useState<StoreSettings | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [modifierGroups, setModifierGroups] = useState<ModifierGroup[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [promos, setPromos] = useState<Promo[]>([]);
  const [heldOrders, setHeldOrders] = useState<HeldOrder[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);

  // Active Cart State
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [manualDiscount, setManualDiscount] = useState<number>(0);
  const [showDiscountInput, setShowDiscountInput] = useState(false);

  // Catalog Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>('ALL');
  const [mobileView, setMobileView] = useState<'CATALOG' | 'CART'>('CATALOG');
  const [cartHighlight, setCartHighlight] = useState(false);
  const [productGridScope, animateProductGrid] = useAnimate();

  // Modals
  const [selectedProductModal, setSelectedProductModal] = useState<Product | null>(null);
  const [portionModalCategory, setPortionModalCategory] = useState<Category | null>(null);
  const [portionInitialProductId, setPortionInitialProductId] = useState<string | null>(null);
  const [editingPortionItem, setEditingPortionItem] = useState<CartItem | null>(null);
  const [isPaymentOpen, setIsPaymentOpen] = useState(false);
  const [isHoldListOpen, setIsHoldListOpen] = useState(false);
  const [isHoldPromptOpen, setIsHoldPromptOpen] = useState(false);
  const [holdNoteInput, setHoldNoteInput] = useState('');
  const [isOrdersHistoryOpen, setIsOrdersHistoryOpen] = useState(false);
  const [receiptOrder, setReceiptOrder] = useState<Order | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const prevPendingWebCount = useRef<number>(0);
  const migratedLegacyPromoIdsRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    if (!shouldInitializeFirestoreData({ isAuthReady, isFirestoreAuthorized })) {
      return;
    }

    if (canSeedCatalog(adminProfile)) {
      void FirestoreService.initializeSeedDataIfEmpty();
    }

    const unsubs = [
      FirestoreService.subscribeSettings(setSettings),
      FirestoreService.subscribeCategories(setCategories),
      FirestoreService.subscribeModifierGroups(setModifierGroups),
      FirestoreService.subscribeProducts(setProducts),
      FirestoreService.subscribePromos(setPromos),
      FirestoreService.subscribeHeldOrders(setHeldOrders, {
        uid: currentUser?.uid,
        role: adminProfile?.role,
        tenantId: activeTenantId,
      }),
      FirestoreService.subscribeOrders(setOrders),
    ];
    return () => unsubs.forEach((u) => u());
  }, [
    isAuthReady,
    isFirestoreAuthorized,
    currentUser?.uid,
    adminProfile?.role,
    adminProfile?.isActive,
    activeTenantId,
  ]);

  useEffect(() => {
    if (!isFirestoreAuthorized || !canEditPromos(adminProfile) || promos.length === 0) {
      return;
    }
    const legacyPromos = promos.filter(
      (p) =>
        !migratedLegacyPromoIdsRef.current.has(p.id) &&
        (p.type === 'MIX_MATCH' ||
          (p.type === 'PAIR_PRICING' && Number(p.minTotalQuantity) > 2))
    );
    if (legacyPromos.length === 0) return;

    legacyPromos.forEach((p) => {
      migratedLegacyPromoIdsRef.current.add(p.id);
      void FirestoreService.savePromo({
        ...p,
        tenantId: p.tenantId || activeTenantId,
        type: 'PAIR_PRICING',
        groupingMode: p.groupingMode || 'SHARED_MIX_MATCH',
        minTotalQuantity: 2,
      }).catch(() => {
        // Non-blocking cleanup; promotionEngine already enforces Pair Pricing
      });
    });
  }, [isFirestoreAuthorized, adminProfile, promos, activeTenantId]);

  const pendingWebOrders = useMemo(
    () => orders.filter((o) => o.source === 'WEB' && o.status === 'PENDING'),
    [orders]
  );

  useEffect(() => {
    if (pendingWebOrders.length > prevPendingWebCount.current) {
      soundService.playWebOrderAlert();
    }
    prevPendingWebCount.current = pendingWebOrders.length;
  }, [pendingWebOrders.length]);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 2600);
  };

  const activeCategories = useMemo(
    () => categories.filter((c) => c.isActive).sort((a, b) => a.sortOrder - b.sortOrder),
    [categories]
  );

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products.filter((p) => {
      if (!p.isActive) return false;
      if (selectedCategoryId !== 'ALL' && p.categoryId !== selectedCategoryId) return false;
      if (q) {
        const matchName = p.name.toLowerCase().includes(q);
        const matchSku = (p.sku || '').toLowerCase().includes(q);
        return matchName || matchSku;
      }
      return true;
    });
  }, [products, selectedCategoryId, searchQuery]);

  const totals = useMemo(
    () =>
      PricingEngine.calculateCartTotals(cartItems, promos, manualDiscount, undefined, 0, {
        tenantId: activeTenantId,
      }),
    [cartItems, promos, manualDiscount, activeTenantId]
  );

  const totalItemsCount = useMemo(
    () =>
      cartItems.reduce(
        (sum, item) =>
          sum + (item.isPortion && item.portion ? item.portion.totalPieces * item.quantity : item.quantity),
        0
      ),
    [cartItems]
  );

  const portionNumbersMap = useMemo(() => {
    const map: Record<string, number> = {};
    let idx = 1;
    for (const item of cartItems) {
      if (item.isPortion) {
        map[item.cartItemId] = idx;
        idx += 1;
      }
    }
    return map;
  }, [cartItems]);

  useEffect(() => {
    if (onFloatingBottomOffsetChange) {
      onFloatingBottomOffsetChange(mobileView === 'CATALOG' && cartItems.length > 0);
    }
  }, [mobileView, cartItems.length, onFloatingBottomOffsetChange]);

  useEffect(() => {
    const scope = productGridScope.current;
    if (!scope) return;
    const cards = Array.from(scope.querySelectorAll('.pos-stagger-card')).slice(0, 12);
    if (!cards.length) return;
    if (
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }
    void animateProductGrid(
      cards,
      { opacity: [0.55, 1], y: [10, 0] },
      {
        delay: stagger(0.018),
        duration: 0.18,
        ease: [0.16, 1, 0.3, 1],
      }
    );
  }, [selectedCategoryId, searchQuery, filteredProducts.length, animateProductGrid, productGridScope]);

  const handleProductClick = (product: Product) => {
    const cat = categories.find((c) => c.id === product.categoryId);
    if (cat && isPortionEnabledCategory(cat, modifierGroups)) {
      setEditingPortionItem(null);
      setPortionInitialProductId(product.id);
      setPortionModalCategory(cat);
      return;
    }

    const remaining = getRemainingStockForProduct(product, cartItems);
    if (!product.isAvailable || (product.stockEnabled && remaining <= 0)) {
      showToast(`Stok "${product.name}" sedang habis.`);
      return;
    }

    const hasModifiers =
      (product.modifierGroupIds || []).some((gid) =>
        modifierGroups.some((g) => g.id === gid && g.isActive)
      ) ||
      (product.wholesaleTiers && product.wholesaleTiers.length > 0);

    if (hasModifiers) {
      setSelectedProductModal(product);
    } else {
      handleAddSimpleToCart(product, 1, []);
    }
  };

  const handleAddSimpleToCart = (
    product: Product,
    quantity: number,
    selectedModifiers: SelectedModifier[],
    notes?: string
  ) => {
    const modSignature = selectedModifiers
      .map((m) => `${m.groupId}:${m.item.id}`)
      .sort()
      .join('|');
    const cleanNote = notes?.trim() || '';

    setCartItems((prev) => {
      const existingIdx = prev.findIndex(
        (item) =>
          !item.isPortion &&
          item.productId === product.id &&
          (item.notes || '') === cleanNote &&
          item.selectedModifiers
            .map((m) => `${m.groupId}:${m.item.id}`)
            .sort()
            .join('|') === modSignature
      );

      if (existingIdx > -1) {
        const next = [...prev];
        const target = next[existingIdx];
        const newQty = target.quantity + quantity;
        const unitPrice = PricingEngine.calculateUnitPrice(product, newQty);
        const modPrice = PricingEngine.calculateModifiersPrice(target.selectedModifiers);
        next[existingIdx] = {
          ...target,
          quantity: newQty,
          unitPrice,
          modifiersPrice: modPrice,
          subtotal: (unitPrice + modPrice) * newQty,
          wholesaleApplied: unitPrice < product.price,
        };
        return next;
      }

      const unitPrice = PricingEngine.calculateUnitPrice(product, quantity);
      const modifiersPrice = PricingEngine.calculateModifiersPrice(selectedModifiers);
      const newItem: CartItem = {
        cartItemId: `cart_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        productId: product.id,
        productName: product.name,
        categoryId: product.categoryId,
        basePrice: product.price,
        unitPrice,
        quantity,
        selectedModifiers,
        modifiersPrice,
        subtotal: (unitPrice + modifiersPrice) * quantity,
        imageUrl: product.imageUrl,
        notes: cleanNote || undefined,
        wholesaleApplied: unitPrice < product.price,
      };
      return [...prev, newItem];
    });
  };

  const handleSavePortionItem = (portionItem: CartItem) => {
    setCartItems((prev) => {
      const idx = prev.findIndex((i) => i.cartItemId === portionItem.cartItemId);
      if (idx > -1) {
        const copy = [...prev];
        copy[idx] = portionItem;
        return copy;
      }
      return [...prev, portionItem];
    });
    setEditingPortionItem(null);
    setPortionInitialProductId(null);
  };

  const handleAdjustCartItemQty = (cartItem: CartItem, delta: number) => {
    const prod = products.find((p) => p.id === cartItem.productId);
    setCartItems((prev) => {
      const nextQty = cartItem.quantity + delta;
      if (nextQty <= 0) {
        return prev.filter((i) => i.cartItemId !== cartItem.cartItemId);
      }

      if (delta > 0 && !cartItem.isPortion && prod?.stockEnabled) {
        const remaining = getRemainingStockForProduct(prod, prev, cartItem.cartItemId);
        if (nextQty > remaining) {
          showToast(`Stok "${prod.name}" maksimal tersisa ${remaining} pcs.`);
          return prev;
        }
      }

      return prev.map((item) => {
        if (item.cartItemId !== cartItem.cartItemId) return item;
        if (item.isPortion && item.portion) {
          return {
            ...item,
            quantity: nextQty,
            subtotal: item.portion.portionTotal * nextQty,
          };
        }
        const unitPrice = prod
          ? PricingEngine.calculateUnitPrice(prod, nextQty)
          : item.unitPrice;
        return {
          ...item,
          quantity: nextQty,
          unitPrice,
          subtotal: (unitPrice + item.modifiersPrice) * nextQty,
          wholesaleApplied: prod ? unitPrice < prod.price : item.wholesaleApplied,
        };
      });
    });
  };

  const handleRemoveCartItem = (cartItemId: string) => {
    setCartItems((prev) => prev.filter((i) => i.cartItemId !== cartItemId));
  };

  const handleOpenHoldPrompt = () => {
    if (cartItems.length === 0) return;
    setHoldNoteInput(`Meja / Antrian #${heldOrders.length + 1}`);
    setIsHoldPromptOpen(true);
  };

  const handleConfirmHoldCart = async () => {
    if (cartItems.length === 0) return;
    const note = holdNoteInput.trim() || `Pesanan Tertunda #${heldOrders.length + 1}`;
    await FirestoreService.holdOrder({
      tenantId: activeTenantId,
      note,
      items: cartItems,
      total: totals.total,
      heldBy: adminProfile?.name || 'Kasir LACI',
      createdByUid: currentUser?.uid,
    });
    setCartItems([]);
    setManualDiscount(0);
    setIsHoldPromptOpen(false);
    showToast(`Pesanan "${note}" disimpan ke daftar Tertunda.`);
  };

  const handleRecallHeldOrder = async (hold: HeldOrder) => {
    setCartItems(hold.items);
    await FirestoreService.deleteHeldOrder(hold.id);
    setIsHoldListOpen(false);
    setMobileView('CART');
    showToast(`Pesanan "${hold.note}" dipanggil kembali.`);
  };

  const handlePaymentSuccess = (order: Order) => {
    setCartItems([]);
    setManualDiscount(0);
    setShowDiscountInput(false);
    setReceiptOrder(order);
    setMobileView('CATALOG');
  };

  const renderCartPanel = () => (
    <div
      className={`clay-card rounded-3xl p-4 flex flex-col h-full min-h-0 transition-shadow duration-300 ${
        cartHighlight ? 'ring-2 ring-[#FF5A1F]/70 shadow-[0_0_28px_rgba(255,69,0,0.28)]' : ''
      }`}
    >
      {/* Cart Header */}
      <div className="flex items-center justify-between gap-2 pb-3 border-b border-white/10 shrink-0">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setMobileView('CATALOG')}
            aria-label="Kembali ke Menu"
            className="lg:hidden w-11 h-11 floating-pill-btn bg-[#1C1C22] border border-white/12 text-[#F5F5F7] hover:border-[#FF4500]/50 flex items-center justify-center cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4 text-[#FF5A1F]" />
          </button>
          <div className="w-9 h-9 rounded-full bg-[#FF4500]/15 border border-[#FF4500]/35 flex items-center justify-center text-[#FF5A1F]">
            <ShoppingBag className="w-4 h-4" />
          </div>
          <div>
            <h2 className="font-heading text-sm font-extrabold text-[#F5F5F7]">
              Keranjang
            </h2>
            <p className="text-[11px] text-[#9A9AA6] tabular-nums">
              {totalItemsCount} item
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          {heldOrders.length > 0 && (
            <button
              type="button"
              onClick={() => setIsHoldListOpen(true)}
              aria-label={`Panggil pesanan tertunda (${heldOrders.length})`}
              className="px-3 py-1.5 floating-pill-btn bg-[#1C1C22] border border-amber-500/35 hover:border-amber-400 text-amber-300 text-xs font-bold flex items-center gap-1 cursor-pointer"
            >
              <Clock className="w-3.5 h-3.5" />
              <span className="tabular-nums">{heldOrders.length}</span>
            </button>
          )}
          <button
            type="button"
            disabled={cartItems.length === 0}
            onClick={handleOpenHoldPrompt}
            aria-label="Tahan pesanan saat ini"
            className="px-3 py-1.5 floating-pill-btn bg-[#1C1C22] border border-white/12 hover:border-amber-500/40 text-amber-300 text-xs font-bold flex items-center gap-1 disabled:opacity-40 cursor-pointer"
          >
            <PauseCircle className="w-3.5 h-3.5" />
            <span>Hold</span>
          </button>
          <button
            type="button"
            disabled={cartItems.length === 0}
            onClick={() => {
              setCartItems([]);
              setManualDiscount(0);
            }}
            aria-label="Kosongkan keranjang"
            className="w-8 h-8 floating-pill-btn bg-[#1C1C22] border border-white/12 hover:border-rose-500/40 text-rose-300 disabled:opacity-40 flex items-center justify-center cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Cart Items Scroll Area */}
      <div className="flex-1 overflow-y-auto py-3 pr-1 space-y-2.5">
        {cartItems.length === 0 ? (
          <div className="h-full min-h-[220px] flex flex-col items-center justify-center text-center px-4 space-y-2.5">
            <div className="w-12 h-12 rounded-2xl bg-[#1C1C22] border border-white/10 flex items-center justify-center text-[#787885]">
              <ShoppingBag className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-bold text-[#D1D1DA]">Keranjang kosong</p>
              <p className="text-[11px] text-[#787885] mt-0.5">
                Pilih menu untuk mulai transaksi.
              </p>
            </div>
          </div>
        ) : (
          cartItems.map((item) => {
            if (item.isPortion && item.portion) {
              const pNum = portionNumbersMap[item.cartItemId] || 1;
              const catObj = categories.find((c) => c.id === item.categoryId) || null;
              return (
                <div
                  key={item.cartItemId}
                  className="p-3 rounded-2xl bg-[#1C1C22]/90 border border-[#FF4500]/35 space-y-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="px-2 py-0.5 rounded-md bg-[#FF4500] text-white text-[10px] font-extrabold">
                          {item.portion.portionName}
                        </span>
                        <span className="text-xs font-extrabold text-[#F5F5F7]">
                          {item.portion.categoryName}
                        </span>
                      </div>
                      <p className="text-[10px] text-[#9A9AA6] mt-0.5">
                        {item.portion.totalPieces} pcs isi racikan
                      </p>
                    </div>
                    <span className="font-heading text-xs font-extrabold text-[#FF5A1F] tabular-nums">
                      Rp {item.subtotal.toLocaleString('id-ID')}
                    </span>
                  </div>

                  <div className="space-y-1 text-[11px] text-[#D1D1DA] bg-[#141418] p-2 rounded-xl border border-white/6">
                    {item.portion.components.map((comp) => (
                      <div
                        key={comp.productId}
                        className="flex items-center justify-between gap-2"
                      >
                        <span>
                          {comp.quantity}x {comp.productName}
                        </span>
                        <span className="text-[#9A9AA6] tabular-nums">
                          Rp {comp.subtotal.toLocaleString('id-ID')}
                        </span>
                      </div>
                    ))}
                    {item.portion.modifiers.length > 0 && (
                      <div className="pt-1 mt-1 border-t border-white/8 text-[10px] text-amber-300 font-semibold">
                        Bumbu: {item.portion.modifiers.map((m) => m.item.name).join(', ')}
                      </div>
                    )}
                    {item.notes && (
                      <p className="text-[10px] text-[#9A9AA6] italic">
                        Catatan: {item.notes}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-0.5">
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          if (!catObj) return;
                          setEditingPortionItem(item);
                          setPortionInitialProductId(null);
                          setPortionModalCategory(catObj);
                        }}
                        className="px-2.5 py-1 rounded-lg bg-[#141418] border border-white/10 hover:border-[#FF4500]/50 text-[11px] font-bold text-[#F5F5F7] flex items-center gap-1 cursor-pointer"
                      >
                        <Edit3 className="w-3 h-3 text-[#FF5A1F]" />
                        <span>Edit</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (!catObj) return;
                          setEditingPortionItem(null);
                          setPortionInitialProductId(null);
                          setPortionModalCategory(catObj);
                        }}
                        className="px-2.5 py-1 rounded-lg bg-[#FF4500]/12 border border-[#FF4500]/30 text-[11px] font-bold text-[#FF7847] flex items-center gap-1 cursor-pointer"
                      >
                        <Plus className="w-3 h-3" />
                        <span>Tambah Porsi {String(pNum + 1).padStart(2, '0')}</span>
                      </button>
                    </div>
                    <button
                      type="button"
                      aria-label={`Hapus ${item.portion.portionName}`}
                      onClick={() => handleRemoveCartItem(item.cartItemId)}
                      className="p-1.5 rounded-lg bg-rose-500/10 text-rose-300 hover:bg-rose-500/20 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            }

            return (
              <div
                key={item.cartItemId}
                className="p-3 rounded-2xl bg-[#1C1C22]/85 border border-white/10 flex items-start justify-between gap-2.5"
              >
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <h4 className="text-xs font-extrabold text-[#F5F5F7] truncate">
                      {item.productName}
                    </h4>
                    {item.wholesaleApplied && (
                      <span className="px-1.5 py-0.5 rounded-md bg-emerald-500/15 text-emerald-300 text-[9px] font-bold">
                        Grosir
                      </span>
                    )}
                  </div>
                  {item.selectedModifiers.length > 0 && (
                    <p className="text-[10px] text-[#9A9AA6] leading-snug">
                      + {item.selectedModifiers.map((m) => m.item.name).join(', ')}
                    </p>
                  )}
                  {item.notes && (
                    <p className="text-[10px] text-amber-300/90 italic">{item.notes}</p>
                  )}
                  <p className="font-heading text-xs font-extrabold text-[#FF5A1F] tabular-nums">
                    Rp {item.subtotal.toLocaleString('id-ID')}
                  </p>
                </div>

                <div className="flex items-center gap-1 shrink-0 bg-[#141418] border border-white/10 rounded-xl p-1">
                  <button
                    type="button"
                    aria-label={`Kurangi ${item.productName}`}
                    onClick={() => handleAdjustCartItemQty(item, -1)}
                    className="w-7 h-7 rounded-lg bg-[#25252E] text-[#F5F5F7] flex items-center justify-center hover:bg-[#30303B] cursor-pointer"
                  >
                    <Minus className="w-3 h-3" />
                  </button>
                  <span className="w-6 text-center text-xs font-extrabold text-[#F5F5F7] tabular-nums">
                    {item.quantity}
                  </span>
                  <button
                    type="button"
                    aria-label={`Tambah ${item.productName}`}
                    onClick={() => handleAdjustCartItemQty(item, 1)}
                    className="w-7 h-7 rounded-lg bg-[#FF4500] text-white flex items-center justify-center hover:bg-[#FF5A1F] cursor-pointer"
                  >
                    <Plus className="w-3 h-3" />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Totals & Checkout CTA */}
      <div className="pt-3 border-t border-white/10 space-y-2.5">
        {totals.promotionSnapshots.length > 0 && (
          <div
            data-testid="cart-promo-summary"
            className="rounded-2xl bg-emerald-500/10 border border-emerald-500/25 p-2.5 space-y-1.5"
          >
            {totals.promotionSnapshots.map((snap) => {
              const promoPartTotal = snap.promoQuantity * snap.promoUnitPrice;
              const normalPartTotal = Math.max(0, snap.finalAmount - promoPartTotal);
              return (
                <div key={snap.promotionId} className="space-y-1 text-[11px]">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1 font-extrabold text-emerald-300 truncate">
                      <Tag className="w-3 h-3 shrink-0" />
                      <span className="truncate">{snap.promotionName}</span>
                    </span>
                    <span className="font-extrabold text-emerald-300 tabular-nums shrink-0">
                      -Rp {snap.discountAmount.toLocaleString('id-ID')}
                    </span>
                  </div>
                  <p className="text-[10px] text-[#D1D1DA] tabular-nums leading-snug">
                    {snap.promotionType === 'BUNDLE_DISCOUNT' ? (
                      <>
                        Paket promo: {snap.promoQuantity} item = Rp{' '}
                        {snap.finalAmount.toLocaleString('id-ID')}
                        {snap.normalQuantity > 0 ? ` (${snap.normalQuantity} normal)` : ''}
                      </>
                    ) : (
                      <>
                        {snap.promoQuantity} &times; Rp{' '}
                        {snap.promoUnitPrice.toLocaleString('id-ID')} (Rp{' '}
                        {promoPartTotal.toLocaleString('id-ID')})
                        {snap.normalQuantity > 0
                          ? ` + ${snap.normalQuantity} normal (Rp ${normalPartTotal.toLocaleString('id-ID')}) = Rp ${snap.finalAmount.toLocaleString('id-ID')}`
                          : ''}
                      </>
                    )}
                  </p>
                </div>
              );
            })}
          </div>
        )}

        <div className="space-y-1 text-xs">
          <div className="flex justify-between text-[#9A9AA6]">
            <span>Subtotal</span>
            <span className="font-bold text-[#F5F5F7] tabular-nums">
              Rp {totals.subtotal.toLocaleString('id-ID')}
            </span>
          </div>
          {totals.mixMatchDiscount > 0 && (
            <div className="flex justify-between text-emerald-300">
              <span>Potongan Promo</span>
              <span className="font-bold tabular-nums">
                -Rp {totals.mixMatchDiscount.toLocaleString('id-ID')}
              </span>
            </div>
          )}

          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => setShowDiscountInput((v) => !v)}
              className="text-[11px] font-bold text-[#FF7847] flex items-center gap-1 cursor-pointer"
            >
              <Percent className="w-3 h-3" />
              <span>{showDiscountInput ? 'Tutup Diskon Manual' : 'Diskon Manual'}</span>
            </button>
            {manualDiscount > 0 && (
              <span className="text-xs font-bold text-amber-300 tabular-nums">
                -Rp {totals.manualDiscount.toLocaleString('id-ID')}
              </span>
            )}
          </div>

          {showDiscountInput && (
            <div className="flex items-center gap-2 pt-1">
              <input
                type="number"
                min={0}
                value={manualDiscount || ''}
                onChange={(e) => setManualDiscount(Math.max(0, Number(e.target.value) || 0))}
                placeholder="Nominal diskon Rp..."
                className="flex-1 px-2.5 py-1.5 rounded-xl bg-[#1C1C22] border border-white/10 text-xs text-[#F5F5F7] tabular-nums"
              />
              {manualDiscount > 0 && (
                <button
                  type="button"
                  onClick={() => setManualDiscount(0)}
                  className="px-2.5 py-1.5 rounded-xl bg-rose-500/15 text-rose-300 text-[11px] font-bold cursor-pointer"
                >
                  Reset
                </button>
              )}
            </div>
          )}

          <div className="flex justify-between items-center pt-1.5 border-t border-white/10">
            <span className="font-heading text-sm font-extrabold text-[#F5F5F7]">
              Total Tagihan
            </span>
            <span className="font-heading text-xl font-black text-[#FF5A1F] tabular-nums">
              Rp {totals.total.toLocaleString('id-ID')}
            </span>
          </div>
        </div>

        <button
          type="button"
          disabled={cartItems.length === 0}
          onClick={() => setIsPaymentOpen(true)}
          className="w-full clay-button-primary py-3.5 px-4 text-sm flex items-center justify-center gap-2 disabled:opacity-45 cursor-pointer"
        >
          <span>Proses Pembayaran</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="h-dvh overflow-hidden bg-[#0A0A0C] text-[#F5F5F7] flex flex-col">
      {/* Stationary Floating-Pill Top POS Nav Bar */}
      <header className="shrink-0 z-30 px-3 sm:px-5 pt-2.5 sm:pt-3 pb-1">
        <div className="max-w-[1440px] mx-auto rounded-full bg-[#141418]/92 backdrop-blur-xl border border-white/12 px-3 sm:px-4 py-1.5 shadow-[0_14px_34px_-10px_rgba(0,0,0,0.85),inset_0_1px_0_rgba(255,255,255,0.08)] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <div className="w-10 h-10 rounded-full overflow-hidden border border-[#FF4500]/45 shrink-0 bg-[#1C1C22]">
              <img
                src={resolveBrandLogoUrl(settings?.logoUrl)}
                alt="LACI POS"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="min-w-0">
              <h1 className="font-heading text-sm sm:text-base font-extrabold tracking-tight text-[#F5F5F7] truncate">
                {settings?.storeName || 'LACI POS Kasir'}
              </h1>
              <p className="text-[11px] text-[#9A9AA6] truncate">
                {adminProfile?.name || 'Kasir'}
                {adminProfile?.role
                  ? ` · ${getRoleDisplayLabel(adminProfile.role)}`
                  : ''}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              aria-label="Riwayat transaksi dan pesanan web"
              title="Riwayat Pesanan"
              onClick={() => setIsOrdersHistoryOpen(true)}
              className="relative w-11 h-11 floating-pill-btn bg-[#1C1C22] border border-white/12 hover:border-white/30 text-[#D1D1DA] hover:text-white flex items-center justify-center shrink-0 cursor-pointer"
            >
              <Clock className="w-4 h-4" />
              {pendingWebOrders.length > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-amber-500 text-[9px] font-black text-black flex items-center justify-center tabular-nums">
                  {pendingWebOrders.length}
                </span>
              )}
            </button>

            <button
              type="button"
              aria-label="Buka keranjang belanja"
              title="Keranjang Belanja"
              onClick={() => {
                if (typeof window !== 'undefined' && window.innerWidth < 1024) {
                  setMobileView((v) => (v === 'CART' ? 'CATALOG' : 'CART'));
                } else {
                  setCartHighlight(true);
                  window.setTimeout(() => setCartHighlight(false), 650);
                }
              }}
              className={`relative w-11 h-11 floating-pill-btn border flex items-center justify-center shrink-0 cursor-pointer ${
                mobileView === 'CART'
                  ? 'bg-[#FF4500] border-[#FF5A1F] text-white'
                  : 'bg-[#1C1C22] border-white/12 hover:border-[#FF4500]/50 text-[#D1D1DA] hover:text-white'
              }`}
            >
              <ShoppingBag className="w-4 h-4" />
              {totalItemsCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#FF4500] border border-[#101014] text-[9px] font-black text-white flex items-center justify-center tabular-nums">
                  {totalItemsCount}
                </span>
              )}
            </button>

            {onOpenAdmin ? (
              <button
                type="button"
                onClick={onOpenAdmin}
                aria-label="Buka Panel Admin"
                title="Panel Admin"
                className="w-11 h-11 floating-pill-btn bg-[#FF4500]/18 border border-[#FF4500]/45 hover:bg-[#FF4500]/30 text-[#FF7847] hover:text-white flex items-center justify-center shrink-0 cursor-pointer"
              >
                <User className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => void signOut()}
                aria-label="Log Out Kasir"
                title="Log Out"
                className="w-11 h-11 floating-pill-btn bg-rose-500/15 border border-rose-500/35 hover:bg-rose-500/25 text-rose-200 flex items-center justify-center shrink-0 cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </header>

      {toastMsg && (
        <div className="fixed top-20 right-4 z-50 px-4 py-2.5 rounded-full bg-[#1C1C22] border border-[#FF4500]/50 text-xs font-bold text-[#F5F5F7] shadow-2xl">
          {toastMsg}
        </div>
      )}

      {/* Main Split Grid — Header & Toolbar Stay Fixed, Only Product Cards Scroll */}
      <main className="flex-1 min-h-0 max-w-[1440px] w-full mx-auto p-3 sm:p-5 grid grid-cols-1 lg:grid-cols-12 gap-4 overflow-hidden">
        {/* Catalog Pane */}
        <section
          className={`lg:col-span-7 flex flex-col min-h-0 overflow-hidden gap-3 ${
            mobileView === 'CATALOG' ? 'flex' : 'hidden lg:flex'
          }`}
        >
          {/* Stationary Toolbar: Sideways-Expanding Search Pill + Floating Pill Categories */}
          <div className="shrink-0 clay-card rounded-full p-1.5 flex items-center gap-2 overflow-hidden">
            <AnimatePresence mode="popLayout" initial={false}>
              {!isSearchOpen ? (
                <motion.button
                  key="search-icon-btn"
                  layoutId="pos-search-pill"
                  type="button"
                  aria-label="Cari menu"
                  aria-expanded={false}
                  onClick={() => {
                    setIsSearchOpen(true);
                    window.setTimeout(() => searchInputRef.current?.focus(), 80);
                  }}
                  transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                  className={`w-11 h-11 floating-pill-btn border flex items-center justify-center shrink-0 cursor-pointer ${
                    searchQuery
                      ? 'bg-[#FF4500] border-[#FF5A1F] text-white'
                      : 'bg-[#1C1C22] border-white/12 text-[#D1D1DA] hover:border-[#FF4500]/55 hover:text-white'
                  }`}
                >
                  <Search className="w-4 h-4" />
                </motion.button>
              ) : (
                <motion.div
                  key="search-expanded-pill"
                  layoutId="pos-search-pill"
                  initial={{ width: 44, opacity: 0.75 }}
                  animate={{ width: '100%', opacity: 1 }}
                  exit={{ width: 44, opacity: 0.65 }}
                  transition={{ type: 'spring', stiffness: 360, damping: 30 }}
                  className="w-full sm:max-w-[330px] h-11 rounded-full bg-[#1C1C22] border border-[#FF4500]/65 shadow-[0_10px_26px_-6px_rgba(255,69,0,0.4)] flex items-center pl-3.5 pr-1.5 gap-2 shrink-0 origin-left overflow-hidden"
                >
                  <Search className="w-4 h-4 text-[#FF5A1F] shrink-0 pointer-events-none" />
                  <input
                    ref={searchInputRef}
                    type="text"
                    placeholder="Cari menu atau SKU..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="flex-1 min-w-0 bg-transparent text-sm text-[#F5F5F7] placeholder:text-[#6E6E7A] focus:outline-hidden"
                  />
                  <button
                    type="button"
                    aria-label="Hapus dan tutup pencarian"
                    onClick={() => {
                      setSearchQuery('');
                      setIsSearchOpen(false);
                    }}
                    className="w-8 h-8 floating-pill-btn bg-[#141418] border border-white/10 text-[#9A9AA6] hover:text-white flex items-center justify-center shrink-0 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </motion.div>
              )}
            </AnimatePresence>

            <div
              className={`flex-1 min-w-0 items-center gap-2 overflow-x-auto scrollbar-hide py-0.5 ${
                isSearchOpen ? 'hidden sm:flex' : 'flex'
              }`}
            >
              <button
                type="button"
                onClick={() => setSelectedCategoryId('ALL')}
                className={`px-4 py-2 floating-pill-btn text-xs font-bold shrink-0 cursor-pointer ${
                  selectedCategoryId === 'ALL'
                    ? 'bg-[#FF4500] border border-[#FF5A1F] text-white shadow-[0_8px_20px_-6px_rgba(255,69,0,0.55)]'
                    : 'bg-[#1C1C22] border border-white/12 text-[#B4B4BE] hover:text-white hover:border-white/25'
                }`}
              >
                Semua Menu
              </button>

              {activeCategories.map((cat) => {
                const isPortionCat = isPortionEnabledCategory(cat, modifierGroups);
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setSelectedCategoryId(cat.id)}
                    className={`px-4 py-2 floating-pill-btn text-xs font-bold shrink-0 flex items-center gap-1.5 cursor-pointer ${
                      selectedCategoryId === cat.id
                        ? 'bg-[#FF4500] border border-[#FF5A1F] text-white shadow-[0_8px_20px_-6px_rgba(255,69,0,0.55)]'
                        : 'bg-[#1C1C22] border border-white/12 text-[#B4B4BE] hover:text-white hover:border-white/25'
                    }`}
                  >
                    {isPortionCat && <UtensilsCrossed className="w-3 h-3" />}
                    <span>{cat.name}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Independently Scrollable Product Cards Grid */}
          <div
            data-testid="product-scroll-area"
            className="flex-1 min-h-0 overflow-y-auto pr-1 pb-24 lg:pb-2"
          >
            {filteredProducts.length === 0 ? (
              <div className="clay-card rounded-3xl p-10 text-center space-y-2">
                <Package className="w-8 h-8 text-[#787885] mx-auto" />
                <p className="text-sm font-bold text-[#D1D1DA]">Menu Tidak Ditemukan</p>
                <p className="text-xs text-[#787885]">
                  Coba ubah kata kunci pencarian atau pilih kategori lain.
                </p>
              </div>
            ) : (
              <div ref={productGridScope} className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {filteredProducts.map((prod) => {
                  const remaining = getRemainingStockForProduct(prod, cartItems);
                  const isOutOfStock =
                    !prod.isAvailable || (prod.stockEnabled === true && remaining <= 0);
                  const catObj = categories.find((c) => c.id === prod.categoryId);
                  const isPortionProd = isPortionEnabledCategory(catObj, modifierGroups);

                  return (
                    <button
                      key={prod.id}
                      type="button"
                      disabled={isOutOfStock}
                      onClick={() => handleProductClick(prod)}
                      className={`pos-stagger-card clay-card rounded-2xl p-2.5 text-left flex flex-col gap-2 transition-colors ${
                        isOutOfStock
                          ? 'opacity-55 cursor-not-allowed'
                          : 'hover:border-[#FF4500]/55 cursor-pointer'
                      }`}
                    >
                      <div className="relative aspect-square w-full rounded-xl overflow-hidden bg-[#1C1C22]">
                        <img
                          src={resolveBrandLogoUrl(prod.imageUrl)}
                          alt={prod.name}
                          onError={(e) => {
                            (e.target as HTMLImageElement).src = LACI_BRAND_LOGO;
                          }}
                          className="w-full h-full object-cover"
                        />
                        {isPortionProd && (
                          <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded-md bg-black/75 border border-[#FF4500]/50 text-[#FF7847] text-[9px] font-extrabold flex items-center gap-1">
                            <UtensilsCrossed className="w-2.5 h-2.5" />
                            Porsi
                          </span>
                        )}
                        {prod.stockEnabled && (
                          <span
                            className={`absolute bottom-1.5 right-1.5 px-1.5 py-0.5 rounded-md text-[9px] font-extrabold tabular-nums ${
                              remaining > 0
                                ? 'bg-black/75 text-emerald-300 border border-emerald-500/30'
                                : 'bg-rose-600 text-white'
                            }`}
                          >
                            {remaining > 0 ? `Sisa ${remaining}` : 'Habis'}
                          </span>
                        )}
                      </div>

                      <div className="flex-1 flex flex-col justify-between gap-1.5">
                        <h3 className="font-heading text-xs sm:text-sm font-extrabold text-[#F5F5F7] line-clamp-2 leading-snug">
                          {prod.name}
                        </h3>

                        <div className="flex items-center justify-between">
                          <span className="font-heading text-xs sm:text-sm font-black text-[#FF5A1F] tabular-nums">
                            Rp {prod.price.toLocaleString('id-ID')}
                          </span>
                          {prod.sku && (
                            <span className="text-[9px] text-[#787885] font-mono hidden sm:inline">
                              {prod.sku}
                            </span>
                          )}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </section>

        {/* Cart Pane */}
        <aside
          className={`lg:col-span-5 min-h-0 overflow-hidden ${
            mobileView === 'CART' ? 'flex flex-col' : 'hidden lg:flex lg:flex-col'
          }`}
        >
          {renderCartPanel()}
        </aside>
      </main>

      {/* Mobile Floating Bottom Cart Pill with Spring Transition */}
      <AnimatePresence>
        {mobileView === 'CATALOG' && cartItems.length > 0 && (
          <motion.div
            key="floating-bottom-cart"
            data-testid="mobile-floating-cart-bar"
            initial={{ opacity: 0, y: 36, scale: 0.92 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 32, scale: 0.92 }}
            transition={{ type: 'spring', stiffness: 420, damping: 28, mass: 0.8 }}
            className="lg:hidden fixed bottom-3.5 inset-x-3 z-30 pointer-events-none flex justify-center"
          >
            <motion.button
              type="button"
              whileTap={{ scale: 0.97 }}
              onClick={() => setMobileView('CART')}
              aria-label={`Lihat Pesanan ${totalItemsCount} item Rp ${totals.total.toLocaleString('id-ID')}`}
              className="pointer-events-auto w-full max-w-md rounded-full bg-gradient-to-r from-[#FF4500] to-[#FF5A1F] border border-[#FF8A5C]/45 text-white py-2.5 px-4 text-xs flex items-center justify-between shadow-[0_18px_38px_-8px_rgba(255,69,0,0.6),0_12px_26px_-6px_rgba(0,0,0,0.85),inset_0_1px_0_rgba(255,255,255,0.28)] cursor-pointer"
            >
              <span className="flex items-center gap-2.5 font-extrabold min-w-0">
                <span className="w-7 h-7 rounded-full bg-black/20 flex items-center justify-center shrink-0">
                  <ShoppingBag className="w-3.5 h-3.5" />
                </span>
                <span className="truncate">Lihat Pesanan ({totalItemsCount} item)</span>
              </span>
              <span className="font-heading text-sm font-black tabular-nums shrink-0 pl-2">
                Rp {totals.total.toLocaleString('id-ID')}
              </span>
            </motion.button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Modals */}
      <ProductModifierModal
        isOpen={Boolean(selectedProductModal)}
        product={selectedProductModal}
        modifierGroups={modifierGroups}
        categories={categories}
        cartItems={cartItems}
        promos={promos}
        onClose={() => setSelectedProductModal(null)}
        onAddToCart={handleAddSimpleToCart}
      />

      <PortionConfigModal
        isOpen={Boolean(portionModalCategory)}
        category={portionModalCategory}
        products={products}
        modifierGroups={modifierGroups}
        cartItems={cartItems}
        promos={promos}
        editingPortion={editingPortionItem}
        editingPortionNumber={
          editingPortionItem ? portionNumbersMap[editingPortionItem.cartItemId] : undefined
        }
        initialProductId={portionInitialProductId}
        onClose={() => {
          setPortionModalCategory(null);
          setEditingPortionItem(null);
          setPortionInitialProductId(null);
        }}
        onSavePortion={handleSavePortionItem}
      />

      <PosHoldOrdersModal
        isOpen={isHoldListOpen}
        onClose={() => setIsHoldListOpen(false)}
        heldOrders={heldOrders}
        onRecallOrder={handleRecallHeldOrder}
        onDeleteHold={(id) => void FirestoreService.deleteHeldOrder(id)}
      />

      <Modal
        isOpen={isHoldPromptOpen}
        onClose={() => setIsHoldPromptOpen(false)}
        title="Simpan Pesanan"
        maxWidth="max-w-sm"
      >
        <div className="space-y-3">
          <input
            type="text"
            value={holdNoteInput}
            onChange={(e) => setHoldNoteInput(e.target.value)}
            placeholder="Nama meja / pelanggan"
            className="w-full px-3.5 py-2.5 rounded-xl bg-[#1C1C22] border border-white/10 text-sm text-[#F5F5F7] focus:outline-hidden focus:border-[#FF4500]"
          />
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setIsHoldPromptOpen(false)}
              className="clay-button-secondary py-2.5 px-4 text-xs cursor-pointer"
            >
              Batal
            </button>
            <button
              type="button"
              onClick={() => void handleConfirmHoldCart()}
              className="flex-1 clay-button-primary py-2.5 px-4 text-xs cursor-pointer"
            >
              Simpan
            </button>
          </div>
        </div>
      </Modal>

      <Modal
        isOpen={isOrdersHistoryOpen}
        onClose={() => setIsOrdersHistoryOpen(false)}
        title="Riwayat Transaksi"
        maxWidth="max-w-md"
      >
        <div className="space-y-2 max-h-[65vh] overflow-y-auto pr-1">
          {orders.length === 0 ? (
            <p className="text-xs text-[#9A9AA6] text-center py-8">
              Belum ada transaksi.
            </p>
          ) : (
            orders.slice(0, 20).map((ord) => (
              <div
                key={ord.id}
                className="p-3 rounded-2xl bg-[#1C1C22] border border-white/10 flex items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="font-heading text-xs font-extrabold text-[#F5F5F7]">
                      {ord.orderNumber}
                    </span>
                    <span className="px-1.5 py-0.5 rounded-md bg-emerald-500/15 text-emerald-300 text-[9px] font-bold">
                      {formatPaymentLabel(ord.paymentMethod)}
                    </span>
                  </div>
                  <p className="text-[11px] text-[#9A9AA6] truncate tabular-nums">
                    {ord.customer?.name} · {formatServiceLabel(ord.serviceType)} · Rp {ord.total.toLocaleString('id-ID')}
                  </p>
                  {ord.serviceType === 'DELIVERY' && ord.customer?.address && (
                    <p className="text-[10px] text-[#D1D1DA] truncate mt-0.5">
                      {ord.customer.address}
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setIsOrdersHistoryOpen(false);
                    setReceiptOrder(ord);
                  }}
                  className="px-2.5 py-1.5 rounded-xl bg-[#FF4500]/15 border border-[#FF4500]/35 text-[#FF7847] text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                >
                  <Receipt className="w-3.5 h-3.5" />
                  <span>Struk</span>
                </button>
              </div>
            ))
          )}
        </div>
      </Modal>

      <PosPaymentModal
        isOpen={isPaymentOpen}
        onClose={() => setIsPaymentOpen(false)}
        items={cartItems}
        products={products}
        modifierGroups={modifierGroups}
        promos={promos}
        subtotal={totals.subtotal}
        mixMatchDiscount={totals.mixMatchDiscount}
        manualDiscount={totals.manualDiscount}
        total={totals.total}
        cashierUid={currentUser?.uid}
        cashierName={adminProfile?.name || 'Kasir LACI'}
        tenantId={activeTenantId}
        settings={settings}
        onUpdateCartItems={setCartItems}
        onPaymentSuccess={handlePaymentSuccess}
      />

      <ThermalReceiptModal
        isOpen={Boolean(receiptOrder)}
        onClose={() => setReceiptOrder(null)}
        order={receiptOrder}
        settings={settings}
      />
    </div>
  );
};

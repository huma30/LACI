# Blueprint Rebuild Modul POS Kasir (Arsitektur, Fitur, Desain UI/UX, Logic & Full Script)

Dokumen ini berisi spesifikasi teknis lengkap untuk membangun ulang modul **POS Kasir** persis seperti yang ada pada repositori `huma30/HF-E` sebelum dihapus dari aplikasi e-commerce saat ini.

> **Checklist Rebuild Cepat:**
> 1. Buat komponen `PosLayout.tsx`, `PosPaymentModal.tsx`, dan `PosHoldOrdersModal.tsx` di `src/components/pos/`.
> 2. Pasang routing `/pos` & `ViewMode = 'POS'` di `src/App.tsx` + tombol akses di `AdminLayout.tsx` / `Navbar.tsx`.
> 3. Hubungkan ke service yang sudah tersedia (`PricingEngine`, `FirestoreService`, `PrinterService`, `ReceiptService`, `soundService`, `ThermalReceiptModal`).

---

## 1. Arsitektur & Alur Sistem POS Kasir

### 1.1. Hirarki Komponen & File Terkait
- `src/App.tsx` — Mengatur `ViewMode = 'STOREFRONT' | 'POS' | 'ADMIN' | 'ADMIN_LOGIN'`, deteksi URL (`/pos`, `#pos`, `?portal=pos`), serta auth guard `handleOpenStaffPortal('POS')`.
- `src/components/admin/AdminLayout.tsx` — Menyediakan tombol pintas **Buka Kasir** di header mobile & **`Buka Kasir POS (Offline)`** di sidebar.
- `src/components/common/Navbar.tsx` — Menyediakan switcher (`Etalase Web` | `POS Kasir` | `Admin`) untuk staff terautentikasi (`SUPER_ADMIN`, `ADMIN`, `MANAGER`, `CASHIER`).
- `src/components/pos/PosLayout.tsx` *(Dihapus)* — Shell utama kasir (Header, Katalog Kiri, Struk Kanan, Hold/Recall state, integrasi `PricingEngine`).
- `src/components/pos/PosPaymentModal.tsx` *(Dihapus)* — Modal transaksi akhir (Identitas, Tipe Layanan, Member Lookup WA + Tukar Poin, Cash/QRIS/Transfer, Split Payment, simpan order ke Firestore).
- `src/components/pos/PosHoldOrdersModal.tsx` *(Dihapus)* — Modal daftar pesanan parkir (*Hold*) untuk di-*Recall*.
- `src/components/pos/ThermalReceiptModal.tsx` *(Masih ada)* — Preview gambar/teks struk 58mm/80mm, cetak Bluetooth ESC/POS + Auto-Cut, Browser/USB Print, Unduh PNG, & Share WhatsApp.
- `src/services/pricingEngine.ts` *(Masih ada)* — Harga grosir (`calculateUnitPrice`), harga modifier, diskon Mix & Match otomatis (`calculateMixMatchDiscounts`), & validasi pembayaran tunai (`validateCashPayment`).
- `src/services/audioNotification.ts` *(Masih ada)* — Efek suara mesin kasir (`soundService.playSuccessRegister()`).
- `src/services/firestoreService.ts` *(Masih ada)* — `createOrder()`, `findCustomerByWhatsapp()`, `redeemPointsDiscount()`, `subscribeToOrders()`.

### 1.2. Alur Data & Transaksi
1. Staff membuka `/pos` atau klik **Buka Kasir** → `App.tsx` memeriksa `adminProfile`/`isAuthenticated` → masuk `PosLayout`.
2. Kasir memilih item di grid kiri (`posCart` terpisah dari `CartContext` milik pelanggan storefront):
   - Kategori `batchModifierEnabled` → buka `BatchModifierModal` *(atau `PortionConfigModal` jika ingin pakai arsitektur porsi terbaru)*.
   - Produk dengan `modifierGroupIds` → buka `ProductModifierModal`.
   - Produk biasa → langsung masuk `posCart` (1-tap add).
3. `PosLayout` menghitung real-time:
   - `subtotal = sum(item.lineTotal)` (otomatis menghitung tier grosir via `PricingEngine.calculateUnitPrice`)
   - `mixMatchDiscount = PricingEngine.calculateMixMatchDiscounts(posCart, promos).discount`
   - `total = Math.max(0, subtotal - (mixMatchDiscount + discountAmount))`
4. Kasir dapat menahan transaksi sementara ke `heldOrders` (**Hold**) dan memanggilnya kembali (**Recall**).
5. Klik **Bayar Sekarang** → buka `PosPaymentModal`:
   - Opsional ketik No. WA (`>= 8` digit) → cari member & aktifkan penukaran poin diskon.
   - Pilih mode **Standar** (`CASH` / `QRIS` / `BANK_TRANSFER`) atau **Split Payment** (`CASH` + `QRIS`).
   - Submit → `FirestoreService.createOrder({ source: 'POS', status: 'COMPLETED', ... })` → bila tukar poin panggil `redeemPointsDiscount()` → putar `soundService.playSuccessRegister()` → reset `posCart` → otomatis buka `ThermalReceiptModal`.

---

## 2. Desain UI/UX & Design Tokens

### 2.1. Skema Warna Asli POS (`huma30/HF-E` Light Claymorphism)
- **Background Kanvas**: `#F4F2F7`
- **Header Kasir**: Deep Purple `#2E1A47` dengan teks putih & aksen nama kasir `#E1AD01`
- **Tombol Aksi Utama & Nominal Harga**: Flame Orange `#FF4500` (gradient `#FF5500 -> #E63900` pada `.clay-button-primary`)
- **Badge Grosir**: Gold `#E1AD01` dengan teks `#2E1A47`
- **Tipografi**: `Outfit` (`.font-heading`) untuk judul & harga; `Plus Jakarta Sans` untuk teks isi.

### 2.2. CSS Utilities (`src/index.css` Versi Asli POS)
```css
.clay-card {
  background: #FFFFFF;
  border-radius: 1.25rem;
  box-shadow:
    0 12px 28px -8px rgba(46, 26, 71, 0.08),
    0 4px 10px -4px rgba(46, 26, 71, 0.04),
    inset 0 1px 0 0 rgba(255, 255, 255, 0.9);
  border: 1px solid rgba(46, 26, 71, 0.08);
}

.clay-button-primary {
  background: linear-gradient(135deg, #FF5500 0%, #E63900 100%);
  color: #FFFFFF;
  border-radius: 9999px;
  font-weight: 700;
  box-shadow:
    0 8px 18px -4px rgba(255, 69, 0, 0.38),
    inset 0 1px 1px 0 rgba(255, 255, 255, 0.35),
    inset 0 -2px 0 0 rgba(0, 0, 0, 0.15);
}
```
> *Catatan jika ingin diintegrasikan ke tema gelap aplikasi saat ini (`#0A0A0C` / `#141418`): ubah `bg-[#F4F2F7]` menjadi `bg-[#0A0A0C]`, `bg-white` / `bg-gray-50` menjadi `bg-[#141418]` / `bg-[#1C1C22]`, dan `text-[#2E1A47]` / `text-gray-800` menjadi `text-[#F5F5F7]`.*

### 2.3. Struktur Layout Responsif
- **Mobile (`< 1024px`)**: Sticky tab switcher di atas layar (**Menu** vs **Pesanan (qty)**). Saat tab Pesanan aktif, muncul tombol `← Kembali ke Menu`.
- **Desktop (`>= 1024px`)**: Split-screen 2 kolom (`flex-row max-w-7xl`):
  - Kiri (`flex-1`): Search bar + bar pill kategori scrollable + grid produk `grid-cols-2 sm:grid-cols-3 xl:grid-cols-4`.
  - Kanan (`w-96 shrink-0`): Panel Struk Kasir dengan header + 3 action icon (Hold, Recall, Clear), daftar item scrollable + stepper `- qty +`, rincian Subtotal / Mix & Match / Potongan Kasir / Total, dan CTA `Bayar Sekarang`.

---

## 3. Integrasi Routing & Trigger Portal (`App.tsx` & `AdminLayout.tsx`)

```tsx
// Di src/App.tsx
type ViewMode = 'STOREFRONT' | 'POS' | 'ADMIN' | 'ADMIN_LOGIN';
const [pendingTarget, setPendingTarget] = useState<'POS' | 'ADMIN'>('ADMIN');

const isPosRoute =
  path === '/pos' ||
  path.startsWith('/pos/') ||
  hash === '#pos' ||
  params.get('portal') === 'pos';

// Saat route /pos diakses:
if (isPosRoute) {
  setViewMode(adminProfile ? 'POS' : 'ADMIN_LOGIN');
}

const handleOpenStaffPortal = (target: 'POS' | 'ADMIN') => {
  setPendingTarget(target);
  if (!isAuthenticated) {
    setViewMode('ADMIN_LOGIN');
    return;
  }
  setViewMode(target);
};

// Render mode POS:
if (viewMode === 'POS') {
  return (
    <PosLayout
      products={products}
      categories={categories}
      modifierGroups={modifierGroups}
      settings={settings}
      promos={promos}
      onExitPos={handleBackToStorefront}
      onOpenAdmin={() => setViewMode('ADMIN')}
    />
  );
}
```

---

## 4. Full Script: `src/components/pos/PosLayout.tsx`

```tsx
import React, { useState, useMemo } from 'react';
import {
  Product,
  Category,
  ModifierGroup,
  CartItem,
  Order,
  StoreSettings,
  SelectedModifier,
  Promo,
} from '../../types';
import { PricingEngine } from '../../services/pricingEngine';
import { PosPaymentModal } from './PosPaymentModal';
import { PosHoldOrdersModal, HeldOrder } from './PosHoldOrdersModal';
import { ThermalReceiptModal } from './ThermalReceiptModal';
import { ProductModifierModal } from '../customer/ProductModifierModal';
import { BatchModifierModal } from '../customer/BatchModifierModal';
import { useAuth } from '../../context/AuthContext';
import {
  Search,
  Plus,
  Minus,
  Trash2,
  PauseCircle,
  PlayCircle,
  CreditCard,
  Printer,
  Sparkles,
  Store,
  Layers,
  ShoppingBag,
  ShieldCheck,
} from 'lucide-react';

interface PosLayoutProps {
  products: Product[];
  categories: Category[];
  modifierGroups: ModifierGroup[];
  settings: StoreSettings | null;
  promos: Promo[];
  onExitPos: () => void;
  onOpenAdmin?: () => void;
}

export const PosLayout: React.FC<PosLayoutProps> = ({
  products,
  categories,
  modifierGroups,
  settings,
  promos,
  onExitPos,
  onOpenAdmin,
}) => {
  const { adminProfile, role } = useAuth();

  // POS Search & Category Filter
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(null);

  // Active POS Cart state (distinct from customer's personal cart)
  const [posCart, setPosCart] = useState<CartItem[]>([]);
  const [discountAmount, setDiscountAmount] = useState<number>(0);
  const [mobilePosTab, setMobilePosTab] = useState<'PRODUCTS' | 'ORDER'>('PRODUCTS');

  // Modals state
  const [modifierModalProduct, setModifierModalProduct] = useState<Product | null>(null);
  const [batchModifierProduct, setBatchModifierProduct] = useState<Product | null>(null);
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
  const [isHoldModalOpen, setIsHoldModalOpen] = useState(false);
  const [heldOrders, setHeldOrders] = useState<HeldOrder[]>([]);

  // Last order for receipt reprint
  const [lastCompletedOrder, setLastCompletedOrder] = useState<Order | null>(null);
  const [isReceiptModalOpen, setIsReceiptModalOpen] = useState(false);

  // Active products filter
  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      if (!p.isActive) return false;
      if (selectedCategoryId && p.categoryId !== selectedCategoryId) return false;
      if (searchQuery.trim()) {
        const queryLower = searchQuery.toLowerCase();
        const matchesName = p.name.toLowerCase().includes(queryLower);
        const matchesDesc = p.description.toLowerCase().includes(queryLower);
        if (!matchesName && !matchesDesc) return false;
      }
      return true;
    });
  }, [products, selectedCategoryId, searchQuery]);

  // Calculations
  const subtotal = useMemo(() => {
    return posCart.reduce((sum, item) => sum + item.lineTotal, 0);
  }, [posCart]);

  // Automatic Mix & Match quantity-based promotion
  const mixMatchResult = useMemo(() => {
    return PricingEngine.calculateMixMatchDiscounts(posCart, promos);
  }, [posCart, promos]);

  const mixMatchDiscount = mixMatchResult.discount;
  const totalDiscount = mixMatchDiscount + discountAmount;
  const total = Math.max(0, subtotal - totalDiscount);

  // Fast add product to POS cart
  const handleProductClick = (product: Product) => {
    if (!product.isAvailable) return;
    const category = categories.find((c) => c.id === product.categoryId);
    const isBatchCategory =
      category?.batchModifierEnabled === true &&
      !!category.batchModifierGroupId;

    if (isBatchCategory) {
      setBatchModifierProduct(product);
      return;
    }

    const prodModGroups = modifierGroups.filter(
      (g) => product.modifierGroupIds?.includes(g.id) && g.isActive
    );

    if (prodModGroups.length > 0) {
      setModifierModalProduct(product);
    } else {
      handleAddLineItem(product, 1, []);
    }
  };

  const handleAddLineItem = (
    product: Product,
    quantity: number,
    selectedModifiers: SelectedModifier[],
    notes?: string,
    batchModifiers: import('../../types').BatchModifierSelection[] = []
  ) => {
    const safeNotes = typeof notes === 'string' ? notes.trim() : '';
    const modSignature = (selectedModifiers || [])
      .map((m) => `${m.groupId}:${m.item?.id || ''}`)
      .sort()
      .join('|');
    const batchSignature = (batchModifiers || [])
      .map((b) => `${b.categoryId}:${b.modifierGroupId}:${(b.selectedModifiers || []).map((m) => m.modifierId).sort().join(',')}`)
      .sort()
      .join('|');
    const cartItemId = `pos_${product.id}_${modSignature}_${batchSignature}_${safeNotes}`;
    const modifiersPrice = PricingEngine.calculateModifiersPrice(selectedModifiers || []);

    setPosCart((prev) => {
      const idx = prev.findIndex((item) => item.cartItemId === cartItemId);
      if (idx > -1) {
        const existing = prev[idx];
        const newQty = existing.quantity + quantity;
        const unitPrice = PricingEngine.calculateUnitPrice(product, newQty);
        const lineTotal = PricingEngine.calculateLineTotal(unitPrice, modifiersPrice, newQty);
        const updated = [...prev];
        updated[idx] = { ...existing, quantity: newQty, unitPrice, lineTotal };
        return updated;
      } else {
        const unitPrice = PricingEngine.calculateUnitPrice(product, quantity);
        const lineTotal = PricingEngine.calculateLineTotal(unitPrice, modifiersPrice, quantity);
        const newItem: CartItem = {
          cartItemId,
          productId: product.id,
          productName: product.name,
          productImage: product.imageUrl,
          basePrice: product.price,
          unitPrice,
          quantity,
          selectedModifiers,
          modifiersPrice,
          lineTotal,
          notes,
          categoryId: product.categoryId,
          batchModifiers: batchModifiers.length > 0 ? batchModifiers : undefined,
        };
        return [...prev, newItem];
      }
    });
  };

  const updateQuantity = (cartItemId: string, newQty: number) => {
    if (newQty <= 0) {
      setPosCart((prev) => prev.filter((i) => i.cartItemId !== cartItemId));
      return;
    }
    setPosCart((prev) =>
      prev.map((item) => {
        if (item.cartItemId !== cartItemId) return item;
        const matchedProduct = products.find((p) => p.id === item.productId);
        const unitPrice = matchedProduct
          ? PricingEngine.calculateUnitPrice(matchedProduct, newQty)
          : item.unitPrice;
        const lineTotal = PricingEngine.calculateLineTotal(unitPrice, item.modifiersPrice, newQty);
        return { ...item, quantity: newQty, unitPrice, lineTotal };
      })
    );
  };

  // Hold Order
  const handleHoldCurrentOrder = () => {
    if (posCart.length === 0) return;
    const note = prompt('Beri catatan untuk pesanan ini (cth: Meja 3 / Kakak Baju Biru):') || 'Pesanan Parkir';
    const held: HeldOrder = {
      id: 'hold_' + Date.now(),
      note,
      items: [...posCart],
      heldAt: new Date().toISOString(),
      total,
    };
    setHeldOrders((prev) => [held, ...prev]);
    setPosCart([]);
    setDiscountAmount(0);
  };

  // Recall Order
  const handleRecallOrder = (held: HeldOrder) => {
    setPosCart(held.items);
    setHeldOrders((prev) => prev.filter((h) => h.id !== held.id));
  };

  const handleDeleteHeld = (id: string) => {
    setHeldOrders((prev) => prev.filter((h) => h.id !== id));
  };

  return (
    <div className="min-h-screen bg-[#F4F2F7] flex flex-col">
      {/* Top POS Header */}
      <header className="bg-[#2E1A47] text-white px-4 py-2.5 flex items-center justify-between shadow-md">
        <div className="flex items-center gap-3">
          {settings?.logoUrl ? (
            <img
              src={settings.logoUrl}
              alt="Logo"
              className="w-8 h-8 rounded-lg object-cover shadow-xs bg-white border border-white/20 shrink-0"
            />
          ) : (
            <div className="w-8 h-8 rounded-lg bg-[#FF4500] flex items-center justify-center font-extrabold text-sm shadow-xs shrink-0">
              POS
            </div>
          )}
          <div>
            <h1 className="font-heading font-extrabold text-sm sm:text-base tracking-tight leading-none">
              {settings?.storeName || 'HUMA'} — Kasir POS
            </h1>
            <p className="text-[11px] text-gray-300 mt-0.5">
              Kasir: <span className="font-bold text-[#E1AD01]">{adminProfile?.name || 'Staff'}</span> ({role || 'CASHIER'})
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {lastCompletedOrder && (
            <button
              onClick={() => setIsReceiptModalOpen(true)}
              className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-semibold flex items-center gap-1.5 transition-colors"
            >
              <Printer className="w-3.5 h-3.5 text-[#E1AD01]" />
              <span className="hidden sm:inline">Struk Terakhir</span>
            </button>
          )}

          {onOpenAdmin && (
            <button
              id="pos-open-admin-button"
              onClick={onOpenAdmin}
              className="px-3 py-1.5 rounded-xl bg-purple-500/30 hover:bg-purple-500/40 text-purple-100 border border-purple-400/40 text-xs font-bold flex items-center gap-1.5 transition-colors shadow-xs"
              title="Buka Dashboard & Manajemen Admin"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-[#E1AD01]" />
              <span>Panel Admin</span>
            </button>
          )}

          <button
            onClick={onExitPos}
            className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-semibold flex items-center gap-1 transition-colors"
            title="Kembali ke Etalase Web"
          >
            <Store className="w-3.5 h-3.5 text-gray-300" />
            <span>Lihat Web</span>
          </button>
        </div>
      </header>

      {/* Main Split Layout: Catalog Grid (Left) + Register Bill (Right) */}
      <div className="flex-1 flex flex-col lg:flex-row max-w-7xl w-full mx-auto p-3 sm:p-4 gap-4 overflow-hidden">
        {/* Mobile POS navigation */}
        <div className="lg:hidden sticky top-0 z-20 flex gap-2 mb-2">
          <button
            onClick={() => setMobilePosTab('PRODUCTS')}
            className={`flex-1 py-2.5 rounded-xl text-xs font-extrabold transition-all ${
              mobilePosTab === 'PRODUCTS'
                ? 'bg-[#2E1A47] text-white shadow-md'
                : 'bg-white text-gray-600 border border-gray-200'
            }`}
          >
            Menu
          </button>
          <button
            onClick={() => setMobilePosTab('ORDER')}
            className={`flex-1 py-2.5 rounded-xl text-xs font-extrabold transition-all ${
              mobilePosTab === 'ORDER'
                ? 'bg-[#FF4500] text-white shadow-md'
                : 'bg-white text-gray-600 border border-gray-200'
            }`}
          >
            Pesanan ({posCart.reduce((s, i) => s + i.quantity, 0)})
          </button>
        </div>
        {/* Left: Products & Search Section */}
        <div className={`flex-1 flex flex-col min-w-0 ${mobilePosTab === 'ORDER' ? 'hidden lg:flex' : 'flex'}`}>
          {/* Search bar & Category scroll */}
          <div className="clay-card p-3 mb-3 space-y-2.5">
            {/* Search input */}
            <div className="relative">
              <Search className="w-4 h-4 text-gray-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Ketik nama menu atau kode..."
                className="w-full text-xs pl-9 pr-3 py-2 rounded-xl bg-gray-50 border border-gray-200 focus:outline-hidden focus:ring-2 focus:ring-[#FF4500]/30"
              />
            </div>

            {/* Category pills */}
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5">
              <button
                onClick={() => setSelectedCategoryId(null)}
                className={`px-3 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition-all ${
                  selectedCategoryId === null
                    ? 'bg-[#2E1A47] text-white shadow-xs'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                Semua
              </button>
              {categories
                .filter((c) => c.isActive)
                .map((cat) => (
                  <button
                    key={cat.id}
                    onClick={() => setSelectedCategoryId(cat.id)}
                    className={`px-3 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition-all ${
                      selectedCategoryId === cat.id
                        ? 'bg-[#FF4500] text-white shadow-xs'
                        : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                    }`}
                  >
                    {cat.name}
                  </button>
                ))}
            </div>
          </div>

          {/* Product Items Grid */}
          <div className="flex-1 overflow-y-auto pr-1">
            <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-2.5">
              {filteredProducts.map((product) => {
                const prodModGroups = modifierGroups.filter(
                  (g) => product.modifierGroupIds?.includes(g.id) && g.isActive
                );
                return (
                  <button
                    key={product.id}
                    onClick={() => handleProductClick(product)}
                    className="clay-card p-2.5 text-left flex flex-col justify-between hover:border-[#2E1A47] active:scale-97 transition-all group"
                  >
                    <div className="relative h-24 sm:h-28 w-full rounded-xl overflow-hidden bg-gray-100 mb-2">
                      <img
                        src={product.imageUrl}
                        alt={product.name}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                      />
                      {product.wholesaleEnabled && (
                        <span className="absolute top-1 left-1 px-1.5 py-0.5 rounded-md bg-[#E1AD01] text-[#2E1A47] text-[9px] font-extrabold shadow-xs">
                          Grosir
                        </span>
                      )}
                      {prodModGroups.length > 0 && (
                        <span className="absolute bottom-1 right-1 px-1.5 py-0.5 rounded-md bg-black/60 text-white text-[9px] font-semibold">
                          +{prodModGroups.length} Opsi
                        </span>
                      )}
                    </div>

                    <div>
                      <h4 className="font-heading font-bold text-xs text-[#2E1A47] line-clamp-1">
                        {product.name}
                      </h4>
                      <p className="font-heading font-extrabold text-xs text-[#FF4500] mt-0.5">
                        Rp {product.price.toLocaleString('id-ID')}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right: Cashier Register Bill Panel */}
        <div className={`${mobilePosTab === 'PRODUCTS' ? 'hidden lg:flex' : 'flex'} w-full lg:w-96 clay-card flex-col justify-between p-4 shadow-xl shrink-0 h-[calc(100vh-120px)] lg:h-auto`}>
          {/* Mobile back button */}
          <button
            onClick={() => setMobilePosTab('PRODUCTS')}
            className="lg:hidden mb-3 w-full py-2 rounded-xl bg-gray-100 text-[#2E1A47] text-xs font-bold"
          >
            ← Kembali ke Menu
          </button>

          {/* Bill Header */}
          <div className="flex items-center justify-between pb-3 border-b border-gray-100">
            <div className="flex items-center gap-2">
              <ShoppingBag className="w-4 h-4 text-[#FF4500]" />
              <h3 className="font-heading font-extrabold text-sm text-[#2E1A47]">
                Struk Kasir ({posCart.reduce((s, i) => s + i.quantity, 0)})
              </h3>
            </div>

            {/* Hold / Recall buttons */}
            <div className="flex items-center gap-1.5">
              <button
                onClick={handleHoldCurrentOrder}
                disabled={posCart.length === 0}
                className="p-1.5 rounded-lg text-gray-500 hover:text-amber-700 hover:bg-amber-50 disabled:opacity-40 transition-colors"
                title="Tahan Pesanan (Hold)"
              >
                <PauseCircle className="w-4 h-4" />
              </button>

              <button
                onClick={() => setIsHoldModalOpen(true)}
                className="relative p-1.5 rounded-lg text-gray-500 hover:text-[#2E1A47] hover:bg-purple-50 transition-colors"
                title="Panggil Pesanan (Recall)"
              >
                <PlayCircle className="w-4 h-4" />
                {heldOrders.length > 0 && (
                  <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-[#FF4500] text-white text-[9px] font-extrabold flex items-center justify-center">
                    {heldOrders.length}
                  </span>
                )}
              </button>

              <button
                onClick={() => setPosCart([])}
                disabled={posCart.length === 0}
                className="p-1.5 rounded-lg text-gray-500 hover:text-rose-600 hover:bg-rose-50 disabled:opacity-40 transition-colors"
                title="Kosongkan Keranjang"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Bill Line Items (Scrollable) */}
          <div className="flex-1 overflow-y-auto my-3 pr-1 space-y-2">
            {posCart.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center text-gray-400 p-4">
                <Store className="w-10 h-10 mb-2 opacity-30" />
                <p className="text-xs font-semibold">Pilih menu di samping untuk membuat struk.</p>
              </div>
            ) : (
              posCart.map((item) => (
                <div
                  key={item.cartItemId}
                  className="p-2.5 bg-gray-50/90 rounded-xl border border-gray-100 flex items-center justify-between gap-2"
                >
                  <div className="flex-1 min-w-0">
                    <h5 className="font-heading font-bold text-xs text-[#2E1A47] truncate">
                      {item.productName}
                    </h5>
                    {item.selectedModifiers.length > 0 && (
                      <p className="text-[10px] text-gray-500 truncate">
                        {item.selectedModifiers.map((m) => m.item.name).join(', ')}
                      </p>
                    )}
                    <p className="font-heading font-extrabold text-xs text-[#FF4500] mt-0.5">
                      Rp {item.lineTotal.toLocaleString('id-ID')}
                    </p>
                  </div>

                  {/* Quantity Stepper */}
                  <div className="flex items-center bg-white border border-gray-200 rounded-lg p-0.5 shadow-2xs">
                    <button
                      onClick={() => updateQuantity(item.cartItemId, item.quantity - 1)}
                      className="w-5 h-5 flex items-center justify-center text-gray-600 hover:bg-gray-100 rounded-sm"
                    >
                      <Minus className="w-3 h-3" />
                    </button>
                    <span className="w-6 text-center text-xs font-bold text-[#2E1A47]">
                      {item.quantity}
                    </span>
                    <button
                      onClick={() => updateQuantity(item.cartItemId, item.quantity + 1)}
                      className="w-5 h-5 flex items-center justify-center text-gray-600 hover:bg-gray-100 rounded-sm"
                    >
                      <Plus className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Bill Summary & Pay Action */}
          <div className="pt-3 border-t border-gray-100 space-y-2">
            <div className="space-y-1 text-xs text-gray-600">
              <div className="flex justify-between">
                <span>Subtotal:</span>
                <span className="font-bold text-gray-900">Rp {subtotal.toLocaleString('id-ID')}</span>
              </div>

              {mixMatchDiscount > 0 && (
                <div className="flex justify-between text-emerald-600 font-semibold">
                  <span>Diskon Mix & Match:</span>
                  <span>- Rp {mixMatchDiscount.toLocaleString('id-ID')}</span>
                </div>
              )}

              <div className="flex justify-between items-center">
                <span>Potongan Kasir:</span>
                <input
                  type="number"
                  placeholder="0"
                  value={discountAmount || ''}
                  onChange={(e) => setDiscountAmount(Math.max(0, Number(e.target.value) || 0))}
                  className="w-24 text-right text-xs px-2 py-1 bg-gray-50 border border-gray-200 rounded-lg font-semibold text-rose-600"
                />
              </div>
              <div className="flex justify-between text-sm font-heading font-extrabold text-[#2E1A47] pt-1 border-t border-gray-100">
                <span>Total Tagihan:</span>
                <span className="text-base text-[#FF4500]">Rp {total.toLocaleString('id-ID')}</span>
              </div>
            </div>

            {/* Pay Button */}
            <button
              id="btn-pos-pay"
              disabled={posCart.length === 0}
              onClick={() => setIsPaymentModalOpen(true)}
              className="w-full clay-button-primary py-3 px-4 flex items-center justify-between text-sm font-bold shadow-lg disabled:opacity-50"
            >
              <div className="flex items-center gap-2">
                <CreditCard className="w-4 h-4" />
                <span>Bayar Sekarang</span>
              </div>
              <span>Rp {total.toLocaleString('id-ID')}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Modifiers Dialog */}
      <ProductModifierModal
        product={modifierModalProduct}
        modifierGroups={modifierGroups}
        categories={categories}
        isOpen={!!modifierModalProduct}
        onClose={() => setModifierModalProduct(null)}
        onAddToCart={handleAddLineItem}
      />

      {/* Batch Modifier Dialog */}
      {batchModifierProduct && (() => {
        const category = categories.find((c) => c.id === batchModifierProduct.categoryId);
        const group = category?.batchModifierGroupId
          ? modifierGroups.find((g) => g.id === category.batchModifierGroupId)
          : undefined;

        if (!category || !group) return null;

        return (
          <BatchModifierModal
            isOpen={!!batchModifierProduct}
            onClose={() => setBatchModifierProduct(null)}
            categoryId={category.id}
            categoryName={category.name}
            modifierGroup={group}
            isRequired={category.batchModifierRequired !== false}
            minSelections={category.batchModifierMinSelection}
            maxSelections={category.batchModifierMaxSelection}
            targetQuantity={1}
            mode={category.batchModifierMode || 'POOL'}
            onSave={(selection) => {
              handleAddLineItem(
                batchModifierProduct,
                1,
                [],
                undefined,
                [selection]
              );
              setBatchModifierProduct(null);
            }}
          />
        );
      })()}

      {/* POS Payment Dialog */}
      <PosPaymentModal
        isOpen={isPaymentModalOpen}
        onClose={() => setIsPaymentModalOpen(false)}
        items={posCart}
        subtotal={subtotal}
        discount={discountAmount}
        total={total}
        cashierName={adminProfile?.name || 'Kasir'}
        settings={settings}
        onPaymentSuccess={(order) => {
          setLastCompletedOrder(order);
          setPosCart([]);
          setDiscountAmount(0);
          setIsReceiptModalOpen(true);
        }}
      />

      {/* POS Hold / Recall Dialog */}
      <PosHoldOrdersModal
        isOpen={isHoldModalOpen}
        onClose={() => setIsHoldModalOpen(false)}
        heldOrders={heldOrders}
        onRecallOrder={handleRecallOrder}
        onDeleteHeldOrder={handleDeleteHeld}
      />

      {/* Thermal Receipt Preview & Print Dialog */}
      <ThermalReceiptModal
        order={lastCompletedOrder}
        settings={settings}
        isOpen={isReceiptModalOpen}
        onClose={() => setIsReceiptModalOpen(false)}
      />
    </div>
  );
};
```

---

## 5. Full Script: `src/components/pos/PosPaymentModal.tsx`

```tsx
import React, { useState, useEffect } from 'react';
import { CartItem, Order, PaymentMethod, ServiceType, SplitPayment, StoreSettings, Customer } from '../../types';
import { Modal } from '../common/Modal';
import { FirestoreService } from '../../services/firestoreService';
import { soundService } from '../../services/audioNotification';
import { PricingEngine } from '../../services/pricingEngine';
import { Banknote, QrCode, CreditCard, Sparkles, CheckCircle, AlertCircle, Loader2, Image as ImageIcon, Award, Gift } from 'lucide-react';

interface PosPaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
  items: CartItem[];
  subtotal: number;
  discount: number;
  total: number;
  cashierName: string;
  settings?: StoreSettings | null;
  onPaymentSuccess: (order: Order) => void;
}

export const PosPaymentModal: React.FC<PosPaymentModalProps> = ({
  isOpen,
  onClose,
  items,
  subtotal,
  discount,
  total,
  cashierName,
  settings,
  onPaymentSuccess,
}) => {
  const [customerName, setCustomerName] = useState('Pelanggan Kasir');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerMember, setCustomerMember] = useState<Customer | null>(null);
  const [isSearchingMember, setIsSearchingMember] = useState(false);

  // Loyalty Point Redemption at POS
  const [isRedeemingPoints, setIsRedeemingPoints] = useState(false);
  const [pointsToRedeem, setPointsToRedeem] = useState<number>(0);

  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('CASH');
  const [serviceType, setServiceType] = useState<ServiceType>('DINE_IN');

  const pointRate = settings?.pointsRedeemRate || 100;
  const pointsDiscount = isRedeemingPoints ? pointsToRedeem * pointRate : 0;
  const payableTotal = Math.max(0, total - pointsDiscount);

  const [amountPaidInput, setAmountPaidInput] = useState<string>(String(payableTotal));

  // Split payment fields
  const [isSplitMode, setIsSplitMode] = useState(false);
  const [splitCash, setSplitCash] = useState<number>(Math.round(payableTotal / 2));
  const [splitQris, setSplitQris] = useState<number>(payableTotal - Math.round(payableTotal / 2));

  const [isProcessing, setIsProcessing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Recalculate default cash and split when payableTotal changes
  useEffect(() => {
    setAmountPaidInput(String(payableTotal));
    setSplitCash(Math.round(payableTotal / 2));
    setSplitQris(payableTotal - Math.round(payableTotal / 2));
  }, [payableTotal]);

  // Customer phone lookup
  const handlePhoneChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setCustomerPhone(val);
    const clean = val.replace(/[^0-9]/g, '');

    if (clean.length >= 8) {
      setIsSearchingMember(true);
      try {
        const found = await FirestoreService.findCustomerByWhatsapp(clean);
        if (found) {
          setCustomerMember(found);
          if (customerName === 'Pelanggan Kasir') {
            setCustomerName(found.name);
          }
          if (found.pointsBalance > 0) {
            // suggest max possible points for this order
            const maxPointsForBill = Math.floor(total / pointRate);
            setPointsToRedeem(Math.min(found.pointsBalance, maxPointsForBill));
          }
        } else {
          setCustomerMember(null);
          setIsRedeemingPoints(false);
        }
      } catch (err) {
        console.warn('Member lookup err:', err);
      } finally {
        setIsSearchingMember(false);
      }
    } else {
      setCustomerMember(null);
      setIsRedeemingPoints(false);
    }
  };

  if (!isOpen) return null;

  const quickCashValues = [10000, 20000, 50000, 100000];

  const parsedCash = parseInt(amountPaidInput.replace(/\D/g, ''), 10) || 0;
  const change = Math.max(0, parsedCash - payableTotal);

  const handleProcessPayment = async () => {
    if (isProcessing) return;
    setErrorMsg(null);

    // Validation
    if (payableTotal > 0) {
      if (isSplitMode) {
        if (splitCash + splitQris !== payableTotal) {
          setErrorMsg(
            `Jumlah split payment (Rp ${(splitCash + splitQris).toLocaleString('id-ID')}) harus sama persis dengan total tagihan (Rp ${payableTotal.toLocaleString('id-ID')}).`
          );
          return;
        }
      } else if (paymentMethod === 'CASH') {
        const cashCheck = PricingEngine.validateCashPayment(payableTotal, parsedCash);
        if (!cashCheck.isValid) {
          setErrorMsg(cashCheck.message || 'Nominal uang tunai kurang.');
          return;
        }
      }
    }

    try {
      setIsProcessing(true);

      const splitPayments: SplitPayment[] | undefined = isSplitMode
        ? [
            { method: 'CASH', amount: splitCash },
            { method: 'QRIS', amount: splitQris },
          ]
        : undefined;

      const totalDiscount = discount + pointsDiscount;

      const orderPayload: Omit<Order, 'id' | 'orderNumber' | 'createdAt'> = {
        source: 'POS',
        status: 'COMPLETED', // POS in-store orders are directly completed upon payment
        customer: {
          name: customerName.trim() || 'Pelanggan Kasir',
          whatsapp: customerPhone.trim() || '-',
        },
        serviceType,
        items,
        subtotal,
        discount: totalDiscount,
        deliveryFee: 0,
        total: payableTotal,
        paymentMethod: payableTotal === 0 ? 'CASH' : isSplitMode ? 'MULTI' : paymentMethod,
        amountPaid: payableTotal === 0 ? 0 : isSplitMode ? payableTotal : paymentMethod === 'CASH' ? parsedCash : payableTotal,
        change: payableTotal === 0 ? 0 : isSplitMode ? 0 : paymentMethod === 'CASH' ? change : 0,
        cashierName,
      };

      if (isSplitMode && splitPayments) {
        orderPayload.splitPayments = splitPayments;
      }

      const order = await FirestoreService.createOrder(orderPayload);

      // If points were redeemed, record redemption
      if (isRedeemingPoints && pointsToRedeem > 0 && customerMember) {
        try {
          await FirestoreService.redeemPointsDiscount({
            customerId: customerMember.id,
            pointsToRedeem,
            discountValue: pointsDiscount,
            adminId: 'CASHIER_POS',
            adminName: cashierName,
            orderId: order.id,
          });
        } catch (redeemErr) {
          console.error('[HUMA POS] Error recording point redemption:', redeemErr);
        }
      }

      soundService.playSuccessRegister();
      onPaymentSuccess(order);
      onClose();
    } catch (err: any) {
      console.error('POS Payment error', err);
      setErrorMsg(err?.message || 'Gagal memproses transaksi kasir.');
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={() => !isProcessing && onClose()}
      title="Proses Pembayaran Kasir"
      subtitle={`Total Tagihan: Rp ${total.toLocaleString('id-ID')}${
        pointsDiscount > 0 ? ` → Net: Rp ${payableTotal.toLocaleString('id-ID')}` : ''
      }`}
      maxWidth="max-w-md"
    >
      <div className="space-y-4 max-h-[80vh] overflow-y-auto pr-1">
        {/* Customer & WhatsApp Loyalty Lookup */}
        <div className="space-y-2">
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">
                Nama Pelanggan:
              </label>
              <input
                type="text"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                className="w-full text-xs px-3 py-2 rounded-xl bg-gray-50 border border-gray-200 focus:outline-hidden"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">
                Tipe Layanan:
              </label>
              <select
                value={serviceType}
                onChange={(e) => setServiceType(e.target.value as ServiceType)}
                className="w-full text-xs px-3 py-2 rounded-xl bg-gray-50 border border-gray-200 focus:outline-hidden font-semibold text-gray-800"
              >
                <option value="DINE_IN">Makan di Tempat</option>
                <option value="TAKEAWAY">Bawa Pulang (Takeaway)</option>
                <option value="DELIVERY">Delivery Kurir</option>
              </select>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block text-xs font-semibold text-gray-700">
                No. WhatsApp Pelanggan (Loyalitas Poin):
              </label>
              {isSearchingMember && (
                <span className="text-[10px] text-gray-400 flex items-center gap-1">
                  <Loader2 className="w-3 h-3 animate-spin text-[#FF4500]" />
                  Mencari...
                </span>
              )}
            </div>
            <input
              type="tel"
              placeholder="0812... (opsional untuk catat poin)"
              value={customerPhone}
              onChange={handlePhoneChange}
              className="w-full text-xs px-3 py-2 rounded-xl bg-gray-50 border border-gray-200 focus:outline-hidden"
            />
          </div>

          {/* Member Card & Point Redemption Section */}
          {customerMember && (
            <div className="p-3 bg-amber-50 rounded-2xl border border-amber-200 space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <Award className="w-4 h-4 text-amber-600" />
                  <span className="text-xs font-bold text-amber-900">
                    Member: {customerMember.name}
                  </span>
                </div>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-amber-200 text-amber-900">
                  {customerMember.pointsBalance} Poin
                </span>
              </div>

              {settings?.isPointsEnabled !== false && customerMember.pointsBalance > 0 && (
                <div className="pt-2 border-t border-amber-200/60 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold text-amber-900 flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={isRedeemingPoints}
                        onChange={(e) => setIsRedeemingPoints(e.target.checked)}
                        className="w-3.5 h-3.5 text-[#FF4500] rounded-sm"
                      />
                      <span>Tukarkan Poin Diskon</span>
                    </label>
                    {isRedeemingPoints && (
                      <span className="text-xs font-black text-emerald-700">
                        -Rp {pointsDiscount.toLocaleString('id-ID')}
                      </span>
                    )}
                  </div>

                  {isRedeemingPoints && (
                    <div className="flex items-center gap-2 pt-1">
                      <input
                        type="number"
                        min={1}
                        max={Math.min(customerMember.pointsBalance, Math.ceil(total / pointRate))}
                        value={pointsToRedeem}
                        onChange={(e) =>
                          setPointsToRedeem(
                            Math.min(
                              customerMember.pointsBalance,
                              Math.max(1, Number(e.target.value) || 1)
                            )
                          )
                        }
                        className="w-24 px-2 py-1 text-xs rounded-lg bg-white border border-amber-300 font-bold text-amber-900"
                      />
                      <span className="text-[11px] text-amber-800">
                        poin (1 poin = Rp {pointRate})
                      </span>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Payment mode toggle: Standard vs Split */}
        <div className="flex items-center justify-between p-2.5 bg-gray-50 rounded-xl border border-gray-100">
          <span className="text-xs font-bold text-gray-800">Split Payment (Multi-Bayar)?</span>
          <button
            type="button"
            onClick={() => setIsSplitMode(!isSplitMode)}
            className={`px-3 py-1 rounded-lg text-xs font-bold transition-all ${
              isSplitMode ? 'bg-[#FF4500] text-white shadow-xs' : 'bg-gray-200 text-gray-700'
            }`}
          >
            {isSplitMode ? 'Aktif' : 'Nonaktif'}
          </button>
        </div>

        {!isSplitMode ? (
          <>
            {/* Payment Method Selector */}
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                Pilih Metode Pembayaran:
              </label>
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => setPaymentMethod('CASH')}
                  className={`p-2.5 rounded-xl border text-xs font-bold flex flex-col items-center gap-1 transition-all ${
                    paymentMethod === 'CASH'
                      ? 'bg-[#2E1A47] text-white border-[#2E1A47] shadow-xs'
                      : 'bg-white text-gray-700 border-gray-200'
                  }`}
                >
                  <Banknote className="w-4 h-4 text-emerald-400" />
                  <span>Tunai (Cash)</span>
                </button>

                <button
                  type="button"
                  onClick={() => setPaymentMethod('QRIS')}
                  className={`p-2.5 rounded-xl border text-xs font-bold flex flex-col items-center gap-1 transition-all ${
                    paymentMethod === 'QRIS'
                      ? 'bg-[#2E1A47] text-white border-[#2E1A47] shadow-xs'
                      : 'bg-white text-gray-700 border-gray-200'
                  }`}
                >
                  <QrCode className="w-4 h-4 text-blue-400" />
                  <span>QRIS</span>
                </button>

                <button
                  type="button"
                  onClick={() => setPaymentMethod('BANK_TRANSFER')}
                  className={`p-2.5 rounded-xl border text-xs font-bold flex flex-col items-center gap-1 transition-all ${
                    paymentMethod === 'BANK_TRANSFER'
                      ? 'bg-[#2E1A47] text-white border-[#2E1A47] shadow-xs'
                      : 'bg-white text-gray-700 border-gray-200'
                  }`}
                >
                  <CreditCard className="w-4 h-4 text-purple-400" />
                  <span>Transfer</span>
                </button>
              </div>
            </div>

            {/* Quick Cash Options (if CASH) */}
            {paymentMethod === 'CASH' && (
              <div className="space-y-2 bg-emerald-50/50 p-3.5 rounded-2xl border border-emerald-100">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-gray-800">
                    Uang Diterima (Cash):
                  </label>
                  <span className="font-heading font-extrabold text-xs text-[#2E1A47]">
                    Tagihan: Rp {total.toLocaleString('id-ID')}
                  </span>
                </div>

                <input
                  type="text"
                  value={amountPaidInput}
                  onChange={(e) => setAmountPaidInput(e.target.value)}
                  className="w-full text-base font-bold px-3.5 py-2 rounded-xl bg-white border border-gray-300 focus:ring-2 focus:ring-emerald-500 focus:outline-hidden"
                />

                {/* Quick cash pills */}
                <div className="flex flex-wrap gap-1.5 pt-1">
                  <button
                    type="button"
                    onClick={() => setAmountPaidInput(String(total))}
                    className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white font-bold text-xs shadow-xs"
                  >
                    Uang Pas
                  </button>
                  {quickCashValues.map((val) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setAmountPaidInput(String(val))}
                      className="px-2.5 py-1 rounded-lg bg-white border border-gray-200 text-gray-800 font-bold text-xs hover:bg-gray-100"
                    >
                      Rp {val.toLocaleString('id-ID')}
                    </button>
                  ))}
                </div>

                {/* Change calculation */}
                <div className="pt-2 border-t border-emerald-200/60 flex items-center justify-between text-xs font-extrabold text-emerald-900">
                  <span>KEMBALIAN:</span>
                  <span className="text-sm font-heading font-extrabold text-emerald-700">
                    Rp {change.toLocaleString('id-ID')}
                  </span>
                </div>
              </div>
            )}

            {/* QRIS Display for Cashier / Customer */}
            {paymentMethod === 'QRIS' && (
              <div className="space-y-2 bg-blue-50/70 p-3.5 rounded-2xl border border-blue-200 text-center">
                <div className="flex items-center justify-between text-xs font-bold text-blue-900 mb-1">
                  <span>Pembayaran QRIS Statis / Dinamis</span>
                  <span className="text-[#FF4500]">Rp {total.toLocaleString('id-ID')}</span>
                </div>
                {settings?.qrisImageUrl ? (
                  <div className="space-y-2">
                    <div className="p-3 bg-white rounded-2xl border border-blue-200 inline-block shadow-sm">
                      <img
                        src={settings.qrisImageUrl}
                        alt="QRIS Barcode HUMA"
                        className="w-48 h-48 sm:w-56 sm:h-56 object-contain mx-auto"
                      />
                    </div>
                    <p className="text-[11px] text-blue-800 font-medium">
                      Tunjukkan barcode ini kepada pelanggan untuk discan via mobile banking / e-wallet.
                    </p>
                  </div>
                ) : (
                  <div className="p-4 bg-white rounded-xl border border-dashed border-blue-300 text-xs text-blue-700 space-y-1">
                    <p className="font-bold">Gambar Barcode QRIS Belum Diunggah</p>
                    <p className="text-[11px] text-gray-500">
                      Unggah barcode QRIS toko Anda di menu <strong>Admin &gt; Pengaturan &gt; Barcode QRIS</strong>.
                    </p>
                  </div>
                )}
              </div>
            )}
          </>
        ) : (
          /* Split payment inputs */
          <div className="space-y-3 bg-purple-50/60 p-3.5 rounded-2xl border border-purple-100 text-xs">
            <h5 className="font-bold text-purple-900">Rincian Multi-Pembayaran:</h5>
            <div>
              <label className="block font-semibold text-gray-700 mb-1">Nominal Tunai (Cash):</label>
              <input
                type="number"
                value={splitCash}
                onChange={(e) => setSplitCash(Number(e.target.value) || 0)}
                className="w-full p-2 bg-white rounded-xl border border-gray-200 font-bold"
              />
            </div>
            <div>
              <label className="block font-semibold text-gray-700 mb-1">Nominal Non-Tunai (QRIS):</label>
              <input
                type="number"
                value={splitQris}
                onChange={(e) => setSplitQris(Number(e.target.value) || 0)}
                className="w-full p-2 bg-white rounded-xl border border-gray-200 font-bold"
              />
            </div>

            {/* Split QRIS Image Preview if splitQris > 0 */}
            {splitQris > 0 && settings?.qrisImageUrl && (
              <div className="p-2.5 bg-white rounded-xl border border-purple-200 text-center space-y-1">
                <span className="text-[11px] font-bold text-purple-900 block">
                  Scan QRIS: Rp {splitQris.toLocaleString('id-ID')}
                </span>
                <img
                  src={settings.qrisImageUrl}
                  alt="QRIS Split Payment"
                  className="w-36 h-36 object-contain mx-auto border border-gray-100 rounded-lg p-1"
                />
              </div>
            )}
            <div className="flex justify-between font-bold text-gray-800 pt-1 border-t border-purple-200">
              <span>Total Diinput:</span>
              <span className={splitCash + splitQris === total ? 'text-emerald-600' : 'text-rose-600'}>
                Rp {(splitCash + splitQris).toLocaleString('id-ID')} / Rp {total.toLocaleString('id-ID')}
              </span>
            </div>
          </div>
        )}

        {errorMsg && (
          <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl flex items-center gap-2 text-rose-700 text-xs font-semibold">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Process Button */}
        <div className="pt-2 border-t border-gray-100">
          <button
            id="btn-confirm-pos-payment"
            onClick={handleProcessPayment}
            disabled={isProcessing}
            className="w-full clay-button-primary py-3 px-4 flex items-center justify-center gap-2 text-sm font-bold shadow-lg disabled:opacity-60"
          >
            {isProcessing ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Menyelesaikan Transaksi...</span>
              </>
            ) : (
              <>
                <CheckCircle className="w-4 h-4" />
                <span>Bayar & Cetak Struk • Rp {total.toLocaleString('id-ID')}</span>
              </>
            )}
          </button>
        </div>
      </div>
    </Modal>
  );
};
```

---

## 6. Full Script: `src/components/pos/PosHoldOrdersModal.tsx`

```tsx
import React from 'react';
import { CartItem } from '../../types';
import { Modal } from '../common/Modal';
import { Clock, Play, Trash2, ShoppingBag } from 'lucide-react';

export interface HeldOrder {
  id: string;
  note: string;
  items: CartItem[];
  heldAt: string;
  total: number;
}

interface PosHoldOrdersModalProps {
  isOpen: boolean;
  onClose: () => void;
  heldOrders: HeldOrder[];
  onRecallOrder: (order: HeldOrder) => void;
  onDeleteHeldOrder: (id: string) => void;
}

export const PosHoldOrdersModal: React.FC<PosHoldOrdersModalProps> = ({
  isOpen,
  onClose,
  heldOrders,
  onRecallOrder,
  onDeleteHeldOrder,
}) => {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Daftar Pesanan Ditahan (Hold)"
      subtitle="Panggil kembali pesanan yang sedang diparkir"
      maxWidth="max-w-md"
    >
      <div className="space-y-3 max-h-[60vh] overflow-y-auto pr-1">
        {heldOrders.length === 0 ? (
          <div className="py-8 text-center text-gray-400">
            <Clock className="w-8 h-8 mx-auto mb-2 opacity-50" />
            <p className="text-xs font-semibold">Tidak ada pesanan yang ditahan saat ini.</p>
          </div>
        ) : (
          heldOrders.map((held) => (
            <div
              key={held.id}
              className="p-3 bg-gray-50 rounded-2xl border border-gray-200 flex items-center justify-between gap-3"
            >
              <div>
                <div className="flex items-center gap-1.5 font-bold text-xs text-[#2E1A47]">
                  <span>{held.note || 'Pesanan Parkir'}</span>
                  <span className="text-[10px] text-gray-400 font-normal">
                    • {new Date(held.heldAt).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
                <p className="text-[11px] text-gray-500 mt-0.5">
                  {held.items.length} item • Rp {held.total.toLocaleString('id-ID')}
                </p>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => {
                    onRecallOrder(held);
                    onClose();
                  }}
                  className="px-3 py-1.5 bg-[#2E1A47] hover:bg-[#FF4500] text-white rounded-xl text-xs font-bold flex items-center gap-1 transition-colors"
                >
                  <Play className="w-3 h-3 fill-white" />
                  <span>Recall</span>
                </button>
                <button
                  onClick={() => onDeleteHeldOrder(held.id)}
                  className="p-1.5 text-gray-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 transition-colors"
                  title="Hapus"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </Modal>
  );
};
```

---

## 7. Full Script: `src/components/pos/ThermalReceiptModal.tsx`

```tsx
import React, { useState, useEffect } from 'react';
import { Order, StoreSettings } from '../../types';
import { Modal } from '../common/Modal';
import { ReceiptService } from '../../services/receiptService';
import { PrinterService, BluetoothStatus } from '../../services/printerService';
import {
  Printer,
  Download,
  Copy,
  Check,
  MessageCircle,
  Image as ImageIcon,
  FileText,
  Scissors,
  Loader2,
  Bluetooth,
  RefreshCw,
  AlertCircle,
  WifiOff,
} from 'lucide-react';

interface ThermalReceiptModalProps {
  order: Order | null;
  settings: StoreSettings | null;
  isOpen: boolean;
  onClose: () => void;
}

export const ThermalReceiptModal: React.FC<ThermalReceiptModalProps> = ({
  order,
  settings,
  isOpen,
  onClose,
}) => {
  const [copied, setCopied] = useState(false);
  const [previewMode, setPreviewMode] = useState<'image' | 'text'>('image');
  const [receiptImageDataUrl, setReceiptImageDataUrl] = useState<string>('');
  const [isGeneratingImage, setIsGeneratingImage] = useState(false);
  const [isSharing, setIsSharing] = useState(false);
  const [shareSuccessNotice, setShareSuccessNotice] = useState<string | null>(null);
  const [printerError, setPrinterError] = useState<string | null>(null);

  // Bluetooth state
  const [btStatus, setBtStatus] = useState<BluetoothStatus>('DISCONNECTED');
  const [btDeviceName, setBtDeviceName] = useState<string | null>(null);
  const [isPrintingBt, setIsPrintingBt] = useState(false);

  useEffect(() => {
    const unsub = PrinterService.onStatusChange((status, devName) => {
      setBtStatus(status);
      setBtDeviceName(devName);
    });
    return unsub;
  }, []);

  useEffect(() => {
    if (order && isOpen) {
      setPrinterError(null);
      setIsGeneratingImage(true);
      ReceiptService.generateReceiptImage(order, settings || undefined)
        .then((url) => {
          setReceiptImageDataUrl(url);
        })
        .catch((err) => {
          console.error('Gagal membuat preview gambar struk:', err);
        })
        .finally(() => {
          setIsGeneratingImage(false);
        });
    }
  }, [order, settings, isOpen]);

  if (!order) return null;

  const receiptText = ReceiptService.formatTextReceipt(order, settings || undefined);
  const paperWidth = settings?.paperWidth || '58mm';
  const autoCut = settings?.autoCutEnabled ?? true;

  // Bluetooth connection
  const handleConnectBt = async () => {
    setPrinterError(null);
    const res = await PrinterService.connectBluetooth();
    if (!res.success && res.error) {
      setPrinterError(res.error);
    }
  };

  const handleDisconnectBt = async () => {
    await PrinterService.disconnectBluetooth();
  };

  // Print via Bluetooth
  const handlePrintBluetooth = async () => {
    setPrinterError(null);
    if (btStatus !== 'CONNECTED') {
      const res = await PrinterService.connectBluetooth();
      if (!res.success) {
        if (res.error) setPrinterError(res.error);
        return;
      }
    }

    setIsPrintingBt(true);
    try {
      await PrinterService.printViaBluetooth(order, settings || undefined);
      setShareSuccessNotice('Perintah cetak struk ESC/POS berhasil dikirim ke printer!');
      setTimeout(() => setShareSuccessNotice(null), 4000);
    } catch (err: any) {
      setPrinterError(err?.message || 'Gagal mengirim data ke printer Bluetooth.');
    } finally {
      setIsPrintingBt(false);
    }
  };

  // Test Print Bluetooth
  const handleTestPrintBt = async () => {
    setPrinterError(null);
    setIsPrintingBt(true);
    try {
      await PrinterService.testPrintBluetooth(settings || undefined);
      setShareSuccessNotice('Tes cetak thermal berhasil!');
      setTimeout(() => setShareSuccessNotice(null), 4000);
    } catch (err: any) {
      setPrinterError(err?.message || 'Gagal melakukan tes cetak Bluetooth.');
    } finally {
      setIsPrintingBt(false);
    }
  };

  // Browser Fallback Print
  const handlePrintBrowser = () => {
    PrinterService.printViaBrowser(order, settings || undefined);
  };

  const handleDownloadImage = async () => {
    await ReceiptService.downloadReceiptImage(order, settings || undefined);
  };

  const handleShareWhatsAppImage = async () => {
    setIsSharing(true);
    setShareSuccessNotice(null);
    try {
      const res = await PrinterService.shareReceiptImageViaWhatsApp(order, settings || undefined);
      if (res.sharedViaNative) {
        setShareSuccessNotice('Struk berhasil dibagikan via sistem');
      } else if (res.downloaded) {
        setShareSuccessNotice('Gambar struk diunduh & WhatsApp terbuka');
      }
      setTimeout(() => setShareSuccessNotice(null), 4000);
    } catch (err) {
      console.error('Error sharing receipt:', err);
    } finally {
      setIsSharing(false);
    }
  };

  const handleCopyText = () => {
    navigator.clipboard.writeText(receiptText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Struk Pembayaran Pesanan"
      subtitle={`No. Pesanan: ${order.orderNumber} • Format: ${paperWidth}`}
      maxWidth="max-w-md"
    >
      <div className="space-y-3.5">
        {/* Bluetooth Connection Status Bar */}
        <div className="p-2.5 rounded-2xl bg-[#1C1C22] border border-white/10 flex items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2">
            <div
              className={`w-7 h-7 rounded-xl flex items-center justify-center ${
                btStatus === 'CONNECTED'
                  ? 'bg-[#FF4500] text-white'
                  : btStatus === 'CONNECTING'
                  ? 'bg-amber-500/20 text-amber-300 animate-pulse'
                  : 'bg-[#121216] text-[#9A9AA6] border border-white/10'
              }`}
            >
              <Bluetooth className="w-4 h-4" />
            </div>
            <div>
              <div className="font-bold text-[#F5F5F7] flex items-center gap-1.5">
                <span>{btDeviceName || 'Printer Bluetooth'}</span>
                <span
                  className={`text-[10px] px-1.5 py-0.2 rounded-full font-extrabold ${
                    btStatus === 'CONNECTED'
                      ? 'bg-emerald-500/15 text-emerald-300'
                      : btStatus === 'CONNECTING'
                      ? 'bg-amber-500/15 text-amber-300'
                      : 'bg-white/10 text-[#9A9AA6]'
                  }`}
                >
                  {btStatus === 'CONNECTED'
                    ? 'Terhubung'
                    : btStatus === 'CONNECTING'
                    ? 'Menghubungkan...'
                    : btStatus === 'UNSUPPORTED'
                    ? 'Tidak Didukung'
                    : 'Terputus'}
                </span>
              </div>
              <span className="text-[10px] text-[#9A9AA6]">
                {paperWidth} • Auto-Cut: {autoCut ? 'Aktif' : 'Nonaktif'}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            {btStatus === 'CONNECTED' ? (
              <>
                <button
                  onClick={handleTestPrintBt}
                  disabled={isPrintingBt}
                  className="px-2.5 py-1 text-[11px] font-bold rounded-lg bg-[#FF4500]/15 text-[#FF7847] hover:bg-[#FF4500]/25 transition-colors cursor-pointer"
                  title="Kirim tes cetak ESC/POS"
                >
                  Tes Cetak
                </button>
                <button
                  onClick={handleDisconnectBt}
                  className="p-1 rounded-lg text-[#9A9AA6] hover:text-rose-400 hover:bg-rose-500/15 cursor-pointer"
                  title="Putuskan Bluetooth"
                >
                  <WifiOff className="w-4 h-4" />
                </button>
              </>
            ) : (
              <button
                onClick={handleConnectBt}
                disabled={btStatus === 'CONNECTING'}
                className="px-2.5 py-1 text-[11px] font-bold rounded-lg bg-[#FF4500] hover:bg-[#FF5A1F] text-white flex items-center gap-1 shadow-xs disabled:opacity-50 cursor-pointer"
              >
                {btStatus === 'CONNECTING' ? (
                  <Loader2 className="w-3 h-3 animate-spin" />
                ) : (
                  <Bluetooth className="w-3 h-3" />
                )}
                <span>Hubungkan</span>
              </button>
            )}
          </div>
        </div>

        {/* Error message if any */}
        {printerError && (
          <div className="p-2.5 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
            <div className="flex-1">{printerError}</div>
          </div>
        )}

        {/* Mode Selector */}
        <div className="flex items-center bg-[#101014] border border-white/10 p-1 rounded-xl text-xs font-semibold">
          <button
            type="button"
            onClick={() => setPreviewMode('image')}
            className={`flex-1 py-1.5 rounded-lg flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
              previewMode === 'image'
                ? 'bg-[#FF4500] text-white shadow-xs'
                : 'text-[#9A9AA6] hover:text-[#F5F5F7]'
            }`}
          >
            <ImageIcon className="w-3.5 h-3.5" />
            <span>Gambar Struk (Logo)</span>
          </button>
          <button
            type="button"
            onClick={() => setPreviewMode('text')}
            className={`flex-1 py-1.5 rounded-lg flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
              previewMode === 'text'
                ? 'bg-[#FF4500] text-white shadow-xs'
                : 'text-[#9A9AA6] hover:text-[#F5F5F7]'
            }`}
          >
            <FileText className="w-3.5 h-3.5" />
            <span>Teks Monospace</span>
          </button>
        </div>

        {/* Preview Container */}
        {previewMode === 'image' ? (
          <div className="bg-[#101014] p-3 rounded-2xl border border-white/10 flex flex-col items-center justify-center min-h-[240px] max-h-[45vh] overflow-y-auto">
            {isGeneratingImage ? (
              <div className="flex flex-col items-center gap-2 py-8 text-[#9A9AA6]">
                <Loader2 className="w-6 h-6 text-[#FF4500] animate-spin" />
                <span className="text-xs">Merender gambar struk resolusi tinggi...</span>
              </div>
            ) : receiptImageDataUrl ? (
              <img
                src={receiptImageDataUrl}
                alt="Preview Struk"
                className="w-full max-w-[320px] rounded-lg shadow-md border border-white/15 object-contain bg-white"
              />
            ) : (
              <div className="text-xs text-[#9A9AA6] py-6">Gagal memuat gambar struk.</div>
            )}
          </div>
        ) : (
          <div className="bg-[#101014] p-3.5 rounded-2xl border border-white/10 shadow-inner max-h-[45vh] overflow-y-auto font-mono text-[11px] sm:text-xs text-[#F5F5F7] whitespace-pre leading-relaxed selection:bg-[#FF4500]/40">
            {receiptText}
          </div>
        )}

        {/* Notification pill */}
        {shareSuccessNotice && (
          <div className="p-2 bg-emerald-500/15 border border-emerald-500/30 rounded-xl text-emerald-300 text-xs text-center font-medium">
            {shareSuccessNotice}
          </div>
        )}

        {/* Primary Action Buttons */}
        <div className="space-y-2 pt-1">
          {/* Bluetooth Print Button */}
          <button
            id="btn-print-bluetooth"
            onClick={handlePrintBluetooth}
            disabled={isPrintingBt}
            className="w-full py-2.5 px-3 rounded-2xl bg-[#1C1C22] hover:bg-[#23232B] border border-white/15 active:scale-98 text-[#F5F5F7] flex items-center justify-center gap-2 text-xs font-extrabold shadow-md transition-all disabled:opacity-60 cursor-pointer"
          >
            {isPrintingBt ? (
              <Loader2 className="w-4 h-4 animate-spin text-[#FF4500]" />
            ) : (
              <Bluetooth className="w-4 h-4 text-[#FF4500]" />
            )}
            <span>Cetak Langsung via Bluetooth ESC/POS</span>
          </button>

          <div className="grid grid-cols-2 gap-2">
            <button
              id="btn-print-receipt-browser"
              onClick={handlePrintBrowser}
              className="w-full clay-button-primary py-2.5 px-3 flex items-center justify-center gap-1.5 text-xs font-bold shadow-md cursor-pointer"
              title="Cetak lewat dialog browser biasa"
            >
              <Printer className="w-4 h-4" />
              <span>Cetak Browser / USB</span>
            </button>

            <button
              id="btn-share-receipt-wa"
              onClick={handleShareWhatsAppImage}
              disabled={isSharing}
              className="w-full py-2.5 px-3 rounded-2xl bg-emerald-600 hover:bg-emerald-500 active:scale-95 text-white flex items-center justify-center gap-1.5 text-xs font-bold transition-all shadow-md disabled:opacity-50 cursor-pointer"
            >
              {isSharing ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <MessageCircle className="w-4 h-4" />
              )}
              <span>Share WhatsApp</span>
            </button>
          </div>
        </div>

        {/* Secondary Action Controls */}
        <div className="grid grid-cols-2 gap-2 pt-0.5">
          <button
            id="btn-download-receipt-image"
            onClick={handleDownloadImage}
            className="py-2 px-3 rounded-xl bg-[#1C1C22] hover:bg-white/10 border border-white/10 text-[#F5F5F7] text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-[#FF4500]" />
            <span>Unduh File Gambar</span>
          </button>

          <button
            onClick={handleCopyText}
            className="py-2 px-3 rounded-xl bg-[#1C1C22] hover:bg-white/10 border border-white/10 text-[#F5F5F7] text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5 text-[#FF4500]" />}
            <span>{copied ? 'Tersalin!' : 'Salin Teks Struk'}</span>
          </button>
        </div>
      </div>
    </Modal>
  );
};
```

---

## 8. Full Script: `src/services/audioNotification.ts`

```ts
/**
 * Lightweight Web Audio API sound synthesizer for POS / Order alerts
 * Works reliably without downloading external mp3 files
 */
class SoundService {
  private ctx: AudioContext | null = null;

  private getContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  /**
   * Pleasant double-chime for new order
   */
  public playNewOrderChime(): void {
    try {
      const ctx = this.getContext();
      if (!ctx) return;

      const now = ctx.currentTime;
      
      // First tone (523.25 Hz - C5)
      const osc1 = ctx.createOscillator();
      const gain1 = ctx.createGain();
      osc1.type = 'sine';
      osc1.frequency.setValueAtTime(523.25, now);
      gain1.gain.setValueAtTime(0.3, now);
      gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
      osc1.connect(gain1);
      gain1.connect(ctx.destination);
      osc1.start(now);
      osc1.stop(now + 0.35);

      // Second tone (659.25 Hz - E5)
      const osc2 = ctx.createOscillator();
      const gain2 = ctx.createGain();
      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(659.25, now + 0.15);
      gain2.gain.setValueAtTime(0.35, now + 0.15);
      gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.55);
      osc2.connect(gain2);
      gain2.connect(ctx.destination);
      osc2.start(now + 0.15);
      osc2.stop(now + 0.55);

      // Third tone (783.99 Hz - G5)
      const osc3 = ctx.createOscillator();
      const gain3 = ctx.createGain();
      osc3.type = 'sine';
      osc3.frequency.setValueAtTime(783.99, now + 0.3);
      gain3.gain.setValueAtTime(0.4, now + 0.3);
      gain3.gain.exponentialRampToValueAtTime(0.001, now + 0.8);
      osc3.connect(gain3);
      gain3.connect(ctx.destination);
      osc3.start(now + 0.3);
      osc3.stop(now + 0.8);
    } catch {
      // Audio playback fails silently if browser policy blocks autoplay before gesture
    }
  }

  /**
   * Cash register / POS complete sound
   */
  public playSuccessRegister(): void {
    try {
      const ctx = this.getContext();
      if (!ctx) return;

      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(880, now); // A5
      osc.frequency.setValueAtTime(1046.5, now + 0.1); // C6
      gain.gain.setValueAtTime(0.25, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.4);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.4);
    } catch {
      // silent catch
    }
  }
}

export const soundService = new SoundService();
```

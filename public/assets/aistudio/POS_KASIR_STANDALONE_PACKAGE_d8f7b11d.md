# Paket Lengkap Aplikasi Standalone POS Kasir — Dark Obsidian Edition (Siap Pakai untuk New Project AI Studio)

Dokumen tunggal ini berisi **seluruh spesifikasi, panduan koneksi Firebase (`huma-70272`), serta kode sumber lengkap siap kompilasi** untuk membangun **Aplikasi POS Kasir Standalone** di project AI Studio baru (**Cara 1**).

Seluruh desain **Dark Obsidian (`#0A0A0C` / `#141418` / `#1C1C22` / `#F5F5F7` / `#FF4500`)**, **Portion Builder (`PortionConfigModal` + `portionService`)**, **Mix & Match Quantity-Based Pricing (`PricingEngine`)**, **Harga Grosir Bertingkat**, **Hold/Recall (In-App Modal)**, **Split Payment (Cash + QRIS)**, **Member Lookup WA & Tukar Poin**, **Auth Staff `huma-70272`**, serta **Cetak Struk Thermal Bluetooth ESC/POS + Auto-Cut** sudah disatukan menjadi identik 100% dengan aplikasi e-commerce HUMA terbaru.

---

## Panduan Eksekusi Cepat (Cara 1 — New Project di AI Studio)

### Langkah 1: Buat Project Baru & Hubungkan Firebase Existing (`huma-70272`)
1. Buka Google AI Studio Build dan klik **Create New App / New Project** (pilih template **React + Vite**).
2. **PENTING**: Hubungkan project baru ke Firebase Project yang sama dengan aplikasi e-commerce (`huma-70272`) agar `firebase-applet-config.json` terpasang otomatis di root project baru.
   - Pastikan **TIDAK menimpa / mereset `firestore.rules`** maupun database yang sudah berjalan di `huma-70272` jika project baru menawarkan inisialisasi rule kosong, karena aplikasi POS ini berbagi 1 database Firestore & Auth dengan e-commerce.
3. *(Opsional untuk fallback logo offline)*: Salin 3 file gambar berikut dari folder `public/` aplikasi e-commerce ke folder `public/` project baru:
   - `public/huma_brand_logo.png`
   - `public/huma_receipt_logo.png`
   - `public/trimmed_store.png`

### Langkah 2: Unggah / Tempel File Ini ke Project Baru
Unggah file `POS_KASIR_STANDALONE_PACKAGE.md` ke chat AI Studio di project baru tersebut lalu kirim prompt:

> *"Implementasikan seluruh kode file dari `POS_KASIR_STANDALONE_PACKAGE.md` secara persis sesuai struktur foldernya. Pastikan `firebase-applet-config.json` terhubung ke project `huma-70272` tanpa mengubah data/rules Firestore yang sudah ada, install semua dependensi di `package.json`, lalu build & lint hingga lolos tanpa error."*

---

## Struktur Folder Project Baru

```text
├── firebase-applet-config.json        (dari Firebase setup huma-70272)
├── index.html
├── metadata.json
├── package.json
├── tsconfig.json
├── vite.config.ts
├── public/
│   ├── huma_brand_logo.png            (opsional fallback lokal)
│   ├── huma_receipt_logo.png          (opsional fallback lokal)
│   └── trimmed_store.png              (opsional fallback lokal)
└── src/
    ├── App.tsx                        (Standalone POS Auth & Data Shell)
    ├── index.css                      (Dark Obsidian tokens & utilities)
    ├── main.tsx
    ├── types/
    │   └── index.ts
    ├── utils/
    │   └── productUtils.ts
    ├── data/
    │   └── seedData.ts
    ├── context/
    │   └── AuthContext.tsx
    ├── services/
    │   ├── audioNotification.ts
    │   ├── errorService.ts
    │   ├── firebase.ts
    │   ├── firestoreService.ts
    │   ├── portionService.ts
    │   ├── pricingEngine.ts
    │   ├── printerService.ts
    │   ├── receiptService.ts
    │   └── whatsappService.ts
    └── components/
        ├── admin/
        │   └── AdminLoginPage.tsx
        ├── common/
        │   ├── ErrorBoundary.tsx
        │   ├── Modal.tsx
        │   └── QrisPaymentDisplay.tsx
        ├── customer/
        │   ├── PortionConfigModal.tsx
        │   └── ProductModifierModal.tsx
        └── pos/
            ├── PosHoldOrdersModal.tsx
            ├── PosLayout.tsx
            ├── PosPaymentModal.tsx
            └── ThermalReceiptModal.tsx
```

---

## 1. Root Config & Styling (`package.json`, `metadata.json`, `index.html`, `vite.config.ts`, `tsconfig.json`, `src/index.css`, `src/main.tsx`)

### File: `package.json`
```json
{
  "name": "huma-pos-kasir",
  "private": true,
  "version": "1.0.0",
  "type": "module",
  "scripts": {
    "dev": "vite --port=3000 --host=0.0.0.0",
    "build": "vite build",
    "preview": "vite preview",
    "lint": "tsc --noEmit"
  },
  "dependencies": {
    "@tailwindcss/vite": "^4.1.14",
    "@vitejs/plugin-react": "^5.0.4",
    "firebase": "^12.18.0",
    "lucide-react": "^0.546.0",
    "motion": "^12.23.24",
    "react": "^19.0.1",
    "react-dom": "^19.0.1",
    "vite": "^6.2.3"
  },
  "devDependencies": {
    "@types/node": "^22.14.0",
    "@types/react": "^19.2.18",
    "@types/react-dom": "^19.2.7",
    "autoprefixer": "^10.4.21",
    "tailwindcss": "^4.1.14",
    "typescript": "~5.8.2"
  }
}
```

### File: `metadata.json`
```json
{
  "name": "HUMA POS Kasir",
  "description": "Aplikasi POS Kasir Standalone Dark Obsidian untuk HUMA Food — Portion Builder, Mix & Match, Grosir, Hold/Recall, Split Payment, Loyalty Member, dan Cetak Struk Thermal Bluetooth ESC/POS.",
  "requestFramePermissions": []
}
```

### File: `index.html`
```html
<!doctype html>
<html lang="id">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>HUMA POS Kasir — Dark Obsidian Edition</title>
    <link rel="icon" type="image/png" href="/huma_brand_logo.png" />
    <meta name="description" content="Aplikasi POS Kasir Standalone untuk HUMA Food. Terintegrasi langsung dengan database Firestore huma-70272." />
    <meta property="og:title" content="HUMA POS Kasir — Dark Obsidian Edition" />
    <meta property="og:description" content="Aplikasi POS Kasir Standalone untuk HUMA Food. Portion Builder, Mix & Match, Split Payment, dan Cetak Thermal Bluetooth." />
    <meta property="og:type" content="website" />
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=Outfit:wght@500;600;700;800&display=swap" rel="stylesheet">
  </head>
  <body class="bg-[#0A0A0C] text-[#F5F5F7] antialiased selection:bg-[#FF4500] selection:text-white">
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
```

### File: `vite.config.ts`
```ts
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { defineConfig } from 'vite';

export default defineConfig(() => {
  return {
    plugins: [react(), tailwindcss()],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      hmr: process.env.DISABLE_HMR !== 'true',
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
    build: {
      rollupOptions: {
        output: {
          manualChunks: {
            'vendor-react': ['react', 'react-dom'],
            'vendor-firebase': ['firebase/app', 'firebase/auth', 'firebase/firestore'],
            'vendor-motion': ['motion'],
            'vendor-icons': ['lucide-react'],
          },
        },
      },
    },
  };
});
```

### File: `tsconfig.json`
```json
{
  "compilerOptions": {
    "target": "ES2022",
    "experimentalDecorators": true,
    "useDefineForClassFields": false,
    "module": "ESNext",
    "lib": [
      "ES2022",
      "DOM",
      "DOM.Iterable"
    ],
    "skipLibCheck": true,
    "moduleResolution": "bundler",
    "isolatedModules": true,
    "moduleDetection": "force",
    "allowJs": true,
    "jsx": "react-jsx",
    "paths": {
      "@/*": [
        "./*"
      ]
    },
    "allowImportingTsExtensions": true,
    "noEmit": true
  }
}
```

### File: `src/index.css`
```css
@import "tailwindcss";

@layer base {
  :root {
    --primary: #F5F5F7;
    --accent: #FF4500;
    --secondary: #FF7847;
    --bg-main: #0A0A0C;
    --surface-card: #141418;
    --surface-elevated: #1C1C22;
    --border-subtle: rgba(255, 255, 255, 0.08);
  }

  html {
    color-scheme: dark;
  }

  body {
    font-family: 'Plus Jakarta Sans', system-ui, -apple-system, sans-serif;
    background-color: var(--bg-main);
    color: var(--primary);
    -webkit-tap-highlight-color: transparent;
  }

  h1, h2, h3, .font-heading {
    font-family: 'Outfit', 'Plus Jakarta Sans', sans-serif;
  }
}

/* Jet Black Tactile Card & Flame Orange UI utilities */
@layer components {
  .clay-card {
    background: #141418;
    border-radius: 1.25rem;
    box-shadow:
      0 14px 32px -10px rgba(0, 0, 0, 0.78),
      0 6px 14px -6px rgba(0, 0, 0, 0.58),
      inset 0 1px 0 0 rgba(255, 255, 255, 0.06);
    border: 1px solid rgba(255, 255, 255, 0.08);
  }

  .clay-card-interactive {
    transition: transform 0.22s cubic-bezier(0.34, 1.56, 0.64, 1),
      box-shadow 0.22s ease,
      border-color 0.22s ease;
  }

  .clay-card-interactive:hover,
  .clay-card-interactive:active {
    transform: translateY(-2px);
    border-color: rgba(255, 69, 0, 0.45);
    box-shadow:
      0 6px 14px -3px rgba(0, 0, 0, 0.82),
      0 18px 34px -8px rgba(0, 0, 0, 0.9),
      0 0 18px -6px rgba(255, 69, 0, 0.18),
      inset 0 1px 0 0 rgba(255, 255, 255, 0.24);
  }

  .clay-button-primary {
    background: linear-gradient(135deg, #FF5A1F 0%, #FF4500 55%, #D93800 100%);
    color: #FFFFFF;
    border-radius: 9999px;
    font-weight: 700;
    box-shadow:
      0 8px 20px -4px rgba(255, 69, 0, 0.45),
      inset 0 1px 1px 0 rgba(255, 255, 255, 0.28),
      inset 0 -2px 0 0 rgba(0, 0, 0, 0.22);
    transition: all 0.18s cubic-bezier(0.34, 1.56, 0.64, 1);
  }

  .clay-button-primary:hover {
    filter: brightness(1.07);
    transform: translateY(-1px);
    box-shadow:
      0 12px 24px -4px rgba(255, 69, 0, 0.55),
      inset 0 1px 1px 0 rgba(255, 255, 255, 0.32);
  }

  .clay-button-primary:active {
    transform: translateY(1px) scale(0.98);
    box-shadow:
      0 4px 10px -2px rgba(255, 69, 0, 0.35),
      inset 0 2px 2px 0 rgba(0, 0, 0, 0.25);
  }

  .clay-button-secondary {
    background: #1C1C22;
    color: #F5F5F7;
    border: 1px solid rgba(255, 255, 255, 0.12);
    border-radius: 9999px;
    font-weight: 600;
    box-shadow:
      0 6px 14px -4px rgba(0, 0, 0, 0.5),
      inset 0 1px 0 0 rgba(255, 255, 255, 0.06);
    transition: all 0.18s ease;
  }

  .clay-button-secondary:hover {
    background: #24242C;
    border-color: rgba(255, 69, 0, 0.4);
    transform: translateY(-1px);
  }

  .clay-button-secondary:active {
    transform: translateY(1px) scale(0.98);
  }

  .clay-button-accent {
    background: linear-gradient(135deg, #25252D 0%, #141418 100%);
    color: #F5F5F7;
    border: 1px solid rgba(255, 255, 255, 0.14);
    border-radius: 9999px;
    font-weight: 700;
    box-shadow:
      0 8px 18px -4px rgba(0, 0, 0, 0.65),
      inset 0 1px 0 0 rgba(255, 255, 255, 0.08);
    transition: all 0.18s ease;
  }

  .clay-button-accent:hover {
    transform: translateY(-1px);
    border-color: rgba(255, 69, 0, 0.45);
  }

  /* Liquid dark glass navigation bar */
  .liquid-nav {
    backdrop-filter: blur(18px);
    -webkit-backdrop-filter: blur(18px);
    background: rgba(14, 14, 18, 0.88);
    border: 1px solid rgba(255, 255, 255, 0.09);
    box-shadow:
      0 14px 34px -10px rgba(0, 0, 0, 0.8),
      inset 0 1px 0 0 rgba(255, 255, 255, 0.06);
  }
}

/* Hide scrollbars cleanly while preserving touch smooth scroll */
.no-scrollbar::-webkit-scrollbar {
  display: none;
}
.no-scrollbar {
  -ms-overflow-style: none;
  scrollbar-width: none;
}

/* Smooth GPU-composited floating animations */
@keyframes smoothFloat {
  0%, 100% {
    transform: translate3d(0, 0, 0);
  }
  50% {
    transform: translate3d(0, -5px, 0);
  }
}

@keyframes smoothFloatPanel {
  0%, 100% {
    transform: translate3d(0, 0, 0);
  }
  50% {
    transform: translate3d(0, -3.5px, 0);
  }
}

@keyframes softShake {
  0%, 100% { transform: translate3d(0, 0, 0); }
  20% { transform: translate3d(-4px, 0, 0); }
  40% { transform: translate3d(4px, 0, 0); }
  60% { transform: translate3d(-3px, 0, 0); }
  80% { transform: translate3d(3px, 0, 0); }
}

@keyframes smoothFloatShadow {
  0%, 100% {
    transform: translate3d(0, 10px, -28px) scale(1);
    opacity: 0.92;
  }
  50% {
    transform: translate3d(0, 12px, -28px) scale(0.92);
    opacity: 0.68;
  }
}

.smooth-float {
  animation: smoothFloat 3.6s cubic-bezier(0.45, 0.05, 0.55, 0.95) infinite;
  will-change: transform;
}

.smooth-float-shadow {
  animation: smoothFloatShadow 3.6s cubic-bezier(0.45, 0.05, 0.55, 0.95) infinite;
  will-change: transform, opacity;
}

.smooth-float-panel {
  animation: smoothFloatPanel 4.2s cubic-bezier(0.45, 0.05, 0.55, 0.95) infinite;
  will-change: transform;
}

.smooth-float:hover,
.smooth-float-panel:hover,
.smooth-float-panel:focus-within {
  animation-play-state: paused;
}

.group:hover .smooth-float-shadow {
  animation-play-state: paused;
}

.animate-shake {
  animation: softShake 0.32s cubic-bezier(0.36, 0.07, 0.19, 0.97) both;
}

@media (prefers-reduced-motion: reduce) {
  .smooth-float,
  .smooth-float-shadow,
  .smooth-float-panel,
  .animate-shake {
    animation: none !important;
    will-change: auto;
  }
}
```

### File: `src/main.tsx`
```tsx
import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import { ErrorBoundary } from './components/common/ErrorBoundary';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </StrictMode>,
);
```

---

## 2. Entry Shell (`src/App.tsx`)

### File: `src/App.tsx`
```tsx
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import {
  Product,
  Category,
  ModifierGroup,
  Order,
  Promo,
  StoreSettings,
} from './types';
import { FirestoreService } from './services/firestoreService';
import { soundService } from './services/audioNotification';
import { AdminLoginPage } from './components/admin/AdminLoginPage';
import { PosLayout } from './components/pos/PosLayout';
import { Loader2, ShieldAlert } from 'lucide-react';

function PosStandaloneShell() {
  const { currentUser, adminProfile, isLoading: isAuthLoading, canAccess, logout } = useAuth();
  const isAuthenticated = !!currentUser && !!adminProfile;
  const hasPosAccess = isAuthenticated && canAccess(['SUPER_ADMIN', 'ADMIN', 'MANAGER', 'CASHIER']);

  const cachedCatalog = FirestoreService.getCachedCatalogSync();
  const [products, setProducts] = useState<Product[]>(() => cachedCatalog.products || []);
  const [categories, setCategories] = useState<Category[]>(() => cachedCatalog.categories || []);
  const [modifierGroups, setModifierGroups] = useState<ModifierGroup[]>(
    () => cachedCatalog.modifierGroups || []
  );
  const [promos, setPromos] = useState<Promo[]>(() => cachedCatalog.promos || []);
  const [settings, setSettings] = useState<StoreSettings | null>(
    () => cachedCatalog.settings || null
  );
  const [pendingWebOrdersCount, setPendingWebOrdersCount] = useState<number>(0);
  const [isCatalogLoading, setIsCatalogLoading] = useState<boolean>(
    () => !cachedCatalog.products || cachedCatalog.products.length === 0
  );

  const previousPendingCountRef = useRef<number>(0);

  const loadMasterData = useCallback(async (forceRefresh = false) => {
    try {
      const [prods, cats, mods, sets, prms] = await Promise.all([
        FirestoreService.getProducts(forceRefresh),
        FirestoreService.getCategories(forceRefresh),
        FirestoreService.getModifierGroups(forceRefresh),
        FirestoreService.getStoreSettings(forceRefresh),
        FirestoreService.getPromos(forceRefresh),
      ]);
      setProducts(prods);
      setCategories(cats);
      setModifierGroups(mods);
      setSettings(sets);
      setPromos(prms);
    } catch (err) {
      console.error('[HUMA POS] Error loading catalog data:', err);
    } finally {
      setIsCatalogLoading(false);
    }
  }, []);

  useEffect(() => {
    let mounted = true;
    let unsubSettings: (() => void) | null = null;

    loadMasterData(false).finally(() => {
      if (!mounted) return;
      unsubSettings = FirestoreService.subscribeStoreSettings((updatedSettings) => {
        if (mounted) {
          setSettings(updatedSettings);
        }
      });
    });

    return () => {
      mounted = false;
      if (unsubSettings) unsubSettings();
    };
  }, [loadMasterData]);

  // Listen to incoming pending orders for live chime alert at cashier counter
  useEffect(() => {
    if (!hasPosAccess) return;

    const unsubOrders = FirestoreService.subscribeToOrders((orders: Order[]) => {
      const pendingCount = orders.filter((o) => o.status === 'PENDING').length;
      if (
        pendingCount > previousPendingCountRef.current &&
        previousPendingCountRef.current > 0
      ) {
        soundService.playNewOrderChime();
      }
      previousPendingCountRef.current = pendingCount;
      setPendingWebOrdersCount(pendingCount);
    });

    return () => unsubOrders();
  }, [hasPosAccess]);

  if (isAuthLoading) {
    return (
      <div className="min-h-screen bg-[#0A0A0C] text-[#F5F5F7] flex flex-col items-center justify-center gap-3">
        <Loader2 className="w-8 h-8 text-[#FF4500] animate-spin" />
        <p className="text-xs font-bold text-[#9A9AA6]">Memverifikasi sesi kasir...</p>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <AdminLoginPage
        settings={settings}
        onSuccess={() => {
          void loadMasterData(true);
        }}
      />
    );
  }

  if (!hasPosAccess) {
    return (
      <div className="min-h-screen bg-[#0A0A0C] text-[#F5F5F7] flex items-center justify-center p-4">
        <div className="clay-card max-w-md w-full p-6 text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-rose-500/15 border border-rose-500/30 text-rose-400 flex items-center justify-center mx-auto">
            <ShieldAlert className="w-6 h-6" />
          </div>
          <h2 className="font-heading font-extrabold text-base text-[#F5F5F7]">
            Akses Kasir Ditolak
          </h2>
          <p className="text-xs text-[#9A9AA6]">
            Akun Anda tidak memiliki role kasir atau admin untuk mengakses portal POS.
          </p>
          <button
            type="button"
            onClick={() => void logout()}
            className="clay-button-primary px-5 py-2.5 text-xs font-bold cursor-pointer"
          >
            Keluar &amp; Ganti Akun
          </button>
        </div>
      </div>
    );
  }

  if (isCatalogLoading && products.length === 0) {
    return (
      <div className="min-h-screen bg-[#0A0A0C] text-[#F5F5F7] flex flex-col items-center justify-center gap-3">
        <Loader2 className="w-8 h-8 text-[#FF4500] animate-spin" />
        <p className="text-xs font-bold text-[#9A9AA6]">Memuat katalog &amp; aturan promo POS...</p>
      </div>
    );
  }

  return (
    <PosLayout
      products={products}
      categories={categories}
      modifierGroups={modifierGroups}
      settings={settings}
      promos={promos}
      pendingWebOrdersCount={pendingWebOrdersCount}
      onRefreshCatalog={() => loadMasterData(true)}
      onLogout={logout}
    />
  );
}

export default function App() {
  return (
    <AuthProvider>
      <PosStandaloneShell />
    </AuthProvider>
  );
}
```

---

## 3. Types, Utilities & Seed Fallback

### File: `src/types/index.ts`
```ts
/**
 * HUMA F&B Commerce & POS System - Data Types & Models
 * Production-ready TypeScript definitions
 */

export type Role = 'SUPER_ADMIN' | 'ADMIN' | 'MANAGER' | 'CASHIER';

export type StoreStatusType = 'OPEN' | 'CLOSED' | 'TEMPORARILY_CLOSED' | 'FORCE_OPEN' | 'FORCE_CLOSED';

export type ServiceType = 'DELIVERY' | 'TAKEAWAY' | 'DINE_IN';

export type PaymentMethod = 'CASH' | 'COD' | 'QRIS' | 'BANK_TRANSFER' | 'MULTI';

export type OrderStatus = 
  | 'PENDING' 
  | 'CONFIRMED' 
  | 'PREPARING' 
  | 'READY' 
  | 'OUT_FOR_DELIVERY' 
  | 'COMPLETED' 
  | 'CANCELLED' 
  | 'REFUNDED';

export interface AdminUser {
  uid: string;
  email: string;
  name: string;
  role: Role;
  isActive: boolean;
  createdAt: string;
  lastLoginAt?: string;
}

export interface OperatingHours {
  open: string; // e.g. "09:00"
  close: string; // e.g. "21:00"
  days: number[]; // [0, 1, 2, 3, 4, 5, 6] (0 = Sunday)
}

export interface StoreSettings {
  storeName: string;
  tagline: string;
  address: string;
  whatsapp: string;
  logoUrl?: string;
  receiptLogoUrl?: string;
  qrisImageUrl?: string;
  barcodeImageUrl?: string;
  googleMapsUrl?: string;
  googleReviewUrl?: string;
  isGoogleReviewEnabled?: boolean;
  isGoFoodEnabled?: boolean;
  goFoodUrl?: string;
  goFoodLabel?: string;
  operatingHours: OperatingHours;
  manualStatusOverride?: StoreStatusType | 'AUTO';
  isOrderingEnabled: boolean;
  minOrderAmount: number;
  autoCutEnabled?: boolean;
  paperWidth?: '58mm' | '80mm';
  // Payment Settings
  isCodEnabled?: boolean;
  codInstructions?: string;
  isQrisEnabled?: boolean;
  qrisInstructions?: string;
  isTransferEnabled?: boolean;
  bankName?: string;
  accountNumber?: string;
  accountHolder?: string;
  transferInstructions?: string;
  // Point Loyalty Settings
  isPointsEnabled?: boolean;
  isGiftBoxEnabled?: boolean; // Toggle for Kotak Hadiah icon on customer storefront
  pointsPerRupiah?: number; // e.g. 10000 = Rp 10.000 -> 1 poin
  minOrderForPoints?: number; // e.g. 10000
  pointsRedeemRate?: number; // e.g. 100 = 1 poin -> Rp 100 diskon (100 poin = Rp 10.000)
  pointsRounding?: 'FLOOR' | 'ROUND';
  maxPointsPerOrder?: number;
  // Footer Customization Settings
  footerDescription?: string;
  footerDeliveryNote?: string;
  footerBottomNote?: string;
  footerCopyright?: string;
  isFooterEnabled?: boolean;
  footerShowPlatforms?: boolean;
  // Receipt Thermal Footer Customization Settings
  receiptFooterMessage?: string; // e.g. "Terima kasih atas pesanan Anda!"
  receiptFooterNote?: string; // e.g. "Simpan struk ini sebagai bukti transaksi"
  receiptFooterShowTagline?: boolean; // toggle whether to print store tagline in receipt footer
  receiptFooterCustomText?: string; // optional extra lines/promotions at footer
  receiptFooterShowGoogleReview?: boolean; // toggle google review prompt at footer
}

export interface PlatformLink {
  id: string;
  name: string; // 'GoFood' | 'ShopeeFood' | 'GrabFood' | string
  url: string;
  logoUrl?: string;
  isActive: boolean;
}

export interface Banner {
  id: string;
  title: string;
  subtitle?: string;
  imageUrl: string;
  targetUrl?: string;
  ctaText?: string;
  isActive: boolean;
  sortOrder: number;
}

export interface CategoryOrderingConfig {
  groupingEnabled?: boolean;
  modifierEnabled?: boolean;
  modifierScope?: 'group' | 'item' | string;
  modifierGroupId?: string;
  modifierRequired?: boolean;
  modifierMinSelection?: number;
  modifierMaxSelection?: number;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  icon?: string;
  iconName?: string;
  imageUrl?: string;
  sortOrder: number;
  isActive: boolean;
  // Batch / Portion Modifier Configuration
  batchModifierEnabled?: boolean;
  batchModifierGroupId?: string;
  batchModifierRequired?: boolean;
  batchModifierMinSelection?: number;
  batchModifierMaxSelection?: number;
  batchModifierMode?: 'UNIFORM' | 'PER_ITEM' | 'POOL';
  orderingConfig?: CategoryOrderingConfig;
}

export interface WholesaleRule {
  minQty: number;
  maxQty?: number; // undefined means unbounded
  price: number;
}

export interface ModifierItem {
  id: string;
  name: string;
  price: number;
  isActive: boolean;
  sortOrder: number;
  isAvailable?: boolean;
  status?: 'AVAILABLE' | 'SOLD_OUT';
  stockEnabled?: boolean;
  stock?: number;
}

export interface ModifierGroup {
  id: string;
  name: string;
  description?: string;
  isRequired: boolean;
  minSelection: number;
  maxSelection: number;
  items: ModifierItem[];
  isActive: boolean;
}

export interface BatchModifierOption {
  modifierId: string;
  modifierName: string;
  quantity: number;
  price: number;
}

export interface BatchModifierSelection {
  categoryId: string;
  categoryName: string;
  modifierGroupId: string;
  modifierGroupName: string;
  options: BatchModifierOption[];
  totalAllocated: number;
  targetQuantity: number;
  required?: boolean;
  minSelections?: number;
  maxSelections?: number;
  selectedModifiers?: {
    modifierId: string;
    modifierName: string;
    price?: number;
  }[];
}

export interface Product {
  id: string;
  name: string;
  normalizedName?: string;
  sku?: string;
  categoryId: string;
  description: string;
  price: number; // Base price
  costPrice?: number;
  imageUrl: string;
  isActive: boolean;
  isAvailable: boolean;
  isPopular?: boolean;
  stockEnabled?: boolean;
  stock?: number;
  wholesaleEnabled: boolean;
  wholesaleRules?: WholesaleRule[];
  modifierGroupIds?: string[];
  sortOrder?: number;
  createdAt?: string;
  updatedAt?: string;
  isDuplicate?: boolean;
  canonicalProductId?: string;
}

export interface SelectedModifier {
  groupId: string;
  groupName: string;
  item: ModifierItem;
}

export interface PortionComponent {
  productId: string;
  productName: string;
  productImage?: string;
  sku?: string;
  categoryId?: string;
  basePrice: number;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
}

export interface PortionModifier {
  groupId: string;
  groupName: string;
  modifierId: string;
  modifierName: string;
  price: number;
}

export interface CartPortion {
  portionId: string;
  parentProductId?: string;
  parentName: string;
  categoryId: string;
  categoryName: string;
  components: PortionComponent[];
  modifiers: PortionModifier[];
  notes?: string;
  subtotal: number;
}

export interface CartItem {
  cartItemId: string; // Unique hash/id for cart line (equals portionId when isPortion is true)
  productId: string;
  productName: string;
  productImage: string;
  basePrice: number;
  unitPrice: number; // After wholesale calculation (or portion subtotal when isPortion is true)
  quantity: number;
  selectedModifiers: SelectedModifier[];
  modifiersPrice: number;
  lineTotal: number;
  notes?: string;
  categoryId?: string;
  isPortion?: boolean;
  portion?: CartPortion;
}

export interface DeliveryArea {
  id: string;
  name: string;
  description?: string;
  deliveryFee: number;
  minOrderAmount: number;
  estimatedDeliveryMinutes: number;
  isActive: boolean;
}

export type PromoType = 'PERCENTAGE' | 'FIXED' | 'FREE_DELIVERY' | 'MIX_MATCH';

export interface Promo {
  id: string;
  code: string;
  name: string;
  description?: string;
  type: PromoType;
  value: number; // % discount (e.g. 10) or fixed amount (e.g. 5000) or promo price per item
  minPurchase: number;
  maxDiscount?: number;
  discountType?: PromoType;
  discountValue?: number;
  minOrderAmount?: number;
  maxDiscountAmount?: number;
  startDate?: string;
  endDate?: string;
  usageLimit?: number;
  usedCount: number;
  isActive: boolean;
  // Mix & Match Quantity-Based Pricing settings
  isMixMatch?: boolean;
  mixMatchProductIds?: string[];
  mixMatchCategoryIds?: string[];
  mixMatchMinQty?: number;
  mixMatchQuantity?: number; // Compatibility alias with minQty
  mixMatchDiscountType?: 'FIXED' | 'PERCENTAGE' | 'FIXED_PRICE';
  mixMatchDiscountValue?: number;
  mixMatchPromoPrice?: number; // Official Promo Price per Pcs
  mixMatchPriceType?: 'PER_ITEM' | 'PACKAGE';
  mixMatchAllowSameProduct?: boolean;
}

export interface SplitPayment {
  method: PaymentMethod;
  amount: number;
}

export interface OrderCustomer {
  name: string;
  whatsapp: string; // optional, "-" if empty
  address?: string;
  notes?: string;
}

export interface Order {
  id: string;
  orderNumber: string; // e.g. #HF-000125
  createdAt: string;
  updatedAt?: string;
  source: 'WEB' | 'POS';
  status: OrderStatus;
  customer: OrderCustomer;
  serviceType: ServiceType;
  deliveryAreaId?: string;
  deliveryAreaName?: string;
  items: CartItem[];
  subtotal: number;
  discount: number;
  promoCode?: string;
  deliveryFee: number;
  total: number;
  paymentMethod: PaymentMethod;
  splitPayments?: SplitPayment[];
  amountPaid: number;
  change: number;
  cashierName?: string;
  idempotencyKey?: string;
  cancellationReason?: string;
  batchModifiers?: BatchModifierSelection[];
}

export interface DailyAnalytics {
  date: string; // YYYY-MM-DD
  totalRevenue: number;
  orderCount: number;
  completedOrders: number;
  cancelledOrders: number;
  posOrders: number;
  webOrders: number;
  deliveryFeeTotal: number;
  discountsTotal: number;
  paymentBreakdown: Record<string, number>;
  popularProducts: Record<string, { name: string; qty: number; revenue: number }>;
}

export interface AuditLog {
  id: string;
  actorId: string;
  actorEmail: string;
  actorRole: Role;
  action: string;
  targetType: string;
  targetId: string;
  timestamp: string;
  metadata?: Record<string, any>;
}

export interface PrinterSettings {
  printerType: 'BROWSER' | 'BLUETOOTH' | 'IMAGE';
  paperWidth: '58mm' | '80mm';
  autoPrintAfterOrder: boolean;
  printLogo: boolean;
  footerText: string;
}

/* =========================================================================
 * CUSTOMER & LOYALTY POINT SYSTEM (ADMIN-ONLY VISIBILITY FOR POINTS)
 * ========================================================================= */

export type CustomerStatus = 'ACTIVE' | 'INACTIVE';

export interface Customer {
  id: string;
  name: string;
  whatsapp: string; // unique identifier key
  address?: string;
  notes?: string;
  status: CustomerStatus;
  totalSpent: number;
  totalOrders: number;
  pointsBalance: number; // PRIVACY: Only accessible by staff/admin
  totalPointsEarned: number;
  createdAt: string;
  updatedAt: string;
}

export type PointLedgerType = 'EARN' | 'REDEEM' | 'ADJUSTMENT' | 'EXPIRED' | 'REVERSAL';
export type PointSource =
  | 'ORDER'
  | 'ADMIN_MANUAL'
  | 'REDEEM_DISCOUNT'
  | 'REDEEM_PRODUCT'
  | 'INSTANT_REDEEM'
  | 'ORDER_CANCELLED';

export interface PointLedgerEntry {
  id: string;
  customerId: string;
  customerName?: string;
  type: PointLedgerType;
  amount: number; // positive for EARN / +ADJUSTMENT, negative for REDEEM / REVERSAL
  balanceBefore: number;
  balanceAfter: number;
  source: PointSource;
  orderId?: string;
  rewardId?: string;
  rewardName?: string;
  note: string;
  createdAt: string;
  createdBy: string; // Admin UID or 'SYSTEM'
}

export type RewardType = 'DISCOUNT' | 'PRODUCT';

export interface RewardItem {
  id: string;
  name: string;
  type: RewardType;
  pointsCost: number;
  discountValue?: number; // Rupiah amount if type is DISCOUNT
  productId?: string; // Linked menu item if type is PRODUCT
  productName?: string;
  imageUrl?: string;
  description?: string;
  stock?: number; // Optional stock limit (e.g., max 50 units)
  isActive: boolean;
  validUntil?: string;
  redeemCount: number;
  createdAt: string;
}

export interface PointRedemption {
  id: string;
  redemptionCode?: string;
  customerId: string;
  customerName: string;
  customerPhone?: string;
  rewardId: string;
  rewardName: string;
  type: RewardType;
  pointsSpent: number;
  discountAmount?: number;
  productId?: string;
  productName?: string;
  orderId?: string;
  pointsBalanceAfter?: number;
  createdAt: string;
  createdBy: string;
  status: 'COMPLETED' | 'CANCELLED';
}
```

### File: `src/utils/productUtils.ts`
```ts
/**
 * HUMA Anti-Duplicate Product & Data Integrity Engine
 * Production-ready utility for product name normalization, SKU validation,
 * duplicate detection, and safe catalog deduplication.
 */

import { Product, Order } from '../types';

/**
 * Normalizes product name according to master anti-duplicate specification:
 * 1. Trim leading and trailing whitespace
 * 2. Lowercase
 * 3. Collapse multiple whitespace into a single space
 * 4. Clean leading/trailing punctuation while preserving standard culinary modifiers like (pedas) or &
 */
export function normalizeProductName(name: string | null | undefined): string {
  if (!name || typeof name !== 'string') return '';
  return name
    .trim()
    .toLowerCase()
    .replace(/[\r\n\t]+/g, ' ')
    .replace(/\s+/g, ' ')
    .replace(/^["'“”‘’`]+|["'“”‘’`]+$/g, '')
    .trim();
}

/**
 * Normalizes SKU:
 * 1. Trim whitespace
 * 2. Uppercase
 * 3. Collapse internal multiple spaces into single dash or space
 */
export function normalizeSku(sku: string | null | undefined): string {
  if (!sku || typeof sku !== 'string') return '';
  return sku
    .trim()
    .toUpperCase()
    .replace(/\s+/g, '-')
    .replace(/[^A-Z0-9_\-\.]/g, '');
}

/**
 * Generates a collision-free, safe Firestore document ID for unique registry documents.
 */
export function getSafeRegistryDocId(type: 'name' | 'sku', value: string): string {
  const sanitized = encodeURIComponent(value).replace(/%/g, '_').slice(0, 150);
  return `${type}_${sanitized}`;
}

export interface DuplicateCheckResult {
  isDuplicate: boolean;
  duplicateType?: 'NAME' | 'SKU';
  existingProduct?: Product;
  message?: string;
}

/**
 * Client & business-logic duplicate detection against existing active products.
 * Guarantees self-exclusion when updating an existing product (id === candidate.id).
 */
export function checkProductDuplicate(
  candidate: { name: string; sku?: string; id?: string },
  existingProducts: Product[]
): DuplicateCheckResult {
  const normName = normalizeProductName(candidate.name);
  const normSku = normalizeSku(candidate.sku);

  if (!normName) {
    return { isDuplicate: false };
  }

  for (const existing of existingProducts) {
    // Self-exclusion rule: a product is never duplicate of itself
    if (candidate.id && existing.id === candidate.id) {
      continue;
    }

    // Name check
    const existingNormName = existing.normalizedName || normalizeProductName(existing.name);
    if (existingNormName === normName) {
      return {
        isDuplicate: true,
        duplicateType: 'NAME',
        existingProduct: existing,
        message: `Produk dengan nama '${existing.name}' sudah tersedia. Silakan gunakan produk yang sudah ada atau ubah nama produk.`,
      };
    }

    // SKU check (if candidate has an SKU)
    if (normSku && existing.sku) {
      const existingNormSku = normalizeSku(existing.sku);
      if (existingNormSku === normSku) {
        return {
          isDuplicate: true,
          duplicateType: 'SKU',
          existingProduct: existing,
          message: `SKU '${normSku}' sudah digunakan oleh produk '${existing.name}'.`,
        };
      }
    }
  }

  return { isDuplicate: false };
}

export function hasRealProductImage(imageUrl: string | null | undefined): boolean {
  if (!imageUrl || typeof imageUrl !== 'string') return false;
  const trimmed = imageUrl.trim();
  if (!trimmed) return false;
  if (trimmed === '/trimmed_store.png') return false;
  // Known broken/seed placeholder URLs that fail to render real menu photos
  if (/^https?:\/\/ibb\.co(\.com)?\/[a-zA-Z0-9]+$/i.test(trimmed)) return false;
  if (trimmed.includes('photo-1546069901-ba9599a7e63c')) return false;
  return true;
}

export interface DuplicateGroup {
  normalizedKey: string;
  normalizedName: string;
  type: 'NAME' | 'SKU';
  canonicalProduct: Product;
  canonical: Product;
  duplicates: Product[];
  items: Product[];
  referencedInOrdersCount: number;
}

export interface CatalogAuditResult {
  totalScanned: number;
  duplicateGroupsCount: number;
  duplicateCount: number;
  activeDuplicatesFound: number;
  duplicateGroups: DuplicateGroup[];
  groups: DuplicateGroup[];
  allDuplicateProductIds: string[];
  duplicateProductIds: string[];
  canonicalMapping: Record<string, string>;
}

export interface CatalogAuditOptions {
  validCategoryIds?: string[] | Set<string>;
  protectedProductIds?: string[] | Set<string>;
}

/**
 * Audit existing catalog for duplicate products without destroying historical transaction integrity.
 * Identifies duplicate clusters, selects canonical products, and identifies order/promo references.
 */
export function auditCatalogDuplicates(
  products: Product[],
  orders: Order[] = [],
  options: CatalogAuditOptions = {}
): CatalogAuditResult {
  const referencedProductIds = new Set<string>();
  for (const o of orders) {
    for (const it of o.items || []) {
      if (it.productId) {
        referencedProductIds.add(it.productId);
      }
    }
  }

  const validCatSet = options.validCategoryIds
    ? options.validCategoryIds instanceof Set
      ? options.validCategoryIds
      : new Set(options.validCategoryIds)
    : null;

  const protectedSet = options.protectedProductIds
    ? options.protectedProductIds instanceof Set
      ? options.protectedProductIds
      : new Set(options.protectedProductIds)
    : null;

  const nameMap = new Map<string, { displayNorm: string; items: Product[] }>();

  for (const p of products) {
    const norm = p.normalizedName || normalizeProductName(p.name);
    if (!norm) continue;
    // Collapse whitespace and punctuation so variants like "Segar Dingin" & "Segardingin" group together
    const collapsed = norm.replace(/[^a-z0-9]/g, '') || norm;
    const entry = nameMap.get(collapsed);
    if (entry) {
      entry.items.push(p);
      // Prefer spaced/readable normalizedName as display label
      if (norm.includes(' ') && !entry.displayNorm.includes(' ')) {
        entry.displayNorm = norm;
      }
    } else {
      nameMap.set(collapsed, { displayNorm: norm, items: [p] });
    }
  }

  const duplicateGroups: DuplicateGroup[] = [];
  const allDuplicateProductIds: string[] = [];
  const canonicalMapping: Record<string, string> = {};
  let activeDuplicatesCount = 0;

  for (const [collapsedKey, entry] of nameMap.entries()) {
    const group = entry.items;
    if (group.length <= 1) continue;

    // Pick canonical:
    // 1. Active product
    // 2. Valid category (if validCategoryIds provided)
    // 3. Referenced in active promos or historical orders
    // 4. Real non-placeholder image (uploaded WebP/Storage > external URL > placeholder)
    // 5. Data completeness (description, wholesale rules, modifiers, stock tracking)
    // 6. Oldest creation date as tie-breaker
    const sorted = [...group].sort((a, b) => {
      const aActive = a.isActive !== false;
      const bActive = b.isActive !== false;
      if (aActive && !bActive) return -1;
      if (!aActive && bActive) return 1;

      if (validCatSet) {
        const aCatValid = Boolean(a.categoryId && validCatSet.has(a.categoryId));
        const bCatValid = Boolean(b.categoryId && validCatSet.has(b.categoryId));
        if (aCatValid !== bCatValid) return aCatValid ? -1 : 1;
      }

      const aProtected =
        (protectedSet ? protectedSet.has(a.id) : false) || referencedProductIds.has(a.id);
      const bProtected =
        (protectedSet ? protectedSet.has(b.id) : false) || referencedProductIds.has(b.id);
      if (aProtected !== bProtected) return aProtected ? -1 : 1;

      const aRealImg = hasRealProductImage(a.imageUrl);
      const bRealImg = hasRealProductImage(b.imageUrl);
      if (aRealImg !== bRealImg) return aRealImg ? -1 : 1;

      const aImgQuality = aRealImg
        ? a.imageUrl.startsWith('data:') || a.imageUrl.includes('firebasestorage')
          ? 2
          : 1
        : 0;
      const bImgQuality = bRealImg
        ? b.imageUrl.startsWith('data:') || b.imageUrl.includes('firebasestorage')
          ? 2
          : 1
        : 0;
      if (aImgQuality !== bImgQuality) return bImgQuality - aImgQuality;

      const aScore =
        (a.description ? 1 : 0) +
        (a.wholesaleRules?.length || 0) +
        (a.modifierGroupIds?.length || 0) +
        (a.stockEnabled ? 1 : 0);
      const bScore =
        (b.description ? 1 : 0) +
        (b.wholesaleRules?.length || 0) +
        (b.modifierGroupIds?.length || 0) +
        (b.stockEnabled ? 1 : 0);
      if (aScore !== bScore) return bScore - aScore;

      const aTime = a.createdAt ? new Date(a.createdAt).getTime() : 0;
      const bTime = b.createdAt ? new Date(b.createdAt).getTime() : 0;
      return aTime - bTime;
    });

    const canonical = sorted[0];
    const duplicates = sorted.slice(1);

    let referencedCount = 0;
    for (const dup of duplicates) {
      allDuplicateProductIds.push(dup.id);
      canonicalMapping[dup.id] = canonical.id;
      if (dup.isActive !== false) activeDuplicatesCount++;
      if (referencedProductIds.has(dup.id)) referencedCount++;
    }

    duplicateGroups.push({
      normalizedKey: collapsedKey,
      normalizedName: entry.displayNorm,
      type: 'NAME',
      canonicalProduct: canonical,
      canonical,
      duplicates,
      items: group,
      referencedInOrdersCount: referencedCount,
    });
  }

  return {
    totalScanned: products.length,
    duplicateGroupsCount: duplicateGroups.length,
    duplicateCount: allDuplicateProductIds.length,
    activeDuplicatesFound: activeDuplicatesCount,
    duplicateGroups,
    groups: duplicateGroups,
    allDuplicateProductIds,
    duplicateProductIds: allDuplicateProductIds,
    canonicalMapping,
  };
}
```

### File: `src/data/seedData.ts`
```ts
import {
  StoreSettings,
  Category,
  ModifierGroup,
  Product,
  DeliveryArea,
  Promo,
  Banner,
  PlatformLink,
} from '../types';

export const DEFAULT_STORE_SETTINGS: StoreSettings = {
  storeName: 'HUMA FOOD',
  tagline: 'Jajan dekat rasa bersahabat',
  address: 'Perum Gina Blok B No. 12',
  whatsapp: '085878775527',
  logoUrl: '/huma_brand_logo.png',
  receiptLogoUrl: '/huma_receipt_logo.png',
  qrisImageUrl: '',
  googleMapsUrl: 'https://maps.google.com/?q=Perum+Gina+Blok+B+No.+12',
  googleReviewUrl: 'https://search.google.com/local/writereview?placeid=ChIJHUMAFOOD',
  isGoogleReviewEnabled: true,
  isGoFoodEnabled: true,
  goFoodUrl: 'https://gofood.link/u/humafood',
  goFoodLabel: 'HUMA Food di GoFood',
  operatingHours: {
    open: '10:00',
    close: '22:00',
    days: [0, 1, 2, 3, 4, 5, 6],
  },
  manualStatusOverride: 'AUTO',
  isOrderingEnabled: true,
  minOrderAmount: 10000,
  autoCutEnabled: true,
  paperWidth: '58mm',
  isPointsEnabled: true,
  isGiftBoxEnabled: true,
  pointsPerRupiah: 10000, // Rp 10.000 = 1 point
  minOrderForPoints: 10000,
  pointsRedeemRate: 100, // 1 point = Rp 100 diskon (100 poin = Rp 10.000)
  pointsRounding: 'FLOOR',
  maxPointsPerOrder: 100,
  footerDescription: 'Pilihan kuliner lokal terpercaya untuk warga Perum Gina dan sekitarnya. Seblak otentik rempah kencur, mie jebew pedas gurih, baso aci, dan aneka minuman segar.',
  footerDeliveryNote: 'Menerima pesanan antar ke kompleks Perum Gina dan sekitarnya.',
  footerBottomNote: 'Dibuat dengan penuh rasa bersahabat untuk seluruh warga.',
  footerCopyright: '© 2026 HUMA — All Rights Reserved.',
  isFooterEnabled: true,
  footerShowPlatforms: true,
  receiptFooterMessage: 'Terima kasih atas pesanan Anda!',
  receiptFooterNote: 'Simpan struk ini sebagai bukti transaksi sah',
  receiptFooterShowTagline: true,
  receiptFooterCustomText: '',
  receiptFooterShowGoogleReview: false,
};

export const DEFAULT_CATEGORIES: Category[] = [
  { id: 'cat-seblak', name: 'Seblak Spesial', slug: 'seblak', icon: '🍲', iconName: '🍲', sortOrder: 1, isActive: true },
  { id: 'cat-mie-baci', name: 'Mie & Bakso Aci', slug: 'mie-baci', icon: '🍜', iconName: '🍜', sortOrder: 2, isActive: true },
  { id: 'cat-camilan', name: 'Camilan & Gorengan', slug: 'camilan', icon: '🍗', iconName: '🍗', sortOrder: 3, isActive: true },
  { id: 'cat-minuman', name: 'Minuman Segar', slug: 'minuman', icon: '🧋', iconName: '🧋', sortOrder: 4, isActive: true },
];

export const DEFAULT_MODIFIER_GROUPS: ModifierGroup[] = [
  {
    id: 'mod-pedas',
    name: 'Level Pedas',
    description: 'Tentukan tingkat kepedasan favoritmu',
    isRequired: true,
    minSelection: 1,
    maxSelection: 1,
    isActive: true,
    items: [
      { id: 'p0', name: 'Level 0 (Original Gurih)', price: 0, isActive: true, sortOrder: 1 },
      { id: 'p1', name: 'Level 1 (Pedas Santai)', price: 0, isActive: true, sortOrder: 2 },
      { id: 'p2', name: 'Level 2 (Pedas Sedang)', price: 0, isActive: true, sortOrder: 3 },
      { id: 'p3', name: 'Level 3 (Pedas Nampol)', price: 1000, isActive: true, sortOrder: 4 },
      { id: 'p5', name: 'Level 5 (Pedas Mampus)', price: 2000, isActive: true, sortOrder: 5 },
    ],
  },
  {
    id: 'mod-topping',
    name: 'Ekstra Topping Lezat',
    description: 'Pilih topping tambahan sesuai selera',
    isRequired: false,
    minSelection: 0,
    maxSelection: 5,
    isActive: true,
    items: [
      { id: 'top-telur', name: 'Telur Ayam Utuh', price: 3500, isActive: true, sortOrder: 1 },
      { id: 'top-sosis', name: 'Sosis Sapi Panggang', price: 2500, isActive: true, sortOrder: 2 },
      { id: 'top-bakso', name: 'Bakso Sapi Urat (2 pcs)', price: 3000, isActive: true, sortOrder: 3 },
      { id: 'top-dumpling', name: 'Dumpling Keju Lumer', price: 3500, isActive: true, sortOrder: 4 },
      { id: 'top-keju', name: 'Keju Mozzarella Melt', price: 4000, isActive: true, sortOrder: 5 },
    ],
  },
];

export const DEFAULT_PRODUCTS: Product[] = [
  {
    id: 'prod-seblak-komplit',
    name: 'Seblak Komplit Spesial HUMA',
    categoryId: 'cat-seblak',
    description: 'Seblak otentik kuah kental rempah kencur dengan telur, kerupuk mawar, sosis, bakso, cuanki, dan mie kuning kenyal.',
    price: 18000,
    costPrice: 10000,
    imageUrl: 'https://images.unsplash.com/photo-1569718212165-3a8278d5f624?auto=format&fit=crop&w=600&q=80',
    isActive: true,
    isAvailable: true,
    isPopular: true,
    wholesaleEnabled: true,
    wholesaleRules: [
      { minQty: 5, maxQty: 9, price: 17000 },
      { minQty: 10, maxQty: 19, price: 16000 },
      { minQty: 20, price: 15000 },
    ],
    modifierGroupIds: ['mod-pedas', 'mod-topping'],
    sortOrder: 1,
  },
  {
    id: 'prod-seblak-ori',
    name: 'Seblak Original Perum Gina',
    categoryId: 'cat-seblak',
    description: 'Seblak kuah pedas gurih khas Gina, kerupuk bawang, makaroni, sayur sawi segar, dan bumbu rempah pilihan.',
    price: 13000,
    costPrice: 7000,
    imageUrl: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=600&q=80',
    isActive: true,
    isAvailable: true,
    isPopular: true,
    wholesaleEnabled: true,
    wholesaleRules: [
      { minQty: 5, maxQty: 9, price: 12000 },
      { minQty: 10, price: 11000 },
    ],
    modifierGroupIds: ['mod-pedas', 'mod-topping'],
    sortOrder: 2,
  },
  {
    id: 'prod-mie-jebew',
    name: 'Mie Jebew Super Pedas',
    categoryId: 'cat-mie-baci',
    description: 'Mie kenyal diaduk dengan chili oil racikan istimewa, kecap asin, taburan ayam cincang gurih, dan pangsit renyah.',
    price: 14000,
    costPrice: 8000,
    imageUrl: 'https://images.unsplash.com/photo-1552611052-33e04de081de?auto=format&fit=crop&w=600&q=80',
    isActive: true,
    isAvailable: true,
    isPopular: true,
    wholesaleEnabled: false,
    modifierGroupIds: ['mod-pedas', 'mod-topping'],
    sortOrder: 3,
  },
  {
    id: 'prod-baso-aci',
    name: 'Baso Aci Kuah Jeruk Limau',
    categoryId: 'cat-mie-baci',
    description: 'Baso aci kenyal isi tetelan, tahu cuanki lidah, sukro cikur garing, dengan kuah kaldu segar beraroma limau asli.',
    price: 15000,
    costPrice: 8500,
    imageUrl: 'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?auto=format&fit=crop&w=600&q=80',
    isActive: true,
    isAvailable: true,
    wholesaleEnabled: true,
    wholesaleRules: [
      { minQty: 5, maxQty: 9, price: 14000 },
      { minQty: 10, price: 13000 },
    ],
    modifierGroupIds: ['mod-pedas', 'mod-topping'],
    sortOrder: 4,
  },
  {
    id: 'prod-ceker-mercon',
    name: 'Ceker Mercon Kuah Nampol',
    categoryId: 'cat-camilan',
    description: 'Ceker empuk lembut dimasak lama dalam balutan sambal mercon merah membakar selera. Cocok untuk cemilan santai.',
    price: 16000,
    costPrice: 9000,
    imageUrl: 'https://images.unsplash.com/photo-1626777552726-4a6b54c97e46?auto=format&fit=crop&w=600&q=80',
    isActive: true,
    isAvailable: true,
    wholesaleEnabled: false,
    modifierGroupIds: ['mod-pedas'],
    sortOrder: 5,
  },
  {
    id: 'prod-teh-jumbo',
    name: 'Es Teh Manis Jumbo Segar',
    categoryId: 'cat-minuman',
    description: 'Teh melati seduh wangi dengan es kristal dan gula murni, ukuran cup jumbo pelepas dahaga.',
    price: 5000,
    costPrice: 1500,
    imageUrl: 'https://images.unsplash.com/photo-1556679343-c7306c1976bc?auto=format&fit=crop&w=600&q=80',
    isActive: true,
    isAvailable: true,
    wholesaleEnabled: false,
    sortOrder: 6,
  },
  {
    id: 'prod-cincau-susu',
    name: 'Es Cincau Susu Karamel',
    categoryId: 'cat-minuman',
    description: 'Cincau hitam kenyal dipadu susu creamy dingin dan siraman saus karamel gula aren harum.',
    price: 9000,
    costPrice: 4000,
    imageUrl: 'https://images.unsplash.com/photo-1517256064527-09c73fc73e38?auto=format&fit=crop&w=600&q=80',
    isActive: true,
    isAvailable: true,
    wholesaleEnabled: false,
    sortOrder: 7,
  },
];

export const DEFAULT_DELIVERY_AREAS: DeliveryArea[] = [
  {
    id: 'area-gina',
    name: 'Perum Gina (Blok A, B, C, D)',
    description: 'Kompleks dalam perumahan Gina — Free Ongkir Antar Sampai Depan Pagar',
    deliveryFee: 0,
    minOrderAmount: 10000,
    estimatedDeliveryMinutes: 15,
    isActive: true,
  },
  {
    id: 'area-radius2km',
    name: 'Sekitar Jl. Raya Gina & Sekitarnya (< 2 km)',
    description: 'Radius dekat Perum Gina',
    deliveryFee: 3000,
    minOrderAmount: 15000,
    estimatedDeliveryMinutes: 25,
    isActive: true,
  },
  {
    id: 'area-radius5km',
    name: 'Area 2 - 5 km (Kecamatan Sekitar)',
    description: 'Area kecamatan sekitar radius 5km',
    deliveryFee: 6000,
    minOrderAmount: 25000,
    estimatedDeliveryMinutes: 35,
    isActive: true,
  },
];

export const DEFAULT_PROMOS: Promo[] = [
  {
    id: 'promo-warga',
    code: 'HUMABERSAHABAT',
    name: 'Diskon Spesial Warga Gina 10%',
    description: 'Diskon 10% untuk jajan bersahabat minimal belanja Rp 25.000',
    type: 'PERCENTAGE',
    value: 10,
    minPurchase: 25000,
    maxDiscount: 5000,
    usedCount: 0,
    isActive: true,
  },
  {
    id: 'promo-ongkir',
    code: 'GRATISONGKIR',
    name: 'Gratis Ongkir Delivery',
    description: 'Bebas ongkir untuk pesan antar dengan belanja Rp 30.000',
    type: 'FREE_DELIVERY',
    value: 0,
    minPurchase: 30000,
    usedCount: 0,
    isActive: true,
  },
];

export const DEFAULT_BANNERS: Banner[] = [
  {
    id: 'bnr-1',
    title: 'Jajan Dekat Rasa Bersahabat — HUMA Food',
    imageUrl: 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=1200&q=80',
    isActive: true,
    sortOrder: 1,
  },
  {
    id: 'bnr-2',
    title: 'Seblak Kuah Rempah Spesial — Pedas Gurih Nendang',
    imageUrl: 'https://images.unsplash.com/photo-1569718212165-3a8278d5f624?auto=format&fit=crop&w=1200&q=80',
    isActive: true,
    sortOrder: 2,
  },
];

export const DEFAULT_PLATFORM_LINKS: PlatformLink[] = [
  {
    id: 'plat-gofood',
    name: 'GoFood',
    url: 'https://gofood.link',
    isActive: true,
  },
  {
    id: 'plat-shopeefood',
    name: 'ShopeeFood',
    url: 'https://shopee.co.id/shopeefood',
    isActive: true,
  },
];
```

---

## 4. Auth Context (`src/context/AuthContext.tsx`)

### File: `src/context/AuthContext.tsx`
```tsx
import React, { createContext, useContext, useEffect, useState, useRef, ReactNode } from 'react';
import { initializeApp, getApps, deleteApp } from 'firebase/app';
import {
  User,
  getAuth,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithRedirect,
  getRedirectResult,
  sendPasswordResetEmail,
  EmailAuthProvider,
  linkWithCredential,
  updatePassword,
} from 'firebase/auth';
import { collection, doc, getDoc, getDocs, query, setDoc, updateDoc, where } from 'firebase/firestore';
import { auth, db } from '../services/firebase';
import firebaseConfig from '../../firebase-applet-config.json';
import { AdminUser, Role } from '../types';

export const OWNER_EMAIL = 'huma301123@gmail.com';

export const canAccessRole = (
  hasCurrentUser: boolean,
  role: Role | null,
  requiredRoles: Role[]
): boolean => {
  if (!hasCurrentUser || !role) return false;
  if (role === 'SUPER_ADMIN') return true;
  return requiredRoles.includes(role);
};

export const mapFirebaseAuthError = (err: unknown, mode: 'google' | 'email' | 'reset'): Error => {
  const code = String((err as any)?.code || '').toLowerCase();
  const message = String((err as any)?.message || '');

  // Preserve custom Indonesian domain errors thrown by resolveAdminProfile
  if (
    message &&
    !code.startsWith('auth/') &&
    !message.includes('Firebase:') &&
    (message.includes('Akun') ||
      message.includes('Email') ||
      message.includes('Popup') ||
      message.includes('Domain') ||
      message.includes('Hanya') ||
      message.includes('Kata sandi'))
  ) {
    return err instanceof Error ? err : new Error(message);
  }

  if (code === 'auth/popup-blocked') {
    return new Error(
      'Popup login Google diblokir oleh browser. Gunakan tombol "Login Google (Mode Redirect)" di bawah atau buka halaman ini di tab baru.'
    );
  }
  if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
    return new Error('Jendela login Google ditutup sebelum proses selesai. Silakan coba lagi atau gunakan Mode Redirect.');
  }
  if (code === 'auth/unauthorized-domain') {
    const host = typeof window !== 'undefined' ? window.location.hostname : 'domain ini';
    return new Error(
      `Domain "${host}" belum diizinkan di Firebase Authentication. Tambahkan domain ini di Firebase Console → Authentication → Settings → Authorized domains.`
    );
  }
  if (code === 'auth/operation-not-allowed') {
    if (mode === 'email' || mode === 'reset') {
      return new Error(
        'Login Email & Kata Sandi belum diaktifkan di Firebase Console. Silakan gunakan tombol "Masuk dengan Google", atau aktifkan Email/Password di Firebase Authentication → Sign-in method.'
      );
    }
    return new Error(
      'Login Google belum diaktifkan di Firebase Console → Authentication → Sign-in method.'
    );
  }
  if (code === 'auth/account-exists-with-different-credential') {
    return new Error(
      'Email ini sudah terdaftar menggunakan metode login Google. Silakan masuk dengan Google atau atur kata sandi lewat "Lupa / Atur Kata Sandi".'
    );
  }
  if (code === 'auth/user-disabled') {
    return new Error('Akun ini dinonaktifkan oleh administrator Firebase.');
  }
  if (
    code === 'auth/wrong-password' ||
    code === 'auth/invalid-credential' ||
    code === 'auth/invalid-login-credentials'
  ) {
    return new Error(
      'Email atau kata sandi tidak valid di huma-70272. Jika Anda sebelumnya masuk dengan Google atau lupa sandi, klik "Atur / Reset Kata Sandi" atau gunakan tombol Google di bawah.'
    );
  }
  if (code === 'auth/invalid-email') {
    return new Error('Format alamat email tidak valid.');
  }
  if (code === 'auth/user-not-found') {
    return new Error('Akun dengan email tersebut tidak ditemukan di Firebase Authentication huma-70272.');
  }
  if (code === 'auth/weak-password') {
    return new Error('Kata sandi minimal 6 karakter.');
  }
  if (code === 'auth/requires-recent-login') {
    return new Error('Demi keamanan, silakan keluar lalu login ulang sebelum mengubah kata sandi.');
  }
  if (code === 'auth/provider-already-linked') {
    return new Error('Email & kata sandi sudah terhubung dengan akun ini.');
  }
  if (code === 'auth/too-many-requests') {
    return new Error('Terlalu banyak percobaan login gagal. Silakan tunggu beberapa saat lalu coba lagi.');
  }
  if (code === 'auth/network-request-failed') {
    return new Error('Koneksi internet diperlukan untuk memverifikasi autentikasi admin.');
  }
  if (code === 'auth/web-storage-unsupported' || code === 'auth/internal-error') {
    return new Error(
      'Browser/iframe membatasi popup login. Silakan buka halaman ini di tab baru atau gunakan Email & Kata Sandi.'
    );
  }

  return new Error(
    message ||
      (mode === 'google'
        ? 'Gagal masuk dengan Google. Silakan coba lagi.'
        : mode === 'reset'
        ? 'Gagal mengirim email atur ulang kata sandi.'
        : 'Login gagal. Periksa kembali email dan kata sandi.')
  );
};

interface AuthContextType {
  currentUser: User | null;
  adminProfile: AdminUser | null;
  role: Role | null;
  isLoading: boolean;
  login: (email: string, pass: string) => Promise<void>;
  loginWithGoogle: () => Promise<void>;
  loginWithGoogleRedirect: () => Promise<void>;
  sendPasswordReset: (email: string) => Promise<void>;
  linkOrUpdatePassword: (newPassword: string) => Promise<'linked' | 'updated'>;
  registerAdmin: (email: string, pass: string, name: string, role: Role) => Promise<void>;
  listAdmins: () => Promise<AdminUser[]>;
  toggleAdminActive: (uid: string, isActive: boolean) => Promise<void>;
  logout: () => Promise<void>;
  canAccess: (requiredRoles: Role[]) => boolean;
}

export const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [adminProfile, setAdminProfile] = useState<AdminUser | null>(null);
  const [role, setRole] = useState<Role | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const latestAuthUidRef = useRef<string | null>(null);
  const resolvingMapRef = useRef<Map<string, Promise<{ profile: AdminUser; role: Role }>>>(new Map());

  // Clean up any legacy demo role persistence immediately
  useEffect(() => {
    try {
      localStorage.removeItem('huma_quick_role');
    } catch {
      // Ignore storage errors
    }
  }, []);

  // Resolve and validate admin profile from Firestore before allowing admin access (deduplicated per UID)
  const resolveAdminProfile = (user: User): Promise<{ profile: AdminUser; role: Role }> => {
    const existing = resolvingMapRef.current.get(user.uid);
    if (existing) {
      return existing;
    }

    const promise = (async (): Promise<{ profile: AdminUser; role: Role }> => {
      const emailLower = (user.email || '').trim().toLowerCase();
      const isOwner = emailLower === OWNER_EMAIL;
      const adminDocRef = doc(db, 'admins', user.uid);

      try {
        const snap = await getDoc(adminDocRef);

        if (snap.exists()) {
          const data = snap.data() as AdminUser;
          if (data.isActive === false) {
            await signOut(auth).catch(() => {});
            throw new Error('Akun admin/staff Anda sedang dinonaktifkan. Hubungi Owner toko.');
          }
          // Non-blocking lastLoginAt update
          updateDoc(adminDocRef, { lastLoginAt: new Date().toISOString() }).catch(() => {});
          return { profile: data, role: data.role };
        }

        if (isOwner) {
          const newOwner: AdminUser = {
            uid: user.uid,
            email: user.email || OWNER_EMAIL,
            name: user.displayName || 'Owner HUMA',
            role: 'SUPER_ADMIN',
            isActive: true,
            createdAt: new Date().toISOString(),
            lastLoginAt: new Date().toISOString(),
          };
          await setDoc(adminDocRef, newOwner, { merge: true }).catch(() => {});
          return { profile: newOwner, role: 'SUPER_ADMIN' };
        }

        // Legacy fallback: check if an admin doc was keyed differently in huma-70272 by email
        if (emailLower) {
          try {
            const byEmailQuery = query(collection(db, 'admins'), where('email', '==', emailLower));
            const byEmailSnap = await getDocs(byEmailQuery);
            if (!byEmailSnap.empty) {
              const matchedData = byEmailSnap.docs[0].data() as AdminUser;
              if (matchedData.isActive === false) {
                await signOut(auth).catch(() => {});
                throw new Error('Akun admin/staff Anda sedang dinonaktifkan. Hubungi Owner toko.');
              }
              return { profile: { ...matchedData, uid: user.uid }, role: matchedData.role };
            }
          } catch (lookupErr: any) {
            if (String(lookupErr?.message || '').includes('dinonaktifkan')) {
              throw lookupErr;
            }
            // Permission denied on collection scan is expected for non-manager staff; continue to deny cleanly
          }
        }

        await signOut(auth).catch(() => {});
        throw new Error(
          `Akun (${user.email || 'Google'}) belum terdaftar sebagai Owner atau Staff HUMA. Gunakan akun Owner (${OWNER_EMAIL}) atau minta Owner mendaftarkan akun Anda.`
        );
      } catch (err: any) {
        if (isOwner && !String(err?.message || '').includes('dinonaktifkan')) {
          console.warn('[HUMA] Owner profile Firestore sync deferred, using verified owner claim:', err);
          const ownerFallback: AdminUser = {
            uid: user.uid,
            email: user.email || OWNER_EMAIL,
            name: user.displayName || 'Owner HUMA',
            role: 'SUPER_ADMIN',
            isActive: true,
            createdAt: new Date().toISOString(),
          };
          return { profile: ownerFallback, role: 'SUPER_ADMIN' };
        }
        throw err;
      }
    })();

    resolvingMapRef.current.set(user.uid, promise);
    promise.finally(() => {
      if (resolvingMapRef.current.get(user.uid) === promise) {
        resolvingMapRef.current.delete(user.uid);
      }
    });

    return promise;
  };

  // Complete Google redirect login (if returning from redirect) & listen to Firebase Auth state
  useEffect(() => {
    let mounted = true;

    getRedirectResult(auth)
      .then(async (result) => {
        if (!mounted || !result?.user) return;
        try {
          const resolved = await resolveAdminProfile(result.user);
          if (!mounted) return;
          setCurrentUser(result.user);
          setAdminProfile(resolved.profile);
          setRole(resolved.role);
        } catch (err) {
          console.warn('[HUMA] Google redirect admin check failed:', err);
        }
      })
      .catch((err) => {
        if ((err as any)?.code && (err as any)?.code !== 'auth/no-current-user') {
          console.warn('[HUMA] Google redirect result notice:', (err as any)?.code);
        }
      });

    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      const uid = user?.uid || null;
      latestAuthUidRef.current = uid;

      if (!user) {
        setCurrentUser(null);
        setAdminProfile(null);
        setRole(null);
        try {
          localStorage.removeItem('huma_quick_role');
        } catch {
          // Ignore storage errors
        }
        setIsLoading(false);
        return;
      }

      try {
        const resolved = await resolveAdminProfile(user);
        if (latestAuthUidRef.current !== user.uid) return;
        setCurrentUser(user);
        setAdminProfile(resolved.profile);
        setRole(resolved.role);
      } catch (err) {
        if (latestAuthUidRef.current !== user.uid) return;
        console.warn('[HUMA] Admin auth verification failed:', err);
        setCurrentUser(null);
        setAdminProfile(null);
        setRole(null);
      } finally {
        if (latestAuthUidRef.current === uid) {
          setIsLoading(false);
        }
      }
    });

    return () => {
      mounted = false;
      unsubscribe();
    };
  }, []);

  const loginWithGoogle = async () => {
    try {
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account' });
      const cred = await signInWithPopup(auth, provider);
      const resolved = await resolveAdminProfile(cred.user);
      setCurrentUser(cred.user);
      setAdminProfile(resolved.profile);
      setRole(resolved.role);
    } catch (err: unknown) {
      console.warn('[HUMA] Google sign in error:', (err as any)?.code || (err as any)?.message || err);
      throw mapFirebaseAuthError(err, 'google');
    }
  };

  const loginWithGoogleRedirect = async () => {
    try {
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account' });
      await signInWithRedirect(auth, provider);
    } catch (err: unknown) {
      console.warn('[HUMA] Google redirect error:', (err as any)?.code || (err as any)?.message || err);
      throw mapFirebaseAuthError(err, 'google');
    }
  };

  const login = async (email: string, pass: string) => {
    const trimmedEmail = email.trim();
    if (!trimmedEmail || !pass) {
      throw new Error('Email dan kata sandi wajib diisi.');
    }

    try {
      const cred = await signInWithEmailAndPassword(auth, trimmedEmail, pass);
      const resolved = await resolveAdminProfile(cred.user);
      setCurrentUser(cred.user);
      setAdminProfile(resolved.profile);
      setRole(resolved.role);
    } catch (err: unknown) {
      console.warn('[HUMA] Email auth failed:', (err as any)?.code || (err as any)?.message || err);
      throw mapFirebaseAuthError(err, 'email');
    }
  };

  const sendPasswordReset = async (email: string) => {
    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      throw new Error('Masukkan alamat email Anda terlebih dahulu.');
    }
    try {
      await sendPasswordResetEmail(auth, trimmedEmail);
    } catch (err: unknown) {
      throw mapFirebaseAuthError(err, 'reset');
    }
  };

  const linkOrUpdatePassword = async (newPassword: string): Promise<'linked' | 'updated'> => {
    if (!currentUser || !currentUser.email) {
      throw new Error('Anda harus login terlebih dahulu untuk mengatur kata sandi.');
    }
    if (newPassword.length < 6) {
      throw new Error('Kata sandi minimal 6 karakter.');
    }

    const hasPasswordProvider = currentUser.providerData.some((p) => p.providerId === 'password');
    try {
      if (!hasPasswordProvider) {
        const credential = EmailAuthProvider.credential(currentUser.email, newPassword);
        await linkWithCredential(currentUser, credential);
        return 'linked';
      }
      await updatePassword(currentUser, newPassword);
      return 'updated';
    } catch (err: unknown) {
      throw mapFirebaseAuthError(err, 'email');
    }
  };

  const registerAdmin = async (email: string, pass: string, name: string, assignedRole: Role) => {
    if (!currentUser || role !== 'SUPER_ADMIN') {
      throw new Error('Hanya SUPER_ADMIN terautentikasi yang dapat mendaftarkan akun admin baru.');
    }

    const trimmedEmail = email.trim().toLowerCase();
    if (!trimmedEmail || !pass || pass.length < 6 || !name.trim()) {
      throw new Error('Nama, email, dan kata sandi (minimal 6 karakter) wajib diisi.');
    }

    // Use a secondary Firebase app so creating a staff user does not sign out the active SUPER_ADMIN
    const secondaryAppName = 'huma-staff-creator';
    const existingSecondary = getApps().find((a) => a.name === secondaryAppName);
    const secondaryApp = existingSecondary || initializeApp(firebaseConfig, secondaryAppName);
    const secondaryAuth = getAuth(secondaryApp);

    try {
      const cred = await createUserWithEmailAndPassword(secondaryAuth, trimmedEmail, pass);
      const newAdmin: AdminUser = {
        uid: cred.user.uid,
        email: trimmedEmail,
        name: name.trim(),
        role: assignedRole,
        isActive: true,
        createdAt: new Date().toISOString(),
      };
      await setDoc(doc(db, 'admins', cred.user.uid), newAdmin, { merge: true });
      await signOut(secondaryAuth).catch(() => {});
    } catch (err: unknown) {
      throw mapFirebaseAuthError(err, 'email');
    } finally {
      if (!existingSecondary) {
        await deleteApp(secondaryApp).catch(() => {});
      }
    }
  };

  const listAdmins = async (): Promise<AdminUser[]> => {
    if (!currentUser || (role !== 'SUPER_ADMIN' && role !== 'MANAGER')) {
      return adminProfile ? [adminProfile] : [];
    }
    const snap = await getDocs(collection(db, 'admins'));
    return snap.docs.map((d) => d.data() as AdminUser);
  };

  const toggleAdminActive = async (uid: string, isActive: boolean): Promise<void> => {
    if (!currentUser || role !== 'SUPER_ADMIN') {
      throw new Error('Hanya SUPER_ADMIN yang dapat mengubah status akun staff.');
    }
    await updateDoc(doc(db, 'admins', uid), { isActive });
  };

  const logout = async () => {
    try {
      await signOut(auth);
    } catch (e) {
      console.warn('Sign out error:', e);
    }
    try {
      localStorage.removeItem('huma_quick_role');
    } catch {
      // Ignore
    }
    setCurrentUser(null);
    setAdminProfile(null);
    setRole(null);
  };

  const canAccess = (requiredRoles: Role[]): boolean => {
    return canAccessRole(!!currentUser, role, requiredRoles);
  };

  return (
    <AuthContext.Provider
      value={{
        currentUser,
        adminProfile,
        role,
        isLoading,
        login,
        loginWithGoogle,
        loginWithGoogleRedirect,
        sendPasswordReset,
        linkOrUpdatePassword,
        registerAdmin,
        listAdmins,
        toggleAdminActive,
        logout,
        canAccess,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
```

---

## 5. Services (Firebase, Pricing Engine, Portion Builder, Firestore, Printer, Receipt, Audio, Error, WhatsApp)

### File: `src/services/firebase.ts`
```ts
import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import {
  initializeFirestore,
  getFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
  memoryLocalCache,
  doc,
  getDocFromServer,
  Firestore,
} from 'firebase/firestore';
import { getStorage } from 'firebase/storage';
import firebaseConfig from '../../firebase-applet-config.json';

// Initialize Firebase App
const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);

// Initialize Firebase Auth
export const auth = getAuth(app);
if (typeof window !== 'undefined') {
  try {
    auth.useDeviceLanguage();
  } catch {
    // Ignore if unavailable
  }
}

// Initialize Firestore pointing to the existing (default) database in huma-70272.
// Use experimentalAutoDetectLongPolling so healthy networks use fast streaming while proxy/mobile networks fall back cleanly,
// and persistentLocalCache (IndexedDB) so the full product catalog caches across reloads beyond localStorage's 5MB limit.
export const db: Firestore = (() => {
  if (typeof window !== 'undefined') {
    try {
      return initializeFirestore(app, {
        experimentalAutoDetectLongPolling: true,
        localCache: persistentLocalCache({
          tabManager: persistentMultipleTabManager(),
        }),
      });
    } catch {
      try {
        return initializeFirestore(app, {
          experimentalAutoDetectLongPolling: true,
          localCache: memoryLocalCache(),
        });
      } catch {
        return getFirestore(app);
      }
    }
  }
  return getFirestore(app);
})();

// Initialize Firebase Storage
export const storage = getStorage(app);

// Connectivity verification (per Firebase Integration Skill)
async function testConnection() {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return;
  }

  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      // Allow a brief transport warmup retry before reporting a Firebase configuration issue
      await new Promise((resolve) => setTimeout(resolve, 2000));
      try {
        await getDocFromServer(doc(db, 'test', 'connection'));
      } catch (retryError) {
        if (
          retryError instanceof Error &&
          retryError.message.includes('the client is offline') &&
          (typeof navigator === 'undefined' || navigator.onLine !== false)
        ) {
          console.error('Please check your Firebase configuration.');
        }
      }
    }
  }
}

if (typeof window !== 'undefined') {
  setTimeout(() => {
    testConnection().catch(() => {});
  }, 1500);
}

export default app;
```

### File: `src/services/errorService.ts`
```ts
/**
 * HUMA Central Error Service
 * Handles classification, sanitization, exponential retry, and logging
 */

export type ErrorClassification =
  | 'SYNTAX_ERROR'
  | 'RUNTIME_ERROR'
  | 'LOGIC_ERROR'
  | 'DATABASE_ERROR'
  | 'AUTH_ERROR'
  | 'PERMISSION_ERROR'
  | 'NETWORK_ERROR'
  | 'VALIDATION_ERROR'
  | 'UI_ERROR'
  | 'STATE_ERROR'
  | 'FIREBASE_ERROR'
  | 'QUOTA_ERROR'
  | 'UPLOAD_ERROR'
  | 'PRINT_ERROR'
  | 'BROWSER_COMPATIBILITY_ERROR'
  | 'SECURITY_ERROR';

export interface AppError {
  id: string;
  classification: ErrorClassification;
  originalMessage: string;
  userMessage: string;
  timestamp: string;
  context?: Record<string, any>;
  stack?: string;
}

class CentralErrorService {
  private errorListeners: ((err: AppError) => void)[] = [];
  private recentErrors: AppError[] = [];

  public classify(error: unknown): ErrorClassification {
    if (!error) return 'RUNTIME_ERROR';
    const rawMessage = (error as any)?.message;
    const message = typeof rawMessage === 'string' ? rawMessage : String(rawMessage ?? error ?? '');
    
    const rawCode = (error as any)?.code;
    const code = typeof rawCode === 'string' ? rawCode : (rawCode !== undefined && rawCode !== null ? String(rawCode) : '');

    const lowerMessage = message.toLowerCase();
    const lowerCode = code.toLowerCase();

    if (
      lowerCode.includes('permission') ||
      lowerMessage.includes('permission') ||
      lowerMessage.includes('insufficient') ||
      lowerCode.includes('denied')
    ) {
      return 'PERMISSION_ERROR';
    }
    if (lowerCode.includes('auth/') || lowerMessage.includes('auth') || lowerCode.includes('unauthenticated')) {
      return 'AUTH_ERROR';
    }
    const isOffline = typeof navigator !== 'undefined' && typeof navigator.onLine === 'boolean' ? !navigator.onLine : false;
    if (lowerCode.includes('unavailable') || lowerMessage.includes('network') || lowerMessage.includes('offline') || isOffline) {
      return 'NETWORK_ERROR';
    }
    if (lowerCode.includes('resource-exhausted') || lowerMessage.includes('quota')) {
      return 'QUOTA_ERROR';
    }
    if (lowerCode.includes('firestore') || lowerMessage.includes('database')) {
      return 'DATABASE_ERROR';
    }
    if (lowerMessage.includes('upload') || lowerMessage.includes('image')) {
      return 'UPLOAD_ERROR';
    }
    if (lowerMessage.includes('print') || lowerMessage.includes('bluetooth')) {
      return 'PRINT_ERROR';
    }
    if (lowerMessage.includes('validation') || lowerMessage.includes('invalid')) {
      return 'VALIDATION_ERROR';
    }
    return 'RUNTIME_ERROR';
  }

  public normalize(error: unknown, fallbackMessage = 'Terjadi kendala. Silakan coba lagi.'): AppError {
    const classification = this.classify(error);
    const originalMessage = (error as any)?.message || String(error);
    
    // User-friendly mapping
    let userMessage = fallbackMessage;
    if (classification === 'NETWORK_ERROR') {
      userMessage = 'Koneksi internet terputus. Mohon periksa jaringan Anda.';
    } else if (classification === 'AUTH_ERROR') {
      const lowerOrig = originalMessage.toLowerCase();
      if (lowerOrig.includes('popup-blocked')) {
        userMessage = 'Popup login Google diblokir browser. Izinkan popup lalu coba lagi.';
      } else if (lowerOrig.includes('popup-closed-by-user') || lowerOrig.includes('cancelled-popup-request')) {
        userMessage = 'Proses login Google dibatalkan sebelum selesai.';
      } else if (lowerOrig.includes('unauthorized-domain')) {
        userMessage = 'Domain aplikasi belum diizinkan di Firebase Authentication.';
      } else if (lowerOrig.includes('operation-not-allowed')) {
        userMessage = 'Metode login ini belum diaktifkan di Firebase Console.';
      } else {
        userMessage = 'Email atau kata sandi tidak sesuai.';
      }
    } else if (classification === 'PERMISSION_ERROR') {
      userMessage = 'Akses ditolak. Anda tidak memiliki izin untuk tindakan ini.';
    } else if (classification === 'QUOTA_ERROR') {
      userMessage = 'Batas layanan sementara tercapai. Mohon tunggu beberapa saat.';
    } else if (classification === 'VALIDATION_ERROR') {
      userMessage = originalMessage; // Usually safe if tailored
    }

    return {
      id: 'ERR-' + Date.now() + '-' + Math.random().toString(36).substring(2, 6),
      classification,
      originalMessage,
      userMessage,
      timestamp: new Date().toISOString(),
      stack: (error as any)?.stack,
    };
  }

  public capture(error: unknown, context?: Record<string, any>): AppError {
    const appError = this.normalize(error);
    if (context) {
      appError.context = context;
    }
    this.log(appError);
    return appError;
  }

  public log(appError: AppError): void {
    this.recentErrors.unshift(appError);
    if (this.recentErrors.length > 50) {
      this.recentErrors.pop();
    }
    // For expected external quota exhaustion or offline network degradation, use warning so it doesn't trigger fatal uncaught errors in browser runners
    if (appError.classification === 'QUOTA_ERROR' || appError.classification === 'NETWORK_ERROR') {
      console.warn(`[HUMA-NOTICE][${appError.classification}] ${appError.userMessage} (${appError.originalMessage})`, appError);
    } else {
      console.error(`[HUMA-ERROR][${appError.classification}] ${appError.originalMessage}`, appError);
    }

    // Notify UI listeners
    this.errorListeners.forEach((listener) => {
      try {
        listener(appError);
      } catch (err) {
        console.error('Error in errorListener', err);
      }
    });
  }

  public subscribe(listener: (err: AppError) => void): () => void {
    this.errorListeners.push(listener);
    return () => {
      this.errorListeners = this.errorListeners.filter((l) => l !== listener);
    };
  }

  public getRecentErrors(): AppError[] {
    return [...this.recentErrors];
  }

  /**
   * Retry an operation with exponential backoff
   */
  public async retry<T>(
    operation: () => Promise<T>,
    maxRetries = 3,
    initialDelayMs = 500
  ): Promise<T> {
    let lastError: unknown;
    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        return await operation();
      } catch (err) {
        lastError = err;
        if (attempt === maxRetries) break;
        const delay = initialDelayMs * Math.pow(2, attempt - 1);
        await new Promise((res) => setTimeout(res, delay));
      }
    }
    throw lastError;
  }
}

export const errorService = new CentralErrorService();
```

### File: `src/services/audioNotification.ts`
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

### File: `src/services/pricingEngine.ts`
```ts
import { Product, SelectedModifier, WholesaleRule, Promo, DeliveryArea, CartItem } from '../types';

export interface MixMatchBundleDetail {
  promoId: string;
  promoName: string;
  bundleCount: number;
  itemsDiscountedCount: number;
  discount: number;
  promoPricePerItem: number;
}

export interface MixMatchResult {
  discount: number;
  appliedBundles: MixMatchBundleDetail[];
}

export interface MixMatchProgress {
  promo: Promo;
  minQty: number;
  promoPricePerItem: number;
  currentEligibleQty: number;
  remainingQty: number;
  isMet: boolean;
  eligibleProductIds: string[];
  eligibleCategoryIds: string[];
}

export class PricingEngine {
  /**
   * Determine the unit price of a product based on its wholesale tier rules and quantity
   */
  public static calculateUnitPrice(product: Product, quantity: number): number {
    if (!product.wholesaleEnabled || !product.wholesaleRules || product.wholesaleRules.length === 0) {
      return product.price;
    }

    // Sort rules by minQty descending to match highest tier first
    const sortedRules = [...product.wholesaleRules].sort((a, b) => b.minQty - a.minQty);
    
    for (const rule of sortedRules) {
      if (quantity >= rule.minQty) {
        if (rule.maxQty === undefined || quantity <= rule.maxQty) {
          return rule.price;
        }
      }
    }

    return product.price;
  }

  /**
   * Calculate total extra price of selected modifiers
   */
  public static calculateModifiersPrice(selectedModifiers: SelectedModifier[]): number {
    return selectedModifiers.reduce((sum, mod) => sum + (mod.item.price || 0), 0);
  }

  /**
   * Calculate line item total
   */
  public static calculateLineTotal(
    unitPrice: number,
    modifiersPrice: number,
    quantity: number
  ): number {
    return (unitPrice + modifiersPrice) * quantity;
  }

  /**
   * Return all active Mix & Match promos
   */
  public static getActiveMixMatchPromos(promos: Promo[] = []): Promo[] {
    if (!promos || promos.length === 0) return [];
    return promos.filter(
      (p) => p && p.isActive && (p.type === 'MIX_MATCH' || p.discountType === 'MIX_MATCH' || p.isMixMatch)
    );
  }

  /**
   * Resolve configured promo price per item for a Mix & Match promo
   */
  public static getMixMatchPromoPricePerItem(promo: Promo): number {
    if (promo.mixMatchPromoPrice !== undefined && promo.mixMatchPromoPrice !== null) {
      return Math.max(0, Number(promo.mixMatchPromoPrice) || 0);
    }
    if (promo.mixMatchDiscountType === 'FIXED_PRICE' && promo.mixMatchDiscountValue !== undefined) {
      return Math.max(0, Number(promo.mixMatchDiscountValue) || 0);
    }
    return Math.max(0, Number(promo.discountValue ?? promo.value ?? 0) || 0);
  }

  /**
   * Check whether a product is eligible for a specific Mix & Match promo
   */
  public static isProductEligibleForMixMatch(
    product: { id: string; categoryId?: string; price?: number },
    promo: Promo
  ): boolean {
    if (!product || !promo || !promo.isActive) return false;
    if (!(promo.type === 'MIX_MATCH' || promo.discountType === 'MIX_MATCH' || promo.isMixMatch)) {
      return false;
    }

    const targetProductIds = promo.mixMatchProductIds || [];
    const targetCategoryIds = promo.mixMatchCategoryIds || [];

    let matchesTarget = false;
    if (targetProductIds.length > 0) {
      matchesTarget = targetProductIds.includes(product.id);
    } else if (targetCategoryIds.length > 0) {
      matchesTarget = !!(product.categoryId && targetCategoryIds.includes(product.categoryId));
    }

    if (!matchesTarget) return false;

    // If product price is provided and promo uses fixed price per item, only treat as discount-eligible if normal price > promo price
    if (
      typeof product.price === 'number' &&
      (!promo.mixMatchDiscountType || promo.mixMatchDiscountType === 'FIXED_PRICE')
    ) {
      const promoPrice = this.getMixMatchPromoPricePerItem(promo);
      if (product.price <= promoPrice) {
        return false;
      }
    }

    return true;
  }

  /**
   * Find the primary active Mix & Match promo applicable to a given product
   */
  public static getProductMixMatchPromo(
    product: { id: string; categoryId?: string; price?: number },
    promos: Promo[] = []
  ): { promo: Promo; minQty: number; promoPricePerItem: number } | null {
    const activePromos = this.getActiveMixMatchPromos(promos);
    for (const promo of activePromos) {
      if (this.isProductEligibleForMixMatch(product, promo)) {
        return {
          promo,
          minQty: Math.max(1, promo.mixMatchMinQty ?? promo.mixMatchQuantity ?? 2),
          promoPricePerItem: this.getMixMatchPromoPricePerItem(promo),
        };
      }
    }
    return null;
  }

  /**
   * Compute live progress for every active Mix & Match promo given current cart items
   */
  public static getMixMatchProgress(
    items: CartItem[],
    promos: Promo[] = [],
    allProducts?: Product[]
  ): MixMatchProgress[] {
    const activeMixPromos = this.getActiveMixMatchPromos(promos);
    if (activeMixPromos.length === 0) return [];

    const prodCategoryMap = new Map<string, string>();
    if (allProducts) {
      for (const p of allProducts) {
        if (p.categoryId) prodCategoryMap.set(p.id, p.categoryId);
      }
    }

    const units: { productId: string; categoryId?: string }[] = [];
    for (const item of items || []) {
      if (item.isPortion && item.portion && Array.isArray(item.portion.components)) {
        const multiplier = Math.max(1, Number(item.quantity) || 1);
        for (const comp of item.portion.components) {
          const totalCompUnits = Math.max(0, Number(comp.quantity) || 0) * multiplier;
          const catId = comp.categoryId || prodCategoryMap.get(comp.productId) || item.categoryId;
          for (let i = 0; i < totalCompUnits; i++) {
            units.push({ productId: comp.productId, categoryId: catId });
          }
        }
      } else {
        const catId = item.categoryId || prodCategoryMap.get(item.productId);
        for (let i = 0; i < Math.max(0, item.quantity || 0); i++) {
          units.push({ productId: item.productId, categoryId: catId });
        }
      }
    }

    return activeMixPromos.map((promo) => {
      const minQty = Math.max(1, promo.mixMatchMinQty ?? promo.mixMatchQuantity ?? 2);
      const allowSameProduct = promo.mixMatchAllowSameProduct !== false;
      const targetProductIds = promo.mixMatchProductIds || [];
      const targetCategoryIds = promo.mixMatchCategoryIds || [];

      const matching = units.filter((u) => {
        if (targetProductIds.length > 0) {
          return targetProductIds.includes(u.productId);
        }
        if (targetCategoryIds.length > 0) {
          return !!(u.categoryId && targetCategoryIds.includes(u.categoryId));
        }
        return false;
      });

      const currentEligibleQty = allowSameProduct
        ? matching.length
        : new Set(matching.map((u) => u.productId)).size;
      const remainingQty = Math.max(0, minQty - currentEligibleQty);

      return {
        promo,
        minQty,
        promoPricePerItem: this.getMixMatchPromoPricePerItem(promo),
        currentEligibleQty,
        remainingQty,
        isMet: remainingQty === 0 && matching.length >= minQty,
        eligibleProductIds: targetProductIds,
        eligibleCategoryIds: targetCategoryIds,
      };
    });
  }

  /**
   * Calculate Mix & Match Quantity-Based Pricing discounts
   * 
   * CONTRACT SPECIFICATION:
   * eligibleQuantity = total quantity of all eligible products in cart/order
   * If eligibleQuantity >= minQuantity:
   *   price of each eligible product = promoPricePerItem
   * If eligibleQuantity < minQuantity:
   *   price of each eligible product = normal price
   * Non-eligible products:
   *   price remains normal price
   * 
   * Strict anti-bundle & anti-multiple rule:
   * BUKAN paket kelipatan (e.g. min 2 -> 2 items, 10 items, or 50 items ALL get promo price per item).
   * Does NOT overwrite base product price in database.
   */
  public static calculateMixMatchDiscounts(
    items: CartItem[],
    promos: Promo[],
    _allProducts?: Product[]
  ): MixMatchResult {
    if (!items || items.length === 0 || !promos || promos.length === 0) {
      return { discount: 0, appliedBundles: [] };
    }

    const activeMixPromos = this.getActiveMixMatchPromos(promos);

    if (activeMixPromos.length === 0) {
      return { discount: 0, appliedBundles: [] };
    }

    const prodCategoryMap = new Map<string, string>();
    if (_allProducts && _allProducts.length > 0) {
      for (const p of _allProducts) {
        if (p.categoryId) prodCategoryMap.set(p.id, p.categoryId);
      }
    }

    // Create a pool of individual units to track usage and avoid double discounting across multiple promos
    interface ItemUnit {
      cartItemId: string;
      productId: string;
      categoryId?: string;
      unitPrice: number;
      isUsed: boolean;
    }

    const unitPool: ItemUnit[] = [];
    for (const item of items) {
      if (item.isPortion && item.portion && Array.isArray(item.portion.components)) {
        const multiplier = Math.max(1, Number(item.quantity) || 1);
        for (const comp of item.portion.components) {
          const totalCompUnits = Math.max(0, Number(comp.quantity) || 0) * multiplier;
          const resolvedCategoryId =
            comp.categoryId || prodCategoryMap.get(comp.productId) || item.categoryId;
          for (let i = 0; i < totalCompUnits; i++) {
            unitPool.push({
              cartItemId: item.cartItemId,
              productId: comp.productId,
              categoryId: resolvedCategoryId,
              unitPrice: comp.unitPrice,
              isUsed: false,
            });
          }
        }
      } else {
        const resolvedCategoryId = item.categoryId || prodCategoryMap.get(item.productId);
        for (let i = 0; i < item.quantity; i++) {
          unitPool.push({
            cartItemId: item.cartItemId,
            productId: item.productId,
            categoryId: resolvedCategoryId,
            unitPrice: item.unitPrice,
            isUsed: false,
          });
        }
      }
    }

    let totalDiscount = 0;
    const appliedBundles: MixMatchBundleDetail[] = [];

    for (const promo of activeMixPromos) {
      const minQty = Math.max(1, promo.mixMatchMinQty ?? promo.mixMatchQuantity ?? 2);
      const allowSameProduct = promo.mixMatchAllowSameProduct !== false;
      const targetProductIds = promo.mixMatchProductIds || [];
      const targetCategoryIds = promo.mixMatchCategoryIds || [];

      // Determine eligible units (Explicit Product IDs first as source of truth, fallback to categories if legacy)
      const matchingUnits = unitPool.filter((u) => {
        if (u.isUsed) return false;
        if (targetProductIds.length > 0) {
          return targetProductIds.includes(u.productId);
        }
        if (targetCategoryIds.length > 0) {
          return !!(u.categoryId && targetCategoryIds.includes(u.categoryId));
        }
        return false;
      });

      // If eligibleQuantity < minQuantity, promo is NOT active
      if (matchingUnits.length < minQty) {
        continue;
      }

      // Check allowSameProduct rule if configured
      if (!allowSameProduct) {
        const uniqueProductCount = new Set(matchingUnits.map((u) => u.productId)).size;
        if (uniqueProductCount < minQty) {
          continue;
        }
      }

      // ALL eligible units receive the promo price
      const selectedUnits = matchingUnits;
      const eligibleQuantity = selectedUnits.length;
      if (eligibleQuantity <= 0) continue;

      // Sum of regular prices of all eligible units
      const normalPriceSum = selectedUnits.reduce((sum, u) => sum + u.unitPrice, 0);

      // Determine promo price per item (Contract: promoPricePerItem)
      let promoDiscount = 0;
      let effectivePromoPricePerItem = 0;

      if (promo.mixMatchPromoPrice !== undefined && promo.mixMatchPromoPrice !== null) {
        // Contract primary mode: explicit promo price per item (e.g., Rp 1.500 / pcs)
        effectivePromoPricePerItem = Number(promo.mixMatchPromoPrice);
        const totalPromoCost = effectivePromoPricePerItem * eligibleQuantity;
        promoDiscount = Math.max(0, normalPriceSum - totalPromoCost);
      } else if (promo.mixMatchDiscountType === 'FIXED_PRICE') {
        // Compatibility mode with legacy FIXED_PRICE
        const pricePerUnit = promo.mixMatchDiscountValue ?? 0;
        effectivePromoPricePerItem = pricePerUnit;
        const totalPromoCost = pricePerUnit * eligibleQuantity;
        promoDiscount = Math.max(0, normalPriceSum - totalPromoCost);
      } else if (promo.mixMatchDiscountType === 'PERCENTAGE') {
        // Compatibility mode with percentage
        const pct = promo.mixMatchDiscountValue ?? promo.discountValue ?? promo.value ?? 0;
        promoDiscount = Math.round(normalPriceSum * (pct / 100));
        effectivePromoPricePerItem = Math.round((normalPriceSum - promoDiscount) / eligibleQuantity);
      } else if (promo.mixMatchDiscountType === 'FIXED') {
        // Compatibility mode with fixed deduction per unit
        const discountPerUnit = promo.mixMatchDiscountValue ?? promo.discountValue ?? promo.value ?? 0;
        promoDiscount = Math.min(normalPriceSum, discountPerUnit * eligibleQuantity);
        effectivePromoPricePerItem = Math.round((normalPriceSum - promoDiscount) / eligibleQuantity);
      } else {
        // Fallback default: use discountValue or value as promo price per item
        effectivePromoPricePerItem = promo.discountValue ?? promo.value ?? 0;
        const totalPromoCost = effectivePromoPricePerItem * eligibleQuantity;
        promoDiscount = Math.max(0, normalPriceSum - totalPromoCost);
      }

      if (promoDiscount > 0) {
        totalDiscount += promoDiscount;
        // Mark these units as used so they are not double-discounted by subsequent promos
        selectedUnits.forEach((u) => (u.isUsed = true));

        appliedBundles.push({
          promoId: promo.id,
          promoName: promo.name,
          bundleCount: 1,
          itemsDiscountedCount: eligibleQuantity,
          discount: promoDiscount,
          promoPricePerItem: effectivePromoPricePerItem,
        });
      }
    }

    return {
      discount: totalDiscount,
      appliedBundles,
    };
  }

  /**
   * Validate and calculate promo discount
   */
  public static calculatePromoDiscount(
    promo: Promo | null,
    subtotal: number,
    deliveryFee: number
  ): { discount: number; effectiveDeliveryFee: number; message?: string } {
    if (!promo || !promo.isActive) {
      return { discount: 0, effectiveDeliveryFee: deliveryFee };
    }

    // Mix & Match is evaluated through bundle analysis
    if (promo.type === 'MIX_MATCH' || promo.isMixMatch) {
      return { discount: 0, effectiveDeliveryFee: deliveryFee };
    }

    if (promo.minPurchase > 0 && subtotal < promo.minPurchase) {
      return {
        discount: 0,
        effectiveDeliveryFee: deliveryFee,
        message: `Minimal belanja Rp ${promo.minPurchase.toLocaleString('id-ID')} untuk promo ini.`,
      };
    }

    let discount = 0;
    let effectiveDeliveryFee = deliveryFee;

    if (promo.type === 'FREE_DELIVERY') {
      discount = deliveryFee;
      effectiveDeliveryFee = 0;
    } else if (promo.type === 'PERCENTAGE') {
      const rawDiscount = Math.round((subtotal * promo.value) / 100);
      if (promo.maxDiscount && promo.maxDiscount > 0) {
        discount = Math.min(rawDiscount, promo.maxDiscount);
      } else {
        discount = rawDiscount;
      }
    } else if (promo.type === 'FIXED') {
      discount = Math.min(promo.value, subtotal);
    }

    return {
      discount,
      effectiveDeliveryFee,
    };
  }

  /**
   * Validate cash payment amount
   */
  public static validateCashPayment(
    total: number,
    amountPaid: number
  ): { isValid: boolean; change: number; message?: string } {
    if (amountPaid < total) {
      return {
        isValid: false,
        change: 0,
        message: `Nominal pembayaran kurang Rp ${(total - amountPaid).toLocaleString('id-ID')}.`,
      };
    }

    return {
      isValid: true,
      change: amountPaid - total,
    };
  }
}
```

### File: `src/services/portionService.ts`
```ts
import {
  Category,
  ModifierGroup,
  ModifierItem,
  Product,
  CartItem,
  CartPortion,
  PortionComponent,
  PortionModifier,
} from '../types';
import { PricingEngine } from './pricingEngine';

export interface PortionDraftInput {
  parentProductId?: string;
  parentName: string;
  categoryId: string;
  categoryName: string;
  components: {
    product: Product;
    quantity: number;
  }[];
  modifiers: PortionModifier[];
  notes?: string;
}

export interface PortionCategoryConfig {
  category: Category;
  products: Product[];
  bumbuGroup: ModifierGroup | null;
  bumbuRequired: boolean;
  bumbuMin: number;
  bumbuMax: number;
  extraGroups: ModifierGroup[];
}

export interface PortionValidationResult {
  isValid: boolean;
  error?: string;
}

/**
 * Generates a unique UUID / collision-resistant portionId
 */
export function generatePortionId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `portion_${crypto.randomUUID()}`;
  }
  const randA = Math.random().toString(36).substring(2, 10);
  const randB = Math.random().toString(36).substring(2, 10);
  return `portion_${Date.now().toString(36)}_${randA}${randB}`;
}

/**
 * Resolves the effective modifier group ID from either orderingConfig or legacy batchModifierGroupId
 */
export function getEffectiveCategoryModifierGroupId(
  category?: Category | null
): string | undefined {
  if (!category) return undefined;
  return category.orderingConfig?.modifierGroupId || category.batchModifierGroupId;
}

/**
 * Checks whether a category uses the Independent Portion Configurator
 */
export function isPortionEnabledCategory(
  category?: Category | null,
  modifierGroups: ModifierGroup[] = []
): boolean {
  if (!category) return false;

  const oc = category.orderingConfig;
  const ocEnabled =
    oc?.groupingEnabled === true && oc.modifierEnabled !== false;
  const batchEnabled = category.batchModifierEnabled === true;

  if (!ocEnabled && !batchEnabled) {
    return false;
  }

  const targetGroupId = getEffectiveCategoryModifierGroupId(category);
  if (targetGroupId) {
    return (
      modifierGroups.length === 0 ||
      modifierGroups.some((g) => g.id === targetGroupId && g.isActive)
    );
  }
  if (category.name.toLowerCase().includes('goreng')) {
    return (
      modifierGroups.length === 0 ||
      modifierGroups.some((g) => g.isActive && g.name.toLowerCase().includes('bumbu'))
    );
  }
  return true;
}

/**
 * Resolves products, primary bumbu group, and extra modifier groups for a portion category
 */
export function resolvePortionCategoryConfig(
  category: Category,
  allProducts: Product[],
  modifierGroups: ModifierGroup[]
): PortionCategoryConfig {
  const categoryProducts = (allProducts || [])
    .filter((p) => p.isActive && p.categoryId === category.id)
    .sort((a, b) => (a.sortOrder ?? 999) - (b.sortOrder ?? 999) || a.name.localeCompare(b.name));

  const oc = category.orderingConfig;
  const targetGroupId = getEffectiveCategoryModifierGroupId(category);

  const bumbuGroup =
    modifierGroups.find(
      (g) =>
        g.isActive &&
        (g.id === targetGroupId ||
          (category.name.toLowerCase().includes('goreng') && g.name.toLowerCase().includes('bumbu')))
    ) || null;

  const isGorengan = category.name.toLowerCase().includes('goreng');
  const bumbuRequired =
    oc?.modifierRequired !== undefined
      ? oc.modifierRequired
      : category.batchModifierRequired !== undefined
      ? category.batchModifierRequired
      : isGorengan;

  const rawMin =
    oc?.modifierMinSelection !== undefined
      ? Number(oc.modifierMinSelection)
      : category.batchModifierMinSelection !== undefined
      ? Number(category.batchModifierMinSelection)
      : bumbuGroup?.minSelection !== undefined
      ? Number(bumbuGroup.minSelection)
      : bumbuRequired
      ? 1
      : 0;
  const bumbuMin = bumbuRequired ? Math.max(1, rawMin || 1) : Math.max(0, rawMin || 0);

  const rawMax =
    oc?.modifierMaxSelection !== undefined && Number(oc.modifierMaxSelection) > 0
      ? Number(oc.modifierMaxSelection)
      : category.batchModifierMaxSelection !== undefined && Number(category.batchModifierMaxSelection) > 0
      ? Number(category.batchModifierMaxSelection)
      : bumbuGroup?.maxSelection !== undefined && Number(bumbuGroup.maxSelection) > 0
      ? Number(bumbuGroup.maxSelection)
      : 2;
  const bumbuMax = Math.max(bumbuMin, rawMax);

  // Collect unique additional modifier groups attached to any product in this category
  const seenExtraGroupIds = new Set<string>();
  const extraGroups: ModifierGroup[] = [];

  for (const prod of categoryProducts) {
    for (const gId of prod.modifierGroupIds || []) {
      if (bumbuGroup && gId === bumbuGroup.id) continue;
      if (seenExtraGroupIds.has(gId)) continue;
      const found = modifierGroups.find((g) => g.id === gId && g.isActive);
      if (found) {
        seenExtraGroupIds.add(gId);
        extraGroups.push(found);
      }
    }
  }

  return {
    category,
    products: categoryProducts,
    bumbuGroup,
    bumbuRequired,
    bumbuMin,
    bumbuMax,
    extraGroups,
  };
}

/**
 * Calculates total quantities already allocated per productId across cart items
 * (optionally excluding a portion currently being edited)
 */
export function getAllocatedProductQuantities(
  items: CartItem[],
  excludePortionId?: string
): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const item of items || []) {
    if (item.isPortion && item.portion) {
      if (excludePortionId && item.portion.portionId === excludePortionId) continue;
      const multiplier = Math.max(1, Number(item.quantity) || 1);
      for (const comp of item.portion.components || []) {
        if (!comp.productId || comp.quantity <= 0) continue;
        counts[comp.productId] = (counts[comp.productId] || 0) + comp.quantity * multiplier;
      }
    } else if (item.productId) {
      counts[item.productId] = (counts[item.productId] || 0) + (Number(item.quantity) || 0);
    }
  }
  return counts;
}

/**
 * Calculates total quantities already allocated per modifier (`groupId:modifierId`) across cart items
 */
export function getAllocatedModifierQuantities(
  items: CartItem[],
  excludePortionId?: string
): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const item of items || []) {
    if (item.isPortion && item.portion) {
      if (excludePortionId && item.portion.portionId === excludePortionId) continue;
      const multiplier = Math.max(1, Number(item.quantity) || 1);
      for (const mod of item.portion.modifiers || []) {
        const key = `${mod.groupId}:${mod.modifierId}`;
        counts[key] = (counts[key] || 0) + multiplier;
      }
    } else if (item.selectedModifiers) {
      const multiplier = Math.max(1, Number(item.quantity) || 1);
      for (const mod of item.selectedModifiers) {
        if (mod.groupId && mod.item?.id) {
          const key = `${mod.groupId}:${mod.item.id}`;
          counts[key] = (counts[key] || 0) + multiplier;
        }
      }
    }
  }
  return counts;
}

/**
 * Computes normalized components, modifiers, and subtotal for a portion
 */
export function computePortionPayload(
  portionId: string,
  draft: PortionDraftInput
): { portion: CartPortion; cartItem: CartItem } {
  const normalizedComponents: PortionComponent[] = (draft.components || [])
    .filter((entry) => entry.product && entry.quantity > 0)
    .map((entry) => {
      const qty = Math.max(1, Math.floor(Number(entry.quantity) || 0));
      const unitPrice = PricingEngine.calculateUnitPrice(entry.product, qty);
      const lineTotal = unitPrice * qty;
      return {
        productId: entry.product.id,
        productName: entry.product.name,
        productImage: entry.product.imageUrl || '/trimmed_store.png',
        sku: entry.product.sku,
        categoryId: entry.product.categoryId,
        basePrice: entry.product.price,
        unitPrice,
        quantity: qty,
        lineTotal,
      };
    });

  const normalizedModifiers: PortionModifier[] = (draft.modifiers || []).map((m) => ({
    groupId: m.groupId,
    groupName: m.groupName,
    modifierId: m.modifierId,
    modifierName: m.modifierName,
    price: Number(m.price) || 0,
  }));

  const componentsSubtotal = normalizedComponents.reduce((sum, c) => sum + c.lineTotal, 0);
  const modifiersSubtotal = normalizedModifiers.reduce((sum, m) => sum + m.price, 0);
  const subtotal = Math.max(0, componentsSubtotal + modifiersSubtotal);

  const safeNotes = typeof draft.notes === 'string' && draft.notes.trim() ? draft.notes.trim() : undefined;
  const firstComp = normalizedComponents[0];

  const portion: CartPortion = {
    portionId,
    parentProductId: draft.parentProductId || firstComp?.productId || draft.categoryId,
    parentName: draft.parentName.trim() || draft.categoryName || 'Aneka Gorengan',
    categoryId: draft.categoryId,
    categoryName: draft.categoryName,
    components: normalizedComponents,
    modifiers: normalizedModifiers,
    ...(safeNotes ? { notes: safeNotes } : {}),
    subtotal,
  };

  const cartItem: CartItem = {
    cartItemId: portionId,
    productId: portion.parentProductId || draft.categoryId,
    productName: portion.parentName,
    productImage: firstComp?.productImage || '/trimmed_store.png',
    basePrice: subtotal,
    unitPrice: subtotal,
    quantity: 1,
    selectedModifiers: [],
    modifiersPrice: 0,
    lineTotal: subtotal,
    notes: safeNotes,
    categoryId: draft.categoryId,
    isPortion: true,
    portion,
  };

  return { portion, cartItem };
}

/**
 * Validates a portion configuration before adding or saving in cart
 */
export function validatePortionDraft(
  draft: PortionDraftInput,
  config: PortionCategoryConfig,
  existingItems: CartItem[] = [],
  editingPortionId?: string
): PortionValidationResult {
  const nonZeroComponents = (draft.components || []).filter((c) => c.quantity > 0);
  if (nonZeroComponents.length === 0) {
    return { isValid: false, error: 'Pilih minimal 1 item menu untuk porsi ini.' };
  }

  const allocatedProducts = getAllocatedProductQuantities(existingItems, editingPortionId);
  const allocatedModifiers = getAllocatedModifierQuantities(existingItems, editingPortionId);

  for (const entry of nonZeroComponents) {
    const prod = entry.product;
    const qty = Math.floor(Number(entry.quantity) || 0);
    if (!prod || !prod.isActive || !prod.isAvailable) {
      return { isValid: false, error: `Menu "${prod?.name || 'Produk'}" sedang tidak tersedia.` };
    }
    if (qty <= 0) {
      return { isValid: false, error: `Jumlah untuk "${prod.name}" harus lebih dari 0.` };
    }
    if (prod.stockEnabled === true) {
      const totalStock = Math.max(0, Math.floor(Number(prod.stock) || 0));
      const alreadyAllocated = allocatedProducts[prod.id] || 0;
      const remaining = Math.max(0, totalStock - alreadyAllocated);
      if (qty > remaining) {
        return {
          isValid: false,
          error:
            remaining <= 0
              ? `Stok "${prod.name}" sudah habis atau terpakai seluruhnya di keranjang.`
              : `Stok "${prod.name}" tersisa ${remaining} pcs (sudah ada ${alreadyAllocated} di keranjang).`,
        };
      }
    }
  }

  // Validate primary Bumbu group
  if (config.bumbuGroup) {
    const selectedBumbu = (draft.modifiers || []).filter(
      (m) => m.groupId === config.bumbuGroup!.id
    );
    if (config.bumbuRequired && selectedBumbu.length < config.bumbuMin) {
      return {
        isValid: false,
        error: `Pilih minimal ${config.bumbuMin} ${config.bumbuGroup.name.toLowerCase()} untuk porsi ini.`,
      };
    }
    if (selectedBumbu.length > config.bumbuMax) {
      return {
        isValid: false,
        error: `Maksimal ${config.bumbuMax} pilihan untuk ${config.bumbuGroup.name}.`,
      };
    }
  }

  // Validate extra modifier groups
  for (const grp of config.extraGroups) {
    const selectedInGrp = (draft.modifiers || []).filter((m) => m.groupId === grp.id);
    if (grp.isRequired && selectedInGrp.length < (grp.minSelection || 1)) {
      return {
        isValid: false,
        error: `Pilih minimal ${grp.minSelection || 1} opsi pada "${grp.name}".`,
      };
    }
    if (grp.maxSelection > 0 && selectedInGrp.length > grp.maxSelection) {
      return {
        isValid: false,
        error: `Maksimal ${grp.maxSelection} opsi pada "${grp.name}".`,
      };
    }
  }

  // Validate availability & stock of all selected modifiers
  const allGroups = [
    ...(config.bumbuGroup ? [config.bumbuGroup] : []),
    ...config.extraGroups,
  ];
  for (const mod of draft.modifiers || []) {
    const grp = allGroups.find((g) => g.id === mod.groupId);
    const modItem: ModifierItem | undefined = grp?.items?.find((it) => it.id === mod.modifierId);
    if (!modItem || !modItem.isActive || modItem.isAvailable === false || modItem.status === 'SOLD_OUT') {
      return {
        isValid: false,
        error: `Pilihan "${mod.modifierName}" sedang habis atau tidak tersedia.`,
      };
    }
    if (modItem.stockEnabled === true) {
      const totalStock = Math.max(0, Math.floor(Number(modItem.stock) || 0));
      const alreadyAllocated = allocatedModifiers[`${mod.groupId}:${mod.modifierId}`] || 0;
      const remaining = Math.max(0, totalStock - alreadyAllocated);
      if (remaining < 1) {
        return {
          isValid: false,
          error: `Stok "${mod.modifierName}" habis atau sudah dipakai porsi lain di keranjang.`,
        };
      }
    }
  }

  return { isValid: true };
}

/**
 * Pure state transition: Add an independent portion (always gets a unique portionId)
 */
export function addPortionToItems(
  items: CartItem[],
  draft: PortionDraftInput,
  explicitPortionId?: string
): { items: CartItem[]; portionId: string } {
  const portionId = explicitPortionId || generatePortionId();
  const { cartItem } = computePortionPayload(portionId, draft);
  return {
    items: [...items, cartItem],
    portionId,
  };
}

/**
 * Pure state transition: Edit ONLY the target portion atomically without changing portionId or affecting other portions
 */
export function updatePortionInItems(
  items: CartItem[],
  portionId: string,
  draft: PortionDraftInput
): CartItem[] {
  const { cartItem } = computePortionPayload(portionId, draft);
  return items.map((item) => {
    if (item.isPortion && (item.portion?.portionId === portionId || item.cartItemId === portionId)) {
      return cartItem;
    }
    return item;
  });
}

/**
 * Pure state transition: Remove ONLY the target portion
 */
export function removePortionFromItems(items: CartItem[], portionId: string): CartItem[] {
  return items.filter(
    (item) => !(item.isPortion && (item.portion?.portionId === portionId || item.cartItemId === portionId))
  );
}

/**
 * Revalidates cart items (including all portions and regular items) against live catalog before checkout.
 * - Refreshes stale draft prices from live catalog
 * - Blocks overselling across portions & regular items
 */
export function revalidateCartForCheckout(
  items: CartItem[],
  liveProducts: Product[],
  liveModifierGroups: ModifierGroup[]
): { isValid: boolean; errors: string[]; revalidatedItems: CartItem[] } {
  const errors: string[] = [];
  const requestedProductQty: Record<string, { name: string; qty: number; stock?: number; stockEnabled?: boolean }> = {};
  const requestedModifierQty: Record<string, { name: string; qty: number; stock?: number; stockEnabled?: boolean }> = {};

  const revalidatedItems: CartItem[] = items.map((item) => {
    if (item.isPortion && item.portion) {
      const multiplier = Math.max(1, Number(item.quantity) || 1);
      const refreshedComponents: PortionComponent[] = item.portion.components.map((comp) => {
        const liveProd = liveProducts.find((p) => p.id === comp.productId);
        if (!liveProd || !liveProd.isActive || !liveProd.isAvailable) {
          errors.push(`Menu "${comp.productName}" tidak lagi tersedia.`);
        } else {
          if (!requestedProductQty[liveProd.id]) {
            requestedProductQty[liveProd.id] = {
              name: liveProd.name,
              qty: 0,
              stock: liveProd.stock,
              stockEnabled: liveProd.stockEnabled,
            };
          }
          requestedProductQty[liveProd.id].qty += comp.quantity * multiplier;
        }
        const unitPrice = liveProd
          ? PricingEngine.calculateUnitPrice(liveProd, comp.quantity)
          : comp.unitPrice;
        return {
          ...comp,
          productName: liveProd?.name || comp.productName,
          sku: liveProd?.sku ?? comp.sku,
          basePrice: liveProd?.price ?? comp.basePrice,
          unitPrice,
          lineTotal: unitPrice * comp.quantity,
        };
      });

      const refreshedModifiers: PortionModifier[] = item.portion.modifiers.map((mod) => {
        const liveGroup = liveModifierGroups.find((g) => g.id === mod.groupId);
        const liveModItem = liveGroup?.items?.find((it) => it.id === mod.modifierId);
        if (
          liveGroup &&
          (!liveModItem || !liveModItem.isActive || liveModItem.isAvailable === false || liveModItem.status === 'SOLD_OUT')
        ) {
          errors.push(`Pilihan bumbu/tambahan "${mod.modifierName}" sedang habis.`);
        } else if (liveModItem) {
          const key = `${mod.groupId}:${mod.modifierId}`;
          if (!requestedModifierQty[key]) {
            requestedModifierQty[key] = {
              name: liveModItem.name,
              qty: 0,
              stock: liveModItem.stock,
              stockEnabled: liveModItem.stockEnabled,
            };
          }
          requestedModifierQty[key].qty += multiplier;
        }
        return {
          ...mod,
          modifierName: liveModItem?.name || mod.modifierName,
          price: liveModItem ? Number(liveModItem.price) || 0 : mod.price,
        };
      });

      const subtotal =
        refreshedComponents.reduce((s, c) => s + c.lineTotal, 0) +
        refreshedModifiers.reduce((s, m) => s + m.price, 0);

      return {
        ...item,
        unitPrice: subtotal,
        lineTotal: subtotal * multiplier,
        portion: {
          ...item.portion,
          components: refreshedComponents,
          modifiers: refreshedModifiers,
          subtotal,
        },
      };
    }

    // Regular item validation, live price refresh & stock accumulation
    const liveProd = liveProducts.find((p) => p.id === item.productId);
    if (!liveProd || !liveProd.isActive || !liveProd.isAvailable) {
      errors.push(`Menu "${liveProd?.name || item.productName}" sedang habis atau tidak tersedia.`);
    } else {
      if (!requestedProductQty[liveProd.id]) {
        requestedProductQty[liveProd.id] = {
          name: liveProd.name,
          qty: 0,
          stock: liveProd.stock,
          stockEnabled: liveProd.stockEnabled,
        };
      }
      requestedProductQty[liveProd.id].qty += item.quantity;
    }

    const refreshedSelectedModifiers = (item.selectedModifiers || []).map((mod) => {
      const liveGroup = liveModifierGroups.find((g) => g.id === mod.groupId);
      const liveModItem = liveGroup?.items?.find((it) => it.id === mod.item?.id);
      if (
        liveGroup &&
        (!liveModItem || !liveModItem.isActive || liveModItem.isAvailable === false || liveModItem.status === 'SOLD_OUT')
      ) {
        errors.push(`Opsi "${mod.item?.name || 'Tambahan'}" sedang habis.`);
      } else if (liveModItem) {
        const key = `${mod.groupId}:${liveModItem.id}`;
        if (!requestedModifierQty[key]) {
          requestedModifierQty[key] = {
            name: liveModItem.name,
            qty: 0,
            stock: liveModItem.stock,
            stockEnabled: liveModItem.stockEnabled,
          };
        }
        requestedModifierQty[key].qty += item.quantity;
      }
      return liveModItem
        ? {
            ...mod,
            groupName: liveGroup?.name || mod.groupName,
            item: liveModItem,
          }
        : mod;
    });

    const refreshedUnitPrice = liveProd
      ? PricingEngine.calculateUnitPrice(liveProd, item.quantity)
      : item.unitPrice;
    const refreshedModifiersPrice = PricingEngine.calculateModifiersPrice(refreshedSelectedModifiers);
    const refreshedLineTotal = PricingEngine.calculateLineTotal(
      refreshedUnitPrice,
      refreshedModifiersPrice,
      item.quantity
    );

    return {
      ...item,
      productName: liveProd?.name || item.productName,
      basePrice: liveProd?.price ?? item.basePrice,
      unitPrice: refreshedUnitPrice,
      selectedModifiers: refreshedSelectedModifiers,
      modifiersPrice: refreshedModifiersPrice,
      lineTotal: refreshedLineTotal,
      categoryId: liveProd?.categoryId || item.categoryId,
    };
  });

  // Check aggregate product stocks
  for (const info of Object.values(requestedProductQty)) {
    if (info.stockEnabled === true) {
      const available = Math.max(0, Math.floor(Number(info.stock) || 0));
      if (info.qty > available) {
        errors.push(
          available <= 0
            ? `Stok "${info.name}" sudah habis.`
            : `Total pesanan "${info.name}" (${info.qty} pcs) melebihi sisa stok (${available} pcs).`
        );
      }
    }
  }

  // Check aggregate modifier stocks
  for (const info of Object.values(requestedModifierQty)) {
    if (info.stockEnabled === true) {
      const available = Math.max(0, Math.floor(Number(info.stock) || 0));
      if (info.qty > available) {
        errors.push(
          available <= 0
            ? `Stok "${info.name}" sudah habis.`
            : `Total pemakaian "${info.name}" (${info.qty}) melebihi sisa stok (${available}).`
        );
      }
    }
  }

  return {
    isValid: errors.length === 0,
    errors: Array.from(new Set(errors)),
    revalidatedItems,
  };
}
```

### File: `src/services/whatsappService.ts`
```ts
import { Order, PaymentMethod } from '../types';

export class WhatsAppService {
  public static readonly STORE_PHONE = '085878775527';
  public static readonly INT_PHONE = '6285878775527';

  public static normalizePhone(rawPhone?: string, fallback = WhatsAppService.INT_PHONE): string {
    const digits = String(rawPhone || '').replace(/\D/g, '');
    if (!digits) return fallback;
    if (digits.startsWith('62')) return digits;
    if (digits.startsWith('0')) return `62${digits.slice(1)}`;
    if (digits.startsWith('8')) return `62${digits}`;
    return digits;
  }

  private static formatRupiah(amount: unknown): string {
    const safeVal = Math.max(0, Math.round(Number(amount) || 0));
    return `Rp${safeVal.toLocaleString('id-ID')}`;
  }

  private static formatOrderDate(createdAt?: string): string {
    if (!createdAt) return '-';
    const d = new Date(createdAt);
    if (Number.isNaN(d.getTime())) return '-';
    return d.toLocaleString('id-ID', {
      dateStyle: 'medium',
      timeStyle: 'short',
    });
  }

  private static getPaymentMethodLabel(method: PaymentMethod | string): string {
    switch (method) {
      case 'CASH':
        return 'Cash (Tunai)';
      case 'COD':
        return 'Bayar di Tempat (COD)';
      case 'QRIS':
        return 'QRIS';
      case 'BANK_TRANSFER':
        return 'Transfer Bank';
      case 'MULTI':
        return 'Split Payment';
      default:
        return String(method || 'Tunai');
    }
  }

  private static getServiceLabel(order: Order): string {
    if (order.serviceType === 'DELIVERY') {
      const area = order.deliveryAreaName?.trim();
      return area ? `Delivery Antar (${area})` : 'Delivery Antar';
    }
    if (order.serviceType === 'TAKEAWAY') {
      return 'Ambil Sendiri (Takeaway)';
    }
    return 'Makan di Tempat (Dine In)';
  }

  /**
   * Format order into a clean, professional WhatsApp text message
   * Reads strictly from final Order transaction snapshot (zero dependency on active UI state).
   */
  public static formatOrderMessage(order: Order): string {
    const hasPortions = (order.items || []).some((it) => it.isPortion && it.portion);

    if (hasPortions) {
      return this.formatPortionOrderMessage(order);
    }

    return this.formatLegacyOrderMessage(order);
  }

  /**
   * Format WhatsApp message for orders containing Independent Portions (e.g. Aneka Gorengan)
   */
  private static formatPortionOrderMessage(order: Order): string {
    const divider = '━━━━━━━━━━━━━━━━━━';
    const lines: string[] = [];

    const rawOrderNum = String(order.orderNumber || '').trim();
    const orderNumDisplay = rawOrderNum
      ? rawOrderNum.startsWith('#')
        ? rawOrderNum
        : `#${rawOrderNum}`
      : '#HUMA';

    const formattedTime = this.formatOrderDate(order.createdAt);

    lines.push('🍔 *PESANAN BARU — HUMA FOOD*');
    lines.push('');
    lines.push(`No. Pesanan: ${orderNumDisplay}`);
    lines.push(`Waktu: ${formattedTime}`);

    const custName = order.customer?.name?.trim();
    if (custName && custName !== 'Pelanggan' && custName !== '-') {
      lines.push(`Pemesan: ${custName}`);
    }

    lines.push(`Layanan: ${this.getServiceLabel(order)}`);

    const address = order.customer?.address?.trim();
    if (order.serviceType === 'DELIVERY' && address && address !== '-') {
      lines.push(`Alamat: ${address}`);
    }

    const orderNotes = order.customer?.notes?.trim();
    if (orderNotes) {
      lines.push(`Catatan: ${orderNotes}`);
    }

    lines.push('');
    lines.push(divider);
    lines.push('*RINCIAN PESANAN*');
    lines.push('');

    const portionCounters: Record<string, number> = {};

    (order.items || []).forEach((item) => {
      if (item.isPortion && item.portion) {
        const portion = item.portion;
        const parentKey = portion.parentName || portion.categoryName || 'Aneka Gorengan';
        portionCounters[parentKey] = (portionCounters[parentKey] || 0) + 1;
        const porsiLabel = `Porsi ${String(portionCounters[parentKey]).padStart(2, '0')}`;

        lines.push(`*${parentKey} — ${porsiLabel}*`);

        (portion.components || []).forEach((comp) => {
          if (comp.quantity > 0) {
            lines.push(`• ${comp.productName} × ${comp.quantity}`);
          }
        });

        const modNames = (portion.modifiers || [])
          .map((m) => m.modifierName?.trim())
          .filter((n): n is string => Boolean(n));
        if (modNames.length > 0) {
          lines.push(`Bumbu: ${modNames.join(', ')}`);
        }

        if (portion.notes && portion.notes.trim()) {
          lines.push(`Catatan Porsi: ${portion.notes.trim()}`);
        }

        const porsiSubtotal = portion.subtotal ?? item.lineTotal;
        lines.push(`Subtotal Porsi: ${this.formatRupiah(porsiSubtotal)}`);
        lines.push('');
      } else {
        // Regular item inside a mixed order
        lines.push(`• *${item.quantity}x ${item.productName}* — ${this.formatRupiah(item.lineTotal)}`);
        if (item.selectedModifiers && item.selectedModifiers.length > 0) {
          const modTexts = item.selectedModifiers
            .map((m) => {
              const name = m.item?.name?.trim();
              if (!name) return '';
              return m.item.price > 0 ? `${name} (+${this.formatRupiah(m.item.price)})` : name;
            })
            .filter(Boolean);
          if (modTexts.length > 0) {
            lines.push(`  ↳ Pilihan: ${modTexts.join(', ')}`);
          }
        }
        if (item.notes && item.notes.trim()) {
          lines.push(`  ↳ Catatan: "${item.notes.trim()}"`);
        }
        lines.push('');
      }
    });

    lines.push(divider);
    lines.push(`Subtotal: ${this.formatRupiah(order.subtotal)}`);

    if (Number(order.discount) > 0) {
      const promoSuffix = order.promoCode?.trim() ? ` (${order.promoCode.trim()})` : '';
      lines.push(`Diskon${promoSuffix}: -${this.formatRupiah(order.discount)}`);
    }

    if (order.serviceType === 'DELIVERY' && Number(order.deliveryFee) > 0) {
      lines.push(`Ongkir: ${this.formatRupiah(order.deliveryFee)}`);
    }

    lines.push(`*TOTAL BAYAR: ${this.formatRupiah(order.total)}*`);
    lines.push('');
    lines.push(`Pembayaran: ${this.getPaymentMethodLabel(order.paymentMethod)}`);

    if (order.paymentMethod === 'CASH' || order.paymentMethod === 'COD') {
      const paid = Number(order.amountPaid) > 0 ? order.amountPaid : order.total;
      const change = Math.max(0, Number(order.change) || 0);
      lines.push(`Uang Diberikan: ${this.formatRupiah(paid)}`);
      lines.push(`Kembalian: ${this.formatRupiah(change)}`);
    } else if (
      order.paymentMethod === 'MULTI' &&
      Array.isArray(order.splitPayments) &&
      order.splitPayments.length > 0
    ) {
      order.splitPayments.forEach((sp) => {
        lines.push(`• ${this.getPaymentMethodLabel(sp.method)}: ${this.formatRupiah(sp.amount)}`);
      });
    }

    lines.push('');
    lines.push(divider);
    lines.push('Mohon konfirmasi pesanan ini.');
    lines.push('Terima kasih telah memesan di HUMA FOOD!');

    return lines.join('\n');
  }

  /**
   * Preserves existing WhatsApp format for regular (non-portion) orders
   * with strict null/undefined & payment rules.
   */
  private static formatLegacyOrderMessage(order: Order): string {
    const divider = '━━━━━━━━━━━━━━━━━━━━━━';
    const lines: string[] = [];

    lines.push('🍔 *PESANAN BARU — HUMA FOOD*');
    lines.push('_Jajan dekat rasa bersahabat_');
    lines.push(divider);
    lines.push(`📋 *No. Pesanan:* ${order.orderNumber || '-'}`);
    lines.push(`📅 *Waktu:* ${this.formatOrderDate(order.createdAt)}`);
    lines.push(`👤 *Pelanggan:* ${order.customer?.name?.trim() || 'Pelanggan'}`);
    lines.push(
      `📱 *No. WA:* ${
        order.customer?.whatsapp && order.customer.whatsapp.trim() !== ''
          ? order.customer.whatsapp
          : '-'
      }`
    );
    lines.push(
      `🛵 *Layanan:* ${
        order.serviceType === 'DELIVERY'
          ? 'Delivery Antar'
          : order.serviceType === 'TAKEAWAY'
          ? 'Bawa Pulang (Takeaway)'
          : 'Makan di Tempat (Dine In)'
      }`
    );

    if (order.serviceType === 'DELIVERY') {
      if (order.deliveryAreaName?.trim()) {
        lines.push(`📍 *Area:* ${order.deliveryAreaName.trim()}`);
      }
      if (order.customer?.address?.trim()) {
        lines.push(`🏠 *Alamat:* ${order.customer.address.trim()}`);
      }
    }

    if (order.customer?.notes && order.customer.notes.trim()) {
      lines.push(`📝 *Catatan Order:* ${order.customer.notes.trim()}`);
    }

    lines.push(divider);
    lines.push('🛒 *RINCIAN PESANAN:*');

    (order.items || []).forEach((item) => {
      const itemSubtotal = Math.max(0, Number(item.lineTotal) || 0).toLocaleString('id-ID');
      lines.push(`• *${item.quantity}x ${item.productName}* — Rp ${itemSubtotal}`);

      if (item.selectedModifiers && item.selectedModifiers.length > 0) {
        const modTexts = item.selectedModifiers.map(
          (m) => `${m.item.name}${m.item.price > 0 ? ` (+Rp ${m.item.price.toLocaleString('id-ID')})` : ''}`
        );
        lines.push(`  ↳ _Pilihan: ${modTexts.join(', ')}_`);
      }

      if (item.notes && item.notes.trim()) {
        lines.push(`  ↳ _Catatan: "${item.notes.trim()}"_`);
      }
    });

    if (order.batchModifiers && order.batchModifiers.length > 0) {
      lines.push(divider);
      lines.push('🧂 *PILIHAN BUMBU / RASA:*');
      order.batchModifiers.forEach((bm) => {
        const optionNames =
          bm.selectedModifiers?.map((m) => m.modifierName) ||
          bm.options.filter((o) => (o.quantity ?? 1) > 0).map((o) => o.modifierName);
        if (optionNames.length > 0) {
          lines.push(`• *${bm.modifierGroupName || bm.categoryName}* (${bm.categoryName}): ${optionNames.join(', ')}`);
        }
      });
    }

    lines.push(divider);
    lines.push(`Subtotal: Rp ${Math.max(0, Number(order.subtotal) || 0).toLocaleString('id-ID')}`);

    if (Number(order.discount) > 0) {
      lines.push(
        `Diskon ${order.promoCode ? `(${order.promoCode})` : ''}: -Rp ${Number(order.discount).toLocaleString('id-ID')}`
      );
    }

    if (order.serviceType === 'DELIVERY' && Number(order.deliveryFee) > 0) {
      lines.push(`Ongkos Kirim: Rp ${Number(order.deliveryFee).toLocaleString('id-ID')}`);
    }

    lines.push(`💰 *TOTAL BAYAR: Rp ${Math.max(0, Number(order.total) || 0).toLocaleString('id-ID')}*`);
    lines.push(divider);

    const paymentLabel = this.getPaymentMethodLabel(order.paymentMethod);
    lines.push(`💳 *Metode Pembayaran:* ${paymentLabel}`);

    if (order.paymentMethod === 'CASH' || order.paymentMethod === 'COD') {
      lines.push(`💵 *Uang Diberikan:* Rp ${(order.amountPaid || order.total).toLocaleString('id-ID')}`);
      lines.push(`🪙 *Kembalian:* Rp ${(order.change || 0).toLocaleString('id-ID')}`);
    } else if (
      order.paymentMethod === 'MULTI' &&
      Array.isArray(order.splitPayments) &&
      order.splitPayments.length > 0
    ) {
      order.splitPayments.forEach((sp) => {
        lines.push(`  • ${this.getPaymentMethodLabel(sp.method)}: Rp ${Number(sp.amount || 0).toLocaleString('id-ID')}`);
      });
    }

    lines.push(divider);
    lines.push('Terima kasih atas pesanan Anda! 🙏');
    lines.push('Mohon konfirmasi jika pesanan ini sudah benar.');

    return lines.join('\n');
  }

  /**
   * Format cart items for direct quick WhatsApp ordering
   */
  public static formatCartQuickOrderMessage(
    items: { quantity: number; productName: string; lineTotal: number; selectedModifiers?: any[]; notes?: string; isPortion?: boolean; portion?: any }[],
    total: number,
    subtotal: number,
    discount: number,
    storeName = 'HUMA FOOD'
  ): string {
    const divider = '━━━━━━━━━━━━━━━━━━━━━━';
    const lines: string[] = [];

    lines.push(`🍔 *PESANAN CEPAT — ${storeName.toUpperCase()}*`);
    lines.push('_Jajan dekat rasa bersahabat_');
    lines.push(divider);
    lines.push('🛒 *RINCIAN PESANAN SAYA:*');

    const portionCounters: Record<string, number> = {};

    (items || []).forEach((item) => {
      if (item.isPortion && item.portion) {
        const key = item.portion.parentName || 'Aneka Gorengan';
        portionCounters[key] = (portionCounters[key] || 0) + 1;
        const porsiLabel = `Porsi ${String(portionCounters[key]).padStart(2, '0')}`;
        lines.push(`*${key} — ${porsiLabel}*`);
        (item.portion.components || []).forEach((c: any) => {
          lines.push(`• ${c.productName} × ${c.quantity}`);
        });
        const modNames = (item.portion.modifiers || []).map((m: any) => m.modifierName).filter(Boolean);
        if (modNames.length > 0) {
          lines.push(`Bumbu: ${modNames.join(', ')}`);
        }
        lines.push(`Subtotal Porsi: ${this.formatRupiah(item.portion.subtotal ?? item.lineTotal)}`);
      } else {
        lines.push(`• *${item.quantity}x ${item.productName}* — Rp ${item.lineTotal.toLocaleString('id-ID')}`);
        if (item.selectedModifiers && item.selectedModifiers.length > 0) {
          const mods = item.selectedModifiers.map((m: any) => m.item?.name || m.name).join(', ');
          lines.push(`  ↳ _Pilihan: ${mods}_`);
        }
        if (item.notes && item.notes.trim()) {
          lines.push(`  ↳ _Catatan: "${item.notes}"_`);
        }
      }
    });

    lines.push(divider);
    lines.push(`Subtotal: Rp ${subtotal.toLocaleString('id-ID')}`);
    if (discount > 0) {
      lines.push(`Diskon Promo: -Rp ${discount.toLocaleString('id-ID')}`);
    }
    lines.push(`💰 *TOTAL BAYAR: Rp ${total.toLocaleString('id-ID')}*`);
    lines.push(divider);
    lines.push('Halo Admin, mohon bantu proses pesanan saya di atas ya. Terima kasih! 🙏');

    return lines.join('\n');
  }

  /**
   * Get direct WhatsApp URL from cart items
   */
  public static getCartWhatsAppUrl(
    items: any[],
    total: number,
    subtotal: number,
    discount: number,
    targetPhone = WhatsAppService.INT_PHONE,
    storeName = 'HUMA FOOD'
  ): string {
    const cleanPhone = this.normalizePhone(targetPhone);
    const message = this.formatCartQuickOrderMessage(items, total, subtotal, discount, storeName);
    return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(message)}`;
  }

  /**
   * Get direct WhatsApp Web / App URL
   */
  public static getWhatsAppUrl(order: Order, targetPhone = WhatsAppService.INT_PHONE): string {
    const cleanPhone = this.normalizePhone(targetPhone);
    const message = this.formatOrderMessage(order);
    return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(message)}`;
  }
}
```

### File: `src/services/receiptService.ts`
```ts
import { Order, StoreSettings, PointRedemption, Customer } from '../types';

export class ReceiptService {
  /**
   * Escape HTML special characters to prevent XSS in printable receipt documents
   */
  public static escapeHtml(value: unknown): string {
    return String(value ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  /**
   * Validate and sanitize URL schemes allowed in receipt <img> tags
   */
  public static sanitizeImageUrl(url: unknown): string {
    const raw = String(url ?? '').trim();
    if (!raw) return '';
    if (
      raw.startsWith('http://') ||
      raw.startsWith('https://') ||
      raw.startsWith('/') ||
      raw.startsWith('data:image/') ||
      raw.startsWith('blob:')
    ) {
      return raw.replace(/"/g, '&quot;');
    }
    return '';
  }

  /**
   * Safely format ISO/date values without producing "Invalid Date"
   */
  public static formatReceiptDate(dateInput?: string): string {
    if (!dateInput) return '-';
    const d = new Date(dateInput);
    if (Number.isNaN(d.getTime())) return '-';
    return d.toLocaleString('id-ID', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  }

  /**
   * Format standard thermal receipt text (58mm/80mm compatible)
   */
  public static formatTextReceipt(order: Order, settings?: Partial<StoreSettings>): string {
    const storeName = settings?.storeName || 'HUMA FOOD';
    const tagline = settings?.tagline || 'Jajan dekat rasa bersahabat';
    const address = settings?.address || 'Perum Gina Blok B No. 12';
    const wa = settings?.whatsapp || '085878775527';

    const eqLine = '========================================';
    const dashLine = '----------------------------------------';

    const formattedDate = this.formatReceiptDate(order.createdAt);

    const lines: string[] = [
      eqLine,
      `             ${storeName}`,
      `     "${tagline}"`,
      `       ${address}`,
      `          WA: ${wa}`,
      eqLine,
      '',
      `No. Pesanan : ${order.orderNumber}`,
      `Tanggal     : ${formattedDate}`,
      `Pelanggan   : ${order.customer.name}`,
      `No. WA      : ${order.customer.whatsapp && order.customer.whatsapp !== '-' ? order.customer.whatsapp : '-'}`,
      `Layanan     : ${order.serviceType === 'DELIVERY' ? `Delivery (${order.deliveryAreaName || 'Area'})` : order.serviceType === 'TAKEAWAY' ? 'Takeaway' : 'Dine In'}`,
    ];

    if (order.serviceType === 'DELIVERY' && order.customer.address) {
      lines.push(`Alamat      : ${order.customer.address}`);
    }

    if (order.cashierName) {
      lines.push(`Kasir       : ${order.cashierName}`);
    }

    lines.push(dashLine);
    lines.push('ITEM');
    lines.push(dashLine);

    const portionCounters: Record<string, number> = {};
    order.items.forEach((item) => {
      if (item.isPortion && item.portion) {
        const parentName = item.portion.parentName || item.portion.categoryName || 'Aneka Gorengan';
        portionCounters[parentName] = (portionCounters[parentName] || 0) + 1;
        const porsiLabel = `Porsi ${String(portionCounters[parentName]).padStart(2, '0')}`;
        const headerLeft = `${parentName} - ${porsiLabel}`.slice(0, 25).padEnd(26, ' ');
        const headerRight = `Rp ${item.lineTotal.toLocaleString('id-ID')}`.padStart(14, ' ');
        lines.push(headerLeft + headerRight);

        (item.portion.components || []).forEach((comp) => {
          lines.push(`   • ${comp.productName} x ${comp.quantity}`);
        });

        const modNames = (item.portion.modifiers || []).map((m) => m.modifierName).filter(Boolean);
        if (modNames.length > 0) {
          lines.push(`   ↳ Bumbu: ${modNames.join(', ')}`);
        }

        if (item.portion.notes && item.portion.notes.trim()) {
          lines.push(`   ↳ Catatan: "${item.portion.notes.trim()}"`);
        }
        return;
      }

      const lineText = `${item.quantity}x ${item.productName}`.padEnd(26, ' ') + `Rp ${item.lineTotal.toLocaleString('id-ID')}`.padStart(14, ' ');
      lines.push(lineText);

      if (item.selectedModifiers && item.selectedModifiers.length > 0) {
        const modSummary = item.selectedModifiers.map((m) => m.item.name).join(', ');
        lines.push(`   ↳ ${modSummary}`);
      }

      if (item.notes && item.notes.trim()) {
        lines.push(`   ↳ Catatan: "${item.notes.trim()}"`);
      }
    });

    if (order.batchModifiers && order.batchModifiers.length > 0) {
      lines.push(dashLine);
      lines.push('PILIHAN BUMBU:');
      order.batchModifiers.forEach((bm) => {
        const optionNames =
          bm.selectedModifiers?.map((m) => m.modifierName) ||
          bm.options.filter((o) => (o.quantity ?? 1) > 0).map((o) => o.modifierName);
        if (optionNames.length > 0) {
          lines.push(` * ${bm.modifierGroupName || bm.categoryName}: ${optionNames.join(', ')}`);
        }
      });
    }

    lines.push(dashLine);
    lines.push('Subtotal'.padEnd(26, ' ') + `Rp ${order.subtotal.toLocaleString('id-ID')}`.padStart(14, ' '));
    
    if (order.discount > 0) {
      lines.push(`Diskon ${order.promoCode ? `(${order.promoCode})` : ''}`.padEnd(26, ' ') + `-Rp ${order.discount.toLocaleString('id-ID')}`.padStart(14, ' '));
    }

    if (order.serviceType === 'DELIVERY') {
      lines.push('Ongkos Kirim'.padEnd(26, ' ') + `Rp ${order.deliveryFee.toLocaleString('id-ID')}`.padStart(14, ' '));
    }

    lines.push(dashLine);
    lines.push('TOTAL BAYAR'.padEnd(26, ' ') + `Rp ${order.total.toLocaleString('id-ID')}`.padStart(14, ' '));
    lines.push(eqLine);

    const paymentLabel = 
      order.paymentMethod === 'CASH' ? 'Tunai (Cash)' :
      order.paymentMethod === 'COD' ? 'Tunai / COD' :
      order.paymentMethod === 'QRIS' ? 'QRIS Digital' :
      order.paymentMethod === 'BANK_TRANSFER' ? 'Transfer Bank' : 'Split Payment';

    lines.push(`Pembayaran  : ${paymentLabel}`);

    if (order.amountPaid) {
      lines.push(`Bayar       : Rp ${order.amountPaid.toLocaleString('id-ID')}`);
      lines.push(`Kembali     : Rp ${(order.change || 0).toLocaleString('id-ID')}`);
    }

    lines.push('----------------------------------------');
    
    // Customizable Receipt Footer
    const footerMsg = settings?.receiptFooterMessage !== undefined
      ? settings.receiptFooterMessage
      : 'Terima kasih atas pesanan Anda!';
    if (footerMsg && footerMsg.trim()) {
      lines.push(`     ${footerMsg.trim()}`);
    }

    const showTagline = settings?.receiptFooterShowTagline !== false;
    if (showTagline && tagline && tagline.trim()) {
      lines.push(`       "${tagline.trim()}"`);
    }

    const footerNote = settings?.receiptFooterNote !== undefined
      ? settings.receiptFooterNote
      : 'Simpan struk ini sebagai bukti transaksi';
    if (footerNote && footerNote.trim()) {
      lines.push(`   ${footerNote.trim()}`);
    }

    if (settings?.receiptFooterCustomText && settings.receiptFooterCustomText.trim()) {
      const customLines = settings.receiptFooterCustomText.split('\n');
      customLines.forEach((cLine) => {
        if (cLine.trim()) {
          lines.push(`   ${cLine.trim()}`);
        }
      });
    }

    if (settings?.receiptFooterShowGoogleReview && settings.googleReviewUrl) {
      lines.push('   Beri ulasan bintang 5 kami di Google!');
    }

    lines.push('----------------------------------------');

    if (settings?.autoCutEnabled) {
      lines.push('\n\n\n[-- AUTO-CUT PRINTER --]');
    }

    return lines.join('\n');
  }

  /**
   * Resolves the effective receipt logo URL with fallback to default HUMA receipt logo
   */
  public static getEffectiveReceiptLogo(settings?: Partial<StoreSettings>): string {
    const rLogo = settings?.receiptLogoUrl?.trim();
    if (rLogo) return rLogo;
    const sLogo = settings?.logoUrl?.trim();
    if (sLogo) return sLogo;
    return '/huma_receipt_logo.png';
  }

  /**
   * Helper to load an image asynchronously with crossOrigin and data/blob URL safety
   */
  private static loadImage(src: string): Promise<HTMLImageElement> {
    return new Promise((resolve, reject) => {
      if (!src || typeof src !== 'string' || !src.trim()) {
        return reject(new Error('URL gambar kosong.'));
      }

      const img = new Image();
      const isRemoteHttp = src.startsWith('http://') || src.startsWith('https://');
      
      // Resolve relative path to absolute URL if running in browser
      const fullSrc = !isRemoteHttp && !src.startsWith('data:') && !src.startsWith('blob:') && typeof window !== 'undefined'
        ? (src.startsWith('/') ? `${window.location.origin}${src}` : `${window.location.origin}/${src}`)
        : src;

      // Only set crossOrigin on remote HTTP/HTTPS assets
      if (isRemoteHttp) {
        img.crossOrigin = 'anonymous';
      }

      const timer = setTimeout(() => {
        img.onload = null;
        img.onerror = null;
        reject(new Error('Timeout memuat gambar struk (4s).'));
      }, 4000);

      img.onload = () => {
        clearTimeout(timer);
        resolve(img);
      };

      img.onerror = () => {
        clearTimeout(timer);
        // If remote image failed with crossOrigin, try once without crossOrigin as fallback
        if (isRemoteHttp && img.crossOrigin) {
          const retryImg = new Image();
          retryImg.onload = () => resolve(retryImg);
          retryImg.onerror = () => reject(new Error('Gagal memuat gambar struk.'));
          retryImg.src = fullSrc;
        } else {
          reject(new Error('Gagal memuat gambar struk.'));
        }
      };

      img.src = fullSrc;

      // Handle already cached images
      if (img.complete && img.naturalWidth > 0) {
        clearTimeout(timer);
        resolve(img);
      }
    });
  }

  /**
   * Generates ESC/POS GS v 0 raster bit image bytes for thermal Bluetooth/USB printing
   */
  public static async getEscPosLogoRaster(settings?: Partial<StoreSettings>): Promise<number[]> {
    const logoUrl = this.getEffectiveReceiptLogo(settings);
    if (!logoUrl) return [];

    try {
      const img = await this.loadImage(logoUrl);
      const is80mm = settings?.paperWidth === '80mm';
      const targetPaperDots = is80mm ? 576 : 384;
      const bytesPerLine = targetPaperDots / 8; // 48 bytes for 58mm, 72 bytes for 80mm

      const origW = img.naturalWidth || img.width || 1;
      const origH = img.naturalHeight || img.height || 1;

      // Scale logo to fit nicely in thermal receipt header (max width 288 for 58mm, 420 for 80mm)
      const maxLogoDotsW = is80mm ? 420 : 288;
      const maxLogoDotsH = 100;
      const scale = Math.min(maxLogoDotsW / origW, maxLogoDotsH / origH, 1);

      const drawW = Math.max(1, Math.round(origW * scale));
      const drawH = Math.max(1, Math.round(origH * scale));

      const canvas = document.createElement('canvas');
      canvas.width = targetPaperDots;
      canvas.height = drawH;
      const ctx = canvas.getContext('2d');
      if (!ctx) return [];

      // Fill white background
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, targetPaperDots, drawH);

      // Draw logo centered
      const drawX = Math.round((targetPaperDots - drawW) / 2);
      ctx.drawImage(img, drawX, 0, drawW, drawH);

      const imgData = ctx.getImageData(0, 0, targetPaperDots, drawH).data;

      // ESC/POS GS v 0 format:
      // GS v 0 m xL xH yL yH d1...dk
      // m = 0 (normal mode)
      const xL = bytesPerLine & 0xFF;
      const xH = (bytesPerLine >> 8) & 0xFF;
      const yL = drawH & 0xFF;
      const yH = (drawH >> 8) & 0xFF;

      const rasterBytes: number[] = [
        0x1D, 0x76, 0x30, 0x00,
        xL, xH, yL, yH,
      ];

      for (let y = 0; y < drawH; y++) {
        for (let byteIdx = 0; byteIdx < bytesPerLine; byteIdx++) {
          let byteVal = 0;
          for (let bit = 0; bit < 8; bit++) {
            const x = byteIdx * 8 + bit;
            const idx = (y * targetPaperDots + x) * 4;
            const r = imgData[idx];
            const g = imgData[idx + 1];
            const b = imgData[idx + 2];
            const a = imgData[idx + 3];

            // If transparent or light pixel -> white (0)
            // If dark pixel -> black thermal dot (1)
            let isBlack = false;
            if (a > 64) {
              const luminance = 0.299 * r + 0.587 * g + 0.114 * b;
              if (luminance < 165) {
                isBlack = true;
              }
            }

            if (isBlack) {
              byteVal |= (1 << (7 - bit));
            }
          }
          rasterBytes.push(byteVal);
        }
      }

      return rasterBytes;
    } catch (err) {
      console.warn('[HUMA Receipt] Failed to generate ESC/POS logo raster:', err);
      return [];
    }
  }

  /**
   * Generate crystal-clear PNG image of the thermal receipt, complete with logo,
   * detailed items, pricing breakdown, QRIS code (if applicable), and footer.
   */
  public static async generateReceiptImage(order: Order, settings?: Partial<StoreSettings>): Promise<string> {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) return '';

    // Thermal roll dimensions (58mm paper represented at 480px width)
    const paperWidth = settings?.paperWidth === '80mm' ? 580 : 480;
    const padding = 24;
    const contentWidth = paperWidth - padding * 2;

    // Load effective logo (check receiptLogoUrl -> logoUrl -> default huma_receipt_logo)
    const logoUrl = this.getEffectiveReceiptLogo(settings);
    let logoImg: HTMLImageElement | null = null;
    let logoHeight = 0;
    const MAX_LOGO_WIDTH = 220;
    const MAX_LOGO_HEIGHT = 80;

    if (logoUrl) {
      try {
        logoImg = await this.loadImage(logoUrl);
        const origW = logoImg.naturalWidth || logoImg.width || 1;
        const origH = logoImg.naturalHeight || logoImg.height || 1;
        const scale = Math.min(MAX_LOGO_WIDTH / origW, MAX_LOGO_HEIGHT / origH, 1);
        logoHeight = Math.round(origH * scale) + 14; // with bottom spacing
      } catch (err) {
        console.warn('[HUMA Receipt] Failed to load logo for canvas render:', err);
        logoImg = null;
      }
    }

    // Estimate total canvas height
    const baseLineHeight = 22;
    const itemCount = order.items.length;
    const portionExtraLines = order.items.reduce((acc, i) => {
      if (i.isPortion && i.portion) {
        return acc + (i.portion.components?.length || 0) + (i.portion.modifiers?.length ? 1 : 0) + (i.portion.notes ? 1 : 0);
      }
      return acc;
    }, 0);
    const modCount = order.items.reduce((acc, i) => acc + (i.selectedModifiers?.length || 0), 0);
    const batchModLines = order.batchModifiers?.length ? 2 + order.batchModifiers.length : 0;
    const customFooterLines = settings?.receiptFooterCustomText ? settings.receiptFooterCustomText.split('\n').filter(Boolean).length : 0;
    const estimatedLines = 26 + itemCount * 2 + portionExtraLines + modCount + batchModLines + customFooterLines + (settings?.receiptFooterShowGoogleReview ? 1 : 0);
    const totalHeight = padding * 2 + logoHeight + estimatedLines * baseLineHeight + (settings?.autoCutEnabled ? 40 : 0);

    // Render at 2x pixel ratio for sharp display & mobile clarity
    const scaleFactor = 2;
    canvas.width = paperWidth * scaleFactor;
    canvas.height = totalHeight * scaleFactor;
    ctx.scale(scaleFactor, scaleFactor);

    // Canvas Background
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, paperWidth, totalHeight);

    let currentY = padding;

    // 1. Draw Logo (if available)
    if (logoImg) {
      const origW = logoImg.naturalWidth || logoImg.width || 1;
      const origH = logoImg.naturalHeight || logoImg.height || 1;
      const scale = Math.min(MAX_LOGO_WIDTH / origW, MAX_LOGO_HEIGHT / origH, 1);
      const drawW = Math.max(1, Math.round(origW * scale));
      const drawH = Math.max(1, Math.round(origH * scale));
      const drawX = Math.round((paperWidth - drawW) / 2);

      ctx.drawImage(logoImg, drawX, currentY, drawW, drawH);
      currentY += drawH + 12;
    }

    // 2. Header Store Information
    ctx.fillStyle = '#111827';
    ctx.textAlign = 'center';
    
    ctx.font = 'bold 18px "Courier New", Courier, monospace';
    ctx.fillText((settings?.storeName || 'HUMA FOOD').toUpperCase(), paperWidth / 2, currentY);
    currentY += 20;

    ctx.font = 'italic 12px "Courier New", Courier, monospace';
    ctx.fillText(`"${settings?.tagline || 'Jajan dekat rasa bersahabat'}"`, paperWidth / 2, currentY);
    currentY += 18;

    ctx.font = '12px "Courier New", Courier, monospace';
    ctx.fillText(settings?.address || 'Perum Gina Blok B No. 12', paperWidth / 2, currentY);
    currentY += 16;
    ctx.fillText(`WA: ${settings?.whatsapp || '085878775527'}`, paperWidth / 2, currentY);
    currentY += 20;

    // Draw Double Separator
    const drawLine = (y: number, char = '=') => {
      ctx.textAlign = 'center';
      ctx.font = '12px "Courier New", Courier, monospace';
      ctx.fillText(char.repeat(paperWidth > 500 ? 46 : 38), paperWidth / 2, y);
    };

    drawLine(currentY, '=');
    currentY += 18;

    // 3. Transaction Details
    ctx.textAlign = 'left';
    ctx.font = '12px "Courier New", Courier, monospace';

    const formattedDate = this.formatReceiptDate(order.createdAt);

    const drawRow = (label: string, value: string) => {
      ctx.textAlign = 'left';
      ctx.fillText(label, padding, currentY);
      ctx.textAlign = 'right';
      ctx.fillText(value, paperWidth - padding, currentY);
      currentY += 18;
    };

    drawRow('No. Pesanan', order.orderNumber);
    drawRow('Tanggal', formattedDate);
    drawRow('Pelanggan', order.customer.name);
    drawRow('Layanan', order.serviceType === 'DELIVERY' ? `Delivery (${order.deliveryAreaName || 'Area'})` : order.serviceType === 'TAKEAWAY' ? 'Takeaway' : 'Dine In');

    if (order.serviceType === 'DELIVERY' && order.customer.address) {
      drawRow('Alamat', order.customer.address);
    }
    if (order.cashierName) {
      drawRow('Kasir', order.cashierName);
    }

    drawLine(currentY, '-');
    currentY += 18;

    // 4. Items List
    ctx.textAlign = 'left';
    ctx.font = 'bold 12px "Courier New", Courier, monospace';
    ctx.fillText('ITEM', padding, currentY);
    ctx.textAlign = 'right';
    ctx.fillText('TOTAL', paperWidth - padding, currentY);
    currentY += 16;

    drawLine(currentY, '-');
    currentY += 18;

    ctx.font = '12px "Courier New", Courier, monospace';
    const canvasPortionCounters: Record<string, number> = {};
    order.items.forEach((item) => {
      if (item.isPortion && item.portion) {
        const parentName = item.portion.parentName || item.portion.categoryName || 'Aneka Gorengan';
        canvasPortionCounters[parentName] = (canvasPortionCounters[parentName] || 0) + 1;
        const porsiLabel = `Porsi ${String(canvasPortionCounters[parentName]).padStart(2, '0')}`;
        ctx.textAlign = 'left';
        ctx.font = 'bold 12px "Courier New", Courier, monospace';
        ctx.fillText(`${parentName} — ${porsiLabel}`, padding, currentY);
        ctx.textAlign = 'right';
        ctx.fillText(`Rp ${item.lineTotal.toLocaleString('id-ID')}`, paperWidth - padding, currentY);
        currentY += 16;

        ctx.font = '11px "Courier New", Courier, monospace';
        (item.portion.components || []).forEach((comp) => {
          ctx.textAlign = 'left';
          ctx.fillText(`  • ${comp.productName} x ${comp.quantity}`, padding, currentY);
          currentY += 15;
        });

        const modNames = (item.portion.modifiers || []).map((m) => m.modifierName).filter(Boolean);
        if (modNames.length > 0) {
          ctx.textAlign = 'left';
          ctx.fillText(`  ↳ Bumbu: ${modNames.join(', ')}`, padding, currentY);
          currentY += 15;
        }

        if (item.portion.notes && item.portion.notes.trim()) {
          ctx.textAlign = 'left';
          ctx.fillText(`  ↳ Catatan: "${item.portion.notes.trim()}"`, padding, currentY);
          currentY += 15;
        }
        ctx.font = '12px "Courier New", Courier, monospace';
        return;
      }

      ctx.textAlign = 'left';
      const itemTitle = `${item.quantity}x ${item.productName}`;
      ctx.fillText(itemTitle, padding, currentY);
      ctx.textAlign = 'right';
      ctx.fillText(`Rp ${item.lineTotal.toLocaleString('id-ID')}`, paperWidth - padding, currentY);
      currentY += 16;

      if (item.selectedModifiers && item.selectedModifiers.length > 0) {
        ctx.textAlign = 'left';
        ctx.font = '11px "Courier New", Courier, monospace';
        const modNames = item.selectedModifiers.map((m) => m.item.name).join(', ');
        ctx.fillText(`   ↳ ${modNames}`, padding, currentY);
        currentY += 15;
        ctx.font = '12px "Courier New", Courier, monospace';
      }

      if (item.notes && item.notes.trim()) {
        ctx.textAlign = 'left';
        ctx.font = '11px "Courier New", Courier, monospace';
        ctx.fillText(`   ↳ Catatan: "${item.notes.trim()}"`, padding, currentY);
        currentY += 15;
        ctx.font = '12px "Courier New", Courier, monospace';
      }
    });

    if (order.batchModifiers && order.batchModifiers.length > 0) {
      drawLine(currentY, '-');
      currentY += 16;
      ctx.font = 'bold 11px "Courier New", Courier, monospace';
      ctx.textAlign = 'left';
      ctx.fillText('PILIHAN BUMBU:', padding, currentY);
      currentY += 15;
      ctx.font = '11px "Courier New", Courier, monospace';
      order.batchModifiers.forEach((bm) => {
        const optionNames =
          bm.selectedModifiers?.map((m) => m.modifierName) ||
          bm.options.filter((o) => (o.quantity ?? 1) > 0).map((o) => o.modifierName);
        if (optionNames.length > 0) {
          ctx.fillText(` * ${bm.modifierGroupName || bm.categoryName}: ${optionNames.join(', ')}`, padding, currentY);
          currentY += 15;
        }
      });
      ctx.font = '12px "Courier New", Courier, monospace';
    }

    drawLine(currentY, '-');
    currentY += 18;

    // 5. Total Breakdown
    drawRow('Subtotal', `Rp ${order.subtotal.toLocaleString('id-ID')}`);
    if (order.discount > 0) {
      drawRow(`Diskon ${order.promoCode ? `(${order.promoCode})` : ''}`, `-Rp ${order.discount.toLocaleString('id-ID')}`);
    }
    if (order.serviceType === 'DELIVERY') {
      drawRow('Ongkos Kirim', `Rp ${order.deliveryFee.toLocaleString('id-ID')}`);
    }

    drawLine(currentY, '=');
    currentY += 20;

    // Grand Total
    ctx.font = 'bold 15px "Courier New", Courier, monospace';
    ctx.textAlign = 'left';
    ctx.fillText('TOTAL BAYAR', padding, currentY);
    ctx.textAlign = 'right';
    ctx.fillText(`Rp ${order.total.toLocaleString('id-ID')}`, paperWidth - padding, currentY);
    currentY += 22;

    drawLine(currentY, '=');
    currentY += 18;

    // Payment Info
    ctx.font = '12px "Courier New", Courier, monospace';
    const paymentLabel = 
      order.paymentMethod === 'CASH' ? 'Tunai' :
      order.paymentMethod === 'COD' ? 'Tunai / COD' :
      order.paymentMethod === 'QRIS' ? 'QRIS Digital' :
      order.paymentMethod === 'BANK_TRANSFER' ? 'Transfer Bank' : 'Split Payment';

    drawRow('Metode Bayar', paymentLabel);
    if (order.amountPaid) {
      drawRow('Diterima', `Rp ${order.amountPaid.toLocaleString('id-ID')}`);
      drawRow('Kembali', `Rp ${(order.change || 0).toLocaleString('id-ID')}`);
    }

    drawLine(currentY, '-');
    currentY += 20;

    // 6. Footer (Customizable)
    ctx.textAlign = 'center';
    
    const footerMsg = settings?.receiptFooterMessage !== undefined
      ? settings.receiptFooterMessage
      : 'Terima kasih atas pesanan Anda!';
    if (footerMsg && footerMsg.trim()) {
      ctx.font = 'bold 12px "Courier New", Courier, monospace';
      ctx.fillText(footerMsg.trim(), paperWidth / 2, currentY);
      currentY += 18;
    }

    const showTagline = settings?.receiptFooterShowTagline !== false;
    if (showTagline) {
      const activeTagline = settings?.tagline || 'Jajan dekat rasa bersahabat';
      ctx.font = 'italic 11px "Courier New", Courier, monospace';
      ctx.fillText(`"${activeTagline}"`, paperWidth / 2, currentY);
      currentY += 16;
    }

    const footerNote = settings?.receiptFooterNote !== undefined
      ? settings.receiptFooterNote
      : 'Simpan struk ini sebagai bukti transaksi sah';
    if (footerNote && footerNote.trim()) {
      ctx.font = '10px "Courier New", Courier, monospace';
      ctx.fillText(footerNote.trim(), paperWidth / 2, currentY);
      currentY += 18;
    }

    if (settings?.receiptFooterCustomText && settings.receiptFooterCustomText.trim()) {
      ctx.font = '10px "Courier New", Courier, monospace';
      const customLines = settings.receiptFooterCustomText.split('\n');
      customLines.forEach((cLine) => {
        if (cLine.trim()) {
          ctx.fillText(cLine.trim(), paperWidth / 2, currentY);
          currentY += 16;
        }
      });
    }

    if (settings?.receiptFooterShowGoogleReview && settings.googleReviewUrl) {
      ctx.font = 'bold 10px "Courier New", Courier, monospace';
      ctx.fillText('Beri ulasan kami di Google Maps!', paperWidth / 2, currentY);
      currentY += 18;
    }

    if (settings?.autoCutEnabled) {
      drawLine(currentY, '-');
      currentY += 14;
      ctx.font = '10px "Courier New", Courier, monospace';
      ctx.fillText('[ AUTO-CUT PRINTER ]', paperWidth / 2, currentY);
      currentY += 20;
    }

    return canvas.toDataURL('image/png', 0.95);
  }

  /**
   * Generate PNG Blob for Web Share API file sharing
   */
  public static async generateReceiptBlob(order: Order, settings?: Partial<StoreSettings>): Promise<Blob | null> {
    const dataUrl = await this.generateReceiptImage(order, settings);
    if (!dataUrl) return null;

    try {
      const response = await fetch(dataUrl);
      return await response.blob();
    } catch {
      return null;
    }
  }

  /**
   * Download receipt as image file
   */
  public static async downloadReceiptImage(order: Order, settings?: Partial<StoreSettings>): Promise<void> {
    const dataUrl = await this.generateReceiptImage(order, settings);
    if (!dataUrl) return;

    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = `Struk-${order.orderNumber}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  }

  /**
   * Format clean thermal print HTML for browser print dialog
   */
  public static formatHtmlReceipt(order: Order, settings?: Partial<StoreSettings>): string {
    const storeName = this.escapeHtml(settings?.storeName || 'HUMA FOOD');
    const storeNameUpper = this.escapeHtml((settings?.storeName || 'HUMA FOOD').toUpperCase());
    const tagline = this.escapeHtml(settings?.tagline || 'Jajan dekat rasa bersahabat');
    const address = this.escapeHtml(settings?.address || 'Perum Gina Blok B No. 12');
    const wa = this.escapeHtml(settings?.whatsapp || '085878775527');
    const paperWidth = settings?.paperWidth === '80mm' ? '80mm' : '58mm';
    const logoUrl = this.getEffectiveReceiptLogo(settings);

    const rawResolvedLogoUrl = (logoUrl.startsWith('/') && typeof window !== 'undefined')
      ? `${window.location.origin}${logoUrl}`
      : logoUrl;
    const safeLogoUrl = this.sanitizeImageUrl(rawResolvedLogoUrl);

    const formattedDate = this.escapeHtml(this.formatReceiptDate(order.createdAt));

    const paymentLabel = this.escapeHtml(
      order.paymentMethod === 'CASH' ? 'Tunai' :
      order.paymentMethod === 'COD' ? 'Tunai / COD' :
      order.paymentMethod === 'QRIS' ? 'QRIS Digital' :
      order.paymentMethod === 'BANK_TRANSFER' ? 'Transfer Bank' : 'Split Payment'
    );

    const safeOrderNumber = this.escapeHtml(order.orderNumber);
    const safeCustName = this.escapeHtml(order.customer?.name || 'Pelanggan');
    const safeServiceLabel = this.escapeHtml(
      order.serviceType === 'DELIVERY'
        ? `Delivery (${order.deliveryAreaName || 'Area'})`
        : order.serviceType === 'TAKEAWAY'
        ? 'Takeaway'
        : 'Dine In'
    );
    const safeCustAddress = order.customer?.address ? this.escapeHtml(order.customer.address) : '';
    const safeCashier = order.cashierName ? this.escapeHtml(order.cashierName) : '';
    const safePromoCode = order.promoCode ? this.escapeHtml(order.promoCode) : '';

    const rawFooterMsg = settings?.receiptFooterMessage !== undefined ? settings.receiptFooterMessage : 'Terima kasih atas pesanan Anda!';
    const rawFooterNote = settings?.receiptFooterNote !== undefined ? settings.receiptFooterNote : 'Simpan struk ini sebagai bukti transaksi';
    const safeFooterMsg = this.escapeHtml(rawFooterMsg);
    const safeFooterNote = this.escapeHtml(rawFooterNote);
    const safeFooterCustom = settings?.receiptFooterCustomText ? this.escapeHtml(settings.receiptFooterCustomText) : '';

    return `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <title>Struk ${safeOrderNumber} - ${storeName}</title>
          ${typeof window !== 'undefined' ? `<base href="${this.escapeHtml(window.location.origin)}/">` : ''}
          <style>
            @page {
              margin: 0;
              size: ${paperWidth} auto;
            }
            * {
              box-sizing: border-box;
            }
            body {
              font-family: 'Courier New', Courier, monospace;
              font-size: 11px;
              line-height: 1.35;
              padding: 8px 6px;
              color: #000;
              margin: 0;
              width: ${paperWidth};
              max-width: 100%;
              background: #fff;
              word-wrap: break-word;
            }
            .text-center { text-align: center; }
            .text-right { text-align: right; }
            .bold { font-weight: bold; }
            .italic { font-style: italic; }
            .divider { border-top: 1px dashed #000; margin: 5px 0; }
            .divider-double { border-top: 1px solid #000; border-bottom: 1px solid #000; height: 3px; margin: 6px 0; }
            .logo-img {
              max-height: 70px;
              max-width: 175px;
              width: auto;
              height: auto;
              object-fit: contain;
              display: inline-block;
              margin: 0 auto 6px auto;
              -webkit-print-color-adjust: exact;
              print-color-adjust: exact;
              image-rendering: -webkit-optimize-contrast;
            }
            .row {
              display: flex;
              justify-content: space-between;
              margin: 2px 0;
            }
            .item-row {
              margin: 3px 0;
            }
            .mod-item {
              padding-left: 10px;
              font-size: 10px;
              color: #333;
            }
            .total-row {
              font-size: 13px;
              font-weight: bold;
              margin: 4px 0;
            }
            .cut-spacer {
              margin-top: 25px;
              padding-top: 10px;
              font-size: 9px;
              text-align: center;
              border-top: 1px dotted #ccc;
            }
            @media print {
              body {
                padding: 4px 2px;
              }
              .logo-img {
                -webkit-print-color-adjust: exact;
                print-color-adjust: exact;
              }
              .cut-spacer {
                page-break-after: always;
              }
            }
          </style>
        </head>
        <body>
          <div class="text-center">
            ${safeLogoUrl ? `
              <div style="text-align: center; margin-bottom: 6px;">
                <img src="${safeLogoUrl}" alt="${storeName}" class="logo-img" />
              </div>
            ` : ''}
            <div class="bold" style="font-size: 14px; letter-spacing: 0.5px;">${storeNameUpper}</div>
            <div class="italic" style="font-size: 10px; margin-top: 1px;">"${tagline}"</div>
            <div style="font-size: 10px; margin-top: 1px;">${address}</div>
            <div style="font-size: 10px;">WA: ${wa}</div>
          </div>

          <div class="divider-double"></div>

          <div class="row"><span>No. Pesanan:</span><span class="bold">${safeOrderNumber}</span></div>
          <div class="row"><span>Tanggal:</span><span>${formattedDate}</span></div>
          <div class="row"><span>Pelanggan:</span><span>${safeCustName}</span></div>
          <div class="row"><span>Layanan:</span><span>${safeServiceLabel}</span></div>
          ${order.serviceType === 'DELIVERY' && safeCustAddress ? `<div class="row"><span>Alamat:</span><span>${safeCustAddress}</span></div>` : ''}
          ${safeCashier ? `<div class="row"><span>Kasir:</span><span>${safeCashier}</span></div>` : ''}

          <div class="divider"></div>
          <div class="row bold"><span>ITEM</span><span>TOTAL</span></div>
          <div class="divider"></div>

          ${(() => {
            const htmlPortionCounters: Record<string, number> = {};
            return order.items.map(item => {
              if (item.isPortion && item.portion) {
                const parentKey = item.portion.parentName || item.portion.categoryName || 'Aneka Gorengan';
                htmlPortionCounters[parentKey] = (htmlPortionCounters[parentKey] || 0) + 1;
                const porsiLabel = `Porsi ${String(htmlPortionCounters[parentKey]).padStart(2, '0')}`;
                const modNames = (item.portion.modifiers || []).map(m => this.escapeHtml(m.modifierName)).filter(Boolean);
                return `
                  <div class="item-row">
                    <div class="row bold">
                      <span>${this.escapeHtml(parentKey)} — ${porsiLabel}</span>
                      <span>Rp ${item.lineTotal.toLocaleString('id-ID')}</span>
                    </div>
                    ${(item.portion.components || []).map(comp => `
                      <div class="mod-item">• ${this.escapeHtml(comp.productName)} × ${comp.quantity}</div>
                    `).join('')}
                    ${modNames.length > 0 ? `<div class="mod-item">↳ Bumbu: ${modNames.join(', ')}</div>` : ''}
                    ${item.portion.notes && item.portion.notes.trim() ? `<div class="mod-item">↳ Catatan: "${this.escapeHtml(item.portion.notes.trim())}"</div>` : ''}
                  </div>
                `;
              }
              return `
                <div class="item-row">
                  <div class="row">
                    <span>${item.quantity}x ${this.escapeHtml(item.productName)}</span>
                    <span>Rp ${item.lineTotal.toLocaleString('id-ID')}</span>
                  </div>
                  ${item.selectedModifiers && item.selectedModifiers.length > 0 ? `
                    <div class="mod-item">↳ ${item.selectedModifiers.map(m => this.escapeHtml(m.item.name)).join(', ')}</div>
                  ` : ''}
                  ${item.notes && item.notes.trim() ? `
                    <div class="mod-item">↳ Catatan: "${this.escapeHtml(item.notes.trim())}"</div>
                  ` : ''}
                </div>
              `;
            }).join('');
          })()}

          ${order.batchModifiers && order.batchModifiers.length > 0 ? `
            <div class="divider"></div>
            <div class="bold" style="font-size: 10px;">PILIHAN BUMBU:</div>
            ${order.batchModifiers.map(bm => {
              const optionNames =
                bm.selectedModifiers?.map(m => this.escapeHtml(m.modifierName)) ||
                bm.options.filter(o => (o.quantity ?? 1) > 0).map(o => this.escapeHtml(o.modifierName));
              if (optionNames.length === 0) return '';
              return `<div class="mod-item">* ${this.escapeHtml(bm.modifierGroupName || bm.categoryName)}: ${optionNames.join(', ')}</div>`;
            }).join('')}
          ` : ''}

          <div class="divider"></div>
          <div class="row"><span>Subtotal</span><span>Rp ${order.subtotal.toLocaleString('id-ID')}</span></div>
          ${order.discount > 0 ? `
            <div class="row"><span>Diskon ${safePromoCode ? `(${safePromoCode})` : ''}</span><span>-Rp ${order.discount.toLocaleString('id-ID')}</span></div>
          ` : ''}
          ${order.serviceType === 'DELIVERY' ? `
            <div class="row"><span>Ongkos Kirim</span><span>Rp ${order.deliveryFee.toLocaleString('id-ID')}</span></div>
          ` : ''}

          <div class="divider-double"></div>
          <div class="row total-row">
            <span>TOTAL BAYAR</span>
            <span>Rp ${order.total.toLocaleString('id-ID')}</span>
          </div>
          <div class="divider-double"></div>

          <div class="row"><span>Metode Bayar:</span><span>${paymentLabel}</span></div>
          ${order.amountPaid ? `
            <div class="row"><span>Diterima:</span><span>Rp ${order.amountPaid.toLocaleString('id-ID')}</span></div>
            <div class="row"><span>Kembali:</span><span>Rp ${(order.change || 0).toLocaleString('id-ID')}</span></div>
          ` : ''}

          <div class="divider"></div>
          <div class="text-center" style="margin-top: 6px;">
            ${safeFooterMsg ? `
              <div class="bold">${safeFooterMsg}</div>
            ` : ''}
            ${(settings?.receiptFooterShowTagline !== false && tagline) ? `
              <div class="italic" style="font-size: 10px;">"${tagline}"</div>
            ` : ''}
            ${safeFooterNote ? `
              <div style="font-size: 9px; color: #555; margin-top: 3px;">${safeFooterNote}</div>
            ` : ''}
            ${safeFooterCustom ? `
              <div style="font-size: 9px; color: #444; margin-top: 3px; white-space: pre-line;">${safeFooterCustom}</div>
            ` : ''}
            ${(settings?.receiptFooterShowGoogleReview && settings.googleReviewUrl) ? `
              <div style="font-size: 9px; font-weight: bold; margin-top: 4px;">⭐ Beri ulasan kami di Google Maps!</div>
            ` : ''}
          </div>

          ${settings?.autoCutEnabled ? `
            <div class="cut-spacer">
              ----------------------------------------<br/>
              [ AUTO-CUT PRINTER ]
            </div>
          ` : ''}
        </body>
      </html>
    `;
  }

  /**
   * Format standard thermal text for Point Redemption Receipt (58mm/80mm compatible)
   */
  public static formatTextRedeemReceipt(
    redemption: PointRedemption,
    customer?: Customer | null,
    settings?: Partial<StoreSettings>
  ): string {
    const storeName = settings?.storeName || 'HUMA FOOD';
    const tagline = settings?.tagline || 'Jajan dekat rasa bersahabat';
    const address = settings?.address || 'Perum Gina Blok B No. 12';
    const wa = settings?.whatsapp || '085878775527';

    const eqLine = '========================================';
    const dashLine = '----------------------------------------';

    const formattedDate = this.formatReceiptDate(redemption.createdAt);

    const code = redemption.redemptionCode || `RDM-${redemption.id.slice(-6).toUpperCase()}`;
    const custName = redemption.customerName || customer?.name || 'Pelanggan HUMA';
    const custPhone = redemption.customerPhone || customer?.whatsapp || '-';
    const rewardTypeLabel = redemption.type === 'DISCOUNT' ? 'VOUCHER POTONGAN HARGA' : 'MENU GRATIS';
    const remainingPoints = redemption.pointsBalanceAfter !== undefined
      ? redemption.pointsBalanceAfter
      : (customer?.pointsBalance ?? 0);

    const lines: string[] = [
      eqLine,
      `             ${storeName}`,
      `     "${tagline}"`,
      `       ${address}`,
      `          WA: ${wa}`,
      eqLine,
      '     STRUK BUKTI PENUKARAN POIN',
      '      (INSTANT REWARD REDEEM)',
      eqLine,
      `KODE KLAIM  : ${code}`,
      `Waktu Klaim : ${formattedDate}`,
      `Status      : BERHASIL (VALID)`,
      dashLine,
      'DATA PELANGGAN',
      `Nama        : ${custName}`,
      `WhatsApp    : ${custPhone}`,
      dashLine,
      'RINCIAN HADIAH',
      `Hadiah      : ${redemption.rewardName}`,
      `Kategori    : ${rewardTypeLabel}`,
      redemption.discountAmount ? `Nilai Diskon: Rp ${redemption.discountAmount.toLocaleString('id-ID')}` : '',
      dashLine,
      `Poin Ditukar: -${redemption.pointsSpent} Poin`,
      `Sisa Poin   : ${remainingPoints} Poin`,
      eqLine,
      'PETUNJUK KLAIM:',
      '1. Tunjukkan struk ini ke kasir outlet HUMA, atau',
      '2. Kirim bukti struk via WhatsApp saat memesan.',
      eqLine,
      ' Terima kasih atas kesetiaan Anda!',
      eqLine,
    ].filter(Boolean);

    return lines.join('\n');
  }

  /**
   * Format clean thermal print HTML for Point Redemption Receipt
   */
  public static formatHtmlRedeemReceipt(
    redemption: PointRedemption,
    customer?: Customer | null,
    settings?: Partial<StoreSettings>
  ): string {
    const storeName = this.escapeHtml(settings?.storeName || 'HUMA FOOD');
    const tagline = this.escapeHtml(settings?.tagline || 'Jajan dekat rasa bersahabat');
    const address = this.escapeHtml(settings?.address || 'Perum Gina Blok B No. 12');
    const wa = this.escapeHtml(settings?.whatsapp || '085878775527');
    const paperWidth = settings?.paperWidth === '80mm' ? '80mm' : '58mm';
    const logoUrl = this.getEffectiveReceiptLogo(settings);

    const rawResolvedLogoUrl = (logoUrl.startsWith('/') && typeof window !== 'undefined')
      ? `${window.location.origin}${logoUrl}`
      : logoUrl;
    const safeLogoUrl = this.sanitizeImageUrl(rawResolvedLogoUrl);

    const formattedDate = this.escapeHtml(this.formatReceiptDate(redemption.createdAt));

    const code = this.escapeHtml(redemption.redemptionCode || `RDM-${redemption.id.slice(-6).toUpperCase()}`);
    const custName = this.escapeHtml(redemption.customerName || customer?.name || 'Pelanggan HUMA');
    const custPhone = this.escapeHtml(redemption.customerPhone || customer?.whatsapp || '-');
    const rewardName = this.escapeHtml(redemption.rewardName);
    const remainingPoints = redemption.pointsBalanceAfter !== undefined
      ? redemption.pointsBalanceAfter
      : (customer?.pointsBalance ?? 0);

    return `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <title>Struk Klaim ${code} - ${storeName}</title>
          ${typeof window !== 'undefined' ? `<base href="${this.escapeHtml(window.location.origin)}/">` : ''}
          <style>
            @page {
              margin: 0;
              size: ${paperWidth} auto;
            }
            * { box-sizing: border-box; }
            body {
              font-family: 'Courier New', Courier, monospace;
              font-size: 11px;
              line-height: 1.35;
              padding: 10px 8px;
              color: #000;
              margin: 0;
              width: ${paperWidth};
              max-width: 100%;
              background: #fff;
              word-wrap: break-word;
            }
            .text-center { text-align: center; }
            .text-right { text-align: right; }
            .bold { font-weight: bold; }
            .divider { border-top: 1px dashed #000; margin: 6px 0; }
            .divider-double { border-top: 1px solid #000; border-bottom: 1px solid #000; height: 3px; margin: 6px 0; }
            .logo-img {
              max-height: 60px;
              max-width: 160px;
              object-fit: contain;
              display: block;
              margin: 0 auto 6px auto;
            }
            .row {
              display: flex;
              justify-content: space-between;
              margin: 2px 0;
            }
            .badge-code {
              display: inline-block;
              border: 2px solid #000;
              padding: 5px 12px;
              font-size: 14px;
              font-weight: 900;
              letter-spacing: 1.5px;
              margin: 6px auto;
            }
          </style>
        </head>
        <body>
          <div class="text-center">
            ${safeLogoUrl ? `<img src="${safeLogoUrl}" class="logo-img" alt="${storeName}" />` : ''}
            <div class="bold" style="font-size: 13px;">${storeName}</div>
            <div style="font-size: 10px;">"${tagline}"</div>
            <div style="font-size: 9px; margin-top: 2px;">${address}</div>
            <div style="font-size: 9px;">WA: ${wa}</div>
          </div>

          <div class="divider-double"></div>
          <div class="text-center bold" style="font-size: 11px; letter-spacing: 0.5px;">
            STRUK BUKTI PENUKARAN POIN
          </div>
          <div class="text-center" style="font-size: 9px; color: #333;">(BUKTI KLAIM REWARD RESMI)</div>
          
          <div class="text-center">
            <div class="badge-code">${code}</div>
          </div>

          <div class="divider"></div>
          <div class="row"><span>Waktu:</span><span>${formattedDate}</span></div>
          <div class="row"><span>Status:</span><span class="bold">BERHASIL (VALID)</span></div>
          <div class="row"><span>Pelanggan:</span><span class="bold">${custName}</span></div>
          <div class="row"><span>No. WA:</span><span>${custPhone}</span></div>

          <div class="divider"></div>
          <div class="bold" style="margin-bottom: 2px;">DETAIL HADIAH:</div>
          <div class="bold" style="font-size: 12px;">${rewardName}</div>
          <div style="font-size: 10px; color: #444;">
            ${redemption.type === 'DISCOUNT' ? '🎫 Voucher Potongan Harga' : '🍲 Menu Hadiah Spesial'}
          </div>
          ${redemption.discountAmount ? `<div class="row" style="margin-top: 3px;"><span>Nilai Diskon:</span><span class="bold">Rp ${redemption.discountAmount.toLocaleString('id-ID')}</span></div>` : ''}

          <div class="divider"></div>
          <div class="row">
            <span>Poin Ditukarkan:</span>
            <span class="bold">-${redemption.pointsSpent} Poin</span>
          </div>
          <div class="row">
            <span>Sisa Saldo Poin:</span>
            <span class="bold">${remainingPoints} Poin</span>
          </div>

          <div class="divider-double"></div>
          <div style="font-size: 9px; line-height: 1.4; margin: 4px 0;">
            <div class="bold">Petunjuk Klaim:</div>
            <div>1. Tunjukkan struk ini ke kasir outlet HUMA.</div>
            <div>2. Atau bagikan bukti via WhatsApp saat memesan online.</div>
          </div>

          <div class="divider"></div>
          <div class="text-center" style="font-size: 9px; margin-top: 6px;">
            <div class="bold">Terima kasih atas kesetiaan Anda!</div>
            <div>"${tagline}"</div>
          </div>
        </body>
      </html>
    `;
  }

  /**
   * Browser system print for Point Redemption receipt (58mm / 80mm)
   */
  public static printRedeemReceiptViaBrowser(
    redemption: PointRedemption,
    customer?: Customer | null,
    settings?: Partial<StoreSettings>
  ): void {
    const html = this.formatHtmlRedeemReceipt(redemption, customer, settings);
    
    const iframe = document.createElement('iframe');
    iframe.style.position = 'fixed';
    iframe.style.left = '-9999px';
    iframe.style.top = '0';
    iframe.style.width = settings?.paperWidth === '80mm' ? '580px' : '480px';
    iframe.style.height = '800px';
    iframe.style.opacity = '0';
    iframe.style.pointerEvents = 'none';
    iframe.style.border = 'none';

    document.body.appendChild(iframe);

    const doc = iframe.contentWindow?.document;
    if (!doc) {
      document.body.removeChild(iframe);
      window.print();
      return;
    }

    doc.open();
    doc.write(html);
    doc.close();

    let hasPrinted = false;
    const triggerPrint = () => {
      if (hasPrinted) return;
      hasPrinted = true;
      try {
        iframe.contentWindow?.focus();
        iframe.contentWindow?.print();
      } catch (err) {
        console.warn('Fallback window.print', err);
        window.print();
      } finally {
        setTimeout(() => {
          if (document.body.contains(iframe)) {
            document.body.removeChild(iframe);
          }
        }, 2000);
      }
    };

    const logoImg = doc.querySelector('img.logo-img') as HTMLImageElement | null;
    if (logoImg && !logoImg.complete) {
      logoImg.onload = () => {
        setTimeout(triggerPrint, 120);
      };
      logoImg.onerror = () => {
        triggerPrint();
      };
      setTimeout(triggerPrint, 1000);
    } else {
      setTimeout(triggerPrint, 250);
    }
  }
}
```

### File: `src/services/printerService.ts`
```ts
import { Order, StoreSettings } from '../types';
import { ReceiptService } from './receiptService';
import { WhatsAppService } from './whatsappService';
import { errorService } from './errorService';

export interface PrinterCapabilities {
  hasWebBluetooth: boolean;
  hasWebShare: boolean;
  hasSystemPrint: boolean;
}

export type BluetoothStatus = 'DISCONNECTED' | 'CONNECTING' | 'CONNECTED' | 'UNSUPPORTED';

export class PrinterService {
  private static bluetoothDevice: any = null;
  private static characteristic: any = null;
  private static connectionStatus: BluetoothStatus = 'DISCONNECTED';
  private static connectedDeviceName: string | null = null;
  private static statusListeners: Array<(status: BluetoothStatus, deviceName: string | null) => void> = [];

  /**
   * Check what the current browser/device supports
   */
  public static checkCapabilities(): PrinterCapabilities {
    const hasWebBluetooth = typeof navigator !== 'undefined' && 'bluetooth' in navigator;
    const hasWebShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function';
    const hasSystemPrint = typeof window !== 'undefined' && typeof window.print === 'function';

    return {
      hasWebBluetooth,
      hasWebShare,
      hasSystemPrint,
    };
  }

  public static getBluetoothStatus(): { status: BluetoothStatus; deviceName: string | null } {
    return {
      status: this.connectionStatus,
      deviceName: this.connectedDeviceName,
    };
  }

  public static onStatusChange(callback: (status: BluetoothStatus, deviceName: string | null) => void): () => void {
    this.statusListeners.push(callback);
    callback(this.connectionStatus, this.connectedDeviceName);
    return () => {
      this.statusListeners = this.statusListeners.filter((l) => l !== callback);
    };
  }

  private static notifyStatus(status: BluetoothStatus, deviceName: string | null) {
    this.connectionStatus = status;
    this.connectedDeviceName = deviceName;
    for (const listener of this.statusListeners) {
      try {
        listener(status, deviceName);
      } catch (e) {
        console.error('Error in printer status listener:', e);
      }
    }
  }

  /**
   * Connect to a Bluetooth thermal printer via Web Bluetooth API
   */
  public static async connectBluetooth(): Promise<{ success: boolean; deviceName?: string; error?: string }> {
    const { hasWebBluetooth } = this.checkCapabilities();
    if (!hasWebBluetooth) {
      this.notifyStatus('UNSUPPORTED', null);
      return { success: false, error: 'Web Bluetooth tidak didukung pada browser/perangkat ini. Gunakan Google Chrome pada Android, Windows, atau macOS.' };
    }

    try {
      this.notifyStatus('CONNECTING', null);

      // Common Thermal Printer Service UUIDs (Standard 0xFFE0, 0x18F0, or raw SPP)
      const nav: any = navigator;
      const device = await nav.bluetooth.requestDevice({
        filters: [
          { services: ['000018f0-0000-1000-8000-00805f9b34fb'] },
          { services: ['e7810a71-73ae-499d-8c15-faa9aef0c3f2'] },
          { services: ['49535343-fe7d-4ae5-8fa9-9fafd205e455'] },
          { namePrefix: 'MPT' },
          { namePrefix: 'RP' },
          { namePrefix: 'POS' },
          { namePrefix: 'Thermal' },
          { namePrefix: 'Printer' },
          { namePrefix: 'BT' },
        ],
        optionalServices: [
          '000018f0-0000-1000-8000-00805f9b34fb',
          'e7810a71-73ae-499d-8c15-faa9aef0c3f2',
          '49535343-fe7d-4ae5-8fa9-9fafd205e455',
          '0000ff00-0000-1000-8000-00805f9b34fb',
          '0000ffe0-0000-1000-8000-00805f9b34fb',
        ],
        acceptAllDevices: false,
      }).catch(async (err: any) => {
        // Fallback to acceptAllDevices if filtered request is cancelled or failed
        if (err.name !== 'NotFoundError') {
          return await nav.bluetooth.requestDevice({
            acceptAllDevices: true,
            optionalServices: [
              '000018f0-0000-1000-8000-00805f9b34fb',
              'e7810a71-73ae-499d-8c15-faa9aef0c3f2',
              '49535343-fe7d-4ae5-8fa9-9fafd205e455',
              '0000ff00-0000-1000-8000-00805f9b34fb',
              '0000ffe0-0000-1000-8000-00805f9b34fb',
            ],
          });
        }
        throw err;
      });

      if (!device) {
        this.notifyStatus('DISCONNECTED', null);
        return { success: false, error: 'Pencarian perangkat dibatalkan.' };
      }

      device.addEventListener('gattserverdisconnected', () => {
        this.characteristic = null;
        this.bluetoothDevice = null;
        this.notifyStatus('DISCONNECTED', null);
      });

      const server = await device.gatt.connect();
      const services = await server.getPrimaryServices();
      let writeChar: any = null;

      for (const service of services) {
        const characteristics = await service.getCharacteristics();
        for (const char of characteristics) {
          if (char.properties.write || char.properties.writeWithoutResponse) {
            writeChar = char;
            break;
          }
        }
        if (writeChar) break;
      }

      if (!writeChar) {
        throw new Error('Karakteristik write printer tidak ditemukan pada perangkat ini.');
      }

      this.bluetoothDevice = device;
      this.characteristic = writeChar;
      const deviceName = device.name || 'Thermal Printer';
      this.notifyStatus('CONNECTED', deviceName);

      return { success: true, deviceName };
    } catch (err: any) {
      this.notifyStatus('DISCONNECTED', null);
      if (err.name === 'NotFoundError') {
        return { success: false, error: 'Pencarian printer dibatalkan oleh pengguna.' };
      }
      errorService.capture(err, { action: 'connectBluetooth' });
      return { success: false, error: err?.message || 'Gagal menyambungkan ke printer Bluetooth.' };
    }
  }

  /**
   * Disconnect Bluetooth printer
   */
  public static async disconnectBluetooth(): Promise<void> {
    if (this.bluetoothDevice && this.bluetoothDevice.gatt?.connected) {
      try {
        this.bluetoothDevice.gatt.disconnect();
      } catch (e) {
        console.warn('Disconnect error:', e);
      }
    }
    this.characteristic = null;
    this.bluetoothDevice = null;
    this.notifyStatus('DISCONNECTED', null);
  }

  /**
   * Send binary payload to Bluetooth printer with chunking for MTU constraints
   */
  public static async sendBluetoothData(payload: Uint8Array): Promise<void> {
    if (!this.characteristic) {
      throw new Error('Printer Bluetooth belum terhubung. Silakan klik "Hubungkan Bluetooth" terlebih dahulu.');
    }

    // Most BLE printers accept 20 to 100 bytes chunks
    const CHUNK_SIZE = 100;
    for (let i = 0; i < payload.length; i += CHUNK_SIZE) {
      const chunk = payload.slice(i, i + CHUNK_SIZE);
      if (this.characteristic.writeValueWithoutResponse) {
        await this.characteristic.writeValueWithoutResponse(chunk);
      } else {
        await this.characteristic.writeValue(chunk);
      }
      // Brief pause between chunks to prevent buffer overflow
      await new Promise((resolve) => setTimeout(resolve, 20));
    }
  }

  /**
   * Generates ESC/POS byte sequence with auto-cut command for Bluetooth/USB thermal printers
   */
  public static buildEscPosPayload(
    order: Order,
    settings?: Partial<StoreSettings>,
    logoRasterBytes?: number[]
  ): Uint8Array {
    const encoder = new TextEncoder();
    const paperWidth = settings?.paperWidth || '58mm';
    const lineWidth = paperWidth === '80mm' ? 48 : 32;

    const padRight = (str: string, len: number) => (str.length >= len ? str.slice(0, len) : str + ' '.repeat(len - str.length));
    const padLeft = (str: string, len: number) => (str.length >= len ? str.slice(0, len) : ' '.repeat(len - str.length) + str);
    const formatRow = (left: string, right: string) => {
      const availableLeft = lineWidth - right.length - 1;
      const l = left.length > availableLeft ? left.slice(0, availableLeft) : left;
      const spaces = ' '.repeat(Math.max(1, lineWidth - l.length - right.length));
      return l + spaces + right + '\n';
    };

    const separator = '='.repeat(lineWidth) + '\n';
    const dashLine = '-'.repeat(lineWidth) + '\n';

    // ESC/POS Commands
    const ESC = 0x1B;
    const GS = 0x1D;

    const INIT = [ESC, 0x40]; // Initialize
    const ALIGN_LEFT = [ESC, 0x61, 0x00];
    const ALIGN_CENTER = [ESC, 0x61, 0x01];
    const ALIGN_RIGHT = [ESC, 0x61, 0x02];
    const BOLD_ON = [ESC, 0x45, 0x01];
    const BOLD_OFF = [ESC, 0x45, 0x00];
    const DOUBLE_SIZE = [GS, 0x21, 0x11]; // 2x width & 2x height
    const NORMAL_SIZE = [GS, 0x21, 0x00];

    const bytes: number[] = [];
    const addBytes = (arr: number[]) => bytes.push(...arr);
    const addText = (text: string) => {
      const enc = encoder.encode(text);
      for (let i = 0; i < enc.length; i++) bytes.push(enc[i]);
    };

    // 1. Initialize
    addBytes(INIT);

    // 1.5 Header: Logo Raster (if available)
    if (logoRasterBytes && logoRasterBytes.length > 0) {
      addBytes(ALIGN_CENTER);
      addBytes(logoRasterBytes);
      addText('\n');
    }

    // 2. Header: Center, Double Size Store Name
    addBytes(ALIGN_CENTER);
    addBytes(BOLD_ON);
    addBytes(DOUBLE_SIZE);
    addText(`${settings?.storeName || 'HUMA FOOD'}\n`);
    addBytes(NORMAL_SIZE);
    addBytes(BOLD_OFF);

    if (settings?.tagline) {
      addText(`${settings.tagline}\n`);
    }
    if (settings?.address) {
      addText(`${settings.address}\n`);
    }
    if (settings?.whatsapp) {
      addText(`WA: ${settings.whatsapp}\n`);
    }

    addText(separator);

    // 3. Order Info: Left
    addBytes(ALIGN_LEFT);
    addText(formatRow('No. Pesanan:', order.orderNumber || '-'));
    addText(formatRow('Tanggal:', ReceiptService.formatReceiptDate(order.createdAt)));
    addText(formatRow('Layanan:', order.serviceType));
    addText(formatRow('Pelanggan:', order.customer?.name || 'Pelanggan'));
    if (order.customer?.whatsapp && order.customer.whatsapp !== '-') {
      addText(formatRow('No. WA:', order.customer.whatsapp));
    }
    if (order.deliveryAreaName) {
      addText(formatRow('Area Antar:', order.deliveryAreaName));
    }
    if (order.cashierName) {
      addText(formatRow('Kasir:', order.cashierName));
    }

    addText(dashLine);

    // 4. Items List
    addBytes(BOLD_ON);
    addText(formatRow('ITEM', 'TOTAL'));
    addBytes(BOLD_OFF);
    addText(dashLine);

    const portionCounters: Record<string, number> = {};
    for (const item of order.items || []) {
      const priceStr = `Rp ${item.lineTotal.toLocaleString('id-ID')}`;
      if (item.isPortion && item.portion) {
        const parentName = item.portion.parentName || item.portion.categoryName || 'Aneka Gorengan';
        portionCounters[parentName] = (portionCounters[parentName] || 0) + 1;
        const porsiLabel = `Porsi ${String(portionCounters[parentName]).padStart(2, '0')}`;
        const portionTitle = `${parentName} - ${porsiLabel}`;
        addBytes(BOLD_ON);
        if (portionTitle.length <= lineWidth - priceStr.length - 1) {
          addText(formatRow(portionTitle, priceStr));
        } else {
          addText(`${parentName}\n`);
          addText(formatRow(`  ${porsiLabel}`, priceStr));
        }
        addBytes(BOLD_OFF);

        for (const comp of item.portion.components || []) {
          addText(`  - ${comp.productName} x ${comp.quantity}\n`);
        }

        const modNames = (item.portion.modifiers || []).map((m) => m.modifierName).filter(Boolean);
        if (modNames.length > 0) {
          addText(`  Bumbu: ${modNames.join(', ')}\n`);
        }
        if (item.portion.notes && item.portion.notes.trim()) {
          addText(`  Ket: ${item.portion.notes.trim()}\n`);
        }
        continue;
      }

      addBytes(BOLD_ON);
      addText(`${item.productName}\n`);
      addBytes(BOLD_OFF);

      const qtyAndPrice = `  ${item.quantity} x Rp ${item.unitPrice.toLocaleString('id-ID')}`;
      addText(formatRow(qtyAndPrice, priceStr));

      // Modifiers
      if (item.selectedModifiers && item.selectedModifiers.length > 0) {
        for (const mod of item.selectedModifiers) {
          const modText = `   + ${mod.item.name}`;
          const modPrice = mod.item.price > 0 ? `Rp ${mod.item.price.toLocaleString('id-ID')}` : 'Gratis';
          addText(formatRow(modText, modPrice));
        }
      }

      if (item.notes) {
        addText(`   Ket: ${item.notes}\n`);
      }
    }

    if (order.batchModifiers && order.batchModifiers.length > 0) {
      addText(dashLine);
      addBytes(BOLD_ON);
      addText('PILIHAN BUMBU:\n');
      addBytes(BOLD_OFF);
      for (const bm of order.batchModifiers) {
        const optionNames =
          bm.selectedModifiers?.map((m) => m.modifierName) ||
          bm.options.filter((o) => (o.quantity ?? 1) > 0).map((o) => o.modifierName);
        if (optionNames.length > 0) {
          addText(` * ${bm.modifierGroupName || bm.categoryName}: ${optionNames.join(', ')}\n`);
        }
      }
    }

    addText(dashLine);

    // 5. Totals
    addText(formatRow('Subtotal:', `Rp ${order.subtotal.toLocaleString('id-ID')}`));
    if (order.discount > 0) {
      addText(formatRow('Diskon:', `-Rp ${order.discount.toLocaleString('id-ID')}`));
    }
    if (order.deliveryFee > 0) {
      addText(formatRow('Ongkir:', `Rp ${order.deliveryFee.toLocaleString('id-ID')}`));
    }

    addText(separator);

    addBytes(BOLD_ON);
    addText(formatRow('TOTAL AKHIR:', `Rp ${order.total.toLocaleString('id-ID')}`));
    addBytes(BOLD_OFF);

    addText(formatRow('Pembayaran:', order.paymentMethod));
    if (order.amountPaid > 0) {
      addText(formatRow('Diterima:', `Rp ${order.amountPaid.toLocaleString('id-ID')}`));
      addText(formatRow('Kembalian:', `Rp ${order.change.toLocaleString('id-ID')}`));
    }

    addText(separator);

    // 6. Footer (Customizable)
    addBytes(ALIGN_CENTER);

    const footerMsg = settings?.receiptFooterMessage !== undefined
      ? settings.receiptFooterMessage
      : 'Terima kasih atas pesanan Anda!';
    if (footerMsg && footerMsg.trim()) {
      addBytes(BOLD_ON);
      addText(`${footerMsg.trim()}\n`);
      addBytes(BOLD_OFF);
    }

    const showTagline = settings?.receiptFooterShowTagline !== false;
    const tagline = settings?.tagline || 'Jajan dekat rasa bersahabat';
    if (showTagline && tagline && tagline.trim()) {
      addText(`"${tagline.trim()}"\n`);
    }

    const footerNote = settings?.receiptFooterNote !== undefined
      ? settings.receiptFooterNote
      : 'Simpan struk ini sebagai bukti transaksi';
    if (footerNote && footerNote.trim()) {
      addText(`${footerNote.trim()}\n`);
    }

    if (settings?.receiptFooterCustomText && settings.receiptFooterCustomText.trim()) {
      const customLines = settings.receiptFooterCustomText.split('\n');
      customLines.forEach((cLine) => {
        if (cLine.trim()) {
          addText(`${cLine.trim()}\n`);
        }
      });
    }

    if (settings?.receiptFooterShowGoogleReview && settings?.googleReviewUrl) {
      addText('Beri ulasan kami di Google Maps!\n');
    }

    // 7. Feed and Paper Cut
    addText('\n\n\n\n');
    if (settings?.autoCutEnabled !== false) {
      addBytes([GS, 0x56, 0x01]); // Partial paper cut
    }

    return new Uint8Array(bytes);
  }

  /**
   * Print receipt via connected Bluetooth thermal printer
   */
  public static async printViaBluetooth(order: Order, settings?: Partial<StoreSettings>): Promise<void> {
    let logoRaster: number[] | undefined;
    try {
      logoRaster = await ReceiptService.getEscPosLogoRaster(settings);
    } catch (err) {
      console.warn('[HUMA Printer] Failed to get logo raster for Bluetooth print:', err);
    }
    const payload = this.buildEscPosPayload(order, settings, logoRaster);
    await this.sendBluetoothData(payload);
  }

  /**
   * Test Print via connected Bluetooth thermal printer
   */
  public static async testPrintBluetooth(settings?: Partial<StoreSettings>): Promise<void> {
    const encoder = new TextEncoder();
    const bytes: number[] = [
      0x1B, 0x40, // Init
      0x1B, 0x61, 0x01, // Center
      0x1B, 0x45, 0x01, // Bold
      0x1D, 0x21, 0x11, // Double size
    ];

    const storeName = settings?.storeName || 'HUMA FOOD';
    for (const b of encoder.encode(`${storeName}\n`)) bytes.push(b);

    bytes.push(0x1D, 0x21, 0x00, 0x1B, 0x45, 0x00); // Normal size
    for (const b of encoder.encode('TES CETAK PRINTER THERMAL\n')) bytes.push(b);
    for (const b of encoder.encode('Status: TERHUBUNG NORMAL\n')) bytes.push(b);
    for (const b of encoder.encode(`${new Date().toLocaleString('id-ID')}\n`)) bytes.push(b);
    for (const b of encoder.encode('================================\n\n\n\n')) bytes.push(b);

    // Auto Cut
    bytes.push(0x1D, 0x56, 0x01);

    await this.sendBluetoothData(new Uint8Array(bytes));
  }

  /**
   * Browser system print for thermal receipt (58mm / 80mm) with store logo,
   * high-contrast typography, and auto-cut compatibility.
   */
  public static printViaBrowser(order: Order, settings?: Partial<StoreSettings>): void {
    const html = ReceiptService.formatHtmlReceipt(order, settings);
    
    const iframe = document.createElement('iframe');
    iframe.style.position = 'fixed';
    iframe.style.left = '-9999px';
    iframe.style.top = '0';
    iframe.style.width = settings?.paperWidth === '80mm' ? '580px' : '480px';
    iframe.style.height = '800px';
    iframe.style.opacity = '0';
    iframe.style.pointerEvents = 'none';
    iframe.style.border = 'none';

    document.body.appendChild(iframe);

    const doc = iframe.contentWindow?.document;
    if (!doc) {
      document.body.removeChild(iframe);
      window.print();
      return;
    }

    doc.open();
    doc.write(html);
    doc.close();

    let hasPrinted = false;
    const triggerPrint = () => {
      if (hasPrinted) return;
      hasPrinted = true;
      try {
        iframe.contentWindow?.focus();
        iframe.contentWindow?.print();
      } catch (err) {
        console.warn('Fallback window.print', err);
        window.print();
      } finally {
        setTimeout(() => {
          if (document.body.contains(iframe)) {
            document.body.removeChild(iframe);
          }
        }, 2000);
      }
    };

    // Wait for the logo image in the iframe to fully load before triggering print
    const logoImg = doc.querySelector('img.logo-img') as HTMLImageElement | null;
    if (logoImg && !logoImg.complete) {
      logoImg.onload = () => {
        setTimeout(triggerPrint, 120);
      };
      logoImg.onerror = () => {
        triggerPrint();
      };
      // Safety fallback if onload doesn't fire
      setTimeout(triggerPrint, 1000);
    } else {
      setTimeout(triggerPrint, 250);
    }
  }

  /**
   * Share receipt image directly via Web Share API or fallback to image download + WhatsApp link
   */
  public static async shareReceiptImageViaWhatsApp(
    order: Order,
    settings?: Partial<StoreSettings>,
    targetPhone?: string
  ): Promise<{ sharedViaNative: boolean; downloaded: boolean; openedWhatsApp: boolean }> {
    const phoneToUse = targetPhone || order.customer.whatsapp || settings?.whatsapp || WhatsAppService.STORE_PHONE;
    const cleanPhone = WhatsAppService.normalizePhone(phoneToUse);

    const blob = await ReceiptService.generateReceiptBlob(order, settings);
    
    if (blob && typeof navigator !== 'undefined' && navigator.canShare) {
      try {
        const file = new File([blob], `Struk-${order.orderNumber}.png`, { type: 'image/png' });
        if (navigator.canShare({ files: [file] })) {
          await navigator.share({
            title: `Struk Pesanan ${order.orderNumber} - ${settings?.storeName || 'HUMA'}`,
            text: `Struk bukti pesanan ${order.orderNumber}. Total: Rp ${order.total.toLocaleString('id-ID')}`,
            files: [file],
          });
          return { sharedViaNative: true, downloaded: false, openedWhatsApp: true };
        }
      } catch (err: any) {
        if (err.name === 'AbortError') {
          return { sharedViaNative: false, downloaded: false, openedWhatsApp: false };
        }
      }
    }

    await ReceiptService.downloadReceiptImage(order, settings);
    const waUrl = WhatsAppService.getWhatsAppUrl(order, cleanPhone);
    window.open(waUrl, '_blank', 'noopener,noreferrer');

    return { sharedViaNative: false, downloaded: true, openedWhatsApp: true };
  }
}
```

### File: `src/services/firestoreService.ts`
```ts
import {
  collection,
  doc,
  getDoc,
  getDocs,
  getDocsFromCache,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  limit,
  onSnapshot,
  runTransaction,
  writeBatch,
  increment,
  Unsubscribe,
} from 'firebase/firestore';
import { db, auth } from './firebase';
import {
  Product,
  Category,
  ModifierGroup,
  Order,
  StoreSettings,
  DeliveryArea,
  Promo,
  Banner,
  PlatformLink,
  AuditLog,
  DailyAnalytics,
  AdminUser,
  Customer,
  PointLedgerEntry,
  RewardItem,
  PointRedemption,
} from '../types';
import { errorService } from './errorService';
import {
  normalizeProductName,
  normalizeSku,
  getSafeRegistryDocId,
  checkProductDuplicate,
  auditCatalogDuplicates,
  CatalogAuditResult,
  CatalogAuditOptions,
} from '../utils/productUtils';
import {
  isPortionEnabledCategory,
  getEffectiveCategoryModifierGroupId,
} from './portionService';
import {
  DEFAULT_STORE_SETTINGS,
  DEFAULT_CATEGORIES,
  DEFAULT_MODIFIER_GROUPS,
  DEFAULT_PRODUCTS,
  DEFAULT_DELIVERY_AREAS,
  DEFAULT_PROMOS,
  DEFAULT_BANNERS,
  DEFAULT_PLATFORM_LINKS,
} from '../data/seedData';

// Persistent and In-memory client cache to minimize Firestore reads and enable instant first-paint
interface CacheHolder {
  products: Product[] | null;
  productsPartial?: boolean;
  categories: Category[] | null;
  modifierGroups: ModifierGroup[] | null;
  deliveryAreas: DeliveryArea[] | null;
  settings: StoreSettings | null;
  banners: Banner[] | null;
  platformLinks: PlatformLink[] | null;
  promos: Promo[] | null;
  lastFetched: number;
}

const PERSISTENT_CATALOG_KEY = 'huma_catalog_persistent_v4';

function readStoredCatalog(): Partial<CacheHolder> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = localStorage.getItem(PERSISTENT_CATALOG_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        return parsed;
      }
    }
  } catch {
    // Ignore storage parse error
  }
  return {};
}

function persistCatalog(currentCache: CacheHolder) {
  if (typeof window === 'undefined') return;
  const basePayload = {
    categories: currentCache.categories,
    modifierGroups: currentCache.modifierGroups,
    deliveryAreas: currentCache.deliveryAreas,
    settings: currentCache.settings,
    banners: currentCache.banners,
    platformLinks: currentCache.platformLinks,
    promos: currentCache.promos,
    lastFetched: currentCache.lastFetched,
  };

  try {
    localStorage.setItem(
      PERSISTENT_CATALOG_KEY,
      JSON.stringify({
        ...basePayload,
        products: currentCache.products,
        productsPartial: !!currentCache.productsPartial,
      })
    );
  } catch {
    // Full products with inline base64 images can exceed localStorage 5MB quota;
    // try persisting a lightweight preview slice of the first 10 active products for instant 0ms revolving menu paint,
    // falling back to 6 items or metadata-only if storage is tight.
    const activePreview = (currentCache.products || []).filter((p) => p.isActive !== false);
    const sliceCandidates = [10, 5, 0];
    for (const sliceLen of sliceCandidates) {
      try {
        localStorage.setItem(
          PERSISTENT_CATALOG_KEY,
          JSON.stringify({
            ...basePayload,
            products: sliceLen > 0 ? activePreview.slice(0, sliceLen) : undefined,
            productsPartial: sliceLen > 0 ? true : undefined,
          })
        );
        return;
      } catch {
        // Try smaller slice
      }
    }
  }
}

const initialStored = readStoredCatalog();

// Firestore Quota Circuit Breaker
const QUOTA_EXCEEDED_KEY = 'huma_firestore_quota_exceeded_timestamp';
const QUOTA_COOLDOWN_MS = 10 * 60 * 1000; // 10 minutes fallback before re-probing Firestore

let memoryQuotaExceededTime = 0;

export function isQuotaExceeded(): boolean {
  if (memoryQuotaExceededTime > 0 && Date.now() - memoryQuotaExceededTime < QUOTA_COOLDOWN_MS) {
    return true;
  }
  if (typeof window !== 'undefined') {
    try {
      const stored = localStorage.getItem(QUOTA_EXCEEDED_KEY);
      if (stored) {
        const time = parseInt(stored, 10);
        if (Date.now() - time < QUOTA_COOLDOWN_MS) {
          memoryQuotaExceededTime = time;
          return true;
        }
      }
    } catch {
      // ignore
    }
  }
  return false;
}

export function markQuotaExceeded(): void {
  memoryQuotaExceededTime = Date.now();
  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem(QUOTA_EXCEEDED_KEY, String(memoryQuotaExceededTime));
    } catch {
      // ignore
    }
  }
}

// Persistent Order Storage for Offline/Quota Resiliency
const PERSISTENT_ORDERS_KEY = 'huma_orders_persistent_v1';

export function readStoredOrders(): Order[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(PERSISTENT_ORDERS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return parsed;
      }
    }
  } catch {
    // ignore
  }
  return [];
}

export function persistStoredOrders(orders: Order[]): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(PERSISTENT_ORDERS_KEY, JSON.stringify(orders.slice(0, 100)));
  } catch {
    // ignore
  }
}

export function appendOrUpdateStoredOrder(order: Order): void {
  const current = readStoredOrders();
  const idx = current.findIndex((o) => o.id === order.id || o.orderNumber === order.orderNumber);
  let updated: Order[];
  if (idx >= 0) {
    updated = [...current];
    updated[idx] = { ...updated[idx], ...order };
  } else {
    updated = [order, ...current];
  }
  persistStoredOrders(updated);
}

// Persistent Customer Storage for Offline/Quota Resiliency
const PERSISTENT_CUSTOMERS_KEY = 'huma_customers_persistent_v1';

export function readStoredCustomers(): Customer[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(PERSISTENT_CUSTOMERS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // ignore
  }
  return [];
}

export function persistStoredCustomers(customers: Customer[]): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(PERSISTENT_CUSTOMERS_KEY, JSON.stringify(customers.slice(0, 150)));
  } catch {
    // ignore
  }
}

const cache: CacheHolder = {
  products: initialStored.products || null,
  productsPartial: initialStored.productsPartial || false,
  categories: initialStored.categories || null,
  modifierGroups: initialStored.modifierGroups || null,
  deliveryAreas: initialStored.deliveryAreas || null,
  settings: initialStored.settings || null,
  banners: initialStored.banners || null,
  platformLinks: initialStored.platformLinks || null,
  promos: initialStored.promos || null,
  lastFetched: initialStored.lastFetched || 0,
};

const CACHE_TTL_MS = 2 * 60 * 1000; // 2 minutes local cache for customer catalogs

/**
 * Recursively cleans an object by stripping any properties with `undefined` values.
 * Firestore throws an "Unsupported field value: undefined" error if any undefined
 * property exists in the payload.
 */
export function sanitizeForFirestore<T>(data: T): T {
  if (data === null || data === undefined) {
    return data;
  }
  if (Array.isArray(data)) {
    return data
      .filter((item) => item !== undefined)
      .map((item) => sanitizeForFirestore(item)) as unknown as T;
  }
  if (typeof data === 'object' && !(data instanceof Date)) {
    const cleanObj: Record<string, any> = {};
    for (const [key, value] of Object.entries(data)) {
      if (value !== undefined) {
        cleanObj[key] = sanitizeForFirestore(value);
      }
    }
    return cleanObj as T;
  }
  return data;
}

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export class FirestoreService {
  /**
   * Synchronously return currently cached catalog (memory/localStorage) for immediate 0ms first-paint
   */
  public static getCachedCatalogSync(): CacheHolder {
    return cache;
  }

  /* =========================================================================
   * 1. STORE SETTINGS & STATUS
   * ========================================================================= */
  public static async getSettings(forceRefresh = false): Promise<StoreSettings> {
    if (!forceRefresh && cache.settings && Date.now() - cache.lastFetched < CACHE_TTL_MS) {
      return cache.settings;
    }
    if (isQuotaExceeded() && cache.settings) {
      return cache.settings;
    }

    try {
      const docRef = doc(db, 'settings', 'general');
      const snap = await getDoc(docRef);
      if (snap.exists()) {
        const data = snap.data() as StoreSettings;
        cache.settings = data;
        persistCatalog(cache);
        return data;
      } else {
        // Return default settings without attempting an unauthorized write
        cache.settings = DEFAULT_STORE_SETTINGS;
        return DEFAULT_STORE_SETTINGS;
      }
    } catch (err) {
      if (errorService.classify(err) === 'QUOTA_ERROR') {
        markQuotaExceeded();
      }
      return cache.settings || DEFAULT_STORE_SETTINGS;
    }
  }

  public static async updateSettings(updates: Partial<StoreSettings>): Promise<void> {
    const docRef = doc(db, 'settings', 'general');
    await setDoc(docRef, sanitizeForFirestore(updates), { merge: true });
    cache.settings = { ...(cache.settings || DEFAULT_STORE_SETTINGS), ...updates };
    persistCatalog(cache);
  }

  /* =========================================================================
   * 2. CATEGORIES
   * ========================================================================= */
  public static async getCategories(forceRefresh = false): Promise<Category[]> {
    if (!forceRefresh && cache.categories && Date.now() - cache.lastFetched < CACHE_TTL_MS) {
      return cache.categories;
    }
    if (isQuotaExceeded() && cache.categories) {
      return cache.categories;
    }

    try {
      const colRef = collection(db, 'categories');
      const q = query(colRef, limit(100));
      const snap = await getDocs(q);
      if (!snap.empty) {
        const list = snap.docs
          .map((d) => ({ id: d.id, ...d.data() } as Category))
          .sort(
            (a, b) =>
              (a.sortOrder ?? Number.MAX_SAFE_INTEGER) - (b.sortOrder ?? Number.MAX_SAFE_INTEGER) ||
              (a.name || '').localeCompare(b.name || '')
          );
        cache.categories = list;
        persistCatalog(cache);
        return list;
      }
      cache.categories = DEFAULT_CATEGORIES;
      return DEFAULT_CATEGORIES;
    } catch (err) {
      if (errorService.classify(err) === 'QUOTA_ERROR') {
        markQuotaExceeded();
      }
      return cache.categories || DEFAULT_CATEGORIES;
    }
  }

  public static async saveCategory(category: Partial<Category> & { id?: string }): Promise<string> {
    const colRef = collection(db, 'categories');
    const docId = category.id || doc(colRef).id;
    await setDoc(doc(db, 'categories', docId), sanitizeForFirestore({ ...category, id: docId }), { merge: true });
    cache.categories = null; // Invalidate
    persistCatalog(cache);
    return docId;
  }

  public static async deleteCategory(id: string): Promise<void> {
    await deleteDoc(doc(db, 'categories', id));
    cache.categories = null;
    persistCatalog(cache);
  }

  /* =========================================================================
   * 3. PRODUCTS
   * ========================================================================= */
  private static sortProductsList(list: Product[]): Product[] {
    return list.sort(
      (a, b) =>
        (a.sortOrder ?? Number.MAX_SAFE_INTEGER) - (b.sortOrder ?? Number.MAX_SAFE_INTEGER) ||
        (a.name || '').localeCompare(b.name || '')
    );
  }

  /**
   * Read full product catalog directly from Firestore IndexedDB local cache (~15-30ms)
   * without waiting for a multi-MB network download on repeat visits.
   */
  public static async getProductsFromLocalCache(): Promise<Product[] | null> {
    if (cache.products && !cache.productsPartial) {
      return cache.products;
    }
    try {
      const colRef = collection(db, 'products');
      const snap = await getDocsFromCache(query(colRef, limit(500)));
      if (!snap.empty) {
        const list = this.sortProductsList(
          snap.docs.map((d) => ({ id: d.id, ...d.data() } as Product))
        );
        cache.products = list;
        cache.productsPartial = false;
        return list;
      }
    } catch {
      // Cache empty or unavailable (e.g. cold first visit)
    }
    return null;
  }

  /**
   * Fast first-paint slice for cold devices with empty IndexedDB cache.
   * Downloads only the first N ordered items (~350ms instead of multi-second full catalog download)
   * so the revolving menu renders immediately while the remaining items load in the background.
   */
  public static async getProductsQuickSlice(sliceLimit = 14): Promise<Product[]> {
    try {
      const colRef = collection(db, 'products');
      let snap = await getDocs(
        query(colRef, orderBy('sortOrder', 'asc'), limit(sliceLimit))
      );
      if (snap.empty) {
        snap = await getDocs(query(colRef, limit(sliceLimit)));
      }
      if (!snap.empty) {
        return this.sortProductsList(
          snap.docs.map((d) => ({ id: d.id, ...d.data() } as Product))
        );
      }
    } catch {
      // Ignore quick-slice failure; full fetch will handle fallback
    }
    return [];
  }

  public static async getProducts(forceRefresh = false): Promise<Product[]> {
    if (
      !forceRefresh &&
      cache.products &&
      !cache.productsPartial &&
      Date.now() - cache.lastFetched < CACHE_TTL_MS
    ) {
      return cache.products;
    }
    if (isQuotaExceeded() && cache.products) {
      return cache.products;
    }

    try {
      const colRef = collection(db, 'products');
      const q = query(colRef, limit(500));
      const snap = await getDocs(q);
      if (!snap.empty) {
        const list = this.sortProductsList(
          snap.docs.map((d) => ({ id: d.id, ...d.data() } as Product))
        );
        cache.products = list;
        cache.productsPartial = false;
        cache.lastFetched = Date.now();
        persistCatalog(cache);
        return list;
      }
      cache.products = DEFAULT_PRODUCTS;
      cache.productsPartial = false;
      cache.lastFetched = Date.now();
      return DEFAULT_PRODUCTS;
    } catch (err) {
      if (errorService.classify(err) === 'QUOTA_ERROR') {
        markQuotaExceeded();
      }
      return cache.products || DEFAULT_PRODUCTS;
    }
  }

  /**
   * Fast targeted live stock & price fetch for ONLY the product/modifier IDs present in cart.
   * Avoids re-downloading the entire multi-MB product catalog on every checkout submit.
   */
  public static async getCheckoutCatalogSlice(
    productIds: string[],
    modifierGroupIds: string[],
    fallbackProducts: Product[] = [],
    fallbackModifierGroups: ModifierGroup[] = [],
    timeoutMs = 2500
  ): Promise<{ products: Product[]; modifierGroups: ModifierGroup[] }> {
    const baseProducts =
      cache.products && cache.products.length > 0 ? cache.products : fallbackProducts;
    const baseGroups =
      cache.modifierGroups && cache.modifierGroups.length > 0
        ? cache.modifierGroups
        : fallbackModifierGroups;

    // If cache is still fresh or quota-protected, return immediately in 0ms
    if (
      (cache.products && Date.now() - cache.lastFetched < CACHE_TTL_MS) ||
      isQuotaExceeded() ||
      (typeof navigator !== 'undefined' && navigator.onLine === false)
    ) {
      return { products: baseProducts, modifierGroups: baseGroups };
    }

    const uniqueProdIds = Array.from(new Set(productIds.filter(Boolean)));
    const uniqueGroupIds = Array.from(new Set(modifierGroupIds.filter(Boolean)));

    if (uniqueProdIds.length === 0 && uniqueGroupIds.length === 0) {
      return { products: baseProducts, modifierGroups: baseGroups };
    }

    try {
      const prodMap = new Map<string, Product>(baseProducts.map((p) => [p.id, p]));
      const groupMap = new Map<string, ModifierGroup>(baseGroups.map((g) => [g.id, g]));

      const fetchWork = Promise.all([
        Promise.allSettled(
          uniqueProdIds.map(async (id) => {
            const snap = await getDoc(doc(db, 'products', id));
            if (snap.exists()) {
              prodMap.set(snap.id, { id: snap.id, ...snap.data() } as Product);
            }
          })
        ),
        Promise.allSettled(
          uniqueGroupIds.map(async (id) => {
            const snap = await getDoc(doc(db, 'modifierGroups', id));
            if (snap.exists()) {
              groupMap.set(snap.id, { id: snap.id, ...snap.data() } as ModifierGroup);
            }
          })
        ),
      ]);

      await Promise.race([
        fetchWork,
        new Promise<void>((resolve) => setTimeout(resolve, timeoutMs)),
      ]);

      const mergedProducts = Array.from(prodMap.values());
      const mergedGroups = Array.from(groupMap.values());
      if (cache.products) cache.products = mergedProducts;
      if (cache.modifierGroups) cache.modifierGroups = mergedGroups;

      return { products: mergedProducts, modifierGroups: mergedGroups };
    } catch {
      return { products: baseProducts, modifierGroups: baseGroups };
    }
  }

  public static async saveProduct(product: Partial<Product> & { id?: string }): Promise<string> {
    const colRef = collection(db, 'products');
    const docId = product.id || doc(colRef).id;
    const isNew = !product.id;

    const rawName = product.name || '';
    const normName = normalizeProductName(rawName);
    const normSku = normalizeSku(product.sku);

    if (!normName) {
      throw new Error('VALIDATION_ERROR: Nama produk tidak boleh kosong.');
    }

    const cleanProductData: Product = {
      id: docId,
      name: rawName.trim(),
      normalizedName: normName,
      sku: normSku || undefined,
      categoryId: product.categoryId || '',
      description: (product.description || '').trim(),
      price: Number(product.price) || 0,
      costPrice: product.costPrice ? Number(product.costPrice) : undefined,
      imageUrl: product.imageUrl || '',
      isActive: product.isActive !== undefined ? product.isActive : true,
      isAvailable: product.isAvailable !== undefined ? product.isAvailable : true,
      isPopular: !!product.isPopular,
      stockEnabled: product.stockEnabled === true,
      stock: product.stock !== undefined ? Math.max(0, Math.floor(Number(product.stock) || 0)) : undefined,
      wholesaleEnabled: !!product.wholesaleEnabled,
      wholesaleRules: product.wholesaleRules || [],
      modifierGroupIds: product.modifierGroupIds || [],
      sortOrder: product.sortOrder !== undefined ? product.sortOrder : 100,
      createdAt: product.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      isDuplicate: product.isDuplicate || false,
      canonicalProductId: product.canonicalProductId || undefined,
    };

    const nameDocId = getSafeRegistryDocId('name', normName);
    const skuDocId = normSku ? getSafeRegistryDocId('sku', normSku) : null;

    // Database-level atomic duplicate check via Firestore Transaction
    try {
      await runTransaction(db, async (txn) => {
        // 1. Check Name registry
        const nameDocRef = doc(db, 'product_names', nameDocId);
        const nameSnap = await txn.get(nameDocRef);
        if (nameSnap.exists()) {
          const regData = nameSnap.data();
          if (regData.productId && regData.productId !== docId) {
            throw new Error(`DUPLICATE_PRODUCT: Produk dengan nama '${rawName.trim()}' sudah terdaftar dalam sistem (ID: ${regData.productId}). Silakan gunakan produk yang sudah ada atau ubah nama produk.`);
          }
        }

        // 2. Check SKU registry if specified
        if (skuDocId) {
          const skuDocRef = doc(db, 'product_skus', skuDocId);
          const skuSnap = await txn.get(skuDocRef);
          if (skuSnap.exists()) {
            const skuRegData = skuSnap.data();
            if (skuRegData.productId && skuRegData.productId !== docId) {
              throw new Error(`DUPLICATE_SKU: SKU '${normSku}' sudah digunakan oleh produk lain (ID: ${skuRegData.productId}).`);
            }
          }
        }

        // If updating an existing product, deregister old name/sku if they changed
        if (!isNew && cache.products) {
          const oldProd = cache.products.find((p) => p.id === docId);
          if (oldProd) {
            const oldNormName = oldProd.normalizedName || normalizeProductName(oldProd.name);
            if (oldNormName && oldNormName !== normName) {
              txn.delete(doc(db, 'product_names', getSafeRegistryDocId('name', oldNormName)));
            }
            const oldNormSku = normalizeSku(oldProd.sku);
            if (oldNormSku && oldNormSku !== normSku) {
              txn.delete(doc(db, 'product_skus', getSafeRegistryDocId('sku', oldNormSku)));
            }
          }
        }

        // 3. Atomically register unique Name and SKU
        txn.set(nameDocRef, {
          productId: docId,
          name: rawName.trim(),
          normalizedName: normName,
          updatedAt: new Date().toISOString(),
        });

        if (skuDocId) {
          const skuDocRef = doc(db, 'product_skus', skuDocId);
          txn.set(skuDocRef, {
            productId: docId,
            sku: normSku,
            updatedAt: new Date().toISOString(),
          });
        }

        // 4. Save Product document
        const prodDocRef = doc(db, 'products', docId);
        txn.set(prodDocRef, sanitizeForFirestore(cleanProductData), { merge: true });
      });
    } catch (err: any) {
      if (err?.message?.startsWith('DUPLICATE_PRODUCT') || err?.message?.startsWith('DUPLICATE_SKU')) {
        throw err;
      }
      // Fallback: in offline or permission-limited mode, enforce duplicate check against local/cache products
      const currentProducts = cache.products || [];
      const dupCheck = checkProductDuplicate({ name: rawName, sku: normSku, id: docId }, currentProducts);
      if (dupCheck.isDuplicate) {
        throw new Error(dupCheck.message || `DUPLICATE_PRODUCT: Produk '${rawName}' sudah tersedia.`);
      }

      // Safe write
      await setDoc(doc(db, 'products', docId), sanitizeForFirestore(cleanProductData), { merge: true });
    }

    cache.products = null; // Invalidate
    persistCatalog(cache);
    return docId;
  }

  public static async deleteProduct(id: string): Promise<void> {
    try {
      // Find existing product to clean up its registry doc
      const prodDocRef = doc(db, 'products', id);
      const prodSnap = await getDoc(prodDocRef);
      if (prodSnap.exists()) {
        const prod = prodSnap.data() as Product;
        const normName = prod.normalizedName || normalizeProductName(prod.name);
        const normSku = normalizeSku(prod.sku);

        if (normName) {
          try {
            await deleteDoc(doc(db, 'product_names', getSafeRegistryDocId('name', normName)));
          } catch (e) {
            console.warn('[HUMA] Registry delete skipped:', e);
          }
        }
        if (normSku) {
          try {
            await deleteDoc(doc(db, 'product_skus', getSafeRegistryDocId('sku', normSku)));
          } catch (e) {
            console.warn('[HUMA] SKU Registry delete skipped:', e);
          }
        }
      }
    } catch (err) {
      console.warn('[HUMA] Error preparing deleteProduct cleanup:', err);
    }

    await deleteDoc(doc(db, 'products', id));
    cache.products = null;
    persistCatalog(cache);
  }

  /**
   * Safe deduplication cleanup for existing catalog duplicates.
   * Marks non-canonical duplicate products as inactive/duplicate and links them to canonical ID
   * WITHOUT destroying or modifying historical orders!
   */
  public static async cleanupDuplicateProducts(
    duplicateProductIds: string[],
    canonicalMapping: Record<string, string>
  ): Promise<{ deactivatedCount: number }> {
    if (!duplicateProductIds || duplicateProductIds.length === 0) {
      return { deactivatedCount: 0 };
    }

    const batch = writeBatch(db);
    const now = new Date().toISOString();
    let count = 0;

    for (const dupId of duplicateProductIds) {
      const canonicalId = canonicalMapping[dupId];
      const docRef = doc(db, 'products', dupId);
      batch.update(docRef, {
        isActive: false,
        isAvailable: false,
        isDuplicate: true,
        canonicalProductId: canonicalId || null,
        updatedAt: now,
      });
      count++;
    }

    await batch.commit();

    // Invalidate cache
    cache.products = null;
    persistCatalog(cache);

    // Record audit log
    try {
      await this.logAudit({
        action: 'DEDUPLICATE_PRODUCTS',
        actorId: 'system',
        actorEmail: 'system@humafood.local',
        actorRole: 'SUPER_ADMIN',
        targetType: 'PRODUCT_CATALOG',
        targetId: 'catalog',
        metadata: {
          deactivatedCount: count,
          details: `Safely deactivated ${count} duplicate products while preserving historical transaction references.`,
        },
      });
    } catch (e) {
      console.warn('[HUMA Audit] Log deduplication skipped:', e);
    }

    return { deactivatedCount: count };
  }

  /**
   * Auto-delete duplicate menu products permanently from Firestore database.
   * Purges duplicate menu items while keeping canonical items completely safe.
   * Deletes product docs in dedicated batches first so registry/audit rules never block deletion,
   * then repairs registry locks, remaps Mix & Match promo links if needed, clears caches, and logs audit.
   */
  public static async autoDeleteDuplicateProducts(
    duplicateProductIds?: string[],
    canonicalMapping?: Record<string, string>,
    auditOptions?: CatalogAuditOptions
  ): Promise<{ deletedCount: number; deletedNames: string[]; remappedPromosCount: number }> {
    const [allProducts, categories, promos] = await Promise.all([
      this.getProducts(true),
      this.getCategories(false).catch(() => []),
      this.getPromos(false).catch(() => []),
    ]);

    const resolvedOptions: CatalogAuditOptions = {
      validCategoryIds:
        auditOptions?.validCategoryIds || categories.map((c) => c.id),
      protectedProductIds:
        auditOptions?.protectedProductIds ||
        promos.flatMap((p) => p.mixMatchProductIds || []),
    };

    let targetDuplicateIds: string[] = [];
    let mapping: Record<string, string> = canonicalMapping ? { ...canonicalMapping } : {};

    if (duplicateProductIds && duplicateProductIds.length > 0) {
      targetDuplicateIds = Array.from(new Set(duplicateProductIds));
    } else {
      const audit = auditCatalogDuplicates(allProducts, [], resolvedOptions);
      targetDuplicateIds = audit.duplicateProductIds;
      mapping = audit.canonicalMapping;
    }

    if (!targetDuplicateIds || targetDuplicateIds.length === 0) {
      return { deletedCount: 0, deletedNames: [], remappedPromosCount: 0 };
    }

    // Safety guard: never delete a product that is itself designated as a canonical target
    const canonicalTargetSet = new Set(Object.values(mapping).filter(Boolean));
    const safeTargetIds = targetDuplicateIds.filter((id) => !canonicalTargetSet.has(id));
    const targetSet = new Set(safeTargetIds);
    const productsToDelete = allProducts.filter((p) => targetSet.has(p.id));

    if (productsToDelete.length === 0) {
      return { deletedCount: 0, deletedNames: [], remappedPromosCount: 0 };
    }

    const deletedNames: string[] = [];

    // 1. Delete duplicate product docs in dedicated chunks of 250 (< 500 Firestore batch limit)
    const CHUNK_SIZE = 250;
    for (let i = 0; i < productsToDelete.length; i += CHUNK_SIZE) {
      const chunk = productsToDelete.slice(i, i + CHUNK_SIZE);
      const batch = writeBatch(db);

      for (const prod of chunk) {
        deletedNames.push(prod.name);
        batch.delete(doc(db, 'products', prod.id));
      }

      await batch.commit();
    }

    // 2. Best-effort cleanup for product_names / product_skus registry docs (never blocks product deletion)
    try {
      const syncedCanonicalNames = new Set<string>();
      for (let i = 0; i < productsToDelete.length; i += CHUNK_SIZE) {
        const chunk = productsToDelete.slice(i, i + CHUNK_SIZE);
        const regBatch = writeBatch(db);
        let hasOps = false;

        for (const prod of chunk) {
          const normName = prod.normalizedName || normalizeProductName(prod.name);
          const normSku = normalizeSku(prod.sku);
          const canonicalId = mapping[prod.id];

          if (normName && canonicalId && !syncedCanonicalNames.has(normName)) {
            const canonicalProd = allProducts.find(
              (p) => p.id === canonicalId && !targetSet.has(p.id)
            );
            if (canonicalProd) {
              syncedCanonicalNames.add(normName);
              const nameDocId = getSafeRegistryDocId('name', normName);
              regBatch.set(
                doc(db, 'product_names', nameDocId),
                {
                  productId: canonicalProd.id,
                  name: canonicalProd.name,
                  normalizedName: normName,
                  updatedAt: new Date().toISOString(),
                },
                { merge: true }
              );
              hasOps = true;
            }
          }

          if (normSku && !canonicalId) {
            const skuRegRef = doc(db, 'product_skus', getSafeRegistryDocId('sku', normSku));
            regBatch.delete(skuRegRef);
            hasOps = true;
          }
        }

        if (hasOps) {
          await regBatch.commit();
        }
      }
    } catch (regErr) {
      console.warn('[HUMA] Registry cleanup after auto-delete skipped:', regErr);
    }

    // 3. Remap any Mix & Match promo product IDs that pointed to deleted duplicates -> canonicalId
    let remappedPromosCount = 0;
    try {
      const existingProductIds = new Set(
        allProducts.filter((p) => !targetSet.has(p.id)).map((p) => p.id)
      );
      for (const promo of promos) {
        if (!promo.mixMatchProductIds || promo.mixMatchProductIds.length === 0) continue;
        let changed = false;
        const nextIds: string[] = [];
        for (const pid of promo.mixMatchProductIds) {
          if (targetSet.has(pid)) {
            changed = true;
            const mappedCanonical = mapping[pid];
            if (
              mappedCanonical &&
              existingProductIds.has(mappedCanonical) &&
              !nextIds.includes(mappedCanonical)
            ) {
              nextIds.push(mappedCanonical);
            }
          } else if (existingProductIds.has(pid) && !nextIds.includes(pid)) {
            nextIds.push(pid);
          } else if (!existingProductIds.has(pid)) {
            // Also prune stale deleted IDs while saving
            changed = true;
          }
        }
        if (changed) {
          await setDoc(
            doc(db, 'promos', promo.id),
            { mixMatchProductIds: nextIds, updatedAt: new Date().toISOString() },
            { merge: true }
          );
          remappedPromosCount++;
        }
      }
      if (remappedPromosCount > 0) {
        cache.promos = null;
      }
    } catch (promoErr) {
      console.warn('[HUMA] Promo reference remap after auto-delete skipped:', promoErr);
    }

    // 4. Invalidate local memory & persistent cache
    cache.products = null;
    persistCatalog(cache);

    // 5. Record audit log
    try {
      const actor = auth.currentUser;
      await this.logAudit({
        action: 'AUTO_DELETE_DUPLICATE_PRODUCTS',
        actorId: actor?.uid || 'admin',
        actorEmail: actor?.email || 'admin@humafood.local',
        actorRole: 'SUPER_ADMIN',
        targetType: 'PRODUCT_CATALOG',
        targetId: 'catalog',
        metadata: {
          deletedCount: deletedNames.length,
          deletedNames,
          deletedProductIds: safeTargetIds,
          remappedPromosCount,
          details: `Auto-deleted ${deletedNames.length} duplicate menu items permanently from database while keeping canonical items intact.`,
        },
      });
    } catch (e) {
      console.warn('[HUMA Audit] Log auto-delete skipped:', e);
    }

    return { deletedCount: deletedNames.length, deletedNames, remappedPromosCount };
  }

  public static getAutoDeleteDuplicatesSetting(): boolean {
    if (typeof window !== 'undefined' && window.localStorage) {
      try {
        return localStorage.getItem('huma_auto_delete_duplicates') === 'true';
      } catch (e) {
        return false;
      }
    }
    return false;
  }

  public static setAutoDeleteDuplicatesSetting(enabled: boolean): void {
    if (typeof window !== 'undefined' && window.localStorage) {
      try {
        localStorage.setItem('huma_auto_delete_duplicates', enabled ? 'true' : 'false');
      } catch (e) {
        console.warn('Failed to save auto delete duplicates setting:', e);
      }
    }
  }

  /* =========================================================================
   * 4. MODIFIER GROUPS
   * ========================================================================= */
  public static async getModifierGroups(forceRefresh = false): Promise<ModifierGroup[]> {
    if (!forceRefresh && cache.modifierGroups && Date.now() - cache.lastFetched < CACHE_TTL_MS) {
      return cache.modifierGroups;
    }
    if (isQuotaExceeded() && cache.modifierGroups) {
      return cache.modifierGroups;
    }

    try {
      const colRef = collection(db, 'modifierGroups');
      const snap = await getDocs(colRef);
      if (!snap.empty) {
        const list = snap.docs.map((d) => ({ id: d.id, ...d.data() } as ModifierGroup));
        cache.modifierGroups = list;
        persistCatalog(cache);
        return list;
      }
      cache.modifierGroups = DEFAULT_MODIFIER_GROUPS;
      return DEFAULT_MODIFIER_GROUPS;
    } catch (err) {
      if (errorService.classify(err) === 'QUOTA_ERROR') {
        markQuotaExceeded();
      }
      return cache.modifierGroups || DEFAULT_MODIFIER_GROUPS;
    }
  }

  public static async saveModifierGroup(group: Partial<ModifierGroup> & { id?: string }): Promise<string> {
    const colRef = collection(db, 'modifierGroups');
    const docId = group.id || doc(colRef).id;
    await setDoc(doc(db, 'modifierGroups', docId), sanitizeForFirestore({ ...group, id: docId }), { merge: true });
    cache.modifierGroups = null;
    persistCatalog(cache);
    return docId;
  }

  public static async deleteModifierGroup(id: string): Promise<void> {
    await deleteDoc(doc(db, 'modifierGroups', id));
    cache.modifierGroups = null;
    persistCatalog(cache);
  }

  /* =========================================================================
   * 5. DELIVERY AREAS
   * ========================================================================= */
  public static async getDeliveryAreas(forceRefresh = false): Promise<DeliveryArea[]> {
    if (!forceRefresh && cache.deliveryAreas && Date.now() - cache.lastFetched < CACHE_TTL_MS) {
      return cache.deliveryAreas;
    }
    if (isQuotaExceeded() && cache.deliveryAreas) {
      return cache.deliveryAreas;
    }

    try {
      const colRef = collection(db, 'deliveryAreas');
      const snap = await getDocs(colRef);
      if (!snap.empty) {
        const list = snap.docs.map((d) => ({ id: d.id, ...d.data() } as DeliveryArea));
        cache.deliveryAreas = list;
        persistCatalog(cache);
        return list;
      }
      cache.deliveryAreas = DEFAULT_DELIVERY_AREAS;
      return DEFAULT_DELIVERY_AREAS;
    } catch (err) {
      if (errorService.classify(err) === 'QUOTA_ERROR') {
        markQuotaExceeded();
      }
      return cache.deliveryAreas || DEFAULT_DELIVERY_AREAS;
    }
  }

  public static async saveDeliveryArea(area: Partial<DeliveryArea> & { id?: string }): Promise<string> {
    const colRef = collection(db, 'deliveryAreas');
    const docId = area.id || doc(colRef).id;
    await setDoc(doc(db, 'deliveryAreas', docId), sanitizeForFirestore({ ...area, id: docId }), { merge: true });
    cache.deliveryAreas = null;
    persistCatalog(cache);
    return docId;
  }

  public static async deleteDeliveryArea(id: string): Promise<void> {
    await deleteDoc(doc(db, 'deliveryAreas', id));
    cache.deliveryAreas = null;
    persistCatalog(cache);
  }

  /* =========================================================================
   * 6. PROMOS
   * ========================================================================= */
  public static async getPromos(forceRefresh = false): Promise<Promo[]> {
    if (!forceRefresh && cache.promos && Date.now() - cache.lastFetched < CACHE_TTL_MS) {
      return cache.promos;
    }
    if (isQuotaExceeded() && cache.promos) {
      return cache.promos;
    }

    try {
      const colRef = collection(db, 'promos');
      const snap = await getDocs(colRef);
      if (!snap.empty) {
        const list = snap.docs.map((d) => ({ id: d.id, ...d.data() } as Promo));
        cache.promos = list;
        persistCatalog(cache);
        return list;
      }
      cache.promos = DEFAULT_PROMOS;
      return DEFAULT_PROMOS;
    } catch (err) {
      if (errorService.classify(err) === 'QUOTA_ERROR') {
        markQuotaExceeded();
      }
      return cache.promos || DEFAULT_PROMOS;
    }
  }

  public static async savePromo(promo: Partial<Promo> & { id?: string }): Promise<string> {
    const colRef = collection(db, 'promos');
    const docId = promo.id || doc(colRef).id;
    await setDoc(doc(db, 'promos', docId), sanitizeForFirestore({ ...promo, id: docId }), { merge: true });
    cache.promos = null;
    persistCatalog(cache);
    return docId;
  }

  public static async deletePromo(id: string): Promise<void> {
    await deleteDoc(doc(db, 'promos', id));
    cache.promos = null;
    persistCatalog(cache);
  }

  /* =========================================================================
   * 7. BANNERS & PLATFORMS
   * ========================================================================= */
  public static async getBanners(forceRefresh = false): Promise<Banner[]> {
    if (!forceRefresh && cache.banners && Date.now() - cache.lastFetched < CACHE_TTL_MS) {
      return cache.banners;
    }
    if (isQuotaExceeded() && cache.banners) {
      return cache.banners;
    }

    try {
      const colRef = collection(db, 'banners');
      const q = query(colRef, limit(50));
      const snap = await getDocs(q);
      if (!snap.empty) {
        const list = snap.docs
          .map((d) => ({ id: d.id, ...d.data() } as Banner))
          .sort((a, b) => (a.sortOrder ?? Number.MAX_SAFE_INTEGER) - (b.sortOrder ?? Number.MAX_SAFE_INTEGER));
        cache.banners = list;
        persistCatalog(cache);
        return list;
      }
      cache.banners = DEFAULT_BANNERS;
      return DEFAULT_BANNERS;
    } catch (err) {
      if (errorService.classify(err) === 'QUOTA_ERROR') {
        markQuotaExceeded();
      }
      return cache.banners || DEFAULT_BANNERS;
    }
  }

  public static async saveBanner(banner: Partial<Banner> & { id?: string }): Promise<string> {
    const colRef = collection(db, 'banners');
    const docId = banner.id || doc(colRef).id;
    await setDoc(doc(db, 'banners', docId), sanitizeForFirestore({ ...banner, id: docId }), { merge: true });
    cache.banners = null;
    persistCatalog(cache);
    return docId;
  }

  public static async deleteBanner(id: string): Promise<void> {
    await deleteDoc(doc(db, 'banners', id));
    cache.banners = null;
    persistCatalog(cache);
  }

  public static async getPlatformLinks(forceRefresh = false): Promise<PlatformLink[]> {
    if (!forceRefresh && cache.platformLinks && Date.now() - cache.lastFetched < CACHE_TTL_MS) {
      return cache.platformLinks;
    }

    try {
      const colRef = collection(db, 'platformLinks');
      const snap = await getDocs(colRef);
      if (!snap.empty) {
        const list = snap.docs.map((d) => ({ id: d.id, ...d.data() } as PlatformLink));
        cache.platformLinks = list;
        persistCatalog(cache);
        return list;
      }
      cache.platformLinks = DEFAULT_PLATFORM_LINKS;
      return DEFAULT_PLATFORM_LINKS;
    } catch {
      return cache.platformLinks || DEFAULT_PLATFORM_LINKS;
    }
  }

  public static async savePlatformLink(link: Partial<PlatformLink> & { id?: string }): Promise<string> {
    const colRef = collection(db, 'platformLinks');
    const docId = link.id || doc(colRef).id;
    await setDoc(doc(db, 'platformLinks', docId), sanitizeForFirestore({ ...link, id: docId }), { merge: true });
    cache.platformLinks = null;
    persistCatalog(cache);
    return docId;
  }

  public static async deletePlatformLink(id: string): Promise<void> {
    await deleteDoc(doc(db, 'platformLinks', id));
    cache.platformLinks = null;
    persistCatalog(cache);
  }

  /* Convenience aliases for Admin managers */
  public static async getStoreSettings(forceRefresh = false): Promise<StoreSettings> {
    return this.getSettings(forceRefresh);
  }

  public static async updateStoreSettings(updates: Partial<StoreSettings>): Promise<void> {
    return this.updateSettings(updates);
  }

  public static subscribeStoreSettings(callback: (settings: StoreSettings) => void): Unsubscribe {
    // Immediately emit cached settings if present
    if (cache.settings) {
      callback(cache.settings);
    }

    if (isQuotaExceeded()) {
      return () => {};
    }

    const docRef = doc(db, 'settings', 'general');
    return onSnapshot(
      docRef,
      (snap) => {
        if (snap.exists()) {
          const data = snap.data() as StoreSettings;
          cache.settings = data;
          persistCatalog(cache);
          callback(data);
        } else {
          callback(DEFAULT_STORE_SETTINGS);
        }
      },
      (error) => {
        const classification = errorService.classify(error);
        if (classification === 'QUOTA_ERROR') {
          markQuotaExceeded();
          console.warn('[HUMA Firestore] Read quota reached in subscribeStoreSettings, using cached settings.');
        } else if (classification === 'PERMISSION_ERROR') {
          try {
            handleFirestoreError(error, OperationType.GET, 'settings/general');
          } catch (formattedErr) {
            errorService.capture(formattedErr, { action: 'subscribeStoreSettings' });
          }
        } else {
          console.warn('[HUMA Firestore] subscribeStoreSettings error:', error);
        }
        callback(cache.settings || DEFAULT_STORE_SETTINGS);
      }
    );
  }

  public static subscribeToOrders(callback: (orders: Order[]) => void): Unsubscribe {
    return this.subscribeRecentOrders(callback);
  }

  public static async getAuditLogs(limitCount = 50): Promise<AuditLog[]> {
    return this.getRecentAuditLogs(limitCount);
  }

  public static async createProduct(product: Omit<Product, 'id'>): Promise<string> {
    return this.saveProduct(product);
  }

  public static async updateProduct(id: string, updates: Partial<Product>): Promise<void> {
    await this.saveProduct({ ...updates, id });
  }

  public static async createCategory(category: Omit<Category, 'id'>): Promise<string> {
    return this.saveCategory(category);
  }

  public static async updateCategory(id: string, updates: Partial<Category>): Promise<void> {
    await this.saveCategory({ ...updates, id });
  }

  public static async createModifierGroup(group: Omit<ModifierGroup, 'id'>): Promise<string> {
    return this.saveModifierGroup(group);
  }

  public static async updateModifierGroup(id: string, updates: Partial<ModifierGroup>): Promise<void> {
    await this.saveModifierGroup({ ...updates, id });
  }

  public static async createPromo(promo: Omit<Promo, 'id'>): Promise<string> {
    return this.savePromo(promo);
  }

  public static async updatePromo(id: string, updates: Partial<Promo>): Promise<void> {
    await this.savePromo({ ...updates, id });
  }

  public static async createDeliveryArea(area: Omit<DeliveryArea, 'id'>): Promise<string> {
    return this.saveDeliveryArea(area);
  }

  public static async updateDeliveryArea(id: string, updates: Partial<DeliveryArea>): Promise<void> {
    await this.saveDeliveryArea({ ...updates, id });
  }

  public static async createBanner(banner: Omit<Banner, 'id'>): Promise<string> {
    return this.saveBanner(banner);
  }

  public static async updateBanner(id: string, updates: Partial<Banner>): Promise<void> {
    await this.saveBanner({ ...updates, id });
  }

  /* =========================================================================
   * 8. ORDERS & ANTI-DOUBLE ORDER ENGINE
   * ========================================================================= */
  /**
   * Generate sequential human-readable order number: #HF-XXXXXX
   */
  public static async generateOrderNumber(): Promise<{ orderNumber: string; counterVal: number }> {
    // If staff/admin is authenticated, try sequential counter in settings (bounded to 1.5s)
    if (auth.currentUser) {
      try {
        const txResult = await Promise.race([
          (async () => {
            const counterDocRef = doc(db, 'settings', 'orderCounter');
            return await runTransaction(db, async (transaction) => {
              const snap = await transaction.get(counterDocRef);
              let currentVal = 100;
              if (snap.exists()) {
                currentVal = snap.data().lastNumber || 100;
              }
              const nextVal = currentVal + 1;
              transaction.set(counterDocRef, { lastNumber: nextVal }, { merge: true });

              const padded = String(nextVal).padStart(6, '0');
              return {
                orderNumber: `#HF-${padded}`,
                counterVal: nextVal,
              };
            });
          })(),
          new Promise<null>((resolve) => setTimeout(() => resolve(null), 1500)),
        ]);
        if (txResult) return txResult;
      } catch (err) {
        console.warn('[HUMA] Counter transaction skipped, falling back to time sequence:', err);
      }
    }

    // High-resolution collision-resistant order number for public customer storefront:
    // Format: #HF-YYMMDD-XXXX (e.g. #HF-260904-5821)
    const now = new Date();
    const yy = String(now.getFullYear()).slice(-2);
    const mm = String(now.getMonth() + 1).padStart(2, '0');
    const dd = String(now.getDate()).padStart(2, '0');
    const rand = Math.floor(1000 + Math.random() * 9000);
    const counterVal = Date.now() % 1000000;
    return {
      orderNumber: `#HF-${yy}${mm}${dd}-${rand}`,
      counterVal,
    };
  }

  /**
   * Create an order with idempotency check to guarantee anti-double order
   */
  public static async createOrder(orderInput: Omit<Order, 'id' | 'orderNumber' | 'createdAt'>): Promise<Order> {
    // 0. Fast 0ms local idempotency check to prevent accidental double clicks
    if (orderInput.idempotencyKey) {
      const localExisting = readStoredOrders().find(
        (o) => o.idempotencyKey && o.idempotencyKey === orderInput.idempotencyKey
      );
      if (localExisting) {
        return localExisting;
      }
    }

    // 1. Run Firestore idempotency check, category metadata load, and order number generation in parallel
    const idempotencyPromise: Promise<Order | null> = orderInput.idempotencyKey
      ? Promise.race([
          getDocs(
            query(
              collection(db, 'orders'),
              where('idempotencyKey', '==', orderInput.idempotencyKey),
              limit(1)
            )
          )
            .then((snap) =>
              !snap.empty ? ({ id: snap.docs[0].id, ...snap.docs[0].data() } as Order) : null
            )
            .catch((err) => {
              console.warn('[HUMA] Idempotency check skipped:', err);
              return null;
            }),
          new Promise<null>((resolve) => setTimeout(() => resolve(null), 1200)),
        ])
      : Promise.resolve(null);

    const categoriesPromise: Promise<Category[]> =
      orderInput.items && orderInput.items.length > 0
        ? this.getCategories().catch(() => cache.categories || DEFAULT_CATEGORIES)
        : Promise.resolve([]);

    const orderNumPromise = this.generateOrderNumber();

    const [existingOrder, categories, { orderNumber }] = await Promise.all([
      idempotencyPromise,
      categoriesPromise,
      orderNumPromise,
    ]);

    if (existingOrder) {
      appendOrUpdateStoredOrder(existingOrder);
      return existingOrder;
    }

    // 1.5. Validate required Batch Modifiers (Bumbu Guard) for both portions and legacy batch items
    if (orderInput.items && orderInput.items.length > 0 && categories.length > 0) {
      const batchCategories = categories.filter(
        (c) =>
          isPortionEnabledCategory(c) ||
          (c.batchModifierEnabled !== false && c.name.toLowerCase().includes('goreng'))
      );

      for (const bCat of batchCategories) {
        const oc = bCat.orderingConfig;
        const isGorengan = bCat.name.toLowerCase().includes('goreng');
        const isReq =
          oc?.modifierRequired !== undefined
            ? oc.modifierRequired
            : bCat.batchModifierRequired !== undefined
            ? bCat.batchModifierRequired
            : isGorengan;
        if (!isReq) continue;

        const rawMin =
          oc?.modifierMinSelection !== undefined
            ? Number(oc.modifierMinSelection)
            : bCat.batchModifierMinSelection !== undefined
            ? Number(bCat.batchModifierMinSelection)
            : 1;
        const minReq = Math.max(1, rawMin);
        const effectiveGroupId = getEffectiveCategoryModifierGroupId(bCat);

        // Validate each independent portion belonging to this category
        const portionItems = orderInput.items.filter(
          (it) => it.isPortion && it.portion && (it.categoryId === bCat.id || it.portion.categoryId === bCat.id)
        );
        for (const pItem of portionItems) {
          const pMods = pItem.portion?.modifiers || [];
          const matchingMods = effectiveGroupId
            ? pMods.filter((m) => m.groupId === effectiveGroupId)
            : pMods;
          if (matchingMods.length < minReq) {
            throw new Error(
              `Setiap porsi ${bCat.name} wajib memilih minimal ${minReq} bumbu terlebih dahulu sebelum diproses.`
            );
          }
        }

        // Legacy backward-compatibility: non-portion items using cart-wide batchModifiers
        const legacyMatchingItems = orderInput.items.filter(
          (it) => !it.isPortion && it.categoryId === bCat.id
        );
        const totalLegacyQty = legacyMatchingItems.reduce((sum, it) => sum + it.quantity, 0);

        if (totalLegacyQty > 0) {
          const sel = (orderInput.batchModifiers || []).find((bm) => bm.categoryId === bCat.id);
          const selCount = sel
            ? (sel.selectedModifiers?.length ?? sel.options?.filter((o) => (o.quantity ?? 1) > 0).length ?? 0)
            : 0;

          if (selCount < minReq) {
            throw new Error('Pesanan Aneka Gorengan wajib memilih bumbu tabur terlebih dahulu sebelum dapat diproses.');
          }
        }
      }
    }

    // 2. Pricing and Total Integrity Enforcement
    const computedSubtotal = (orderInput.items || []).reduce((sum, it) => {
      if (it.isPortion && it.portion && Array.isArray(it.portion.components) && it.portion.components.length > 0) {
        const compSum = it.portion.components.reduce(
          (s, c) => s + (Number(c.lineTotal) || Number(c.unitPrice) * Number(c.quantity) || 0),
          0
        );
        const modSum = (it.portion.modifiers || []).reduce((s, m) => s + (Number(m.price) || 0), 0);
        const portionTotal = (compSum + modSum) * Math.max(1, Number(it.quantity) || 1);
        return sum + portionTotal;
      }
      const lineTotal = it.lineTotal !== undefined ? it.lineTotal : (it.unitPrice + (it.modifiersPrice || 0)) * it.quantity;
      return sum + lineTotal;
    }, 0);
    const safeDiscount = Math.max(0, orderInput.discount || 0);
    const safeDeliveryFee = Math.max(0, orderInput.deliveryFee || 0);
    const computedTotal = Math.max(0, computedSubtotal - safeDiscount + safeDeliveryFee);

    // 3. Create order document ref & timestamp
    const orderDocRef = doc(collection(db, 'orders'));
    const orderId = orderDocRef.id;
    const createdAt = new Date().toISOString();

    const newOrder: Order = {
      ...orderInput,
      id: orderId,
      orderNumber,
      createdAt,
      subtotal: computedSubtotal > 0 ? computedSubtotal : orderInput.subtotal,
      discount: safeDiscount,
      deliveryFee: safeDeliveryFee,
      total: computedTotal,
      status: orderInput.status || 'PENDING',
    };

    // Save locally immediately so order is never lost and visible right away
    appendOrUpdateStoredOrder(newOrder);

    // 3.1 Save order document to Firestore (bounded wait so flaky networks still queue via IndexedDB offline cache without hanging UI)
    const cleanOrder = sanitizeForFirestore(newOrder);
    const saveOrderPromise = setDoc(orderDocRef, cleanOrder).catch((saveErr) => {
      console.warn('[HUMA Firestore] Save order to Firestore deferred to local offline storage:', saveErr);
      if (errorService.classify(saveErr) === 'QUOTA_ERROR') {
        markQuotaExceeded();
      }
    });
    await Promise.race([
      saveOrderPromise,
      new Promise<void>((resolve) => setTimeout(resolve, 2200)),
    ]);

    // 3.5. Atomic Inventory Stock Decrement in parallel + instant in-memory cache update
    if (newOrder.items && newOrder.items.length > 0) {
      const { productQuantities, modifierQuantities } = this.extractOrderInventoryUsage(newOrder.items);

      // Update in-memory stock immediately so catalog stays accurate without wiping multi-MB cache
      if (cache.products) {
        cache.products = cache.products.map((p) => {
          const deductQty = productQuantities[p.id];
          if (deductQty && p.stockEnabled === true && typeof p.stock === 'number') {
            const newStock = Math.max(0, p.stock - deductQty);
            return {
              ...p,
              stock: newStock,
              isAvailable: newStock > 0 ? (p.isAvailable ?? true) : false,
            };
          }
          return p;
        });
      }
      if (cache.modifierGroups) {
        cache.modifierGroups = cache.modifierGroups.map((g) => {
          const itemsMap = modifierQuantities[g.id];
          if (!itemsMap) return g;
          return {
            ...g,
            items: (g.items || []).map((modItem) => {
              const deduct = itemsMap[modItem.id];
              if (deduct && modItem.stockEnabled === true && typeof modItem.stock === 'number') {
                const newModStock = Math.max(0, modItem.stock - deduct);
                return {
                  ...modItem,
                  stock: newModStock,
                  isAvailable: newModStock > 0 ? (modItem.isAvailable ?? true) : false,
                  status: (newModStock > 0 ? (modItem.status || 'AVAILABLE') : 'SOLD_OUT') as 'AVAILABLE' | 'SOLD_OUT',
                };
              }
              return modItem;
            }),
          };
        });
      }

      const inventoryTasks: Promise<unknown>[] = [
        ...Object.entries(productQuantities).map(([prodId, deductQty]) =>
          runTransaction(db, async (txn) => {
            const prodRef = doc(db, 'products', prodId);
            const prodSnap = await txn.get(prodRef);
            if (!prodSnap.exists()) return;
            const pData = prodSnap.data() as Product;
            if (pData.stockEnabled === true && typeof pData.stock === 'number') {
              const newStock = Math.max(0, pData.stock - deductQty);
              txn.update(prodRef, {
                stock: newStock,
                isAvailable: newStock > 0 ? (pData.isAvailable ?? true) : false,
                updatedAt: new Date().toISOString(),
              });
            }
          }).catch((pErr) => {
            console.warn(`[HUMA Inventory] Decrement product ${prodId} skipped:`, pErr);
          })
        ),
        ...Object.entries(modifierQuantities).map(([groupId, itemsMap]) =>
          runTransaction(db, async (txn) => {
            const groupRef = doc(db, 'modifierGroups', groupId);
            const groupSnap = await txn.get(groupRef);
            if (!groupSnap.exists()) return;
            const gData = groupSnap.data() as ModifierGroup;
            let hasChange = false;
            const updatedItems = (gData.items || []).map((modItem) => {
              const deduct = itemsMap[modItem.id];
              if (deduct && modItem.stockEnabled === true && typeof modItem.stock === 'number') {
                hasChange = true;
                const newModStock = Math.max(0, modItem.stock - deduct);
                return {
                  ...modItem,
                  stock: newModStock,
                  isAvailable: newModStock > 0 ? (modItem.isAvailable ?? true) : false,
                  status: (newModStock > 0 ? (modItem.status || 'AVAILABLE') : 'SOLD_OUT') as 'AVAILABLE' | 'SOLD_OUT',
                };
              }
              return modItem;
            });

            if (hasChange) {
              txn.update(groupRef, { items: updatedItems });
            }
          }).catch((mErr) => {
            console.warn(`[HUMA Inventory] Decrement modifier group ${groupId} skipped:`, mErr);
          })
        ),
      ];

      if (inventoryTasks.length > 0) {
        // Wait briefly (up to 800ms) in parallel; remaining stock sync continues seamlessly in background
        await Promise.race([
          Promise.allSettled(inventoryTasks),
          new Promise<void>((resolve) => setTimeout(resolve, 800)),
        ]);
      }
    }

    // 4. Non-critical side effects (daily analytics, promo counter, loyalty points) run asynchronously in background
    const backgroundTasks: Promise<unknown>[] = [];

    const today = createdAt.substring(0, 10);
    const analyticsDocRef = doc(db, 'analyticsDaily', today);
    backgroundTasks.push(
      setDoc(
        analyticsDocRef,
        {
          date: today,
          orderCount: increment(1),
          totalRevenue: increment(newOrder.total),
          posOrders: increment(newOrder.source === 'POS' ? 1 : 0),
          webOrders: increment(newOrder.source === 'WEB' ? 1 : 0),
          deliveryFeeTotal: increment(newOrder.deliveryFee || 0),
          discountsTotal: increment(newOrder.discount || 0),
        },
        { merge: true }
      ).catch((analyticsErr) => {
        console.warn('[HUMA] Skipping daily analytics aggregation:', analyticsErr);
      })
    );

    if (newOrder.promoCode) {
      backgroundTasks.push(
        getDocs(query(collection(db, 'promos'), where('code', '==', newOrder.promoCode), limit(1)))
          .then((promoSnap) => {
            if (!promoSnap.empty) {
              return updateDoc(promoSnap.docs[0].ref, { usedCount: increment(1) });
            }
          })
          .catch((promoErr) => {
            console.warn('[HUMA] Skipping promo counter update:', promoErr);
          })
      );
    }

    if (newOrder.status === 'COMPLETED') {
      backgroundTasks.push(
        this.getStoreSettings()
          .then((settings) => this.earnPointsForOrder(newOrder, settings))
          .catch((pointErr) => {
            console.warn('[HUMA Loyalty] Error awarding points in createOrder:', pointErr);
          })
      );
    }

    void Promise.allSettled(backgroundTasks);

    return newOrder;
  }

  private static extractOrderInventoryUsage(items: Order['items']): {
    productQuantities: Record<string, number>;
    modifierQuantities: Record<string, Record<string, number>>;
  } {
    const productQuantities: Record<string, number> = {};
    const modifierQuantities: Record<string, Record<string, number>> = {};

    for (const item of items || []) {
      const qty = Math.max(1, Number(item.quantity) || 1);
      if (item.isPortion && item.portion) {
        for (const comp of item.portion.components || []) {
          if (comp.productId && comp.quantity > 0) {
            productQuantities[comp.productId] =
              (productQuantities[comp.productId] || 0) + comp.quantity * qty;
          }
        }
        for (const mod of item.portion.modifiers || []) {
          const gId = mod.groupId;
          const itId = mod.modifierId;
          if (gId && itId) {
            if (!modifierQuantities[gId]) modifierQuantities[gId] = {};
            modifierQuantities[gId][itId] = (modifierQuantities[gId][itId] || 0) + qty;
          }
        }
      } else {
        if (item.productId) {
          productQuantities[item.productId] = (productQuantities[item.productId] || 0) + qty;
        }
        if (item.selectedModifiers && Array.isArray(item.selectedModifiers)) {
          for (const mod of item.selectedModifiers) {
            const gId = mod.groupId;
            const itId = mod.item?.id;
            if (gId && itId) {
              if (!modifierQuantities[gId]) modifierQuantities[gId] = {};
              modifierQuantities[gId][itId] = (modifierQuantities[gId][itId] || 0) + qty;
            }
          }
        }
      }
    }

    return { productQuantities, modifierQuantities };
  }

  private static async restoreStockForCancelledOrder(order: Order): Promise<void> {
    if (!order.items || order.items.length === 0) return;
    const { productQuantities, modifierQuantities } = this.extractOrderInventoryUsage(order.items);

    await Promise.allSettled([
      ...Object.entries(productQuantities).map(([prodId, restoreQty]) =>
        runTransaction(db, async (txn) => {
          const prodRef = doc(db, 'products', prodId);
          const prodSnap = await txn.get(prodRef);
          if (!prodSnap.exists()) return;
          const pData = prodSnap.data() as Product;
          if (pData.stockEnabled === true && typeof pData.stock === 'number') {
            const newStock = pData.stock + restoreQty;
            txn.update(prodRef, {
              stock: newStock,
              isAvailable: newStock > 0 ? true : (pData.isAvailable ?? false),
              updatedAt: new Date().toISOString(),
            });
          }
        }).catch((err) => {
          console.warn(`[HUMA Inventory] Restore product ${prodId} skipped:`, err);
        })
      ),
      ...Object.entries(modifierQuantities).map(([groupId, itemsMap]) =>
        runTransaction(db, async (txn) => {
          const groupRef = doc(db, 'modifierGroups', groupId);
          const groupSnap = await txn.get(groupRef);
          if (!groupSnap.exists()) return;
          const gData = groupSnap.data() as ModifierGroup;
          let hasChange = false;
          const updatedItems = (gData.items || []).map((modItem) => {
            const restore = itemsMap[modItem.id];
            if (restore && modItem.stockEnabled === true && typeof modItem.stock === 'number') {
              hasChange = true;
              const newModStock = modItem.stock + restore;
              return {
                ...modItem,
                stock: newModStock,
                isAvailable: newModStock > 0 ? true : (modItem.isAvailable ?? false),
                status: (newModStock > 0 ? 'AVAILABLE' : 'SOLD_OUT') as 'AVAILABLE' | 'SOLD_OUT',
              };
            }
            return modItem;
          });
          if (hasChange) {
            txn.update(groupRef, { items: updatedItems });
          }
        }).catch((err) => {
          console.warn(`[HUMA Inventory] Restore modifier group ${groupId} skipped:`, err);
        })
      ),
    ]);

    cache.products = null;
    cache.modifierGroups = null;
  }

  /**
   * Update order status with validation state machine & inventory/loyalty consistency
   */
  public static async updateOrderStatus(
    orderId: string,
    newStatus: Order['status'],
    cancellationReason?: string
  ): Promise<void> {
    const orderRef = doc(db, 'orders', orderId);
    let priorOrder: Order | null = null;
    try {
      const priorSnap = await getDoc(orderRef);
      if (priorSnap.exists()) {
        priorOrder = { id: priorSnap.id, ...priorSnap.data() } as Order;
      }
    } catch {
      priorOrder = readStoredOrders().find((o) => o.id === orderId) || null;
    }

    const priorStatus = priorOrder?.status;
    const updates: Partial<Order> = {
      status: newStatus,
      updatedAt: new Date().toISOString(),
    };
    if (cancellationReason) {
      updates.cancellationReason = cancellationReason;
    }

    try {
      await updateDoc(orderRef, sanitizeForFirestore(updates));
    } catch (upErr) {
      console.warn('[HUMA Firestore] Update order status deferred to local offline storage:', upErr);
      if (errorService.classify(upErr) === 'QUOTA_ERROR') {
        markQuotaExceeded();
      }
    }

    // Always update local persistent storage so changes reflect immediately
    appendOrUpdateStoredOrder({ ...(priorOrder || {}), id: orderId, ...updates } as Order);

    // Handle analytics, loyalty points, and stock restoration safely without double-processing
    try {
      let order = priorOrder ? ({ ...priorOrder, ...updates } as Order) : null;
      if (!order) {
        const snap = await getDoc(orderRef);
        if (snap.exists()) {
          order = { id: snap.id, ...snap.data() } as Order;
        }
      }

      if (order) {
        const today = (order.createdAt || new Date().toISOString()).substring(0, 10);
        const analyticsDocRef = doc(db, 'analyticsDaily', today);

        if (newStatus === 'COMPLETED' && priorStatus !== 'COMPLETED') {
          await setDoc(analyticsDocRef, { completedOrders: increment(1) }, { merge: true });
          try {
            const settings = await this.getStoreSettings();
            await this.earnPointsForOrder(order, settings);
          } catch (pointErr) {
            console.warn('[HUMA Loyalty] Error awarding points on completion:', pointErr);
          }
        } else if (
          (newStatus === 'CANCELLED' || newStatus === 'REFUNDED') &&
          priorStatus !== 'CANCELLED' &&
          priorStatus !== 'REFUNDED'
        ) {
          await setDoc(analyticsDocRef, { cancelledOrders: increment(1) }, { merge: true });
          await this.restoreStockForCancelledOrder(order);
          try {
            await this.reversePointsForCancelledOrder(order.id, order.orderNumber);
          } catch (revErr) {
            console.warn('[HUMA Loyalty] Error reversing points on cancellation:', revErr);
          }
        }
      }
    } catch (analyticsErr) {
      console.warn('[HUMA] Skipping order status analytics aggregation:', analyticsErr);
    }
  }

  /**
   * Real-time selective order listener for Admin/POS monitor (limited to recent 50 orders)
   * With instant local cached order serving and quota exhaustion resilience
   */
  public static subscribeRecentOrders(callback: (orders: Order[]) => void): Unsubscribe {
    // 1. Instantly deliver local stored orders so UI never remains blank
    const localOrders = readStoredOrders();
    if (localOrders.length > 0) {
      callback(localOrders);
    }

    // 2. If quota limit is currently active, avoid triggering failed listeners
    if (isQuotaExceeded()) {
      console.warn('[HUMA Firestore] Daily read quota currently reached; serving orders from local storage cache.');
      return () => {};
    }

    const colRef = collection(db, 'orders');
    const q = query(colRef, orderBy('createdAt', 'desc'), limit(50));

    return onSnapshot(
      q,
      (snapshot) => {
        const orders = snapshot.docs.map((d) => ({ id: d.id, ...d.data() } as Order));
        persistStoredOrders(orders);
        callback(orders);
      },
      (error) => {
        const classification = errorService.classify(error);
        if (classification === 'QUOTA_ERROR') {
          markQuotaExceeded();
          console.warn(
            '[HUMA Firestore] Daily read quota limit reached during subscribeRecentOrders. Serving from local persistent cache.'
          );
        } else if (classification === 'PERMISSION_ERROR') {
          try {
            handleFirestoreError(error, OperationType.LIST, 'orders');
          } catch (formattedErr) {
            errorService.capture(formattedErr, { action: 'subscribeRecentOrders' });
          }
        } else {
          errorService.capture(error, { action: 'subscribeRecentOrders' });
        }
        // Fall back to stored orders on failure
        const fallback = readStoredOrders();
        if (fallback.length > 0) {
          callback(fallback);
        }
      }
    );
  }

  /* =========================================================================
   * 9. AUDIT LOGGING
   * ========================================================================= */
  public static async logAudit(entry: Omit<AuditLog, 'id' | 'timestamp'>): Promise<void> {
    try {
      const logRef = doc(collection(db, 'auditLogs'));
      const fullLog: AuditLog = {
        ...entry,
        id: logRef.id,
        timestamp: new Date().toISOString(),
      };
      await setDoc(logRef, sanitizeForFirestore(fullLog));
    } catch (err) {
      console.warn('Audit log write error', err);
    }
  }

  public static async getRecentAuditLogs(limitCount = 50): Promise<AuditLog[]> {
    try {
      const q = query(collection(db, 'auditLogs'), orderBy('timestamp', 'desc'), limit(limitCount));
      const snap = await getDocs(q);
      return snap.docs.map((d) => ({ id: d.id, ...d.data() } as AuditLog));
    } catch {
      return [];
    }
  }

  /* =========================================================================
   * 10. DAILY ANALYTICS AGGREGATE
   * ========================================================================= */
  public static async getDailyAnalytics(dateString: string): Promise<DailyAnalytics | null> {
    try {
      const snap = await getDoc(doc(db, 'analyticsDaily', dateString));
      if (snap.exists()) {
        return snap.data() as DailyAnalytics;
      }
      return null;
    } catch {
      return null;
    }
  }

  /* =========================================================================
   * 11. INITIAL SEED DATA INITIALIZER (Auto-Setup)
   * Seeds production-quality products, categories, modifiers & settings if empty
   * ========================================================================= */
  public static async initializeSeedDataIfEmpty(): Promise<void> {
    try {
      // Writing seed data to Firestore requires admin authentication.
      // Skip if unauthenticated to prevent PERMISSION_ERROR.
      if (!auth.currentUser) {
        return;
      }

      const checkSnap = await getDocs(query(collection(db, 'products'), limit(1)));
      if (!checkSnap.empty) {
        return; // Data already initialized
      }

      console.log('[HUMA] Initializing production seed dataset in Firestore...');

      // 1. Settings
      await setDoc(doc(db, 'settings', 'general'), DEFAULT_STORE_SETTINGS, { merge: true });

      // 2. Categories
      const categories: Omit<Category, 'id'>[] = [
        { name: 'Seblak Spesial', slug: 'seblak', sortOrder: 1, isActive: true },
        { name: 'Mie & Bakso Aci', slug: 'mie-baci', sortOrder: 2, isActive: true },
        { name: 'Camilan & Gorengan', slug: 'camilan', sortOrder: 3, isActive: true },
        { name: 'Minuman Segar', slug: 'minuman', sortOrder: 4, isActive: true },
      ];
      const catIds: string[] = [];
      for (const cat of categories) {
        const id = await this.saveCategory(cat);
        catIds.push(id);
      }

      // 3. Modifier Groups
      const levelPedasGroup: Omit<ModifierGroup, 'id'> = {
        name: 'Level Pedas',
        description: 'Tentukan tingkat kepedasan favoritmu',
        isRequired: true,
        minSelection: 1,
        maxSelection: 1,
        isActive: true,
        items: [
          { id: 'p0', name: 'Level 0 (Original Gurih)', price: 0, isActive: true, sortOrder: 1 },
          { id: 'p1', name: 'Level 1 (Pedas Santai)', price: 0, isActive: true, sortOrder: 2 },
          { id: 'p2', name: 'Level 2 (Pedas Sedang)', price: 0, isActive: true, sortOrder: 3 },
          { id: 'p3', name: 'Level 3 (Pedas Nampol)', price: 1000, isActive: true, sortOrder: 4 },
          { id: 'p5', name: 'Level 5 (Pedas Mampus)', price: 2000, isActive: true, sortOrder: 5 },
        ],
      };
      const pedasGroupId = await this.saveModifierGroup(levelPedasGroup);

      const toppingGroup: Omit<ModifierGroup, 'id'> = {
        name: 'Ekstra Topping Lezat',
        description: 'Pilih topping tambahan sesuai selera',
        isRequired: false,
        minSelection: 0,
        maxSelection: 5,
        isActive: true,
        items: [
          { id: 'top-telur', name: 'Telur Ayam Utuh', price: 3500, isActive: true, sortOrder: 1 },
          { id: 'top-sosis', name: 'Sosis Sapi Panggang', price: 2500, isActive: true, sortOrder: 2 },
          { id: 'top-bakso', name: 'Bakso Sapi Urat (2 pcs)', price: 3000, isActive: true, sortOrder: 3 },
          { id: 'top-dumpling', name: 'Dumpling Keju Lumer', price: 3500, isActive: true, sortOrder: 4 },
          { id: 'top-keju', name: 'Keju Mozzarella Melt', price: 4000, isActive: true, sortOrder: 5 },
        ],
      };
      const toppingGroupId = await this.saveModifierGroup(toppingGroup);

      // 4. Products with Wholesale / Tier Pricing
      const products: Omit<Product, 'id'>[] = [
        {
          name: 'Seblak Komplit Spesial HUMA',
          categoryId: catIds[0],
          description: 'Seblak otentik kuah kental rempah kencur dengan telur, kerupuk mawar, sosis, bakso, cuanki, dan mie kuning kenyal.',
          price: 18000,
          costPrice: 10000,
          imageUrl: 'https://images.unsplash.com/photo-1569718212165-3a8278d5f624?auto=format&fit=crop&w=600&q=80',
          isActive: true,
          isAvailable: true,
          isPopular: true,
          wholesaleEnabled: true,
          wholesaleRules: [
            { minQty: 5, maxQty: 9, price: 17000 },
            { minQty: 10, maxQty: 19, price: 16000 },
            { minQty: 20, price: 15000 },
          ],
          modifierGroupIds: [pedasGroupId, toppingGroupId],
          sortOrder: 1,
        },
        {
          name: 'Seblak Original Perum Gina',
          categoryId: catIds[0],
          description: 'Seblak kuah pedas gurih khas Gina, kerupuk bawang, makaroni, sayur sawi segar, dan bumbu rempah pilihan.',
          price: 13000,
          costPrice: 7000,
          imageUrl: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=600&q=80',
          isActive: true,
          isAvailable: true,
          isPopular: true,
          wholesaleEnabled: true,
          wholesaleRules: [
            { minQty: 5, maxQty: 9, price: 12000 },
            { minQty: 10, price: 11000 },
          ],
          modifierGroupIds: [pedasGroupId, toppingGroupId],
          sortOrder: 2,
        },
        {
          name: 'Mie Jebew Super Pedas',
          categoryId: catIds[1],
          description: 'Mie kenyal diaduk dengan chili oil racikan istimewa, kecap asin, taburan ayam cincang gurih, dan pangsit renyah.',
          price: 14000,
          costPrice: 8000,
          imageUrl: 'https://images.unsplash.com/photo-1552611052-33e04de081de?auto=format&fit=crop&w=600&q=80',
          isActive: true,
          isAvailable: true,
          isPopular: true,
          wholesaleEnabled: false,
          modifierGroupIds: [pedasGroupId, toppingGroupId],
          sortOrder: 3,
        },
        {
          name: 'Baso Aci Kuah Jeruk Limau',
          categoryId: catIds[1],
          description: 'Baso aci kenyal isi tetelan, tahu cuanki lidah, sukro cikur garing, dengan kuah kaldu segar beraroma limau asli.',
          price: 15000,
          costPrice: 8500,
          imageUrl: 'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?auto=format&fit=crop&w=600&q=80',
          isActive: true,
          isAvailable: true,
          wholesaleEnabled: true,
          wholesaleRules: [
            { minQty: 5, maxQty: 9, price: 14000 },
            { minQty: 10, price: 13000 },
          ],
          modifierGroupIds: [pedasGroupId, toppingGroupId],
          sortOrder: 4,
        },
        {
          name: 'Ceker Mercon Kuah Nampol',
          categoryId: catIds[2],
          description: 'Ceker empuk lembut dimasak lama dalam balutan sambal mercon merah membakar selera. Cocok untuk cemilan santai.',
          price: 16000,
          costPrice: 9000,
          imageUrl: 'https://images.unsplash.com/photo-1626777552726-4a6b54c97e46?auto=format&fit=crop&w=600&q=80',
          isActive: true,
          isAvailable: true,
          wholesaleEnabled: false,
          modifierGroupIds: [pedasGroupId],
          sortOrder: 5,
        },
        {
          name: 'Es Teh Manis Jumbo Segar',
          categoryId: catIds[3],
          description: 'Teh melati seduh wangi dengan es kristal dan gula murni, ukuran cup jumbo pelepas dahaga.',
          price: 5000,
          costPrice: 1500,
          imageUrl: 'https://images.unsplash.com/photo-1556679343-c7306c1976bc?auto=format&fit=crop&w=600&q=80',
          isActive: true,
          isAvailable: true,
          wholesaleEnabled: false,
          sortOrder: 6,
        },
        {
          name: 'Es Cincau Susu Karamel',
          categoryId: catIds[3],
          description: 'Cincau hitam kenyal dipadu susu creamy dingin dan siraman saus karamel gula aren harum.',
          price: 9000,
          costPrice: 4000,
          imageUrl: 'https://images.unsplash.com/photo-1517256064527-09c73fc73e38?auto=format&fit=crop&w=600&q=80',
          isActive: true,
          isAvailable: true,
          wholesaleEnabled: false,
          sortOrder: 7,
        },
      ];

      for (const prod of products) {
        await this.saveProduct(prod);
      }

      // 5. Delivery Areas
      const deliveryAreas: Omit<DeliveryArea, 'id'>[] = [
        {
          name: 'Perum Gina (Blok A, B, C, D)',
          description: 'Kompleks dalam perumahan Gina — Free Ongkir Antar Sampai Depan Pagar',
          deliveryFee: 0,
          minOrderAmount: 10000,
          estimatedDeliveryMinutes: 15,
          isActive: true,
        },
        {
          name: 'Sekitar Jl. Raya Gina & Sekitarnya (< 2 km)',
          description: 'Radius dekat Perum Gina',
          deliveryFee: 3000,
          minOrderAmount: 15000,
          estimatedDeliveryMinutes: 25,
          isActive: true,
        },
        {
          name: 'Area 2 - 5 km (Kecamatan Sekitar)',
          description: 'Area kecamatan sekitar radius 5km',
          deliveryFee: 6000,
          minOrderAmount: 25000,
          estimatedDeliveryMinutes: 35,
          isActive: true,
        },
      ];
      for (const area of deliveryAreas) {
        await this.saveDeliveryArea(area);
      }

      // 6. Promos
      const promos: Omit<Promo, 'id'>[] = [
        {
          code: 'HUMABERSAHABAT',
          name: 'Diskon Spesial Warga Gina 10%',
          description: 'Diskon 10% untuk jajan bersahabat minimal belanja Rp 25.000',
          type: 'PERCENTAGE',
          value: 10,
          minPurchase: 25000,
          maxDiscount: 5000,
          usedCount: 0,
          isActive: true,
        },
        {
          code: 'GRATISONGKIR',
          name: 'Gratis Ongkir Delivery',
          description: 'Bebas ongkir untuk pesan antar dengan belanja Rp 30.000',
          type: 'FREE_DELIVERY',
          value: 0,
          minPurchase: 30000,
          usedCount: 0,
          isActive: true,
        },
      ];
      for (const promo of promos) {
        await this.savePromo(promo);
      }

      // 7. Banners
      const banners: Omit<Banner, 'id'>[] = [
        {
          title: 'Jajan Dekat Rasa Bersahabat — HUMA Food',
          imageUrl: 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=1200&q=80',
          isActive: true,
          sortOrder: 1,
        },
        {
          title: 'Seblak Kuah Rempah Spesial — Pedas Gurih Nendang',
          imageUrl: 'https://images.unsplash.com/photo-1569718212165-3a8278d5f624?auto=format&fit=crop&w=1200&q=80',
          isActive: true,
          sortOrder: 2,
        },
      ];
      for (const banner of banners) {
        await this.saveBanner(banner);
      }

      // 8. Platform Links (GoFood / ShopeeFood)
      const platforms: Omit<PlatformLink, 'id'>[] = [
        {
          name: 'GoFood',
          url: 'https://gofood.link',
          isActive: true,
        },
        {
          name: 'ShopeeFood',
          url: 'https://shopee.co.id/shopeefood',
          isActive: true,
        },
      ];
      for (const p of platforms) {
        await this.savePlatformLink(p);
      }

      console.log('[HUMA] Production seed dataset initialized successfully!');
    } catch (err) {
      console.warn('[HUMA] Skipping seed data write:', (err as any)?.message || err);
    }
  }

  /* =========================================================================
   * 12. CUSTOMER & LOYALTY POINT SYSTEM (ADMIN ONLY VISIBILITY)
   * ========================================================================= */

  /**
   * Fetch all customers (ordered by updatedAt desc)
   */
  public static async getCustomers(): Promise<Customer[]> {
    try {
      const q = query(collection(db, 'customers'), limit(150));
      const snap = await getDocs(q);

      if (snap.empty) {
        await this.seedInitialCustomers();
        const reSnap = await getDocs(q);
        const list = reSnap.docs.map((d) => ({ id: d.id, ...d.data() } as Customer));
        return list.sort(
          (a, b) =>
            new Date(b.updatedAt || b.createdAt || 0).getTime() -
            new Date(a.updatedAt || a.createdAt || 0).getTime()
        );
      }

      const customers = snap.docs.map((d) => ({ id: d.id, ...d.data() } as Customer));
      return customers.sort(
        (a, b) =>
          new Date(b.updatedAt || b.createdAt || 0).getTime() -
          new Date(a.updatedAt || a.createdAt || 0).getTime()
      );
    } catch (err) {
      console.warn('[HUMA] Handled error in getCustomers:', err);
      return [];
    }
  }

  /**
   * Search customer by phone/WhatsApp number for loyalty points balance check
   */
  public static async getCustomerByPhone(phone: string): Promise<Customer | null> {
    try {
      const cleanDigits = phone.replace(/\D/g, '');
      if (!cleanDigits || cleanDigits.length < 6) return null;

      const rawCustomers = await this.getCustomers();
      const matched = rawCustomers.find((c) => {
        const cDigits = (c.whatsapp || '').replace(/\D/g, '');
        if (!cDigits) return false;
        if (cDigits === cleanDigits) return true;
        const cTrimmed = cDigits.replace(/^0/, '').replace(/^62/, '');
        const qTrimmed = cleanDigits.replace(/^0/, '').replace(/^62/, '');
        return cTrimmed === qTrimmed;
      });

      return matched || null;
    } catch (err) {
      console.warn('[HUMA] Handled error in getCustomerByPhone:', err);
      return null;
    }
  }

  /**
   * Real-time listener for customers
   */
  public static subscribeCustomers(callback: (customers: Customer[]) => void): Unsubscribe {
    const local = readStoredCustomers();
    if (local.length > 0) {
      callback(local);
    }

    if (isQuotaExceeded()) {
      return () => {};
    }

    const colRef = collection(db, 'customers');
    const q = query(colRef, limit(150));

    return onSnapshot(
      q,
      (snapshot) => {
        const customers = snapshot.docs.map((d) => ({ id: d.id, ...d.data() } as Customer));
        customers.sort(
          (a, b) =>
            new Date(b.updatedAt || b.createdAt || 0).getTime() -
            new Date(a.updatedAt || a.createdAt || 0).getTime()
        );
        persistStoredCustomers(customers);
        callback(customers);
      },
      (error) => {
        const classification = errorService.classify(error);
        if (classification === 'QUOTA_ERROR') {
          markQuotaExceeded();
          console.warn('[HUMA Firestore] Read quota reached in subscribeCustomers, using local cache.');
        } else if (classification === 'PERMISSION_ERROR') {
          try {
            handleFirestoreError(error, OperationType.LIST, 'customers');
          } catch (formattedErr) {
            errorService.capture(formattedErr, { action: 'subscribeCustomers' });
          }
        } else {
          errorService.capture(error, { action: 'subscribeCustomers' });
        }
        callback(readStoredCustomers());
      }
    );
  }

  /**
   * Real-time listener for a customer's point ledger
   */
  public static subscribeCustomerPointLedger(
    customerId: string,
    callback: (entries: PointLedgerEntry[]) => void
  ): Unsubscribe {
    if (isQuotaExceeded()) {
      return () => {};
    }

    const colRef = collection(db, 'pointLedger');
    const q = query(colRef, where('customerId', '==', customerId), limit(100));

    return onSnapshot(
      q,
      (snapshot) => {
        const entries = snapshot.docs.map((d) => ({ id: d.id, ...d.data() } as PointLedgerEntry));
        entries.sort(
          (a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime()
        );
        callback(entries);
      },
      (error) => {
        const classification = errorService.classify(error);
        if (classification === 'QUOTA_ERROR') {
          markQuotaExceeded();
          console.warn('[HUMA Firestore] Read quota reached in subscribeCustomerPointLedger.');
        } else if (classification === 'PERMISSION_ERROR') {
          try {
            handleFirestoreError(error, OperationType.LIST, 'pointLedger');
          } catch (formattedErr) {
            errorService.capture(formattedErr, { action: 'subscribeCustomerPointLedger', customerId });
          }
        } else {
          errorService.capture(error, { action: 'subscribeCustomerPointLedger', customerId });
        }
      }
    );
  }

  public static async seedInitialCustomers(): Promise<void> {
    try {
      const now = new Date().toISOString();
      const initialCustomers: Customer[] = [
        {
          id: 'cust_081234567890',
          name: 'Budi Santoso',
          whatsapp: '081234567890',
          address: 'Perum Gina Blok B2 No. 14',
          notes: 'Pelanggan setia seblak level 3 komplit',
          status: 'ACTIVE',
          pointsBalance: 250,
          totalPointsEarned: 350,
          totalSpent: 185000,
          totalOrders: 6,
          createdAt: now,
          updatedAt: now,
        },
        {
          id: 'cust_081987654321',
          name: 'Siti Rahmawati',
          whatsapp: '081987654321',
          address: 'Perum Gina Blok A1 No. 05',
          notes: 'Suka mie jebew & es cincau karamel',
          status: 'ACTIVE',
          pointsBalance: 120,
          totalPointsEarned: 170,
          totalSpent: 95000,
          totalOrders: 3,
          createdAt: now,
          updatedAt: now,
        },
        {
          id: 'cust_085712345678',
          name: 'Ahmad Fauzi',
          whatsapp: '085712345678',
          address: 'Jl. Raya Gina No. 88 (Dekat gapura)',
          notes: 'Langganan kantor / pesanan rame-rame',
          status: 'ACTIVE',
          pointsBalance: 450,
          totalPointsEarned: 600,
          totalSpent: 320000,
          totalOrders: 11,
          createdAt: now,
          updatedAt: now,
        },
      ];

      for (const cust of initialCustomers) {
        await setDoc(doc(db, 'customers', cust.id), cust, { merge: true });
      }
    } catch (e) {
      console.warn('Seed customers skipped:', e);
    }
  }

  /**
   * Get single customer by ID
   */
  public static async getCustomerById(customerId: string): Promise<Customer | null> {
    try {
      const snap = await getDoc(doc(db, 'customers', customerId));
      if (snap.exists()) {
        return { id: snap.id, ...snap.data() } as Customer;
      }
      return null;
    } catch (err) {
      errorService.capture(err, { action: 'getCustomerById', customerId });
      return null;
    }
  }

  /**
   * Find customer by WhatsApp phone number
   */
  public static async findCustomerByWhatsapp(whatsapp: string): Promise<Customer | null> {
    const cleanPhone = whatsapp.replace(/[^0-9]/g, '');
    if (!cleanPhone) return null;

    try {
      const q = query(collection(db, 'customers'), where('whatsapp', '==', cleanPhone), limit(1));
      const snap = await getDocs(q);
      if (!snap.empty) {
        const d = snap.docs[0];
        return { id: d.id, ...d.data() } as Customer;
      }
      return null;
    } catch (err) {
      errorService.capture(err, { action: 'findCustomerByWhatsapp', whatsapp });
      return null;
    }
  }

  /**
   * Create or update customer record
   */
  public static async saveCustomer(customer: Partial<Customer>): Promise<Customer> {
    const now = new Date().toISOString();
    const cleanPhone = (customer.whatsapp || '').replace(/[^0-9]/g, '');

    const customerId = customer.id || (cleanPhone ? `cust_${cleanPhone}` : doc(collection(db, 'customers')).id);
    const docRef = doc(db, 'customers', customerId);

    const existing = await getDoc(docRef);
    let fullCustomer: Customer;

    if (existing.exists()) {
      const current = existing.data() as Customer;
      fullCustomer = {
        ...current,
        name: (customer.name || current.name).trim(),
        whatsapp: cleanPhone || current.whatsapp,
        address: customer.address !== undefined ? customer.address.trim() : current.address,
        notes: customer.notes !== undefined ? customer.notes.trim() : current.notes,
        status: customer.status || current.status || 'ACTIVE',
        updatedAt: now,
      };
    } else {
      fullCustomer = {
        id: customerId,
        name: (customer.name || 'Pelanggan HUMA').trim(),
        whatsapp: cleanPhone,
        address: customer.address?.trim() || '',
        notes: customer.notes?.trim() || '',
        status: customer.status || 'ACTIVE',
        totalSpent: customer.totalSpent || 0,
        totalOrders: customer.totalOrders || 0,
        pointsBalance: customer.pointsBalance || 0,
        totalPointsEarned: customer.totalPointsEarned || 0,
        createdAt: now,
        updatedAt: now,
      };
    }

    await setDoc(docRef, sanitizeForFirestore(fullCustomer), { merge: true });
    return fullCustomer;
  }

  /**
   * Delete or deactivate customer
   */
  public static async deleteCustomer(customerId: string): Promise<void> {
    const docRef = doc(db, 'customers', customerId);
    await updateDoc(docRef, { status: 'INACTIVE', updatedAt: new Date().toISOString() });
  }

  /**
   * Fetch point ledger history (optionally filtered by customerId)
   */
  public static async getPointLedger(customerId?: string, limitCount = 100): Promise<PointLedgerEntry[]> {
    try {
      const colRef = collection(db, 'pointLedger');
      const q = customerId
        ? query(colRef, where('customerId', '==', customerId), limit(limitCount))
        : query(colRef, limit(limitCount));

      const snap = await getDocs(q);
      const list = snap.docs.map((d) => ({ id: d.id, ...d.data() } as PointLedgerEntry));
      return list.sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime());
    } catch (err) {
      console.warn('[HUMA] Handled error in getPointLedger:', err);
      return [];
    }
  }

  /**
   * Reward Catalog CRUD
   */
  public static async getRewards(onlyActive = false): Promise<RewardItem[]> {
    try {
      const colRef = collection(db, 'rewards');
      const snap = await getDocs(query(colRef, limit(100)));

      if (snap.empty) {
        await this.seedInitialRewards();
        const reSnap = await getDocs(query(colRef, limit(100)));
        let list = reSnap.docs.map((d) => ({ id: d.id, ...d.data() } as RewardItem));
        if (onlyActive) {
          list = list.filter((r) => r.isActive !== false);
        }
        return list.sort((a, b) => (a.pointsCost || 0) - (b.pointsCost || 0));
      }

      let list = snap.docs.map((d) => ({ id: d.id, ...d.data() } as RewardItem));
      if (onlyActive) {
        list = list.filter((r) => r.isActive !== false);
      }
      return list.sort((a, b) => (a.pointsCost || 0) - (b.pointsCost || 0));
    } catch (err) {
      console.warn('[HUMA] Handled error in getRewards:', err);
      return [];
    }
  }

  public static async seedInitialRewards(): Promise<void> {
    try {
      const now = new Date().toISOString();
      const initialRewards: RewardItem[] = [
        {
          id: 'reward_es_teh',
          name: 'Es Teh Manis Jumbo Gratis',
          type: 'PRODUCT',
          pointsCost: 50,
          productName: 'Es Teh Manis Jumbo Segar',
          description: 'Tukarkan 50 poin loyalitas untuk 1 cup Es Teh Manis Jumbo Segar.',
          stock: 99,
          isActive: true,
          redeemCount: 14,
          createdAt: now,
        },
        {
          id: 'reward_diskon_5k',
          name: 'Voucher Potongan Rp 5.000',
          type: 'DISCOUNT',
          pointsCost: 100,
          discountValue: 5000,
          description: 'Potongan harga langsung Rp 5.000 untuk transaksi apa saja.',
          stock: 50,
          isActive: true,
          redeemCount: 28,
          createdAt: now,
        },
        {
          id: 'reward_topping_dumpling',
          name: 'Free Topping Dumpling Keju',
          type: 'PRODUCT',
          pointsCost: 75,
          productName: 'Dumpling Keju Lumer',
          description: 'Gratis 1 porsi topping Dumpling Keju Lumer pada seblak Anda.',
          stock: 40,
          isActive: true,
          redeemCount: 9,
          createdAt: now,
        },
        {
          id: 'reward_diskon_10k',
          name: 'Voucher Potongan Rp 10.000',
          type: 'DISCOUNT',
          pointsCost: 200,
          discountValue: 10000,
          description: 'Potongan harga langsung Rp 10.000 hemat bersahabat.',
          stock: 30,
          isActive: true,
          redeemCount: 12,
          createdAt: now,
        },
      ];

      for (const reward of initialRewards) {
        await setDoc(doc(db, 'rewards', reward.id), reward, { merge: true });
      }
    } catch (e) {
      console.warn('Seed rewards skipped:', e);
    }
  }

  public static async saveReward(reward: Partial<RewardItem>): Promise<void> {
    const rewardId = reward.id || doc(collection(db, 'rewards')).id;
    const docRef = doc(db, 'rewards', rewardId);

    const fullReward: RewardItem = {
      id: rewardId,
      name: (reward.name || '').trim(),
      type: reward.type || 'PRODUCT',
      pointsCost: Number(reward.pointsCost) || 100,
      discountValue: reward.discountValue ? Number(reward.discountValue) : undefined,
      productId: reward.productId || undefined,
      productName: reward.productName || undefined,
      description: reward.description?.trim() || '',
      stock: reward.stock !== undefined ? Number(reward.stock) : undefined,
      isActive: reward.isActive !== false,
      validUntil: reward.validUntil || undefined,
      redeemCount: reward.redeemCount || 0,
      createdAt: reward.createdAt || new Date().toISOString(),
    };

    await setDoc(docRef, sanitizeForFirestore(fullReward), { merge: true });
  }

  public static async deleteReward(rewardId: string): Promise<void> {
    await deleteDoc(doc(db, 'rewards', rewardId));
  }

  /**
   * Fetch point redemptions history
   */
  public static async getPointRedemptions(customerId?: string, limitCount = 50): Promise<PointRedemption[]> {
    try {
      const colRef = collection(db, 'pointRedemptions');
      const q = customerId
        ? query(colRef, where('customerId', '==', customerId), limit(limitCount))
        : query(colRef, limit(limitCount));

      const snap = await getDocs(q);
      const list = snap.docs.map((d) => ({ id: d.id, ...d.data() } as PointRedemption));
      return list.sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime());
    } catch (err) {
      console.warn('[HUMA] Handled error in getPointRedemptions:', err);
      return [];
    }
  }

  /**
   * Award loyalty points for a completed order (Atomic & Idempotent)
   */
  public static async earnPointsForOrder(order: Order, settings: StoreSettings | null): Promise<number> {
    if (!settings || settings.isPointsEnabled === false) return 0;

    const rawPhone = order.customer?.whatsapp || '';
    const cleanPhone = rawPhone.replace(/[^0-9]/g, '');
    const customerName = (order.customer?.name || '').trim();

    // Points require a valid WhatsApp phone identifier to prevent anonymous duplicate customers
    if (cleanPhone.length < 6) return 0;

    const rate = settings.pointsPerRupiah || 10000;
    const minOrder = settings.minOrderForPoints || 10000;

    if (order.subtotal < minOrder) return 0;

    let points = settings.pointsRounding === 'ROUND'
      ? Math.round(order.subtotal / rate)
      : Math.floor(order.subtotal / rate);

    if (settings.maxPointsPerOrder && points > settings.maxPointsPerOrder) {
      points = settings.maxPointsPerOrder;
    }

    if (points <= 0) return 0;

    try {
      // 1. Idempotency check: verify points have not already been awarded for this order
      const existingLedgerQuery = query(
        collection(db, 'pointLedger'),
        where('orderId', '==', order.id),
        where('type', '==', 'EARN'),
        limit(1)
      );
      const existingSnap = await getDocs(existingLedgerQuery);
      if (!existingSnap.empty) {
        console.log(`[HUMA Loyalty] Points already awarded for order #${order.orderNumber}`);
        return 0;
      }

      // 2. Find or initialize customer (start totals at 0 because txn increments them atomically)
      let customer = await this.findCustomerByWhatsapp(cleanPhone);

      if (!customer) {
        customer = await this.saveCustomer({
          name: customerName || 'Pelanggan HUMA',
          whatsapp: cleanPhone,
          address: order.customer?.address || '',
          totalSpent: 0,
          totalOrders: 0,
          pointsBalance: 0,
          totalPointsEarned: 0,
        });
      }

      const customerRef = doc(db, 'customers', customer.id);
      const ledgerRef = doc(collection(db, 'pointLedger'));
      const now = new Date().toISOString();

      await runTransaction(db, async (txn) => {
        const custDoc = await txn.get(customerRef);
        const currentBalance = custDoc.exists() ? (custDoc.data()?.pointsBalance || 0) : 0;
        const currentTotalSpent = custDoc.exists() ? (custDoc.data()?.totalSpent || 0) : 0;
        const currentTotalOrders = custDoc.exists() ? (custDoc.data()?.totalOrders || 0) : 0;
        const currentTotalEarned = custDoc.exists() ? (custDoc.data()?.totalPointsEarned || 0) : 0;

        const newBalance = currentBalance + points;

        txn.update(customerRef, {
          pointsBalance: newBalance,
          totalPointsEarned: currentTotalEarned + points,
          totalSpent: currentTotalSpent + order.total,
          totalOrders: currentTotalOrders + 1,
          updatedAt: now,
        });

        const ledgerEntry: PointLedgerEntry = {
          id: ledgerRef.id,
          customerId: customer!.id,
          customerName: customerName || customer!.name,
          type: 'EARN',
          amount: points,
          balanceBefore: currentBalance,
          balanceAfter: newBalance,
          source: 'ORDER',
          orderId: order.id,
          note: `Poin dari transaksi pesanan #${order.orderNumber} (Rp ${order.subtotal.toLocaleString('id-ID')})`,
          createdAt: now,
          createdBy: 'SYSTEM',
        };

        txn.set(ledgerRef, sanitizeForFirestore(ledgerEntry));
      });

      console.log(`[HUMA Loyalty] Awarded ${points} points to ${customer.name} for order #${order.orderNumber}`);
      return points;
    } catch (err) {
      errorService.capture(err, { action: 'earnPointsForOrder', orderId: order.id });
      return 0;
    }
  }

  /**
   * Reverse points if an order is cancelled/refunded
   */
  public static async reversePointsForCancelledOrder(orderId: string, orderNumber: string): Promise<void> {
    try {
      // Find the EARN entry
      const earnQuery = query(
        collection(db, 'pointLedger'),
        where('orderId', '==', orderId),
        where('type', '==', 'EARN'),
        limit(1)
      );
      const earnSnap = await getDocs(earnQuery);
      if (earnSnap.empty) return;

      const earnEntry = earnSnap.docs[0].data() as PointLedgerEntry;
      const pointsToReverse = earnEntry.amount;

      // Check if already reversed
      const reversalQuery = query(
        collection(db, 'pointLedger'),
        where('orderId', '==', orderId),
        where('type', '==', 'REVERSAL'),
        limit(1)
      );
      const revSnap = await getDocs(reversalQuery);
      if (!revSnap.empty) return; // Already reversed

      const customerRef = doc(db, 'customers', earnEntry.customerId);
      const ledgerRef = doc(collection(db, 'pointLedger'));
      const now = new Date().toISOString();

      await runTransaction(db, async (txn) => {
        const custDoc = await txn.get(customerRef);
        if (!custDoc.exists()) return;

        const currentBalance = custDoc.data()?.pointsBalance || 0;
        const newBalance = Math.max(0, currentBalance - pointsToReverse);

        txn.update(customerRef, {
          pointsBalance: newBalance,
          updatedAt: now,
        });

        const reversalEntry: PointLedgerEntry = {
          id: ledgerRef.id,
          customerId: earnEntry.customerId,
          customerName: earnEntry.customerName,
          type: 'REVERSAL',
          amount: -pointsToReverse,
          balanceBefore: currentBalance,
          balanceAfter: newBalance,
          source: 'ORDER_CANCELLED',
          orderId,
          note: `Pembatalan ${pointsToReverse} poin dari pesanan #${orderNumber} yang dibatalkan`,
          createdAt: now,
          createdBy: 'SYSTEM',
        };

        txn.set(ledgerRef, sanitizeForFirestore(reversalEntry));
      });
    } catch (err) {
      errorService.capture(err, { action: 'reversePointsForCancelledOrder', orderId });
    }
  }

  /**
   * Redeem points for discount (Potongan Harga)
   */
  public static async redeemPointsDiscount(params: {
    customerId: string;
    pointsToRedeem: number;
    discountValue: number;
    adminId: string;
    adminName: string;
    orderId?: string;
  }): Promise<PointRedemption> {
    const { customerId, pointsToRedeem, discountValue, adminId, adminName, orderId } = params;

    if (pointsToRedeem <= 0) {
      throw new Error('Jumlah poin yang ditukarkan harus lebih dari 0.');
    }

    const customerRef = doc(db, 'customers', customerId);
    const ledgerRef = doc(collection(db, 'pointLedger'));
    const redemptionRef = doc(collection(db, 'pointRedemptions'));
    const now = new Date().toISOString();

    let redemptionResult: PointRedemption;

    await runTransaction(db, async (txn) => {
      const custDoc = await txn.get(customerRef);
      if (!custDoc.exists()) {
        throw new Error('Data pelanggan tidak ditemukan.');
      }

      const custData = custDoc.data() as Customer;
      if (custData.status === 'INACTIVE') {
        throw new Error('Pelanggan berstatus tidak aktif.');
      }

      if ((custData.pointsBalance || 0) < pointsToRedeem) {
        throw new Error(`Saldo poin tidak mencukupi. Saldo saat ini: ${custData.pointsBalance || 0} poin.`);
      }

      const currentBalance = custData.pointsBalance || 0;
      const newBalance = currentBalance - pointsToRedeem;

      txn.update(customerRef, {
        pointsBalance: newBalance,
        updatedAt: now,
      });

      const ledgerEntry: PointLedgerEntry = {
        id: ledgerRef.id,
        customerId,
        customerName: custData.name,
        type: 'REDEEM',
        amount: -pointsToRedeem,
        balanceBefore: currentBalance,
        balanceAfter: newBalance,
        source: 'REDEEM_DISCOUNT',
        orderId,
        note: `Tukar ${pointsToRedeem} poin untuk potongan harga Rp ${discountValue.toLocaleString('id-ID')}`,
        createdAt: now,
        createdBy: adminId || 'ADMIN',
      };

      txn.set(ledgerRef, sanitizeForFirestore(ledgerEntry));

      redemptionResult = {
        id: redemptionRef.id,
        customerId,
        customerName: custData.name,
        rewardId: 'DISCOUNT_REWARD',
        rewardName: `Potongan Belanja Rp ${discountValue.toLocaleString('id-ID')}`,
        type: 'DISCOUNT',
        pointsSpent: pointsToRedeem,
        discountAmount: discountValue,
        orderId,
        createdAt: now,
        createdBy: adminName || 'Admin',
        status: 'COMPLETED',
      };

      txn.set(redemptionRef, sanitizeForFirestore(redemptionResult));
    });

    return redemptionResult!;
  }

  /**
   * Redeem points for a free product reward
   */
  public static async redeemPointsProduct(params: {
    customerId: string;
    rewardId: string;
    adminId: string;
    adminName: string;
    orderId?: string;
  }): Promise<PointRedemption> {
    const { customerId, rewardId, adminId, adminName, orderId } = params;

    const customerRef = doc(db, 'customers', customerId);
    const rewardRef = doc(db, 'rewards', rewardId);
    const ledgerRef = doc(collection(db, 'pointLedger'));
    const redemptionRef = doc(collection(db, 'pointRedemptions'));
    const now = new Date().toISOString();

    let redemptionResult: PointRedemption;

    await runTransaction(db, async (txn) => {
      const custDoc = await txn.get(customerRef);
      if (!custDoc.exists()) {
        throw new Error('Data pelanggan tidak ditemukan.');
      }
      const custData = custDoc.data() as Customer;
      if (custData.status === 'INACTIVE') {
        throw new Error('Pelanggan berstatus tidak aktif.');
      }

      const rewardDoc = await txn.get(rewardRef);
      if (!rewardDoc.exists()) {
        throw new Error('Reward tidak ditemukan.');
      }
      const reward = rewardDoc.data() as RewardItem;
      if (!reward.isActive) {
        throw new Error('Reward ini sedang tidak aktif.');
      }
      if (reward.validUntil && new Date(reward.validUntil) < new Date()) {
        throw new Error('Masa berlaku reward telah berakhir.');
      }
      if (reward.stock !== undefined && reward.stock <= 0) {
        throw new Error('Stok kuota reward telah habis.');
      }

      if ((custData.pointsBalance || 0) < reward.pointsCost) {
        throw new Error(`Poin tidak cukup. Dibutuhkan ${reward.pointsCost} poin, saldo: ${custData.pointsBalance || 0} poin.`);
      }

      const currentBalance = custData.pointsBalance || 0;
      const newBalance = currentBalance - reward.pointsCost;

      txn.update(customerRef, {
        pointsBalance: newBalance,
        updatedAt: now,
      });

      // Decrement reward stock if tracked
      const rewardUpdates: Record<string, any> = {
        redeemCount: (reward.redeemCount || 0) + 1,
      };
      if (reward.stock !== undefined) {
        rewardUpdates.stock = Math.max(0, reward.stock - 1);
      }
      txn.update(rewardRef, rewardUpdates);

      const ledgerEntry: PointLedgerEntry = {
        id: ledgerRef.id,
        customerId,
        customerName: custData.name,
        type: 'REDEEM',
        amount: -reward.pointsCost,
        balanceBefore: currentBalance,
        balanceAfter: newBalance,
        source: 'REDEEM_PRODUCT',
        rewardId: reward.id,
        rewardName: reward.name,
        orderId,
        note: `Tukar ${reward.pointsCost} poin untuk reward ${reward.name}`,
        createdAt: now,
        createdBy: adminId || 'ADMIN',
      };
      txn.set(ledgerRef, sanitizeForFirestore(ledgerEntry));

      redemptionResult = {
        id: redemptionRef.id,
        customerId,
        customerName: custData.name,
        rewardId: reward.id,
        rewardName: reward.name,
        type: reward.type,
        pointsSpent: reward.pointsCost,
        productId: reward.productId,
        productName: reward.productName,
        orderId,
        createdAt: now,
        createdBy: adminName || 'Admin',
        status: 'COMPLETED',
      };
      txn.set(redemptionRef, sanitizeForFirestore(redemptionResult));
    });

    return redemptionResult!;
  }

  /**
   * Instant Reward Redemption by customer (Self-Service with WhatsApp Phone Number)
   * Connects to customer points balance and processes atomic point deduction
   */
  public static async redeemInstantReward(params: {
    customerPhone: string;
    customerName?: string;
    rewardId: string;
  }): Promise<{
    redemption: PointRedemption;
    customer: Customer;
    reward: RewardItem;
  }> {
    const { customerPhone, customerName, rewardId } = params;
    const cleanDigits = customerPhone.replace(/\D/g, '');
    if (!cleanDigits || cleanDigits.length < 6) {
      throw new Error('Nomor WhatsApp tidak valid. Masukkan minimal 6 digit nomor.');
    }

    // 1. Locate customer by phone
    let customer = await this.getCustomerByPhone(customerPhone);
    if (!customer) {
      customer = await this.findCustomerByWhatsapp(cleanDigits);
    }

    if (!customer) {
      throw new Error(`Nomor ${customerPhone} belum terdaftar atau belum memiliki saldo poin. Kumpulkan poin dengan berbelanja terlebih dahulu!`);
    }

    if (customer.status === 'INACTIVE') {
      throw new Error('Akun pelanggan berstatus nonaktif.');
    }

    // 2. Fetch reward
    const rewardRef = doc(db, 'rewards', rewardId);
    const rewardSnap = await getDoc(rewardRef);
    if (!rewardSnap.exists()) {
      throw new Error('Hadiah tidak ditemukan di katalog.');
    }
    const reward = { id: rewardSnap.id, ...rewardSnap.data() } as RewardItem;
    if (!reward.isActive) {
      throw new Error('Hadiah ini sedang tidak aktif.');
    }
    if (reward.validUntil && new Date(reward.validUntil) < new Date()) {
      throw new Error('Masa berlaku hadiah telah berakhir.');
    }
    if (reward.stock !== undefined && reward.stock <= 0) {
      throw new Error('Kuota stok hadiah ini telah habis.');
    }

    if ((customer.pointsBalance || 0) < reward.pointsCost) {
      throw new Error(
        `Saldo poin Anda (${customer.pointsBalance || 0} poin) tidak mencukupi untuk menukarkan hadiah ini (${reward.pointsCost} poin).`
      );
    }

    // 3. Generate unique redemption code (e.g. RDM-XXXXXX)
    const randomSuffix = Math.floor(100000 + Math.random() * 900000);
    const redemptionCode = `RDM-${randomSuffix}`;
    const redemptionRef = doc(collection(db, 'pointRedemptions'));
    const customerRef = doc(db, 'customers', customer.id);
    const ledgerRef = doc(collection(db, 'pointLedger'));
    const now = new Date().toISOString();

    let redemptionResult: PointRedemption;
    let updatedCustomer: Customer;

    await runTransaction(db, async (txn) => {
      const custDoc = await txn.get(customerRef);
      if (!custDoc.exists()) {
        throw new Error('Data pelanggan tidak ditemukan.');
      }
      const custData = custDoc.data() as Customer;
      const currentBalance = custData.pointsBalance || 0;
      if (currentBalance < reward.pointsCost) {
        throw new Error(`Saldo poin tidak mencukupi saat proses transaksi (${currentBalance} poin).`);
      }

      const newBalance = currentBalance - reward.pointsCost;

      txn.update(customerRef, {
        pointsBalance: newBalance,
        updatedAt: now,
      });

      // Decrement reward stock if tracked
      const rewardUpdates: Record<string, any> = {
        redeemCount: (reward.redeemCount || 0) + 1,
      };
      if (reward.stock !== undefined) {
        rewardUpdates.stock = Math.max(0, reward.stock - 1);
      }
      txn.update(rewardRef, rewardUpdates);

      // Point ledger entry
      const ledgerEntry: PointLedgerEntry = {
        id: ledgerRef.id,
        customerId: customer.id,
        customerName: custData.name || customerName || 'Pelanggan HUMA',
        type: 'REDEEM',
        amount: -reward.pointsCost,
        balanceBefore: currentBalance,
        balanceAfter: newBalance,
        source: 'INSTANT_REDEEM',
        rewardId: reward.id,
        rewardName: reward.name,
        note: `Redem Instan [${redemptionCode}] untuk "${reward.name}"`,
        createdAt: now,
        createdBy: 'CUSTOMER_SELF_SERVICE',
      };
      txn.set(ledgerRef, sanitizeForFirestore(ledgerEntry));

      // Redemption record
      redemptionResult = {
        id: redemptionRef.id,
        redemptionCode,
        customerId: customer.id,
        customerName: custData.name || customerName || 'Pelanggan HUMA',
        customerPhone: custData.whatsapp || cleanDigits,
        rewardId: reward.id,
        rewardName: reward.name,
        type: reward.type,
        pointsSpent: reward.pointsCost,
        productId: reward.productId,
        productName: reward.productName,
        discountAmount: reward.discountValue,
        pointsBalanceAfter: newBalance,
        createdAt: now,
        createdBy: 'CUSTOMER_INSTANT',
        status: 'COMPLETED',
      };
      txn.set(redemptionRef, sanitizeForFirestore(redemptionResult));

      updatedCustomer = {
        ...custData,
        pointsBalance: newBalance,
        updatedAt: now,
      };
    });

    return {
      redemption: redemptionResult!,
      customer: updatedCustomer!,
      reward,
    };
  }

  /**
   * Manual point adjustment by Admin (Audited with reason & admin identity)
   */
  public static async manualAdjustPoints(params: {
    customerId: string;
    amount: number;
    reason: string;
    adminId: string;
    adminName: string;
  }): Promise<void> {
    const { customerId, amount, reason, adminId, adminName } = params;
    if (amount === 0) {
      throw new Error('Jumlah perubahan poin tidak boleh 0.');
    }
    if (!reason.trim()) {
      throw new Error('Alasan penyesuaian poin wajib diisi.');
    }

    const customerRef = doc(db, 'customers', customerId);
    const ledgerRef = doc(collection(db, 'pointLedger'));
    const now = new Date().toISOString();

    await runTransaction(db, async (txn) => {
      const custDoc = await txn.get(customerRef);
      if (!custDoc.exists()) {
        throw new Error('Pelanggan tidak ditemukan.');
      }
      const cust = custDoc.data() as Customer;
      const currentBalance = cust.pointsBalance || 0;
      const newBalance = currentBalance + amount;

      if (newBalance < 0) {
        throw new Error(`Pengurangan melebihi saldo poin. Saldo saat ini: ${currentBalance} poin.`);
      }

      txn.update(customerRef, {
        pointsBalance: newBalance,
        updatedAt: now,
      });

      const ledgerEntry: PointLedgerEntry = {
        id: ledgerRef.id,
        customerId,
        customerName: cust.name,
        type: 'ADJUSTMENT',
        amount,
        balanceBefore: currentBalance,
        balanceAfter: newBalance,
        source: 'ADMIN_MANUAL',
        note: `Penyesuaian manual oleh ${adminName}: ${reason.trim()}`,
        createdAt: now,
        createdBy: adminId || 'ADMIN',
      };

      txn.set(ledgerRef, sanitizeForFirestore(ledgerEntry));
    });
  }

  /**
   * Bulk create products efficiently with anti-duplicate validation
   */
  public static async bulkCreateProducts(
    productList: Array<Omit<Product, 'id'>>
  ): Promise<{ insertedCount: number; skippedDuplicatesCount: number; duplicateNames: string[] }> {
    if (!productList || productList.length === 0) {
      return { insertedCount: 0, skippedDuplicatesCount: 0, duplicateNames: [] };
    }

    // Get current products to check against existing catalog
    const existingProducts = await this.getProducts(true);
    const existingNames = new Set<string>();
    const existingSkus = new Set<string>();

    for (const p of existingProducts) {
      const norm = p.normalizedName || normalizeProductName(p.name);
      if (norm) existingNames.add(norm);
      if (p.sku) existingSkus.add(normalizeSku(p.sku));
    }

    const seenInBatchNames = new Set<string>();
    const seenInBatchSkus = new Set<string>();

    const validToInsert: Product[] = [];
    const duplicateNames: string[] = [];

    const now = new Date().toISOString();

    for (let index = 0; index < productList.length; index++) {
      const prod = productList[index];
      const rawName = prod.name || '';
      const normName = normalizeProductName(rawName);
      const normSku = normalizeSku(prod.sku);

      if (!normName) {
        continue; // Skip invalid row
      }

      // Check if duplicate with existing database OR within this batch
      if (existingNames.has(normName) || seenInBatchNames.has(normName)) {
        duplicateNames.push(rawName.trim());
        continue;
      }

      if (normSku && (existingSkus.has(normSku) || seenInBatchSkus.has(normSku))) {
        duplicateNames.push(`${rawName.trim()} (SKU: ${normSku})`);
        continue;
      }

      seenInBatchNames.add(normName);
      if (normSku) seenInBatchSkus.add(normSku);

      const colRef = collection(db, 'products');
      const docRef = doc(colRef);

      const productData: Product = {
        ...prod,
        id: docRef.id,
        name: rawName.trim(),
        normalizedName: normName,
        sku: normSku || undefined,
        createdAt: prod.createdAt || now,
        updatedAt: now,
        sortOrder: prod.sortOrder ?? (100 + index),
        isDuplicate: false,
      };

      validToInsert.push(productData);
    }

    let totalInserted = 0;
    // Batch limit: 200 operations per batch (saving product + registry entry)
    const BATCH_SIZE = 200;
    for (let i = 0; i < validToInsert.length; i += BATCH_SIZE) {
      const chunk = validToInsert.slice(i, i + BATCH_SIZE);
      const batch = writeBatch(db);

      chunk.forEach((p) => {
        const prodDocRef = doc(db, 'products', p.id);
        batch.set(prodDocRef, sanitizeForFirestore(p));

        // Also register in product_names collection
        if (p.normalizedName) {
          const nameDocRef = doc(db, 'product_names', getSafeRegistryDocId('name', p.normalizedName));
          batch.set(nameDocRef, {
            productId: p.id,
            name: p.name,
            normalizedName: p.normalizedName,
            updatedAt: now,
          });
        }

        // Also register in product_skus collection if SKU exists
        if (p.sku) {
          const skuDocRef = doc(db, 'product_skus', getSafeRegistryDocId('sku', p.sku));
          batch.set(skuDocRef, {
            productId: p.id,
            sku: p.sku,
            updatedAt: now,
          });
        }
      });

      await batch.commit();
      totalInserted += chunk.length;
    }

    // Invalidate products cache
    cache.products = null;
    cache.lastFetched = 0;
    persistCatalog(cache);

    return {
      insertedCount: totalInserted,
      skippedDuplicatesCount: duplicateNames.length,
      duplicateNames,
    };
  }
}
```

---

## 6. Common & Auth UI Components (Dark Obsidian)

### File: `src/components/common/ErrorBoundary.tsx`
```tsx
import React, { Component, ErrorInfo, ReactNode } from 'react';
import { errorService } from '../../services/errorService';
import { AlertTriangle, RefreshCw, Home } from 'lucide-react';

interface Props {
  children: ReactNode;
  fallbackTitle?: string;
}

interface State {
  hasError: boolean;
  error: Error | null;
  errorId: string;
}

export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = {
      hasError: false,
      error: null,
      errorId: '',
    };
  }

  public static getDerivedStateFromError(error: Error): State {
    const errorId = 'ERR-' + Date.now().toString(36).toUpperCase();
    return { hasError: true, error, errorId };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    errorService.capture(error, {
      componentStack: errorInfo.componentStack,
      location: window.location.href,
    });
    console.error('[HUMA Global Error Boundary Caught]:', error, errorInfo);
  }

  private handleReset = () => {
    this.setState({ hasError: false, error: null, errorId: '' });
    window.location.href = '/';
  };

  private handleReload = () => {
    window.location.reload();
  };

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#0A0A0C] text-[#F5F5F7] flex items-center justify-center p-4">
          <div className="bg-[#141418] rounded-3xl p-6 sm:p-8 max-w-md w-full shadow-2xl border border-white/10 text-center space-y-4 animate-in fade-in">
            <div className="w-16 h-16 bg-rose-500/15 text-rose-400 rounded-2xl flex items-center justify-center mx-auto border border-rose-500/25 shadow-xs">
              <AlertTriangle className="w-8 h-8" />
            </div>

            <div className="space-y-1">
              <h2 className="font-heading font-extrabold text-lg sm:text-xl text-[#F5F5F7]">
                {this.props.fallbackTitle || 'Terjadi Kendala Sementara'}
              </h2>
              <p className="text-xs text-[#9A9AA6] leading-relaxed">
                Aplikasi mengalami kendala teknis yang telah diamankan. Jangan khawatir, data dan pesanan Anda tetap tersimpan dengan aman.
              </p>
            </div>

            {this.state.errorId && (
              <div className="p-2.5 bg-[#1C1C22] rounded-xl border border-white/10 text-[11px] text-[#9A9AA6] font-mono">
                Kode Referensi: {this.state.errorId}
              </div>
            )}

            <div className="grid grid-cols-2 gap-2 pt-2">
              <button
                type="button"
                onClick={this.handleReload}
                className="py-2.5 px-3 rounded-xl bg-[#1C1C22] hover:bg-[#25252E] border border-white/10 text-[#F5F5F7] font-bold text-xs flex items-center justify-center gap-1.5 transition-all cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Muat Ulang</span>
              </button>

              <button
                type="button"
                onClick={this.handleReset}
                className="clay-button-primary py-2.5 px-3 text-xs font-bold flex items-center justify-center gap-1.5 shadow-md cursor-pointer"
              >
                <Home className="w-3.5 h-3.5" />
                <span>Ke Beranda</span>
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
```

### File: `src/components/common/Modal.tsx`
```tsx
import React, { useEffect } from 'react';
import { X } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  subtitle?: string;
  children: React.ReactNode;
  maxWidth?: string;
  className?: string;
  bodyClassName?: string;
  floating?: boolean;
  zIndexClass?: string;
}

export const Modal: React.FC<ModalProps> = ({
  isOpen,
  onClose,
  title,
  subtitle,
  children,
  maxWidth = 'max-w-lg',
  className = '',
  bodyClassName = '',
  floating = false,
  zIndexClass = 'z-50',
}) => {
  const shouldReduceMotion = useReducedMotion();

  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
      const handleKeyDown = (e: KeyboardEvent) => {
        if (e.key === 'Escape') {
          onClose();
        }
      };
      window.addEventListener('keydown', handleKeyDown);
      return () => {
        document.body.style.overflow = '';
        window.removeEventListener('keydown', handleKeyDown);
      };
    } else {
      document.body.style.overflow = '';
    }
  }, [isOpen, onClose]);

  return (
    <AnimatePresence>
      {isOpen && (
        <div className={`fixed inset-0 ${zIndexClass} flex items-end sm:items-center justify-center p-0 sm:p-4 overflow-hidden`}>
          {/* Backdrop */}
          <motion.div
            key="modal-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22, ease: 'easeOut' }}
            className="fixed inset-0 bg-black/65 backdrop-blur-xs"
            onClick={onClose}
            aria-hidden="true"
          />

          {/* Modal / Bottom Sheet Entrance Shell */}
          <motion.div
            key="modal-dialog-shell"
            initial={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 38, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 28, scale: 0.96 }}
            transition={{ type: 'spring', stiffness: 330, damping: 28, mass: 0.85 }}
            className={`relative w-full ${maxWidth} z-10`}
          >
            {/* Optional Smooth Floating Layer */}
            <div className={floating && !shouldReduceMotion ? 'smooth-float-panel' : undefined}>
              <div
                className={`relative w-full bg-[#141418] text-[#F5F5F7] border border-white/10 rounded-t-3xl sm:rounded-3xl shadow-2xl max-h-[92vh] flex flex-col overflow-hidden ${className}`}
                role="dialog"
                aria-modal="true"
              >
                {/* Header */}
                {(title || subtitle) && (
                  <div className="flex items-start justify-between px-5 sm:px-6 pt-4 sm:pt-5 pb-3 border-b border-white/10 shrink-0">
                    <div>
                      {title && <h3 className="font-heading font-extrabold text-base sm:text-lg text-[#F5F5F7]">{title}</h3>}
                      {subtitle && <p className="text-xs text-[#9A9AA6] mt-0.5">{subtitle}</p>}
                    </div>
                    <button
                      onClick={onClose}
                      className="p-1.5 -mr-1 -mt-1 rounded-full text-[#9A9AA6] hover:text-[#F5F5F7] hover:bg-white/10 transition-colors cursor-pointer"
                      aria-label="Tutup"
                      title="Tutup"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>
                )}

                {/* Content Area */}
                <div className={`flex-1 overflow-y-auto ${bodyClassName || 'px-5 sm:px-6 py-4'}`}>
                  {children}
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
```

### File: `src/components/common/QrisPaymentDisplay.tsx`
```tsx
import React, { useState } from 'react';
import { QrCode, Download, Copy, Check, AlertCircle } from 'lucide-react';

interface QrisPaymentDisplayProps {
  qrisImageUrl?: string;
  storeName?: string;
  amount: number;
  orderNumber?: string;
  className?: string;
  compact?: boolean;
}

/**
 * Production-ready QRIS display component.
 * Guaranteed zero blank state: falls back to an authentic vector-rendered
 * QRIS frame with QR pattern if the uploaded image is absent or broken.
 */
export const QrisPaymentDisplay: React.FC<QrisPaymentDisplayProps> = ({
  qrisImageUrl,
  storeName = 'HUMA FOOD',
  amount,
  orderNumber,
  className = '',
  compact = false,
}) => {
  const [imageError, setImageError] = useState(false);
  const [copiedAmount, setCopiedAmount] = useState(false);

  const handleCopyAmount = () => {
    navigator.clipboard.writeText(String(amount));
    setCopiedAmount(true);
    setTimeout(() => setCopiedAmount(false), 2000);
  };

  const hasValidImage = qrisImageUrl && qrisImageUrl.trim().length > 0 && !imageError;

  return (
    <div className={`flex flex-col items-center bg-[#141418] p-4 rounded-2xl border border-white/10 shadow-sm ${className}`}>
      {/* QRIS Header */}
      <div className="w-full flex items-center justify-between border-b border-white/10 pb-2 mb-3">
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded-md bg-[#EE1B24] flex items-center justify-center text-white font-black text-[10px]">
            QR
          </div>
          <div>
            <p className="text-xs font-black tracking-wide text-[#F5F5F7] leading-none">QRIS</p>
            <p className="text-[9px] text-[#9A9AA6] font-medium leading-none mt-0.5">STANDAR PEMBAYARAN NASIONAL</p>
          </div>
        </div>
        <span className="text-[10px] font-bold text-[#FF7847] bg-[#FF4500]/15 border border-[#FF4500]/30 px-2 py-0.5 rounded-full">
          {storeName}
        </span>
      </div>

      {/* QR Code Container (intentionally white background for reliable QR scanning) */}
      <div className="relative p-2 bg-white rounded-xl border border-white/20 shadow-inner flex items-center justify-center">
        {hasValidImage ? (
          <img
            src={qrisImageUrl}
            alt={`QRIS ${storeName}`}
            onError={() => setImageError(true)}
            className={`${compact ? 'w-40 h-40' : 'w-52 h-52'} object-contain rounded-lg`}
          />
        ) : (
          /* High-Fidelity Vector QR Code Fallback */
          <div className={`${compact ? 'w-40 h-40' : 'w-52 h-52'} flex flex-col items-center justify-center bg-white p-2 relative select-none`}>
            <svg
              viewBox="0 0 200 200"
              className="w-full h-full text-gray-900"
              fill="currentColor"
              shapeRendering="crispEdges"
            >
              {/* Outer boundary finder patterns */}
              {/* Top-Left */}
              <rect x="10" y="10" width="50" height="50" rx="4" fill="#000" />
              <rect x="18" y="18" width="34" height="34" rx="2" fill="#fff" />
              <rect x="26" y="26" width="18" height="18" rx="1" fill="#000" />

              {/* Top-Right */}
              <rect x="140" y="10" width="50" height="50" rx="4" fill="#000" />
              <rect x="148" y="18" width="34" height="34" rx="2" fill="#fff" />
              <rect x="156" y="26" width="18" height="18" rx="1" fill="#000" />

              {/* Bottom-Left */}
              <rect x="10" y="140" width="50" height="50" rx="4" fill="#000" />
              <rect x="18" y="148" width="34" height="34" rx="2" fill="#fff" />
              <rect x="26" y="156" width="18" height="18" rx="1" fill="#000" />

              {/* Timing patterns and dense data cells */}
              <rect x="70" y="20" width="10" height="10" fill="#000" />
              <rect x="90" y="20" width="10" height="10" fill="#000" />
              <rect x="110" y="20" width="10" height="10" fill="#000" />

              <rect x="20" y="70" width="10" height="10" fill="#000" />
              <rect x="20" y="90" width="10" height="10" fill="#000" />
              <rect x="20" y="110" width="10" height="10" fill="#000" />

              {/* Center decorative pattern */}
              <rect x="70" y="70" width="60" height="60" rx="4" fill="#EE1B24" />
              <rect x="74" y="74" width="52" height="52" rx="2" fill="#fff" />
              <text
                x="100"
                y="105"
                fill="#0A0A0C"
                fontSize="12"
                fontWeight="900"
                textAnchor="middle"
                fontFamily="sans-serif"
              >
                HUMA
              </text>

              {/* Data matrix dots */}
              <rect x="70" y="140" width="10" height="10" fill="#000" />
              <rect x="90" y="140" width="10" height="10" fill="#000" />
              <rect x="110" y="140" width="10" height="10" fill="#000" />
              <rect x="130" y="140" width="10" height="10" fill="#000" />
              <rect x="150" y="140" width="10" height="10" fill="#000" />

              <rect x="140" y="70" width="10" height="10" fill="#000" />
              <rect x="160" y="70" width="10" height="10" fill="#000" />
              <rect x="180" y="70" width="10" height="10" fill="#000" />

              <rect x="140" y="90" width="10" height="10" fill="#000" />
              <rect x="160" y="90" width="10" height="10" fill="#000" />

              <rect x="140" y="110" width="10" height="10" fill="#000" />
              <rect x="170" y="110" width="10" height="10" fill="#000" />

              <rect x="70" y="160" width="10" height="10" fill="#000" />
              <rect x="100" y="160" width="10" height="10" fill="#000" />
              <rect x="120" y="160" width="10" height="10" fill="#000" />
              <rect x="160" y="160" width="10" height="10" fill="#000" />

              <rect x="80" y="180" width="10" height="10" fill="#000" />
              <rect x="110" y="180" width="10" height="10" fill="#000" />
              <rect x="140" y="180" width="10" height="10" fill="#000" />
              <rect x="170" y="180" width="10" height="10" fill="#000" />
            </svg>
            <div className="absolute inset-x-2 bottom-2 bg-white/95 px-1 py-0.5 rounded text-[8px] font-bold text-center text-gray-700 shadow-xs border border-gray-100">
              NMID: ID1020038849201
            </div>
          </div>
        )}
      </div>

      {/* Amount & Copy Section */}
      <div className="w-full mt-3 flex items-center justify-between bg-[#1C1C22] px-3 py-2 rounded-xl border border-white/10">
        <div>
          <p className="text-[10px] text-[#9A9AA6] font-medium">Nominal Pembayaran:</p>
          <p className="text-sm font-black text-[#FF7847]">
            Rp {amount.toLocaleString('id-ID')}
          </p>
        </div>
        <button
          type="button"
          onClick={handleCopyAmount}
          className="flex items-center gap-1 text-[10px] font-bold px-2.5 py-1.5 rounded-lg bg-[#121216] border border-white/10 text-[#F5F5F7] hover:bg-white/10 active:scale-95 transition-all shadow-xs cursor-pointer"
        >
          {copiedAmount ? (
            <>
              <Check className="w-3 h-3 text-emerald-400" />
              <span className="text-emerald-300">Tersalin!</span>
            </>
          ) : (
            <>
              <Copy className="w-3 h-3 text-[#FF4500]" />
              <span>Salin Nominal</span>
            </>
          )}
        </button>
      </div>

      {orderNumber && (
        <p className="text-[10px] text-[#9A9AA6] font-mono mt-1.5">
          Ref Order: #{orderNumber}
        </p>
      )}
    </div>
  );
};
```

### File: `src/components/admin/AdminLoginPage.tsx`
```tsx
import React, { useState } from 'react';
import { useAuth, OWNER_EMAIL } from '../../context/AuthContext';
import { StoreSettings } from '../../types';
import {
  ShieldCheck,
  Mail,
  Lock,
  AlertCircle,
  Loader2,
  CheckCircle2,
  ExternalLink,
  Eye,
  EyeOff,
} from 'lucide-react';

interface AdminLoginPageProps {
  settings: StoreSettings | null;
  onSuccess: () => void;
}

export const AdminLoginPage: React.FC<AdminLoginPageProps> = ({
  settings,
  onSuccess,
}) => {
  const { login, loginWithGoogle, loginWithGoogleRedirect, sendPasswordReset } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [isResetLoading, setIsResetLoading] = useState(false);
  const [showRedirectOption, setShowRedirectOption] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const isInsideIframe =
    typeof window !== 'undefined' &&
    (() => {
      try {
        return window.self !== window.top;
      } catch {
        return true;
      }
    })();

  const standaloneUrl =
    typeof window !== 'undefined' ? window.location.origin : '/';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);
    setIsLoading(true);

    try {
      await login(email.trim(), password);
      onSuccess();
    } catch (err: any) {
      setErrorMessage(err?.message || 'Login gagal. Periksa kembali email dan kata sandi staff.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setErrorMessage(null);
    setSuccessMessage(null);
    setIsGoogleLoading(true);
    try {
      await loginWithGoogle();
      onSuccess();
    } catch (err: any) {
      const msg = err?.message || 'Gagal masuk dengan Google.';
      setErrorMessage(msg);
      if (
        msg.toLowerCase().includes('popup') ||
        msg.toLowerCase().includes('iframe') ||
        msg.toLowerCase().includes('redirect')
      ) {
        setShowRedirectOption(true);
      }
    } finally {
      setIsGoogleLoading(false);
    }
  };

  const handleGoogleRedirectLogin = async () => {
    setErrorMessage(null);
    setSuccessMessage(null);
    setIsGoogleLoading(true);
    try {
      await loginWithGoogleRedirect();
    } catch (err: any) {
      setErrorMessage(err?.message || 'Gagal mengarahkan ke login Google.');
      setIsGoogleLoading(false);
    }
  };

  const handleResetPassword = async () => {
    const targetEmail = email.trim() || OWNER_EMAIL;
    if (!email.trim()) {
      setEmail(OWNER_EMAIL);
    }
    setErrorMessage(null);
    setSuccessMessage(null);
    setIsResetLoading(true);
    try {
      await sendPasswordReset(targetEmail);
      setSuccessMessage(
        `Tautan untuk mengatur / mereset kata sandi telah dikirim ke ${targetEmail}. Cek inbox atau folder spam, buat kata sandi baru, lalu login kembali di sini.`
      );
    } catch (err: any) {
      setErrorMessage(err?.message || 'Gagal mengirim tautan atur ulang kata sandi.');
    } finally {
      setIsResetLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0A0A0C] text-[#F5F5F7] flex flex-col justify-center items-center p-4 selection:bg-[#FF4500] selection:text-white">
      <div className="w-full max-w-md mb-4 flex items-center justify-between gap-2">
        <span className="text-xs font-heading font-bold text-[#B4B4BE]">
          {settings?.storeName || 'HUMA FOOD'} • Kasir Standalone
        </span>
        <span className="text-[11px] font-mono text-[#FF7847] bg-[#FF4500]/10 px-2.5 py-1 rounded-lg border border-[#FF4500]/25">
          huma-70272 Auth
        </span>
      </div>

      <div className="w-full max-w-md bg-[#141418] rounded-3xl p-6 sm:p-8 shadow-2xl border border-white/10">
        <div className="text-center mb-6">
          <div className="w-14 h-14 rounded-2xl bg-[#FF4500]/15 border border-[#FF4500]/30 text-[#FF4500] mx-auto flex items-center justify-center shadow-lg mb-3">
            <ShieldCheck className="w-7 h-7" />
          </div>
          <h1 className="font-heading font-black text-xl text-[#F5F5F7]">
            Portal Kasir POS
          </h1>
          <p className="text-xs text-[#9A9AA6] mt-1">
            {settings?.storeName || 'HUMA FOOD'} — Masuk dengan Akun Staff huma-70272
          </p>
        </div>

        {errorMessage && (
          <div className="p-3 mb-4 bg-rose-500/15 border border-rose-500/30 rounded-2xl flex items-start gap-2 text-rose-300 text-xs font-semibold">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{errorMessage}</span>
          </div>
        )}

        {successMessage && (
          <div className="p-3 mb-4 bg-emerald-500/15 border border-emerald-500/30 rounded-2xl flex items-start gap-2 text-emerald-300 text-xs font-semibold">
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{successMessage}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-xs font-bold text-[#D1D1DA]">
                Email Owner / Kasir
              </label>
              <button
                type="button"
                onClick={() => setEmail(OWNER_EMAIL)}
                className="text-[11px] font-semibold text-[#FF7847] hover:text-[#FF5A1F] cursor-pointer"
              >
                Isi Email Owner
              </button>
            </div>
            <div className="relative">
              <Mail className="w-4 h-4 text-[#8A8A96] absolute left-3.5 top-3" />
              <input
                id="admin-login-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                placeholder={OWNER_EMAIL}
                className="w-full pl-10 pr-4 py-2.5 bg-[#1C1C22] text-[#F5F5F7] placeholder:text-[#787885] border border-white/10 rounded-xl text-xs font-semibold focus:outline-hidden focus:border-[#FF4500] focus:ring-1 focus:ring-[#FF4500] transition-all"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-xs font-bold text-[#D1D1DA]">
                Kata Sandi
              </label>
              <button
                type="button"
                onClick={handleResetPassword}
                disabled={isResetLoading || isLoading || isGoogleLoading}
                className="text-[11px] font-semibold text-[#9A9AA6] hover:text-[#FF7847] transition-colors cursor-pointer disabled:opacity-50"
              >
                {isResetLoading ? 'Mengirim...' : 'Atur / Lupa Kata Sandi?'}
              </button>
            </div>
            <div className="relative">
              <Lock className="w-4 h-4 text-[#8A8A96] absolute left-3.5 top-3" />
              <input
                id="admin-login-password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                placeholder="••••••••"
                className="w-full pl-10 pr-10 py-2.5 bg-[#1C1C22] text-[#F5F5F7] placeholder:text-[#787885] border border-white/10 rounded-xl text-xs font-semibold focus:outline-hidden focus:border-[#FF4500] focus:ring-1 focus:ring-[#FF4500] transition-all"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Lihat kata sandi'}
                className="absolute right-3 top-2.5 text-[#8A8A96] hover:text-[#F5F5F7] cursor-pointer"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <button
            id="btn-submit-admin-login"
            type="submit"
            disabled={isLoading || isGoogleLoading}
            className="w-full clay-button-primary py-3 px-4 flex items-center justify-center gap-2 text-xs font-bold shadow-lg disabled:opacity-60 cursor-pointer"
          >
            {isLoading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Memverifikasi Akun...</span>
              </>
            ) : (
              <>
                <ShieldCheck className="w-4 h-4" />
                <span>Masuk ke POS Kasir</span>
              </>
            )}
          </button>
        </form>

        <div className="flex items-center gap-3 my-4">
          <div className="flex-1 h-px bg-white/10" />
          <span className="text-[11px] font-medium text-[#8A8A96]">atau masuk cepat Google</span>
          <div className="flex-1 h-px bg-white/10" />
        </div>

        <button
          id="btn-google-admin-login"
          type="button"
          onClick={handleGoogleLogin}
          disabled={isGoogleLoading || isLoading}
          className="w-full flex items-center justify-center gap-2.5 py-3 px-4 bg-[#1C1C22] hover:bg-[#25252E] text-[#F5F5F7] font-bold text-xs rounded-xl border border-[#FF4500]/40 shadow-xs transition-colors disabled:opacity-60 cursor-pointer"
        >
          {isGoogleLoading ? (
            <Loader2 className="w-4 h-4 animate-spin text-[#FF4500]" />
          ) : (
            <svg className="w-4 h-4" viewBox="0 0 24 24">
              <path
                fill="#4285F4"
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
              />
              <path
                fill="#34A853"
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
              />
              <path
                fill="#FBBC05"
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
              />
              <path
                fill="#EA4335"
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
              />
            </svg>
          )}
          <span>Masuk dengan Google (Owner / Kasir)</span>
        </button>

        {(showRedirectOption || isInsideIframe) && (
          <div className="mt-2.5 flex flex-wrap items-center justify-center gap-3 text-[11px]">
            <button
              type="button"
              onClick={handleGoogleRedirectLogin}
              disabled={isGoogleLoading || isLoading}
              className="text-[#FF7847] hover:underline font-semibold cursor-pointer disabled:opacity-50"
            >
              Coba Mode Redirect Google
            </button>
            {isInsideIframe && (
              <>
                <span className="text-white/20">•</span>
                <a
                  href={standaloneUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-[#B4B4BE] hover:text-[#F5F5F7] font-semibold"
                >
                  <span>Buka Login di Tab Baru</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </>
            )}
          </div>
        )}

        <p className="text-[11px] text-[#8A8A96] text-center mt-5 leading-relaxed">
          Gunakan akun terdaftar di <span className="text-[#D1D1DA] font-semibold">huma-70272</span> (Owner: {OWNER_EMAIL} atau akun Staff / Kasir).
        </p>
      </div>
    </div>
  );
};
```

---

## 7. Portion Builder & Product Modifier Modals (Dark Obsidian — Identik E-Commerce Terbaru)

### File: `src/components/customer/PortionConfigModal.tsx`
```tsx
import React, { useState, useMemo, useEffect, useRef } from 'react';
import {
  Category,
  ModifierGroup,
  ModifierItem,
  Product,
  Promo,
  CartItem,
  CartPortion,
  PortionModifier,
} from '../../types';
import { Modal } from '../common/Modal';
import { PricingEngine } from '../../services/pricingEngine';
import {
  PortionDraftInput,
  resolvePortionCategoryConfig,
  getAllocatedProductQuantities,
  getAllocatedModifierQuantities,
  validatePortionDraft,
  computePortionPayload,
} from '../../services/portionService';
import { Plus, Minus, Check, AlertCircle, Sparkles, UtensilsCrossed, Flame, Layers } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';

interface PortionConfigModalProps {
  isOpen: boolean;
  onClose: () => void;
  category: Category | null;
  initialProduct?: Product | null;
  editingPortion?: CartPortion | null;
  editingPortionNumber?: number;
  allProducts: Product[];
  modifierGroups: ModifierGroup[];
  cartItems: CartItem[];
  promos?: Promo[];
  onSavePortion: (draft: PortionDraftInput, editingPortionId?: string) => void;
}

export const PortionConfigModal: React.FC<PortionConfigModalProps> = ({
  isOpen,
  onClose,
  category,
  initialProduct,
  editingPortion,
  editingPortionNumber,
  allProducts,
  modifierGroups,
  cartItems,
  promos = [],
  onSavePortion,
}) => {
  const shouldReduceMotion = useReducedMotion();
  const [cachedCategory, setCachedCategory] = useState<Category | null>(category);
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [selectedModifiers, setSelectedModifiers] = useState<PortionModifier[]>([]);
  const [notes, setNotes] = useState<string>('');
  const [validationError, setValidationError] = useState<string | null>(null);
  const [highlightBumbu, setHighlightBumbu] = useState<boolean>(false);
  const bumbuSectionRef = useRef<HTMLDivElement | null>(null);
  const highlightTimeoutRef = useRef<number | null>(null);

  useEffect(() => {
    if (category) {
      setCachedCategory(category);
    }
  }, [category]);

  const activeCategory = category || cachedCategory;

  const config = useMemo(() => {
    if (!activeCategory) return null;
    return resolvePortionCategoryConfig(activeCategory, allProducts, modifierGroups);
  }, [activeCategory, allProducts, modifierGroups]);

  const allocatedByOtherProducts = useMemo(
    () => getAllocatedProductQuantities(cartItems, editingPortion?.portionId),
    [cartItems, editingPortion?.portionId]
  );

  const allocatedByOtherModifiers = useMemo(
    () => getAllocatedModifierQuantities(cartItems, editingPortion?.portionId),
    [cartItems, editingPortion?.portionId]
  );

  // Initialize / reset state when modal opens
  useEffect(() => {
    if (!isOpen || !activeCategory) return;

    setValidationError(null);

    if (editingPortion) {
      const nextQuantities: Record<string, number> = {};
      for (const comp of editingPortion.components || []) {
        if (comp.productId && comp.quantity > 0) {
          nextQuantities[comp.productId] = comp.quantity;
        }
      }
      setQuantities(nextQuantities);
      setSelectedModifiers(editingPortion.modifiers ? [...editingPortion.modifiers] : []);
      setNotes(editingPortion.notes || '');
      return;
    }

    const initialQty: Record<string, number> = {};
    if (initialProduct && initialProduct.categoryId === activeCategory.id) {
      const stockControlled = initialProduct.stockEnabled === true;
      const totalStock = Math.max(0, Math.floor(Number(initialProduct.stock) || 0));
      const remaining = stockControlled
        ? Math.max(0, totalStock - (allocatedByOtherProducts[initialProduct.id] || 0))
        : Infinity;
      if (initialProduct.isAvailable && remaining > 0) {
        initialQty[initialProduct.id] = 1;
      }
    }
    setQuantities(initialQty);
    setSelectedModifiers([]);
    setNotes('');
    setHighlightBumbu(false);
  }, [
    isOpen,
    activeCategory?.id,
    initialProduct?.id,
    editingPortion?.portionId,
  ]);

  useEffect(() => {
    return () => {
      if (highlightTimeoutRef.current !== null) {
        window.clearTimeout(highlightTimeoutRef.current);
      }
    };
  }, []);

  const handleJumpToBumbu = () => {
    if (bumbuSectionRef.current) {
      bumbuSectionRef.current.scrollIntoView({
        behavior: shouldReduceMotion ? 'auto' : 'smooth',
        block: 'start',
      });
    }
    setHighlightBumbu(true);
    if (highlightTimeoutRef.current !== null) {
      window.clearTimeout(highlightTimeoutRef.current);
    }
    highlightTimeoutRef.current = window.setTimeout(() => {
      setHighlightBumbu(false);
      highlightTimeoutRef.current = null;
    }, 1300);
  };

  const handleAdjustProductQty = (prod: Product, delta: number) => {
    setValidationError(null);
    const currentQty = quantities[prod.id] || 0;
    const nextQty = Math.max(0, currentQty + delta);

    if (delta > 0) {
      if (!prod.isAvailable) {
        setValidationError(`Menu "${prod.name}" sedang habis.`);
        return;
      }
      if (prod.stockEnabled === true) {
        const totalStock = Math.max(0, Math.floor(Number(prod.stock) || 0));
        const usedOthers = allocatedByOtherProducts[prod.id] || 0;
        const remaining = Math.max(0, totalStock - usedOthers);
        if (nextQty > remaining) {
          setValidationError(
            remaining <= 0
              ? `Stok "${prod.name}" sudah habis atau terpakai seluruhnya di porsi lain.`
              : `Maksimal ${remaining} pcs "${prod.name}" tersisa untuk porsi ini.`
          );
          return;
        }
      }
    }

    setQuantities((prev) => {
      const updated = { ...prev };
      if (nextQty <= 0) {
        delete updated[prod.id];
      } else {
        updated[prod.id] = nextQty;
      }
      return updated;
    });
  };

  const handleToggleModifier = (
    group: ModifierGroup,
    modItem: ModifierItem,
    maxSel: number
  ) => {
    setValidationError(null);

    const isStockControlled = modItem.stockEnabled === true;
    const totalStock = Math.max(0, Math.floor(Number(modItem.stock) || 0));
    const usedOthers = allocatedByOtherModifiers[`${group.id}:${modItem.id}`] || 0;
    const remaining = isStockControlled ? Math.max(0, totalStock - usedOthers) : Infinity;

    const isAvail =
      modItem.isActive &&
      modItem.isAvailable !== false &&
      modItem.status !== 'SOLD_OUT' &&
      remaining > 0;

    const isAlreadySelected = selectedModifiers.some(
      (m) => m.groupId === group.id && m.modifierId === modItem.id
    );

    if (!isAlreadySelected && !isAvail) {
      setValidationError(`Pilihan "${modItem.name}" sedang habis atau stok tidak mencukupi.`);
      return;
    }

    if (isAlreadySelected) {
      setSelectedModifiers((prev) =>
        prev.filter((m) => !(m.groupId === group.id && m.modifierId === modItem.id))
      );
      return;
    }

    const nextMod: PortionModifier = {
      groupId: group.id,
      groupName: group.name,
      modifierId: modItem.id,
      modifierName: modItem.name,
      price: Number(modItem.price) || 0,
    };

    const currentInGroup = selectedModifiers.filter((m) => m.groupId === group.id);

    if (maxSel === 1) {
      setSelectedModifiers((prev) => [
        ...prev.filter((m) => m.groupId !== group.id),
        nextMod,
      ]);
      return;
    }

    if (maxSel > 0 && currentInGroup.length >= maxSel) {
      setValidationError(`Maksimal ${maxSel} pilihan untuk "${group.name}".`);
      return;
    }

    setSelectedModifiers((prev) => [...prev, nextMod]);
  };

  // Compute live subtotal & pcs count
  const { totalPcs, portionSubtotal, draftComponents } = useMemo(() => {
    if (!config) {
      return { totalPcs: 0, portionSubtotal: 0, draftComponents: [] };
    }
    const comps: { product: Product; quantity: number }[] = [];
    let pcs = 0;
    let itemsSum = 0;

    for (const prod of config.products) {
      const qty = quantities[prod.id] || 0;
      if (qty > 0) {
        comps.push({ product: prod, quantity: qty });
        pcs += qty;
        itemsSum += PricingEngine.calculateUnitPrice(prod, qty) * qty;
      }
    }

    const modsSum = selectedModifiers.reduce((sum, m) => sum + (Number(m.price) || 0), 0);
    return {
      totalPcs: pcs,
      portionSubtotal: Math.max(0, itemsSum + modsSum),
      draftComponents: comps,
    };
  }, [config, quantities, selectedModifiers]);

  // Compute live Mix & Match eligibility, progress, and portion savings (combining other cart items + current draft)
  const { relevantMixMatchProgress, portionMixMatchSavings, effectivePortionTotal } = useMemo(() => {
    if (!config || !activeCategory || promos.length === 0) {
      return {
        relevantMixMatchProgress: [],
        portionMixMatchSavings: 0,
        effectivePortionTotal: portionSubtotal,
      };
    }

    const activeMixPromos = PricingEngine.getActiveMixMatchPromos(promos).filter((promo) =>
      config.products.some((prod) => PricingEngine.isProductEligibleForMixMatch(prod, promo))
    );

    if (activeMixPromos.length === 0) {
      return {
        relevantMixMatchProgress: [],
        portionMixMatchSavings: 0,
        effectivePortionTotal: portionSubtotal,
      };
    }

    const otherCartItems = (cartItems || []).filter(
      (it) => !(editingPortion?.portionId && it.isPortion && it.portion?.portionId === editingPortion.portionId)
    );

    let draftCartItems: CartItem[] = [];
    if (draftComponents.length > 0) {
      const { cartItem } = computePortionPayload('draft_mix_match_preview', {
        parentProductId: editingPortion?.parentProductId || initialProduct?.id || activeCategory.id,
        parentName: activeCategory.name,
        categoryId: activeCategory.id,
        categoryName: activeCategory.name,
        components: draftComponents,
        modifiers: selectedModifiers,
      });
      draftCartItems = [cartItem];
    }

    const combinedItems = [...otherCartItems, ...draftCartItems];
    const progress = PricingEngine.getMixMatchProgress(combinedItems, activeMixPromos, allProducts);
    const combinedDiscount = PricingEngine.calculateMixMatchDiscounts(
      combinedItems,
      activeMixPromos,
      allProducts
    ).discount;
    const otherDiscount = PricingEngine.calculateMixMatchDiscounts(
      otherCartItems,
      activeMixPromos,
      allProducts
    ).discount;
    const savings = Math.max(0, combinedDiscount - otherDiscount);

    return {
      relevantMixMatchProgress: progress,
      portionMixMatchSavings: savings,
      effectivePortionTotal: Math.max(0, portionSubtotal - savings),
    };
  }, [
    config,
    activeCategory,
    promos,
    cartItems,
    editingPortion?.portionId,
    editingPortion?.parentProductId,
    initialProduct?.id,
    draftComponents,
    selectedModifiers,
    allProducts,
    portionSubtotal,
  ]);

  const bumbuStatus = useMemo(() => {
    if (!config) {
      return { hasModifierSections: false, selectedCount: 0, needsRequiredBumbu: false };
    }
    const hasActiveBumbu = Boolean(config.bumbuGroup?.items?.some((it) => it.isActive));
    const hasActiveExtras = config.extraGroups.some((g) => g.items?.some((it) => it.isActive));
    const hasModifierSections = hasActiveBumbu || hasActiveExtras;

    const bumbuGroupSelectedCount = config.bumbuGroup
      ? selectedModifiers.filter((m) => m.groupId === config.bumbuGroup?.id).length
      : 0;
    const minRequiredBumbu = config.bumbuRequired ? Math.max(1, config.bumbuMin || 1) : 0;
    const needsRequiredBumbu = hasActiveBumbu && config.bumbuRequired && bumbuGroupSelectedCount < minRequiredBumbu;

    return {
      hasModifierSections,
      selectedCount: selectedModifiers.length,
      needsRequiredBumbu,
    };
  }, [config, selectedModifiers]);

  const handleConfirm = () => {
    if (!config || !activeCategory) return;

    const draft: PortionDraftInput = {
      parentProductId: editingPortion?.parentProductId || initialProduct?.id || activeCategory.id,
      parentName: activeCategory.name,
      categoryId: activeCategory.id,
      categoryName: activeCategory.name,
      components: draftComponents,
      modifiers: selectedModifiers,
      notes: notes.trim() || undefined,
    };

    const validation = validatePortionDraft(
      draft,
      config,
      cartItems,
      editingPortion?.portionId
    );
    if (!validation.isValid) {
      setValidationError(validation.error || 'Konfigurasi porsi belum lengkap.');
      return;
    }

    onSavePortion(draft, editingPortion?.portionId);
    onClose();
  };

  const renderModifierGroupSection = (
    group: ModifierGroup,
    isRequired: boolean,
    minSel: number,
    maxSel: number,
    groupIdx: number
  ) => {
    const activeItems = (group.items || []).filter((it) => it.isActive);
    if (activeItems.length === 0) return null;

    const selectedInGroup = selectedModifiers.filter((m) => m.groupId === group.id);
    const effectiveMax = maxSel > 0 ? maxSel : activeItems.length;

    return (
      <motion.div
        key={group.id}
        initial={shouldReduceMotion ? false : { opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{
          duration: 0.24,
          delay: Math.min(groupIdx * 0.04, 0.16),
          ease: [0.16, 1, 0.3, 1],
        }}
        className="bg-[#1C1C22]/85 p-3 rounded-2xl border border-white/10"
      >
        <div className="flex items-center justify-between mb-2">
          <div>
            <h5 className="font-heading font-bold text-xs text-[#F5F5F7] flex items-center gap-1.5">
              <span>{group.name}</span>
              {isRequired ? (
                <span className="text-[10px] text-[#FF7847] font-extrabold bg-[#FF4500]/15 border border-[#FF4500]/30 px-1.5 py-0.5 rounded-full">
                  Wajib{minSel > 1 ? ` (Min ${minSel})` : ''}
                </span>
              ) : (
                <span className="text-[10px] text-[#8A8A96] font-medium">Opsional</span>
              )}
            </h5>
            {group.description && (
              <p className="text-[11px] text-[#9A9AA6] mt-0.5">{group.description}</p>
            )}
          </div>
          <span className="text-[11px] text-[#9A9AA6] font-semibold tabular-nums">
            {selectedInGroup.length}/{effectiveMax}
          </span>
        </div>

        <div className="space-y-1.5">
          {activeItems.map((item) => {
            const isStockControlled = item.stockEnabled === true;
            const totalStock = Math.max(0, Math.floor(Number(item.stock) || 0));
            const usedOthers = allocatedByOtherModifiers[`${group.id}:${item.id}`] || 0;
            const remaining = isStockControlled ? Math.max(0, totalStock - usedOthers) : Infinity;
            const isOutOfStock = isStockControlled && remaining <= 0;
            const isAvail =
              item.isAvailable !== false && item.status !== 'SOLD_OUT' && !isOutOfStock;
            const isSelected = selectedInGroup.some((m) => m.modifierId === item.id);

            return (
              <motion.button
                key={item.id}
                type="button"
                disabled={!isAvail && !isSelected}
                onClick={() => handleToggleModifier(group, item, effectiveMax)}
                whileHover={(isAvail || isSelected) && !shouldReduceMotion ? { y: -1 } : undefined}
                whileTap={(isAvail || isSelected) && !shouldReduceMotion ? { scale: 0.985 } : undefined}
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
                  {!isAvail && !isOutOfStock && (
                    <span className="text-[10px] font-extrabold px-1.5 py-0.5 rounded-md bg-rose-500/15 text-rose-300 uppercase shrink-0">
                      Habis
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

  const modalSubtitle = editingPortion
    ? 'Perubahan hanya berlaku untuk porsi ini dan tidak memengaruhi porsi lain.'
    : 'Pilih komposisi item dan bumbu khusus untuk porsi ini.';

  return (
    <Modal
      isOpen={isOpen && !!activeCategory}
      onClose={onClose}
      title={modalTitle}
      subtitle={modalSubtitle}
      maxWidth="max-w-lg"
      floating
      zIndexClass="z-[60]"
    >
      {config && (
        <div className="flex flex-col max-h-[78vh]">
          <div className="flex-1 overflow-y-auto pr-1 space-y-4">
            {/* Step 1: Select items inside this portion */}
            <div className="bg-[#1C1C22]/85 p-3 rounded-2xl border border-white/10 space-y-2.5">
              <div className="flex items-center justify-between">
                <h5 className="font-heading font-bold text-xs text-[#F5F5F7] flex items-center gap-1.5">
                  <UtensilsCrossed className="w-3.5 h-3.5 text-[#FF4500]" />
                  <span>Pilih Isi Porsi ({config.category.name})</span>
                </h5>
                <span className="text-[11px] font-bold text-[#FF7847] bg-[#FF4500]/12 border border-[#FF4500]/25 px-2 py-0.5 rounded-full tabular-nums">
                  {totalPcs} item dipilih
                </span>
              </div>

              {relevantMixMatchProgress.length > 0 && (
                <div className="space-y-1.5">
                  {relevantMixMatchProgress.map((prog) => (
                    <div
                      key={prog.promo.id}
                      className={`p-2.5 rounded-xl border text-[11px] flex items-start gap-2 ${
                        prog.isMet
                          ? 'bg-emerald-500/12 border-emerald-500/35 text-emerald-200'
                          : 'bg-amber-500/10 border-amber-500/30 text-amber-200'
                      }`}
                    >
                      <Layers
                        className={`w-3.5 h-3.5 shrink-0 mt-0.5 ${
                          prog.isMet ? 'text-emerald-400' : 'text-amber-400'
                        }`}
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                          <span className="font-extrabold">
                            {prog.promo.name} • Rp {prog.promoPricePerItem.toLocaleString('id-ID')}/pcs
                          </span>
                          <span className="font-bold tabular-nums text-[10px]">
                            {prog.currentEligibleQty}/{prog.minQty} min.
                          </span>
                        </div>
                        <p className="text-[10px] opacity-90 mt-0.5">
                          {prog.isMet
                            ? portionMixMatchSavings > 0
                              ? `Promo aktif! Hemat Rp ${portionMixMatchSavings.toLocaleString('id-ID')} untuk porsi ini.`
                              : `Promo aktif! Semua item bertanda Mix & Match otomatis jadi Rp ${prog.promoPricePerItem.toLocaleString('id-ID')}/pcs.`
                            : prog.currentEligibleQty > 0
                            ? `Tambah ${prog.remainingQty} pcs lagi item bertanda Mix & Match agar jadi Rp ${prog.promoPricePerItem.toLocaleString('id-ID')}/pcs.`
                            : `Pilih min. ${prog.minQty} pcs item bertanda Mix & Match untuk harga spesial Rp ${prog.promoPricePerItem.toLocaleString('id-ID')}/pcs.`}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div className="space-y-2">
                {config.products.map((prod) => {
                  const qty = quantities[prod.id] || 0;
                  const unitPrice = PricingEngine.calculateUnitPrice(prod, Math.max(1, qty));
                  const prodMixMatch = PricingEngine.getProductMixMatchPromo(prod, promos);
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
                          src={prod.imageUrl || '/trimmed_store.png'}
                          alt={prod.name}
                          onError={(e) => {
                            (e.target as HTMLImageElement).src = '/trimmed_store.png';
                          }}
                          className="w-11 h-11 rounded-lg object-cover shrink-0 bg-[#1C1C22]"
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="text-xs font-bold text-[#F5F5F7] truncate">
                              {prod.name}
                            </span>
                            {prodMixMatch && (
                              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-emerald-500/15 border border-emerald-500/30 text-emerald-300">
                                Mix &amp; Match Rp {prodMixMatch.promoPricePerItem.toLocaleString('id-ID')}
                              </span>
                            )}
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
                            {!prod.isAvailable && (
                              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-rose-500/15 text-rose-300">
                                Habis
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

                      {/* Stepper */}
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

            {/* Step 2 & 3: Bumbu & Extra Modifier Groups */}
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

            {/* Optional Notes */}
            <div className="pt-0.5">
              <label className="block text-xs font-bold text-[#F5F5F7] mb-1">
                Catatan Porsi (Opsional):
              </label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Cth: Digoreng garing, bumbu dipisah..."
                className="w-full text-xs px-3 py-2 rounded-xl bg-[#1C1C22] text-[#F5F5F7] placeholder:text-[#787885] border border-white/10 focus:outline-hidden focus:ring-2 focus:ring-[#FF4500]/35 focus:border-[#FF4500]"
              />
            </div>

            {/* Validation Banner */}
            {validationError && (
              <div className="p-2.5 bg-rose-500/15 border border-rose-500/35 rounded-xl flex items-center gap-2 text-rose-300 text-xs font-semibold">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{validationError}</span>
              </div>
            )}
          </div>

          {/* Sticky Footer */}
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
              <span className="flex items-center gap-1.5 font-extrabold min-w-0 leading-tight text-left">
                <Sparkles className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-amber-200 shrink-0 hidden sm:inline-block" />
                <span className="truncate sm:whitespace-normal">
                  {editingPortion ? 'Simpan Perubahan' : 'Tambahkan ke Keranjang'}
                </span>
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
```

### File: `src/components/customer/ProductModifierModal.tsx`
```tsx
import React, { useState, useMemo, useEffect } from 'react';
import { Product, ModifierGroup, SelectedModifier, Category, CartItem, Promo } from '../../types';
import { Modal } from '../common/Modal';
import { PricingEngine } from '../../services/pricingEngine';
import {
  getAllocatedProductQuantities,
  getAllocatedModifierQuantities,
  isPortionEnabledCategory,
  getEffectiveCategoryModifierGroupId,
} from '../../services/portionService';
import { Plus, Minus, Check, AlertCircle, Sparkles, Layers } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';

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
  promos = [],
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
    if (product) {
      setCachedProduct(product);
    }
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

  // Relevant modifier groups for this product (excluding batch modifier group if handled in Portion/Cart)
  const relevantGroups = useMemo(() => {
    if (!activeProduct) return [];
    return modifierGroups.filter((g) => {
      if (!activeProduct.modifierGroupIds?.includes(g.id) || !g.isActive) return false;
      if (isBatchCategory && g.id === effectiveBatchGroupId) return false;
      return true;
    });
  }, [activeProduct, modifierGroups, isBatchCategory, effectiveBatchGroupId]);

  // Wholesale tier price check for current quantity
  const unitPrice = useMemo(() => {
    if (!activeProduct) return 0;
    return PricingEngine.calculateUnitPrice(activeProduct, quantity);
  }, [activeProduct, quantity]);

  // Extra modifiers price per unit
  const modifiersPrice = useMemo(() => {
    return PricingEngine.calculateModifiersPrice(selectedModifiers);
  }, [selectedModifiers]);

  const totalCalculated = (unitPrice + modifiersPrice) * quantity;

  const mixMatchInfo = useMemo(() => {
    if (!activeProduct || promos.length === 0) return null;
    return PricingEngine.getProductMixMatchPromo(activeProduct, promos);
  }, [activeProduct, promos]);

  // Toggle or select modifier item
  const handleToggleModifier = (group: ModifierGroup, item: any) => {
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
    } else {
      const currentInGroup = selectedModifiers.filter((m) => m.groupId === group.id);

      if (group.maxSelection === 1) {
        setSelectedModifiers((prev) => [
          ...prev.filter((m) => m.groupId !== group.id),
          { groupId: group.id, groupName: group.name, item },
        ]);
      } else {
        if (currentInGroup.length >= group.maxSelection) {
          setValidationError(`Maksimal ${group.maxSelection} pilihan untuk "${group.name}".`);
          return;
        }
        setSelectedModifiers((prev) => [
          ...prev,
          { groupId: group.id, groupName: group.name, item },
        ]);
      }
    }
  };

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
          {/* Product Header */}
          <motion.div
            initial={shouldReduceMotion ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
            className="flex gap-3 pb-3 border-b border-white/10"
          >
            <img
              src={activeProduct.imageUrl || '/trimmed_store.png'}
              alt={activeProduct.name || 'Produk HUMA'}
              onError={(e) => {
                (e.target as HTMLImageElement).src = '/trimmed_store.png';
              }}
              className="w-20 h-20 rounded-2xl object-cover shadow-sm shrink-0 bg-[#1C1C22]"
            />
            <div className="flex-1 min-w-0">
              <h3 className="font-heading font-extrabold text-base sm:text-lg text-[#F5F5F7] truncate">
                {activeProduct.name}
              </h3>
              <p className="text-xs text-[#9A9AA6] line-clamp-2 mt-0.5">{activeProduct.description}</p>
              <div className="mt-1 flex items-center gap-2">
                <span className="font-heading font-extrabold text-[#FF5A1F] text-sm tabular-nums">
                  Rp {unitPrice.toLocaleString('id-ID')}
                </span>
                {unitPrice < activeProduct.price && (
                  <span className="text-[11px] text-emerald-300 font-bold bg-emerald-500/15 border border-emerald-500/25 px-2 py-0.5 rounded-full">
                    Harga Grosir Aktif!
                  </span>
                )}
              </div>
            </div>
          </motion.div>

          {/* Wholesale Tier Info Banner (if enabled) */}
          {activeProduct.wholesaleEnabled && activeProduct.wholesaleRules && activeProduct.wholesaleRules.length > 0 && (
            <motion.div
              initial={shouldReduceMotion ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25, delay: 0.04, ease: [0.16, 1, 0.3, 1] }}
              className="my-2.5 p-2.5 bg-[#FF4500]/10 rounded-xl border border-[#FF4500]/25 text-xs"
            >
              <div className="font-bold text-[#F5F5F7] flex items-center gap-1.5 mb-1">
                <Sparkles className="w-3.5 h-3.5 text-[#FF4500]" />
                Tingkatan Harga Grosir:
              </div>
              <div className="flex flex-wrap gap-1.5">
                {activeProduct.wholesaleRules.map((rule, idx) => (
                  <span
                    key={idx}
                    className={`px-2 py-0.5 rounded-md text-[11px] font-semibold tabular-nums transition-colors ${
                      quantity >= rule.minQty && (rule.maxQty === undefined || quantity <= rule.maxQty)
                        ? 'bg-[#FF4500] text-white shadow-xs'
                        : 'bg-[#1C1C22] text-[#D1D1DA] border border-white/10'
                    }`}
                  >
                    {rule.minQty}{rule.maxQty ? `–${rule.maxQty}` : '+'} pcs: Rp {rule.price.toLocaleString('id-ID')}
                  </span>
                ))}
              </div>
            </motion.div>
          )}

          {/* Mix & Match Eligibility Banner */}
          {mixMatchInfo && (
            <div className="my-2 p-2.5 bg-emerald-500/12 rounded-xl border border-emerald-500/30 text-xs flex items-start gap-2">
              <Layers className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
              <div className="min-w-0">
                <div className="font-extrabold text-emerald-300">
                  {mixMatchInfo.promo.name} • Rp {mixMatchInfo.promoPricePerItem.toLocaleString('id-ID')}/pcs
                </div>
                <p className="text-[11px] text-emerald-200/90 mt-0.5">
                  Pilih min. {mixMatchInfo.minQty} pcs (boleh campur item eligible di keranjang) untuk otomatis mendapat harga promo.
                </p>
              </div>
            </div>
          )}

          {/* Modifiers List (Scrollable) */}
          <div className="flex-1 overflow-y-auto pr-1 my-2 space-y-4">
            {relevantGroups.map((group, groupIdx) => {
              const selectedInThisGroup = selectedModifiers.filter((m) => m.groupId === group.id);
              return (
                <motion.div
                  key={group.id}
                  initial={shouldReduceMotion ? false : { opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    duration: 0.28,
                    delay: Math.min(groupIdx * 0.05, 0.2),
                    ease: [0.16, 1, 0.3, 1],
                  }}
                  className="bg-[#1C1C22]/75 p-3 rounded-2xl border border-white/10"
                >
                  <div className="flex items-center justify-between mb-2">
                    <div>
                      <h5 className="font-heading font-bold text-xs text-[#F5F5F7] flex items-center gap-1.5">
                        {group.name}
                        {group.isRequired ? (
                          <span className="text-[10px] text-[#FF7847] font-extrabold bg-[#FF4500]/15 border border-[#FF4500]/30 px-1.5 py-0.5 rounded-full">
                            Wajib
                          </span>
                        ) : (
                          <span className="text-[10px] text-[#8A8A96] font-medium">Opsional</span>
                        )}
                      </h5>
                      {group.description && (
                        <p className="text-[11px] text-[#9A9AA6] mt-0.5">{group.description}</p>
                      )}
                    </div>
                    <span className="text-[11px] text-[#9A9AA6] font-semibold tabular-nums">
                      {selectedInThisGroup.length}/{group.maxSelection}
                    </span>
                  </div>

                  {/* Items in this group */}
                  <div className="space-y-1.5">
                    {group.items
                      .filter((item) => item.isActive)
                      .map((item) => {
                        const isStockControlled = item.stockEnabled === true;
                        const currentStock = item.stock !== undefined ? Math.max(0, Math.floor(Number(item.stock) || 0)) : 0;
                        const isOutOfStock = isStockControlled && currentStock <= 0;
                        const isAvail = item.isAvailable !== false && item.status !== 'SOLD_OUT' && !isOutOfStock;
                        const isSelected = selectedInThisGroup.some((m) => m.item.id === item.id);
                        return (
                          <motion.button
                            key={item.id}
                            type="button"
                            disabled={!isAvail}
                            onClick={() => handleToggleModifier(group, item)}
                            whileHover={isAvail && !shouldReduceMotion ? { y: -1.5 } : undefined}
                            whileTap={isAvail && !shouldReduceMotion ? { scale: 0.985 } : undefined}
                            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                            className={`w-full flex items-center justify-between p-2.5 rounded-xl text-left text-xs transition-colors ${
                              !isAvail
                                ? 'bg-[#141418] border border-white/5 text-[#646470] opacity-60 cursor-not-allowed'
                                : isSelected
                                ? 'bg-[#FF4500]/12 border-2 border-[#FF4500] shadow-xs cursor-pointer'
                                : 'bg-[#141418] border border-white/10 hover:bg-[#22222A] cursor-pointer'
                            }`}
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <div
                                className={`w-4 h-4 rounded-${
                                  group.maxSelection === 1 ? 'full' : 'md'
                                } flex items-center justify-center border shrink-0 transition-colors ${
                                  !isAvail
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
                              <span className={`font-semibold truncate ${!isAvail ? 'text-[#646470] line-through' : 'text-[#F5F5F7]'}`}>
                                {item.name}
                              </span>
                              {isStockControlled && (
                                <span
                                  className={`text-[10px] font-bold px-1.5 py-0.5 rounded-md shrink-0 ${
                                    currentStock > 0 ? 'bg-amber-500/15 text-amber-300' : 'bg-rose-500/15 text-rose-300'
                                  }`}
                                >
                                  {currentStock > 0 ? `Sisa ${currentStock}` : 'Stok Habis'}
                                </span>
                              )}
                              {!isAvail && !isOutOfStock && (
                                <span className="text-[10px] font-extrabold px-1.5 py-0.5 rounded-md bg-rose-500/15 text-rose-300 uppercase shrink-0">
                                  Habis
                                </span>
                              )}
                            </div>
                            <span className={`font-bold shrink-0 tabular-nums ${!isAvail ? 'text-[#646470]' : 'text-[#FF5A1F]'}`}>
                              {item.price > 0 ? `+Rp ${item.price.toLocaleString('id-ID')}` : 'Gratis'}
                            </span>
                          </motion.button>
                        );
                      })}
                  </div>
                </motion.div>
              );
            })}

            {/* Notes per item */}
            <motion.div
              initial={shouldReduceMotion ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
              className="pt-1"
            >
              <label className="block text-xs font-bold text-[#F5F5F7] mb-1">
                Catatan Pesanan Khusus (Opsional):
              </label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Cth: Bawang dipisah, kuah dibanyakin..."
                className="w-full text-xs px-3 py-2 rounded-xl bg-[#1C1C22] text-[#F5F5F7] placeholder:text-[#787885] border border-white/10 focus:outline-hidden focus:ring-2 focus:ring-[#FF4500]/35 focus:border-[#FF4500]"
              />
            </motion.div>

            {validationError && (
              <div className="p-2.5 bg-rose-500/15 border border-rose-500/30 rounded-xl flex items-center gap-2 text-rose-300 text-xs font-semibold animate-shake">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{validationError}</span>
              </div>
            )}
          </div>

          {/* Footer: Quantity & Confirm Add */}
          <div className="pt-3 border-t border-white/10 flex items-center justify-between gap-3">
            {/* Quantity Controls */}
            <div className="flex items-center bg-[#1C1C22] border border-white/10 p-1 rounded-xl">
              <button
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                disabled={quantity <= 1}
                className="w-8 h-8 rounded-lg bg-[#25252E] flex items-center justify-center text-[#F5F5F7] disabled:opacity-40 hover:bg-[#2F2F3B] active:scale-95 shadow-xs transition-all cursor-pointer"
              >
                <Minus className="w-3.5 h-3.5" />
              </button>
              <motion.span
                key={quantity}
                initial={shouldReduceMotion ? false : { scale: 1.2 }}
                animate={{ scale: 1 }}
                transition={{ type: 'spring', stiffness: 450, damping: 22 }}
                className="w-10 text-center font-heading font-extrabold text-sm text-[#F5F5F7] tabular-nums"
              >
                {quantity}
              </motion.span>
              <button
                type="button"
                onClick={() => {
                  setValidationError(null);
                  setQuantity((q) =>
                    Number.isFinite(remainingProductStock) ? Math.min(remainingProductStock, q + 1) : q + 1
                  );
                }}
                disabled={Number.isFinite(remainingProductStock) && quantity >= remainingProductStock}
                className="w-8 h-8 rounded-lg bg-[#25252E] flex items-center justify-center text-[#F5F5F7] disabled:opacity-40 hover:bg-[#2F2F3B] active:scale-95 shadow-xs transition-all cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Add Button */}
            <motion.button
              id="btn-confirm-add-modifier"
              type="button"
              onClick={handleConfirm}
              whileHover={shouldReduceMotion ? undefined : { y: -1.5, scale: 1.01 }}
              whileTap={shouldReduceMotion ? undefined : { scale: 0.98 }}
              className="flex-1 clay-button-primary py-2.5 px-4 text-xs sm:text-sm flex items-center justify-between cursor-pointer"
            >
              <span>Tambah</span>
              <motion.span
                key={totalCalculated}
                initial={shouldReduceMotion ? false : { opacity: 0.7, y: -2 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.18 }}
                className="tabular-nums"
              >
                Rp {totalCalculated.toLocaleString('id-ID')}
              </motion.span>
            </motion.button>
          </div>
        </div>
      )}
    </Modal>
  );
};
```

---

## 8. Modul POS Kasir Standalone (Dark Obsidian + Full Portion Builder + Mix & Match + Hold/Recall + Split Payment + Thermal ESC/POS)

### File: `src/components/pos/PosHoldOrdersModal.tsx`
```tsx
import React from 'react';
import { CartItem } from '../../types';
import { Modal } from '../common/Modal';
import { Clock, Play, Trash2 } from 'lucide-react';

export interface HeldOrder {
  id: string;
  note: string;
  items: CartItem[];
  discountAmount?: number;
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
      subtitle="Panggil kembali transaksi yang sedang diparkir ke struk aktif"
      maxWidth="max-w-md"
      floating
    >
      <div className="space-y-3 max-h-[60vh] overflow-y-auto pr-1">
        {heldOrders.length === 0 ? (
          <div className="py-10 text-center text-[#9A9AA6]">
            <div className="w-12 h-12 rounded-2xl bg-[#1C1C22] border border-white/10 flex items-center justify-center mx-auto mb-2.5 text-[#FF4500]">
              <Clock className="w-6 h-6" />
            </div>
            <p className="text-xs font-bold text-[#F5F5F7]">Belum Ada Pesanan Ditahan</p>
            <p className="text-[11px] text-[#9A9AA6] mt-0.5">
              Klik tombol Hold di panel struk untuk memarkir pesanan sementara.
            </p>
          </div>
        ) : (
          heldOrders.map((held) => {
            const totalUnits = held.items.reduce((sum, item) => {
              if (item.isPortion && item.portion) {
                return sum + item.portion.components.reduce((cSum, c) => cSum + c.quantity, 0);
              }
              return sum + item.quantity;
            }, 0);

            const portionCount = held.items.filter((i) => i.isPortion).length;

            return (
              <div
                key={held.id}
                className="p-3.5 bg-[#1C1C22] rounded-2xl border border-white/10 flex items-center justify-between gap-3 hover:border-[#FF4500]/40 transition-colors"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="font-heading font-extrabold text-xs text-[#F5F5F7] truncate">
                      {held.note || 'Pesanan Parkir'}
                    </span>
                    <span className="text-[10px] text-[#9A9AA6] font-medium tabular-nums">
                      • {new Date(held.heldAt).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                  <p className="text-[11px] text-[#B4B4BE] mt-1 tabular-nums">
                    {held.items.length} baris ({totalUnits} pcs
                    {portionCount > 0 ? ` • ${portionCount} porsi` : ''}) •{' '}
                    <span className="font-extrabold text-[#FF5A1F]">
                      Rp {held.total.toLocaleString('id-ID')}
                    </span>
                  </p>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      onRecallOrder(held);
                      onClose();
                    }}
                    className="clay-button-primary px-3 py-1.5 text-xs font-extrabold flex items-center gap-1 cursor-pointer"
                  >
                    <Play className="w-3 h-3 fill-white" />
                    <span>Recall</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteHeldOrder(held.id)}
                    className="p-2 text-[#9A9AA6] hover:text-rose-400 rounded-xl hover:bg-rose-500/15 border border-transparent hover:border-rose-500/25 transition-colors cursor-pointer"
                    title="Hapus pesanan parkir"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </Modal>
  );
};
```

### File: `src/components/pos/PosPaymentModal.tsx`
```tsx
import React, { useState, useEffect, useRef } from 'react';
import {
  CartItem,
  Order,
  PaymentMethod,
  ServiceType,
  SplitPayment,
  StoreSettings,
  Customer,
  Product,
  ModifierGroup,
} from '../../types';
import { Modal } from '../common/Modal';
import { QrisPaymentDisplay } from '../common/QrisPaymentDisplay';
import { FirestoreService } from '../../services/firestoreService';
import { soundService } from '../../services/audioNotification';
import { PricingEngine } from '../../services/pricingEngine';
import { revalidateCartForCheckout } from '../../services/portionService';
import {
  Banknote,
  QrCode,
  CreditCard,
  CheckCircle,
  AlertCircle,
  Loader2,
  Award,
  Split,
  Building2,
  Copy,
  Check,
} from 'lucide-react';

interface PosPaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
  items: CartItem[];
  products: Product[];
  modifierGroups: ModifierGroup[];
  subtotal: number;
  mixMatchDiscount: number;
  manualDiscount: number;
  total: number;
  cashierName: string;
  cashierId?: string;
  settings?: StoreSettings | null;
  onUpdateCartItems?: (revalidatedItems: CartItem[]) => void;
  onPaymentSuccess: (order: Order) => void;
}

export const PosPaymentModal: React.FC<PosPaymentModalProps> = ({
  isOpen,
  onClose,
  items,
  products,
  modifierGroups,
  subtotal,
  mixMatchDiscount,
  manualDiscount,
  total,
  cashierName,
  cashierId = 'CASHIER_POS',
  settings,
  onUpdateCartItems,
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

  const [copiedRekening, setCopiedRekening] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const idempotencyKeyRef = useRef<string>('');

  // Reset modal transient states & generate fresh idempotency key on open
  useEffect(() => {
    if (isOpen) {
      setErrorMsg(null);
      idempotencyKeyRef.current = `pos_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    }
  }, [isOpen]);

  // Recalculate default cash & split when payableTotal changes
  useEffect(() => {
    setAmountPaidInput(String(payableTotal));
    setSplitCash(Math.round(payableTotal / 2));
    setSplitQris(payableTotal - Math.round(payableTotal / 2));
  }, [payableTotal]);

  // Customer WhatsApp lookup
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
          if (customerName === 'Pelanggan Kasir' || !customerName.trim()) {
            setCustomerName(found.name);
          }
          if (found.pointsBalance > 0) {
            const maxPointsForBill = Math.floor(total / pointRate);
            setPointsToRedeem(Math.min(found.pointsBalance, Math.max(1, maxPointsForBill)));
          }
        } else {
          setCustomerMember(null);
          setIsRedeemingPoints(false);
        }
      } catch (err) {
        console.warn('[HUMA POS] Member lookup error:', err);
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

  const handleCopyRekening = () => {
    if (!settings?.accountNumber) return;
    navigator.clipboard.writeText(settings.accountNumber);
    setCopiedRekening(true);
    setTimeout(() => setCopiedRekening(false), 2000);
  };

  const handleProcessPayment = async () => {
    if (isProcessing || items.length === 0) return;
    setErrorMsg(null);

    if (payableTotal > 0) {
      if (isSplitMode) {
        if (splitCash + splitQris !== payableTotal) {
          setErrorMsg(
            `Jumlah Split Payment (Rp ${(splitCash + splitQris).toLocaleString('id-ID')}) harus sama persis dengan total tagihan (Rp ${payableTotal.toLocaleString('id-ID')}).`
          );
          return;
        }
      } else if (paymentMethod === 'CASH') {
        const cashCheck = PricingEngine.validateCashPayment(payableTotal, parsedCash);
        if (!cashCheck.isValid) {
          setErrorMsg(cashCheck.message || 'Nominal uang tunai kurang dari total tagihan.');
          return;
        }
      }
    }

    try {
      setIsProcessing(true);

      // Live stock & price revalidation (covers cross-portion & regular items)
      const productIds: string[] = [];
      const groupIds: string[] = [];
      for (const item of items) {
        if (item.isPortion && item.portion) {
          for (const c of item.portion.components || []) {
            if (c.productId) productIds.push(c.productId);
          }
          for (const m of item.portion.modifiers || []) {
            if (m.groupId) groupIds.push(m.groupId);
          }
        } else {
          if (item.productId) productIds.push(item.productId);
          for (const m of item.selectedModifiers || []) {
            if (m.groupId) groupIds.push(m.groupId);
          }
        }
      }

      const { products: liveProducts, modifierGroups: liveGroups } =
        await FirestoreService.getCheckoutCatalogSlice(
          productIds,
          groupIds,
          products,
          modifierGroups
        );

      const reval = revalidateCartForCheckout(items, liveProducts, liveGroups);
      if (!reval.isValid) {
        setErrorMsg(reval.errors[0] || 'Stok item di keranjang tidak mencukupi.');
        setIsProcessing(false);
        return;
      }

      if (onUpdateCartItems) {
        onUpdateCartItems(reval.revalidatedItems);
      }

      const splitPayments: SplitPayment[] | undefined = isSplitMode
        ? [
            { method: 'CASH', amount: splitCash },
            { method: 'QRIS', amount: splitQris },
          ]
        : undefined;

      const totalDiscount = Math.min(subtotal, mixMatchDiscount + manualDiscount + pointsDiscount);

      const orderPayload: Omit<Order, 'id' | 'orderNumber' | 'createdAt'> = {
        source: 'POS',
        status: 'COMPLETED',
        customer: {
          name: customerName.trim() || 'Pelanggan Kasir',
          whatsapp: customerPhone.trim() || '-',
        },
        serviceType,
        items: reval.revalidatedItems,
        subtotal,
        discount: totalDiscount,
        deliveryFee: 0,
        total: payableTotal,
        paymentMethod: payableTotal === 0 ? 'CASH' : isSplitMode ? 'MULTI' : paymentMethod,
        amountPaid:
          payableTotal === 0
            ? 0
            : isSplitMode
            ? payableTotal
            : paymentMethod === 'CASH'
            ? parsedCash
            : payableTotal,
        change: payableTotal === 0 ? 0 : isSplitMode ? 0 : paymentMethod === 'CASH' ? change : 0,
        cashierName,
        idempotencyKey: idempotencyKeyRef.current || undefined,
      };

      if (isSplitMode && splitPayments) {
        orderPayload.splitPayments = splitPayments;
      }

      const order = await FirestoreService.createOrder(orderPayload);

      if (isRedeemingPoints && pointsToRedeem > 0 && customerMember) {
        try {
          await FirestoreService.redeemPointsDiscount({
            customerId: customerMember.id,
            pointsToRedeem,
            discountValue: pointsDiscount,
            adminId: cashierId,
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
      floating
    >
      <div className="space-y-4 max-h-[78vh] overflow-y-auto pr-1">
        {/* Customer & WhatsApp Loyalty Lookup */}
        <div className="space-y-2.5">
          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-xs font-bold text-[#D1D1DA] mb-1">
                Nama Pelanggan
              </label>
              <input
                type="text"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Pelanggan Kasir"
                className="w-full text-xs px-3 py-2 rounded-xl bg-[#1C1C22] text-[#F5F5F7] placeholder:text-[#787885] border border-white/10 focus:outline-hidden focus:border-[#FF4500] focus:ring-1 focus:ring-[#FF4500]"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#D1D1DA] mb-1">
                Tipe Layanan
              </label>
              <select
                value={serviceType}
                onChange={(e) => setServiceType(e.target.value as ServiceType)}
                className="w-full text-xs px-3 py-2 rounded-xl bg-[#1C1C22] text-[#F5F5F7] border border-white/10 focus:outline-hidden focus:border-[#FF4500] font-semibold"
              >
                <option value="DINE_IN">Makan di Tempat</option>
                <option value="TAKEAWAY">Bawa Pulang</option>
                <option value="DELIVERY">Delivery Kurir</option>
              </select>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block text-xs font-bold text-[#D1D1DA]">
                No. WhatsApp Member (Poin Loyalitas)
              </label>
              {isSearchingMember && (
                <span className="text-[10px] text-[#9A9AA6] flex items-center gap-1">
                  <Loader2 className="w-3 h-3 animate-spin text-[#FF4500]" />
                  Mencari...
                </span>
              )}
            </div>
            <input
              type="tel"
              placeholder="0812... (opsional untuk catat / tukar poin)"
              value={customerPhone}
              onChange={handlePhoneChange}
              className="w-full text-xs px-3 py-2 rounded-xl bg-[#1C1C22] text-[#F5F5F7] placeholder:text-[#787885] border border-white/10 focus:outline-hidden focus:border-[#FF4500] focus:ring-1 focus:ring-[#FF4500]"
            />
          </div>

          {/* Member Card & Point Redemption */}
          {customerMember && (
            <div className="p-3 bg-amber-500/10 rounded-2xl border border-amber-500/30 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 min-w-0">
                  <Award className="w-4 h-4 text-amber-400 shrink-0" />
                  <span className="text-xs font-extrabold text-amber-200 truncate">
                    Member: {customerMember.name}
                  </span>
                </div>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-amber-500/20 border border-amber-500/35 text-amber-300 shrink-0 tabular-nums">
                  {customerMember.pointsBalance} Poin
                </span>
              </div>

              {settings?.isPointsEnabled !== false && customerMember.pointsBalance > 0 && (
                <div className="pt-2 border-t border-amber-500/20 space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold text-amber-100 flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={isRedeemingPoints}
                        onChange={(e) => setIsRedeemingPoints(e.target.checked)}
                        className="w-3.5 h-3.5 accent-[#FF4500] rounded-sm cursor-pointer"
                      />
                      <span>Tukarkan Poin Diskon</span>
                    </label>
                    {isRedeemingPoints && (
                      <span className="text-xs font-black text-emerald-400 tabular-nums">
                        -Rp {pointsDiscount.toLocaleString('id-ID')}
                      </span>
                    )}
                  </div>

                  {isRedeemingPoints && (
                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        min={1}
                        max={Math.min(customerMember.pointsBalance, Math.max(1, Math.ceil(total / pointRate)))}
                        value={pointsToRedeem}
                        onChange={(e) =>
                          setPointsToRedeem(
                            Math.min(
                              customerMember.pointsBalance,
                              Math.max(1, Number(e.target.value) || 1)
                            )
                          )
                        }
                        className="w-24 px-2.5 py-1.5 text-xs rounded-xl bg-[#141418] border border-amber-500/35 font-bold text-amber-200 tabular-nums focus:outline-hidden focus:border-[#FF4500]"
                      />
                      <span className="text-[11px] text-amber-200/80">
                        poin (1 poin = Rp {pointRate.toLocaleString('id-ID')})
                      </span>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Split Payment Mode Toggle */}
        <div className="flex items-center justify-between p-3 bg-[#1C1C22] rounded-2xl border border-white/10">
          <div className="flex items-center gap-2">
            <Split className="w-4 h-4 text-[#FF7847]" />
            <span className="text-xs font-bold text-[#F5F5F7]">Split Payment (Cash + QRIS)</span>
          </div>
          <button
            type="button"
            onClick={() => setIsSplitMode(!isSplitMode)}
            className={`px-3 py-1 rounded-xl text-xs font-extrabold transition-all cursor-pointer ${
              isSplitMode
                ? 'bg-[#FF4500] text-white shadow-xs'
                : 'bg-[#141418] border border-white/15 text-[#9A9AA6] hover:text-[#F5F5F7]'
            }`}
          >
            {isSplitMode ? 'Aktif' : 'Nonaktif'}
          </button>
        </div>

        {!isSplitMode ? (
          <>
            {/* Payment Method Selector */}
            <div>
              <label className="block text-xs font-bold text-[#D1D1DA] mb-1.5">
                Metode Pembayaran
              </label>
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => setPaymentMethod('CASH')}
                  className={`p-2.5 rounded-xl border text-xs font-bold flex flex-col items-center gap-1 transition-all cursor-pointer ${
                    paymentMethod === 'CASH'
                      ? 'bg-[#FF4500]/15 text-[#F5F5F7] border-[#FF4500] shadow-xs'
                      : 'bg-[#1C1C22] text-[#9A9AA6] border-white/10 hover:text-[#F5F5F7]'
                  }`}
                >
                  <Banknote className={`w-4 h-4 ${paymentMethod === 'CASH' ? 'text-[#FF5A1F]' : 'text-emerald-400'}`} />
                  <span>Tunai</span>
                </button>

                <button
                  type="button"
                  onClick={() => setPaymentMethod('QRIS')}
                  className={`p-2.5 rounded-xl border text-xs font-bold flex flex-col items-center gap-1 transition-all cursor-pointer ${
                    paymentMethod === 'QRIS'
                      ? 'bg-[#FF4500]/15 text-[#F5F5F7] border-[#FF4500] shadow-xs'
                      : 'bg-[#1C1C22] text-[#9A9AA6] border-white/10 hover:text-[#F5F5F7]'
                  }`}
                >
                  <QrCode className={`w-4 h-4 ${paymentMethod === 'QRIS' ? 'text-[#FF5A1F]' : 'text-sky-400'}`} />
                  <span>QRIS</span>
                </button>

                <button
                  type="button"
                  onClick={() => setPaymentMethod('BANK_TRANSFER')}
                  className={`p-2.5 rounded-xl border text-xs font-bold flex flex-col items-center gap-1 transition-all cursor-pointer ${
                    paymentMethod === 'BANK_TRANSFER'
                      ? 'bg-[#FF4500]/15 text-[#F5F5F7] border-[#FF4500] shadow-xs'
                      : 'bg-[#1C1C22] text-[#9A9AA6] border-white/10 hover:text-[#F5F5F7]'
                  }`}
                >
                  <CreditCard className={`w-4 h-4 ${paymentMethod === 'BANK_TRANSFER' ? 'text-[#FF5A1F]' : 'text-violet-400'}`} />
                  <span>Transfer</span>
                </button>
              </div>
            </div>

            {/* Cash Input & Quick Denominations */}
            {paymentMethod === 'CASH' && (
              <div className="space-y-2.5 bg-[#1C1C22] p-3.5 rounded-2xl border border-white/10">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-[#F5F5F7]">
                    Uang Diterima (Cash)
                  </label>
                  <span className="font-heading font-extrabold text-xs text-[#FF7847] tabular-nums">
                    Tagihan: Rp {payableTotal.toLocaleString('id-ID')}
                  </span>
                </div>

                <input
                  type="text"
                  inputMode="numeric"
                  value={amountPaidInput}
                  onChange={(e) => setAmountPaidInput(e.target.value)}
                  className="w-full text-base font-extrabold px-3.5 py-2.5 rounded-xl bg-[#101014] text-[#F5F5F7] border border-white/15 focus:ring-1 focus:ring-[#FF4500] focus:border-[#FF4500] focus:outline-hidden tabular-nums"
                />

                <div className="flex flex-wrap gap-1.5 pt-0.5">
                  <button
                    type="button"
                    onClick={() => setAmountPaidInput(String(payableTotal))}
                    className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow-xs cursor-pointer"
                  >
                    Uang Pas
                  </button>
                  {quickCashValues.map((val) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setAmountPaidInput(String(val))}
                      className="px-2.5 py-1 rounded-lg bg-[#141418] border border-white/12 text-[#F5F5F7] font-bold text-xs hover:border-[#FF4500]/50 transition-colors tabular-nums cursor-pointer"
                    >
                      Rp {val.toLocaleString('id-ID')}
                    </button>
                  ))}
                </div>

                <div className="pt-2 border-t border-white/10 flex items-center justify-between text-xs font-extrabold">
                  <span className="text-[#9A9AA6]">KEMBALIAN:</span>
                  <span className="text-base font-heading font-black text-emerald-400 tabular-nums">
                    Rp {change.toLocaleString('id-ID')}
                  </span>
                </div>
              </div>
            )}

            {/* QRIS Display */}
            {paymentMethod === 'QRIS' && (
              <QrisPaymentDisplay
                qrisImageUrl={settings?.qrisImageUrl}
                storeName={settings?.storeName || 'HUMA FOOD'}
                amount={payableTotal}
                compact
              />
            )}

            {/* Bank Transfer Info */}
            {paymentMethod === 'BANK_TRANSFER' && (
              <div className="p-3.5 rounded-2xl bg-[#1C1C22] border border-white/10 space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-[#F5F5F7] flex items-center gap-1.5">
                    <Building2 className="w-4 h-4 text-[#FF4500]" />
                    <span>Rekening Tujuan Transfer</span>
                  </span>
                  <span className="font-black text-[#FF7847] tabular-nums">
                    Rp {payableTotal.toLocaleString('id-ID')}
                  </span>
                </div>
                {settings?.accountNumber ? (
                  <div className="p-2.5 rounded-xl bg-[#141418] border border-white/10 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-[11px] text-[#9A9AA6] font-semibold">
                        {settings.bankName || 'Transfer Bank'} • a.n. {settings.accountHolder || settings.storeName}
                      </p>
                      <p className="font-mono font-extrabold text-sm text-[#F5F5F7] tracking-wide mt-0.5">
                        {settings.accountNumber}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handleCopyRekening}
                      className="px-2.5 py-1.5 rounded-lg bg-[#1C1C22] border border-white/10 text-[11px] font-bold text-[#F5F5F7] hover:bg-white/10 flex items-center gap-1 shrink-0 cursor-pointer"
                    >
                      {copiedRekening ? (
                        <>
                          <Check className="w-3 h-3 text-emerald-400" />
                          <span className="text-emerald-300">Disalin</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3 text-[#FF4500]" />
                          <span>Salin</span>
                        </>
                      )}
                    </button>
                  </div>
                ) : (
                  <p className="text-[11px] text-[#9A9AA6]">
                    Pastikan dana transfer telah masuk ke rekening toko sebelum menyelesaikan transaksi.
                  </p>
                )}
              </div>
            )}
          </>
        ) : (
          /* Split Payment Inputs */
          <div className="space-y-3 bg-[#1C1C22] p-3.5 rounded-2xl border border-white/10 text-xs">
            <h5 className="font-heading font-extrabold text-[#F5F5F7]">
              Rincian Split Payment:
            </h5>
            <div>
              <label className="block font-semibold text-[#D1D1DA] mb-1">
                Nominal Tunai (Cash)
              </label>
              <input
                type="number"
                min={0}
                value={splitCash}
                onChange={(e) => {
                  const val = Math.max(0, Number(e.target.value) || 0);
                  setSplitCash(val);
                  setSplitQris(Math.max(0, payableTotal - val));
                }}
                className="w-full p-2.5 bg-[#101014] text-[#F5F5F7] rounded-xl border border-white/10 font-bold tabular-nums focus:outline-hidden focus:border-[#FF4500]"
              />
            </div>
            <div>
              <label className="block font-semibold text-[#D1D1DA] mb-1">
                Nominal Non-Tunai (QRIS)
              </label>
              <input
                type="number"
                min={0}
                value={splitQris}
                onChange={(e) => setSplitQris(Math.max(0, Number(e.target.value) || 0))}
                className="w-full p-2.5 bg-[#101014] text-[#F5F5F7] rounded-xl border border-white/10 font-bold tabular-nums focus:outline-hidden focus:border-[#FF4500]"
              />
            </div>

            {splitQris > 0 && (
              <QrisPaymentDisplay
                qrisImageUrl={settings?.qrisImageUrl}
                storeName={settings?.storeName || 'HUMA FOOD'}
                amount={splitQris}
                compact
              />
            )}

            <div className="flex justify-between items-center font-bold text-[#D1D1DA] pt-2 border-t border-white/10">
              <span>Total Diinput:</span>
              <span
                className={`tabular-nums ${
                  splitCash + splitQris === payableTotal ? 'text-emerald-400' : 'text-rose-400'
                }`}
              >
                Rp {(splitCash + splitQris).toLocaleString('id-ID')} / Rp{' '}
                {payableTotal.toLocaleString('id-ID')}
              </span>
            </div>
          </div>
        )}

        {errorMsg && (
          <div className="p-3 bg-rose-500/15 border border-rose-500/35 rounded-xl flex items-start gap-2 text-rose-300 text-xs font-semibold">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        <div className="pt-2 border-t border-white/10">
          <button
            id="btn-confirm-pos-payment"
            type="button"
            onClick={handleProcessPayment}
            disabled={isProcessing}
            className="w-full clay-button-primary py-3 px-4 flex items-center justify-center gap-2 text-sm font-extrabold shadow-lg disabled:opacity-60 cursor-pointer"
          >
            {isProcessing ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Menyelesaikan Transaksi...</span>
              </>
            ) : (
              <>
                <CheckCircle className="w-4 h-4" />
                <span>Bayar &amp; Cetak Struk • Rp {payableTotal.toLocaleString('id-ID')}</span>
              </>
            )}
          </button>
        </div>
      </div>
    </Modal>
  );
};
```

### File: `src/components/pos/PosLayout.tsx`
```tsx
import React, { useState, useMemo } from 'react';
import {
  Product,
  Category,
  ModifierGroup,
  CartItem,
  CartPortion,
  Order,
  StoreSettings,
  SelectedModifier,
  Promo,
} from '../../types';
import { PricingEngine } from '../../services/pricingEngine';
import {
  isPortionEnabledCategory,
  getAllocatedProductQuantities,
  addPortionToItems,
  updatePortionInItems,
  removePortionFromItems,
  PortionDraftInput,
} from '../../services/portionService';
import { PosPaymentModal } from './PosPaymentModal';
import { PosHoldOrdersModal, HeldOrder } from './PosHoldOrdersModal';
import { ThermalReceiptModal } from './ThermalReceiptModal';
import { ProductModifierModal } from '../customer/ProductModifierModal';
import { PortionConfigModal } from '../customer/PortionConfigModal';
import { Modal } from '../common/Modal';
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
  Store,
  Layers,
  ShoppingBag,
  LogOut,
  RefreshCw,
  Edit2,
  UtensilsCrossed,
  Bell,
} from 'lucide-react';

interface PosLayoutProps {
  products: Product[];
  categories: Category[];
  modifierGroups: ModifierGroup[];
  settings: StoreSettings | null;
  promos: Promo[];
  pendingWebOrdersCount?: number;
  onRefreshCatalog?: () => Promise<void> | void;
  onLogout: () => Promise<void> | void;
}

export const PosLayout: React.FC<PosLayoutProps> = ({
  products,
  categories,
  modifierGroups,
  settings,
  promos,
  pendingWebOrdersCount = 0,
  onRefreshCatalog,
  onLogout,
}) => {
  const { adminProfile, role } = useAuth();

  // POS Search & Category Filter
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Active POS Cart state (includes Independent Portions + regular line items)
  const [posCart, setPosCart] = useState<CartItem[]>([]);
  const [discountAmount, setDiscountAmount] = useState<number>(0);
  const [mobilePosTab, setMobilePosTab] = useState<'PRODUCTS' | 'ORDER'>('PRODUCTS');
  const [stockNotice, setStockNotice] = useState<string | null>(null);

  // Modals state
  const [modifierModalProduct, setModifierModalProduct] = useState<Product | null>(null);
  const [portionModalState, setPortionModalState] = useState<{
    category: Category;
    initialProduct?: Product | null;
    editingPortion?: CartPortion | null;
    editingPortionNumber?: number;
  } | null>(null);
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
  const [isHoldModalOpen, setIsHoldModalOpen] = useState(false);
  const [isHoldNoteModalOpen, setIsHoldNoteModalOpen] = useState(false);
  const [holdNoteInput, setHoldNoteInput] = useState('');
  const [heldOrders, setHeldOrders] = useState<HeldOrder[]>([]);

  // Last order for receipt reprint
  const [lastCompletedOrder, setLastCompletedOrder] = useState<Order | null>(null);
  const [isReceiptModalOpen, setIsReceiptModalOpen] = useState(false);

  const showTempNotice = (msg: string) => {
    setStockNotice(msg);
    setTimeout(() => {
      setStockNotice((prev) => (prev === msg ? null : prev));
    }, 3200);
  };

  const handleRefresh = async () => {
    if (!onRefreshCatalog || isRefreshing) return;
    setIsRefreshing(true);
    try {
      await onRefreshCatalog();
    } finally {
      setIsRefreshing(false);
    }
  };

  // Cross-cart product allocations (prevents overselling across Portions & regular items)
  const allocatedProductQuantities = useMemo(
    () => getAllocatedProductQuantities(posCart),
    [posCart]
  );

  // Active products filter
  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      if (!p.isActive) return false;
      if (selectedCategoryId && p.categoryId !== selectedCategoryId) return false;
      if (searchQuery.trim()) {
        const queryLower = searchQuery.toLowerCase();
        const matchesName = p.name.toLowerCase().includes(queryLower);
        const matchesDesc = (p.description || '').toLowerCase().includes(queryLower);
        const matchesSku = (p.sku || '').toLowerCase().includes(queryLower);
        if (!matchesName && !matchesDesc && !matchesSku) return false;
      }
      return true;
    });
  }, [products, selectedCategoryId, searchQuery]);

  // Group independent portion items by category & separate regular items (identical to CartDrawer)
  const { portionGroups, regularItems } = useMemo(() => {
    const groupsMap = new Map<
      string,
      { categoryId: string; categoryName: string; portions: CartItem[] }
    >();
    const regular: CartItem[] = [];

    for (const item of posCart) {
      if (item.isPortion && item.portion) {
        const catId = item.portion.categoryId || item.categoryId || 'portion';
        const catName = item.portion.parentName || item.portion.categoryName || 'Aneka Gorengan';
        if (!groupsMap.has(catId)) {
          groupsMap.set(catId, {
            categoryId: catId,
            categoryName: catName,
            portions: [],
          });
        }
        groupsMap.get(catId)!.portions.push(item);
      } else {
        regular.push(item);
      }
    }

    return {
      portionGroups: Array.from(groupsMap.values()),
      regularItems: regular,
    };
  }, [posCart]);

  // Total pcs / units indicator
  const totalUnitCount = useMemo(() => {
    return posCart.reduce((sum, item) => {
      if (item.isPortion && item.portion) {
        return sum + item.portion.components.reduce((cSum, c) => cSum + c.quantity, 0);
      }
      return sum + item.quantity;
    }, 0);
  }, [posCart]);

  // Subtotal & Mix & Match Calculations
  const subtotal = useMemo(() => {
    return posCart.reduce((sum, item) => sum + item.lineTotal, 0);
  }, [posCart]);

  const mixMatchResult = useMemo(() => {
    return PricingEngine.calculateMixMatchDiscounts(posCart, promos, products);
  }, [posCart, promos, products]);

  const mixMatchProgress = useMemo(() => {
    return PricingEngine.getMixMatchProgress(posCart, promos, products);
  }, [posCart, promos, products]);

  const nearMissMixMatch = useMemo(() => {
    return mixMatchProgress.filter((prog) => prog.currentEligibleQty > 0 && !prog.isMet);
  }, [mixMatchProgress]);

  const mixMatchDiscount = mixMatchResult.discount;
  const totalDiscount = mixMatchDiscount + discountAmount;
  const total = Math.max(0, subtotal - totalDiscount);

  // Fast product click handler with Portion Builder + ProductModifierModal + Stock Guard
  const handleProductClick = (product: Product) => {
    const category = categories.find((c) => c.id === product.categoryId);
    const isPortionCategory = isPortionEnabledCategory(category, modifierGroups);

    if (isPortionCategory && category) {
      setPortionModalState({
        category,
        initialProduct: product,
      });
      return;
    }

    const allocatedQty = allocatedProductQuantities[product.id] || 0;
    const isStockControlled = product.stockEnabled === true;
    const totalStock = Math.max(0, Math.floor(Number(product.stock) || 0));
    const remainingStock = isStockControlled ? Math.max(0, totalStock - allocatedQty) : Infinity;

    if (!product.isAvailable || remainingStock <= 0) {
      showTempNotice(`Stok "${product.name}" habis atau sudah terpakai seluruhnya di struk.`);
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
    notes?: string
  ) => {
    const safeNotes = typeof notes === 'string' ? notes.trim() : '';
    const modSignature = (selectedModifiers || [])
      .map((m) => `${m.groupId}:${m.item?.id || ''}`)
      .sort()
      .join('|');
    const cartItemId = `pos_${product.id}_${modSignature}_${safeNotes}`;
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
      }
      const unitPrice = PricingEngine.calculateUnitPrice(product, quantity);
      const lineTotal = PricingEngine.calculateLineTotal(unitPrice, modifiersPrice, quantity);
      const newItem: CartItem = {
        cartItemId,
        productId: product.id,
        productName: product.name,
        productImage: product.imageUrl || '/trimmed_store.png',
        basePrice: product.price,
        unitPrice,
        quantity,
        selectedModifiers,
        modifiersPrice,
        lineTotal,
        notes: safeNotes || undefined,
        categoryId: product.categoryId,
      };
      return [...prev, newItem];
    });
  };

  const handleSavePortion = (draft: PortionDraftInput, editingPortionId?: string) => {
    setPosCart((prev) => {
      if (editingPortionId) {
        return updatePortionInItems(prev, editingPortionId, draft);
      }
      return addPortionToItems(prev, draft).items;
    });
  };

  const handleAddPortionFromBill = (categoryId: string) => {
    const cat = categories.find((c) => c.id === categoryId);
    if (!cat) return;
    setPortionModalState({ category: cat, initialProduct: null });
  };

  const handleEditPortionFromBill = (portion: CartPortion, portionNumber: number) => {
    const cat = categories.find((c) => c.id === portion.categoryId);
    if (!cat) return;
    setPortionModalState({
      category: cat,
      editingPortion: portion,
      editingPortionNumber: portionNumber,
    });
  };

  const handleRemovePortion = (portionId: string) => {
    setPosCart((prev) => removePortionFromItems(prev, portionId));
  };

  const updateQuantity = (cartItemId: string, newQty: number) => {
    if (newQty <= 0) {
      setPosCart((prev) => prev.filter((i) => i.cartItemId !== cartItemId));
      return;
    }

    setPosCart((prev) => {
      const target = prev.find((i) => i.cartItemId === cartItemId);
      if (!target) return prev;
      const matchedProduct = products.find((p) => p.id === target.productId);
      const delta = newQty - target.quantity;

      if (delta > 0 && matchedProduct?.stockEnabled === true) {
        const allocated = getAllocatedProductQuantities(prev);
        const currentTotalForProd = allocated[target.productId] || 0;
        const maxStock = Math.max(0, Math.floor(Number(matchedProduct.stock) || 0));
        if (currentTotalForProd + delta > maxStock) {
          showTempNotice(`Stok "${matchedProduct.name}" maksimal ${maxStock} pcs.`);
          return prev;
        }
      }

      return prev.map((item) => {
        if (item.cartItemId !== cartItemId) return item;
        const unitPrice = matchedProduct
          ? PricingEngine.calculateUnitPrice(matchedProduct, newQty)
          : item.unitPrice;
        const lineTotal = PricingEngine.calculateLineTotal(unitPrice, item.modifiersPrice, newQty);
        return { ...item, quantity: newQty, unitPrice, lineTotal };
      });
    });
  };

  // In-app Hold Order flow (no browser prompt)
  const openHoldNoteModal = () => {
    if (posCart.length === 0) return;
    setHoldNoteInput('');
    setIsHoldNoteModalOpen(true);
  };

  const confirmHoldOrder = (e: React.FormEvent) => {
    e.preventDefault();
    if (posCart.length === 0) return;
    const held: HeldOrder = {
      id: 'hold_' + Date.now(),
      note: holdNoteInput.trim() || `Pesanan Parkir #${heldOrders.length + 1}`,
      items: [...posCart],
      discountAmount,
      heldAt: new Date().toISOString(),
      total,
    };
    setHeldOrders((prev) => [held, ...prev]);
    setPosCart([]);
    setDiscountAmount(0);
    setHoldNoteInput('');
    setIsHoldNoteModalOpen(false);
  };

  const handleRecallOrder = (held: HeldOrder) => {
    setPosCart(held.items);
    setDiscountAmount(held.discountAmount || 0);
    setHeldOrders((prev) => prev.filter((h) => h.id !== held.id));
  };

  const handleDeleteHeld = (id: string) => {
    setHeldOrders((prev) => prev.filter((h) => h.id !== id));
  };

  return (
    <div className="min-h-screen bg-[#0A0A0C] text-[#F5F5F7] flex flex-col">
      {/* Top Dark Obsidian POS Header */}
      <header className="bg-[#101014] border-b border-white/10 text-[#F5F5F7] px-3 sm:px-5 py-2.5 flex items-center justify-between gap-2 shadow-lg sticky top-0 z-30">
        <div className="flex items-center gap-3 min-w-0">
          {settings?.logoUrl ? (
            <img
              src={settings.logoUrl}
              alt={settings.storeName || 'HUMA'}
              onError={(e) => {
                (e.target as HTMLImageElement).src = '/trimmed_store.png';
              }}
              className="w-9 h-9 rounded-xl object-cover shadow-xs bg-[#1C1C22] border border-white/15 shrink-0"
            />
          ) : (
            <div className="w-9 h-9 rounded-xl bg-[#FF4500] flex items-center justify-center font-heading font-black text-xs text-white shadow-xs shrink-0">
              POS
            </div>
          )}
          <div className="min-w-0">
            <h1 className="font-heading font-extrabold text-sm sm:text-base tracking-tight leading-none truncate">
              {settings?.storeName || 'HUMA FOOD'} — POS Kasir
            </h1>
            <p className="text-[11px] text-[#9A9AA6] mt-1 truncate">
              Kasir: <span className="font-bold text-[#FF7847]">{adminProfile?.name || 'Staff'}</span>{' '}
              <span className="text-[10px] px-1.5 py-0.5 rounded-md bg-white/5 border border-white/10 text-[#D1D1DA] font-semibold">
                {role || 'CASHIER'}
              </span>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {pendingWebOrdersCount > 0 && (
            <div
              className="px-2.5 py-1.5 rounded-xl bg-amber-500/15 border border-amber-500/35 text-amber-300 text-xs font-extrabold flex items-center gap-1.5"
              title="Pesanan Web menunggu konfirmasi"
            >
              <Bell className="w-3.5 h-3.5 animate-pulse" />
              <span className="tabular-nums">{pendingWebOrdersCount} Web</span>
            </div>
          )}

          {onRefreshCatalog && (
            <button
              type="button"
              onClick={handleRefresh}
              disabled={isRefreshing}
              className="px-2.5 py-1.5 rounded-xl bg-[#1C1C22] hover:bg-[#25252E] border border-white/10 text-xs font-bold text-[#D1D1DA] hover:text-[#F5F5F7] flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
              title="Muat ulang stok & menu terbaru dari Firestore"
            >
              <RefreshCw className={`w-3.5 h-3.5 text-[#FF7847] ${isRefreshing ? 'animate-spin' : ''}`} />
              <span className="hidden md:inline">Sinkron</span>
            </button>
          )}

          {lastCompletedOrder && (
            <button
              type="button"
              onClick={() => setIsReceiptModalOpen(true)}
              className="px-2.5 sm:px-3 py-1.5 rounded-xl bg-[#FF4500]/15 hover:bg-[#FF4500]/25 border border-[#FF4500]/35 text-[#FF7847] text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Struk Terakhir</span>
            </button>
          )}

          <button
            type="button"
            onClick={onLogout}
            className="px-2.5 sm:px-3 py-1.5 rounded-xl bg-[#1C1C22] hover:bg-rose-500/15 border border-white/10 hover:border-rose-500/35 text-xs font-bold text-[#B4B4BE] hover:text-rose-300 flex items-center gap-1.5 transition-colors cursor-pointer"
            title="Keluar sesi kasir"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Keluar</span>
          </button>
        </div>
      </header>

      {/* Main Split Layout: Catalog Grid (Left) + Register Bill (Right) */}
      <div className="flex-1 flex flex-col lg:flex-row max-w-7xl w-full mx-auto p-3 sm:p-4 gap-4 overflow-hidden">
        {/* Mobile POS Tab Switcher */}
        <div className="lg:hidden sticky top-14 z-20 flex gap-2 mb-1 bg-[#0A0A0C]/90 backdrop-blur-md py-1">
          <button
            type="button"
            onClick={() => setMobilePosTab('PRODUCTS')}
            className={`flex-1 py-2.5 rounded-xl text-xs font-extrabold transition-all cursor-pointer ${
              mobilePosTab === 'PRODUCTS'
                ? 'clay-button-primary shadow-md'
                : 'bg-[#141418] text-[#9A9AA6] border border-white/10'
            }`}
          >
            Menu Katalog
          </button>
          <button
            type="button"
            onClick={() => setMobilePosTab('ORDER')}
            className={`flex-1 py-2.5 rounded-xl text-xs font-extrabold transition-all cursor-pointer ${
              mobilePosTab === 'ORDER'
                ? 'clay-button-primary shadow-md'
                : 'bg-[#141418] text-[#9A9AA6] border border-white/10'
            }`}
          >
            Pesanan ({totalUnitCount})
          </button>
        </div>

        {/* Left: Products & Search Section */}
        <div
          className={`flex-1 flex flex-col min-w-0 ${
            mobilePosTab === 'ORDER' ? 'hidden lg:flex' : 'flex'
          }`}
        >
          {/* Search Bar & Category Scroll */}
          <div className="clay-card p-3 mb-3 space-y-2.5">
            <div className="relative">
              <Search className="w-4 h-4 text-[#8A8A96] absolute left-3.5 top-2.5" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari nama menu, deskripsi, atau kode SKU..."
                className="w-full text-xs pl-10 pr-3 py-2.5 rounded-xl bg-[#1C1C22] text-[#F5F5F7] placeholder:text-[#787885] border border-white/10 focus:outline-hidden focus:ring-1 focus:ring-[#FF4500] focus:border-[#FF4500]"
              />
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5">
              <button
                type="button"
                onClick={() => setSelectedCategoryId(null)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                  selectedCategoryId === null
                    ? 'bg-[#FF4500] text-white shadow-xs'
                    : 'bg-[#1C1C22] text-[#B4B4BE] border border-white/10 hover:text-[#F5F5F7]'
                }`}
              >
                Semua Menu
              </button>
              {categories
                .filter((c) => c.isActive)
                .map((cat) => {
                  const isPortionCat = isPortionEnabledCategory(cat, modifierGroups);
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setSelectedCategoryId(cat.id)}
                      className={`px-3.5 py-1.5 rounded-full text-xs font-bold whitespace-nowrap flex items-center gap-1 transition-all cursor-pointer ${
                        selectedCategoryId === cat.id
                          ? 'bg-[#FF4500] text-white shadow-xs'
                          : 'bg-[#1C1C22] text-[#B4B4BE] border border-white/10 hover:text-[#F5F5F7]'
                      }`}
                    >
                      {isPortionCat && <UtensilsCrossed className="w-3 h-3 opacity-80" />}
                      <span>{cat.name}</span>
                    </button>
                  );
                })}
            </div>
          </div>

          {stockNotice && (
            <div className="mb-2.5 px-3 py-2 rounded-xl bg-rose-500/15 border border-rose-500/35 text-rose-300 text-xs font-bold">
              {stockNotice}
            </div>
          )}

          {/* Product Items Grid */}
          <div className="flex-1 overflow-y-auto pr-1">
            {filteredProducts.length === 0 ? (
              <div className="clay-card p-8 text-center text-[#9A9AA6]">
                <p className="text-xs font-bold text-[#F5F5F7]">Menu tidak ditemukan</p>
                <p className="text-[11px] mt-1">Coba ubah kata kunci atau pilih kategori lain.</p>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-2.5 pb-4">
                {filteredProducts.map((product) => {
                  const cat = categories.find((c) => c.id === product.categoryId);
                  const isPortionCat = isPortionEnabledCategory(cat, modifierGroups);
                  const prodModGroups = modifierGroups.filter(
                    (g) => product.modifierGroupIds?.includes(g.id) && g.isActive
                  );
                  const prodMixMatch = PricingEngine.getProductMixMatchPromo(product, promos);
                  const isStockControlled = product.stockEnabled === true;
                  const allocatedQty = allocatedProductQuantities[product.id] || 0;
                  const remaining = isStockControlled
                    ? Math.max(0, Math.floor(Number(product.stock) || 0) - allocatedQty)
                    : Infinity;
                  const isOut = !product.isAvailable || (isStockControlled && remaining <= 0);

                  return (
                    <button
                      key={product.id}
                      type="button"
                      onClick={() => handleProductClick(product)}
                      className={`clay-card clay-card-interactive p-2.5 text-left flex flex-col justify-between group cursor-pointer ${
                        isOut ? 'opacity-55' : ''
                      }`}
                    >
                      <div className="relative h-24 sm:h-28 w-full rounded-xl overflow-hidden bg-[#1C1C22] mb-2">
                        <img
                          src={product.imageUrl || '/trimmed_store.png'}
                          alt={product.name}
                          onError={(e) => {
                            (e.target as HTMLImageElement).src = '/trimmed_store.png';
                          }}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                        />

                        {product.wholesaleEnabled && (
                          <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded-md bg-amber-400 text-[#0A0A0C] text-[9px] font-black shadow-xs">
                            Grosir
                          </span>
                        )}

                        {prodMixMatch && (
                          <span className="absolute top-1.5 right-1.5 px-1.5 py-0.5 rounded-md bg-emerald-500/90 text-white text-[9px] font-extrabold shadow-xs">
                            Mix Rp {prodMixMatch.promoPricePerItem.toLocaleString('id-ID')}
                          </span>
                        )}

                        {isPortionCat ? (
                          <span className="absolute bottom-1.5 right-1.5 px-1.5 py-0.5 rounded-md bg-[#FF4500]/90 text-white text-[9px] font-bold">
                            Atur Porsi
                          </span>
                        ) : prodModGroups.length > 0 ? (
                          <span className="absolute bottom-1.5 right-1.5 px-1.5 py-0.5 rounded-md bg-black/75 border border-white/15 text-[#F5F5F7] text-[9px] font-semibold">
                            +{prodModGroups.length} Opsi
                          </span>
                        ) : null}

                        {isOut && (
                          <div className="absolute inset-0 bg-black/65 flex items-center justify-center">
                            <span className="px-2 py-0.5 rounded-md bg-rose-600 text-white text-[10px] font-extrabold uppercase">
                              Habis
                            </span>
                          </div>
                        )}
                      </div>

                      <div>
                        <h4 className="font-heading font-bold text-xs text-[#F5F5F7] line-clamp-1">
                          {product.name}
                        </h4>
                        <div className="flex items-center justify-between gap-1 mt-0.5">
                          <p className="font-heading font-extrabold text-xs text-[#FF5A1F] tabular-nums">
                            Rp {product.price.toLocaleString('id-ID')}
                          </p>
                          {isStockControlled && !isOut && (
                            <span className="text-[10px] text-[#9A9AA6] font-semibold tabular-nums">
                              Sisa {remaining}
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
        </div>

        {/* Right: Cashier Register Bill Panel */}
        <div
          className={`${
            mobilePosTab === 'PRODUCTS' ? 'hidden lg:flex' : 'flex'
          } w-full lg:w-96 clay-card flex-col justify-between p-4 shadow-2xl shrink-0 h-[calc(100vh-132px)] lg:h-[calc(100vh-96px)]`}
        >
          {/* Mobile Back to Menu */}
          <button
            type="button"
            onClick={() => setMobilePosTab('PRODUCTS')}
            className="lg:hidden mb-3 w-full py-2 rounded-xl bg-[#1C1C22] border border-white/10 text-[#F5F5F7] text-xs font-bold cursor-pointer"
          >
            ← Kembali ke Menu
          </button>

          {/* Bill Header */}
          <div className="flex items-center justify-between pb-3 border-b border-white/10">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-[#FF4500] text-white flex items-center justify-center">
                <ShoppingBag className="w-3.5 h-3.5" />
              </div>
              <h3 className="font-heading font-extrabold text-sm text-[#F5F5F7]">
                Struk Kasir ({totalUnitCount})
              </h3>
            </div>

            {/* Hold / Recall / Clear Controls */}
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={openHoldNoteModal}
                disabled={posCart.length === 0}
                className="p-1.5 rounded-lg text-[#9A9AA6] hover:text-amber-300 hover:bg-amber-500/15 disabled:opacity-35 transition-colors cursor-pointer"
                title="Tahan Pesanan (Hold)"
              >
                <PauseCircle className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => setIsHoldModalOpen(true)}
                className="relative p-1.5 rounded-lg text-[#9A9AA6] hover:text-[#F5F5F7] hover:bg-white/10 transition-colors cursor-pointer"
                title="Panggil Pesanan (Recall)"
              >
                <PlayCircle className="w-4 h-4" />
                {heldOrders.length > 0 && (
                  <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-[#FF4500] text-white text-[9px] font-extrabold flex items-center justify-center tabular-nums">
                    {heldOrders.length}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  setPosCart([]);
                  setDiscountAmount(0);
                }}
                disabled={posCart.length === 0}
                className="p-1.5 rounded-lg text-[#9A9AA6] hover:text-rose-400 hover:bg-rose-500/15 disabled:opacity-35 transition-colors cursor-pointer"
                title="Kosongkan Struk"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Bill Line Items (Scrollable — Portion Builder Groups + Regular Items) */}
          <div className="flex-1 overflow-y-auto my-3 pr-1 space-y-3">
            {posCart.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center text-[#9A9AA6] p-4">
                <div className="w-12 h-12 rounded-2xl bg-[#1C1C22] border border-white/10 flex items-center justify-center text-[#FF4500] mb-2.5">
                  <Store className="w-6 h-6" />
                </div>
                <p className="text-xs font-bold text-[#F5F5F7]">Struk Masih Kosong</p>
                <p className="text-[11px] text-[#9A9AA6] mt-0.5">
                  Ketuk menu di sebelah kiri untuk menambahkan ke struk kasir.
                </p>
              </div>
            ) : (
              <>
                {/* Independent Portion Groups (e.g. Aneka Gorengan -> Porsi 01, Porsi 02) */}
                {portionGroups.map((group) => (
                  <div
                    key={`pos-portion-group-${group.categoryId}`}
                    className="p-3 bg-[#101014] rounded-2xl border border-white/10 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2 pb-2 border-b border-white/10">
                      <div className="min-w-0">
                        <h4 className="font-heading font-extrabold text-xs text-[#F5F5F7] uppercase tracking-wide truncate">
                          {group.categoryName}
                        </h4>
                        <p className="text-[10px] text-[#9A9AA6]">
                          {group.portions.length} porsi terpisah
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleAddPortionFromBill(group.categoryId)}
                        className="px-2 py-1 rounded-lg bg-[#FF4500]/15 hover:bg-[#FF4500]/25 border border-[#FF4500]/35 text-[#FF7847] text-[10px] font-extrabold flex items-center gap-1 shrink-0 cursor-pointer"
                      >
                        <Plus className="w-3 h-3" />
                        <span>Tambah Porsi</span>
                      </button>
                    </div>

                    {group.portions.map((item, idx) => {
                      const portion = item.portion!;
                      const portionNum = idx + 1;
                      const portionLabel = `Porsi ${String(portionNum).padStart(2, '0')}`;
                      const modNames = (portion.modifiers || [])
                        .map((m) => m.modifierName)
                        .filter(Boolean);

                      return (
                        <div
                          key={portion.portionId}
                          className="p-2.5 bg-[#1C1C22] rounded-xl border border-white/10 space-y-1.5"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[11px] font-extrabold text-[#FF7847] bg-[#FF4500]/12 border border-[#FF4500]/25 px-2 py-0.5 rounded-md">
                              {portionLabel}
                            </span>
                            <span className="font-bold text-xs text-[#F5F5F7] tabular-nums">
                              Rp {portion.subtotal.toLocaleString('id-ID')}
                            </span>
                          </div>

                          <ul className="space-y-0.5 text-[11px] text-[#E4E4EA]">
                            {portion.components.map((comp) => (
                              <li key={comp.productId} className="flex items-center justify-between gap-2">
                                <span className="truncate">
                                  • {comp.productName} × {comp.quantity}
                                </span>
                                <span className="text-[10px] text-[#9A9AA6] tabular-nums shrink-0">
                                  Rp {comp.lineTotal.toLocaleString('id-ID')}
                                </span>
                              </li>
                            ))}
                          </ul>

                          {modNames.length > 0 && (
                            <p className="text-[10px] text-[#B4B4BE]">
                              <span className="text-[#9A9AA6]">Bumbu:</span>{' '}
                              <span className="text-[#F5F5F7] font-semibold">
                                {modNames.join(', ')}
                              </span>
                            </p>
                          )}

                          {portion.notes && (
                            <p className="text-[10px] text-[#8A8A96] italic">
                              Catatan: "{portion.notes}"
                            </p>
                          )}

                          <div className="pt-1.5 border-t border-white/10 flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleEditPortionFromBill(portion, portionNum)}
                              className="px-2 py-1 rounded-lg bg-[#25252E] hover:bg-[#2F2F3B] border border-white/10 text-[#F5F5F7] text-[10px] font-bold flex items-center gap-1 cursor-pointer"
                            >
                              <Edit2 className="w-3 h-3 text-[#FF7847]" />
                              <span>Edit Porsi</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleRemovePortion(portion.portionId)}
                              className="px-2 py-1 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/25 text-rose-300 text-[10px] font-bold flex items-center gap-1 cursor-pointer"
                            >
                              <Trash2 className="w-3 h-3" />
                              <span>Hapus</span>
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ))}

                {/* Regular Line Items */}
                {regularItems.map((item) => {
                  const matchedProd = products.find((p) => p.id === item.productId);
                  const atStockLimit =
                    matchedProd?.stockEnabled === true &&
                    (allocatedProductQuantities[item.productId] || 0) >=
                      Math.max(0, Math.floor(Number(matchedProd.stock) || 0));

                  return (
                    <div
                      key={item.cartItemId}
                      className="p-2.5 bg-[#1C1C22] rounded-xl border border-white/10 flex items-center justify-between gap-2"
                    >
                      <div className="flex-1 min-w-0">
                        <h5 className="font-heading font-bold text-xs text-[#F5F5F7] truncate">
                          {item.productName}
                        </h5>
                        {item.selectedModifiers.length > 0 && (
                          <p className="text-[10px] text-[#FF7847] truncate mt-0.5">
                            {item.selectedModifiers.map((m) => m.item.name).join(', ')}
                          </p>
                        )}
                        {item.notes && (
                          <p className="text-[10px] text-[#8A8A96] italic truncate">
                            "{item.notes}"
                          </p>
                        )}
                        <div className="flex items-center gap-1.5 mt-0.5">
                          <p className="font-heading font-extrabold text-xs text-[#FF5A1F] tabular-nums">
                            Rp {item.lineTotal.toLocaleString('id-ID')}
                          </p>
                          {item.unitPrice < item.basePrice && (
                            <span className="text-[9px] px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-300 font-bold">
                              Grosir
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center bg-[#141418] border border-white/10 rounded-lg p-0.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.cartItemId, item.quantity - 1)}
                          className="w-6 h-6 flex items-center justify-center text-[#B4B4BE] hover:text-[#F5F5F7] hover:bg-white/10 rounded-md cursor-pointer"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="w-6 text-center text-xs font-bold text-[#F5F5F7] tabular-nums">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          disabled={atStockLimit}
                          onClick={() => updateQuantity(item.cartItemId, item.quantity + 1)}
                          className="w-6 h-6 flex items-center justify-center text-[#B4B4BE] hover:text-[#F5F5F7] disabled:opacity-35 disabled:cursor-not-allowed hover:bg-white/10 rounded-md cursor-pointer"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </>
            )}
          </div>

          {/* Mix & Match Live Banner + Totals + Pay Button */}
          <div className="pt-3 border-t border-white/10 space-y-2.5">
            {(mixMatchResult.appliedBundles.length > 0 || nearMissMixMatch.length > 0) && (
              <div className="space-y-1.5 max-h-24 overflow-y-auto">
                {mixMatchResult.appliedBundles.map((b) => (
                  <div
                    key={b.promoId}
                    className="px-2.5 py-1.5 rounded-xl bg-emerald-500/12 border border-emerald-500/30 flex items-center justify-between gap-2 text-[11px]"
                  >
                    <span className="font-bold text-emerald-300 flex items-center gap-1 truncate">
                      <Layers className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">{b.promoName} ({b.itemsDiscountedCount} pcs)</span>
                    </span>
                    <span className="font-extrabold text-emerald-300 tabular-nums shrink-0">
                      -Rp {b.discount.toLocaleString('id-ID')}
                    </span>
                  </div>
                ))}
                {nearMissMixMatch.map((prog) => (
                  <div
                    key={prog.promo.id}
                    className="px-2.5 py-1.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-[10px] text-amber-200 flex items-center justify-between gap-2"
                  >
                    <span className="truncate">
                      Mix &amp; Match: +{prog.remainingQty} pcs lagi jadi Rp{' '}
                      {prog.promoPricePerItem.toLocaleString('id-ID')}/pcs
                    </span>
                    <span className="font-bold tabular-nums shrink-0">
                      {prog.currentEligibleQty}/{prog.minQty}
                    </span>
                  </div>
                ))}
              </div>
            )}

            <div className="space-y-1.5 text-xs text-[#B4B4BE]">
              <div className="flex justify-between">
                <span className="text-[#9A9AA6]">Subtotal</span>
                <span className="font-bold text-[#F5F5F7] tabular-nums">
                  Rp {subtotal.toLocaleString('id-ID')}
                </span>
              </div>

              {mixMatchDiscount > 0 && (
                <div className="flex justify-between text-emerald-400 font-semibold">
                  <span>Diskon Mix &amp; Match</span>
                  <span className="tabular-nums">-Rp {mixMatchDiscount.toLocaleString('id-ID')}</span>
                </div>
              )}

              <div className="flex justify-between items-center">
                <span className="text-[#9A9AA6]">Potongan Kasir</span>
                <input
                  type="number"
                  min={0}
                  placeholder="0"
                  value={discountAmount || ''}
                  onChange={(e) => setDiscountAmount(Math.max(0, Number(e.target.value) || 0))}
                  className="w-28 text-right text-xs px-2.5 py-1 bg-[#1C1C22] border border-white/10 rounded-lg font-bold text-[#FF7847] focus:outline-hidden focus:border-[#FF4500] tabular-nums"
                />
              </div>

              <div className="flex justify-between items-center text-sm font-heading font-extrabold text-[#F5F5F7] pt-1.5 border-t border-white/10">
                <span>Total Tagihan</span>
                <span className="text-base text-[#FF5A1F] tabular-nums">
                  Rp {total.toLocaleString('id-ID')}
                </span>
              </div>
            </div>

            <button
              id="btn-pos-pay"
              type="button"
              disabled={posCart.length === 0}
              onClick={() => setIsPaymentModalOpen(true)}
              className="w-full clay-button-primary py-3 px-4 flex items-center justify-between text-sm font-extrabold shadow-lg disabled:opacity-45 disabled:pointer-events-none cursor-pointer"
            >
              <div className="flex items-center gap-2">
                <CreditCard className="w-4 h-4" />
                <span>Bayar Sekarang</span>
              </div>
              <span className="tabular-nums">Rp {total.toLocaleString('id-ID')}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Hold Note Input Modal (iFrame-safe replacement for prompt()) */}
      <Modal
        isOpen={isHoldNoteModalOpen}
        onClose={() => setIsHoldNoteModalOpen(false)}
        title="Tahan Pesanan (Hold)"
        subtitle="Beri label agar mudah dikenali saat di-Recall nanti"
        maxWidth="max-w-sm"
        floating
      >
        <form onSubmit={confirmHoldOrder} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-[#D1D1DA] mb-1.5">
              Catatan / Identitas Meja / Pelanggan
            </label>
            <input
              type="text"
              autoFocus
              value={holdNoteInput}
              onChange={(e) => setHoldNoteInput(e.target.value)}
              placeholder="Cth: Meja 3 / Kakak Jaket Hitam"
              className="w-full text-xs px-3.5 py-2.5 rounded-xl bg-[#1C1C22] text-[#F5F5F7] placeholder:text-[#787885] border border-white/10 focus:outline-hidden focus:border-[#FF4500] focus:ring-1 focus:ring-[#FF4500]"
            />
          </div>
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setIsHoldNoteModalOpen(false)}
              className="px-4 py-2 rounded-xl border border-white/15 text-xs font-bold text-[#B4B4BE] hover:bg-white/5 cursor-pointer"
            >
              Batal
            </button>
            <button type="submit" className="clay-button-primary px-4 py-2 text-xs font-extrabold cursor-pointer">
              Parkir Pesanan
            </button>
          </div>
        </form>
      </Modal>

      {/* Modifiers Dialog (Standard products) */}
      <ProductModifierModal
        product={modifierModalProduct}
        modifierGroups={modifierGroups}
        categories={categories}
        cartItems={posCart}
        promos={promos}
        isOpen={!!modifierModalProduct}
        onClose={() => setModifierModalProduct(null)}
        onAddToCart={handleAddLineItem}
      />

      {/* Portion Builder Dialog (Identical to Customer Storefront) */}
      <PortionConfigModal
        isOpen={!!portionModalState}
        onClose={() => setPortionModalState(null)}
        category={portionModalState?.category || null}
        initialProduct={portionModalState?.initialProduct || null}
        editingPortion={portionModalState?.editingPortion || null}
        editingPortionNumber={portionModalState?.editingPortionNumber}
        allProducts={products}
        modifierGroups={modifierGroups}
        cartItems={posCart}
        promos={promos}
        onSavePortion={handleSavePortion}
      />

      {/* POS Payment Dialog */}
      <PosPaymentModal
        isOpen={isPaymentModalOpen}
        onClose={() => setIsPaymentModalOpen(false)}
        items={posCart}
        products={products}
        modifierGroups={modifierGroups}
        subtotal={subtotal}
        mixMatchDiscount={mixMatchDiscount}
        manualDiscount={discountAmount}
        total={total}
        cashierName={adminProfile?.name || 'Kasir'}
        cashierId={adminProfile?.uid || 'CASHIER_POS'}
        settings={settings}
        onUpdateCartItems={(revalidated) => setPosCart(revalidated)}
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

### File: `src/components/pos/ThermalReceiptModal.tsx`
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
  Loader2,
  Bluetooth,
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
                  className={`text-[10px] px-1.5 py-0.5 rounded-full font-extrabold ${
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

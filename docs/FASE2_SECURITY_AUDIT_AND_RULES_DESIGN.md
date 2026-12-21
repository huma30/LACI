# LACI POS — Audit & Rancangan Keamanan Firestore (Fase 2)

- **Aplikasi:** Laci — POS Kasir
- **Firebase Project ID:** `gen-lang-client-0811418613`
- **Firestore Database ID:** `ai-studio-5ea0b6db-9e21-4845-8f40-befc36be1391`
- **Repository Namespace:** `/repositories/laci/...` (`FIREBASE_REPOSITORY_ID = 'laci'`)
- **Owner Email:** `huma301123@gmail.com` (`SUPER_ADMIN`)
- **Status Dokumen:** Rancangan Revisi Fase 2 (Menunggu Persetujuan Implementasi Fase 3 — belum mengubah `firestore.rules`, belum deploy, Free Access dev masih dipertahankan sesuai batasan).

---

## Ringkasan Eksekutif & Temuan Audit Aktual

Berdasarkan pemeriksaan langsung terhadap `firestore.rules`, `firebase-blueprint.json`, `src/types/index.ts`, `src/context/AuthContext.tsx`, `src/services/firestoreService.ts`, `src/services/firebaseRepo.ts`, `src/utils/authHelpers.ts`, `src/components/pos/PosPaymentModal.tsx`, dan `src/components/admin/AdminPanelLayout.tsx`, ditemukan celah kritis berikut pada aturan Firestore saat ini:

1. **Koleksi Katalog, Promo, Laporan, dan Held Orders Terbuka untuk Tulis/Hapus Tanpa Login** (`firestore.rules:363-408, 479-491`): `categories`, `modifierGroups`, `products`, `promos`, `heldOrders`, `promotionSnapshots`, dan `analyticsDaily` dapat ditulis atau dihapus secara anonim hanya dengan `apiKey` publik.
2. **Kebocoran Data Pesanan (`orders.list`) & Perubahan Status Tanpa Login** (`firestore.rules:459-477`): `allow list` pada `orders` terbuka untuk publik (membocorkan PII pesanan `WEB` seperti nama, WhatsApp, dan alamat) serta `allow update` tidak mengecek autentikasi.
3. **Pengaturan Toko (`settings/general`) & `orderCounter` Terbuka untuk Tulis Publik** (`firestore.rules:352-361`): Penyerang dapat menimpa rekening bank, QRIS, maupun nomor WhatsApp admin.
4. **Tidak Ada Isolasi Role `SUPER_ADMIN`, `ADMIN`, & `MANAGER` di Level Database** (`firestore.rules:49-54, 330-349`): Fungsi `isAdmin()` menyamakan ketiga role tersebut, sehingga jika UI dilewati, `MANAGER` atau `ADMIN` dapat menonaktifkan/menghapus dokumen `OWNER` (`/admins/{ownerUid}`), mempromosikan diri ke `SUPER_ADMIN`, mengubah pengaturan toko, atau membatalkan/void pesanan.
5. **Isolasi `tenantId` Belum Ditegakkan di `/admins` dan Koleksi Operasional** (`firestore.rules:61-72`): `isValidAdminProfile` belum mengizinkan field `tenantId`, dan koleksi operasional belum memverifikasi kecocokan `tenantId` staf dengan `repoId`.
6. **Held Orders & Pelanggan (`customers`) Terlalu Permisif**: `heldOrders` belum di-scope ke pembuat (`createdByUid`) dan `tenantId`; `customers` masih membuka `list` untuk kasir.
7. **Kesenjangan Transaksi Kasir & Penyesuaian Stok terhadap Rules Ketat**: `createOrder` (`firestoreService.ts:458-495`) dan `handleQuickAdjustStock` (`AdminPanelLayout.tsx:560-569`) membutuhkan mekanisme *action-based update* terikat atomik (`lastStockOrderId`, `lastStockAuditId`, `lastOrderId`, `cashierUid`) agar tetap berjalan setelah akses katalog dikunci.

---

## A. Matriks Izin Final Empat Role untuk Setiap Koleksi

**Prinsip dasar seluruh akses:**
- **Anonim / Belum Login / Email Belum Terverifikasi / `isActive == false`**: **Ditolak (`TIDAK DIIZINKAN`)** pada seluruh koleksi operasional maupun RBAC.
- **Isolasi Tenant:** Seluruh akses ke `/repositories/{repoId}/...` mensyaratkan `actorTenantId() == repoId` (`'laci'`), sehingga akses lintas tenant selalu ditolak.
- **Pemisahan Granular:** Hak `get`, `list`, `create`, `update`, dan `delete` dipisahkan sesuai kebutuhan operasional.

| Koleksi / Path | Operasi | Anonim / Unverified | `CASHIER` | `MANAGER` | `ADMIN` | `SUPER_ADMIN` (OWNER) |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| `/test/connection` | `get` | Tidak | Ya | Ya | Ya | Ya |
| `/admins/{adminId}` | `get` | Tidak | Milik sendiri | Milik sendiri | Semua staf di tenant | Semua staf di tenant |
| `/admins/{adminId}` | `list` | Tidak | Tidak | Tidak | Ya (dalam tenant) | Ya (dalam tenant) |
| `/admins/{adminId}` | `create` | Tidak | Tidak | Tidak | Hanya `MANAGER`/`CASHIER` di tenant (bukan `SUPER_ADMIN`/`ADMIN`) | Bootstrap diri (`OWNER`) atau `ADMIN`/`MANAGER`/`CASHIER` di tenant |
| `/admins/{adminId}` | `update` | Tidak | Hanya `lastLoginAt`, `updatedAt` diri sendiri | Hanya `lastLoginAt`, `updatedAt` diri sendiri | Hanya `MANAGER`/`CASHIER` di tenant (`OWNER` & sesama `ADMIN` dilindungi) + `lastLoginAt` diri sendiri | Non-OWNER di tenant + `lastLoginAt` diri sendiri (role `SUPER_ADMIN` OWNER terkunci) |
| `/admins/{adminId}` | `delete` | Tidak | Tidak | Tidak | Hanya `MANAGER`/`CASHIER` di tenant | Non-OWNER di tenant (tidak bisa hapus diri sendiri) |
| `settings/general` | `get` | Tidak | Ya | Ya | Ya | Ya |
| `settings/general` | `list` | Tidak | Tidak | Tidak | Ya | Ya |
| `settings/general` | `create`, `update` | Tidak | Tidak | Tidak | Ya | Ya |
| `settings/general` | `delete` | Tidak | Tidak | Tidak | Tidak | Tidak |
| `settings/orderCounter` | `get` | Tidak | Ya (checkout) | Ya | Ya | Ya |
| `settings/orderCounter` | `list` | Tidak | Tidak | Tidak | Ya | Ya |
| `settings/orderCounter` | `create` | Tidak | Hanya inisial `lastNumber == 1` terikat atomik ke order baru | Sama | Ya | Ya |
| `settings/orderCounter` | `update` | Tidak | Hanya `lastNumber == old + 1` terikat atomik ke order baru | Sama | Sama | Sama |
| `settings/orderCounter` | `delete` | Tidak | Tidak | Tidak | Tidak | Tidak |
| `categories` | `get`, `list` | Tidak | Ya | Ya | Ya | Ya |
| `categories` | `create`, `update`, `delete` | Tidak | Tidak | Tidak | Ya | Ya |
| `modifierGroups` | `get`, `list` | Tidak | Ya | Ya | Ya | Ya |
| `modifierGroups` | `create`, `delete` | Tidak | Tidak | Tidak | Ya | Ya |
| `modifierGroups` | `update` | Tidak | Hanya `items`, `lastStockOrderId`, `updatedAt` terikat atomik ke order baru | Sama | Ya (penuh) | Ya (penuh) |
| `products` | `get`, `list` | Tidak | Ya | Ya | Ya | Ya |
| `products` | `create`, `delete` | Tidak | Tidak | Tidak | Ya | Ya |
| `products` | `update` | Tidak | Hanya pengurangan `stock` (`< old`), `isAvailable == (stock > 0)`, `lastStockOrderId`, `updatedAt` terikat atomik ke order baru | Hanya penyesuaian `stock`, `stockEnabled`, `isAvailable`, `lastStockAuditId`, `updatedAt` terikat atomik ke `auditLogs` (harga/nama/tier terkunci) | Ya (penuh) | Ya (penuh) |
| `product_names`, `product_skus` | `get` / `list` | Tidak | `get`: Ya / `list`: Tidak | `get`: Ya / `list`: Tidak | `get`: Ya / `list`: Ya | `get`: Ya / `list`: Ya |
| `product_names`, `product_skus` | `create`, `update`, `delete` | Tidak | Tidak | Tidak | Ya | Ya |
| `promos` | `get`, `list` | Tidak | Ya (baca saja) | Ya | Ya | Ya |
| `promos` | `create`, `update` | Tidak | **Tidak** | Ya | Ya | Ya |
| `promos` | `delete` | Tidak | **Tidak** | Tidak | Ya | Ya |
| `promotionSnapshots` | `get`, `list` | Tidak | Tidak | Ya | Ya | Ya |
| `promotionSnapshots` | `create` | Tidak | Hanya terikat atomik ke order baru milik kasir (`existsAfter` & `getAfter`) | Sama | Sama | Sama |
| `promotionSnapshots` | `update`, `delete` | Tidak | Tidak | Tidak | Tidak (permanen) | Tidak (permanen) |
| `customers` | `get` | Tidak | Ya (lookup per ID dokumen) | Ya | Ya | Ya |
| `customers` | `list` | Tidak | **Tidak** (cegah scraping PII massal) | Ya | Ya | Ya |
| `customers` | `create` | Tidak | Ya (`pointsBalance == 0`, `totalSpent == 0`) | Ya (`pointsBalance == 0`, `totalSpent == 0`) | Ya | Ya |
| `customers` | `update` | Tidak | Hanya perubahan poin/kunjungan atomik terkait order atau `pointRedemptions` (nama & WA terkunci) | Sama | Ya (termasuk edit nama/WA) | Ya (termasuk edit nama/WA) |
| `customers` | `delete` | Tidak | Tidak | Tidak | Ya | Ya |
| `pointLedger`, `pointRedemptions` | `get`, `list` | Tidak | Hanya milik `adminId == uid` | Hanya milik `adminId == uid` | Ya | Ya |
| `pointLedger`, `pointRedemptions` | `create` | Tidak | Ya (`adminId == uid`) | Ya (`adminId == uid`) | Ya | Ya |
| `pointLedger`, `pointRedemptions` | `update`, `delete` | Tidak | Tidak | Tidak | Tidak (permanen) | Tidak (permanen) |
| `orders` | `get`, `list` | Tidak | Ya (dalam tenant) | Ya (dalam tenant) | Ya (dalam tenant) | Ya (dalam tenant) |
| `orders` | `create` | Tidak | Hanya `source == 'POS'`, `cashierUid == uid`, `status in ['COMPLETED', 'CONFIRMED']` | Sama (`POS`) | Ya (`POS` / `WEB`) | Ya (`POS` / `WEB`) |
| `orders` | `update` | Tidak | Hanya kemajuan status aktif (`PENDING→CONFIRMED→PREPARING→READY→COMPLETED`), **bukan** `COMPLETED`/`CANCELLED`/`VOIDED` | Sama seperti `CASHIER` (tidak boleh `CANCELLED`/`VOIDED` dan tidak menyentuh `COMPLETED`) | Hanya `status` (`→CANCELLED`/`VOIDED` atau maju aktif) & `notes`; field finansial/historis terkunci permanen; `CANCELLED`/`VOIDED` bersifat final | Sama seperti `ADMIN` |
| `orders` | `delete` | Tidak | Tidak | Tidak | Tidak (permanen) | Tidak (permanen) |
| `heldOrders` | `get`, `list` | Tidak | Hanya milik sendiri (`createdByUid == uid`) dalam tenant | Semua dalam tenant | Semua dalam tenant | Semua dalam tenant |
| `heldOrders` | `create` | Tidak | Ya (`createdByUid == uid`, `tenantId == repoId`) | Ya | Ya | Ya |
| `heldOrders` | `update` | Tidak | Tidak | Tidak | Tidak | Tidak |
| `heldOrders` | `delete` | Tidak | Hanya milik sendiri (`createdByUid == uid`) | Semua dalam tenant | Semua dalam tenant | Semua dalam tenant |
| `analyticsDaily` | `get`, `list` | Tidak | **Tidak** | Ya | Ya | Ya |
| `analyticsDaily` | `create`, `update` | Tidak | Hanya inkremen `totalOrders == old + 1` dan `totalRevenue == old + order.total` terikat atomik ke order baru | Sama | Sama | Sama |
| `analyticsDaily` | `delete` | Tidak | Tidak | Tidak | Tidak (permanen) | Tidak (permanen) |
| `deliveryAreas`, `banners`, `platformLinks`, `rewards` | `get`, `list` | Tidak | Ya | Ya | Ya | Ya |
| `deliveryAreas`, `banners`, `platformLinks`, `rewards` | `create`, `update`, `delete` | Tidak | Tidak | Tidak | Ya | Ya |
| `auditLogs` | `get`, `list` | Tidak | Tidak | Tidak | Ya | Ya |
| `auditLogs` | `create` | Tidak | Ya (`actorId == uid`, `tenantId == repoId`) | Ya (`actorId == uid`, `tenantId == repoId`) | Ya (`actorId == uid`, `tenantId == repoId`) | Ya (`actorId == uid`, `tenantId == repoId`) |
| `auditLogs` | `update`, `delete` | Tidak | Tidak | Tidak | Tidak (permanen) | Tidak (permanen) |

---

## B. Rancangan Lengkap Firestore Rules (Target Produksi)

> **Catatan transisi:** Kode di bawah ini adalah **rancangan target produksi (Zero-Trust tanpa akses anonim)**. Belum diterapkan ke `firestore.rules` dan tidak boleh di-deploy sebelum perubahan kode Fase 3 dan penghapusan mode uji Free Access disetujui.

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {

    // Default-deny global catch-all
    match /{document=**} {
      allow read, write: if false;
    }

    // =========================================================
    // 1. PRIMITIVES & TENANT IDENTITY HELPERS
    // =========================================================
    function incoming() {
      return request.resource.data;
    }

    function existing() {
      return resource.data;
    }

    function isValidId(id) {
      return id is string && id.size() >= 1 && id.size() <= 128 && id.matches('^[a-zA-Z0-9_\\-]+$');
    }

    function isSupportedRepo(repoId) {
      return repoId == 'laci';
    }

    function isSignedIn() {
      return request.auth != null;
    }

    function isVerified() {
      return isSignedIn() && request.auth.token.email_verified == true;
    }

    function ownerEmail() {
      return 'huma301123@gmail.com';
    }

    function isOwnerAuth() {
      return isVerified() && request.auth.token.email == ownerEmail();
    }

    function adminDocPath(uid) {
      return /databases/$(database)/documents/admins/$(uid);
    }

    function hasActiveAdminRecord() {
      return isVerified()
        && exists(adminDocPath(request.auth.uid))
        && get(adminDocPath(request.auth.uid)).data.isActive == true;
    }

    function actorAdminData() {
      return get(adminDocPath(request.auth.uid)).data;
    }

    function actorRole() {
      return isOwnerAuth()
        ? 'SUPER_ADMIN'
        : (hasActiveAdminRecord() ? actorAdminData().role : '');
    }

    // Mengambil tenantId otoritatif dari dokumen /admins/{uid}; fallback 'laci' hanya untuk bootstrap Owner
    function actorTenantId() {
      return hasActiveAdminRecord() && ('tenantId' in actorAdminData())
        ? actorAdminData().tenantId
        : (isOwnerAuth() ? 'laci' : '');
    }

    function belongsToTenant(repoId) {
      return isSupportedRepo(repoId)
        && isVerified()
        && (isOwnerAuth() || hasActiveAdminRecord())
        && actorTenantId() == repoId;
    }

    function isOwner(repoId) {
      return belongsToTenant(repoId) && actorRole() == 'SUPER_ADMIN';
    }

    function isStoreAdmin(repoId) {
      return belongsToTenant(repoId) && actorRole() in ['SUPER_ADMIN', 'ADMIN'];
    }

    function isPureAdmin(repoId) {
      return belongsToTenant(repoId) && actorRole() == 'ADMIN';
    }

    function isManagerOrAbove(repoId) {
      return belongsToTenant(repoId) && actorRole() in ['SUPER_ADMIN', 'ADMIN', 'MANAGER'];
    }

    function isCashierOrAbove(repoId) {
      return belongsToTenant(repoId)
        && actorRole() in ['SUPER_ADMIN', 'ADMIN', 'MANAGER', 'CASHIER'];
    }

    function isTargetOwnerData(data) {
      return data.role == 'SUPER_ADMIN' || data.email == ownerEmail();
    }

    function isOptionalTs(data, field) {
      return !(field in data) || (data[field] is string && data[field].size() <= 64);
    }

    function isMatchingDocTenantOnRead(data, repoId) {
      return !('tenantId' in data) || data.tenantId == repoId;
    }

    function isValidCreateTenant(data, repoId) {
      return ('tenantId' in data) && data.tenantId == repoId;
    }

    function isValidUpdateTenant(inData, exData, repoId) {
      return (!('tenantId' in exData) && isValidCreateTenant(inData, repoId))
        || (('tenantId' in exData) && exData.tenantId == repoId && ('tenantId' in inData) && inData.tenantId == repoId);
    }

    // =========================================================
    // 2. ENTITY VALIDATION BLUEPRINTS
    // =========================================================
    function isValidAdminProfile(data, targetAdminId) {
      return data.keys().hasAll(['uid', 'tenantId', 'email', 'name', 'role', 'isActive'])
        && data.keys().hasOnly([
          'uid', 'tenantId', 'email', 'name', 'role', 'isActive',
          'createdAt', 'updatedAt', 'lastLoginAt'
        ])
        && isValidId(targetAdminId)
        && data.uid == targetAdminId
        && isSupportedRepo(data.tenantId)
        && data.email is string && data.email.size() >= 3 && data.email.size() <= 160
        && data.name is string && data.name.size() >= 1 && data.name.size() <= 100
        && data.role in ['SUPER_ADMIN', 'ADMIN', 'MANAGER', 'CASHIER']
        && data.isActive is bool
        && (data.email == ownerEmail() ? data.role == 'SUPER_ADMIN' : data.role != 'SUPER_ADMIN')
        && isOptionalTs(data, 'createdAt')
        && isOptionalTs(data, 'updatedAt')
        && isOptionalTs(data, 'lastLoginAt');
    }

    function isValidOrderCounter(data, repoId) {
      return data.keys().hasAll(['lastNumber', 'updatedAt'])
        && data.keys().hasOnly(['tenantId', 'lastNumber', 'lastOrderId', 'updatedAt'])
        && (!('tenantId' in data) || data.tenantId == repoId)
        && data.lastNumber is number && data.lastNumber >= 1
        && (!('lastOrderId' in data) || isValidId(data.lastOrderId))
        && data.updatedAt is string && data.updatedAt.size() <= 64;
    }

    function isValidStoreSettings(data, repoId) {
      return data.keys().hasOnly([
        'id', 'tenantId', 'storeName', 'storeTagline', 'address', 'phone', 'whatsappAdmin',
        'logoUrl', 'receiptLogoUrl', 'qrisImageUrl', 'bankName', 'accountNumber', 'accountHolder',
        'receiptFooter', 'paperWidth', 'autoCutEnabled', 'isOpen',
        'isPointsEnabled', 'pointsEarnRate', 'pointsRedeemRate',
        'minPointRedemption', 'updatedAt'
      ])
        && (!('tenantId' in data) || data.tenantId == repoId)
        && (!('storeName' in data) || (data.storeName is string && data.storeName.size() <= 100))
        && (!('storeTagline' in data) || (data.storeTagline is string && data.storeTagline.size() <= 160))
        && (!('address' in data) || (data.address is string && data.address.size() <= 300))
        && (!('phone' in data) || (data.phone is string && data.phone.size() <= 32))
        && (!('whatsappAdmin' in data) || (data.whatsappAdmin is string && data.whatsappAdmin.size() <= 32))
        && (!('logoUrl' in data) || (data.logoUrl is string && data.logoUrl.size() <= 100000))
        && (!('receiptLogoUrl' in data) || (data.receiptLogoUrl is string && data.receiptLogoUrl.size() <= 100000))
        && (!('qrisImageUrl' in data) || (data.qrisImageUrl is string && data.qrisImageUrl.size() <= 100000))
        && (!('bankName' in data) || (data.bankName is string && data.bankName.size() <= 64))
        && (!('accountNumber' in data) || (data.accountNumber is string && data.accountNumber.size() <= 64))
        && (!('accountHolder' in data) || (data.accountHolder is string && data.accountHolder.size() <= 100))
        && (!('receiptFooter' in data) || (data.receiptFooter is string && data.receiptFooter.size() <= 300))
        && (!('paperWidth' in data) || data.paperWidth in ['58mm', '80mm'])
        && (!('autoCutEnabled' in data) || data.autoCutEnabled is bool)
        && (!('isOpen' in data) || data.isOpen is bool)
        && (!('isPointsEnabled' in data) || data.isPointsEnabled is bool)
        && (!('pointsEarnRate' in data) || (data.pointsEarnRate is number && data.pointsEarnRate >= 0))
        && (!('pointsRedeemRate' in data) || (data.pointsRedeemRate is number && data.pointsRedeemRate >= 1))
        && (!('minPointRedemption' in data) || (data.minPointRedemption is number && data.minPointRedemption >= 0))
        && isOptionalTs(data, 'updatedAt');
    }

    function isValidCategory(data, repoId) {
      return data.keys().hasAll(['name', 'sortOrder', 'isActive'])
        && data.keys().hasOnly([
          'id', 'tenantId', 'name', 'sortOrder', 'isActive',
          'batchModifierEnabled', 'batchModifierGroupId',
          'batchModifierRequired', 'batchModifierMinSelection', 'batchModifierMaxSelection',
          'createdAt', 'updatedAt'
        ])
        && (!('tenantId' in data) || data.tenantId == repoId)
        && data.name is string && data.name.size() >= 1 && data.name.size() <= 80
        && data.sortOrder is number
        && data.isActive is bool
        && (!('batchModifierEnabled' in data) || data.batchModifierEnabled is bool)
        && (!('batchModifierGroupId' in data) || isValidId(data.batchModifierGroupId))
        && (!('batchModifierRequired' in data) || data.batchModifierRequired is bool)
        && (!('batchModifierMinSelection' in data) || (data.batchModifierMinSelection is number && data.batchModifierMinSelection >= 0))
        && (!('batchModifierMaxSelection' in data) || (data.batchModifierMaxSelection is number && data.batchModifierMaxSelection >= 1))
        && isOptionalTs(data, 'createdAt')
        && isOptionalTs(data, 'updatedAt');
    }

    function isValidModifierGroup(data, repoId) {
      return data.keys().hasAll(['name', 'isRequired', 'isActive', 'items'])
        && data.keys().hasOnly([
          'id', 'tenantId', 'name', 'selectionType', 'minSelection', 'maxSelection',
          'isRequired', 'isActive', 'items', 'lastStockOrderId', 'createdAt', 'updatedAt'
        ])
        && (!('tenantId' in data) || data.tenantId == repoId)
        && data.name is string && data.name.size() >= 1 && data.name.size() <= 100
        && (!('selectionType' in data) || data.selectionType in ['SINGLE', 'MULTIPLE'])
        && (!('minSelection' in data) || (data.minSelection is number && data.minSelection >= 0))
        && (!('maxSelection' in data) || (data.maxSelection is number && data.maxSelection >= 1))
        && data.isRequired is bool
        && data.isActive is bool
        && data.items is list && data.items.size() <= 50
        && (data.items.size() == 0 || data.items[0] is map)
        && (!('lastStockOrderId' in data) || isValidId(data.lastStockOrderId))
        && isOptionalTs(data, 'createdAt')
        && isOptionalTs(data, 'updatedAt');
    }

    function isValidProduct(data, repoId) {
      return data.keys().hasAll(['name', 'price', 'categoryId', 'isActive', 'isAvailable'])
        && data.keys().hasOnly([
          'id', 'tenantId', 'name', 'sku', 'description', 'price', 'categoryId', 'imageUrl',
          'isActive', 'isAvailable', 'stockEnabled', 'stock',
          'wholesaleTiers', 'modifierGroupIds',
          'lastStockOrderId', 'lastStockAuditId', 'createdAt', 'updatedAt'
        ])
        && (!('tenantId' in data) || data.tenantId == repoId)
        && data.name is string && data.name.size() >= 1 && data.name.size() <= 120
        && (!('sku' in data) || (data.sku is string && data.sku.size() <= 64))
        && (!('description' in data) || (data.description is string && data.description.size() <= 500))
        && data.price is number && data.price >= 0
        && isValidId(data.categoryId)
        && (!('imageUrl' in data) || (data.imageUrl is string && data.imageUrl.size() <= 100000))
        && data.isActive is bool
        && data.isAvailable is bool
        && (!('stockEnabled' in data) || data.stockEnabled is bool)
        && (!('stock' in data) || (data.stock is number && data.stock >= 0))
        && (!('wholesaleTiers' in data) || (
          data.wholesaleTiers is list && data.wholesaleTiers.size() <= 20
          && (data.wholesaleTiers.size() == 0 || data.wholesaleTiers[0] is map)
        ))
        && (!('modifierGroupIds' in data) || (
          data.modifierGroupIds is list && data.modifierGroupIds.size() <= 20
          && (data.modifierGroupIds.size() == 0 || data.modifierGroupIds[0] is string)
        ))
        && (!('lastStockOrderId' in data) || isValidId(data.lastStockOrderId))
        && (!('lastStockAuditId' in data) || isValidId(data.lastStockAuditId))
        && isOptionalTs(data, 'createdAt')
        && isOptionalTs(data, 'updatedAt');
    }

    function isValidPromo(data, repoId) {
      return data.keys().hasAll(['tenantId', 'name', 'type', 'isActive'])
        && data.keys().hasOnly([
          'id', 'tenantId', 'name', 'description', 'type', 'groupingMode', 'isActive',
          'eligibleCategoryIds', 'eligibleProductIds', 'minTotalQuantity',
          'promoPricePerItem', 'startAt', 'endAt', 'priority', 'conflictPolicy',
          'discountType', 'discountValue', 'createdAt', 'updatedAt'
        ])
        && data.tenantId == repoId
        && data.name is string && data.name.size() >= 1 && data.name.size() <= 100
        && (!('description' in data) || (data.description is string && data.description.size() <= 500))
        && data.type in ['MIX_MATCH', 'PAIR_PRICING', 'BUNDLE_DISCOUNT']
        && (!('groupingMode' in data) || data.groupingMode in ['INDIVIDUAL_PRODUCT', 'SHARED_MIX_MATCH'])
        && data.isActive is bool
        && (!('eligibleCategoryIds' in data) || (
          data.eligibleCategoryIds is list && data.eligibleCategoryIds.size() <= 50
          && (data.eligibleCategoryIds.size() == 0 || data.eligibleCategoryIds[0] is string)
        ))
        && (!('eligibleProductIds' in data) || (
          data.eligibleProductIds is list && data.eligibleProductIds.size() <= 300
          && (data.eligibleProductIds.size() == 0 || data.eligibleProductIds[0] is string)
        ))
        && (!('promoPricePerItem' in data) || (data.promoPricePerItem is number && data.promoPricePerItem >= 0))
        && (!('minTotalQuantity' in data) || (data.minTotalQuantity is number && data.minTotalQuantity >= 2))
        && (!('discountType' in data) || data.discountType in ['PERCENTAGE', 'FIXED_AMOUNT'])
        && (!('discountValue' in data) || (
          data.discountValue is number && data.discountValue >= 0
          && (!('discountType' in data) || data.discountType != 'PERCENTAGE' || data.discountValue <= 100)
        ))
        && isOptionalTs(data, 'startAt')
        && isOptionalTs(data, 'endAt')
        && (!('priority' in data) || (data.priority is number && data.priority >= 1 && data.priority <= 1000))
        && (!('conflictPolicy' in data) || data.conflictPolicy in ['EXCLUSIVE', 'HIGHEST_PRIORITY'])
        && isOptionalTs(data, 'createdAt')
        && isOptionalTs(data, 'updatedAt');
    }

    function isValidPromotionSnapshot(data, repoId) {
      return data.keys().hasAll([
        'transactionId', 'promotionId', 'tenantId', 'promotionName',
        'groupingMode', 'promoUnitPrice', 'normalPriceSnapshot',
        'promoQuantity', 'normalQuantity', 'discountAmount', 'finalAmount', 'createdAt'
      ])
        && data.keys().hasOnly([
          'id', 'transactionId', 'promotionId', 'tenantId', 'promotionName',
          'promotionType', 'groupingMode', 'promoUnitPrice', 'normalPriceSnapshot',
          'promoQuantity', 'normalQuantity', 'discountAmount', 'finalAmount',
          'priority', 'startAt', 'endAt', 'itemBreakdown', 'createdAt'
        ])
        && isValidId(data.transactionId)
        && isValidId(data.promotionId)
        && data.tenantId == repoId
        && data.promotionName is string && data.promotionName.size() >= 1 && data.promotionName.size() <= 100
        && (!('promotionType' in data) || data.promotionType in ['MIX_MATCH', 'PAIR_PRICING', 'BUNDLE_DISCOUNT'])
        && data.groupingMode in ['INDIVIDUAL_PRODUCT', 'SHARED_MIX_MATCH']
        && data.promoUnitPrice is number && data.promoUnitPrice >= 0
        && data.normalPriceSnapshot is number && data.normalPriceSnapshot >= 0
        && data.promoQuantity is number && data.promoQuantity >= 0
        && data.normalQuantity is number && data.normalQuantity >= 0
        && data.promoQuantity + data.normalQuantity >= 1
        && data.discountAmount is number && data.discountAmount >= 0
        && data.finalAmount is number && data.finalAmount >= 0
        && data.discountAmount <= data.normalPriceSnapshot
        && data.finalAmount + data.discountAmount == data.normalPriceSnapshot
        && (!('priority' in data) || (data.priority is number && data.priority >= 1 && data.priority <= 1000))
        && isOptionalTs(data, 'startAt')
        && isOptionalTs(data, 'endAt')
        && (!('itemBreakdown' in data) || (
          data.itemBreakdown is list && data.itemBreakdown.size() <= 120
          && (data.itemBreakdown.size() == 0 || data.itemBreakdown[0] is map)
        ))
        && data.createdAt is string && data.createdAt.size() <= 64;
    }

    function isValidCustomer(data, repoId) {
      return data.keys().hasAll(['name', 'whatsapp', 'pointsBalance'])
        && data.keys().hasOnly([
          'id', 'tenantId', 'name', 'whatsapp', 'pointsBalance', 'totalSpent', 'visitCount',
          'lastOrderId', 'lastRedeemId', 'createdAt', 'updatedAt'
        ])
        && (!('tenantId' in data) || data.tenantId == repoId)
        && data.name is string && data.name.size() >= 1 && data.name.size() <= 100
        && data.whatsapp is string && data.whatsapp.size() >= 3 && data.whatsapp.size() <= 32
        && data.pointsBalance is number && data.pointsBalance >= 0
        && (!('totalSpent' in data) || (data.totalSpent is number && data.totalSpent >= 0))
        && (!('visitCount' in data) || (data.visitCount is number && data.visitCount >= 0))
        && (!('lastOrderId' in data) || isValidId(data.lastOrderId))
        && (!('lastRedeemId' in data) || isValidId(data.lastRedeemId))
        && isOptionalTs(data, 'createdAt')
        && isOptionalTs(data, 'updatedAt');
    }

    function isValidOrderPaymentMath(data) {
      return data.paymentMethod in ['CASH', 'QRIS', 'BANK_TRANSFER', 'MULTI']
        && data.amountPaid is number
        && data.change is number
        && data.change >= 0
        && (
          (data.paymentMethod == 'CASH' && data.amountPaid >= data.total && data.change == data.amountPaid - data.total)
          || (data.paymentMethod in ['QRIS', 'BANK_TRANSFER'] && data.amountPaid == data.total && data.change == 0)
          || (
            data.paymentMethod == 'MULTI'
            && 'splitPayments' in data && data.splitPayments is list
            && data.splitPayments.size() >= 2 && data.splitPayments.size() <= 5
            && data.splitPayments[0] is map
            && data.amountPaid >= data.total
            && data.change == data.amountPaid - data.total
          )
        );
    }

    function isValidOrder(data, repoId) {
      return data.keys().hasAll([
        'orderNumber', 'source', 'status', 'customer', 'serviceType', 'items',
        'subtotal', 'discount', 'deliveryFee', 'total', 'paymentMethod',
        'amountPaid', 'change', 'createdAt'
      ])
        && data.keys().hasOnly([
          'id', 'tenantId', 'orderNumber', 'source', 'status', 'customer', 'serviceType',
          'deliveryAreaName', 'deliveryAreaId', 'items', 'subtotal', 'discount',
          'promoDiscount', 'manualDiscount', 'promotionSnapshots',
          'deliveryFee', 'total', 'paymentMethod', 'amountPaid', 'change',
          'splitPayments', 'cashierUid', 'cashierName', 'idempotencyKey', 'notes',
          'pointsEarned', 'pointsRedeemed', 'createdAt', 'updatedAt'
        ])
        && (!('tenantId' in data) || data.tenantId == repoId)
        && data.orderNumber is string && data.orderNumber.size() >= 3 && data.orderNumber.size() <= 40
        && data.source in ['POS', 'WEB']
        && data.status in ['PENDING', 'CONFIRMED', 'PREPARING', 'READY', 'COMPLETED', 'CANCELLED', 'VOIDED']
        && data.customer is map
        && data.customer.keys().hasAll(['name'])
        && data.customer.keys().hasOnly(['name', 'whatsapp', 'address', 'notes'])
        && data.customer.name is string && data.customer.name.size() >= 1 && data.customer.name.size() <= 100
        && (!('whatsapp' in data.customer) || (data.customer.whatsapp is string && data.customer.whatsapp.size() <= 32))
        && (!('address' in data.customer) || (data.customer.address is string && data.customer.address.size() <= 300))
        && (!('notes' in data.customer) || (data.customer.notes is string && data.customer.notes.size() <= 300))
        && data.serviceType in ['DINE_IN', 'TAKEAWAY', 'DELIVERY']
        && (data.serviceType != 'DELIVERY' || (('address' in data.customer) && data.customer.address.size() >= 3))
        && data.items is list && data.items.size() >= 1 && data.items.size() <= 120
        && data.items[0] is map
        && data.subtotal is number && data.subtotal >= 0
        && data.discount is number && data.discount >= 0 && data.discount <= data.subtotal
        && (!('promoDiscount' in data) || (data.promoDiscount is number && data.promoDiscount >= 0))
        && (!('manualDiscount' in data) || (data.manualDiscount is number && data.manualDiscount >= 0))
        && (!('promoDiscount' in data) || !('manualDiscount' in data) || data.promoDiscount + data.manualDiscount == data.discount)
        && (!('promotionSnapshots' in data) || (
          data.promotionSnapshots is list && data.promotionSnapshots.size() <= 20
          && (data.promotionSnapshots.size() == 0 || data.promotionSnapshots[0] is map)
        ))
        && data.deliveryFee is number && data.deliveryFee >= 0
        && data.total is number && data.total >= 0
        && data.total == data.subtotal - data.discount + data.deliveryFee
        && isValidOrderPaymentMath(data)
        && (!('cashierUid' in data) || isValidId(data.cashierUid))
        && (!('cashierName' in data) || (data.cashierName is string && data.cashierName.size() <= 100))
        && (!('idempotencyKey' in data) || (data.idempotencyKey is string && data.idempotencyKey.size() <= 128))
        && (!('notes' in data) || (data.notes is string && data.notes.size() <= 500))
        && (!('pointsEarned' in data) || (data.pointsEarned is number && data.pointsEarned >= 0))
        && (!('pointsRedeemed' in data) || (data.pointsRedeemed is number && data.pointsRedeemed >= 0))
        && data.createdAt is string && data.createdAt.size() <= 64
        && isOptionalTs(data, 'updatedAt');
    }

    function isValidHeldOrder(data, repoId) {
      return data.keys().hasAll(['tenantId', 'createdByUid', 'note', 'items', 'total', 'heldAt'])
        && data.keys().hasOnly(['id', 'tenantId', 'createdByUid', 'note', 'items', 'total', 'heldAt', 'heldBy'])
        && data.tenantId == repoId
        && isValidId(data.createdByUid)
        && data.note is string && data.note.size() >= 1 && data.note.size() <= 120
        && data.items is list && data.items.size() >= 1 && data.items.size() <= 120
        && data.items[0] is map
        && data.total is number && data.total >= 0
        && data.heldAt is string && data.heldAt.size() <= 64
        && (!('heldBy' in data) || (data.heldBy is string && data.heldBy.size() <= 100));
    }

    function isValidPointRecord(data, repoId) {
      return data.keys().hasAll(['tenantId', 'customerId', 'adminId', 'createdAt'])
        && data.keys().hasOnly([
          'id', 'tenantId', 'customerId', 'orderId', 'type', 'pointsDelta', 'pointsUsed',
          'discountValue', 'adminId', 'adminName', 'description', 'createdAt'
        ])
        && data.tenantId == repoId
        && isValidId(data.customerId)
        && (!('orderId' in data) || isValidId(data.orderId))
        && (!('type' in data) || data.type in ['EARN', 'REDEEM'])
        && (!('pointsDelta' in data) || data.pointsDelta is number)
        && (!('pointsUsed' in data) || (data.pointsUsed is number && data.pointsUsed >= 0))
        && (!('discountValue' in data) || (data.discountValue is number && data.discountValue >= 0))
        && data.adminId == request.auth.uid
        && (!('adminName' in data) || (data.adminName is string && data.adminName.size() <= 100))
        && (!('description' in data) || (data.description is string && data.description.size() <= 300))
        && data.createdAt is string && data.createdAt.size() <= 64;
    }

    function isValidAnalyticsDaily(data, dateKey, repoId) {
      return data.keys().hasAll(['dateKey', 'totalRevenue', 'totalOrders'])
        && data.keys().hasOnly(['tenantId', 'dateKey', 'totalRevenue', 'totalOrders', 'lastOrderId', 'updatedAt'])
        && (!('tenantId' in data) || data.tenantId == repoId)
        && data.dateKey == dateKey
        && data.dateKey.size() == 10
        && data.totalRevenue is number && data.totalRevenue >= 0
        && data.totalOrders is number && data.totalOrders >= 1
        && (!('lastOrderId' in data) || isValidId(data.lastOrderId))
        && isOptionalTs(data, 'updatedAt');
    }

    function isValidAuditLog(data, repoId) {
      return data.keys().hasAll(['tenantId', 'action', 'entityType', 'actorId', 'createdAt'])
        && data.keys().hasOnly([
          'id', 'tenantId', 'action', 'entityType', 'entityId', 'actorId',
          'actorName', 'details', 'createdAt'
        ])
        && data.tenantId == repoId
        && data.action is string && data.action.size() >= 1 && data.action.size() <= 64
        && data.entityType is string && data.entityType.size() >= 1 && data.entityType.size() <= 64
        && (!('entityId' in data) || isValidId(data.entityId))
        && data.actorId == request.auth.uid
        && (!('actorName' in data) || (data.actorName is string && data.actorName.size() <= 100))
        && (!('details' in data) || (data.details is string && data.details.size() <= 1000))
        && data.createdAt is string && data.createdAt.size() <= 64;
    }

    function isValidCatalogAux(data, repoId) {
      return data.keys().hasAll(['tenantId'])
        && data.tenantId == repoId
        && data.keys().size() <= 16
        && isOptionalTs(data, 'createdAt')
        && isOptionalTs(data, 'updatedAt');
    }

    // Helper atomik: order baru yang benar-benar tercipta dalam transaksi yang sama oleh kasir
    function isAtomicNewOrderByActor(repoId, orderId) {
      return isValidId(orderId)
        && !exists(/databases/$(database)/documents/repositories/$(repoId)/orders/$(orderId))
        && existsAfter(/databases/$(database)/documents/repositories/$(repoId)/orders/$(orderId))
        && getAfter(/databases/$(database)/documents/repositories/$(repoId)/orders/$(orderId)).data.cashierUid == request.auth.uid;
    }

    // Helper atomik: audit log baru yang tercipta pada penyesuaian stok Manager
    function isAtomicStockAuditByActor(repoId, auditId, productId) {
      return isValidId(auditId)
        && !exists(/databases/$(database)/documents/repositories/$(repoId)/auditLogs/$(auditId))
        && existsAfter(/databases/$(database)/documents/repositories/$(repoId)/auditLogs/$(auditId))
        && getAfter(/databases/$(database)/documents/repositories/$(repoId)/auditLogs/$(auditId)).data.actorId == request.auth.uid
        && getAfter(/databases/$(database)/documents/repositories/$(repoId)/auditLogs/$(auditId)).data.entityId == productId;
    }

    function isAllowedOrderForwardTransition(fromStatus, toStatus) {
      return (fromStatus == 'PENDING' && toStatus in ['CONFIRMED', 'PREPARING', 'READY', 'COMPLETED'])
        || (fromStatus == 'CONFIRMED' && toStatus in ['PREPARING', 'READY', 'COMPLETED'])
        || (fromStatus == 'PREPARING' && toStatus in ['READY', 'COMPLETED'])
        || (fromStatus == 'READY' && toStatus == 'COMPLETED');
    }

    // =========================================================
    // 3. SYSTEM & RBAC COLLECTIONS
    // =========================================================
    match /test/{docId} {
      allow get: if isSignedIn() && isValidId(docId) && docId == 'connection';
    }

    match /admins/{adminId} {
      allow get: if isValidId(adminId) && isVerified() && (
        request.auth.uid == adminId
        || (
          isStoreAdmin(actorTenantId())
          && isMatchingDocTenantOnRead(existing(), actorTenantId())
        )
      );

      allow list: if isVerified()
        && actorRole() in ['SUPER_ADMIN', 'ADMIN']
        && isMatchingDocTenantOnRead(existing(), actorTenantId());

      allow create: if isValidId(adminId)
        && isValidAdminProfile(incoming(), adminId)
        && (
          // Bootstrap pertama kali oleh OWNER sendiri
          (
            isOwnerAuth()
            && request.auth.uid == adminId
            && incoming().email == ownerEmail()
            && incoming().role == 'SUPER_ADMIN'
            && incoming().isActive == true
          )
          // OWNER membuat ADMIN / MANAGER / CASHIER dalam tenant miliknya
          || (
            isOwner(incoming().tenantId)
            && adminId != request.auth.uid
            && !isTargetOwnerData(incoming())
            && incoming().role in ['ADMIN', 'MANAGER', 'CASHIER']
          )
          // ADMIN hanya membuat MANAGER / CASHIER dalam tenant miliknya (dilarang ADMIN / SUPER_ADMIN)
          || (
            isPureAdmin(incoming().tenantId)
            && adminId != request.auth.uid
            && !isTargetOwnerData(incoming())
            && incoming().role in ['MANAGER', 'CASHIER']
          )
        );

      allow update: if isValidId(adminId)
        && isValidAdminProfile(incoming(), adminId)
        && incoming().uid == existing().uid
        && incoming().email == existing().email
        && (!('createdAt' in existing()) || incoming().createdAt == existing().createdAt)
        && isValidUpdateTenant(incoming(), existing(), incoming().tenantId)
        && (
          // Pembaruan lastLoginAt diri sendiri (tidak bisa ubah role/isActive/tenantId)
          (
            isVerified()
            && request.auth.uid == adminId
            && incoming().role == existing().role
            && incoming().isActive == existing().isActive
            && incoming().diff(existing()).affectedKeys().hasOnly(['lastLoginAt', 'updatedAt', 'tenantId'])
          )
          // OWNER mengelola akun non-OWNER dalam tenant miliknya
          || (
            isOwner(incoming().tenantId)
            && adminId != request.auth.uid
            && !isTargetOwnerData(existing())
            && !isTargetOwnerData(incoming())
            && incoming().role in ['ADMIN', 'MANAGER', 'CASHIER']
          )
          // ADMIN hanya mengelola MANAGER / CASHIER dalam tenant miliknya
          || (
            isPureAdmin(incoming().tenantId)
            && adminId != request.auth.uid
            && !isTargetOwnerData(existing())
            && !isTargetOwnerData(incoming())
            && existing().role in ['MANAGER', 'CASHIER']
            && incoming().role in ['MANAGER', 'CASHIER']
          )
        );

      allow delete: if isValidId(adminId)
        && adminId != request.auth.uid
        && !isTargetOwnerData(existing())
        && (
          isOwner(existing().tenantId)
          || (
            isPureAdmin(existing().tenantId)
            && existing().role in ['MANAGER', 'CASHIER']
          )
        );
    }

    // =========================================================
    // 4. TENANT-SCOPED OPERATIONAL COLLECTIONS (/repositories/{repoId}/...)
    // =========================================================
    match /repositories/{repoId}/settings/{settingId} {
      allow get: if isValidId(settingId) && isCashierOrAbove(repoId) && isMatchingDocTenantOnRead(existing(), repoId);
      allow list: if isStoreAdmin(repoId) && isMatchingDocTenantOnRead(existing(), repoId);

      allow create: if isValidId(settingId) && isValidCreateTenant(incoming(), repoId) && (
        (
          settingId == 'orderCounter'
          && isCashierOrAbove(repoId)
          && isValidOrderCounter(incoming(), repoId)
          && (
            isStoreAdmin(repoId)
            || (
              incoming().lastNumber == 1
              && ('lastOrderId' in incoming())
              && isAtomicNewOrderByActor(repoId, incoming().lastOrderId)
            )
          )
        )
        || (
          settingId != 'orderCounter'
          && isStoreAdmin(repoId)
          && isValidStoreSettings(incoming(), repoId)
        )
      );

      allow update: if isValidId(settingId) && isValidUpdateTenant(incoming(), existing(), repoId) && (
        (
          settingId == 'orderCounter'
          && isCashierOrAbove(repoId)
          && isValidOrderCounter(incoming(), repoId)
          && incoming().lastNumber == existing().lastNumber + 1
          && ('lastOrderId' in incoming())
          && isAtomicNewOrderByActor(repoId, incoming().lastOrderId)
        )
        || (
          settingId != 'orderCounter'
          && isStoreAdmin(repoId)
          && isValidStoreSettings(incoming(), repoId)
        )
      );

      allow delete: if false;
    }

    match /repositories/{repoId}/categories/{categoryId} {
      allow get: if isValidId(categoryId) && isCashierOrAbove(repoId) && isMatchingDocTenantOnRead(existing(), repoId);
      allow list: if isCashierOrAbove(repoId) && isMatchingDocTenantOnRead(existing(), repoId);
      allow create: if isValidId(categoryId) && isStoreAdmin(repoId) && isValidCreateTenant(incoming(), repoId) && isValidCategory(incoming(), repoId);
      allow update: if isValidId(categoryId) && isStoreAdmin(repoId) && isValidUpdateTenant(incoming(), existing(), repoId) && isValidCategory(incoming(), repoId);
      allow delete: if isValidId(categoryId) && isStoreAdmin(repoId);
    }

    match /repositories/{repoId}/modifierGroups/{groupId} {
      allow get: if isValidId(groupId) && isCashierOrAbove(repoId) && isMatchingDocTenantOnRead(existing(), repoId);
      allow list: if isCashierOrAbove(repoId) && isMatchingDocTenantOnRead(existing(), repoId);
      allow create: if isValidId(groupId) && isStoreAdmin(repoId) && isValidCreateTenant(incoming(), repoId) && isValidModifierGroup(incoming(), repoId);

      allow update: if isValidId(groupId) && isValidModifierGroup(incoming(), repoId) && (
        (
          isStoreAdmin(repoId)
          && isValidUpdateTenant(incoming(), existing(), repoId)
        )
        || (
          isCashierOrAbove(repoId)
          && isMatchingDocTenantOnRead(existing(), repoId)
          && incoming().diff(existing()).affectedKeys().hasOnly(['items', 'lastStockOrderId', 'updatedAt'])
          && ('lastStockOrderId' in incoming())
          && isAtomicNewOrderByActor(repoId, incoming().lastStockOrderId)
          && incoming().name == existing().name
          && incoming().isRequired == existing().isRequired
          && incoming().isActive == existing().isActive
        )
      );

      allow delete: if isValidId(groupId) && isStoreAdmin(repoId);
    }

    match /repositories/{repoId}/products/{productId} {
      allow get: if isValidId(productId) && isCashierOrAbove(repoId) && isMatchingDocTenantOnRead(existing(), repoId);
      allow list: if isCashierOrAbove(repoId) && isMatchingDocTenantOnRead(existing(), repoId);
      allow create: if isValidId(productId) && isStoreAdmin(repoId) && isValidCreateTenant(incoming(), repoId) && isValidProduct(incoming(), repoId);

      allow update: if isValidId(productId) && isValidProduct(incoming(), repoId) && (
        // ADMIN & OWNER: penuh untuk katalog
        (
          isStoreAdmin(repoId)
          && isValidUpdateTenant(incoming(), existing(), repoId)
        )
        // MANAGER: penyesuaian stok operasional wajib disertai auditLog atomik (tidak ubah harga/nama/tier)
        || (
          isManagerOrAbove(repoId)
          && isMatchingDocTenantOnRead(existing(), repoId)
          && incoming().diff(existing()).affectedKeys().hasOnly([
            'stock', 'stockEnabled', 'isAvailable', 'lastStockAuditId', 'updatedAt'
          ])
          && ('lastStockAuditId' in incoming())
          && isAtomicStockAuditByActor(repoId, incoming().lastStockAuditId, productId)
          && incoming().price == existing().price
          && incoming().name == existing().name
        )
        // CASHIER: hanya pengurangan stok atomik saat checkout pesanan baru
        || (
          isCashierOrAbove(repoId)
          && isMatchingDocTenantOnRead(existing(), repoId)
          && existing().stockEnabled == true
          && incoming().diff(existing()).affectedKeys().hasOnly([
            'stock', 'isAvailable', 'lastStockOrderId', 'updatedAt'
          ])
          && ('lastStockOrderId' in incoming())
          && isAtomicNewOrderByActor(repoId, incoming().lastStockOrderId)
          && incoming().stock < existing().stock
          && incoming().stock >= 0
          && incoming().isAvailable == (incoming().stock > 0)
        )
      );

      allow delete: if isValidId(productId) && isStoreAdmin(repoId);
    }

    match /repositories/{repoId}/product_names/{nameKey} {
      allow get: if isValidId(nameKey) && isCashierOrAbove(repoId);
      allow list: if isStoreAdmin(repoId);
      allow create: if isValidId(nameKey) && isStoreAdmin(repoId) && isValidCatalogAux(incoming(), repoId);
      allow update: if isValidId(nameKey) && isStoreAdmin(repoId) && isValidCatalogAux(incoming(), repoId);
      allow delete: if isValidId(nameKey) && isStoreAdmin(repoId);
    }

    match /repositories/{repoId}/product_skus/{skuKey} {
      allow get: if isValidId(skuKey) && isCashierOrAbove(repoId);
      allow list: if isStoreAdmin(repoId);
      allow create: if isValidId(skuKey) && isStoreAdmin(repoId) && isValidCatalogAux(incoming(), repoId);
      allow update: if isValidId(skuKey) && isStoreAdmin(repoId) && isValidCatalogAux(incoming(), repoId);
      allow delete: if isValidId(skuKey) && isStoreAdmin(repoId);
    }

    match /repositories/{repoId}/promos/{promoId} {
      allow get: if isValidId(promoId) && isCashierOrAbove(repoId) && isMatchingDocTenantOnRead(existing(), repoId);
      allow list: if isCashierOrAbove(repoId) && isMatchingDocTenantOnRead(existing(), repoId);
      // CASHIER dilarang keras create / update / delete promo
      allow create: if isValidId(promoId) && isManagerOrAbove(repoId) && isValidPromo(incoming(), repoId);
      allow update: if isValidId(promoId) && isManagerOrAbove(repoId) && isValidPromo(incoming(), repoId) && isValidUpdateTenant(incoming(), existing(), repoId);
      allow delete: if isValidId(promoId) && isStoreAdmin(repoId);
    }

    match /repositories/{repoId}/promotionSnapshots/{snapshotId} {
      // Hanya Manager ke atas yang membaca riwayat snapshot promo; CASHIER hanya menulis atomik saat checkout
      allow get: if isValidId(snapshotId) && isManagerOrAbove(repoId) && isMatchingDocTenantOnRead(existing(), repoId);
      allow list: if isManagerOrAbove(repoId) && isMatchingDocTenantOnRead(existing(), repoId);
      allow create: if isValidId(snapshotId)
        && isCashierOrAbove(repoId)
        && isValidPromotionSnapshot(incoming(), repoId)
        && isAtomicNewOrderByActor(repoId, incoming().transactionId);
      allow update, delete: if false;
    }

    match /repositories/{repoId}/customers/{customerId} {
      // CASHIER hanya boleh GET per ID dokumen (phone key), dilarang LIST massal PII pelanggan
      allow get: if isValidId(customerId) && isCashierOrAbove(repoId) && isMatchingDocTenantOnRead(existing(), repoId);
      allow list: if isManagerOrAbove(repoId) && isMatchingDocTenantOnRead(existing(), repoId);
      allow create: if isValidId(customerId)
        && isCashierOrAbove(repoId)
        && isValidCreateTenant(incoming(), repoId)
        && isValidCustomer(incoming(), repoId)
        && (isStoreAdmin(repoId) || (incoming().pointsBalance == 0 && (!('totalSpent' in incoming()) || incoming().totalSpent == 0)));

      allow update: if isValidId(customerId) && isValidCustomer(incoming(), repoId) && (
        (
          isStoreAdmin(repoId)
          && isValidUpdateTenant(incoming(), existing(), repoId)
        )
        || (
          isCashierOrAbove(repoId)
          && isMatchingDocTenantOnRead(existing(), repoId)
          && incoming().name == existing().name
          && incoming().whatsapp == existing().whatsapp
          && incoming().diff(existing()).affectedKeys().hasOnly([
            'pointsBalance', 'totalSpent', 'visitCount', 'lastOrderId', 'lastRedeemId', 'updatedAt'
          ])
          && (
            // Penukaran poin: wajib atomik dengan pointRedemptions baru
            (
              incoming().pointsBalance < existing().pointsBalance
              && ('lastRedeemId' in incoming())
              && isValidId(incoming().lastRedeemId)
              && !exists(/databases/$(database)/documents/repositories/$(repoId)/pointRedemptions/$(incoming().lastRedeemId))
              && existsAfter(/databases/$(database)/documents/repositories/$(repoId)/pointRedemptions/$(incoming().lastRedeemId))
            )
            // Penambahan poin / kunjungan: wajib atomik dengan order baru
            || (
              incoming().pointsBalance >= existing().pointsBalance
              && ('lastOrderId' in incoming())
              && isAtomicNewOrderByActor(repoId, incoming().lastOrderId)
            )
          )
        )
      );

      allow delete: if isValidId(customerId) && isStoreAdmin(repoId);
    }

    match /repositories/{repoId}/pointLedger/{txId} {
      allow get: if isValidId(txId) && isMatchingDocTenantOnRead(existing(), repoId) && (
        isStoreAdmin(repoId)
        || (isCashierOrAbove(repoId) && existing().adminId == request.auth.uid)
      );
      allow list: if isMatchingDocTenantOnRead(existing(), repoId) && (
        isStoreAdmin(repoId)
        || (isCashierOrAbove(repoId) && existing().adminId == request.auth.uid)
      );
      allow create: if isValidId(txId) && isCashierOrAbove(repoId) && isValidPointRecord(incoming(), repoId);
      allow update, delete: if false;
    }

    match /repositories/{repoId}/pointRedemptions/{redeemId} {
      allow get: if isValidId(redeemId) && isMatchingDocTenantOnRead(existing(), repoId) && (
        isStoreAdmin(repoId)
        || (isCashierOrAbove(repoId) && existing().adminId == request.auth.uid)
      );
      allow list: if isMatchingDocTenantOnRead(existing(), repoId) && (
        isStoreAdmin(repoId)
        || (isCashierOrAbove(repoId) && existing().adminId == request.auth.uid)
      );
      allow create: if isValidId(redeemId)
        && isCashierOrAbove(repoId)
        && isValidPointRecord(incoming(), repoId);
      allow update, delete: if false;
    }

    match /repositories/{repoId}/orders/{orderId} {
      allow get: if isValidId(orderId) && isCashierOrAbove(repoId) && isMatchingDocTenantOnRead(existing(), repoId);
      allow list: if isCashierOrAbove(repoId) && isMatchingDocTenantOnRead(existing(), repoId);

      allow create: if isValidId(orderId)
        && isCashierOrAbove(repoId)
        && isValidCreateTenant(incoming(), repoId)
        && isValidOrder(incoming(), repoId)
        && incoming().cashierUid == request.auth.uid
        && (
          (incoming().source == 'POS' && incoming().status in ['COMPLETED', 'CONFIRMED'])
          || (incoming().source == 'WEB' && isStoreAdmin(repoId) && incoming().status == 'PENDING')
        );

      allow update: if isValidId(orderId)
        && isValidOrder(incoming(), repoId)
        && isMatchingDocTenantOnRead(existing(), repoId)
        // Kunci permanen field finansial & jejak historis transaksi
        && incoming().orderNumber == existing().orderNumber
        && incoming().source == existing().source
        && incoming().items == existing().items
        && incoming().subtotal == existing().subtotal
        && incoming().discount == existing().discount
        && incoming().deliveryFee == existing().deliveryFee
        && incoming().total == existing().total
        && incoming().paymentMethod == existing().paymentMethod
        && incoming().amountPaid == existing().amountPaid
        && incoming().change == existing().change
        && incoming().createdAt == existing().createdAt
        && (!('tenantId' in existing()) ? !('tenantId' in incoming()) : incoming().tenantId == existing().tenantId)
        && (!('cashierUid' in existing()) || incoming().cashierUid == existing().cashierUid)
        // Status CANCELLED & VOIDED bersifat final selamanya (bahkan OWNER tidak bisa buka ulang)
        && !(existing().status in ['CANCELLED', 'VOIDED'])
        && (
          // ADMIN & OWNER: boleh ubah ke CANCELLED/VOIDED (termasuk dari COMPLETED) atau majukan status aktif
          (
            isStoreAdmin(repoId)
            && incoming().diff(existing()).affectedKeys().hasOnly(['status', 'notes', 'updatedAt'])
            && (
              incoming().status in ['CANCELLED', 'VOIDED']
              || isAllowedOrderForwardTransition(existing().status, incoming().status)
            )
          )
          // CASHIER & MANAGER: hanya boleh memajukan order aktif, dilarang sentuh COMPLETED & dilarang CANCEL/VOID
          || (
            isCashierOrAbove(repoId)
            && existing().status != 'COMPLETED'
            && isAllowedOrderForwardTransition(existing().status, incoming().status)
            && incoming().diff(existing()).affectedKeys().hasOnly(['status', 'updatedAt'])
          )
        );

      allow delete: if false;
    }

    match /repositories/{repoId}/heldOrders/{holdId} {
      allow get: if isValidId(holdId)
        && isMatchingDocTenantOnRead(existing(), repoId)
        && (
          isManagerOrAbove(repoId)
          || (isCashierOrAbove(repoId) && existing().createdByUid == request.auth.uid)
        );
      allow list: if isMatchingDocTenantOnRead(existing(), repoId)
        && (
          isManagerOrAbove(repoId)
          || (isCashierOrAbove(repoId) && existing().createdByUid == request.auth.uid)
        );
      allow create: if isValidId(holdId)
        && isCashierOrAbove(repoId)
        && isValidHeldOrder(incoming(), repoId)
        && incoming().createdByUid == request.auth.uid;
      allow update: if false;
      allow delete: if isValidId(holdId)
        && isMatchingDocTenantOnRead(existing(), repoId)
        && (
          isManagerOrAbove(repoId)
          || (isCashierOrAbove(repoId) && existing().createdByUid == request.auth.uid)
        );
    }

    match /repositories/{repoId}/analyticsDaily/{dateKey} {
      // Hanya Manager ke atas yang membaca laporan penjualan harian
      allow get: if isValidId(dateKey) && isManagerOrAbove(repoId) && isMatchingDocTenantOnRead(existing(), repoId);
      allow list: if isManagerOrAbove(repoId) && isMatchingDocTenantOnRead(existing(), repoId);

      allow create: if isValidId(dateKey)
        && isCashierOrAbove(repoId)
        && isValidCreateTenant(incoming(), repoId)
        && isValidAnalyticsDaily(incoming(), dateKey, repoId)
        && incoming().totalOrders == 1
        && ('lastOrderId' in incoming())
        && isAtomicNewOrderByActor(repoId, incoming().lastOrderId)
        && incoming().totalRevenue == getAfter(/databases/$(database)/documents/repositories/$(repoId)/orders/$(incoming().lastOrderId)).data.total;

      allow update: if isValidId(dateKey)
        && isCashierOrAbove(repoId)
        && isValidUpdateTenant(incoming(), existing(), repoId)
        && isValidAnalyticsDaily(incoming(), dateKey, repoId)
        && ('lastOrderId' in incoming())
        && isAtomicNewOrderByActor(repoId, incoming().lastOrderId)
        && incoming().totalOrders == existing().totalOrders + 1
        && incoming().totalRevenue == existing().totalRevenue + getAfter(/databases/$(database)/documents/repositories/$(repoId)/orders/$(incoming().lastOrderId)).data.total;

      allow delete: if false;
    }

    match /repositories/{repoId}/deliveryAreas/{areaId} {
      allow get: if isValidId(areaId) && isCashierOrAbove(repoId) && isMatchingDocTenantOnRead(existing(), repoId);
      allow list: if isCashierOrAbove(repoId) && isMatchingDocTenantOnRead(existing(), repoId);
      allow create, update: if isValidId(areaId) && isStoreAdmin(repoId) && isValidCatalogAux(incoming(), repoId);
      allow delete: if isValidId(areaId) && isStoreAdmin(repoId);
    }

    match /repositories/{repoId}/banners/{bannerId} {
      allow get: if isValidId(bannerId) && isCashierOrAbove(repoId) && isMatchingDocTenantOnRead(existing(), repoId);
      allow list: if isCashierOrAbove(repoId) && isMatchingDocTenantOnRead(existing(), repoId);
      allow create, update: if isValidId(bannerId) && isStoreAdmin(repoId) && isValidCatalogAux(incoming(), repoId);
      allow delete: if isValidId(bannerId) && isStoreAdmin(repoId);
    }

    match /repositories/{repoId}/platformLinks/{linkId} {
      allow get: if isValidId(linkId) && isCashierOrAbove(repoId) && isMatchingDocTenantOnRead(existing(), repoId);
      allow list: if isCashierOrAbove(repoId) && isMatchingDocTenantOnRead(existing(), repoId);
      allow create, update: if isValidId(linkId) && isStoreAdmin(repoId) && isValidCatalogAux(incoming(), repoId);
      allow delete: if isValidId(linkId) && isStoreAdmin(repoId);
    }

    match /repositories/{repoId}/rewards/{rewardId} {
      allow get: if isValidId(rewardId) && isCashierOrAbove(repoId) && isMatchingDocTenantOnRead(existing(), repoId);
      allow list: if isCashierOrAbove(repoId) && isMatchingDocTenantOnRead(existing(), repoId);
      allow create, update: if isValidId(rewardId) && isStoreAdmin(repoId) && isValidCatalogAux(incoming(), repoId);
      allow delete: if isValidId(rewardId) && isStoreAdmin(repoId);
    }

    match /repositories/{repoId}/auditLogs/{logId} {
      allow get: if isValidId(logId) && isStoreAdmin(repoId) && isMatchingDocTenantOnRead(existing(), repoId);
      allow list: if isStoreAdmin(repoId) && isMatchingDocTenantOnRead(existing(), repoId);
      allow create: if isValidId(logId) && isCashierOrAbove(repoId) && isValidAuditLog(incoming(), repoId);
      allow update, delete: if false;
    }
  }
}
```

---

## C. Penjelasan Fungsi Keamanan & Validasi Tenant

1. **Identitas & Verifikasi (`isSignedIn`, `isVerified`, `ownerEmail`, `isOwnerAuth`)**
   - Menjamin seluruh akses membutuhkan autentikasi valid sekaligus status `email_verified == true`. Serangan *spoofing* menggunakan alamat email Owner sebelum verifikasi ditolak.
2. **Pemecahan Role (`isOwner`, `isPureAdmin`, `isStoreAdmin`, `isManagerOrAbove`, `isCashierOrAbove`)**
   - Memisahkan wewenang keempat role secara tegas di server:
     - `isOwner`: mutlak untuk `SUPER_ADMIN` (`huma301123@gmail.com`).
     - `isPureAdmin`: khusus `ADMIN`; diblokir dari pengangkatan `SUPER_ADMIN`/`ADMIN` maupun modifikasi dokumen `OWNER` dan sesama `ADMIN`.
     - `isStoreAdmin`: `SUPER_ADMIN` atau `ADMIN` untuk pengelolaan katalog, pengaturan toko, hapus promo, pembatalan/void pesanan, dan daftar staf.
     - `isManagerOrAbove`: mengizinkan `MANAGER` membuat/mengubah `promos` (tanpa hapus), menyesuaikan stok teraudit, membaca `analyticsDaily`, dan mengelola `heldOrders` toko.
     - `isCashierOrAbove`: membatasi `CASHIER` pada transaksi kasir terikat.
3. **Perlindungan Mutlak OWNER (`isTargetOwnerData`)**
   - Menolak semua `create`, `update`, atau `delete` pada `/admins/{adminId}` terhadap dokumen yang memiliki `role == 'SUPER_ADMIN'` atau `email == 'huma301123@gmail.com'` oleh siapa pun selain OWNER itu sendiri (dan OWNER sendiri hanya bisa menyinkronkan `lastLoginAt`/`updatedAt`).
4. **Validasi Tenant Ganda (`actorTenantId`, `belongsToTenant`, `isMatchingDocTenantOnRead`, `isValidCreateTenant`, `isValidUpdateTenant`)**
   - `actorTenantId()` membaca `tenantId` dari `/admins/{request.auth.uid}` di server.
   - `belongsToTenant(repoId)` memastikan `repoId == 'laci'` sekaligus `actorTenantId() == repoId`.
   - Dokumen baru wajib menyertakan `tenantId == repoId` (`isValidCreateTenant`), sementara pembacaan/pembaruan dokumen lama tetap kompatibel tanpa mengganggu riwayat lama (`isMatchingDocTenantOnRead`, `isValidUpdateTenant`).
5. **Penguncian Atomik (`isAtomicNewOrderByActor`, `isAtomicStockAuditByActor`)**
   - Memanfaatkan `!exists(...) && existsAfter(...) && getAfter(...)` sehingga kasir tidak pernah bisa mengurangi stok, menaikkan `orderCounter`, menulis `promotionSnapshots`, atau menaikkan `analyticsDaily` tanpa benar-benar menciptakan order baru milik `request.auth.uid` di transaksi yang sama.
   - Mewajibkan `MANAGER` menulis entri `auditLogs` secara atomik setiap kali menyesuaikan stok produk.
6. **Mesin Status & Matematika Pembayaran (`isValidOrderPaymentMath`, `isAllowedOrderForwardTransition`)**
   - Menjamin `change == amountPaid - total` (`CASH`/`MULTI`), `amountPaid == total && change == 0` (`QRIS`/`BANK_TRANSFER`), memblokir kasir/manager mengubah status order `COMPLETED` atau membatalkan/void, serta mengunci `CANCELLED` & `VOIDED` permanen untuk semua role.

---

## D. Daftar Operasi Firestore Aktual yang Terpengaruh

| File & Fungsi Aplikasi | Perubahan yang Diperlukan di Fase 3 |
| :--- | :--- |
| `src/services/firebase.ts` (`testFirestoreConnection`) | Panggil setelah auth siap atau abaikan `permission-denied` saat belum login karena `/test/connection` mensyaratkan `isSignedIn()`. |
| `src/context/AuthContext.tsx` (`attachRealtimeAdminProfile`, `createStaffAccount`, `updateStaffAccount`) | Sertakan `tenantId: resolveTenantId(...)` dan `uid` saat bootstrap Owner maupun pembuatan/pembaruan profil staf di `/admins/{uid}`. |
| `src/services/firestoreService.ts` (`holdOrder`, `subscribeHeldOrders`) & `PosLayout.tsx` | Simpan `tenantId` dan `createdByUid: auth.currentUser.uid` pada `heldOrders`. Untuk `CASHIER`, query `subscribeHeldOrders` wajib menyertakan filter `where('tenantId', '==', tenantId)` dan `where('createdByUid', '==', uid)`. |
| `src/services/firestoreService.ts` (`createOrder`) | Tambahkan `tenantId` dan `cashierUid: auth.currentUser.uid` pada `orders`; kirim `lastStockOrderId: orderDocRef.id` saat memperbarui stok `products`/`modifierGroups`; kirim `lastOrderId: orderDocRef.id` dan `tenantId` pada `settings/orderCounter` & `analyticsDaily`. |
| `src/services/firestoreService.ts` (`findCustomerByWhatsapp`, `redeemPointsDiscount`) | Ganti pencarian `CASHIER` dari `list` menjadi `getDoc` menggunakan kunci dokumen deterministik (misal nomor WA ternormalisasi) agar `customers` tidak perlu membuka `list` bagi kasir; tulis `lastRedeemId` atomik saat penukaran poin. |
| `src/components/admin/AdminPanelLayout.tsx` (`handleQuickAdjustStock`) | Ganti `FirestoreService.saveProduct({ ...prod })` menjadi `FirestoreService.adjustProductStockWithAudit(...)` (batch atomik `products` stok + `auditLogs`) agar `MANAGER` lolos batas `affectedKeys` tanpa menyentuh `price`/`name`. |
| `src/services/firestoreService.ts` (`saveCategory`, `saveModifierGroup`, `saveProduct`, `saveProductsBatch`, `saveSettings`, `savePromo`) | Pastikan seluruh penulisan master menyertakan `tenantId: FIREBASE_REPOSITORY_ID` (`'laci'`). |

---

## E. Strategi Transaksi Kasir, Stok, `orderCounter`, Poin, & Analytics

1. **Pra-Checkout (`PosPaymentModal.tsx`)**: Menarik slice live `products`, `modifierGroups`, dan `promos`, lalu menjalankan `revalidateCartForCheckout` dan `PricingEngine.calculateCartTotals` sebelum mengirim transaksi.
2. **Satu `runTransaction` Atomik (`createOrder`)**:
   - Menyiapkan `orderRef = doc(repoCollection('orders'))` (`orderId = orderRef.id`) di awal transaksi.
   - **Reads (`tx.get`)**: membaca `settings/orderCounter`, produk terkait dengan `stockEnabled == true`, grup modifier terkait, `analyticsDaily/{dateKey}`, dan pelanggan (jika ada penukaran poin).
   - **Writes Atomik**:
     1. `orders/{orderId}` (`tenantId`, `cashierUid`, `status: 'COMPLETED'`, `amountPaid`, `change = amountPaid - total`, `promotionSnapshots`).
     2. `settings/orderCounter` (`tenantId`, `lastNumber: old + 1`, `lastOrderId: orderId`).
     3. `products/{pid}` (`stock`, `isAvailable`, `lastStockOrderId: orderId`, `updatedAt`).
     4. `modifierGroups/{gid}` (`items`, `lastStockOrderId: orderId`, `updatedAt`).
     5. `promotionSnapshots/{snapId}` (`transactionId: orderId`, `tenantId`).
     6. `analyticsDaily/{dateKey}` (`tenantId`, `dateKey`, `totalRevenue: increment(order.total)`, `totalOrders: increment(1)`, `lastOrderId: orderId`).
     7. `pointRedemptions/{redeemId}` + `customers/{customerId}` (`lastRedeemId` / `lastOrderId`) bila menukar/menambah poin.
3. **Efisiensi Kuota Lookup Spark**: Firestore men-cache lookup `get()`/`exists()`/`getAfter()`/`existsAfter()` per path unik dalam satu permintaan/transaksi. Karena seluruh dokumen menunjuk ke satu path `orders/${orderId}` dan satu path `admins/${uid}`, total lookup unik tetap hanya 3–4 path (aman di bawah batas 20 path per transaksi).

---

## F. Keterbatasan Keamanan Firebase Spark (Tanpa Cloud Functions)

1. **Validasi Harga Item & Engine Promo di Klien:** Firestore Rules tidak dapat melakukan loop pada array `order.items[]` untuk memverifikasi harga unit tiap produk terhadap katalog atau menghitung ulang Mix & Match di sisi server. Rules hanya menjamin integritas aritmatika internal order dan melarang `CASHIER`/`MANAGER` mengubah harga master di `products` maupun aturan promo tanpa hak akses.
2. **Diskon Manual:** Rules membatasi `0 <= manualDiscount <= subtotal`, namun tidak dapat mengevaluasi batas otorisasi persentase tanpa server. Mitigasi: wajibkan pencatatan `auditLogs` setiap transaksi yang memakai `manualDiscount > 0`.
3. **Pencabutan Akun Staf Tanpa Admin SDK:** Menghapus staf dari browser hanya mencabut dokumen `/admins/{uid}` (langsung memblokir sesi aktif dan seluruh query Firestore), sedangkan kredensial di Firebase Auth tetap ada hingga dihapus manual lewat Firebase Console.
4. **Persaingan Transaksi (`orderCounter` / `analyticsDaily`)**: Ditangani otomatis lewat retry internal `runTransaction`.

---

## G. Rencana Pengujian Emulator Lengkap (Positif & Negatif)

**Status Lingkungan Saat Ini:**
- `npx eslint firestore.rules` (`@firebase/eslint-plugin-security-rules`) pada rules saat ini lulus (exit code `0`).
- **Pengujian Firebase Emulator belum dijalankan dan belum diklaim lulus** karena runtime Java tidak terpasang di kontainer (`java: not found`), paket `@firebase/rules-unit-testing` belum ditambahkan ke `package.json`, dan batasan Fase 2 melarang perubahan file sebelum persetujuan.

| Kategori Uji | Skenario Positif (Diharapkan **SUKSES**) | Skenario Negatif (Diharapkan **PERMISSION_DENIED**) |
| :--- | :--- | :--- |
| **1. Tanpa Login & Unverified** | Staf aktif dengan `email_verified: true` membaca `products` dan `categories`. | Anonim membaca `orders`, `customers`, `settings`, `products`; akun beremail OWNER dengan `email_verified: false` mengakses `/admins` atau `settings`. |
| **2. Lintas Tenant** | Staf `tenantId: 'laci'` mengakses `/repositories/laci/products`. | Staf `tenantId: 'toko_lain'` membaca `/repositories/laci/*`; staf `'laci'` menulis `/repositories/toko_lain/*` atau membuat promo dengan `tenantId` lain. |
| **3. Empat Role** | `OWNER`/`ADMIN` mengubah `settings` & `categories`; `MANAGER` membuat/mengedit `promos`; `CASHIER` membaca `products`/`promos`. | `CASHIER` membuat/mengubah/menghapus `promos`, membaca `analyticsDaily` atau `auditLogs`; `MANAGER` menghapus `products`/`promos` atau mengubah `settings/general`. |
| **4. Perlindungan OWNER & Eskalasi** | `OWNER` membuat `ADMIN`/`MANAGER`/`CASHIER`; `ADMIN` membuat/menonaktifkan `MANAGER`/`CASHIER` di tenant sama. | `ADMIN`/`MANAGER` mengubah/menonaktifkan/menghapus `/admins/{ownerUid}`; `ADMIN` memberi role `SUPER_ADMIN` atau mengubah sesama `ADMIN`; `CASHIER`/`MANAGER` mengubah `role` sendiri. |
| **5. Held Orders** | `CASHIER` A membuat, membaca, dan menghapus `heldOrders` miliknya (`createdByUid == uidA`); `MANAGER` melihat semua `heldOrders` tenant. | `CASHIER` A membaca/menghapus `heldOrders` milik `CASHIER` B; `CASHIER` mencoba `update` `heldOrders`; `CASHIER` memakai `createdByUid` orang lain. |
| **6. Data Pelanggan (`customers`)** | `MANAGER`/`ADMIN`/`OWNER` menjalankan `list` `customers`; `CASHIER` menjalankan `get` per ID dokumen pelanggan. | `CASHIER` menjalankan `list` massal `customers`; `CASHIER` mengubah `name`/`whatsapp` pelanggan atau menaikkan `pointsBalance` tanpa `order`/`redemption` atomik. |
| **7. Harga, Pembayaran, & Stok** | `CASHIER` mengeksekusi transaksi checkout atomik (`orders`, `orderCounter + 1`, `stock` berkurang, `promotionSnapshots`, `analyticsDaily + 1`); `MANAGER` menyesuaikan stok disertai `auditLogs` atomik. | `CASHIER` mengubah `products.price`, mengurangi stok tanpa `order` atomik, atau menaikkan stok; `MANAGER` mengubah `price`/`name` saat update stok; `CASHIER` mengirim `total != subtotal - discount + deliveryFee`, `change != amountPaid - total`, atau `QRIS` dengan `amountPaid < total`. |
| **8. Status & Transaksi Historis** | `CASHIER`/`MANAGER` memajukan order aktif (`PENDING→CONFIRMED→COMPLETED`); `ADMIN`/`OWNER` membatalkan/void (`CANCELLED`/`VOIDED`) order `COMPLETED` tanpa mengubah item/nominal. | `CASHIER`/`MANAGER` mengubah status ke `CANCELLED`/`VOIDED` atau mengubah order `COMPLETED`; siapa pun (`OWNER` sekali pun) membuka kembali order `CANCELLED`/`VOIDED`, mengubah `total`/`items`/`createdAt` historis, atau menghapus dokumen `orders`, `promotionSnapshots`, `pointLedger`, `auditLogs`, `analyticsDaily`. |

---

## H. Strategi Migrasi Tanpa Mengubah atau Merusak Transaksi Historis

1. **Zero-Mutation pada Transaksi Historis:**
   - Dokumen historis pada `orders`, `promotionSnapshots`, `pointRedemptions`, dan `analyticsDaily` **tidak disentuh atau ditulis ulang**. Helper `isMatchingDocTenantOnRead` tetap mengizinkan pembacaan dokumen lama yang belum memiliki field `tenantId` selama berada di path `/repositories/laci/...` dan diakses staf bertenant `'laci'`.
   - Aturan `update` `orders` menjaga `!('tenantId' in existing()) ? !('tenantId' in incoming()) : ...` agar status order lama tetap dapat diproses bila diperlukan tanpa memodifikasi struktur historis.
2. **Urutan Implementasi Bertahap Saat Fase 3 Disetujui:**
   - **Tahap 1 — Penyesuaian Kode Aplikasi & Profil Staf:** Terapkan perubahan `AuthContext.tsx` (`tenantId` & `uid` pada `/admins/{uid}`), `firestoreService.ts` (`lastStockOrderId`, `lastOrderId`, `cashierUid`, `createdByUid` pada `heldOrders`, lookup pelanggan via `getDoc`), serta `adjustProductStockWithAudit` pada `AdminPanelLayout.tsx`.
   - **Tahap 2 — Backfill Ringan Data Master Aktif (Opsional, Non-Transaksi):** Saat Owner/Admin menyimpan `settings/general`, `categories`, `products`, `modifierGroups`, atau `promos`, `tenantId: 'laci'` otomatis terisi tanpa menyentuh `orders`.
   - **Tahap 3 — Verifikasi Emulator & Uji Staf Terverifikasi:** Pastikan akun `OWNER` dan akun staf (`ADMIN`, `MANAGER`, `CASHIER`) sudah memiliki dokumen `/admins/{uid}` bertenant `'laci'` dengan email terverifikasi, lalu jalankan test Emulator penuh di lingkungan ber-JRE.
   - **Tahap 4 — Pembersihan Free Access & Deploy Rules Produksi:** Hapus mode Free Access dev dan deploy `firestore.rules` final hanya setelah mendapat persetujuan rilis produksi.

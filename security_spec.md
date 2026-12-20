# LACI POS Kasir — Security Specification & Threat Model

## 1. Data Invariants
1. **Default Deny**: Every unmatched Firestore path is denied (`allow read, write: if false`).
2. **Repository Scoping (`repositories/laci/...`)**: All LACI POS business collections live under `/repositories/{repoId}/...` where `repoId == 'laci'`. Any other `repoId` is rejected, and `Promo.tenantId` / `PromotionTransactionSnapshot.tenantId` must match `'laci'`.
3. **Temporary Free Access Mode + Hardened Staff RBAC**:
   - During temporary Free Access, unauthenticated POS terminals may read catalog/settings and record validated `source == 'POS'` orders (with sanitized `customer.whatsapp == '-'`), stock deductions (`stock`/`isAvailable`/`items`), `heldOrders`, `orderCounter`, `promotionSnapshots`, and `analyticsDaily` strictly within `/repositories/laci/...` subject to full entity schema/size/number bounds.
   - **Verified Staff RBAC (`admins/{uid}` + `OWNER_EMAIL`)**: Only verified Firebase Auth users (`email_verified == true`) listed as `isActive == true` in `/admins/{uid}` or matching `huma301123@gmail.com` may read or mutate staff profiles (`/admins`), customer PII (`/repositories/laci/customers`), point ledgers, audit logs, `WEB` order PII (`get`), or `WEB`/terminal order overrides.
4. **Immutable Logs & Snapshots**: `pointLedger`, `pointRedemptions`, `promotionSnapshots`, and `auditLogs` are append-only (`update` and `delete` denied).
5. **Strict Input Bounds, Array Type Guards & Path Validation**: All document IDs must pass `isValidId(id)` (`^[a-zA-Z0-9_\-]+$`, max 128 chars), every string/list validates type and max size, and array element types (`string` / `map`) are guarded.
6. **Arithmetic Integrity & Terminal Status Locks**:
   - **Promos**: `discountType` must be `'PERCENTAGE' | 'FIXED_AMOUNT'`; percentage discount capped at `0..100`; `minTotalQuantity >= 2` when specified.
   - **Promotion Snapshots**: `discountAmount <= normalPriceSnapshot`, `finalAmount + discountAmount == normalPriceSnapshot`, `promoQuantity + normalQuantity >= 1`.
   - **Orders**: `discount <= subtotal`, `total == subtotal - discount + deliveryFee`, `promoDiscount + manualDiscount == discount` (when present), `amountPaid >= total` for `CASH`, and non-admin updates cannot mutate orders already in `'CANCELLED'` or `'VOIDED'` terminal state (nor alter immutable `createdAt`, `orderNumber`, `subtotal`, `discount`, `total`, `items`, `source`).

## 2. Dirty Dozen Adversarial Payloads (Must All Return PERMISSION_DENIED)
1. **Cross-Repository Access**: `LIST /repositories/other_store/products` where `repoId != 'laci'`.
2. **Unauthenticated Customer PII Scrape**: `LIST /repositories/laci/customers` with `auth == null`.
3. **Unverified Email Admin Spoof**: `GET /admins/owner` with `auth.token.email == 'huma301123@gmail.com'` and `auth.token.email_verified == false`.
4. **Cashier Self-Promotion**: `UPDATE /admins/{cashierUid}` changing `role` from `'CASHIER'` to `'SUPER_ADMIN'` by a Cashier.
5. **Oversized Document ID Poisoning**: `CREATE /repositories/laci/orders/<200-char-string>` or special characters `../admin`.
6. **Unbounded String / Denial-of-Wallet Payload**: `CREATE /repositories/laci/products/{id}` with 20,000-char `description`.
7. **Order Math / Total Manipulation**: `CREATE /repositories/laci/orders/{id}` with `total: -50000` or `discount > subtotal` or `total != subtotal - discount + deliveryFee` or `CASH` `amountPaid < total`.
8. **Shadow Field Injection on Held Order**: `CREATE /repositories/laci/heldOrders/{id}` adding unauthorized `isFree: true` beyond allowed keys.
9. **Customer PII Injection / Web Order Read**: `CREATE /repositories/laci/orders/{id}` unauthenticated with raw `customer.whatsapp: '08123456789'`, or unauthenticated `GET /repositories/laci/orders/{webOrderId}` where `source == 'WEB'`.
10. **Ledger, Snapshot & Audit Tampering**: `UPDATE /repositories/laci/promotionSnapshots/{id}` or `UPDATE /repositories/laci/pointLedger/{id}` or `DELETE /repositories/laci/auditLogs/{id}`.
11. **Terminal Order Mutation & Cross-Tenant Promo**: Non-admin `UPDATE /repositories/laci/orders/{voidedOrderId}` from `'VOIDED'` back to `'COMPLETED'`, or `CREATE /repositories/laci/promos/{id}` with `tenantId: 'other_store'` or `discountType: 'PERCENTAGE', discountValue: 150`.
12. **Snapshot Arithmetic Tampering / Deleting Order**: `CREATE /repositories/laci/promotionSnapshots/{id}` with `finalAmount + discountAmount != normalPriceSnapshot` or `DELETE /repositories/laci/orders/{id}`.

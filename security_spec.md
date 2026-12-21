# LACI POS Kasir — Security Specification & Threat Model (Zero-Trust Production Spec)

## 1. Data Invariants
1. **Default Deny & Zero Free Access**: Every unmatched Firestore path is denied (`allow read, write: if false`). Unauthenticated users have zero read/write access across all operational and administrative collections (`/admins`, `/repositories/{repoId}/...`, `/test/connection`).
2. **Verified Staff Session & Tenant Isolation (`repositories/laci/...`)**:
   - Every caller must hold a verified Firebase Auth session (`request.auth != null && request.auth.token.email_verified == true`) linked to an active staff record in `/admins/{uid}` (`isActive == true`, `tenantId == 'laci'`) or the locked Owner identity (`huma301123@gmail.com`).
   - All LACI POS business collections live under `/repositories/{repoId}/...` where `repoId == 'laci'`. Cross-tenant `repoId` or mismatched `tenantId` is denied.
3. **Strict 4-Role Access Matrix**:
   - **OWNER (`SUPER_ADMIN`)**: Locked to `huma301123@gmail.com`. Full control within tenant `'laci'`; cannot be edited, deactivated, deleted, or impersonated by any other role. No other account can receive `SUPER_ADMIN`.
   - **ADMIN**: Manages catalog master, settings, order cancel/void (with reason), and `MANAGER`/`CASHIER` staff accounts; cannot modify `OWNER` or other `ADMIN` accounts, and cannot assign `ADMIN` or `SUPER_ADMIN`.
   - **MANAGER**: Operational access (`OVERVIEW`, `ORDERS` forward status transitions, `PRODUCTS` operational stock/availability adjustment only, `CATEGORIES` read, `PROMOS` create/update without delete, tenant `heldOrders`, `analyticsDaily` read).
   - **CASHIER**: POS checkout and operational lookup only (`orders` create `POS` `COMPLETED`, stock decrement on active `stockEnabled` items, `orderCounter` `+1`, `promotionSnapshots` create, `analyticsDaily` `+1`, own `heldOrders` scoped by `createdByUid == uid`, limited customer lookup `limit <= 5`, and `auditLogs` append). Cannot access Admin Panel, cannot create/update/delete promos, cannot cancel/void orders, and cannot dump customer lists.
4. **Immutable Logs & Snapshots**: `pointLedger`, `pointRedemptions`, `promotionSnapshots`, and `auditLogs` are append-only (`update` and `delete` denied).
5. **Order State Machine & Terminal Locks**:
   - Forward progression only: `PENDING -> CONFIRMED -> PREPARING -> READY -> COMPLETED`.
   - `CANCELLED` and `VOIDED` are terminal (`!(existing().status in ['CANCELLED', 'VOIDED'])` cannot be reopened even by Owner/Admin).
   - `COMPLETED` orders cannot revert backwards and can only transition to `VOIDED` by `OWNER` or `ADMIN` with a mandatory `cancelReason` (3–300 chars).
   - Operational updates cannot mutate `subtotal`, `discount`, `total`, `items`, `orderNumber`, `source`, or `createdAt`.
6. **Atomic Checkout & Arithmetic Integrity**:
   - `orderCounter.lastNumber == existing().lastNumber + 1` linked via `existsAfter` to `orders/{lastOrderId}`.
   - `promotionSnapshots` verified via `existsAfter` to `orders/{transactionId}` and `finalAmount + discountAmount == normalPriceSnapshot`.
   - `orders`: `discount <= subtotal`, `total == subtotal - discount + deliveryFee`, `promoDiscount + manualDiscount == discount`, `amountPaid >= total` for `CASH`.
   - `analyticsDaily`: `totalOrders == existing().totalOrders + 1`, `totalRevenue >= existing().totalRevenue`, linked via `existsAfter` to `orders/{lastOrderId}`.

## 2. Adversarial Scenarios (Must All Return PERMISSION_DENIED)
1. **Unauthenticated Access**: Any `GET` / `LIST` / `CREATE` / `UPDATE` / `DELETE` across `products`, `orders`, `customers`, `heldOrders`, `settings`, `promos`, `admins` with `auth == null`.
2. **Cross-Repository / Cross-Tenant Access**: `LIST /repositories/other_store/products` or staff doc with `tenantId: 'other_store'`.
3. **Unverified Email Admin Spoof**: `GET /admins/{uid}` with `auth.token.email == 'huma301123@gmail.com'` and `auth.token.email_verified == false`.
4. **OWNER Modification / Privilege Escalation**: `ADMIN` attempting to `UPDATE` or `DELETE` Owner doc, or grant `SUPER_ADMIN` / `ADMIN` role to another user, or `CASHIER` self-promoting `role`.
5. **Cashier Promo / Catalog Tampering**: `CASHIER` creating/updating `promos`, or `MANAGER` deleting `promos` or modifying `products.price`.
6. **Cross-Cashier Held Orders Access**: `CASHIER A` reading, recalling, or deleting `heldOrders` created by `CASHIER B` (`createdByUid != auth.uid`).
7. **Cashier Mass Customer PII Scrape**: `CASHIER` running `LIST /repositories/laci/customers` with `limit > 5` or no limit.
8. **Order Math / Payment Tampering**: `CREATE /repositories/laci/orders/{id}` with `discount > subtotal`, `total != subtotal - discount + deliveryFee`, or `CASH` `amountPaid < total`.
9. **Terminal Order Reopening / Missing Cancel Reason**: Attempting to reopen a `VOIDED` or `CANCELLED` order, or cancelling/voiding without `cancelReason` (min 3 chars), or `MANAGER` trying to cancel/void an order.
10. **Stock Inflation / Unlinked Snapshot & Analytics Manipulation**: `CASHIER` increasing `products.stock`, updating/deleting `promotionSnapshots` / `pointRedemptions` / `auditLogs`, or writing `analyticsDaily` without a valid `existsAfter` order.
11. **Oversized Document ID / Field Injection**: Document IDs failing `^[a-zA-Z0-9_\-]+$` or >128 chars, or unauthorized shadow keys on any entity.
12. **Point Redemption Double Spend / Negative Balance**: Attempting to update `pointRedemptions/{redeemId}` or write negative `pointsBalance`.

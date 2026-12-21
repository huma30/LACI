export type Role = 'SUPER_ADMIN' | 'ADMIN' | 'MANAGER' | 'CASHIER';

export interface AdminUser {
  id: string;
  uid?: string;
  tenantId?: string;
  email: string;
  name: string;
  role: Role;
  isActive: boolean;
  lastLoginAt?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface WholesaleTier {
  minQty: number;
  maxQty?: number;
  price: number;
}

export interface ModifierItem {
  id: string;
  name: string;
  price: number;
  isAvailable: boolean;
  status?: 'AVAILABLE' | 'SOLD_OUT';
  stockEnabled?: boolean;
  stock?: number;
}

export interface ModifierGroup {
  id: string;
  tenantId?: string;
  name: string;
  selectionType?: 'SINGLE' | 'MULTIPLE';
  minSelection: number;
  maxSelection: number;
  isRequired: boolean;
  isActive: boolean;
  items: ModifierItem[];
  lastStockOrderId?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface Category {
  id: string;
  tenantId?: string;
  name: string;
  sortOrder: number;
  isActive: boolean;
  batchModifierEnabled?: boolean;
  batchModifierGroupId?: string;
  batchModifierRequired?: boolean;
  batchModifierMinSelection?: number;
  batchModifierMaxSelection?: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface Product {
  id: string;
  tenantId?: string;
  name: string;
  sku?: string;
  description: string;
  price: number;
  categoryId: string;
  imageUrl?: string;
  isActive: boolean;
  isAvailable: boolean;
  stockEnabled?: boolean;
  stock?: number;
  wholesaleTiers?: WholesaleTier[];
  modifierGroupIds?: string[];
  lastStockOrderId?: string;
  lastStockAuditId?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface SelectedModifier {
  groupId: string;
  groupName: string;
  item: ModifierItem;
}

export interface PortionComponent {
  productId: string;
  productName: string;
  categoryId: string;
  quantity: number;
  unitPrice: number;
  subtotal: number;
  imageUrl?: string;
}

export interface PortionData {
  portionId: string;
  portionName: string;
  categoryId: string;
  categoryName: string;
  components: PortionComponent[];
  modifiers: SelectedModifier[];
  totalPieces: number;
  itemsSubtotal: number;
  modifiersSubtotal: number;
  portionTotal: number;
  notes?: string;
}

export interface CartItem {
  cartItemId: string;
  productId: string;
  productName: string;
  categoryId: string;
  basePrice: number;
  unitPrice: number;
  quantity: number;
  selectedModifiers: SelectedModifier[];
  modifiersPrice: number;
  subtotal: number;
  imageUrl?: string;
  notes?: string;
  wholesaleApplied?: boolean;
  isPortion?: boolean;
  portion?: PortionData;
}

export type PromoType = 'MIX_MATCH' | 'PAIR_PRICING' | 'BUNDLE_DISCOUNT';
export type PromoGroupingMode = 'INDIVIDUAL_PRODUCT' | 'SHARED_MIX_MATCH';
export type PromoConflictPolicy = 'EXCLUSIVE' | 'HIGHEST_PRIORITY';

export interface Promo {
  id: string;
  tenantId?: string;
  name: string;
  description: string;
  type: PromoType;
  groupingMode?: PromoGroupingMode;
  isActive: boolean;
  eligibleCategoryIds?: string[];
  eligibleProductIds?: string[];
  minTotalQuantity?: number;
  promoPricePerItem?: number;
  startAt?: string;
  endAt?: string;
  priority?: number;
  conflictPolicy?: PromoConflictPolicy;
  discountType?: 'PERCENTAGE' | 'FIXED_AMOUNT';
  discountValue?: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface PromotionAppliedProductDetail {
  productId: string;
  productName: string;
  normalPrice: number;
  promoUnitPrice: number;
  totalQuantity: number;
  promoQuantity: number;
  normalQuantity: number;
  discountAmount: number;
  finalAmount: number;
}

export interface PromotionTransactionSnapshot {
  id?: string;
  transactionId?: string;
  promotionId: string;
  tenantId: string;
  promotionName: string;
  promotionType: PromoType;
  groupingMode: PromoGroupingMode;
  promoUnitPrice: number;
  normalPriceSnapshot: number;
  promoQuantity: number;
  normalQuantity: number;
  discountAmount: number;
  finalAmount: number;
  priority: number;
  startAt?: string;
  endAt?: string;
  itemBreakdown: PromotionAppliedProductDetail[];
  createdAt?: string;
}

export interface MixMatchPromoProgress {
  promo: Promo;
  currentEligibleQty: number;
  minQty: number;
  remainingQty: number;
  isMet: boolean;
  promoPricePerItem: number;
  potentialSavings: number;
  actualDiscount: number;
  snapshot?: PromotionTransactionSnapshot;
}

export interface DeliveryArea {
  id: string;
  name: string;
  fee: number;
  isActive: boolean;
  createdAt?: string;
}

export interface Banner {
  id: string;
  title: string;
  subtitle?: string;
  imageUrl: string;
  isActive: boolean;
  sortOrder: number;
  createdAt?: string;
}

export interface Customer {
  id: string;
  tenantId?: string;
  name: string;
  whatsapp: string;
  pointsBalance: number;
  totalSpent: number;
  visitCount: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface Reward {
  id: string;
  name: string;
  description: string;
  pointsRequired: number;
  discountValue: number;
  isActive: boolean;
  createdAt?: string;
}

export interface PointRedemption {
  id: string;
  tenantId?: string;
  customerId: string;
  orderId?: string;
  type?: 'EARN' | 'REDEEM';
  pointsDelta?: number;
  pointsUsed?: number;
  discountValue?: number;
  adminId?: string;
  adminName?: string;
  description?: string;
  createdAt: string;
}

export type ServiceType = 'DINE_IN' | 'TAKEAWAY' | 'DELIVERY';
export type PaymentMethod = 'CASH' | 'QRIS' | 'BANK_TRANSFER' | 'MULTI';
export type OrderStatus = 'PENDING' | 'CONFIRMED' | 'PREPARING' | 'READY' | 'COMPLETED' | 'CANCELLED' | 'VOIDED';
export type OrderSource = 'WEB' | 'POS';

export interface SplitPayment {
  method: 'CASH' | 'QRIS' | 'BANK_TRANSFER';
  amount: number;
}

export interface Order {
  id: string;
  tenantId?: string;
  orderNumber: string;
  source: OrderSource;
  status: OrderStatus;
  customer: {
    name: string;
    whatsapp: string;
    address?: string;
    notes?: string;
  };
  serviceType: ServiceType;
  deliveryAreaName?: string;
  deliveryAreaId?: string;
  items: CartItem[];
  subtotal: number;
  discount: number;
  promoDiscount?: number;
  manualDiscount?: number;
  promotionSnapshots?: PromotionTransactionSnapshot[];
  deliveryFee: number;
  total: number;
  paymentMethod: PaymentMethod;
  amountPaid: number;
  change: number;
  splitPayments?: SplitPayment[];
  cashierUid?: string;
  cashierName?: string;
  idempotencyKey?: string;
  notes?: string;
  cancelReason?: string;
  pointsEarned?: number;
  pointsRedeemed?: number;
  createdAt: string;
  updatedAt?: string;
}

export interface HeldOrder {
  id: string;
  tenantId?: string;
  note: string;
  items: CartItem[];
  total: number;
  heldAt: string;
  heldBy?: string;
  createdByUid?: string;
}

export interface StoreSettings {
  id: string;
  tenantId?: string;
  storeName: string;
  storeTagline: string;
  address: string;
  phone: string;
  whatsappAdmin: string;
  logoUrl?: string;
  receiptLogoUrl?: string;
  qrisImageUrl?: string;
  bankName?: string;
  accountNumber?: string;
  accountHolder?: string;
  receiptFooter?: string;
  paperWidth: '58mm' | '80mm';
  autoCutEnabled: boolean;
  isOpen: boolean;
  isPointsEnabled: boolean;
  pointsEarnRate: number;
  pointsRedeemRate: number;
  minPointRedemption: number;
  updatedAt?: string;
}

export interface PlatformLink {
  id: string;
  name: string;
  url: string;
  badgeColor?: string;
  isActive: boolean;
}

export interface AnalyticsDaily {
  tenantId?: string;
  dateKey: string;
  totalRevenue: number;
  totalOrders: number;
  lastOrderId?: string;
  updatedAt?: string;
}

export interface AuditLog {
  id: string;
  tenantId?: string;
  action: string;
  entityType: string;
  entityId?: string;
  actorId?: string;
  actorName?: string;
  details?: string;
  createdAt: string;
}

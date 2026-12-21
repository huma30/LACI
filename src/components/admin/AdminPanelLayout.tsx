import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  BarChart3,
  CheckCircle2,
  ClipboardList,
  Download,
  Edit3,
  FileSpreadsheet,
  FolderTree,
  Loader2,
  LogOut,
  MapPin,
  Package,
  Plus,
  Receipt,
  Save,
  Scissors,
  Search,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Tag,
  Trash2,
  TrendingUp,
  Upload,
  UserCheck,
  UserPlus,
  Users,
  UserX,
} from 'lucide-react';
import { AnimatePresence, motion, stagger, useAnimate } from 'motion/react';
import { useAuth } from '../../context/AuthContext';
import {
  DEFAULT_STORE_SETTINGS,
  LACI_BRAND_LOGO,
  LACI_RECEIPT_LOGO,
  resolveBrandLogoUrl,
} from '../../data/seedData';
import { FirestoreService } from '../../services/firestoreService';
import {
  AdminUser,
  Category,
  ModifierGroup,
  ModifierItem,
  Order,
  OrderStatus,
  Product,
  Promo,
  PromotionTransactionSnapshot,
  Role,
  StoreSettings,
  WholesaleTier,
} from '../../types';
import {
  AdminTab,
  canAdjustOperationalStock,
  canCancelOrVoidOrder,
  canDeletePromos,
  canEditPromos,
  canManageCatalogMaster,
  canManageStaffMember,
  canManageStoreSettings,
  canSeedCatalog,
  canTransitionOrderStatus,
  getAllowedAdminTabs,
  getAllowedOrderStatusOptionsForRole,
  getAssignableStaffRoles,
  getRoleDisplayLabel,
  isOwnerUser,
  ORDER_TERMINAL_STATUSES,
  requiresCancellationReason,
  resolveTenantId,
  shouldInitializeFirestoreData,
} from '../../utils/authHelpers';
import {
  buildExcelProductTemplateBuffer,
  ExcelProductImportResult,
  parseExcelProductFile,
} from '../../utils/excelProductImport';
import { generateSku } from '../../utils/productUtils';
import {
  formatOrderStatusLabel,
  formatPaymentLabel,
  formatServiceLabel,
} from '../../utils/orderDisplay';
import { ImageUploadField } from '../common/ImageUploadField';
import { Modal } from '../common/Modal';
import { ThermalReceiptModal } from '../pos/ThermalReceiptModal';
import { PromotionManagementTab } from './PromotionManagementTab';

interface AdminPanelLayoutProps {
  onBackToPos: () => void;
}

const TAB_ITEMS: Array<{
  id: AdminTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'OVERVIEW', label: 'Ringkasan', icon: BarChart3 },
  { id: 'ORDERS', label: 'Pesanan', icon: ClipboardList },
  { id: 'PRODUCTS', label: 'Produk & Stok', icon: Package },
  { id: 'CATEGORIES', label: 'Kategori & Modifier', icon: FolderTree },
  { id: 'PROMOS', label: 'Promo', icon: Tag },
  { id: 'STAFF', label: 'Staf & Akses', icon: Users },
  { id: 'SETTINGS', label: 'Pengaturan Toko', icon: Settings },
];

const ORDER_STATUS_OPTIONS: Array<{ value: OrderStatus; label: string }> = [
  { value: 'PENDING', label: 'Pending' },
  { value: 'CONFIRMED', label: 'Dikonfirmasi' },
  { value: 'PREPARING', label: 'Diproses' },
  { value: 'READY', label: 'Siap Antar/Ambil' },
  { value: 'COMPLETED', label: 'Selesai' },
  { value: 'CANCELLED', label: 'Dibatalkan' },
  { value: 'VOIDED', label: 'Void' },
];

function getStatusBadgeClass(status: OrderStatus): string {
  switch (status) {
    case 'COMPLETED':
      return 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30';
    case 'PENDING':
      return 'bg-amber-500/15 text-amber-300 border-amber-500/30';
    case 'PREPARING':
    case 'CONFIRMED':
      return 'bg-sky-500/15 text-sky-300 border-sky-500/30';
    case 'READY':
      return 'bg-[#FF4500]/15 text-[#FF7847] border-[#FF4500]/35';
    default:
      return 'bg-rose-500/15 text-rose-300 border-rose-500/30';
  }
}

export const AdminPanelLayout: React.FC<AdminPanelLayoutProps> = ({ onBackToPos }) => {
  const {
    adminProfile,
    tenantId,
    isAuthReady,
    isFirestoreAuthorized,
    signOut,
    createStaffAccount,
    updateStaffAccount,
    deleteStaffAccount,
    hasRole,
  } = useAuth();

  const activeTenantId = resolveTenantId(tenantId);
  const allowedTabs = useMemo(
    () => getAllowedAdminTabs(adminProfile),
    [adminProfile]
  );
  const visibleTabs = useMemo(
    () => TAB_ITEMS.filter((item) => allowedTabs.includes(item.id)),
    [allowedTabs]
  );
  const canManageMaster = canManageCatalogMaster(adminProfile);
  const canAdjustStock = canAdjustOperationalStock(adminProfile);
  const canManageSettings = canManageStoreSettings(adminProfile);
  const canCancelOrders = canCancelOrVoidOrder(adminProfile);
  const allowedOrderStatusValues = useMemo(
    () => getAllowedOrderStatusOptionsForRole(adminProfile),
    [adminProfile]
  );
  const assignableStaffRoles = useMemo(
    () => getAssignableStaffRoles(adminProfile?.role),
    [adminProfile?.role]
  );
  const canManageStaffAccounts = hasRole(['SUPER_ADMIN', 'ADMIN']);

  const [activeTab, setActiveTab] = useState<AdminTab>('OVERVIEW');
  const [overviewKpiScope, animateOverviewKpis] = useAnimate();
  const [settings, setSettings] = useState<StoreSettings>(DEFAULT_STORE_SETTINGS);
  const [categories, setCategories] = useState<Category[]>([]);
  const [modifierGroups, setModifierGroups] = useState<ModifierGroup[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [promos, setPromos] = useState<Promo[]>([]);
  const [promotionSnapshots, setPromotionSnapshots] = useState<
    PromotionTransactionSnapshot[]
  >([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [analyticsDaily, setAnalyticsDaily] = useState<
    Array<{ dateKey: string; totalRevenue: number; totalOrders: number }>
  >([]);

  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [receiptOrder, setReceiptOrder] = useState<Order | null>(null);

  // Filters
  const [orderSearch, setOrderSearch] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState<string>('ALL');
  const [orderServiceFilter, setOrderServiceFilter] = useState<string>('ALL');
  const [orderPromoFilter, setOrderPromoFilter] = useState<'ALL' | 'PROMO_ONLY'>('ALL');
  const [productSearch, setProductSearch] = useState('');
  const [productCatFilter, setProductCatFilter] = useState<string>('ALL');
  const [onlyLowStock, setOnlyLowStock] = useState(false);

  // Confirm Delete Modal
  const [deleteConfirm, setDeleteConfirm] = useState<{
    title: string;
    message: string;
    onConfirm: () => Promise<void>;
  } | null>(null);
  const [orderReasonPrompt, setOrderReasonPrompt] = useState<{
    order: Order;
    nextStatus: OrderStatus;
    reason: string;
    error?: string;
  } | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  // Product Form Modal
  const [isProductModalOpen, setIsProductModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [prodName, setProdName] = useState('');
  const [prodSku, setProdSku] = useState('');
  const [prodCategoryId, setProdCategoryId] = useState('');
  const [prodPrice, setProdPrice] = useState('0');
  const [prodDescription, setProdDescription] = useState('');
  const [prodImageUrl, setProdImageUrl] = useState('');
  const [prodStockEnabled, setProdStockEnabled] = useState(false);
  const [prodStock, setProdStock] = useState('0');
  const [prodIsAvailable, setProdIsAvailable] = useState(true);
  const [prodIsActive, setProdIsActive] = useState(true);
  const [prodModifierIds, setProdModifierIds] = useState<string[]>([]);
  const [prodWholesaleTiers, setProdWholesaleTiers] = useState<WholesaleTier[]>([]);

  // Excel Product Import Modal
  const excelInputRef = useRef<HTMLInputElement | null>(null);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [importFallbackCatId, setImportFallbackCatId] = useState('');
  const [importFileName, setImportFileName] = useState('');
  const [importResult, setImportResult] = useState<ExcelProductImportResult | null>(null);
  const [importError, setImportError] = useState<string | null>(null);
  const [isImporting, setIsImporting] = useState(false);

  // Category Form Modal
  const [isCatModalOpen, setIsCatModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [catName, setCatName] = useState('');
  const [catSortOrder, setCatSortOrder] = useState('1');
  const [catIsActive, setCatIsActive] = useState(true);
  const [catBatchEnabled, setCatBatchEnabled] = useState(false);
  const [catBatchGroupId, setCatBatchGroupId] = useState('');
  const [catBatchRequired, setCatBatchRequired] = useState(false);
  const [catBatchMin, setCatBatchMin] = useState('1');
  const [catBatchMax, setCatBatchMax] = useState('2');

  // Modifier Group Form Modal
  const [isModModalOpen, setIsModModalOpen] = useState(false);
  const [editingModGroup, setEditingModGroup] = useState<ModifierGroup | null>(null);
  const [modName, setModName] = useState('');
  const [modSelectionType, setModSelectionType] = useState<'SINGLE' | 'MULTIPLE'>('SINGLE');
  const [modMinSel, setModMinSel] = useState('0');
  const [modMaxSel, setModMaxSel] = useState('1');
  const [modRequired, setModRequired] = useState(false);
  const [modActive, setModActive] = useState(true);
  const [modItems, setModItems] = useState<ModifierItem[]>([]);

  // Staff Create & List
  const [staffName, setStaffName] = useState('');
  const [staffEmail, setStaffEmail] = useState('');
  const [staffPassword, setStaffPassword] = useState('');
  const [staffRole, setStaffRole] = useState<Role>('CASHIER');
  const [staffFeedback, setStaffFeedback] = useState<{
    type: 'ok' | 'err';
    text: string;
  } | null>(null);
  const [staffUsers, setStaffUsers] = useState<AdminUser[]>([]);
  const [staffActionBusyId, setStaffActionBusyId] = useState<string | null>(null);

  // Settings Form
  const [settingsForm, setSettingsForm] = useState<StoreSettings>(DEFAULT_STORE_SETTINGS);
  const [settingsSaveStatus, setSettingsSaveStatus] = useState<'idle' | 'saved' | 'error'>('idle');
  const [settingsSaveError, setSettingsSaveError] = useState<string | null>(null);
  const toastTimerRef = React.useRef<number | null>(null);

  useEffect(() => {
    if (allowedTabs.length > 0 && !allowedTabs.includes(activeTab)) {
      setActiveTab(allowedTabs[0]);
    }
  }, [allowedTabs, activeTab]);

  useEffect(() => {
    if (assignableStaffRoles.length > 0 && !assignableStaffRoles.includes(staffRole)) {
      setStaffRole(assignableStaffRoles[assignableStaffRoles.length - 1]);
    }
  }, [assignableStaffRoles, staffRole]);

  useEffect(() => {
    if (!shouldInitializeFirestoreData({ isAuthReady, isFirestoreAuthorized })) {
      return;
    }

    if (canSeedCatalog(adminProfile)) {
      void FirestoreService.initializeSeedDataIfEmpty();
    }

    const unsubs = [
      FirestoreService.subscribeSettings((s) => {
        if (s) {
          setSettings(s);
          setSettingsForm(s);
        }
      }),
      FirestoreService.subscribeCategories(setCategories),
      FirestoreService.subscribeModifierGroups(setModifierGroups),
      FirestoreService.subscribeProducts(setProducts),
      FirestoreService.subscribePromos(setPromos),
      FirestoreService.subscribePromotionSnapshots(setPromotionSnapshots),
      FirestoreService.subscribeOrders(setOrders),
      FirestoreService.subscribeAnalyticsDaily(setAnalyticsDaily),
    ];
    return () => unsubs.forEach((u) => u());
  }, [isAuthReady, isFirestoreAuthorized, adminProfile?.role, adminProfile?.isActive]);

  useEffect(() => {
    if (!isAuthReady || !isFirestoreAuthorized || !canManageStaffAccounts) {
      setStaffUsers([]);
      return;
    }
    const unsub = FirestoreService.subscribeStaffUsers(
      (list) => {
        const rank: Record<Role, number> = {
          SUPER_ADMIN: 0,
          ADMIN: 1,
          MANAGER: 2,
          CASHIER: 3,
        };
        setStaffUsers(
          [...list].sort((a, b) => {
            const rDiff = (rank[a.role] ?? 9) - (rank[b.role] ?? 9);
            if (rDiff !== 0) return rDiff;
            return (a.name || '').localeCompare(b.name || '');
          })
        );
      },
      undefined,
      activeTenantId
    );
    return () => unsub();
  }, [isAuthReady, isFirestoreAuthorized, canManageStaffAccounts, activeTenantId]);

  useEffect(() => {
    if (activeTab !== 'OVERVIEW') return;
    if (
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }

    let cancelled = false;
    let frameId = 0;
    let attempts = 0;

    const runStagger = () => {
      if (cancelled) return;
      const scope = overviewKpiScope.current;
      if (!scope) {
        if (attempts < 30) {
          attempts += 1;
          frameId = window.requestAnimationFrame(runStagger);
        }
        return;
      }
      const cards = scope.querySelectorAll('.admin-kpi-stagger');
      if (!cards.length) return;
      void animateOverviewKpis(
        cards,
        { opacity: [0, 1], y: [24, 0] },
        {
          delay: stagger(0.05),
          duration: 0.26,
          ease: [0.16, 1, 0.3, 1],
        }
      );
    };

    frameId = window.requestAnimationFrame(runStagger);

    return () => {
      cancelled = true;
      window.cancelAnimationFrame(frameId);
    };
  }, [activeTab, animateOverviewKpis, overviewKpiScope]);

  const showToast = (msg: string) => {
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    setToastMsg(msg);
    toastTimerRef.current = window.setTimeout(() => {
      setToastMsg(null);
      toastTimerRef.current = null;
    }, 3200);
  };

  // Metrics
  const todayKey = new Date().toISOString().slice(0, 10);
  const metrics = useMemo(() => {
    const validOrders = orders.filter(
      (o) => o.status !== 'CANCELLED' && o.status !== 'VOIDED'
    );
    const todayOrders = validOrders.filter((o) => (o.createdAt || '').startsWith(todayKey));
    const todayAnalytics = analyticsDaily.find((a) => a.dateKey === todayKey);

    const todayRevenueFromOrders = todayOrders.reduce((s, o) => s + (Number(o.total) || 0), 0);
    const todayRevenue = Math.max(
      todayRevenueFromOrders,
      Number(todayAnalytics?.totalRevenue) || 0
    );
    const todayCount = Math.max(todayOrders.length, Number(todayAnalytics?.totalOrders) || 0);

    const activeProducts = products.filter((p) => p.isActive && p.isAvailable).length;
    const lowStockProducts = products.filter(
      (p) => p.isActive && p.stockEnabled && (Number(p.stock) || 0) <= 5
    );

    const paymentBreakdown = {
      CASH: 0,
      QRIS: 0,
      BANK_TRANSFER: 0,
      MULTI: 0,
    };
    const serviceBreakdown = {
      DINE_IN: 0,
      TAKEAWAY: 0,
      DELIVERY: 0,
    };

    for (const ord of validOrders) {
      paymentBreakdown[ord.paymentMethod] =
        (paymentBreakdown[ord.paymentMethod] || 0) + (Number(ord.total) || 0);
      serviceBreakdown[ord.serviceType] = (serviceBreakdown[ord.serviceType] || 0) + 1;
    }

    const totalAllRevenue = validOrders.reduce((s, o) => s + (Number(o.total) || 0), 0);
    const totalPromoDiscount = validOrders.reduce(
      (s, o) =>
        s +
        (Number(o.promoDiscount) ||
          (o.promotionSnapshots || []).reduce((ps, snap) => ps + (snap.discountAmount || 0), 0)),
      0
    );
    const promoAppliedOrdersCount = validOrders.filter(
      (o) => (Number(o.promoDiscount) || 0) > 0 || (o.promotionSnapshots?.length || 0) > 0
    ).length;

    return {
      todayRevenue,
      todayCount,
      totalAllRevenue,
      totalValidOrders: validOrders.length,
      activeProducts,
      totalProducts: products.length,
      lowStockProducts,
      paymentBreakdown,
      serviceBreakdown,
      totalPromoDiscount,
      promoAppliedOrdersCount,
    };
  }, [orders, products, analyticsDaily, todayKey]);

  const filteredOrders = useMemo(() => {
    const q = orderSearch.trim().toLowerCase();
    return orders.filter((o) => {
      if (orderStatusFilter !== 'ALL' && o.status !== orderStatusFilter) return false;
      if (orderServiceFilter !== 'ALL' && o.serviceType !== orderServiceFilter) return false;
      if (
        orderPromoFilter === 'PROMO_ONLY' &&
        !((Number(o.promoDiscount) || 0) > 0 || (o.promotionSnapshots?.length || 0) > 0)
      ) {
        return false;
      }
      if (q) {
        const matchNum = (o.orderNumber || '').toLowerCase().includes(q);
        const matchName = (o.customer?.name || '').toLowerCase().includes(q);
        const matchAddr = (o.customer?.address || '').toLowerCase().includes(q);
        return matchNum || matchName || matchAddr;
      }
      return true;
    });
  }, [orders, orderSearch, orderStatusFilter, orderServiceFilter, orderPromoFilter]);

  const filteredProducts = useMemo(() => {
    const q = productSearch.trim().toLowerCase();
    return products.filter((p) => {
      if (productCatFilter !== 'ALL' && p.categoryId !== productCatFilter) return false;
      if (onlyLowStock && !(p.stockEnabled && (Number(p.stock) || 0) <= 5)) return false;
      if (q) {
        return (
          p.name.toLowerCase().includes(q) ||
          (p.sku || '').toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [products, productSearch, productCatFilter, onlyLowStock]);

  // --- Product Handlers ---
  const openProductForm = (prod?: Product) => {
    if (prod) {
      setEditingProduct(prod);
      setProdName(prod.name);
      setProdSku(prod.sku || '');
      setProdCategoryId(prod.categoryId);
      setProdPrice(String(prod.price));
      setProdDescription(prod.description || '');
      setProdImageUrl(prod.imageUrl || '');
      setProdStockEnabled(Boolean(prod.stockEnabled));
      setProdStock(String(prod.stock ?? 0));
      setProdIsAvailable(prod.isAvailable);
      setProdIsActive(prod.isActive);
      setProdModifierIds(prod.modifierGroupIds || []);
      setProdWholesaleTiers(prod.wholesaleTiers || []);
    } else {
      setEditingProduct(null);
      setProdName('');
      setProdSku('');
      setProdCategoryId(categories[0]?.id || 'cat-seblak');
      setProdPrice('15000');
      setProdDescription('');
      setProdImageUrl('');
      setProdStockEnabled(false);
      setProdStock('20');
      setProdIsAvailable(true);
      setProdIsActive(true);
      setProdModifierIds([]);
      setProdWholesaleTiers([]);
    }
    setIsProductModalOpen(true);
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prodName.trim() || !prodCategoryId) return;
    try {
      setIsSaving(true);
      const cleanTiers = prodWholesaleTiers
        .filter((t) => t.minQty > 0 && t.price >= 0)
        .sort((a, b) => a.minQty - b.minQty);

      await FirestoreService.saveProduct({
        id: editingProduct?.id,
        name: prodName.trim(),
        sku: prodSku.trim() || generateSku(prodName, products.length + 1),
        categoryId: prodCategoryId,
        price: Math.max(0, Number(prodPrice) || 0),
        description: prodDescription.trim(),
        imageUrl: prodImageUrl.trim(),
        isActive: prodIsActive,
        isAvailable: prodIsAvailable,
        stockEnabled: prodStockEnabled,
        stock: prodStockEnabled ? Math.max(0, Math.floor(Number(prodStock) || 0)) : undefined,
        modifierGroupIds: prodModifierIds,
        wholesaleTiers: cleanTiers,
        createdAt: editingProduct?.createdAt,
      });
      setIsProductModalOpen(false);
      showToast(editingProduct ? 'Produk diperbarui.' : 'Produk baru ditambahkan.');
    } catch (err: any) {
      showToast(err?.message || 'Gagal menyimpan produk.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleQuickAdjustStock = async (prod: Product, delta: number) => {
    const nextStock = Math.max(0, (Number(prod.stock) || 0) + delta);
    try {
      await FirestoreService.adjustProductStockWithAudit({
        product: prod,
        stockEnabled: true,
        nextStock,
        nextAvailable: nextStock > 0 ? prod.isAvailable : false,
        actor: adminProfile,
        reason: `Penyesuaian cepat stok (${delta >= 0 ? `+${delta}` : delta}) menjadi ${nextStock}`,
      });
      showToast(`Stok "${prod.name}" diubah menjadi ${nextStock}.`);
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Gagal menyesuaikan stok produk.');
    }
  };

  // --- Excel Import Handlers ---
  const openImportModal = () => {
    setImportFallbackCatId(categories[0]?.id || 'cat-seblak');
    setImportFileName('');
    setImportResult(null);
    setImportError(null);
    setIsImportModalOpen(true);
  };

  const handleDownloadExcelTemplate = () => {
    const buffer = buildExcelProductTemplateBuffer(categories);
    const blob = new Blob([buffer], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'Template_Produk_LACI.xlsx';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showToast('Template Excel (.xlsx) berhasil diunduh.');
  };

  const handleExcelFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setImportError(null);
    setImportFileName(file.name);
    try {
      const parsed = await parseExcelProductFile(
        file,
        categories,
        importFallbackCatId || categories[0]?.id,
        products.length
      );
      setImportResult(parsed);
    } catch (err: any) {
      setImportResult(null);
      setImportError(err?.message || 'Gagal membaca file Excel/CSV.');
    }
  };

  const handleConfirmExcelImport = async () => {
    if (!importResult || importResult.validProducts.length === 0) return;
    try {
      setIsImporting(true);
      const count = await FirestoreService.saveProductsBatch(importResult.validProducts);
      setIsImportModalOpen(false);
      showToast(`${count} produk berhasil diimpor ke katalog LACI POS.`);
    } catch (err: any) {
      setImportError(err?.message || 'Gagal menyimpan produk hasil impor.');
    } finally {
      setIsImporting(false);
    }
  };

  // --- Category Handlers ---
  const openCategoryForm = (cat?: Category) => {
    if (cat) {
      setEditingCategory(cat);
      setCatName(cat.name);
      setCatSortOrder(String(cat.sortOrder));
      setCatIsActive(cat.isActive);
      setCatBatchEnabled(Boolean(cat.batchModifierEnabled));
      setCatBatchGroupId(cat.batchModifierGroupId || modifierGroups[0]?.id || '');
      setCatBatchRequired(Boolean(cat.batchModifierRequired));
      setCatBatchMin(String(cat.batchModifierMinSelection ?? 1));
      setCatBatchMax(String(cat.batchModifierMaxSelection ?? 2));
    } else {
      setEditingCategory(null);
      setCatName('');
      setCatSortOrder(String(categories.length + 1));
      setCatIsActive(true);
      setCatBatchEnabled(false);
      setCatBatchGroupId(modifierGroups[0]?.id || '');
      setCatBatchRequired(false);
      setCatBatchMin('1');
      setCatBatchMax('2');
    }
    setIsCatModalOpen(true);
  };

  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!catName.trim()) return;
    try {
      setIsSaving(true);
      await FirestoreService.saveCategory({
        id: editingCategory?.id,
        name: catName.trim(),
        sortOrder: Number(catSortOrder) || 1,
        isActive: catIsActive,
        batchModifierEnabled: catBatchEnabled,
        batchModifierGroupId: catBatchEnabled ? catBatchGroupId || undefined : undefined,
        batchModifierRequired: catBatchEnabled ? catBatchRequired : undefined,
        batchModifierMinSelection: catBatchEnabled ? Math.max(0, Number(catBatchMin) || 0) : undefined,
        batchModifierMaxSelection: catBatchEnabled ? Math.max(1, Number(catBatchMax) || 1) : undefined,
        createdAt: editingCategory?.createdAt,
      });
      setIsCatModalOpen(false);
      showToast(editingCategory ? 'Kategori diperbarui.' : 'Kategori ditambahkan.');
    } catch (err: any) {
      showToast(err?.message || 'Gagal menyimpan kategori.');
    } finally {
      setIsSaving(false);
    }
  };

  // --- Modifier Group Handlers ---
  const openModifierForm = (grp?: ModifierGroup) => {
    if (grp) {
      setEditingModGroup(grp);
      setModName(grp.name);
      setModSelectionType(grp.selectionType || 'SINGLE');
      setModMinSel(String(grp.minSelection));
      setModMaxSel(String(grp.maxSelection));
      setModRequired(grp.isRequired);
      setModActive(grp.isActive);
      setModItems(grp.items || []);
    } else {
      setEditingModGroup(null);
      setModName('');
      setModSelectionType('SINGLE');
      setModMinSel('1');
      setModMaxSel('1');
      setModRequired(false);
      setModActive(true);
      setModItems([
        { id: `opt-${Date.now()}`, name: 'Opsi Standar', price: 0, isAvailable: true, status: 'AVAILABLE' },
      ]);
    }
    setIsModModalOpen(true);
  };

  const handleSaveModifierGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!modName.trim()) return;
    try {
      setIsSaving(true);
      const cleanItems = modItems
        .filter((it) => it.name.trim())
        .map((it) => ({
          ...it,
          name: it.name.trim(),
          price: Math.max(0, Number(it.price) || 0),
          status: (it.isAvailable ? 'AVAILABLE' : 'SOLD_OUT') as 'AVAILABLE' | 'SOLD_OUT',
        }));

      await FirestoreService.saveModifierGroup({
        id: editingModGroup?.id,
        name: modName.trim(),
        selectionType: modSelectionType,
        minSelection: Math.max(0, Number(modMinSel) || 0),
        maxSelection: Math.max(1, Number(modMaxSel) || 1),
        isRequired: modRequired,
        isActive: modActive,
        items: cleanItems,
        createdAt: editingModGroup?.createdAt,
      });
      setIsModModalOpen(false);
      showToast(editingModGroup ? 'Modifier group diperbarui.' : 'Modifier group ditambahkan.');
    } catch (err: any) {
      showToast(err?.message || 'Gagal menyimpan modifier.');
    } finally {
      setIsSaving(false);
    }
  };

  // --- Staff Create & Management ---
  const handleCreateStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    setStaffFeedback(null);
    if (!staffName.trim() || !staffEmail.trim() || staffPassword.length < 6) {
      setStaffFeedback({
        type: 'err',
        text: 'Lengkapi nama, email valid, dan password minimal 6 karakter.',
      });
      return;
    }
    try {
      setIsSaving(true);
      const res = await createStaffAccount(staffEmail, staffPassword, staffName, staffRole);
      setStaffFeedback({
        type: 'ok',
        text: res.verificationSent
          ? `Akun staf "${staffName.trim()}" (${getRoleDisplayLabel(staffRole)}) dibuat. Email verifikasi telah dikirim ke ${staffEmail.trim()}.`
          : `Akun staf "${staffName.trim()}" dibuat, tetapi pengiriman email verifikasi gagal. Minta staf menekan Kirim Ulang saat login.`,
      });
      setStaffName('');
      setStaffEmail('');
      setStaffPassword('');
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Gagal membuat akun staf. Pastikan Anda login sebagai Owner/Admin.';
      setStaffFeedback({
        type: 'err',
        text: msg,
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleToggleStaffActive = async (member: AdminUser) => {
    try {
      setStaffActionBusyId(member.id);
      await updateStaffAccount(member, { isActive: !member.isActive });
      showToast(
        `Akun "${member.name}" ${!member.isActive ? 'diaktifkan' : 'dinonaktifkan'}.`
      );
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Gagal memperbarui status staf.');
    } finally {
      setStaffActionBusyId(null);
    }
  };

  const handleChangeStaffRole = async (member: AdminUser, nextRole: Role) => {
    if (member.role === nextRole) return;
    try {
      setStaffActionBusyId(member.id);
      await updateStaffAccount(member, { role: nextRole });
      showToast(`Peran "${member.name}" diubah ke ${getRoleDisplayLabel(nextRole)}.`);
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Gagal mengubah peran staf.');
    } finally {
      setStaffActionBusyId(null);
    }
  };

  // --- Store Settings Save ---
  const handleSaveSettings = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!canManageSettings) {
      showToast('Hanya Owner atau Admin yang dapat mengubah pengaturan toko.');
      return;
    }
    try {
      setIsSaving(true);
      setSettingsSaveStatus('idle');
      setSettingsSaveError(null);
      await FirestoreService.saveSettings(settingsForm);
      setSettingsSaveStatus('saved');
      showToast('Pengaturan toko disimpan.');
    } catch (err: any) {
      const msg = err?.message || 'Gagal menyimpan pengaturan toko.';
      setSettingsSaveStatus('error');
      setSettingsSaveError(msg);
      showToast(msg);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0A0A0C] text-[#F5F5F7] flex flex-col lg:flex-row">
      {/* Desktop Left Sidebar */}
      <aside className="hidden lg:flex w-[256px] shrink-0 flex-col bg-[#101014] border-r border-white/10 sticky top-0 h-screen">
        <div className="p-5 border-b border-white/10 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl overflow-hidden border border-[#FF4500]/45 bg-[#1C1C22] shrink-0">
            <img
              src={resolveBrandLogoUrl(settings.logoUrl)}
              alt={settings.storeName}
              onError={(e) => {
                (e.target as HTMLImageElement).src = LACI_BRAND_LOGO;
              }}
              className="w-full h-full object-cover"
            />
          </div>
          <div className="min-w-0">
            <h1 className="font-heading text-sm font-extrabold text-[#F5F5F7] truncate">
              Panel Admin LACI
            </h1>
            <p className="text-[11px] text-[#9A9AA6] truncate">
              {settings.storeName}
            </p>
          </div>
        </div>

        <nav className="flex-1 p-3 space-y-1.5 overflow-y-auto" aria-label="Navigasi Admin">
          {visibleTabs.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`w-full px-4 py-2.5 floating-pill-btn text-xs font-bold flex items-center gap-3 cursor-pointer ${
                  active
                    ? 'bg-[#FF4500] border border-[#FF5A1F] text-white shadow-[0_8px_20px_-6px_rgba(255,69,0,0.55)]'
                    : 'bg-transparent border border-transparent text-[#B4B4BE] hover:bg-[#1C1C22] hover:border-white/10 hover:text-white shadow-none'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-white/10 space-y-2">
          <div className="px-3 py-2.5 rounded-xl bg-[#141418] border border-white/8">
            <p className="text-[11px] font-bold text-[#F5F5F7] truncate">
              {adminProfile?.name || 'Admin LACI'}
            </p>
            <p className="text-[10px] text-[#9A9AA6] truncate">
              {getRoleDisplayLabel(adminProfile?.role)}
            </p>
          </div>
          <button
            type="button"
            onClick={onBackToPos}
            className="w-full py-2.5 px-4 floating-pill-btn bg-[#1C1C22] border border-white/12 hover:border-[#FF4500]/50 text-xs font-bold text-[#F5F5F7] flex items-center justify-center gap-2 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5 text-[#FF5A1F]" />
            <span>Kembali ke Kasir</span>
          </button>
          <button
            type="button"
            onClick={() => void signOut()}
            data-testid="admin-sidebar-auth-btn"
            className="w-full py-2.5 px-4 floating-pill-btn border text-xs font-bold flex items-center justify-center gap-2 cursor-pointer bg-rose-500/12 border-rose-500/30 hover:bg-rose-500/20 text-rose-200"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Log Out</span>
          </button>
        </div>
      </aside>

      {/* Mobile Floating Pill Header & Horizontal Pill Tabs */}
      <header className="lg:hidden sticky top-0 z-30 px-3 pt-2.5 pb-1.5 bg-gradient-to-b from-[#0A0A0C] via-[#0A0A0C]/90 to-transparent pointer-events-none">
        <div className="pointer-events-auto rounded-full bg-[#141418]/92 backdrop-blur-xl border border-white/12 px-3 py-1.5 shadow-[0_14px_30px_-10px_rgba(0,0,0,0.85),inset_0_1px_0_rgba(255,255,255,0.08)] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-8 h-8 rounded-full overflow-hidden border border-[#FF4500]/45 shrink-0 bg-[#1C1C22]">
              <img
                src={resolveBrandLogoUrl(settings.logoUrl)}
                alt="LACI"
                onError={(e) => {
                  (e.target as HTMLImageElement).src = LACI_BRAND_LOGO;
                }}
                className="w-full h-full object-cover"
              />
            </div>
            <div className="min-w-0">
              <h1 className="font-heading text-xs sm:text-sm font-extrabold text-[#F5F5F7] truncate">
                Panel Admin LACI
              </h1>
              <p className="text-[10px] text-[#9A9AA6] truncate">
                {adminProfile?.name}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => void signOut()}
              aria-label="Log Out"
              className="px-3 py-1.5 floating-pill-btn border text-xs font-bold flex items-center gap-1 shrink-0 cursor-pointer bg-rose-500/15 border-rose-500/30 text-rose-200"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Log Out</span>
            </button>
            <button
              type="button"
              onClick={onBackToPos}
              className="px-3.5 py-1.5 floating-pill-btn bg-[#1C1C22] border border-white/12 text-xs font-bold text-[#F5F5F7] flex items-center gap-1.5 shrink-0 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5 text-[#FF5A1F]" />
              <span>Kasir</span>
            </button>
          </div>
        </div>

        <div className="pointer-events-auto pt-2 flex items-center gap-1.5 overflow-x-auto scrollbar-hide">
          {visibleTabs.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`px-3.5 py-1.5 floating-pill-btn text-[11px] font-bold flex items-center gap-1.5 shrink-0 cursor-pointer ${
                  active
                    ? 'bg-[#FF4500] border border-[#FF5A1F] text-white'
                    : 'bg-[#1C1C22] text-[#9A9AA6] border border-white/10'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </header>

      {toastMsg && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 lg:left-[calc(50%+128px)] z-50 max-w-[90vw] px-4 py-2.5 rounded-full bg-[#1C1C22] border border-[#FF4500]/55 text-xs font-bold text-[#F5F5F7] shadow-2xl animate-slideUp text-center">
          {toastMsg}
        </div>
      )}

      {/* Main Workspace */}
      <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8 pb-10">
        <div className="max-w-[1200px] mx-auto">
          <AnimatePresence initial={false} mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
              className="space-y-6"
            >
              {/* TAB 1: OVERVIEW */}
              {activeTab === 'OVERVIEW' && (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <h2 className="font-heading text-xl sm:text-2xl font-extrabold text-[#F5F5F7]">
                      Ringkasan Operasional
                    </h2>
                    <span className="text-xs font-semibold text-[#9A9AA6]">
                      Status Toko:{' '}
                      <strong className={settings.isOpen ? 'text-emerald-400' : 'text-rose-400'}>
                        {settings.isOpen ? 'Buka' : 'Tutup'}
                      </strong>
                    </span>
                  </div>

                  {/* KPI Grid */}
                  <div ref={overviewKpiScope} className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                    <div className="admin-kpi-stagger clay-card rounded-2xl p-4 space-y-1">
                      <p className="text-[11px] font-bold text-[#9A9AA6]">Omzet Hari Ini</p>
                      <p className="font-heading text-xl sm:text-2xl font-black text-[#FF5A1F] tabular-nums">
                        Rp {metrics.todayRevenue.toLocaleString('id-ID')}
                      </p>
                      <p className="text-[11px] text-[#787885] tabular-nums">
                        {metrics.todayCount} transaksi
                      </p>
                    </div>

                    <div className="admin-kpi-stagger clay-card rounded-2xl p-4 space-y-1">
                      <p className="text-[11px] font-bold text-[#9A9AA6]">Total Omzet</p>
                      <p className="font-heading text-xl sm:text-2xl font-black text-[#F5F5F7] tabular-nums">
                        Rp {metrics.totalAllRevenue.toLocaleString('id-ID')}
                      </p>
                      <p className="text-[11px] text-[#787885] tabular-nums">
                        {metrics.totalValidOrders} selesai
                      </p>
                    </div>

                    <div className="admin-kpi-stagger clay-card rounded-2xl p-4 space-y-1">
                      <p className="text-[11px] font-bold text-[#9A9AA6]">Menu Aktif</p>
                      <p className="font-heading text-xl sm:text-2xl font-black text-emerald-400 tabular-nums">
                        {metrics.activeProducts} / {metrics.totalProducts}
                      </p>
                      <p className="text-[11px] text-[#787885]">dari {metrics.totalProducts} menu</p>
                    </div>

                    <div className="admin-kpi-stagger clay-card rounded-2xl p-4 space-y-1">
                      <p className="text-[11px] font-bold text-[#9A9AA6]">Perlu Restok</p>
                      <p
                        className={`font-heading text-xl sm:text-2xl font-black tabular-nums ${
                          metrics.lowStockProducts.length > 0
                            ? 'text-amber-400'
                            : 'text-emerald-400'
                        }`}
                      >
                        {metrics.lowStockProducts.length} Menu
                      </p>
                      <p className="text-[11px] text-[#787885]">Stok &le; 5</p>
                    </div>
                  </div>

                  {/* Payment & Service Breakdown */}
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    <div className="clay-card rounded-2xl p-5 space-y-4">
                      <div className="flex items-center justify-between">
                        <h3 className="font-heading text-sm font-extrabold text-[#F5F5F7] flex items-center gap-2">
                          <TrendingUp className="w-4 h-4 text-[#FF5A1F]" />
                          <span>Metode Pembayaran</span>
                        </h3>
                      </div>
                      <div className="space-y-3 text-xs">
                        {(
                          [
                            ['CASH', 'Tunai (Cash)'],
                            ['QRIS', 'QRIS'],
                            ['BANK_TRANSFER', 'Transfer Bank'],
                            ['MULTI', 'Split Payment'],
                          ] as const
                        ).map(([key, label]) => {
                          const val = metrics.paymentBreakdown[key] || 0;
                          const pct =
                            metrics.totalAllRevenue > 0
                              ? Math.round((val / metrics.totalAllRevenue) * 100)
                              : 0;
                          return (
                            <div key={key} className="space-y-1">
                              <div className="flex justify-between">
                                <span className="font-semibold text-[#D1D1DA]">{label}</span>
                                <span className="font-bold text-[#F5F5F7] tabular-nums">
                                  Rp {val.toLocaleString('id-ID')} ({pct}%)
                                </span>
                              </div>
                              <div className="h-2 rounded-full bg-[#1C1C22] overflow-hidden">
                                <div
                                  className="h-full rounded-full bg-gradient-to-r from-[#FF4500] to-[#FF7847] transition-all duration-300"
                                  style={{ width: `${pct}%` }}
                                />
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    <div className="clay-card rounded-2xl p-5 space-y-4">
                      <h3 className="font-heading text-sm font-extrabold text-[#F5F5F7]">
                        Layanan &amp; Stok
                      </h3>
                      <div className="grid grid-cols-3 gap-2.5 text-center">
                        <div className="p-3 rounded-xl bg-[#1C1C22] border border-white/8">
                          <p className="text-[11px] text-[#9A9AA6]">Makan di Tempat</p>
                          <p className="font-heading text-lg font-black text-[#F5F5F7] tabular-nums mt-0.5">
                            {metrics.serviceBreakdown.DINE_IN}
                          </p>
                        </div>
                        <div className="p-3 rounded-xl bg-[#1C1C22] border border-white/8">
                          <p className="text-[11px] text-[#9A9AA6]">Bawa Pulang</p>
                          <p className="font-heading text-lg font-black text-[#F5F5F7] tabular-nums mt-0.5">
                            {metrics.serviceBreakdown.TAKEAWAY}
                          </p>
                        </div>
                        <div className="p-3 rounded-xl bg-[#1C1C22] border border-white/8">
                          <p className="text-[11px] text-[#9A9AA6]">Delivery Kurir</p>
                          <p className="font-heading text-lg font-black text-[#FF5A1F] tabular-nums mt-0.5">
                            {metrics.serviceBreakdown.DELIVERY}
                          </p>
                        </div>
                      </div>

                      <div className="p-3 rounded-xl bg-[#141418] border border-white/8 flex items-center justify-between text-xs">
                        <div>
                          <p className="font-bold text-[#D1D1DA]">Total Hemat Promo</p>
                          <p className="text-[11px] text-[#787885]">
                            Dari {metrics.promoAppliedOrdersCount} transaksi promo
                          </p>
                        </div>
                        <span className="font-heading text-sm font-black text-emerald-300 tabular-nums">
                          Rp {metrics.totalPromoDiscount.toLocaleString('id-ID')}
                        </span>
                      </div>

                      {metrics.lowStockProducts.length > 0 && (
                        <div className="pt-2 space-y-1.5">
                          <p className="text-[11px] font-bold text-amber-300 flex items-center gap-1.5">
                            <AlertTriangle className="w-3.5 h-3.5" />
                            <span>Menu Stok Menipis</span>
                          </p>
                          <div className="space-y-1 max-h-28 overflow-y-auto pr-1">
                            {metrics.lowStockProducts.map((p) => (
                              <div
                                key={p.id}
                                className="flex items-center justify-between text-xs px-3 py-1.5 rounded-lg bg-[#1C1C22]"
                              >
                                <span className="truncate text-[#D1D1DA]">{p.name}</span>
                                <span className="font-bold text-amber-300 tabular-nums">
                                  Sisa {p.stock ?? 0}
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Recent Orders */}
                  <div className="clay-card rounded-2xl p-5 space-y-3">
                    <div className="flex items-center justify-between">
                      <h3 className="font-heading text-sm font-extrabold text-[#F5F5F7]">
                        Transaksi Terbaru
                      </h3>
                      <button
                        type="button"
                        onClick={() => setActiveTab('ORDERS')}
                        className="text-xs font-bold text-[#FF7847] hover:underline cursor-pointer"
                      >
                        Lihat Semua
                      </button>
                    </div>
                    {orders.length === 0 ? (
                      <p className="text-xs text-[#9A9AA6] py-4">Belum ada transaksi tercatat.</p>
                    ) : (
                      <div className="space-y-2">
                        {orders.slice(0, 4).map((ord) => (
                          <div
                            key={ord.id}
                            className="p-3 rounded-xl bg-[#1C1C22] border border-white/8 flex flex-wrap items-center justify-between gap-2"
                          >
                            <div className="min-w-0">
                              <div className="flex items-center gap-2">
                                <span className="font-heading text-xs font-extrabold text-[#F5F5F7]">
                                  {ord.orderNumber}
                                </span>
                                <span
                                  className={`px-2 py-0.5 rounded-md border text-[10px] font-bold ${getStatusBadgeClass(
                                    ord.status
                                  )}`}
                                >
                                  {formatOrderStatusLabel(ord.status)}
                                </span>
                                <span className="text-[11px] text-[#9A9AA6]">
                                  {formatServiceLabel(ord.serviceType)}
                                </span>
                              </div>
                              <p className="text-[11px] text-[#D1D1DA] truncate mt-0.5">
                                {ord.customer?.name} · {formatPaymentLabel(ord.paymentMethod)}
                                {ord.serviceType === 'DELIVERY' && ord.customer?.address
                                  ? ` · ${ord.customer.address}`
                                  : ''}
                              </p>
                            </div>
                            <div className="flex items-center gap-2.5">
                              <span className="font-heading text-xs font-extrabold text-[#FF5A1F] tabular-nums">
                                Rp {ord.total.toLocaleString('id-ID')}
                              </span>
                              <button
                                type="button"
                                onClick={() => setReceiptOrder(ord)}
                                className="px-2.5 py-1.5 rounded-lg bg-[#141418] border border-white/10 text-[11px] font-bold text-[#F5F5F7] flex items-center gap-1 hover:border-[#FF4500]/50 cursor-pointer"
                              >
                                <Receipt className="w-3 h-3 text-[#FF5A1F]" />
                                <span>Struk</span>
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </>
              )}

              {/* TAB 2: ORDERS */}
              {activeTab === 'ORDERS' && (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <h2 className="font-heading text-xl sm:text-2xl font-extrabold text-[#F5F5F7]">
                      Manajemen Pesanan
                    </h2>
                  </div>

                  <div className="clay-card rounded-2xl p-3.5 grid grid-cols-1 sm:grid-cols-5 gap-2.5">
                    <div className="sm:col-span-2 relative">
                      <Search className="w-4 h-4 text-[#9A9AA6] absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={orderSearch}
                        onChange={(e) => setOrderSearch(e.target.value)}
                        placeholder="Cari no. struk, pelanggan, atau alamat..."
                        className="w-full pl-9 pr-3 py-2 rounded-xl bg-[#1C1C22] border border-white/10 text-xs text-[#F5F5F7] focus:outline-hidden focus:border-[#FF4500]"
                      />
                    </div>
                    <select
                      aria-label="Filter layanan pesanan"
                      value={orderServiceFilter}
                      onChange={(e) => setOrderServiceFilter(e.target.value)}
                      className="px-3 py-2 rounded-xl bg-[#1C1C22] border border-white/10 text-xs text-[#F5F5F7] font-semibold"
                    >
                      <option value="ALL">Semua Layanan</option>
                      <option value="DINE_IN">Makan di Tempat</option>
                      <option value="TAKEAWAY">Bawa Pulang</option>
                      <option value="DELIVERY">Delivery Kurir</option>
                    </select>
                    <select
                      aria-label="Filter status pesanan"
                      value={orderStatusFilter}
                      onChange={(e) => setOrderStatusFilter(e.target.value)}
                      className="px-3 py-2 rounded-xl bg-[#1C1C22] border border-white/10 text-xs text-[#F5F5F7] font-semibold"
                    >
                      <option value="ALL">Semua Status</option>
                      {ORDER_STATUS_OPTIONS.map((st) => (
                        <option key={st.value} value={st.value}>
                          {st.label}
                        </option>
                      ))}
                    </select>
                    <select
                      aria-label="Filter promo pesanan"
                      value={orderPromoFilter}
                      onChange={(e) =>
                        setOrderPromoFilter(e.target.value as 'ALL' | 'PROMO_ONLY')
                      }
                      className="px-3 py-2 rounded-xl bg-[#1C1C22] border border-white/10 text-xs text-[#F5F5F7] font-semibold"
                    >
                      <option value="ALL">Semua Transaksi</option>
                      <option value="PROMO_ONLY">Pakai Promo</option>
                    </select>
                  </div>

                  <div className="space-y-2.5">
                    {filteredOrders.length === 0 ? (
                      <div className="clay-card rounded-2xl p-10 text-center text-xs text-[#9A9AA6]">
                        Tidak ada pesanan yang sesuai filter.
                      </div>
                    ) : (
                      filteredOrders.map((ord) => (
                        <div
                          key={ord.id}
                          className="clay-card rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                        >
                          <div className="space-y-1 min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-heading text-sm font-extrabold text-[#F5F5F7]">
                                {ord.orderNumber}
                              </span>
                              <span
                                className={`px-2 py-0.5 rounded-md border text-[10px] font-bold ${getStatusBadgeClass(
                                  ord.status
                                )}`}
                              >
                                {formatOrderStatusLabel(ord.status)}
                              </span>
                              <span className="text-[11px] font-semibold text-[#9A9AA6]">
                                {formatServiceLabel(ord.serviceType)} · {formatPaymentLabel(ord.paymentMethod)}
                              </span>
                              <span className="text-[11px] text-[#787885]">
                                {new Date(ord.createdAt).toLocaleString('id-ID')}
                              </span>
                            </div>

                            <p className="text-xs font-semibold text-[#D1D1DA]">
                              {ord.customer?.name} · {ord.items.length} item
                            </p>

                            {ord.promotionSnapshots && ord.promotionSnapshots.length > 0 && (
                              <div className="flex flex-wrap gap-1.5 pt-0.5">
                                {ord.promotionSnapshots.map((snap) => (
                                  <span
                                    key={snap.promotionId}
                                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-500/15 border border-emerald-500/30 text-[10px] font-bold text-emerald-300 tabular-nums"
                                  >
                                    <Tag className="w-2.5 h-2.5" />
                                    <span>
                                      {snap.promotionName} (-Rp{' '}
                                      {snap.discountAmount.toLocaleString('id-ID')})
                                    </span>
                                  </span>
                                ))}
                              </div>
                            )}

                            {ord.serviceType === 'DELIVERY' && ord.customer?.address && (
                              <p className="text-xs text-[#FF8A5C] flex items-start gap-1.5">
                                <MapPin className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                                <span>
                                  {ord.customer.address}
                                  {ord.deliveryFee > 0
                                    ? ` (Ongkir Rp ${ord.deliveryFee.toLocaleString('id-ID')})`
                                    : ''}
                                </span>
                              </p>
                            )}
                          </div>

                          <div className="flex items-center gap-2.5 shrink-0">
                            <span className="font-heading text-sm font-black text-[#FF5A1F] tabular-nums">
                              Rp {ord.total.toLocaleString('id-ID')}
                            </span>
                            <select
                              aria-label={`Ubah status ${ord.orderNumber}`}
                              value={ord.status}
                              disabled={
                                ORDER_TERMINAL_STATUSES.includes(ord.status) ||
                                (ord.status === 'COMPLETED' && !canCancelOrders)
                              }
                              onChange={async (e) => {
                                const nextStatus = e.target.value as OrderStatus;
                                if (nextStatus === ord.status) return;
                                if (!allowedOrderStatusValues.includes(nextStatus)) {
                                  showToast('Peran Anda tidak diizinkan mengubah ke status tersebut.');
                                  return;
                                }
                                if (requiresCancellationReason(nextStatus)) {
                                  setOrderReasonPrompt({
                                    order: ord,
                                    nextStatus,
                                    reason: '',
                                  });
                                  return;
                                }
                                try {
                                  await FirestoreService.updateOrderStatus(ord.id, nextStatus, {
                                    fromStatus: ord.status,
                                    actor: adminProfile,
                                    orderNumber: ord.orderNumber,
                                  });
                                  showToast(
                                    `Status ${ord.orderNumber} diubah ke ${formatOrderStatusLabel(nextStatus)}.`
                                  );
                                } catch (err: unknown) {
                                  showToast(
                                    err instanceof Error
                                      ? err.message
                                      : 'Gagal mengubah status pesanan.'
                                  );
                                }
                              }}
                              className="px-2.5 py-1.5 rounded-xl bg-[#1C1C22] border border-white/10 text-[11px] font-bold text-[#F5F5F7] disabled:opacity-60"
                            >
                              {ORDER_STATUS_OPTIONS.filter(
                                (st) =>
                                  st.value === ord.status ||
                                  (allowedOrderStatusValues.includes(st.value) &&
                                    canTransitionOrderStatus(
                                      adminProfile,
                                      ord.status,
                                      st.value,
                                      'reason-preview'
                                    ).allowed)
                              ).map((st) => (
                                <option key={st.value} value={st.value}>
                                  {st.label}
                                </option>
                              ))}
                            </select>
                            <button
                              type="button"
                              onClick={() => setReceiptOrder(ord)}
                              className="px-3 py-1.5 rounded-xl bg-[#1C1C22] border border-white/10 hover:border-[#FF4500]/50 text-xs font-bold text-[#F5F5F7] flex items-center gap-1.5 cursor-pointer"
                            >
                              <Receipt className="w-3.5 h-3.5 text-[#FF5A1F]" />
                              <span>Struk</span>
                            </button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </>
              )}

              {/* TAB 3: PRODUCTS & STOCK */}
              {activeTab === 'PRODUCTS' && (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <h2 className="font-heading text-xl sm:text-2xl font-extrabold text-[#F5F5F7]">
                      Produk &amp; Stok
                    </h2>
                    {canManageMaster && (
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={openImportModal}
                          className="px-3.5 py-2.5 rounded-2xl bg-[#1C1C22] border border-emerald-500/35 hover:border-emerald-400/60 text-emerald-300 text-xs font-extrabold flex items-center gap-2 transition-colors cursor-pointer"
                        >
                          <FileSpreadsheet className="w-4 h-4" />
                          <span>Import Excel</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => openProductForm()}
                          className="clay-button-primary px-4 py-2.5 text-xs flex items-center gap-2 cursor-pointer"
                        >
                          <Plus className="w-4 h-4" />
                          <span>Tambah Produk</span>
                        </button>
                      </div>
                    )}
                  </div>

                  <div className="clay-card rounded-2xl p-3.5 flex flex-col sm:flex-row gap-2.5">
                    <div className="flex-1 relative">
                      <Search className="w-4 h-4 text-[#9A9AA6] absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={productSearch}
                        onChange={(e) => setProductSearch(e.target.value)}
                        placeholder="Cari nama produk atau SKU..."
                        className="w-full pl-9 pr-3 py-2 rounded-xl bg-[#1C1C22] border border-white/10 text-xs text-[#F5F5F7]"
                      />
                    </div>
                    <select
                      value={productCatFilter}
                      onChange={(e) => setProductCatFilter(e.target.value)}
                      className="px-3 py-2 rounded-xl bg-[#1C1C22] border border-white/10 text-xs text-[#F5F5F7] font-semibold"
                    >
                      <option value="ALL">Semua Kategori</option>
                      {categories.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() => setOnlyLowStock((v) => !v)}
                      className={`px-3 py-2 rounded-xl border text-xs font-bold cursor-pointer ${
                        onlyLowStock
                          ? 'bg-amber-500/15 border-amber-500/40 text-amber-300'
                          : 'bg-[#1C1C22] border-white/10 text-[#9A9AA6]'
                      }`}
                    >
                      Stok Menipis
                    </button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {filteredProducts.map((prod) => {
                      const catName =
                        categories.find((c) => c.id === prod.categoryId)?.name || 'Tanpa Kategori';
                      return (
                        <div
                          key={prod.id}
                          className="clay-card rounded-2xl p-3.5 flex items-start gap-3"
                        >
                          <img
                            src={resolveBrandLogoUrl(prod.imageUrl)}
                            alt={prod.name}
                            onError={(e) => {
                              (e.target as HTMLImageElement).src = LACI_BRAND_LOGO;
                            }}
                            className="w-16 h-16 rounded-xl object-cover bg-[#1C1C22] border border-white/10 shrink-0"
                          />
                          <div className="flex-1 min-w-0 space-y-1">
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0">
                                <h3 className="font-heading text-sm font-extrabold text-[#F5F5F7] truncate">
                                  {prod.name}
                                </h3>
                                <p className="text-[11px] text-[#9A9AA6] truncate">
                                  {catName} {prod.sku ? `· ${prod.sku}` : ''}
                                </p>
                              </div>
                              <span className="font-heading text-xs font-black text-[#FF5A1F] tabular-nums shrink-0">
                                Rp {prod.price.toLocaleString('id-ID')}
                              </span>
                            </div>

                            <div className="flex flex-wrap items-center justify-between gap-2 pt-1.5">
                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  disabled={!canAdjustStock}
                                  onClick={async () => {
                                    try {
                                      await FirestoreService.adjustProductStockWithAudit({
                                        product: prod,
                                        nextAvailable: !prod.isAvailable,
                                        actor: adminProfile,
                                        reason: `Ubah ketersediaan "${prod.name}" menjadi ${
                                          !prod.isAvailable ? 'Tersedia' : 'Habis'
                                        }`,
                                      });
                                      showToast(
                                        `"${prod.name}" ditandai ${
                                          !prod.isAvailable ? 'Tersedia' : 'Habis'
                                        }.`
                                      );
                                    } catch (err: unknown) {
                                      showToast(
                                        err instanceof Error
                                          ? err.message
                                          : 'Gagal memperbarui ketersediaan produk.'
                                      );
                                    }
                                  }}
                                  className={`px-2 py-1 rounded-lg text-[10px] font-bold border ${
                                    canAdjustStock ? 'cursor-pointer' : 'cursor-default opacity-70'
                                  } ${
                                    prod.isAvailable
                                      ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300'
                                      : 'bg-rose-500/15 border-rose-500/30 text-rose-300'
                                  }`}
                                >
                                  {prod.isAvailable ? 'Tersedia' : 'Habis'}
                                </button>

                                {prod.stockEnabled && (
                                  <div className="flex items-center gap-1 px-2 py-0.5 rounded-lg bg-[#1C1C22] border border-white/10 text-[11px] font-bold tabular-nums">
                                    {canAdjustStock && (
                                      <button
                                        type="button"
                                        onClick={() => void handleQuickAdjustStock(prod, -1)}
                                        className="px-1 text-[#9A9AA6] hover:text-white cursor-pointer"
                                      >
                                        -
                                      </button>
                                    )}
                                    <span>Stok: {prod.stock ?? 0}</span>
                                    {canAdjustStock && (
                                      <button
                                        type="button"
                                        onClick={() => void handleQuickAdjustStock(prod, 1)}
                                        className="px-1 text-[#FF5A1F] hover:text-white cursor-pointer"
                                      >
                                        +
                                      </button>
                                    )}
                                  </div>
                                )}
                              </div>

                              {canManageMaster && (
                                <div className="flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => openProductForm(prod)}
                                    className="p-1.5 rounded-lg bg-[#1C1C22] border border-white/10 hover:border-[#FF4500]/50 text-[#D1D1DA] cursor-pointer"
                                    aria-label={`Edit ${prod.name}`}
                                  >
                                    <Edit3 className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setDeleteConfirm({
                                        title: 'Hapus Produk',
                                        message: `Yakin ingin menghapus "${prod.name}" dari katalog LACI POS?`,
                                        onConfirm: async () => {
                                          await FirestoreService.deleteProduct(prod.id);
                                          showToast(`Produk "${prod.name}" dihapus.`);
                                        },
                                      })
                                    }
                                    className="p-1.5 rounded-lg bg-rose-500/10 border border-rose-500/25 text-rose-300 hover:bg-rose-500/20 cursor-pointer"
                                    aria-label={`Hapus ${prod.name}`}
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </>
              )}

              {/* TAB 4: CATEGORIES & MODIFIERS */}
              {activeTab === 'CATEGORIES' && (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {/* Categories */}
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <h2 className="font-heading text-lg font-extrabold text-[#F5F5F7]">
                        Kategori
                      </h2>
                      {canManageMaster && (
                        <button
                          type="button"
                          onClick={() => openCategoryForm()}
                          className="clay-button-primary px-3 py-2 text-xs flex items-center gap-1.5 cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>Kategori</span>
                        </button>
                      )}
                    </div>

                    <div className="space-y-2">
                      {categories.map((cat) => (
                        <div
                          key={cat.id}
                          className="clay-card rounded-2xl p-3.5 flex items-center justify-between gap-2"
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="text-[11px] font-mono text-[#787885]">
                                #{cat.sortOrder}
                              </span>
                              <h3 className="font-heading text-sm font-extrabold text-[#F5F5F7] truncate">
                                {cat.name}
                              </h3>
                              {cat.batchModifierEnabled && (
                                <span className="px-1.5 py-0.5 rounded-md bg-[#FF4500]/15 text-[#FF7847] text-[10px] font-bold">
                                  Mode Porsi
                                </span>
                              )}
                            </div>
                            <p className="text-[11px] text-[#9A9AA6]">
                              {cat.isActive ? 'Aktif di kasir' : 'Disembunyikan'}
                            </p>
                          </div>
                          {canManageMaster && (
                            <div className="flex items-center gap-1.5 shrink-0">
                              <button
                                type="button"
                                onClick={() => openCategoryForm(cat)}
                                className="p-1.5 rounded-lg bg-[#1C1C22] border border-white/10 text-[#D1D1DA] cursor-pointer"
                                aria-label={`Edit kategori ${cat.name}`}
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  setDeleteConfirm({
                                    title: 'Hapus Kategori',
                                    message: `Hapus kategori "${cat.name}"? Produk di dalamnya perlu dipindahkan ke kategori lain.`,
                                    onConfirm: async () => {
                                      await FirestoreService.deleteCategory(cat.id);
                                      showToast(`Kategori "${cat.name}" dihapus.`);
                                    },
                                  })
                                }
                                className="p-1.5 rounded-lg bg-rose-500/10 text-rose-300 cursor-pointer"
                                aria-label={`Hapus kategori ${cat.name}`}
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Modifier Groups */}
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <h2 className="font-heading text-lg font-extrabold text-[#F5F5F7]">
                        Modifier &amp; Topping
                      </h2>
                      {canManageMaster && (
                        <button
                          type="button"
                          onClick={() => openModifierForm()}
                          className="clay-button-primary px-3 py-2 text-xs flex items-center gap-1.5 cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>Modifier</span>
                        </button>
                      )}
                    </div>

                    <div className="space-y-2">
                      {modifierGroups.map((grp) => (
                        <div
                          key={grp.id}
                          className="clay-card rounded-2xl p-3.5 flex items-center justify-between gap-2"
                        >
                          <div className="min-w-0">
                            <h3 className="font-heading text-sm font-extrabold text-[#F5F5F7] truncate">
                              {grp.name}
                            </h3>
                            <p className="text-[11px] text-[#9A9AA6]">
                              {grp.selectionType === 'SINGLE' ? 'Pilih 1' : 'Pilih Banyak'} ·{' '}
                              {grp.items.length} opsi ·{' '}
                              {grp.isRequired ? 'Wajib' : 'Opsional'}
                            </p>
                          </div>
                          {canManageMaster && (
                            <div className="flex items-center gap-1.5 shrink-0">
                              <button
                                type="button"
                                onClick={() => openModifierForm(grp)}
                                className="p-1.5 rounded-lg bg-[#1C1C22] border border-white/10 text-[#D1D1DA] cursor-pointer"
                                aria-label={`Edit modifier ${grp.name}`}
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  setDeleteConfirm({
                                    title: 'Hapus Grup Modifier',
                                    message: `Yakin menghapus grup modifier "${grp.name}"?`,
                                    onConfirm: async () => {
                                      await FirestoreService.deleteModifierGroup(grp.id);
                                      showToast(`Modifier "${grp.name}" dihapus.`);
                                    },
                                  })
                                }
                                className="p-1.5 rounded-lg bg-rose-500/10 text-rose-300 cursor-pointer"
                                aria-label={`Hapus modifier ${grp.name}`}
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 5: PROMOS */}
              {activeTab === 'PROMOS' && (
                <PromotionManagementTab
                  promos={promos}
                  products={products}
                  categories={categories}
                  snapshots={promotionSnapshots}
                  tenantId={activeTenantId}
                  canEditPromos={canEditPromos(adminProfile)}
                  canDeletePromos={canDeletePromos(adminProfile)}
                  onToast={showToast}
                  onRequestDelete={setDeleteConfirm}
                />
              )}

              {/* TAB 6: STAFF & ACCESS */}
              {activeTab === 'STAFF' && allowedTabs.includes('STAFF') && (
                <div className="space-y-6">
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <div className="clay-card rounded-2xl p-5 space-y-4">
                      <div className="flex items-center gap-2.5">
                        <ShieldCheck className="w-5 h-5 text-[#FF5A1F]" />
                        <h2 className="font-heading text-lg font-extrabold text-[#F5F5F7]">
                          Sesi Aktif
                        </h2>
                      </div>

                      <div className="p-4 rounded-xl bg-[#1C1C22] border border-white/10 space-y-2 text-xs">
                        <div className="flex justify-between gap-2">
                          <span className="text-[#9A9AA6]">Pengguna</span>
                          <span className="font-bold text-[#F5F5F7] truncate">
                            {adminProfile?.name || 'Kasir LACI'}
                          </span>
                        </div>
                        <div className="flex justify-between gap-2">
                          <span className="text-[#9A9AA6]">Peran</span>
                          <span className="font-bold text-[#FF7847]">
                            {getRoleDisplayLabel(adminProfile?.role)}
                          </span>
                        </div>
                        {adminProfile?.email && (
                          <div className="flex justify-between gap-2">
                            <span className="text-[#9A9AA6]">Email</span>
                            <span className="font-semibold text-[#D1D1DA] truncate">
                              {adminProfile.email}
                            </span>
                          </div>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => void signOut()}
                        className="w-full py-3 px-4 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-200 text-xs font-bold flex items-center justify-center gap-2 cursor-pointer"
                      >
                        <LogOut className="w-4 h-4" />
                        <span>Log Out</span>
                      </button>
                    </div>

                    <div className="clay-card rounded-2xl p-5 space-y-4">
                      <div className="flex items-center gap-2.5">
                        <UserPlus className="w-5 h-5 text-[#FF5A1F]" />
                        <h2 className="font-heading text-lg font-extrabold text-[#F5F5F7]">
                          Tambah Staf
                        </h2>
                      </div>

                      {!canManageStaffAccounts ? (
                        <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/25 text-xs text-amber-200 leading-relaxed">
                          Login sebagai Owner atau Admin untuk menambahkan dan mengelola akun staf.
                        </div>
                      ) : (
                        <form onSubmit={handleCreateStaff} className="space-y-3">
                          <div>
                            <label className="block text-xs font-bold text-[#D1D1DA] mb-1">
                              Nama Staf
                            </label>
                            <input
                              type="text"
                              value={staffName}
                              onChange={(e) => setStaffName(e.target.value)}
                              placeholder="Nama lengkap"
                              className="w-full px-3 py-2 rounded-xl bg-[#1C1C22] border border-white/10 text-xs text-[#F5F5F7]"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-bold text-[#D1D1DA] mb-1">
                              Email Login
                            </label>
                            <input
                              type="email"
                              value={staffEmail}
                              onChange={(e) => setStaffEmail(e.target.value)}
                              placeholder="staf@toko.id"
                              className="w-full px-3 py-2 rounded-xl bg-[#1C1C22] border border-white/10 text-xs text-[#F5F5F7]"
                            />
                          </div>
                          <div className="grid grid-cols-2 gap-2.5">
                            <div>
                              <label className="block text-xs font-bold text-[#D1D1DA] mb-1">
                                Password Awal
                              </label>
                              <input
                                type="password"
                                value={staffPassword}
                                onChange={(e) => setStaffPassword(e.target.value)}
                                placeholder="Min. 6 karakter"
                                className="w-full px-3 py-2 rounded-xl bg-[#1C1C22] border border-white/10 text-xs text-[#F5F5F7]"
                              />
                            </div>
                            <div>
                              <label className="block text-xs font-bold text-[#D1D1DA] mb-1">
                                Peran
                              </label>
                              <select
                                aria-label="Peran staf baru"
                                value={staffRole}
                                onChange={(e) => setStaffRole(e.target.value as Role)}
                                className="w-full px-3 py-2 rounded-xl bg-[#1C1C22] border border-white/10 text-xs text-[#F5F5F7]"
                              >
                                {assignableStaffRoles.map((r) => (
                                  <option key={r} value={r}>
                                    {getRoleDisplayLabel(r)}
                                  </option>
                                ))}
                              </select>
                            </div>
                          </div>

                          {staffFeedback && (
                            <p
                              className={`text-xs font-semibold ${
                                staffFeedback.type === 'ok' ? 'text-emerald-300' : 'text-rose-300'
                              }`}
                            >
                              {staffFeedback.text}
                            </p>
                          )}

                          <button
                            type="submit"
                            disabled={isSaving}
                            className="w-full clay-button-primary py-2.5 text-xs flex items-center justify-center gap-2 cursor-pointer"
                          >
                            {isSaving ? (
                              <Loader2 className="w-4 h-4 animate-spin" />
                            ) : (
                              <UserPlus className="w-4 h-4" />
                            )}
                            <span>Daftarkan Staf</span>
                          </button>
                        </form>
                      )}
                    </div>
                  </div>

                  {canManageStaffAccounts && (
                    <div className="clay-card rounded-2xl p-5 space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <Users className="w-5 h-5 text-[#FF5A1F]" />
                          <h2 className="font-heading text-lg font-extrabold text-[#F5F5F7]">
                            Daftar Akun Staf ({staffUsers.length})
                          </h2>
                        </div>
                        <span className="text-[11px] text-[#9A9AA6]">
                          Perubahan status berlaku real-time
                        </span>
                      </div>

                      {staffUsers.length === 0 ? (
                        <p className="text-xs text-[#9A9AA6] py-4 text-center">
                          Belum ada data akun staf tercatat.
                        </p>
                      ) : (
                        <div className="space-y-2.5">
                          {staffUsers.map((member) => {
                            const ownerProtected = isOwnerUser(member);
                            const manageCheck = canManageStaffMember(adminProfile, member);
                            const busy = staffActionBusyId === member.id;

                            return (
                              <div
                                key={member.id}
                                className="p-3.5 rounded-2xl bg-[#1C1C22] border border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                              >
                                <div className="min-w-0 space-y-1">
                                  <div className="flex flex-wrap items-center gap-2">
                                    <span className="font-heading text-sm font-extrabold text-[#F5F5F7] truncate">
                                      {member.name}
                                    </span>
                                    <span
                                      className={`px-2 py-0.5 rounded-md border text-[10px] font-bold ${
                                        ownerProtected
                                          ? 'bg-[#FF4500]/20 border-[#FF4500]/45 text-[#FF8A5C]'
                                          : 'bg-white/6 border-white/10 text-[#D1D1DA]'
                                      }`}
                                    >
                                      {getRoleDisplayLabel(member.role)}
                                    </span>
                                    <span
                                      className={`px-2 py-0.5 rounded-md border text-[10px] font-bold ${
                                        member.isActive
                                          ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300'
                                          : 'bg-rose-500/15 border-rose-500/30 text-rose-300'
                                      }`}
                                    >
                                      {member.isActive ? 'Aktif' : 'Nonaktif'}
                                    </span>
                                  </div>
                                  <p className="text-[11px] text-[#9A9AA6] truncate">
                                    {member.email}
                                    {member.lastLoginAt
                                      ? ` · Login terakhir ${new Date(member.lastLoginAt).toLocaleString('id-ID')}`
                                      : ''}
                                  </p>
                                </div>

                                <div className="flex flex-wrap items-center gap-2 shrink-0">
                                  {ownerProtected ? (
                                    <span className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-[#FF4500]/10 border border-[#FF4500]/30 text-[11px] font-bold text-[#FF8A5C]">
                                      <ShieldAlert className="w-3.5 h-3.5" />
                                      <span>Owner Dilindungi</span>
                                    </span>
                                  ) : manageCheck.allowed ? (
                                    <>
                                      <select
                                        aria-label={`Ubah peran ${member.name}`}
                                        disabled={busy}
                                        value={member.role}
                                        onChange={(e) =>
                                          void handleChangeStaffRole(member, e.target.value as Role)
                                        }
                                        className="px-2.5 py-1.5 rounded-xl bg-[#141418] border border-white/10 text-[11px] font-bold text-[#F5F5F7]"
                                      >
                                        {assignableStaffRoles.map((r) => (
                                          <option key={r} value={r}>
                                            {getRoleDisplayLabel(r)}
                                          </option>
                                        ))}
                                      </select>

                                      <button
                                        type="button"
                                        disabled={busy}
                                        onClick={() => void handleToggleStaffActive(member)}
                                        className={`px-2.5 py-1.5 rounded-xl border text-[11px] font-bold flex items-center gap-1 cursor-pointer ${
                                          member.isActive
                                            ? 'bg-amber-500/12 border-amber-500/30 text-amber-200 hover:bg-amber-500/20'
                                            : 'bg-emerald-500/12 border-emerald-500/30 text-emerald-200 hover:bg-emerald-500/20'
                                        }`}
                                      >
                                        {member.isActive ? (
                                          <>
                                            <UserX className="w-3.5 h-3.5" />
                                            <span>Nonaktifkan</span>
                                          </>
                                        ) : (
                                          <>
                                            <UserCheck className="w-3.5 h-3.5" />
                                            <span>Aktifkan</span>
                                          </>
                                        )}
                                      </button>

                                      <button
                                        type="button"
                                        disabled={busy}
                                        aria-label={`Hapus akses staf ${member.name}`}
                                        onClick={() =>
                                          setDeleteConfirm({
                                            title: 'Cabut Akses Staf',
                                            message: `Cabut akses "${member.name}" (${member.email}) dari daftar staf LACI POS? Sesi yang aktif akan langsung terblokir.`,
                                            onConfirm: async () => {
                                              await deleteStaffAccount(member);
                                              showToast(`Akses staf "${member.name}" dicabut.`);
                                            },
                                          })
                                        }
                                        className="p-2 rounded-xl bg-rose-500/10 border border-rose-500/25 text-rose-300 hover:bg-rose-500/20 cursor-pointer"
                                      >
                                        <Trash2 className="w-3.5 h-3.5" />
                                      </button>
                                    </>
                                  ) : (
                                    <span className="text-[11px] font-semibold text-[#787885]">
                                      {adminProfile?.id === member.id
                                        ? 'Sesi Anda'
                                        : 'Terbatas'}
                                    </span>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* TAB 7: STORE SETTINGS */}
              {activeTab === 'SETTINGS' && allowedTabs.includes('SETTINGS') && canManageSettings && (
                <form onSubmit={handleSaveSettings} className="space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <h2 className="font-heading text-xl sm:text-2xl font-extrabold text-[#F5F5F7]">
                      Pengaturan Toko &amp; Struk
                    </h2>
                    <div className="flex flex-wrap items-center gap-2.5">
                      {settingsSaveStatus === 'saved' && (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-bold">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Tersimpan</span>
                        </span>
                      )}
                      {settingsSaveStatus === 'error' && settingsSaveError && (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs font-bold">
                          <span>Gagal: {settingsSaveError}</span>
                        </span>
                      )}
                      <button
                        type="button"
                        disabled={isSaving}
                        onClick={() => void handleSaveSettings()}
                        className="clay-button-primary px-5 py-2.5 text-xs flex items-center gap-2 cursor-pointer"
                      >
                        {isSaving ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <Save className="w-4 h-4" />
                        )}
                        <span>Simpan Pengaturan</span>
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    <div className="clay-card rounded-2xl p-5 space-y-3.5">
                      <h3 className="font-heading text-sm font-extrabold text-[#F5F5F7]">
                        Identitas Outlet
                      </h3>

                      <ImageUploadField
                        label="Logo Aplikasi"
                        value={settingsForm.logoUrl || ''}
                        fallbackPreviewUrl={LACI_BRAND_LOGO}
                        onChange={(url) => setSettingsForm({ ...settingsForm, logoUrl: url })}
                        onResetDefault={() =>
                          setSettingsForm({ ...settingsForm, logoUrl: LACI_BRAND_LOGO })
                        }
                        maxWidth={360}
                        maxHeight={360}
                        preserveTransparency
                        testId="store-logo-upload"
                      />

                      <div>
                        <label className="block text-xs font-bold text-[#D1D1DA] mb-1">
                          Nama Toko
                        </label>
                        <input
                          type="text"
                          value={settingsForm.storeName}
                          onChange={(e) =>
                            setSettingsForm({ ...settingsForm, storeName: e.target.value })
                          }
                          className="w-full px-3 py-2 rounded-xl bg-[#1C1C22] border border-white/10 text-xs text-[#F5F5F7]"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-[#D1D1DA] mb-1">
                          Tagline
                        </label>
                        <input
                          type="text"
                          value={settingsForm.storeTagline}
                          onChange={(e) =>
                            setSettingsForm({ ...settingsForm, storeTagline: e.target.value })
                          }
                          className="w-full px-3 py-2 rounded-xl bg-[#1C1C22] border border-white/10 text-xs text-[#F5F5F7]"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-[#D1D1DA] mb-1">
                          Alamat Outlet
                        </label>
                        <textarea
                          rows={2}
                          value={settingsForm.address}
                          onChange={(e) =>
                            setSettingsForm({ ...settingsForm, address: e.target.value })
                          }
                          className="w-full px-3 py-2 rounded-xl bg-[#1C1C22] border border-white/10 text-xs text-[#F5F5F7] resize-none"
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-2.5">
                        <div>
                          <label className="block text-xs font-bold text-[#D1D1DA] mb-1">
                            Telepon Outlet
                          </label>
                          <input
                            type="text"
                            value={settingsForm.phone}
                            onChange={(e) =>
                              setSettingsForm({ ...settingsForm, phone: e.target.value })
                            }
                            className="w-full px-3 py-2 rounded-xl bg-[#1C1C22] border border-white/10 text-xs text-[#F5F5F7]"
                          />
                        </div>
                        <div className="flex items-end">
                          <label className="w-full px-3 py-2 rounded-xl bg-[#1C1C22] border border-white/10 flex items-center justify-between text-xs font-bold cursor-pointer">
                            <span>Toko Buka</span>
                            <input
                              type="checkbox"
                              checked={settingsForm.isOpen}
                              onChange={(e) =>
                                setSettingsForm({ ...settingsForm, isOpen: e.target.checked })
                              }
                              className="accent-[#FF4500] w-4 h-4"
                            />
                          </label>
                        </div>
                      </div>
                    </div>

                    <div className="clay-card rounded-2xl p-5 space-y-3.5">
                      <h3 className="font-heading text-sm font-extrabold text-[#F5F5F7]">
                        Pembayaran &amp; Struk
                      </h3>

                      <ImageUploadField
                        label="Kode QRIS Toko"
                        value={settingsForm.qrisImageUrl || ''}
                        onChange={(url) =>
                          setSettingsForm({ ...settingsForm, qrisImageUrl: url })
                        }
                        maxWidth={440}
                        maxHeight={440}
                        previewAspect="contain"
                        testId="qris-image-upload"
                      />

                      <ImageUploadField
                        label="Logo Header Struk"
                        value={settingsForm.receiptLogoUrl || ''}
                        fallbackPreviewUrl={LACI_RECEIPT_LOGO}
                        onChange={(url) =>
                          setSettingsForm({ ...settingsForm, receiptLogoUrl: url })
                        }
                        onResetDefault={() =>
                          setSettingsForm({
                            ...settingsForm,
                            receiptLogoUrl: LACI_RECEIPT_LOGO,
                          })
                        }
                        maxWidth={300}
                        maxHeight={300}
                        previewAspect="contain"
                        testId="receipt-logo-upload"
                      />

                      <div className="grid grid-cols-2 gap-2.5">
                        <div>
                          <label className="block text-xs font-bold text-[#D1D1DA] mb-1">
                            Nama Bank
                          </label>
                          <input
                            type="text"
                            value={settingsForm.bankName || ''}
                            onChange={(e) =>
                              setSettingsForm({ ...settingsForm, bankName: e.target.value })
                            }
                            className="w-full px-3 py-2 rounded-xl bg-[#1C1C22] border border-white/10 text-xs text-[#F5F5F7]"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-bold text-[#D1D1DA] mb-1">
                            No. Rekening
                          </label>
                          <input
                            type="text"
                            value={settingsForm.accountNumber || ''}
                            onChange={(e) =>
                              setSettingsForm({ ...settingsForm, accountNumber: e.target.value })
                            }
                            className="w-full px-3 py-2 rounded-xl bg-[#1C1C22] border border-white/10 text-xs text-[#F5F5F7]"
                          />
                        </div>
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-[#D1D1DA] mb-1">
                          Atas Nama Rekening
                        </label>
                        <input
                          type="text"
                          value={settingsForm.accountHolder || ''}
                          onChange={(e) =>
                            setSettingsForm({ ...settingsForm, accountHolder: e.target.value })
                          }
                          className="w-full px-3 py-2 rounded-xl bg-[#1C1C22] border border-white/10 text-xs text-[#F5F5F7]"
                        />
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <div>
                          <label className="block text-xs font-bold text-[#D1D1DA] mb-1">
                            Lebar Kertas Struk
                          </label>
                          <select
                            value={settingsForm.paperWidth}
                            onChange={(e) =>
                              setSettingsForm({
                                ...settingsForm,
                                paperWidth: e.target.value as '58mm' | '80mm',
                              })
                            }
                            className="w-full px-3 py-2 rounded-xl bg-[#1C1C22] border border-white/10 text-xs text-[#F5F5F7]"
                          >
                            <option value="58mm">58mm</option>
                            <option value="80mm">80mm</option>
                          </select>
                        </div>
                        <div className="flex items-end">
                          <label className="w-full px-3 py-2 rounded-xl bg-[#1C1C22] border border-white/10 flex items-center justify-between gap-2 text-xs font-bold cursor-pointer">
                            <span className="flex items-center gap-2 min-w-0">
                              <Scissors className="w-3.5 h-3.5 text-[#FF5A1F] shrink-0" />
                              <span className="truncate">Auto-Cut Struk</span>
                            </span>
                            <input
                              type="checkbox"
                              checked={settingsForm.autoCutEnabled}
                              onChange={(e) =>
                                setSettingsForm({
                                  ...settingsForm,
                                  autoCutEnabled: e.target.checked,
                                })
                              }
                              className="accent-[#FF4500] w-4 h-4 shrink-0"
                            />
                          </label>
                        </div>
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-[#D1D1DA] mb-1">
                          Catatan Kaki Struk
                        </label>
                        <input
                          type="text"
                          value={settingsForm.receiptFooter || ''}
                          onChange={(e) =>
                            setSettingsForm({ ...settingsForm, receiptFooter: e.target.value })
                          }
                          className="w-full px-3 py-2 rounded-xl bg-[#1C1C22] border border-white/10 text-xs text-[#F5F5F7]"
                        />
                      </div>
                    </div>
                  </div>
                </form>
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      </main>

      {/* PRODUCT MODAL */}
      <Modal
        isOpen={isProductModalOpen}
        onClose={() => !isSaving && setIsProductModalOpen(false)}
        title={editingProduct ? 'Edit Produk' : 'Tambah Produk Baru'}
        maxWidth="max-w-lg"
      >
        <form onSubmit={handleSaveProduct} className="space-y-3 max-h-[75vh] overflow-y-auto pr-1">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div>
              <label className="block text-xs font-bold text-[#D1D1DA] mb-1">Nama Produk</label>
              <input
                type="text"
                required
                value={prodName}
                onChange={(e) => setProdName(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[#1C1C22] border border-white/10 text-xs text-[#F5F5F7]"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#D1D1DA] mb-1">Kode SKU</label>
              <div className="flex gap-1.5">
                <input
                  type="text"
                  value={prodSku}
                  onChange={(e) => setProdSku(e.target.value)}
                  placeholder="LC-XXX-001"
                  className="flex-1 px-3 py-2 rounded-xl bg-[#1C1C22] border border-white/10 text-xs text-[#F5F5F7] font-mono"
                />
                <button
                  type="button"
                  onClick={() => setProdSku(generateSku(prodName || 'ITEM', products.length + 1))}
                  className="px-2.5 py-2 rounded-xl bg-[#1C1C22] border border-white/10 text-[10px] font-bold text-[#FF7847] cursor-pointer"
                >
                  Auto
                </button>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-xs font-bold text-[#D1D1DA] mb-1">Kategori</label>
              <select
                value={prodCategoryId}
                onChange={(e) => setProdCategoryId(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[#1C1C22] border border-white/10 text-xs text-[#F5F5F7]"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-[#D1D1DA] mb-1">Harga Jual (Rp)</label>
              <input
                type="number"
                min={0}
                required
                value={prodPrice}
                onChange={(e) => setProdPrice(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[#1C1C22] border border-white/10 text-xs text-[#F5F5F7] tabular-nums"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-[#D1D1DA] mb-1">Deskripsi</label>
            <textarea
              rows={2}
              value={prodDescription}
              onChange={(e) => setProdDescription(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-[#1C1C22] border border-white/10 text-xs text-[#F5F5F7] resize-none"
            />
          </div>

          <ImageUploadField
            label="Gambar Produk"
            value={prodImageUrl}
            fallbackPreviewUrl={LACI_BRAND_LOGO}
            onChange={setProdImageUrl}
            maxWidth={420}
            maxHeight={420}
            testId="product-image-upload"
          />

          <div className="grid grid-cols-3 gap-2">
            <label className="px-2.5 py-2 rounded-xl bg-[#1C1C22] border border-white/10 flex items-center justify-between text-[11px] font-bold cursor-pointer">
              <span>Lacak Stok</span>
              <input
                type="checkbox"
                checked={prodStockEnabled}
                onChange={(e) => setProdStockEnabled(e.target.checked)}
                className="accent-[#FF4500]"
              />
            </label>
            <label className="px-2.5 py-2 rounded-xl bg-[#1C1C22] border border-white/10 flex items-center justify-between text-[11px] font-bold cursor-pointer">
              <span>Tersedia</span>
              <input
                type="checkbox"
                checked={prodIsAvailable}
                onChange={(e) => setProdIsAvailable(e.target.checked)}
                className="accent-[#FF4500]"
              />
            </label>
            <label className="px-2.5 py-2 rounded-xl bg-[#1C1C22] border border-white/10 flex items-center justify-between text-[11px] font-bold cursor-pointer">
              <span>Aktif</span>
              <input
                type="checkbox"
                checked={prodIsActive}
                onChange={(e) => setProdIsActive(e.target.checked)}
                className="accent-[#FF4500]"
              />
            </label>
          </div>

          {prodStockEnabled && (
            <div>
              <label className="block text-xs font-bold text-[#D1D1DA] mb-1">Jumlah Stok</label>
              <input
                type="number"
                min={0}
                value={prodStock}
                onChange={(e) => setProdStock(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[#1C1C22] border border-white/10 text-xs text-[#F5F5F7] tabular-nums"
              />
            </div>
          )}

          {/* Wholesale Tiers */}
          <div className="p-3 rounded-xl bg-[#1C1C22] border border-white/10 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#F5F5F7]">Harga Grosir Bertingkat</span>
              <button
                type="button"
                onClick={() =>
                  setProdWholesaleTiers((prev) => [
                    ...prev,
                    { minQty: 3, price: Math.max(0, Number(prodPrice) - 1000) },
                  ])
                }
                className="text-[11px] font-bold text-[#FF7847] cursor-pointer"
              >
                + Tambah Tier
              </button>
            </div>
            {prodWholesaleTiers.map((tier, idx) => (
              <div key={idx} className="flex items-center gap-2">
                <input
                  type="number"
                  min={2}
                  value={tier.minQty}
                  onChange={(e) => {
                    const copy = [...prodWholesaleTiers];
                    copy[idx] = { ...tier, minQty: Math.max(2, Number(e.target.value) || 2) };
                    setProdWholesaleTiers(copy);
                  }}
                  placeholder="Min Qty"
                  className="w-24 px-2.5 py-1.5 rounded-lg bg-[#141418] border border-white/10 text-xs text-[#F5F5F7] tabular-nums"
                />
                <input
                  type="number"
                  min={0}
                  value={tier.price}
                  onChange={(e) => {
                    const copy = [...prodWholesaleTiers];
                    copy[idx] = { ...tier, price: Math.max(0, Number(e.target.value) || 0) };
                    setProdWholesaleTiers(copy);
                  }}
                  placeholder="Harga/pcs"
                  className="flex-1 px-2.5 py-1.5 rounded-lg bg-[#141418] border border-white/10 text-xs text-[#F5F5F7] tabular-nums"
                />
                <button
                  type="button"
                  onClick={() =>
                    setProdWholesaleTiers((prev) => prev.filter((_, i) => i !== idx))
                  }
                  className="p-1.5 text-rose-300 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>

          {/* Linked Modifiers */}
          <div className="p-3 rounded-xl bg-[#1C1C22] border border-white/10 space-y-2">
            <span className="text-xs font-bold text-[#F5F5F7] block">
              Modifier / Topping Terhubung
            </span>
            <div className="grid grid-cols-2 gap-1.5">
              {modifierGroups.map((grp) => {
                const checked = prodModifierIds.includes(grp.id);
                return (
                  <label
                    key={grp.id}
                    className="flex items-center gap-2 text-[11px] text-[#D1D1DA] cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() =>
                        setProdModifierIds((prev) =>
                          checked ? prev.filter((id) => id !== grp.id) : [...prev, grp.id]
                        )
                      }
                      className="accent-[#FF4500]"
                    />
                    <span className="truncate">{grp.name}</span>
                  </label>
                );
              })}
            </div>
          </div>

          <div className="pt-2 flex gap-2">
            <button
              type="button"
              onClick={() => setIsProductModalOpen(false)}
              className="clay-button-secondary py-2.5 px-4 text-xs cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="flex-1 clay-button-primary py-2.5 px-4 text-xs cursor-pointer"
            >
              {isSaving ? 'Menyimpan...' : 'Simpan Produk'}
            </button>
          </div>
        </form>
      </Modal>

      {/* IMPORT EXCEL PRODUK MODAL */}
      <Modal
        isOpen={isImportModalOpen}
        onClose={() => !isImporting && setIsImportModalOpen(false)}
        title="Import Produk dari Excel / CSV"
        maxWidth="max-w-2xl"
      >
        <div className="space-y-4 max-h-[78vh] overflow-y-auto pr-1">
          <div className="p-3.5 rounded-2xl bg-[#1C1C22] border border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p className="text-xs font-bold text-[#D1D1DA]">
              Format file yang didukung: .xlsx, .xls, dan .csv
            </p>
            <button
              type="button"
              onClick={handleDownloadExcelTemplate}
              className="px-3.5 py-2 rounded-xl bg-[#141418] border border-emerald-500/35 hover:border-emerald-400/60 text-emerald-300 text-xs font-bold flex items-center gap-1.5 shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Unduh Template</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-[#D1D1DA] mb-1">
                Kategori Default
              </label>
              <select
                value={importFallbackCatId}
                onChange={(e) => setImportFallbackCatId(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-[#1C1C22] border border-white/10 text-xs text-[#F5F5F7]"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#D1D1DA] mb-1">
                File Excel / CSV
              </label>
              <input
                ref={excelInputRef}
                type="file"
                accept=".xlsx,.xls,.csv"
                data-testid="excel-import-file-input"
                onChange={handleExcelFileSelect}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => excelInputRef.current?.click()}
                className="w-full px-3 py-2.5 rounded-xl bg-[#1C1C22] border border-dashed border-[#FF4500]/50 hover:border-[#FF4500] text-xs font-bold text-[#F5F5F7] flex items-center justify-center gap-2 cursor-pointer"
              >
                <Upload className="w-4 h-4 text-[#FF5A1F]" />
                <span className="truncate">
                  {importFileName ? importFileName : 'Pilih File (.xlsx, .xls, .csv)'}
                </span>
              </button>
            </div>
          </div>

          {importError && (
            <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/35 text-xs text-rose-200 font-semibold">
              {importError}
            </div>
          )}

          {importResult && (
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-extrabold text-[#F5F5F7]">
                  Pratinjau Data ({importResult.previewRows.length} baris)
                </span>
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-1 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 font-bold">
                    {importResult.validProducts.length} Siap Impor
                  </span>
                  {importResult.errorCount > 0 && (
                    <span className="px-2.5 py-1 rounded-lg bg-rose-500/15 border border-rose-500/30 text-rose-300 font-bold">
                      {importResult.errorCount} Dilewati
                    </span>
                  )}
                </div>
              </div>

              <div className="rounded-xl border border-white/10 overflow-hidden bg-[#141418]">
                <div className="max-h-60 overflow-y-auto overflow-x-auto">
                  <table className="w-full text-left text-[11px]">
                    <thead className="bg-[#1C1C22] text-[#9A9AA6] sticky top-0">
                      <tr>
                        <th className="px-3 py-2">#</th>
                        <th className="px-3 py-2">Nama Produk</th>
                        <th className="px-3 py-2">Kategori</th>
                        <th className="px-3 py-2">Harga</th>
                        <th className="px-3 py-2">Stok</th>
                        <th className="px-3 py-2">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/8">
                      {importResult.previewRows.map((row) => (
                        <tr key={row.rowNumber} className="hover:bg-white/[0.02]">
                          <td className="px-3 py-2 text-[#787885] tabular-nums">{row.rowNumber}</td>
                          <td className="px-3 py-2 font-bold text-[#F5F5F7] max-w-[160px] truncate">
                            {row.name}
                          </td>
                          <td className="px-3 py-2 text-[#D1D1DA]">{row.categoryLabel}</td>
                          <td className="px-3 py-2 text-[#FF5A1F] font-bold tabular-nums">
                            Rp {row.price.toLocaleString('id-ID')}
                          </td>
                          <td className="px-3 py-2 text-[#D1D1DA] tabular-nums">
                            {row.stockEnabled ? row.stock : 'Non-stok'}
                          </td>
                          <td className="px-3 py-2">
                            {row.error ? (
                              <span className="text-rose-300 font-semibold">{row.error}</span>
                            ) : (
                              <span className="text-emerald-300 font-semibold">Valid</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          <div className="pt-2 flex gap-2">
            <button
              type="button"
              disabled={isImporting}
              onClick={() => setIsImportModalOpen(false)}
              className="clay-button-secondary py-2.5 px-4 text-xs cursor-pointer"
            >
              Batal
            </button>
            <button
              type="button"
              disabled={isImporting || !importResult || importResult.validProducts.length === 0}
              onClick={() => void handleConfirmExcelImport()}
              className="flex-1 clay-button-primary py-2.5 px-4 text-xs flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
            >
              {isImporting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Mengimpor...</span>
                </>
              ) : (
                <>
                  <FileSpreadsheet className="w-4 h-4" />
                  <span>
                    Impor {importResult?.validProducts.length || 0} Produk ke Katalog
                  </span>
                </>
              )}
            </button>
          </div>
        </div>
      </Modal>

      {/* CATEGORY MODAL */}
      <Modal
        isOpen={isCatModalOpen}
        onClose={() => !isSaving && setIsCatModalOpen(false)}
        title={editingCategory ? 'Edit Kategori' : 'Tambah Kategori'}
        maxWidth="max-w-md"
      >
        <form onSubmit={handleSaveCategory} className="space-y-3">
          <div className="grid grid-cols-3 gap-2.5">
            <div className="col-span-2">
              <label className="block text-xs font-bold text-[#D1D1DA] mb-1">Nama Kategori</label>
              <input
                type="text"
                required
                value={catName}
                onChange={(e) => setCatName(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[#1C1C22] border border-white/10 text-xs text-[#F5F5F7]"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#D1D1DA] mb-1">Urutan</label>
              <input
                type="number"
                value={catSortOrder}
                onChange={(e) => setCatSortOrder(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[#1C1C22] border border-white/10 text-xs text-[#F5F5F7] tabular-nums"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <label className="px-3 py-2 rounded-xl bg-[#1C1C22] border border-white/10 flex items-center justify-between text-xs font-bold cursor-pointer">
              <span>Kategori Aktif</span>
              <input
                type="checkbox"
                checked={catIsActive}
                onChange={(e) => setCatIsActive(e.target.checked)}
                className="accent-[#FF4500]"
              />
            </label>
            <label className="px-3 py-2 rounded-xl bg-[#1C1C22] border border-white/10 flex items-center justify-between text-xs font-bold cursor-pointer">
              <span>Mode Racikan Porsi</span>
              <input
                type="checkbox"
                checked={catBatchEnabled}
                onChange={(e) => setCatBatchEnabled(e.target.checked)}
                className="accent-[#FF4500]"
              />
            </label>
          </div>

          {catBatchEnabled && (
            <div className="p-3 rounded-xl bg-[#1C1C22] border border-[#FF4500]/30 space-y-2.5">
              <div>
                <label className="block text-[11px] font-bold text-[#D1D1DA] mb-1">
                  Grup Modifier Porsi
                </label>
                <select
                  value={catBatchGroupId}
                  onChange={(e) => setCatBatchGroupId(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#141418] border border-white/10 text-xs text-[#F5F5F7]"
                >
                  {modifierGroups.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <label className="px-2.5 py-2 rounded-lg bg-[#141418] border border-white/10 flex items-center justify-between text-[11px] font-bold cursor-pointer">
                  <span>Wajib</span>
                  <input
                    type="checkbox"
                    checked={catBatchRequired}
                    onChange={(e) => setCatBatchRequired(e.target.checked)}
                    className="accent-[#FF4500]"
                  />
                </label>
                <div>
                  <input
                    type="number"
                    min={0}
                    value={catBatchMin}
                    onChange={(e) => setCatBatchMin(e.target.value)}
                    placeholder="Min"
                    className="w-full px-2.5 py-2 rounded-lg bg-[#141418] border border-white/10 text-xs text-[#F5F5F7]"
                  />
                </div>
                <div>
                  <input
                    type="number"
                    min={1}
                    value={catBatchMax}
                    onChange={(e) => setCatBatchMax(e.target.value)}
                    placeholder="Max"
                    className="w-full px-2.5 py-2 rounded-lg bg-[#141418] border border-white/10 text-xs text-[#F5F5F7]"
                  />
                </div>
              </div>
            </div>
          )}

          <div className="pt-2 flex gap-2">
            <button
              type="button"
              onClick={() => setIsCatModalOpen(false)}
              className="clay-button-secondary py-2.5 px-4 text-xs cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="flex-1 clay-button-primary py-2.5 px-4 text-xs cursor-pointer"
            >
              Simpan Kategori
            </button>
          </div>
        </form>
      </Modal>

      {/* MODIFIER GROUP MODAL */}
      <Modal
        isOpen={isModModalOpen}
        onClose={() => !isSaving && setIsModModalOpen(false)}
        title={editingModGroup ? 'Edit Grup Modifier' : 'Tambah Grup Modifier'}
        maxWidth="max-w-lg"
      >
        <form onSubmit={handleSaveModifierGroup} className="space-y-3 max-h-[75vh] overflow-y-auto pr-1">
          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-xs font-bold text-[#D1D1DA] mb-1">Nama Grup</label>
              <input
                type="text"
                required
                value={modName}
                onChange={(e) => setModName(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[#1C1C22] border border-white/10 text-xs text-[#F5F5F7]"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#D1D1DA] mb-1">Tipe Pilihan</label>
              <select
                value={modSelectionType}
                onChange={(e) => setModSelectionType(e.target.value as 'SINGLE' | 'MULTIPLE')}
                className="w-full px-3 py-2 rounded-xl bg-[#1C1C22] border border-white/10 text-xs text-[#F5F5F7]"
              >
                <option value="SINGLE">Pilih Satu (Single)</option>
                <option value="MULTIPLE">Pilih Banyak (Multiple)</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-4 gap-2">
            <div>
              <label className="block text-[10px] font-bold text-[#9A9AA6] mb-1">Min</label>
              <input
                type="number"
                min={0}
                value={modMinSel}
                onChange={(e) => setModMinSel(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-xl bg-[#1C1C22] border border-white/10 text-xs text-[#F5F5F7]"
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold text-[#9A9AA6] mb-1">Max</label>
              <input
                type="number"
                min={1}
                value={modMaxSel}
                onChange={(e) => setModMaxSel(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-xl bg-[#1C1C22] border border-white/10 text-xs text-[#F5F5F7]"
              />
            </div>
            <label className="col-span-1 flex items-center justify-center gap-1.5 px-2 py-1.5 mt-4 rounded-xl bg-[#1C1C22] border border-white/10 text-[11px] font-bold cursor-pointer">
              <input
                type="checkbox"
                checked={modRequired}
                onChange={(e) => setModRequired(e.target.checked)}
                className="accent-[#FF4500]"
              />
              <span>Wajib</span>
            </label>
            <label className="col-span-1 flex items-center justify-center gap-1.5 px-2 py-1.5 mt-4 rounded-xl bg-[#1C1C22] border border-white/10 text-[11px] font-bold cursor-pointer">
              <input
                type="checkbox"
                checked={modActive}
                onChange={(e) => setModActive(e.target.checked)}
                className="accent-[#FF4500]"
              />
              <span>Aktif</span>
            </label>
          </div>

          <div className="p-3 rounded-xl bg-[#1C1C22] border border-white/10 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#F5F5F7]">Daftar Opsi</span>
              <button
                type="button"
                onClick={() =>
                  setModItems((prev) => [
                    ...prev,
                    {
                      id: `opt-${Date.now()}-${prev.length}`,
                      name: '',
                      price: 0,
                      isAvailable: true,
                      status: 'AVAILABLE',
                    },
                  ])
                }
                className="text-[11px] font-bold text-[#FF7847] cursor-pointer"
              >
                + Tambah Opsi
              </button>
            </div>
            {modItems.map((it, idx) => (
              <div key={it.id} className="flex items-center gap-2">
                <input
                  type="text"
                  value={it.name}
                  onChange={(e) => {
                    const copy = [...modItems];
                    copy[idx] = { ...it, name: e.target.value };
                    setModItems(copy);
                  }}
                  placeholder="Nama opsi"
                  className="flex-1 px-2.5 py-1.5 rounded-lg bg-[#141418] border border-white/10 text-xs text-[#F5F5F7]"
                />
                <input
                  type="number"
                  min={0}
                  value={it.price}
                  onChange={(e) => {
                    const copy = [...modItems];
                    copy[idx] = { ...it, price: Number(e.target.value) || 0 };
                    setModItems(copy);
                  }}
                  placeholder="Harga"
                  className="w-24 px-2.5 py-1.5 rounded-lg bg-[#141418] border border-white/10 text-xs text-[#F5F5F7] tabular-nums"
                />
                <label className="text-[10px] font-bold flex items-center gap-1 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={it.isAvailable}
                    onChange={(e) => {
                      const copy = [...modItems];
                      copy[idx] = { ...it, isAvailable: e.target.checked };
                      setModItems(copy);
                    }}
                    className="accent-[#FF4500]"
                  />
                  <span>Ada</span>
                </label>
                <button
                  type="button"
                  onClick={() => setModItems((prev) => prev.filter((_, i) => i !== idx))}
                  className="p-1 text-rose-300 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>

          <div className="pt-2 flex gap-2">
            <button
              type="button"
              onClick={() => setIsModModalOpen(false)}
              className="clay-button-secondary py-2.5 px-4 text-xs cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="flex-1 clay-button-primary py-2.5 px-4 text-xs cursor-pointer"
            >
              Simpan Modifier
            </button>
          </div>
        </form>
      </Modal>

      {/* DELETE CONFIRM MODAL */}
      <Modal
        isOpen={Boolean(deleteConfirm)}
        onClose={() => !isSaving && setDeleteConfirm(null)}
        title={deleteConfirm?.title}
        maxWidth="max-w-sm"
      >
        <div className="space-y-4">
          <p className="text-xs text-[#D1D1DA] leading-relaxed">{deleteConfirm?.message}</p>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setDeleteConfirm(null)}
              className="clay-button-secondary py-2.5 px-4 text-xs cursor-pointer"
            >
              Batal
            </button>
            <button
              type="button"
              disabled={isSaving}
              onClick={async () => {
                if (!deleteConfirm) return;
                try {
                  setIsSaving(true);
                  await deleteConfirm.onConfirm();
                  setDeleteConfirm(null);
                } finally {
                  setIsSaving(false);
                }
              }}
              className="flex-1 py-2.5 px-4 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-extrabold cursor-pointer"
            >
              {isSaving ? 'Menghapus...' : 'Ya, Hapus'}
            </button>
          </div>
        </div>
      </Modal>

      {/* ORDER CANCEL / VOID REASON MODAL */}
      <Modal
        isOpen={Boolean(orderReasonPrompt)}
        onClose={() => !isSaving && setOrderReasonPrompt(null)}
        title={
          orderReasonPrompt?.nextStatus === 'VOIDED'
            ? `Void Transaksi ${orderReasonPrompt?.order.orderNumber || ''}`
            : `Batalkan Pesanan ${orderReasonPrompt?.order.orderNumber || ''}`
        }
        maxWidth="max-w-sm"
      >
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (!orderReasonPrompt) return;
            const clean = orderReasonPrompt.reason.trim();
            if (clean.length < 3) {
              setOrderReasonPrompt({
                ...orderReasonPrompt,
                error: 'Masukkan alasan minimal 3 karakter untuk audit log.',
              });
              return;
            }
            try {
              setIsSaving(true);
              await FirestoreService.updateOrderStatus(
                orderReasonPrompt.order.id,
                orderReasonPrompt.nextStatus,
                {
                  fromStatus: orderReasonPrompt.order.status,
                  reason: clean,
                  actor: adminProfile,
                  orderNumber: orderReasonPrompt.order.orderNumber,
                }
              );
              showToast(
                `Pesanan ${orderReasonPrompt.order.orderNumber} diubah menjadi ${formatOrderStatusLabel(orderReasonPrompt.nextStatus)}.`
              );
              setOrderReasonPrompt(null);
            } catch (err: unknown) {
              setOrderReasonPrompt({
                ...orderReasonPrompt,
                error:
                  err instanceof Error
                    ? err.message
                    : 'Gagal memproses pembatalan/void pesanan.',
              });
            } finally {
              setIsSaving(false);
            }
          }}
          className="space-y-3"
        >
          <p className="text-xs text-[#D1D1DA] leading-relaxed">
            Status ini bersifat final dan tidak dapat dibuka kembali. Catat alasan untuk audit trail.
          </p>
          <div>
            <label
              htmlFor="order-cancel-reason"
              className="block text-xs font-bold text-[#D1D1DA] mb-1"
            >
              Alasan {orderReasonPrompt?.nextStatus === 'VOIDED' ? 'Void' : 'Pembatalan'}
            </label>
            <textarea
              id="order-cancel-reason"
              rows={3}
              required
              value={orderReasonPrompt?.reason || ''}
              onChange={(e) =>
                orderReasonPrompt &&
                setOrderReasonPrompt({
                  ...orderReasonPrompt,
                  reason: e.target.value,
                  error: undefined,
                })
              }
              placeholder="Contoh: Pelanggan membatalkan pesanan / kesalahan input kasir"
              className="w-full px-3 py-2 rounded-xl bg-[#1C1C22] border border-white/10 text-xs text-[#F5F5F7] resize-none focus:outline-hidden focus:border-[#FF4500]"
            />
            {orderReasonPrompt?.error && (
              <p className="text-[11px] font-semibold text-rose-300 mt-1">
                {orderReasonPrompt.error}
              </p>
            )}
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={isSaving}
              onClick={() => setOrderReasonPrompt(null)}
              className="clay-button-secondary py-2.5 px-4 text-xs cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className="flex-1 py-2.5 px-4 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-extrabold cursor-pointer"
            >
              {isSaving
                ? 'Menyimpan...'
                : orderReasonPrompt?.nextStatus === 'VOIDED'
                ? 'Konfirmasi Void'
                : 'Konfirmasi Batal'}
            </button>
          </div>
        </form>
      </Modal>

      <ThermalReceiptModal
        isOpen={Boolean(receiptOrder)}
        onClose={() => setReceiptOrder(null)}
        order={receiptOrder}
        settings={settings}
      />
    </div>
  );
};

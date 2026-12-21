import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Banknote,
  Building2,
  Check,
  CheckCircle,
  Copy,
  CreditCard,
  Loader2,
  MapPin,
  QrCode,
  Split,
  Truck,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { soundService } from '../../services/audioNotification';
import { FirestoreService } from '../../services/firestoreService';
import { revalidateCartForCheckout } from '../../services/portionService';
import { PricingEngine } from '../../services/pricingEngine';
import { resolveTenantId } from '../../utils/authHelpers';
import {
  CartItem,
  ModifierGroup,
  Order,
  PaymentMethod,
  Product,
  Promo,
  ServiceType,
  SplitPayment,
  StoreSettings,
} from '../../types';
import { Modal } from '../common/Modal';
import { QrisPaymentDisplay } from '../common/QrisPaymentDisplay';

interface PosPaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
  items: CartItem[];
  products: Product[];
  modifierGroups: ModifierGroup[];
  promos: Promo[];
  subtotal: number;
  mixMatchDiscount: number;
  manualDiscount: number;
  total: number;
  cashierUid?: string;
  cashierName: string;
  tenantId?: string;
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
  promos,
  subtotal,
  mixMatchDiscount,
  manualDiscount,
  total,
  cashierUid,
  cashierName,
  tenantId,
  settings,
  onUpdateCartItems,
  onPaymentSuccess,
}) => {
  const [customerName, setCustomerName] = useState('Pelanggan Kasir');
  const [serviceType, setServiceType] = useState<ServiceType>('DINE_IN');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [deliveryFeeInput, setDeliveryFeeInput] = useState('');

  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('CASH');
  const [revalidatedBase, setRevalidatedBase] = useState<{
    mixMatchDiscount: number;
    total: number;
  } | null>(null);

  const effectiveMixMatchDiscount =
    revalidatedBase?.mixMatchDiscount ?? mixMatchDiscount;
  const effectiveBaseTotal = revalidatedBase?.total ?? total;

  const deliveryFee =
    serviceType === 'DELIVERY'
      ? Math.max(0, parseInt(deliveryFeeInput.replace(/\D/g, ''), 10) || 0)
      : 0;
  const payableTotal = Math.max(0, effectiveBaseTotal + deliveryFee);

  const [amountPaidInput, setAmountPaidInput] = useState<string>(String(payableTotal));
  const [isSplitMode, setIsSplitMode] = useState(false);
  const [splitCash, setSplitCash] = useState<number>(Math.round(payableTotal / 2));
  const [splitQris, setSplitQris] = useState<number>(
    payableTotal - Math.round(payableTotal / 2)
  );

  const [copiedRekening, setCopiedRekening] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const idempotencyKeyRef = useRef<string>('');

  useEffect(() => {
    if (isOpen) {
      setErrorMsg(null);
      setRevalidatedBase(null);
      idempotencyKeyRef.current = `pos_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    }
  }, [isOpen, total, mixMatchDiscount]);

  useEffect(() => {
    setAmountPaidInput(String(payableTotal));
    const half = Math.round(payableTotal / 2);
    setSplitCash(half);
    setSplitQris(payableTotal - half);
  }, [payableTotal]);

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

    if (serviceType === 'DELIVERY' && !deliveryAddress.trim()) {
      setErrorMsg('Masukkan alamat pengiriman lengkap untuk pesanan Delivery.');
      return;
    }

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
          setErrorMsg(
            cashCheck.message || 'Nominal uang tunai kurang dari total tagihan.'
          );
          return;
        }
      }
    }

    try {
      setIsProcessing(true);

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

      const [{ products: liveProducts, modifierGroups: liveGroups }, livePromos] =
        await Promise.all([
          FirestoreService.getCheckoutCatalogSlice(
            productIds,
            groupIds,
            products,
            modifierGroups
          ),
          FirestoreService.getCheckoutPromos(promos),
        ]);

      const reval = revalidateCartForCheckout(items, liveProducts, liveGroups);
      if (!reval.isValid) {
        setErrorMsg(reval.errors[0] || 'Stok item di keranjang tidak mencukupi.');
        setIsProcessing(false);
        return;
      }

      if (onUpdateCartItems) {
        onUpdateCartItems(reval.revalidatedItems);
      }

      // Authoritative recalculation using live prices and active promotions
      const checkoutTotals = PricingEngine.calculateCartTotals(
        reval.revalidatedItems,
        livePromos,
        manualDiscount,
        undefined,
        deliveryFee,
        { tenantId: resolveTenantId(tenantId) }
      );

      if (checkoutTotals.total !== payableTotal) {
        const nextBaseTotal = Math.max(0, checkoutTotals.total - deliveryFee);
        setRevalidatedBase({
          mixMatchDiscount: checkoutTotals.mixMatchDiscount,
          total: nextBaseTotal,
        });
        setErrorMsg(
          `Promo atau harga diperbarui: total tagihan kini Rp ${checkoutTotals.total.toLocaleString('id-ID')} (sebelumnya Rp ${payableTotal.toLocaleString('id-ID')}). Periksa nominal lalu klik Bayar.`
        );
        setIsProcessing(false);
        return;
      }

      if (checkoutTotals.total > 0) {
        if (isSplitMode) {
          if (splitCash + splitQris !== checkoutTotals.total) {
            setErrorMsg(
              `Total tagihan terbaru Rp ${checkoutTotals.total.toLocaleString('id-ID')}. Sesuaikan nominal Split Bayar.`
            );
            setIsProcessing(false);
            return;
          }
        } else if (paymentMethod === 'CASH') {
          const liveCashCheck = PricingEngine.validateCashPayment(
            checkoutTotals.total,
            parsedCash
          );
          if (!liveCashCheck.isValid) {
            setErrorMsg(
              `Promo/harga diperbarui — ${liveCashCheck.message || 'Nominal tunai kurang.'}`
            );
            setIsProcessing(false);
            return;
          }
        }
      }

      const splitPayments: SplitPayment[] | undefined = isSplitMode
        ? [
            { method: 'CASH', amount: splitCash },
            { method: 'QRIS', amount: splitQris },
          ]
        : undefined;

      const authoritativeChange =
        checkoutTotals.total === 0
          ? 0
          : isSplitMode
          ? 0
          : paymentMethod === 'CASH'
          ? Math.max(0, parsedCash - checkoutTotals.total)
          : 0;

      const orderPayload: Omit<Order, 'id' | 'orderNumber' | 'createdAt'> = {
        tenantId: resolveTenantId(tenantId),
        source: 'POS',
        status: 'COMPLETED',
        customer: {
          name: customerName.trim() || 'Pelanggan Kasir',
          whatsapp: '-',
          ...(serviceType === 'DELIVERY' ? { address: deliveryAddress.trim() } : {}),
        },
        serviceType,
        items: reval.revalidatedItems,
        subtotal: checkoutTotals.subtotal,
        discount: checkoutTotals.totalDiscount,
        promoDiscount: checkoutTotals.promoDiscount,
        manualDiscount: checkoutTotals.manualDiscount,
        ...(checkoutTotals.promotionSnapshots.length > 0
          ? { promotionSnapshots: checkoutTotals.promotionSnapshots }
          : {}),
        deliveryFee: checkoutTotals.deliveryFee,
        total: checkoutTotals.total,
        paymentMethod:
          checkoutTotals.total === 0 ? 'CASH' : isSplitMode ? 'MULTI' : paymentMethod,
        amountPaid:
          checkoutTotals.total === 0
            ? 0
            : isSplitMode
            ? checkoutTotals.total
            : paymentMethod === 'CASH'
            ? parsedCash
            : checkoutTotals.total,
        change: authoritativeChange,
        cashierUid,
        cashierName,
        idempotencyKey: idempotencyKeyRef.current || undefined,
      };

      if (isSplitMode && splitPayments) {
        orderPayload.splitPayments = splitPayments;
      }

      const order = await FirestoreService.createOrder(orderPayload);

      soundService.playSuccessRegister();
      onPaymentSuccess(order);
      setDeliveryAddress('');
      setDeliveryFeeInput('');
      setServiceType('DINE_IN');
      onClose();
    } catch (err: any) {
      console.error('[LACI POS] Payment error', err);
      setErrorMsg(err?.message || 'Gagal memproses transaksi kasir.');
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={() => !isProcessing && onClose()}
      title="Pembayaran"
      subtitle={
        effectiveMixMatchDiscount > 0 && deliveryFee > 0
          ? `Hemat Promo Rp ${effectiveMixMatchDiscount.toLocaleString('id-ID')} · Ongkir Rp ${deliveryFee.toLocaleString('id-ID')}`
          : effectiveMixMatchDiscount > 0
          ? `Hemat Promo Rp ${effectiveMixMatchDiscount.toLocaleString('id-ID')}`
          : deliveryFee > 0
          ? `Termasuk ongkir Rp ${deliveryFee.toLocaleString('id-ID')}`
          : undefined
      }
      maxWidth="max-w-md"
      floating
    >
      <div className="space-y-4 max-h-[78vh] overflow-y-auto pr-1">
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label
                htmlFor="pay-customer-name"
                className="block text-xs font-bold text-[#D1D1DA] mb-1"
              >
                Nama Pelanggan
              </label>
              <input
                id="pay-customer-name"
                type="text"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Nama pelanggan"
                className="w-full text-xs px-3 py-2.5 rounded-xl bg-[#1C1C22] text-[#F5F5F7] placeholder:text-[#787885] border border-white/10 focus:outline-hidden focus:border-[#FF4500] focus:ring-1 focus:ring-[#FF4500] transition-colors duration-150"
              />
            </div>
            <div>
              <label
                htmlFor="pay-service-type"
                className="block text-xs font-bold text-[#D1D1DA] mb-1"
              >
                Tipe Layanan
              </label>
              <select
                id="pay-service-type"
                value={serviceType}
                onChange={(e) => setServiceType(e.target.value as ServiceType)}
                className="w-full text-xs px-3 py-2.5 rounded-xl bg-[#1C1C22] text-[#F5F5F7] border border-white/10 focus:outline-hidden focus:border-[#FF4500] font-semibold transition-colors duration-150"
              >
                <option value="DINE_IN">Makan di Tempat</option>
                <option value="TAKEAWAY">Bawa Pulang</option>
                <option value="DELIVERY">Delivery Kurir</option>
              </select>
            </div>
          </div>

          <AnimatePresence initial={false}>
            {serviceType === 'DELIVERY' && (
              <motion.div
                key="delivery-fields"
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                className="p-3.5 rounded-2xl bg-[#1C1C22] border border-[#FF4500]/35 space-y-2.5"
              >
                <div>
                  <label
                    htmlFor="pay-delivery-address"
                    className="flex items-center gap-1.5 text-xs font-bold text-[#F5F5F7] mb-1.5"
                  >
                    <MapPin className="w-3.5 h-3.5 text-[#FF5A1F]" />
                    <span>Alamat Pengiriman</span>
                  </label>
                  <textarea
                    id="pay-delivery-address"
                    rows={2}
                    maxLength={300}
                    value={deliveryAddress}
                    onChange={(e) => setDeliveryAddress(e.target.value)}
                    placeholder="Alamat lengkap & patokan kurir"
                    className="w-full text-xs px-3 py-2 rounded-xl bg-[#141418] text-[#F5F5F7] placeholder:text-[#787885] border border-white/10 focus:outline-hidden focus:border-[#FF4500] focus:ring-1 focus:ring-[#FF4500] resize-none transition-colors duration-150"
                  />
                </div>
                <div>
                  <label
                    htmlFor="pay-delivery-fee"
                    className="flex items-center gap-1.5 text-[11px] font-bold text-[#D1D1DA] mb-1"
                  >
                    <Truck className="w-3.5 h-3.5 text-[#FF5A1F]" />
                    <span>Ongkos Kirim (Rp)</span>
                  </label>
                  <input
                    id="pay-delivery-fee"
                    type="text"
                    inputMode="numeric"
                    value={deliveryFeeInput}
                    onChange={(e) =>
                      setDeliveryFeeInput(e.target.value.replace(/[^0-9]/g, ''))
                    }
                    placeholder="0"
                    className="w-full text-xs px-3 py-2 rounded-xl bg-[#141418] text-[#F5F5F7] placeholder:text-[#787885] border border-white/10 focus:outline-hidden focus:border-[#FF4500] tabular-nums"
                  />
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Payment Method & Split Payment Switch */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[#D1D1DA]">Metode Pembayaran</span>
            <button
              type="button"
              aria-pressed={isSplitMode}
              onClick={() => {
                setIsSplitMode((v) => !v);
                setErrorMsg(null);
              }}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1.5 border transition-colors duration-150 cursor-pointer ${
                isSplitMode
                  ? 'bg-[#FF4500]/15 border-[#FF4500] text-[#FF7847]'
                  : 'bg-[#1C1C22] border-white/10 text-[#9A9AA6] hover:text-[#F5F5F7]'
              }`}
            >
              <Split className="w-3.5 h-3.5" />
              <span>{isSplitMode ? 'Split Aktif' : 'Split Bayar'}</span>
            </button>
          </div>

          {!isSplitMode ? (
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                aria-pressed={paymentMethod === 'CASH'}
                onClick={() => setPaymentMethod('CASH')}
                className={`p-2.5 rounded-2xl border text-xs font-bold flex flex-col items-center gap-1.5 transition-all duration-150 cursor-pointer ${
                  paymentMethod === 'CASH'
                    ? 'bg-[#FF4500]/15 border-[#FF4500] text-[#F5F5F7]'
                    : 'bg-[#1C1C22] border-white/10 text-[#9A9AA6] hover:text-[#F5F5F7]'
                }`}
              >
                <Banknote className="w-4 h-4 text-[#FF5A1F]" />
                <span>Tunai</span>
              </button>
              <button
                type="button"
                aria-pressed={paymentMethod === 'QRIS'}
                onClick={() => setPaymentMethod('QRIS')}
                className={`p-2.5 rounded-2xl border text-xs font-bold flex flex-col items-center gap-1.5 transition-all duration-150 cursor-pointer ${
                  paymentMethod === 'QRIS'
                    ? 'bg-[#FF4500]/15 border-[#FF4500] text-[#F5F5F7]'
                    : 'bg-[#1C1C22] border-white/10 text-[#9A9AA6] hover:text-[#F5F5F7]'
                }`}
              >
                <QrCode className="w-4 h-4 text-[#FF5A1F]" />
                <span>QRIS</span>
              </button>
              <button
                type="button"
                aria-pressed={paymentMethod === 'BANK_TRANSFER'}
                onClick={() => setPaymentMethod('BANK_TRANSFER')}
                className={`p-2.5 rounded-2xl border text-xs font-bold flex flex-col items-center gap-1.5 transition-all duration-150 cursor-pointer ${
                  paymentMethod === 'BANK_TRANSFER'
                    ? 'bg-[#FF4500]/15 border-[#FF4500] text-[#F5F5F7]'
                    : 'bg-[#1C1C22] border-white/10 text-[#9A9AA6] hover:text-[#F5F5F7]'
                }`}
              >
                <CreditCard className="w-4 h-4 text-[#FF5A1F]" />
                <span>Transfer</span>
              </button>
            </div>
          ) : (
            <div className="p-3 rounded-2xl bg-[#1C1C22] border border-[#FF4500]/40 space-y-2.5">
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] font-bold text-[#D1D1DA] mb-1">
                    Tunai (Rp)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={payableTotal}
                    value={splitCash}
                    onChange={(e) => {
                      const val = Math.max(0, Math.min(payableTotal, Number(e.target.value) || 0));
                      setSplitCash(val);
                      setSplitQris(payableTotal - val);
                    }}
                    className="w-full px-3 py-2 rounded-xl bg-[#141418] border border-white/10 text-xs font-bold text-[#F5F5F7] tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-[#D1D1DA] mb-1">
                    QRIS (Rp)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={payableTotal}
                    value={splitQris}
                    onChange={(e) => {
                      const val = Math.max(0, Math.min(payableTotal, Number(e.target.value) || 0));
                      setSplitQris(val);
                      setSplitCash(payableTotal - val);
                    }}
                    className="w-full px-3 py-2 rounded-xl bg-[#141418] border border-white/10 text-xs font-bold text-[#F5F5F7] tabular-nums"
                  />
                </div>
              </div>
              <p className="text-[11px] text-emerald-300 font-semibold flex justify-between">
                <span>Total Split:</span>
                <span className="tabular-nums">
                  Rp {(splitCash + splitQris).toLocaleString('id-ID')}
                </span>
              </p>
            </div>
          )}

          {!isSplitMode && paymentMethod === 'CASH' && (
            <div className="p-3.5 rounded-2xl bg-[#1C1C22] border border-white/10 space-y-3">
              <div>
                <label
                  htmlFor="pay-cash-received"
                  className="block text-xs font-bold text-[#D1D1DA] mb-1"
                >
                  Tunai Diterima (Rp)
                </label>
                <input
                  id="pay-cash-received"
                  type="text"
                  inputMode="numeric"
                  value={amountPaidInput}
                  onChange={(e) =>
                    setAmountPaidInput(e.target.value.replace(/[^0-9]/g, ''))
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#141418] border border-white/12 text-base font-extrabold text-[#F5F5F7] tabular-nums focus:outline-hidden focus:border-[#FF4500]"
                />
              </div>

              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => setAmountPaidInput(String(payableTotal))}
                  className="px-2.5 py-1.5 rounded-lg bg-[#FF4500]/15 border border-[#FF4500]/35 text-[11px] font-bold text-[#FF7847] hover:bg-[#FF4500]/25 cursor-pointer"
                >
                  Uang Pas
                </button>
                {quickCashValues.map((val) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => setAmountPaidInput(String(val))}
                    className="px-2.5 py-1.5 rounded-lg bg-[#141418] border border-white/10 text-[11px] font-bold text-[#D1D1DA] hover:border-white/25 tabular-nums cursor-pointer"
                  >
                    Rp {(val / 1000).toLocaleString('id-ID')}rb
                  </button>
                ))}
              </div>

              <div className="pt-2 border-t border-white/8 flex items-center justify-between text-xs">
                <span className="text-[#9A9AA6] font-semibold">Kembalian:</span>
                <span
                  className={`font-heading text-base font-extrabold tabular-nums ${
                    parsedCash >= payableTotal ? 'text-emerald-400' : 'text-rose-400'
                  }`}
                >
                  Rp {change.toLocaleString('id-ID')}
                </span>
              </div>
            </div>
          )}

          {!isSplitMode && paymentMethod === 'QRIS' && (
            <QrisPaymentDisplay
              qrisImageUrl={settings?.qrisImageUrl}
              amount={payableTotal}
              storeName={settings?.storeName || 'LACI POS Kasir'}
            />
          )}

          {!isSplitMode && paymentMethod === 'BANK_TRANSFER' && (
            <div className="p-3.5 rounded-2xl bg-[#1C1C22] border border-white/10 space-y-2 text-xs">
              <div className="flex items-center gap-2 text-[#F5F5F7] font-bold">
                <Building2 className="w-4 h-4 text-[#FF5A1F]" />
                <span>Transfer Bank {settings?.bankName || 'BCA'}</span>
              </div>
              <div className="flex items-center justify-between bg-[#141418] p-2.5 rounded-xl border border-white/8">
                <div>
                  <p className="font-heading font-extrabold text-sm text-[#F5F5F7] tabular-nums">
                    {settings?.accountNumber || '7771234567'}
                  </p>
                  <p className="text-[11px] text-[#9A9AA6]">
                    a.n. {settings?.accountHolder || 'LACI CULINARY POS'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleCopyRekening}
                  className="px-2.5 py-1.5 rounded-lg bg-[#25252E] text-[11px] font-bold text-[#F5F5F7] flex items-center gap-1 cursor-pointer"
                >
                  {copiedRekening ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Disalin</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Salin</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          )}
        </div>

        {errorMsg && (
          <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/35 flex items-start gap-2 text-rose-200 text-xs font-semibold">
            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        <div className="pt-2 flex items-center gap-2.5">
          <button
            type="button"
            disabled={isProcessing}
            onClick={onClose}
            className="clay-button-secondary py-3 px-4 text-xs cursor-pointer"
          >
            Batal
          </button>
          <button
            type="button"
            disabled={isProcessing}
            onClick={handleProcessPayment}
            className="flex-1 clay-button-primary py-3 px-4 text-sm flex items-center justify-center gap-2 cursor-pointer"
          >
            {isProcessing ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <CheckCircle className="w-4 h-4" />
            )}
            <span>
              {isProcessing
                ? 'Memproses...'
                : `Bayar • Rp ${payableTotal.toLocaleString('id-ID')}`}
            </span>
          </button>
        </div>
      </div>
    </Modal>
  );
};

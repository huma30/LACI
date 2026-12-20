import React, { useEffect, useState } from 'react';
import {
  Bluetooth,
  BluetoothConnected,
  Check,
  Copy,
  Download,
  FileText,
  Image as ImageIcon,
  Loader2,
  Printer,
  Share2,
} from 'lucide-react';
import { BluetoothPrinterStatus, printerService } from '../../services/printerService';
import {
  generateReceiptCanvasDataUrl,
  generateThermalReceiptText,
} from '../../services/receiptService';
import {
  buildWhatsappShareUrl,
  formatOrderReceiptWhatsappMessage,
} from '../../services/whatsappService';
import { Order, StoreSettings } from '../../types';
import { Modal } from '../common/Modal';

interface ThermalReceiptModalProps {
  isOpen: boolean;
  onClose: () => void;
  order: Order | null;
  settings?: StoreSettings | null;
}

export const ThermalReceiptModal: React.FC<ThermalReceiptModalProps> = ({
  isOpen,
  onClose,
  order,
  settings,
}) => {
  const [paperWidth, setPaperWidth] = useState<'58mm' | '80mm'>(
    settings?.paperWidth || '58mm'
  );
  const [previewMode, setPreviewMode] = useState<'image' | 'text'>('image');
  const [canvasUrl, setCanvasUrl] = useState<string>('');
  const [btStatus, setBtStatus] = useState<BluetoothPrinterStatus>(
    printerService.getStatus()
  );
  const [isPrintingBt, setIsPrintingBt] = useState(false);
  const [isConnectingBt, setIsConnectingBt] = useState(false);
  const [copiedText, setCopiedText] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  useEffect(() => {
    return printerService.subscribeStatus(setBtStatus);
  }, []);

  useEffect(() => {
    if (settings?.paperWidth) {
      setPaperWidth(settings.paperWidth);
    }
  }, [settings?.paperWidth]);

  useEffect(() => {
    if (!isOpen || !order) return;
    setFeedbackMsg(null);
    let cancelled = false;
    void generateReceiptCanvasDataUrl(order, settings, paperWidth).then((url) => {
      if (!cancelled) setCanvasUrl(url);
    });
    return () => {
      cancelled = true;
    };
  }, [isOpen, order, settings, paperWidth]);

  if (!isOpen || !order) return null;

  const receiptText = generateThermalReceiptText(order, settings, paperWidth);

  const handleConnectBt = async () => {
    setFeedbackMsg(null);
    try {
      setIsConnectingBt(true);
      const status = await printerService.connectBluetoothPrinter();
      setFeedbackMsg({
        type: 'success',
        text: `Tersambung ke printer ${status.deviceName || 'Thermal Bluetooth'}.`,
      });
    } catch (err: any) {
      setFeedbackMsg({
        type: 'error',
        text: err?.message || 'Gagal menyambung printer Bluetooth.',
      });
    } finally {
      setIsConnectingBt(false);
    }
  };

  const handlePrintBt = async () => {
    setFeedbackMsg(null);
    try {
      setIsPrintingBt(true);
      if (!btStatus.isConnected) {
        await printerService.connectBluetoothPrinter();
      }
      await printerService.printOrderThermalBluetooth(order, settings, paperWidth);
      setFeedbackMsg({
        type: 'success',
        text: 'Struk berhasil dikirim ke printer thermal Bluetooth.',
      });
    } catch (err: any) {
      setFeedbackMsg({
        type: 'error',
        text: err?.message || 'Gagal mencetak lewat Bluetooth.',
      });
    } finally {
      setIsPrintingBt(false);
    }
  };

  const handleDownloadPng = () => {
    if (!canvasUrl) return;
    const link = document.createElement('a');
    link.href = canvasUrl;
    link.download = `Struk-${order.orderNumber.replace('#', '')}.png`;
    link.click();
  };

  const handleCopyReceipt = () => {
    navigator.clipboard.writeText(receiptText);
    setCopiedText(true);
    setTimeout(() => setCopiedText(false), 2000);
  };

  const handleShareWhatsapp = () => {
    const msg = formatOrderReceiptWhatsappMessage(order, settings);
    const url = buildWhatsappShareUrl(order.customer?.whatsapp, msg);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.target = '_blank';
    anchor.rel = 'noopener noreferrer';
    anchor.click();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`Struk ${order.orderNumber}`}
      subtitle={`${order.customer?.name || 'Pelanggan'} · Rp ${order.total.toLocaleString('id-ID')}${
        order.promoDiscount && order.promoDiscount > 0
          ? ` (Hemat Promo Rp ${order.promoDiscount.toLocaleString('id-ID')})`
          : ''
      }`}
      maxWidth="max-w-lg"
      floating
    >
      <div className="space-y-3.5 max-h-[80vh] overflow-y-auto pr-1">
        {/* Controls Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-2 bg-[#1C1C22] p-2 rounded-2xl border border-white/10">
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setPreviewMode('image')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
                previewMode === 'image'
                  ? 'bg-[#FF4500] text-white'
                  : 'text-[#9A9AA6] hover:text-[#F5F5F7]'
              }`}
            >
              <ImageIcon className="w-3.5 h-3.5" />
              <span>Gambar</span>
            </button>
            <button
              type="button"
              onClick={() => setPreviewMode('text')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
                previewMode === 'text'
                  ? 'bg-[#FF4500] text-white'
                  : 'text-[#9A9AA6] hover:text-[#F5F5F7]'
              }`}
            >
              <FileText className="w-3.5 h-3.5" />
              <span>Teks</span>
            </button>
          </div>

          <div className="flex items-center gap-1 bg-[#141418] p-1 rounded-xl border border-white/8">
            {(['58mm', '80mm'] as const).map((w) => (
              <button
                key={w}
                type="button"
                onClick={() => setPaperWidth(w)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer ${
                  paperWidth === w
                    ? 'bg-[#FF4500]/20 text-[#FF7847] border border-[#FF4500]/40'
                    : 'text-[#9A9AA6]'
                }`}
              >
                {w}
              </button>
            ))}
          </div>
        </div>

        {/* Receipt Paper Preview */}
        <div className="bg-[#0A0A0C] border border-white/10 rounded-2xl p-4 flex justify-center overflow-x-auto">
          {previewMode === 'image' && canvasUrl ? (
            <img
              src={canvasUrl}
              alt={`Struk ${order.orderNumber}`}
              className="max-w-full rounded-lg shadow-xl border border-white/10"
              style={{ maxHeight: 360, objectFit: 'contain' }}
            />
          ) : (
            <pre className="bg-white text-black p-4 rounded-xl text-[11px] leading-snug font-mono shadow-xl overflow-x-auto">
              {receiptText}
            </pre>
          )}
        </div>

        {feedbackMsg && (
          <div
            className={`p-2.5 rounded-xl text-xs font-semibold border ${
              feedbackMsg.type === 'success'
                ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-200'
                : 'bg-rose-500/15 border-rose-500/35 text-rose-200'
            }`}
          >
            {feedbackMsg.text}
          </div>
        )}

        {/* Action Grid */}
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => printerService.printViaBrowserIframe(order, settings, paperWidth)}
            className="clay-button-primary py-2.5 px-3 text-xs flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span>Cetak</span>
          </button>

          <button
            type="button"
            disabled={isPrintingBt || !btStatus.isSupported}
            onClick={handlePrintBt}
            className="clay-button-secondary py-2.5 px-3 text-xs flex items-center justify-center gap-1.5 disabled:opacity-50 cursor-pointer"
          >
            {isPrintingBt ? (
              <Loader2 className="w-4 h-4 animate-spin text-[#FF5A1F]" />
            ) : btStatus.isConnected ? (
              <BluetoothConnected className="w-4 h-4 text-emerald-400" />
            ) : (
              <Bluetooth className="w-4 h-4 text-[#FF5A1F]" />
            )}
            <span>
              {btStatus.isConnected
                ? `BT (${btStatus.deviceName || 'Siap'})`
                : 'Thermal BT'}
            </span>
          </button>

          <button
            type="button"
            onClick={handleDownloadPng}
            className="clay-button-secondary py-2.5 px-3 text-xs flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Unduh PNG</span>
          </button>

          <button
            type="button"
            onClick={handleCopyReceipt}
            className="clay-button-secondary py-2.5 px-3 text-xs flex items-center justify-center gap-1.5 cursor-pointer"
          >
            {copiedText ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-400" />
                <span>Disalin</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                <span>Salin Teks</span>
              </>
            )}
          </button>
        </div>

        <div className="flex items-center gap-2 pt-1">
          {btStatus.isSupported && !btStatus.isConnected && (
            <button
              type="button"
              disabled={isConnectingBt}
              onClick={handleConnectBt}
              className="py-2.5 px-3 rounded-xl bg-[#1C1C22] border border-white/10 text-[11px] font-bold text-[#D1D1DA] hover:text-white flex items-center gap-1.5 cursor-pointer"
            >
              {isConnectingBt ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Bluetooth className="w-3.5 h-3.5 text-[#FF5A1F]" />
              )}
              <span>Pair BT</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleShareWhatsapp}
            className="flex-1 py-2.5 px-3 rounded-xl bg-emerald-500/15 border border-emerald-500/35 text-emerald-200 hover:bg-emerald-500/25 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Share2 className="w-3.5 h-3.5" />
            <span>Kirim WhatsApp</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="py-2.5 px-4 rounded-xl bg-[#1C1C22] border border-white/10 text-xs font-bold text-[#F5F5F7] hover:bg-white/10 cursor-pointer"
          >
            Selesai
          </button>
        </div>
      </div>
    </Modal>
  );
};

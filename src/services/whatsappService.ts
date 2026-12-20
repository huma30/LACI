import { Order, StoreSettings } from '../types';

export function formatOrderReceiptWhatsappMessage(
  order: Order,
  settings?: StoreSettings | null
): string {
  const storeName = settings?.storeName || 'LACI POS Kasir';
  const lines: string[] = [];

  lines.push(`*${storeName}*`);
  lines.push(`Struk Digital No: *${order.orderNumber}*`);
  lines.push(`Pelanggan: ${order.customer?.name || 'Pelanggan Kasir'}`);
  lines.push(`Layanan: ${order.serviceType}`);
  lines.push('--------------------------------');

  for (const item of order.items) {
    if (item.isPortion && item.portion) {
      lines.push(
        `*${item.portion.portionName} (${item.portion.categoryName})* x${item.quantity} = Rp ${item.subtotal.toLocaleString('id-ID')}`
      );
      for (const comp of item.portion.components) {
        lines.push(`  - ${comp.quantity}x ${comp.productName}`);
      }
      if (item.portion.modifiers.length > 0) {
        lines.push(
          `  Bumbu: ${item.portion.modifiers.map((m) => m.item.name).join(', ')}`
        );
      }
    } else {
      lines.push(
        `${item.quantity}x ${item.productName} = Rp ${item.subtotal.toLocaleString('id-ID')}`
      );
      if (item.selectedModifiers.length > 0) {
        lines.push(
          `  + ${item.selectedModifiers.map((m) => m.item.name).join(', ')}`
        );
      }
    }
    if (item.notes) {
      lines.push(`  Catatan: ${item.notes}`);
    }
  }

  lines.push('--------------------------------');
  lines.push(`Subtotal: Rp ${order.subtotal.toLocaleString('id-ID')}`);
  if (order.discount > 0) {
    lines.push(`Diskon: -Rp ${order.discount.toLocaleString('id-ID')}`);
  }
  lines.push(`*TOTAL: Rp ${order.total.toLocaleString('id-ID')}*`);
  lines.push(`Metode: ${order.paymentMethod}`);
  if (order.paymentMethod === 'CASH') {
    lines.push(`Bayar: Rp ${order.amountPaid.toLocaleString('id-ID')}`);
    lines.push(`Kembalian: Rp ${order.change.toLocaleString('id-ID')}`);
  }
  lines.push('');
  lines.push(settings?.receiptFooter || 'Terima kasih atas kunjungan Anda!');

  return lines.join('\n');
}

export function buildWhatsappShareUrl(phone: string | undefined, message: string): string {
  const clean = (phone || '').replace(/[^0-9]/g, '');
  const normalized = clean.startsWith('0') ? `62${clean.slice(1)}` : clean;
  const encoded = encodeURIComponent(message);
  if (normalized.length >= 8) {
    return `https://wa.me/${normalized}?text=${encoded}`;
  }
  return `https://wa.me/?text=${encoded}`;
}

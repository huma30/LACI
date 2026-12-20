import { LACI_RECEIPT_LOGO, resolveBrandLogoUrl } from '../data/seedData';
import { Order, StoreSettings } from '../types';

function padLine(left: string, right: string, width: number): string {
  const maxLeft = Math.max(4, width - right.length - 1);
  const clippedLeft =
    left.length > maxLeft
      ? `${left.slice(0, Math.max(2, maxLeft - 2))}..`
      : left;
  const spaces = Math.max(1, width - clippedLeft.length - right.length);
  return `${clippedLeft}${' '.repeat(spaces)}${right}`;
}

function centerText(text: string, width: number): string {
  if (text.length >= width) return text.slice(0, width);
  const leftPad = Math.floor((width - text.length) / 2);
  return `${' '.repeat(leftPad)}${text}`;
}

function wrapText(text: string, width: number): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    if (!current) {
      current = word;
    } else if (current.length + 1 + word.length <= width) {
      current += ` ${word}`;
    } else {
      lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

export function generateThermalReceiptText(
  order: Order,
  settings?: StoreSettings | null,
  paperWidth: '58mm' | '80mm' = '58mm'
): string {
  const cols = paperWidth === '80mm' ? 42 : 32;
  const divider = '-'.repeat(cols);
  const dblDivider = '='.repeat(cols);

  const storeName = (settings?.storeName || 'LACI POS Kasir').toUpperCase();
  const address = settings?.address || 'Jl. Merdeka Raya No. 88, Bandung';
  const phone = settings?.phone || '0812-3456-7890';
  const footer =
    settings?.receiptFooter || 'Terima kasih sudah berbelanja di LACI POS Kasir!';

  const dateObj = new Date(order.createdAt || Date.now());
  const formattedDate = Number.isNaN(dateObj.getTime())
    ? order.createdAt
    : dateObj.toLocaleString('id-ID', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });

  const lines: string[] = [];
  lines.push(centerText(storeName, cols));
  for (const addrLine of wrapText(address, cols)) {
    lines.push(centerText(addrLine, cols));
  }
  lines.push(centerText(`Telp: ${phone}`, cols));
  lines.push(dblDivider);
  lines.push(padLine('No. Order', order.orderNumber, cols));
  lines.push(padLine('Tanggal', formattedDate, cols));
  lines.push(padLine('Kasir', order.cashierName || 'Kasir', cols));
  lines.push(padLine('Pelanggan', order.customer?.name || 'Pelanggan Kasir', cols));
  lines.push(padLine('Layanan', order.serviceType, cols));
  if (order.serviceType === 'DELIVERY' && order.customer?.address) {
    for (const addrLine of wrapText(`Alamat: ${order.customer.address}`, cols)) {
      lines.push(addrLine);
    }
  }
  lines.push(divider);

  for (const item of order.items) {
    if (item.isPortion && item.portion) {
      const pHeader = `${item.portion.portionName} (${item.portion.categoryName})`;
      lines.push(
        padLine(pHeader, `Rp ${item.subtotal.toLocaleString('id-ID')}`, cols)
      );
      for (const comp of item.portion.components) {
        lines.push(`  ${comp.quantity}x ${comp.productName}`);
      }
      if (item.portion.modifiers.length > 0) {
        lines.push(
          `  Bumbu: ${item.portion.modifiers.map((m) => m.item.name).join(', ')}`
        );
      }
      if (item.notes) {
        lines.push(`  Note: ${item.notes}`);
      }
    } else {
      lines.push(
        padLine(
          `${item.quantity}x ${item.productName}`,
          `Rp ${item.subtotal.toLocaleString('id-ID')}`,
          cols
        )
      );
      if (item.selectedModifiers.length > 0) {
        for (const m of item.selectedModifiers) {
          const priceNote =
            m.item.price > 0 ? ` (+${m.item.price.toLocaleString('id-ID')})` : '';
          lines.push(`  + ${m.item.name}${priceNote}`);
        }
      }
      if (item.notes) {
        lines.push(`  Note: ${item.notes}`);
      }
    }
  }

  lines.push(divider);
  lines.push(padLine('Subtotal', `Rp ${order.subtotal.toLocaleString('id-ID')}`, cols));
  if (order.deliveryFee > 0) {
    lines.push(padLine('Ongkir', `Rp ${order.deliveryFee.toLocaleString('id-ID')}`, cols));
  }
  if (order.promotionSnapshots && order.promotionSnapshots.length > 0) {
    for (const snap of order.promotionSnapshots) {
      lines.push(
        padLine(
          `Promo: ${snap.promotionName}`,
          `-Rp ${snap.discountAmount.toLocaleString('id-ID')}`,
          cols
        )
      );
      const qtySummary =
        snap.promotionType === 'BUNDLE_DISCOUNT'
          ? snap.normalQuantity > 0
            ? `  ${snap.promoQuantity}x item bundle, ${snap.normalQuantity}x normal`
            : `  ${snap.promoQuantity}x item bundle hemat`
          : snap.normalQuantity > 0
          ? `  ${snap.promoQuantity}x @ Rp ${snap.promoUnitPrice.toLocaleString('id-ID')}, ${snap.normalQuantity}x normal`
          : `  ${snap.promoQuantity}x @ Rp ${snap.promoUnitPrice.toLocaleString('id-ID')}`;
      for (const sLine of wrapText(qtySummary, cols)) {
        lines.push(`  ${sLine}`);
      }
    }
    if (order.manualDiscount && order.manualDiscount > 0) {
      lines.push(
        padLine(
          'Diskon Manual',
          `-Rp ${order.manualDiscount.toLocaleString('id-ID')}`,
          cols
        )
      );
    }
    if (order.discount > 0) {
      lines.push(
        padLine('Total Hemat', `-Rp ${order.discount.toLocaleString('id-ID')}`, cols)
      );
    }
  } else if (order.discount > 0) {
    lines.push(padLine('Diskon', `-Rp ${order.discount.toLocaleString('id-ID')}`, cols));
  }
  lines.push(dblDivider);
  lines.push(padLine('TOTAL', `Rp ${order.total.toLocaleString('id-ID')}`, cols));
  lines.push(padLine('Pembayaran', order.paymentMethod, cols));

  if (order.paymentMethod === 'MULTI' && order.splitPayments?.length) {
    for (const sp of order.splitPayments) {
      lines.push(
        padLine(`  - ${sp.method}`, `Rp ${sp.amount.toLocaleString('id-ID')}`, cols)
      );
    }
  } else if (order.paymentMethod === 'CASH') {
    lines.push(
      padLine('Tunai Diterima', `Rp ${order.amountPaid.toLocaleString('id-ID')}`, cols)
    );
    lines.push(padLine('Kembalian', `Rp ${order.change.toLocaleString('id-ID')}`, cols));
  }

  lines.push(divider);
  for (const fLine of wrapText(footer, cols)) {
    lines.push(centerText(fLine, cols));
  }
  lines.push(centerText('*** LUNAS ***', cols));

  return lines.join('\n');
}

function loadImageSafe(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    if (typeof Image === 'undefined') {
      resolve(null);
      return;
    }
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

export async function generateReceiptCanvasDataUrl(
  order: Order,
  settings?: StoreSettings | null,
  paperWidth: '58mm' | '80mm' = '58mm'
): Promise<string> {
  if (typeof document === 'undefined') {
    return '';
  }

  const cols = paperWidth === '80mm' ? 42 : 32;
  const receiptText = generateThermalReceiptText(order, settings, paperWidth);
  const lines = receiptText.split('\n');

  const monoFontRegular =
    '500 11.5px ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace';
  const monoFontBold =
    '700 11.5px ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace';

  const measureCanvas = document.createElement('canvas');
  const mCtx = measureCanvas.getContext('2d');
  let textBlockWidth = cols * 6.9;
  if (mCtx) {
    mCtx.font = monoFontRegular;
    textBlockWidth = Math.max(
      cols * mCtx.measureText('M').width,
      ...lines.map((l) => mCtx.measureText(l).width)
    );
  }

  const paddingX = 20;
  const logicalWidth = Math.ceil(textBlockWidth + paddingX * 2);
  const lineHeight = 18;
  const headerLogoSize = 68;
  const topSpace = 24 + headerLogoSize + 14;
  const bottomSpace = 26;
  const logicalHeight = topSpace + lines.length * lineHeight + bottomSpace;

  const scale = 2;
  const canvas = document.createElement('canvas');
  canvas.width = logicalWidth * scale;
  canvas.height = logicalHeight * scale;

  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  ctx.scale(scale, scale);
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, logicalWidth, logicalHeight);

  const targetLogoUrl = settings?.receiptLogoUrl
    ? resolveBrandLogoUrl(settings.receiptLogoUrl)
    : settings?.logoUrl
    ? resolveBrandLogoUrl(settings.logoUrl)
    : LACI_RECEIPT_LOGO;
  let logoImg = await loadImageSafe(targetLogoUrl);
  if (!logoImg && targetLogoUrl !== LACI_RECEIPT_LOGO) {
    logoImg = await loadImageSafe(LACI_RECEIPT_LOGO);
  }

  if (logoImg) {
    const logoX = (logicalWidth - headerLogoSize) / 2;
    ctx.drawImage(logoImg, logoX, 18, headerLogoSize, headerLogoSize);
  } else {
    ctx.fillStyle = '#111114';
    ctx.font = 'bold 20px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('LACI POS', logicalWidth / 2, 56);
  }

  ctx.fillStyle = '#111114';
  ctx.textAlign = 'left';

  lines.forEach((line, idx) => {
    const y = topSpace + idx * lineHeight;
    ctx.font = line.includes('TOTAL') || line.includes('LACI') ? monoFontBold : monoFontRegular;
    ctx.fillText(line, paddingX, y);
  });

  return canvas.toDataURL('image/png');
}

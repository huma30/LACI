import { LACI_RECEIPT_LOGO, resolveBrandLogoUrl } from '../data/seedData';
import { Order, StoreSettings } from '../types';
import { generateThermalReceiptText } from './receiptService';

export interface BluetoothPrinterStatus {
  isSupported: boolean;
  isConnected: boolean;
  deviceName?: string;
}

type StatusListener = (status: BluetoothPrinterStatus) => void;

const THERMAL_SERVICE_UUIDS = [
  '000018f0-0000-1000-8000-00805f9b34fb',
  'e7810a71-73ae-499d-8c15-faa9aef0c3f2',
  '49535343-fe7d-4ae5-8fa9-9fafd205e455',
];

class PrinterService {
  private device: any = null;
  private characteristic: any = null;
  private listeners = new Set<StatusListener>();

  public getStatus(): BluetoothPrinterStatus {
    const nav = typeof navigator !== 'undefined' ? (navigator as any) : null;
    const isSupported = Boolean(nav && nav.bluetooth);
    const isConnected = Boolean(this.device?.gatt?.connected && this.characteristic);
    return {
      isSupported,
      isConnected,
      deviceName: this.device?.name || undefined,
    };
  }

  public subscribeStatus(listener: StatusListener): () => void {
    this.listeners.add(listener);
    listener(this.getStatus());
    return () => {
      this.listeners.delete(listener);
    };
  }

  private emitStatus(): void {
    const status = this.getStatus();
    this.listeners.forEach((cb) => cb(status));
  }

  public async connectBluetoothPrinter(): Promise<BluetoothPrinterStatus> {
    const nav = typeof navigator !== 'undefined' ? (navigator as any) : null;
    if (!nav?.bluetooth) {
      throw new Error('Browser tidak mendukung Web Bluetooth. Gunakan Chrome/Edge Android atau Desktop.');
    }

    const device = await nav.bluetooth.requestDevice({
      acceptAllDevices: true,
      optionalServices: THERMAL_SERVICE_UUIDS,
    });

    this.device = device;
    device.addEventListener?.('gattserverdisconnected', () => {
      this.characteristic = null;
      this.emitStatus();
    });

    const server = await device.gatt.connect();
    const services = await server.getPrimaryServices();

    for (const service of services) {
      try {
        const chars = await service.getCharacteristics();
        for (const char of chars) {
          if (char.properties?.write || char.properties?.writeWithoutResponse) {
            this.characteristic = char;
            this.emitStatus();
            return this.getStatus();
          }
        }
      } catch {
        // Ignore restricted service characteristics
      }
    }

    throw new Error('Karakteristik tulis ESC/POS tidak ditemukan pada printer Bluetooth ini.');
  }

  public disconnectBluetoothPrinter(): void {
    if (this.device?.gatt?.connected) {
      this.device.gatt.disconnect();
    }
    this.characteristic = null;
    this.device = null;
    this.emitStatus();
  }

  private async writeChunked(bytes: Uint8Array): Promise<void> {
    if (!this.characteristic) {
      throw new Error('Printer Bluetooth belum tersambung.');
    }
    const chunkSize = 100;
    for (let i = 0; i < bytes.length; i += chunkSize) {
      const slice = bytes.slice(i, i + chunkSize);
      if (this.characteristic.properties?.writeWithoutResponse) {
        await this.characteristic.writeValueWithoutResponse(slice);
      } else {
        await this.characteristic.writeValue(slice);
      }
      await new Promise((r) => setTimeout(r, 18));
    }
  }

  private async buildLogoRasterEscPos(logoUrl?: string): Promise<Uint8Array> {
    if (typeof document === 'undefined' || typeof Image === 'undefined') {
      return new Uint8Array(0);
    }

    const src = logoUrl || LACI_RECEIPT_LOGO;
    const img = await new Promise<HTMLImageElement | null>((resolve) => {
      const el = new Image();
      el.crossOrigin = 'anonymous';
      el.onload = () => resolve(el);
      el.onerror = () => resolve(null);
      el.src = src;
    });

    if (!img) return new Uint8Array(0);

    const width = 128;
    const height = 128;
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return new Uint8Array(0);

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(img, 0, 0, width, height);
    const data = ctx.getImageData(0, 0, width, height).data;

    const bytesPerRow = width / 8;
    const bitmap = new Uint8Array(bytesPerRow * height);

    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const idx = (y * width + x) * 4;
        const luminance = 0.299 * data[idx] + 0.587 * data[idx + 1] + 0.114 * data[idx + 2];
        if (luminance < 160) {
          bitmap[y * bytesPerRow + Math.floor(x / 8)] |= 0x80 >> (x % 8);
        }
      }
    }

    const header = new Uint8Array([
      0x1b, 0x61, 0x01,
      0x1d, 0x76, 0x30, 0x00,
      bytesPerRow & 0xff,
      (bytesPerRow >> 8) & 0xff,
      height & 0xff,
      (height >> 8) & 0xff,
    ]);
    const resetAlign = new Uint8Array([0x0a, 0x1b, 0x61, 0x00]);
    const merged = new Uint8Array(header.length + bitmap.length + resetAlign.length);
    merged.set(header, 0);
    merged.set(bitmap, header.length);
    merged.set(resetAlign, header.length + bitmap.length);
    return merged;
  }

  public async printOrderThermalBluetooth(
    order: Order,
    settings?: StoreSettings | null,
    paperWidth: '58mm' | '80mm' = '58mm'
  ): Promise<void> {
    const encoder = new TextEncoder();
    const init = new Uint8Array([0x1b, 0x40]);
    const resolvedLogo = settings?.receiptLogoUrl
      ? resolveBrandLogoUrl(settings.receiptLogoUrl)
      : resolveBrandLogoUrl(settings?.logoUrl);
    const logoBytes = await this.buildLogoRasterEscPos(resolvedLogo);
    const textBody = generateThermalReceiptText(order, settings, paperWidth) + '\n\n\n';
    const textBytes = encoder.encode(textBody);
    const cutCommand =
      settings?.autoCutEnabled !== false
        ? new Uint8Array([0x1d, 0x56, 0x42, 0x00])
        : new Uint8Array([0x0a, 0x0a]);

    const payload = new Uint8Array(
      init.length + logoBytes.length + textBytes.length + cutCommand.length
    );
    let offset = 0;
    payload.set(init, offset);
    offset += init.length;
    payload.set(logoBytes, offset);
    offset += logoBytes.length;
    payload.set(textBytes, offset);
    offset += textBytes.length;
    payload.set(cutCommand, offset);

    await this.writeChunked(payload);
  }

  public async printTestPage(
    settings?: StoreSettings | null,
    paperWidth: '58mm' | '80mm' = '58mm'
  ): Promise<void> {
    const sampleOrder: Order = {
      id: 'test-print',
      orderNumber: '#LC-TEST',
      source: 'POS',
      status: 'COMPLETED',
      customer: { name: 'Uji Printer Kasir', whatsapp: '-' },
      serviceType: 'DINE_IN',
      items: [
        {
          cartItemId: 'test-1',
          productId: 'test-prod',
          productName: 'Test Print LACI POS',
          categoryId: 'test-cat',
          basePrice: 1000,
          unitPrice: 1000,
          quantity: 1,
          selectedModifiers: [],
          modifiersPrice: 0,
          subtotal: 1000,
        },
      ],
      subtotal: 1000,
      discount: 0,
      deliveryFee: 0,
      total: 1000,
      paymentMethod: 'CASH',
      amountPaid: 1000,
      change: 0,
      cashierName: 'Kasir LACI',
      createdAt: new Date().toISOString(),
    };
    await this.printOrderThermalBluetooth(sampleOrder, settings, paperWidth);
  }

  public printViaBrowserIframe(
    order: Order,
    settings?: StoreSettings | null,
    paperWidth: '58mm' | '80mm' = '58mm'
  ): void {
    if (typeof document === 'undefined') return;
    const text = generateThermalReceiptText(order, settings, paperWidth);

    const existing = document.getElementById('laci-print-iframe');
    if (existing) existing.remove();

    const iframe = document.createElement('iframe');
    iframe.id = 'laci-print-iframe';
    iframe.style.position = 'fixed';
    iframe.style.right = '0';
    iframe.style.bottom = '0';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = '0';
    document.body.appendChild(iframe);

    const doc = iframe.contentWindow?.document;
    if (!doc) return;

    const widthCss = paperWidth === '80mm' ? '80mm' : '58mm';
    doc.open();
    doc.write(`<!doctype html>
<html>
<head>
  <title>Struk ${order.orderNumber}</title>
  <style>
    @page { margin: 2mm; size: ${widthCss} auto; }
    body {
      font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
      width: ${widthCss};
      margin: 0 auto;
      padding: 6px;
      color: #000;
      background: #fff;
      font-size: 11px;
      line-height: 1.35;
    }
    .logo { display: block; width: 64px; height: 64px; margin: 0 auto 6px; object-fit: contain; }
    pre { margin: 0; white-space: pre-wrap; word-break: break-word; font-family: inherit; }
  </style>
</head>
<body>
  <img class="logo" src="${settings?.receiptLogoUrl ? resolveBrandLogoUrl(settings.receiptLogoUrl) : resolveBrandLogoUrl(settings?.logoUrl)}" alt="LACI" />
  <pre>${text.replace(/</g, '&lt;').replace(/>/g, '&gt;')}</pre>
</body>
</html>`);
    doc.close();

    setTimeout(() => {
      try {
        iframe.contentWindow?.focus();
        iframe.contentWindow?.print();
      } finally {
        setTimeout(() => iframe.remove(), 1200);
      }
    }, 250);
  }
}

export const printerService = new PrinterService();

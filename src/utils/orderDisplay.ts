import { OrderStatus, PaymentMethod, ServiceType } from '../types';

export function formatServiceLabel(serviceType: ServiceType | string): string {
  switch (serviceType) {
    case 'DINE_IN':
      return 'Makan di Tempat';
    case 'TAKEAWAY':
      return 'Bawa Pulang';
    case 'DELIVERY':
      return 'Delivery';
    default:
      return String(serviceType || '-');
  }
}

export function formatPaymentLabel(method: PaymentMethod | string): string {
  switch (method) {
    case 'CASH':
      return 'Tunai';
    case 'QRIS':
      return 'QRIS';
    case 'BANK_TRANSFER':
      return 'Transfer';
    case 'MULTI':
      return 'Split';
    default:
      return String(method || '-');
  }
}

export function formatOrderStatusLabel(status: OrderStatus | string): string {
  switch (status) {
    case 'PENDING':
      return 'Pending';
    case 'CONFIRMED':
      return 'Dikonfirmasi';
    case 'PREPARING':
      return 'Diproses';
    case 'READY':
      return 'Siap';
    case 'COMPLETED':
      return 'Selesai';
    case 'CANCELLED':
      return 'Dibatalkan';
    case 'VOIDED':
      return 'Void';
    default:
      return String(status || '-');
  }
}

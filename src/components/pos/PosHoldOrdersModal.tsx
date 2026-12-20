import React from 'react';
import { Clock, RotateCcw, ShoppingBag, Trash2 } from 'lucide-react';
import { HeldOrder } from '../../types';
import { Modal } from '../common/Modal';

interface PosHoldOrdersModalProps {
  isOpen: boolean;
  onClose: () => void;
  heldOrders: HeldOrder[];
  onRecallOrder: (hold: HeldOrder) => void;
  onDeleteHold: (holdId: string) => void;
}

export const PosHoldOrdersModal: React.FC<PosHoldOrdersModalProps> = ({
  isOpen,
  onClose,
  heldOrders,
  onRecallOrder,
  onDeleteHold,
}) => {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Pesanan Tertunda"
      maxWidth="max-w-md"
      floating
    >
      <div className="space-y-2.5 max-h-[68vh] overflow-y-auto pr-1">
        {heldOrders.length === 0 ? (
          <div className="py-10 text-center space-y-2.5">
            <div className="w-12 h-12 rounded-2xl bg-[#1C1C22] border border-white/10 mx-auto flex items-center justify-center text-[#787885]">
              <ShoppingBag className="w-5 h-5" />
            </div>
            <p className="text-xs font-semibold text-[#9A9AA6]">
              Belum ada pesanan tertunda.
            </p>
          </div>
        ) : (
          heldOrders.map((hold) => {
            const heldDate = new Date(hold.heldAt);
            const timeLabel = Number.isNaN(heldDate.getTime())
              ? hold.heldAt
              : heldDate.toLocaleTimeString('id-ID', {
                  hour: '2-digit',
                  minute: '2-digit',
                });

            return (
              <div
                key={hold.id}
                className="p-3.5 rounded-2xl bg-[#1C1C22] border border-white/10 flex flex-col gap-2.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h4 className="font-heading text-sm font-extrabold text-[#F5F5F7] truncate">
                      {hold.note}
                    </h4>
                    <div className="flex items-center gap-2 text-[11px] text-[#9A9AA6] mt-0.5">
                      <span className="flex items-center gap-1">
                        <Clock className="w-3 h-3 text-[#FF5A1F]" />
                        {timeLabel}
                      </span>
                      <span>•</span>
                      <span>{hold.items.length} baris item</span>
                    </div>
                  </div>
                  <span className="font-heading text-sm font-extrabold text-[#FF5A1F] tabular-nums shrink-0">
                    Rp {hold.total.toLocaleString('id-ID')}
                  </span>
                </div>

                <div className="text-[11px] text-[#B4B4BE] line-clamp-2 bg-[#141418] px-2.5 py-1.5 rounded-xl border border-white/6">
                  {hold.items
                    .map((i) =>
                      i.isPortion && i.portion
                        ? `${i.portion.portionName} (${i.portion.totalPieces} pcs)`
                        : `${i.quantity}x ${i.productName}`
                    )
                    .join(', ')}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onRecallOrder(hold)}
                    className="flex-1 clay-button-primary py-2 px-3 text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Lanjutkan</span>
                  </button>
                  <button
                    type="button"
                    aria-label={`Hapus pesanan tertunda ${hold.note}`}
                    onClick={() => onDeleteHold(hold.id)}
                    className="p-2 rounded-xl bg-rose-500/12 border border-rose-500/30 text-rose-300 hover:bg-rose-500/20 transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </Modal>
  );
};

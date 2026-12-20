import React from 'react';
import { QrCode } from 'lucide-react';

interface QrisPaymentDisplayProps {
  qrisImageUrl?: string;
  amount: number;
  storeName?: string;
}

export const QrisPaymentDisplay: React.FC<QrisPaymentDisplayProps> = ({
  qrisImageUrl,
  amount,
  storeName = 'LACI CULINARY POS',
}) => {
  return (
    <div className="p-4 rounded-2xl bg-[#141418] border border-white/12 flex flex-col items-center text-center space-y-3">
      <div className="w-full flex items-center justify-between text-[11px]">
        <span className="font-bold text-[#F5F5F7] flex items-center gap-1.5">
          <QrCode className="w-3.5 h-3.5 text-[#FF4500]" />
          <span>QRIS</span>
        </span>
        <span className="font-extrabold text-[#FF5A1F] tabular-nums">
          Rp {amount.toLocaleString('id-ID')}
        </span>
      </div>

      <div className="bg-white p-3 rounded-2xl shadow-lg flex items-center justify-center">
        {qrisImageUrl ? (
          <img
            src={qrisImageUrl}
            alt="Kode QRIS Pembayaran LACI"
            className="w-44 h-44 object-contain"
          />
        ) : (
          <svg
            viewBox="0 0 120 120"
            className="w-44 h-44"
            role="img"
            aria-label="Kode QRIS LACI"
          >
            <rect width="120" height="120" fill="#FFFFFF" />
            {/* Finder corners */}
            <rect x="8" y="8" width="28" height="28" rx="4" fill="#111114" />
            <rect x="13" y="13" width="18" height="18" rx="2" fill="#FFFFFF" />
            <rect x="17" y="17" width="10" height="10" rx="1" fill="#111114" />

            <rect x="84" y="8" width="28" height="28" rx="4" fill="#111114" />
            <rect x="89" y="13" width="18" height="18" rx="2" fill="#FFFFFF" />
            <rect x="93" y="17" width="10" height="10" rx="1" fill="#111114" />

            <rect x="8" y="84" width="28" height="28" rx="4" fill="#111114" />
            <rect x="13" y="89" width="18" height="18" rx="2" fill="#FFFFFF" />
            <rect x="17" y="93" width="10" height="10" rx="1" fill="#111114" />

            {/* Deterministic QR matrix blocks */}
            <rect x="44" y="10" width="6" height="6" fill="#111114" />
            <rect x="56" y="10" width="8" height="6" fill="#111114" />
            <rect x="70" y="12" width="6" height="10" fill="#111114" />
            <rect x="44" y="24" width="10" height="6" fill="#111114" />
            <rect x="60" y="22" width="6" height="12" fill="#111114" />

            <rect x="10" y="44" width="8" height="6" fill="#111114" />
            <rect x="24" y="46" width="10" height="6" fill="#111114" />
            <rect x="12" y="58" width="6" height="10" fill="#111114" />
            <rect x="22" y="64" width="8" height="8" fill="#111114" />

            <rect x="86" y="44" width="8" height="8" fill="#111114" />
            <rect x="100" y="46" width="10" height="6" fill="#111114" />
            <rect x="88" y="60" width="6" height="12" fill="#111114" />
            <rect x="98" y="62" width="12" height="6" fill="#111114" />

            <rect x="44" y="84" width="8" height="8" fill="#111114" />
            <rect x="58" y="84" width="6" height="10" fill="#111114" />
            <rect x="72" y="86" width="10" height="6" fill="#111114" />
            <rect x="44" y="100" width="12" height="8" fill="#111114" />
            <rect x="64" y="102" width="8" height="8" fill="#111114" />
            <rect x="84" y="86" width="10" height="10" fill="#111114" />
            <rect x="100" y="86" width="10" height="8" fill="#111114" />
            <rect x="90" y="102" width="18" height="8" fill="#111114" />

            {/* Center LACI Brand Badge */}
            <rect x="40" y="46" width="40" height="28" rx="6" fill="#FF4500" />
            <text
              x="60"
              y="64"
              textAnchor="middle"
              fill="#FFFFFF"
              fontSize="11"
              fontWeight="900"
              fontFamily="Outfit, sans-serif"
            >
              LACI
            </text>
          </svg>
        )}
      </div>

      <p className="text-xs font-extrabold text-[#F5F5F7]">{storeName}</p>
    </div>
  );
};

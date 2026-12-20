import React, { useEffect } from 'react';
import { X } from 'lucide-react';

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  subtitle?: string;
  children: React.ReactNode;
  maxWidth?: string;
  floating?: boolean;
  zIndexClass?: string;
}

export const Modal: React.FC<ModalProps> = ({
  isOpen,
  onClose,
  title,
  subtitle,
  children,
  maxWidth = 'max-w-lg',
  floating = true,
  zIndexClass = 'z-50',
}) => {
  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className={`fixed inset-0 ${zIndexClass} flex ${
        floating ? 'items-center justify-center p-3 sm:p-5' : 'items-end sm:items-center justify-center sm:p-5'
      }`}
      role="dialog"
      aria-modal="true"
      aria-label={title || 'Dialog'}
    >
      <div
        className="fixed inset-0 bg-black/75 backdrop-blur-sm animate-fadeIn"
        onClick={onClose}
      />
      <div
        className={`relative w-full ${maxWidth} bg-[#141418] border border-white/12 shadow-[0_24px_64px_rgba(0,0,0,0.85)] ${
          floating ? 'rounded-3xl' : 'rounded-t-3xl sm:rounded-3xl'
        } p-4 sm:p-6 animate-slideUp z-10 overflow-hidden`}
      >
        <div className="flex items-start justify-between gap-3 mb-3.5">
          <div className="min-w-0">
            {title && (
              <h3 className="font-heading text-base sm:text-lg font-extrabold text-[#F5F5F7] leading-snug">
                {title}
              </h3>
            )}
            {subtitle && (
              <p className="text-[11px] sm:text-xs text-[#9A9AA6] mt-0.5 leading-relaxed">
                {subtitle}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup dialog"
            className="w-8 h-8 rounded-xl bg-[#1C1C22] border border-white/10 hover:border-white/25 text-[#9A9AA6] hover:text-[#F5F5F7] flex items-center justify-center shrink-0 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div>{children}</div>
      </div>
    </div>
  );
};

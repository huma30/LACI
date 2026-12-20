import React, { useRef, useState } from 'react';
import { Loader2, RotateCcw, Trash2, Upload } from 'lucide-react';
import { compressImageFileToDataUrl } from '../../utils/imageCompression';

interface ImageUploadFieldProps {
  label: string;
  helperText?: string;
  value?: string;
  fallbackPreviewUrl?: string;
  onChange: (nextUrl: string) => void;
  onResetDefault?: () => void;
  maxWidth?: number;
  maxHeight?: number;
  preserveTransparency?: boolean;
  allowUrlInput?: boolean;
  previewAspect?: 'square' | 'contain';
  testId?: string;
}

export const ImageUploadField: React.FC<ImageUploadFieldProps> = ({
  label,
  helperText,
  value = '',
  fallbackPreviewUrl,
  onChange,
  onResetDefault,
  maxWidth = 420,
  maxHeight = 420,
  preserveTransparency = false,
  allowUrlInput = true,
  previewAspect = 'square',
  testId,
}) => {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [errorText, setErrorText] = useState<string | null>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setErrorText(null);
    try {
      setIsProcessing(true);
      const compressed = await compressImageFileToDataUrl(file, {
        maxWidth,
        maxHeight,
        preserveTransparency,
      });
      onChange(compressed);
    } catch (err: any) {
      setErrorText(err?.message || 'Gagal mengunggah gambar.');
    } finally {
      setIsProcessing(false);
    }
  };

  const previewSrc = value.trim() || fallbackPreviewUrl || '';

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <span className="block text-xs font-bold text-[#D1D1DA]">{label}</span>
        {helperText && <span className="text-[10px] text-[#9A9AA6]">{helperText}</span>}
      </div>

      <div className="p-3 rounded-2xl bg-[#1C1C22] border border-white/10 flex flex-col sm:flex-row items-center gap-3">
        <div
          className={`w-20 h-20 rounded-xl overflow-hidden border border-white/12 shrink-0 flex items-center justify-center ${
            previewAspect === 'contain' ? 'bg-white p-1.5' : 'bg-[#141418]'
          }`}
        >
          {previewSrc ? (
            <img
              src={previewSrc}
              alt={label}
              referrerPolicy="no-referrer"
              className={`w-full h-full ${
                previewAspect === 'contain' ? 'object-contain' : 'object-cover'
              }`}
            />
          ) : (
            <span className="text-[10px] font-bold text-[#787885] text-center px-1">
              Kosong
            </span>
          )}
        </div>

        <div className="flex-1 w-full min-w-0 space-y-2">
          <input
            ref={inputRef}
            type="file"
            accept="image/*"
            data-testid={testId ? `${testId}-file` : undefined}
            onChange={handleFileChange}
            className="hidden"
          />

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={isProcessing}
              onClick={() => inputRef.current?.click()}
              className="px-3 py-2 rounded-xl bg-[#FF4500] hover:bg-[#FF5A1F] text-white text-xs font-extrabold flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-60"
            >
              {isProcessing ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Upload className="w-3.5 h-3.5" />
              )}
              <span>{isProcessing ? 'Mengompresi...' : 'Unggah Gambar'}</span>
            </button>

            {value && (
              <button
                type="button"
                onClick={() => onChange('')}
                className="px-2.5 py-2 rounded-xl bg-rose-500/12 border border-rose-500/25 text-rose-300 text-xs font-bold flex items-center gap-1 hover:bg-rose-500/20 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Hapus</span>
              </button>
            )}

            {onResetDefault && (
              <button
                type="button"
                onClick={onResetDefault}
                className="px-2.5 py-2 rounded-xl bg-[#141418] border border-white/10 text-[#D1D1DA] text-xs font-bold flex items-center gap-1 hover:border-white/25 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5 text-[#FF5A1F]" />
                <span>Default LACI</span>
              </button>
            )}
          </div>

          {allowUrlInput && (
            <input
              type="text"
              value={value.startsWith('data:image/') ? '' : value}
              onChange={(e) => onChange(e.target.value)}
              placeholder={
                value.startsWith('data:image/')
                  ? 'Gambar siap disimpan'
                  : 'URL gambar (opsional)'
              }
              className="w-full px-3 py-1.5 rounded-xl bg-[#141418] border border-white/10 text-[11px] text-[#F5F5F7] placeholder:text-[#787885]"
            />
          )}

          {errorText && (
            <p className="text-[11px] font-semibold text-rose-300">{errorText}</p>
          )}
        </div>
      </div>
    </div>
  );
};

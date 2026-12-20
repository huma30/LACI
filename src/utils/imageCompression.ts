export interface ImageCompressionOptions {
  maxWidth?: number;
  maxHeight?: number;
  maxDataUrlLength?: number;
  preserveTransparency?: boolean;
}

export async function compressImageFileToDataUrl(
  file: File,
  options: ImageCompressionOptions = {}
): Promise<string> {
  const {
    maxWidth = 420,
    maxHeight = 420,
    maxDataUrlLength = 88000,
    preserveTransparency = false,
  } = options;

  if (!file.type.startsWith('image/')) {
    throw new Error('File yang dipilih harus berupa gambar (JPG, PNG, WEBP).');
  }

  const rawDataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Gagal membaca file gambar.'));
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('Format gambar tidak didukung browser ini.'));
    el.src = rawDataUrl;
  });

  let width = img.naturalWidth || img.width || maxWidth;
  let height = img.naturalHeight || img.height || maxHeight;
  const ratio = Math.min(1, maxWidth / width, maxHeight / height);
  width = Math.max(1, Math.round(width * ratio));
  height = Math.max(1, Math.round(height * ratio));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Browser gagal memproses kanvas gambar.');
  }

  if (!preserveTransparency) {
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, width, height);
  }
  ctx.drawImage(img, 0, 0, width, height);

  const mime = preserveTransparency ? 'image/webp' : 'image/jpeg';
  let quality = 0.84;
  let output = canvas.toDataURL(mime, quality);

  while (output.length > maxDataUrlLength && quality > 0.32) {
    quality -= 0.12;
    output = canvas.toDataURL('image/jpeg', Math.max(0.3, quality));
  }

  if (output.length > maxDataUrlLength) {
    const scaleDown = 0.65;
    canvas.width = Math.max(64, Math.round(width * scaleDown));
    canvas.height = Math.max(64, Math.round(height * scaleDown));
    const ctx2 = canvas.getContext('2d');
    if (ctx2) {
      ctx2.fillStyle = '#FFFFFF';
      ctx2.fillRect(0, 0, canvas.width, canvas.height);
      ctx2.drawImage(img, 0, 0, canvas.width, canvas.height);
      output = canvas.toDataURL('image/jpeg', 0.68);
    }
  }

  if (output.length > 98000) {
    throw new Error('Ukuran gambar terlalu besar setelah dikompresi. Gunakan gambar lebih kecil.');
  }

  return output;
}

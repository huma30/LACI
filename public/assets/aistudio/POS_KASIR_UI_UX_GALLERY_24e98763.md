# Galeri Desain UI/UX — HUMA POS Kasir Standalone (Dark Obsidian Edition)

Dokumen ini merangkum **4 file gambar desain UI/UX** beresolusi tinggi (`.jpg`) yang tersedia untuk diunduh langsung di panel Artifacts, lengkap dengan spesifikasi token desain Dark Obsidian agar serasi 100% dengan aplikasi e-commerce HUMA terbaru.

---

## Daftar File Gambar Output (`.jpg`)

1. **`POS_01_Layar_Utama_Kasir.jpg`** — Layar Utama Split-Screen Kasir (`PosLayout.tsx`)
   ![Layar Utama Kasir](./POS_01_Layar_Utama_Kasir.jpg)

2. **`POS_02_Portion_Builder.jpg`** — Modal Portion Builder (`PortionConfigModal.tsx`)
   ![Modal Portion Builder](./POS_02_Portion_Builder.jpg)

3. **`POS_03_Pembayaran_Split_Member.jpg`** — Modal Pembayaran, Tukar Poin & Split Payment (`PosPaymentModal.tsx`)
   ![Modal Pembayaran Kasir](./POS_03_Pembayaran_Split_Member.jpg)

4. **`POS_04_Struk_Thermal_Bluetooth.jpg`** — Modal Struk Thermal 58mm/80mm & Cetak Bluetooth ESC/POS (`ThermalReceiptModal.tsx`)
   ![Modal Struk Thermal](./POS_04_Struk_Thermal_Bluetooth.jpg)

---

## Ringkasan Token Desain Dark Obsidian

| Token / Elemen | Nilai Hex / CSS | Fungsi |
| :--- | :--- | :--- |
| **Background Canvas** | `#0A0A0C` | Latar belakang utama layar kasir |
| **Sticky Header** | `#101014` + `border-white/10` | Header status kasir, sync, notifikasi Web |
| **Surface Card (`.clay-card`)** | `#141418` + `rounded-[1.25rem]` | Kartu produk, panel struk, kontainer modal |
| **Surface Elevated / Input** | `#1C1C22` + `border-white/10` | Input, baris item struk, chip non-aktif |
| **Teks Utama & Sekunder** | `#F5F5F7` / `#9A9AA6` | Judul, nama menu, label sekunder |
| **Primary Accent (Flame Orange)** | `#FF4500` → `#FF5A1F` | CTA utama, badge porsi, fokus input, tab aktif |
| **Tipografi** | `Outfit` (Heading) & `Plus Jakarta Sans` (Body) | Angka struk & harga menggunakan `tabular-nums` |

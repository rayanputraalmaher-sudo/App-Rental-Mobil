# Aplikasi Web Modular — Rental Toyota Rush Jabodetabek

## Struktur Modul
- `index.html` — Struktur halaman utama dan formulir pemesanan.
- `css/styles.css` — Tema warna gelap, tipografi, dan gaya tab.
- `js/config.js` — Pusat konfigurasi (`businessName`, `whatsappNumber`, `appsScriptUrl`).
- `js/catalog.js` — Data tarif default dan renderer daftar paket.
- `js/sheets.js` — Sinkronisasi harga (`GET`) dan penyimpanan pesanan (`POST`) ke Google Sheets.
- `js/map.js` — Peta interaktif ala GoCar, pencarian lokasi, GPS, perhitungan jarak, waktu tempuh, dan estimasi tol.
- `js/receipt.js` — Generator gambar struk JPG, tombol Unduh JPG, Simpan ke Galeri HP, dan kirim ke WhatsApp.
- `js/app.js` — Orkestrator state aplikasi dan event listener.

## Cara Menjalankan
Karena menggunakan ES Modules (`<script type="module">`), jalankan folder ini melalui web server lokal atau hosting statis (misalnya VS Code Live Server, Netlify, Vercel, atau GitHub Pages) agar browser dapat memuat semua modul di folder `js/`.

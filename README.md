# AquaWatch — Flood Monitoring (Green Edition)

## Upload ke GitHub Pages
Ekstrak ZIP. Upload **isi** folder aquawatch-live (lima HTML, config.json, assets beserta subfolder, dan .nojekyll jika terlihat) ke root repository `aquawatch`. Jangan upload ZIP atau folder pembungkus sebagai satu folder. Ganti index.html lama. Settings > Pages > main > /(root). Setelah deployment, buka https://agungihwannurdin.github.io/aquawatch/ dan Ctrl+F5. Semua tautan relatif sehingga bekerja pada project site.

## Data
Channel ThingSpeak publik 3610577; tanpa Read/Write API key di situs. Field 2 = jarak (cm); Field 4 = RSSI; Field 5 = valid (1/0). Firmware sebelumnya tetap digunakan (tidak disertakan). Polling 5 detik, nominal pengiriman firmware 20 detik. Grafik beranda dan alert menggunakan 100 rekaman terbaru untuk menghindari caching ThingSpeak; riwayat memakai permintaan rentang 1/6/24 jam, hingga 8.000 entri. Jika data kosong, invalid, gagal koneksi atau lebih tua dari 65 detik, status terkini tidak diketahui. Riwayat adalah rekaman historis, bukan status sekarang. Waktu tampilan WIB, CSV UTC. Kejadian siaga/bahaya direkonstruksi dari transisi dalam 100 rekaman terakhir, bukan log permanen. 

## Administrator
Username dan password: admin / admin. Login hanya pembatas antarmuka lokal, bukan autentikasi server. Simpan lokal mengubah interpretasi data pada browser yang sama; tidak menulis data sensor. Pengukuran berasal dari ThingSpeak; tidak ada pembacaan buatan. Untuk pengaturan bersama, unduh config.json dari menu Admin setelah menyimpan, lalu ganti config.json di repository menggunakan akun GitHub yang berhak. Browser yang memiliki override lokal perlu Reset. Tidak ada Write API key atau token GitHub di website. Pengaturan terpusat otomatis dan login sungguhan memerlukan backend/otorisasi. 

## Kalibrasi dan keamanan
Referensi awal 100 cm; siaga 50 cm; bahaya 80 cm. Nilai contoh prototipe saja. Tinggi = max(0, referensi - jarak); titik nol harus ditentukan melalui pengukuran lokasi. Alarm berbunyi jika halaman aktif, internet berfungsi, data valid/mutakhir, dan suara telah diizinkan. Alarm memiliki hysteresis 5 cm selama halaman aktif; warna status mengikuti ambang saat ini. Tidak ada pengiriman notifikasi saat situs ditutup. HC-SR04 tidak tahan hujan. Sistem ini bukan sistem keselamatan banjir tersertifikasi.

## Preview lokal (opsional)
Jalankan `python -m http.server 8000` pada folder website, buka http://localhost:8000. Ini hanya untuk pengujian tampilan; hosting produksi tetap GitHub Pages. Tidak ada library CDN atau build tool tambahan.

# AquaWatch — Wemos D1 R2 + ThingSpeak + GitHub Pages

Dashboard satu file, tanpa CDN, Firebase, MQTT, Supabase, atau server lokal. Mode simulasi bisa dibuka langsung di browser. Data online menggunakan HTTPS REST API.

## 1. Wiring

| HC-SR04 | Wemos D1 R2 |
|---|---|
| VCC | 5 V |
| TRIG | GPIO5 (D1/SCL sesuai pinout) |
| ECHO | GPIO4 (D2/SDA sesuai pinout), melalui pembagi tegangan |
| GND | GND |

ECHO -> resistor 1 kΩ -> titik GPIO4 -> resistor 2 kΩ -> GND. Jangan sambungkan ECHO 5 V langsung ke GPIO. Periksa pinout board fisik. HC-SR04 tidak tahan air. Pasang di atas air, jauh dari dinding dan percikan. Pastikan jarak minimum sensor sesuai spesifikasi.

## 2. ThingSpeak

1. Buka https://thingspeak.mathworks.com/ dan masuk menggunakan MathWorks Account.
2. Channels > My Channels > New Channel. Nama: AquaWatch.
3. Aktifkan field berikut, jangan mengubah urutannya:
   - Field 1: Water Level (cm)
   - Field 2: Distance (cm)
   - Field 3: Fill Level (%)
   - Field 4: WiFi RSSI (dBm)
   - Field 5: Sensor Valid (1 = OK, 0 = error)
4. Save Channel. Pertahankan channel private (jangan Make Public).
5. Catat Channel ID, Write API Key, dan Read API Key dari tab API Keys.

Write API Key hanya untuk firmware, sudah diisi sesuai konfigurasi awal. Channel ID 3610577 telah ditetapkan pada HTML. Login menggunakan username `admin` dan password `admin` (hanya untuk demonstrasi). Read API Key dienkripsi AES-256-GCM dengan PBKDF2-SHA256 600.000 iterasi, tanpa plaintext key atau password pada HTML. Ini adalah akses dengan password bersama, bukan autentikasi server atau akun individual. Setelah login browser mendekripsi key dan pengguna yang berwenang dapat mengekstraknya. Logout tidak mencabut key. Jangan publish firmware. Karena key telah dibagikan dalam percakapan, disarankan rotasi sebelum penggunaan nyata; gunakan skrip `update_access.py` untuk mengganti konfigurasi baca dan password. Pastikan channel tetap privat.

## 3. Arduino IDE

1. Tambahkan URL Boards Manager: https://arduino.esp8266.com/stable/package_esp8266com_index.json
2. Instal esp8266 by ESP8266 Community. Pilih LOLIN(WEMOS) D1 R2 & mini, upload 115200, port sesuai perangkat.
3. Buka water_level/water_level.ino; file roots.h harus tetap pada folder yang sama. Tidak perlu library tambahan.
4. Isi WIFI_SSID dan WIFI_PASSWORD; WRITE_KEY sudah dikonfigurasi (ubah jika dirotasi). Wi-Fi harus 2.4 GHz dengan internet. Sesuaikan EMPTY_CM (jarak sensor-dasar), FULL_CM (jarak sensor-air saat penuh); EMPTY_CM > FULL_CM >= jarak minimum sensor, dan EMPTY_CM <= rentang sensor.
5. Verify, Upload. Serial Monitor 115200 baud. Firmware mengambil 5 sampel tiap sekitar 1 detik, median dan EMA. Unggah tiap 20 detik (bisa lebih lambat karena Wi-Fi/TLS). Field 5 = 0 jika sensor gagal; field 1–3 tidak dikirim pada saat gagal.
6. Tunggu NTP (diperlukan untuk validasi TLS). Firmware menggunakan root CA DigiCert Global Root G2 dan Global Root CA. Rantai TLS server dapat berubah; jika gagal, periksa NTP dan root CA terbaru untuk api.thingspeak.com. Jangan menonaktifkan verifikasi TLS untuk penggunaan nyata.
7. Pastikan Serial Monitor menunjukkan `ThingSpeak OK` dan channel berisi data. HTTP 200 dengan respons 0 berarti write ditolak; cek key, rate limit atau kuota.

## 4. GitHub Pages

1. Buat repo public baru: aquawatch (https://github.com/new).
2. Upload hanya file docs/index.html ke ROOT repository (bukan sketch atau key). File .nojekyll opsional.
3. Settings > Pages > Deploy from a branch > main > / (root) > Save.
4. Buka https://USERNAME.github.io/aquawatch/ setelah deployment berhasil. Jika memilih upload folder docs secara utuh, pilih main > /docs sebagai source.
5. Login menggunakan username admin dan password admin (hanya demonstrasi). Alternatif: tekan Coba dashboard simulasi tanpa kredensial.

## 5. Dashboard

- Update/polling 5 detik; pembacaan cloud baru biasanya 20 detik atau lebih. Data lebih dari 65 detik, gagal fetch, atau field 5 bukan 1 ditandai tidak valid; jangan dianggap normal.
- Alarm default 80%, reset 75%; batas dapat diubah lewat slider, berlaku untuk sesi browser (tidak mengubah firmware). Klik Aktifkan suara atau Tes alarm suara. Alarm tidak berjalan andal saat halaman ditutup atau browser membatasi tab di latar belakang. Riwayat alarm hanya sesi berjalan.
- Grafik dan CSV: hingga 120 catatan terakhir dari cloud; mode simulasi diberi label terpisah.
- Alarm ini untuk prototipe monitoring, bukan sistem keselamatan banjir yang berdiri sendiri. Untuk keselamatan, gunakan alarm lokal independen dan sistem fail-safe.

## 6. Status verifikasi

Sintaks JavaScript diperiksa dengan Node.js. Pengujian Chromium dengan HTML dimuat ke halaman berhasil: mode simulasi, alarm 80%/75%, ekspor CSV, logout, login dengan respons API tiruan, dan tampilan lebar 390 px. Akses file:// dibatasi oleh lingkungan pengujian; API nyata dan audio fisik belum diuji. Firmware belum dikompilasi atau diuji fisik. Koneksi ThingSpeak, CORS browser, TLS pada board, dan GitHub deployment harus diverifikasi menggunakan channel dan perangkat Anda. Firmware mengandung Write API Key yang diberikan pengguna; jangan unggah ke GitHub. HTML hanya berisi Read API Key terenkripsi. Pengujian versi sebelumnya tidak membuktikan login versi baru; lihat catatan pengujian terbaru di bawah.

Referensi: https://www.mathworks.com/help/thingspeak/writedata.html ; https://www.mathworks.com/help/thingspeak/readdata.html ; https://www.mathworks.com/help/thingspeak/channel-control.html ; https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site

### Pengujian revisi login
Sintaks JavaScript lulus Node.js. Dekripsi Web Crypto dengan password benar dan penolakan password salah lulus. Koneksi channel sebenarnya, deployment, dan firmware fisik belum diuji.

### Revisi password admin
Password admin sangat mudah ditebak; enkripsi HTML tidak melindungi Read API Key secara efektif dengan password ini. Gunakan hanya untuk demonstrasi tanpa data sensitif. Rotasi API Key dan gunakan update_access.py untuk memilih password kuat sebelum penggunaan nyata. Enkripsi/dekripsi konfigurasi baru dan sintaks JavaScript diperiksa; login browser dan koneksi cloud belum diuji ulang.

### Revisi channel 3610577
Read API Key dan Write API Key diperbarui sesuai channel baru. Login tetap admin/admin. Upload ulang firmware dan HTML. Enkripsi/dekripsi serta sintaks JS diperiksa; koneksi cloud, browser live, firmware dan deployment belum diuji.

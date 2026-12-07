# Panduan Integrasi ESP32 & Hosting Database

Folder ini berisi file siap pakai untuk menghubungkan **ESP32 fisik**, **Blynk IoT Cloud**, **Hosting (`kumbungjamurklp6.trpl24ab.com`)**, dan **Aplikasi Mobile (`mobile-app`)**.

## Struktur Folder

```text
integrasi-esp-hosting/
├── PANDUAN_INTEGRASI.md                 # Catatan & langkah upload ini
├── esp32/
│   └── esp32_kumbung_jamur_blynk.ino    # Firmware ESP32 siap upload (WiFi + Blynk + Hosting)
└── hosting/
    ├── tabel_panen.sql                  # SQL pembuat tabel panen harian (phpMyAdmin)
    └── api.php                          # REST API hosting (sudah ada endpoint panen)
```

---

## Langkah 1 — Setup Database & API di Hosting

1. Buka **phpMyAdmin** di cPanel hosting `kumbungjamurklp6.trpl24ab.com`.
2. Pilih database kumbung jamur Anda, lalu buka tab **SQL** atau **Import**.
3. Jalankan isi file `hosting/tabel_panen.sql` untuk membuat tabel baru `tbl_panen_harian`.
4. Buka **File Manager** di cPanel hosting (folder `public_html` atau folder API domain Anda).
5. Upload & timpa (replace) file `api.php` di hosting dengan `hosting/api.php` dari folder ini.
   - Pastikan file `config.php` dan `kirim_data.php` di hosting tetap ada dan tidak terhapus.
   - Endpoint baru yang tersedia di `api.php`:
     - `POST api.php?action=save_harvest` — menyimpan data panen (`username`, `tanggal`, `berat_kg`, `kualitas`, `catatan`)
     - `GET api.php?action=get_harvests` — mengambil riwayat panen terbaru
     - `GET api.php?action=status` — sekarang juga mengembalikan field `harvests`

---

## Langkah 2 — Upload Firmware ke ESP32

Firmware `esp32/esp32_kumbung_jamur_blynk.ino` sudah disamakan dengan konfigurasi hardware fisik dari `jamur.ino` terakhir Anda:
- **DHT22**: `GPIO 4` (`DHTPIN 4`)
- **Relay Pompa 180 PSI**: `GPIO 26` (`RELAY_PIN 26`)
- **Logika Relay**: `RELAY_ON = HIGH`, `RELAY_OFF = LOW` *(sudah disesuaikan dengan modul relay fisik Anda)*
- **LCD 1602 I2C**: Alamat `0x27`, `SDA = GPIO 21`, `SCL = GPIO 22`
- **Timer**: Maksimal semprot `60 detik`, jeda cooldown `30 detik`, kirim data ke hosting tiap `30 detik`
- **Blynk**: `TMPL68X4Q_iNI` (`V1` Suhu, `V2` Kelembaban, `V3` LED Pompa, `V4` Tombol Manual)

### Yang harus diedit sebelum upload:
Buka `esp32/esp32_kumbung_jamur_blynk.ino` di **Arduino IDE**, lalu ubah baris 34–35:
```cpp
char ssid[] = "NAMA_WIFI_ANDA";       // Ganti dengan nama WiFi/Hotspot kumbung
char pass[] = "PASSWORD_WIFI_ANDA";   // Ganti dengan password WiFi kumbung
```

### Library Arduino IDE yang dibutuhkan:
- `Blynk` (oleh Volodymyr Shymanskyy)
- `DHT sensor library` (oleh Adafruit) + `Adafruit Unified Sensor`
- `LiquidCrystal I2C` (oleh Frank de Brabander)

### Proses Upload:
1. Hubungkan ESP32 ke laptop dengan kabel USB data.
2. Pilih Board: **ESP32 Dev Module** dan Port COM yang sesuai.
3. Klik **Upload**.
4. Buka **Serial Monitor** (baud rate `115200`) dan pastikan muncul:
   - `[WIFI TERKONEKSI] IP: ...`
   - `[BLYNK] Sinkronisasi data ke HP selesai.`
   - `[HOSTING DB] HTTP Code: 200`

---

## Langkah 3 — Cek Koneksi End-to-End

1. **ESP32 -> Hosting**: Setiap 30 detik ESP32 mengirim suhu, kelembaban, dan status pompa ke `kirim_data.php`. Cek tabel `tbl_data_suhu` di phpMyAdmin apakah baris baru masuk.
2. **ESP32 <-> Aplikasi Mobile (Blynk V4)**: Tekan tombol **POMPA ON/OFF** pada layar Kumbung di aplikasi; relay ESP32 harus merespons dan Serial Monitor menampilkan `Manual Switch dari HP`.
3. **Input Panen -> Hosting**: Uji kirim `POST` ke `http://kumbungjamurklp6.trpl24ab.com/api.php?action=save_harvest` atau cek tabel `tbl_panen_harian` di phpMyAdmin.

# Aplikasi React Native — Smart Kumbung Jamur (Kelompok 6)

Proyek **React Native (Expo)** dengan struktur **1 File = 1 Halaman** agar sangat mudah dijelaskan saat presentasi.

## Struktur Halaman (`src/screens/`)
1. `src/screens/LoginScreen.js` — **00 · Masuk / Login Akun Petani**
2. `src/screens/KumbungScreen.js` — **01 · Kondisi Kumbung & Iklim (Home)**
3. `src/screens/KontrolScreen.js` — **02 · Kontrol Misting & Suhu (Radial Gauge & Stepper)**
4. `src/screens/PerangkatScreen.js` — **03 · Penampil Database (5 Data Suhu Masuk & Ambang Suhu)**
5. `src/screens/AkunScreen.js` — **04 · Pengaturan Akun Petani**

File pendukung:
- `src/services/api.js` — Penghubung ke Backend PHP Hosting (`http://kumbungjamurklp6.trpl24ab.com/api.php`) & Blynk Cloud API
- `App.js` — Navigasi utama & *Bottom Tab Bar*

## Cara Menjalankan di Laptop / HP (Expo Go)
1. Buka terminal di folder `mobile-app/`:
   ```bash
   cd "d:\PROJECT IOT PERKEBUNAN MELON\APLIKASI PENGONTROL KUMBUNG JAMUR\mobile-app"
   npm install
   npx expo start
   ```
2. Scan QR Code menggunakan aplikasi **Expo Go** di HP Android/iOS, atau tekan `w` untuk membuka di browser web.

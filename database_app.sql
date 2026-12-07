-- ====================================================================
-- SKEMA DATABASE LENGKAP: APLIKASI PENGONTROL KUMBUNG JAMUR (KLP 6)
-- Pilih database Anda di phpMyAdmin (misal: trplabco_kumbung_jamur_klp_6)
-- lalu jalankan / import file SQL ini.
-- ====================================================================

-- 1. Master Perangkat Hardware & Node ESP32
CREATE TABLE IF NOT EXISTS `tbl_perangkat` (
  `id_perangkat` INT AUTO_INCREMENT PRIMARY KEY,
  `device_uid` VARCHAR(32) NOT NULL UNIQUE,
  `nama_perangkat` VARCHAR(100) NOT NULL,
  `tipe_board` VARCHAR(50) NOT NULL DEFAULT 'ESP32 DevKit V1',
  `tipe_sensor` VARCHAR(30) NOT NULL DEFAULT 'DHT22 (GPIO 4)',
  `pin_relay` TINYINT NOT NULL DEFAULT 26,
  `alamat_lcd` VARCHAR(10) NOT NULL DEFAULT '0x27',
  `lokasi_kumbung` VARCHAR(100) NOT NULL DEFAULT 'Lorong Tengah 1.5m',
  `api_key_hash` VARCHAR(64) NOT NULL,
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. Status Koneksi Wi-Fi, Endpoint HTTP & Kesehatan Sensor
CREATE TABLE IF NOT EXISTS `tbl_koneksi_perangkat` (
  `id_koneksi` INT AUTO_INCREMENT PRIMARY KEY,
  `id_perangkat` INT NOT NULL,
  `ssid_wifi` VARCHAR(64) NOT NULL DEFAULT 'Kumbung_WiFi_2.4G',
  `ip_address` VARCHAR(45) NOT NULL DEFAULT '',
  `rssi_dbm` INT NOT NULL DEFAULT -58,
  `status_koneksi` ENUM('ONLINE', 'OFFLINE', 'RECONNECT') NOT NULL DEFAULT 'ONLINE',
  `dht_fail_count` INT NOT NULL DEFAULT 0,
  `http_code` SMALLINT NOT NULL DEFAULT 200,
  `last_heartbeat` DATETIME NOT NULL,
  INDEX `idx_koneksi_perangkat` (`id_perangkat`),
  CONSTRAINT `fk_koneksi_perangkat`
    FOREIGN KEY (`id_perangkat`) REFERENCES `tbl_perangkat`(`id_perangkat`)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. Konfigurasi Ambang Otomasi Suhu, Mode Kerja & Proteksi Fail-Safe
CREATE TABLE IF NOT EXISTS `tbl_konfigurasi_ambang` (
  `id_konfig` INT AUTO_INCREMENT PRIMARY KEY,
  `id_perangkat` INT NOT NULL UNIQUE,
  `suhu_nyala_min` DECIMAL(4,2) NOT NULL DEFAULT 28.00,
  `suhu_mati_max` DECIMAL(4,2) NOT NULL DEFAULT 26.00,
  `maks_durasi_dtk` INT NOT NULL DEFAULT 60,
  `jeda_cooldown_dtk` INT NOT NULL DEFAULT 180,
  `interval_kirim_dtk` INT NOT NULL DEFAULT 30,
  `mode_kerja` ENUM('Auto', 'Manual') NOT NULL DEFAULT 'Auto',
  `durasi_pilihan` VARCHAR(16) NOT NULL DEFAULT 'Auto',
  `lcd_backlight` TINYINT(1) NOT NULL DEFAULT 1,
  `updated_at` DATETIME NOT NULL,
  CONSTRAINT `fk_konfig_perangkat`
    FOREIGN KEY (`id_perangkat`) REFERENCES `tbl_perangkat`(`id_perangkat`)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. Log Telemetri Suhu & Kelembaban Masuk
CREATE TABLE IF NOT EXISTS `tbl_data_suhu` (
  `id_data` BIGINT AUTO_INCREMENT PRIMARY KEY,
  `id_perangkat` INT NOT NULL,
  `suhu_celsius` DECIMAL(5,2) NOT NULL,
  `kelembaban_rh` DECIMAL(5,2) NOT NULL,
  `status_suhu` ENUM('DINGIN', 'OPTIMAL', 'PANAS_KRITIS') NOT NULL DEFAULT 'OPTIMAL',
  `status_pompa` VARCHAR(30) NOT NULL DEFAULT 'STANDBY (OFF)',
  `waktu_masuk` DATETIME NOT NULL,
  INDEX `idx_suhu_perangkat_waktu` (`id_perangkat`, `waktu_masuk`),
  CONSTRAINT `fk_suhu_perangkat`
    FOREIGN KEY (`id_perangkat`) REFERENCES `tbl_perangkat`(`id_perangkat`)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 5. Riwayat Siklus Relay & Aktuator Pompa 180 PSI
CREATE TABLE IF NOT EXISTS `tbl_log_aktuator_pompa` (
  `id_log_pompa` BIGINT AUTO_INCREMENT PRIMARY KEY,
  `id_perangkat` INT NOT NULL,
  `id_data_pemicu` BIGINT NULL,
  `status_relay` ENUM('ON_LOW', 'OFF_HIGH') NOT NULL,
  `durasi_semprot_dtk` INT NOT NULL DEFAULT 0,
  `alasan_aksi` ENUM('SUHU_PANAS', 'SUHU_AMAN', 'MAX_DURASI', 'COOLDOWN', 'MANUAL', 'UJI_5_DTK') NOT NULL,
  `waktu_mulai` DATETIME NOT NULL,
  `waktu_selesai` DATETIME NULL,
  INDEX `idx_pompa_perangkat` (`id_perangkat`),
  CONSTRAINT `fk_pompa_perangkat`
    FOREIGN KEY (`id_perangkat`) REFERENCES `tbl_perangkat`(`id_perangkat`)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_pompa_data_pemicu`
    FOREIGN KEY (`id_data_pemicu`) REFERENCES `tbl_data_suhu`(`id_data`)
    ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 6. Akun Petani & Preferensi Notifikasi (Layar 00 & 04)
CREATE TABLE IF NOT EXISTS `tbl_pengguna` (
  `id_pengguna` INT AUTO_INCREMENT PRIMARY KEY,
  `username` VARCHAR(50) NOT NULL UNIQUE,
  `nama_lengkap` VARCHAR(100) NOT NULL,
  `password_hash` VARCHAR(255) NOT NULL,
  `peran` VARCHAR(50) NOT NULL DEFAULT 'Petani Jamur',
  `alert_suhu_kritis` TINYINT(1) NOT NULL DEFAULT 1,
  `alert_udara_kering` TINYINT(1) NOT NULL DEFAULT 1,
  `bahasa` VARCHAR(20) NOT NULL DEFAULT 'Indonesia',
  `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Data Awal Default (Sesuai Desain Figma Kelompok 6)
INSERT IGNORE INTO `tbl_perangkat`
(`id_perangkat`, `device_uid`, `nama_perangkat`, `tipe_board`, `tipe_sensor`, `pin_relay`, `alamat_lcd`, `lokasi_kumbung`, `api_key_hash`)
VALUES
(1, 'KMB-06', 'Kumbung Jamur Klp 6', 'ESP32 DevKit V1', 'DHT22 (GPIO 4)', 26, '0x27', 'Lorong Tengah 1.5m', SHA2('KUMBUNG_JAMUR_SECRET_KEY_123', 256));

INSERT IGNORE INTO `tbl_koneksi_perangkat`
(`id_koneksi`, `id_perangkat`, `ssid_wifi`, `ip_address`, `rssi_dbm`, `status_koneksi`, `dht_fail_count`, `http_code`, `last_heartbeat`)
VALUES
(1, 1, 'Kumbung_WiFi_2.4G', '192.168.1.106', -58, 'ONLINE', 0, 200, NOW());

INSERT IGNORE INTO `tbl_konfigurasi_ambang`
(`id_konfig`, `id_perangkat`, `suhu_nyala_min`, `suhu_mati_max`, `maks_durasi_dtk`, `jeda_cooldown_dtk`, `interval_kirim_dtk`, `mode_kerja`, `durasi_pilihan`, `lcd_backlight`, `updated_at`)
VALUES
(1, 1, 28.00, 26.00, 60, 180, 30, 'Auto', 'Auto', 1, NOW());

INSERT IGNORE INTO `tbl_pengguna`
(`id_pengguna`, `username`, `nama_lengkap`, `password_hash`, `peran`, `alert_suhu_kritis`, `alert_udara_kering`, `bahasa`)
VALUES
(1, 'petani_jamur_klp6', 'Petani Jamur Klp 6', SHA2('jamurklp6', 256), 'Petani Jamur', 1, 1, 'Indonesia');

INSERT INTO `tbl_data_suhu` (`id_perangkat`, `suhu_celsius`, `kelembaban_rh`, `status_suhu`, `status_pompa`, `waktu_masuk`)
SELECT 1, 26.40, 84.20, 'OPTIMAL', 'STANDBY (OFF)', NOW()
WHERE NOT EXISTS (SELECT 1 FROM `tbl_data_suhu` LIMIT 1);

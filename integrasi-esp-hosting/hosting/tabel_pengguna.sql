-- ============================================================================
-- SQL TABEL PENGGUNA (LOGIN, DAFTAR AKUN & AKTIVASI KODE SUBSCRIBE)
-- Import / jalankan query ini di phpMyAdmin pada database kumbung jamur Anda.
-- ============================================================================

CREATE TABLE IF NOT EXISTS tbl_pengguna (
    id_pengguna INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(60) NOT NULL UNIQUE,
    nama_lengkap VARCHAR(100) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    peran VARCHAR(40) NOT NULL DEFAULT 'Petani Jamur',
    status_aktivasi ENUM('pending', 'aktif') NOT NULL DEFAULT 'pending',
    kode_subscribe VARCHAR(40) NULL,
    alert_suhu_kritis TINYINT(1) NOT NULL DEFAULT 1,
    alert_udara_kering TINYINT(1) NOT NULL DEFAULT 1,
    bahasa VARCHAR(30) NOT NULL DEFAULT 'Indonesia',
    foto_profil MEDIUMTEXT NULL,
    blynk_token VARCHAR(120) NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Jika tabel sudah terlanjur dibuat sebelumnya, jalankan juga perintah berikut (opsional — api.php juga auto-migrate):
-- ALTER TABLE tbl_pengguna ADD COLUMN foto_profil MEDIUMTEXT NULL AFTER bahasa;
-- ALTER TABLE tbl_pengguna ADD COLUMN blynk_token VARCHAR(120) NULL AFTER foto_profil;

-- Akun default yang langsung aktif (username: petani_jamur_klp6 | password: jamurklp6)
INSERT IGNORE INTO tbl_pengguna
    (username, nama_lengkap, password_hash, peran, status_aktivasi, kode_subscribe, alert_suhu_kritis, alert_udara_kering, bahasa)
VALUES
    ('petani_jamur_klp6', 'Petani Jamur Klp 6', SHA2('jamurklp6', 256), 'Petani Jamur', 'aktif', 'TANIJAMUR6', 1, 1, 'Indonesia');

-- ============================================================================
-- SQL TABEL PANEN HARIAN — HOSTING DATABASE KUMBUNG JAMUR
-- Import / jalankan query ini di phpMyAdmin pada database kumbung jamur Anda.
-- ============================================================================

CREATE TABLE IF NOT EXISTS tbl_panen_harian (
    id_panen INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(60) NOT NULL DEFAULT 'petani_jamur_klp6',
    tanggal VARCHAR(30) NOT NULL,
    berat_kg DECIMAL(8,2) NOT NULL,
    kualitas VARCHAR(30) DEFAULT 'Standar',
    catatan TEXT NULL,
    waktu_input DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_panen_waktu (waktu_input)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

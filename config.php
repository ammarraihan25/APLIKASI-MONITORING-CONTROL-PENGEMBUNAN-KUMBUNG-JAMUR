<?php
/**
 * Konfigurasi Utama Aplikasi Pengontrol Kumbung Jamur
 * Terintegrasi dengan skema database kumbung_jamur & Blynk Cloud
 */

date_default_timezone_set('Asia/Jakarta');

// 1. Konfigurasi Database MySQL (Sesuaikan dengan cPanel / Lokal Anda)
define('DB_HOST', 'localhost');
define('DB_USER', 'root');          // Hosting: trplabco_jamur
define('DB_PASS', '');              // Hosting: PasswordDatabaseAnda
define('DB_NAME', 'kumbung_jamur'); // Hosting: trplabco_kumbung_jamur_klp_6

// 2. Keamanan API & Perangkat Default
define('SECRET_API_KEY', 'KUMBUNG_JAMUR_SECRET_KEY_123');
define('DEFAULT_DEVICE_UID', 'KMB-06');

// 3. Integrasi Blynk IoT Cloud (Opsional jika ingin sinkronisasi dua arah)
define('BLYNK_TEMPLATE_ID', 'TMPL68X4Q_iNI');
define('BLYNK_TEMPLATE_NAME', 'New Template');
define('BLYNK_AUTH_TOKEN', ''); // Isi token Blynk jika ingin kontrol V4 langsung via server PHP

function getDbConnection(): ?mysqli {
    mysqli_report(MYSQLI_REPORT_OFF);
    $conn = @new mysqli(DB_HOST, DB_USER, DB_PASS, DB_NAME);
    if ($conn->connect_error) {
        return null;
    }
    $conn->set_charset('utf8mb4');
    $conn->query("SET time_zone = '+07:00'");
    return $conn;
}

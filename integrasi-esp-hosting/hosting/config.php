<?php
/**
 * Konfigurasi Utama Aplikasi Pengontrol Kumbung Jamur (Versi Hosting)
 * Upload file ini ke folder hosting yang sama dengan api.php.
 */

date_default_timezone_set('Asia/Jakarta');

// 1. Konfigurasi Database MySQL Hosting (cPanel)
define('DB_HOST', 'localhost');
define('DB_USER', 'trplabco_jamur');
define('DB_PASS', 'rasyidoaoe26'); 
define('DB_NAME', 'trplabco_kumbung_jamur_klp_6');

// 2. Keamanan API, Kode Subscribe, & Perangkat Default
define('SECRET_API_KEY', 'KUMBUNG_JAMUR_SECRET_KEY_123');
define('SUBSCRIPTION_CODE', 'TANIJAMUR6');
define('DEFAULT_DEVICE_UID', 'KMB-06');

// 3. Integrasi Blynk IoT Cloud
define('BLYNK_TEMPLATE_ID', 'TMPL68X4Q_iNI');
define('BLYNK_TEMPLATE_NAME', 'New Template');
define('BLYNK_AUTH_TOKEN', 'DRz1yuW6X1N7tsC-39DsSSnRx54YlB1b');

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

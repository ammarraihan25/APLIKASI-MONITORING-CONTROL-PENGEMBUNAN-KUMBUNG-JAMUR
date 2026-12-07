<?php
/**
 * Endpoint Penerima Telemetri ESP32 (Aplikasi Pengontrol Kumbung Jamur)
 * Menerima HTTP POST dari ESP32, menyimpan ke tbl_data_suhu & tbl_koneksi_perangkat,
 * serta mengembalikan konfigurasi ambang terbaru dari aplikasi.
 */

header('Content-Type: text/plain; charset=utf-8');
require_once __DIR__ . '/config.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo 'ERROR: Hanya menerima metode HTTP POST!';
    exit;
}

$apiKey      = trim($_POST['api_key'] ?? '');
$deviceUid   = trim($_POST['device_uid'] ?? DEFAULT_DEVICE_UID);
$suhu        = isset($_POST['suhu']) ? floatval($_POST['suhu']) : null;
$kelembaban  = isset($_POST['kelembaban']) ? floatval($_POST['kelembaban']) : (isset($_POST['kelembapan']) ? floatval($_POST['kelembapan']) : null);
$statusPompa = trim($_POST['status_pompa'] ?? 'STANDBY (OFF)');
$ssidWifi    = trim($_POST['ssid_wifi'] ?? 'Kumbung_WiFi_2.4G');
$ipAddress   = trim($_POST['ip_address'] ?? ($_SERVER['REMOTE_ADDR'] ?? ''));
$rssiDbm     = intval($_POST['rssi_dbm'] ?? -58);
$dhtFail     = intval($_POST['dht_fail_count'] ?? 0);

if ($apiKey !== SECRET_API_KEY) {
    http_response_code(403);
    echo 'ERROR: Kunci API tidak valid!';
    exit;
}

if ($suhu === null || $kelembaban === null) {
    http_response_code(400);
    echo 'ERROR: Parameter suhu atau kelembaban tidak lengkap!';
    exit;
}

$conn = getDbConnection();
if (!$conn) {
    http_response_code(500);
    echo 'ERROR: Gagal terhubung ke database!';
    exit;
}

$now = date('Y-m-d H:i:s');
$idPerangkat = 1;
$suhuOn = 28.00;
$suhuOff = 26.00;
$maksDurasi = 60;

$stmtDev = $conn->prepare("
    SELECT p.id_perangkat, COALESCE(c.suhu_nyala_min, 28.00) AS suhu_nyala_min,
           COALESCE(c.suhu_mati_max, 26.00) AS suhu_mati_max,
           COALESCE(c.maks_durasi_dtk, 60) AS maks_durasi_dtk
    FROM tbl_perangkat p
    LEFT JOIN tbl_konfigurasi_ambang c ON c.id_perangkat = p.id_perangkat
    WHERE p.device_uid = ? LIMIT 1
");
if ($stmtDev) {
    $stmtDev->bind_param('s', $deviceUid);
    $stmtDev->execute();
    if ($row = $stmtDev->get_result()->fetch_assoc()) {
        $idPerangkat = intval($row['id_perangkat']);
        $suhuOn = floatval($row['suhu_nyala_min']);
        $suhuOff = floatval($row['suhu_mati_max']);
        $maksDurasi = intval($row['maks_durasi_dtk']);
    }
    $stmtDev->close();
}

$statusSuhu = 'OPTIMAL';
if ($suhu >= $suhuOn) {
    $statusSuhu = 'PANAS_KRITIS';
} elseif ($suhu <= $suhuOff) {
    $statusSuhu = 'DINGIN';
}

$stmtIns = $conn->prepare("INSERT INTO tbl_data_suhu (id_perangkat, suhu_celsius, kelembaban_rh, status_suhu, status_pompa, waktu_masuk) VALUES (?, ?, ?, ?, ?, ?)");
$stmtIns->bind_param('iddsss', $idPerangkat, $suhu, $kelembaban, $statusSuhu, $statusPompa, $now);
$ok = $stmtIns->execute();
$stmtIns->close();

// Perbarui heartbeat koneksi ESP32
$stmtConn = $conn->prepare("UPDATE tbl_koneksi_perangkat SET ssid_wifi = ?, ip_address = ?, rssi_dbm = ?, status_koneksi = 'ONLINE', dht_fail_count = ?, http_code = 200, last_heartbeat = ? WHERE id_perangkat = ?");
$stmtConn->bind_param('ssiisi', $ssidWifi, $ipAddress, $rssiDbm, $dhtFail, $now, $idPerangkat);
$stmtConn->execute();
$stmtConn->close();

$conn->close();

if ($ok) {
    http_response_code(200);
    echo "SUCCESS|ON:{$suhuOn}|OFF:{$suhuOff}|MAX:{$maksDurasi}";
} else {
    http_response_code(500);
    echo 'ERROR: Gagal menyimpan telemetri.';
}

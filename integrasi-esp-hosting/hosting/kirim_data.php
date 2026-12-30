<?php
/**
 * Endpoint Penerima Data Sensor ESP32 (Mendukung Isolasi per Auth Token Blynk)
 * Upload file ini ke folder hosting yang sama dengan config.php dan api.php.
 */

header('Content-Type: application/json; charset=utf-8');
require_once __DIR__ . '/config.php';

$apiKey = $_POST['api_key'] ?? $_GET['api_key'] ?? '';
if ($apiKey !== SECRET_API_KEY) {
    http_response_code(403);
    echo json_encode(['ok' => false, 'message' => 'API Key tidak valid.']);
    exit;
}

$suhu = isset($_POST['suhu']) ? floatval($_POST['suhu']) : (isset($_GET['suhu']) ? floatval($_GET['suhu']) : null);
$kelembaban = isset($_POST['kelembaban']) ? floatval($_POST['kelembaban']) : (isset($_GET['kelembaban']) ? floatval($_GET['kelembaban']) : null);
$statusPompa = trim((string)($_POST['status_pompa'] ?? $_GET['status_pompa'] ?? 'STANDBY (OFF)'));
$blynkToken = trim((string)($_POST['blynk_token'] ?? $_GET['blynk_token'] ?? ''));

// Jika firmware ESP32 lama belum mengirim blynk_token, pakai token perangkat default dari config.php
if ($blynkToken === '' && defined('BLYNK_AUTH_TOKEN')) {
    $blynkToken = trim((string)BLYNK_AUTH_TOKEN);
}

if ($suhu === null || $kelembaban === null || $suhu <= 0) {
    http_response_code(400);
    echo json_encode(['ok' => false, 'message' => 'Data suhu/kelembaban tidak valid.']);
    exit;
}

$conn = getDbConnection();
if (!$conn) {
    http_response_code(500);
    echo json_encode(['ok' => false, 'message' => 'Koneksi database gagal.']);
    exit;
}

// Auto-migrasi kolom blynk_token agar setiap data sensor terikat pada 1 akun/device Blynk
$t1 = @$conn->query("SHOW TABLES LIKE 'tbl_data_suhu'");
if ($t1 && $t1->num_rows > 0) {
    $c1 = @$conn->query("SHOW COLUMNS FROM tbl_data_suhu LIKE 'blynk_token'");
    if ($c1 && $c1->num_rows === 0) {
        @$conn->query("ALTER TABLE tbl_data_suhu ADD COLUMN blynk_token VARCHAR(120) NULL AFTER status_pompa");
        @$conn->query("ALTER TABLE tbl_data_suhu ADD INDEX idx_suhu_blynk_token (blynk_token, id_data)");
    }
}
$t2 = @$conn->query("SHOW TABLES LIKE 'tbl_sensor_jamur'");
if ($t2 && $t2->num_rows > 0) {
    $c2 = @$conn->query("SHOW COLUMNS FROM tbl_sensor_jamur LIKE 'blynk_token'");
    if ($c2 && $c2->num_rows === 0) {
        @$conn->query("ALTER TABLE tbl_sensor_jamur ADD COLUMN blynk_token VARCHAR(120) NULL AFTER status_pompa");
    }
}

$now = date('Y-m-d H:i:s');
$statusSuhu = ($suhu >= 28.0) ? 'PANAS_KRITIS' : 'IDEAL';
$inserted = false;

if ($t1 && $t1->num_rows > 0) {
    $idPerangkat = 1;
    if ($resDev = @$conn->prepare("SELECT id_perangkat FROM tbl_perangkat WHERE device_uid = ? LIMIT 1")) {
        $uid = trim((string)($_POST['device_uid'] ?? $_GET['device_uid'] ?? DEFAULT_DEVICE_UID));
        $resDev->bind_param('s', $uid);
        $resDev->execute();
        if ($rowDev = $resDev->get_result()->fetch_assoc()) {
            $idPerangkat = intval($rowDev['id_perangkat']);
        }
        $resDev->close();
    }

    if ($stmt = @$conn->prepare("INSERT INTO tbl_data_suhu (id_perangkat, suhu_celsius, kelembaban_rh, status_suhu, status_pompa, blynk_token, waktu_masuk) VALUES (?, ?, ?, ?, ?, ?, ?)")) {
        $stmt->bind_param('iddssss', $idPerangkat, $suhu, $kelembaban, $statusSuhu, $statusPompa, $blynkToken, $now);
        $inserted = $stmt->execute();
        $stmt->close();
    }
} elseif ($t2 && $t2->num_rows > 0) {
    if ($stmt = @$conn->prepare("INSERT INTO tbl_sensor_jamur (suhu, kelembaban, status_pompa, blynk_token, waktu) VALUES (?, ?, ?, ?, ?)")) {
        $stmt->bind_param('ddsss', $suhu, $kelembaban, $statusPompa, $blynkToken, $now);
        $inserted = $stmt->execute();
        $stmt->close();
    }
}

if ($inserted) {
    echo json_encode(['ok' => true, 'message' => 'Data sensor tersimpan.', 'blynk_token_saved' => ($blynkToken !== '')]);
} else {
    http_response_code(500);
    echo json_encode(['ok' => false, 'message' => 'Gagal menyimpan data sensor.']);
}

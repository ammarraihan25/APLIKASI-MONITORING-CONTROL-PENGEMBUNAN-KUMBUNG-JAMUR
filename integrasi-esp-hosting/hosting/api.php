<?php
/**
 * REST API Aplikasi Pengontrol Kumbung Jamur
 * Melayani data real-time, kontrol pompa V4, konfigurasi ambang suhu,
 * diagnostik, akun petani, serta input & riwayat panen harian.
 */

header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization');
if (($_SERVER['REQUEST_METHOD'] ?? '') === 'OPTIONS') {
    http_response_code(204);
    exit;
}
require_once __DIR__ . '/config.php';

session_start();

$action = $_GET['action'] ?? $_POST['action'] ?? 'status';
$rawBody = file_get_contents('php://input');
$jsonBody = json_decode($rawBody, true);
if (!is_array($jsonBody)) {
    $jsonBody = [];
}
$input = array_merge($_POST, $jsonBody);

$conn = getDbConnection();
if (!$conn) {
    http_response_code(503);
    echo json_encode([
        'ok' => false,
        'mode' => 'offline_db',
        'message' => 'Database MySQL belum terhubung. Aplikasi berjalan pada mode pratinjau lokal.'
    ]);
    exit;
}

function sendBlynkUpdate(string $pin, $value): bool {
    if (BLYNK_AUTH_TOKEN === '') {
        return false;
    }
    $url = 'https://blynk.cloud/external/api/update?token=' . urlencode(BLYNK_AUTH_TOKEN) . '&' . urlencode($pin) . '=' . urlencode((string)$value);
    $ctx = stream_context_create(['http' => ['timeout' => 3]]);
    $res = @file_get_contents($url, false, $ctx);
    return $res !== false;
}

function ensureFotoProfilColumn(mysqli $conn): void {
    $res = @$conn->query("SHOW COLUMNS FROM tbl_pengguna LIKE 'foto_profil'");
    if ($res && $res->num_rows === 0) {
        @$conn->query("ALTER TABLE tbl_pengguna ADD COLUMN foto_profil MEDIUMTEXT NULL AFTER bahasa");
    }
}

function ensureBlynkTokenColumn(mysqli $conn): void {
    $res = @$conn->query("SHOW COLUMNS FROM tbl_pengguna LIKE 'blynk_token'");
    if ($res && $res->num_rows === 0) {
        @$conn->query("ALTER TABLE tbl_pengguna ADD COLUMN blynk_token VARCHAR(120) NULL AFTER foto_profil");
    }
}

function ensureHarvestColumns(mysqli $conn): void {
    $c1 = @$conn->query("SHOW COLUMNS FROM tbl_pengguna LIKE 'harvest_mode'");
    if ($c1 && $c1->num_rows === 0) {
        @$conn->query("ALTER TABLE tbl_pengguna ADD COLUMN harvest_mode VARCHAR(16) NOT NULL DEFAULT 'total' AFTER blynk_token");
    }
    $c2 = @$conn->query("SHOW COLUMNS FROM tbl_pengguna LIKE 'rack_list'");
    if ($c2 && $c2->num_rows === 0) {
        @$conn->query("ALTER TABLE tbl_pengguna ADD COLUMN rack_list TEXT NULL AFTER harvest_mode");
    }
    $h1 = @$conn->query("SHOW COLUMNS FROM tbl_panen_harian LIKE 'id_siklus'");
    if ($h1 && $h1->num_rows === 0) {
        @$conn->query("ALTER TABLE tbl_panen_harian ADD COLUMN id_siklus INT NULL AFTER username");
    }
    $h2 = @$conn->query("SHOW COLUMNS FROM tbl_panen_harian LIKE 'mode_catat'");
    if ($h2 && $h2->num_rows === 0) {
        @$conn->query("ALTER TABLE tbl_panen_harian ADD COLUMN mode_catat VARCHAR(16) NOT NULL DEFAULT 'total' AFTER kualitas");
    }
    $h3 = @$conn->query("SHOW COLUMNS FROM tbl_panen_harian LIKE 'detail_rak'");
    if ($h3 && $h3->num_rows === 0) {
        @$conn->query("ALTER TABLE tbl_panen_harian ADD COLUMN detail_rak TEXT NULL AFTER mode_catat");
    }
    @$conn->query("
        CREATE TABLE IF NOT EXISTS tbl_siklus_tanam (
            id_siklus INT AUTO_INCREMENT PRIMARY KEY,
            username VARCHAR(60) NOT NULL,
            nama_batch VARCHAR(100) NOT NULL,
            tanggal_tanam DATE NOT NULL,
            jumlah_baglog INT NOT NULL DEFAULT 0,
            mode_catat VARCHAR(16) NOT NULL DEFAULT 'total',
            rack_list TEXT NULL,
            status ENUM('aktif', 'selesai') NOT NULL DEFAULT 'aktif',
            created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
            INDEX idx_siklus_user (username, status)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    ");
    $s1 = @$conn->query("SHOW COLUMNS FROM tbl_siklus_tanam LIKE 'mode_catat'");
    if ($s1 && $s1->num_rows === 0) {
        @$conn->query("ALTER TABLE tbl_siklus_tanam ADD COLUMN mode_catat VARCHAR(16) NOT NULL DEFAULT 'total' AFTER jumlah_baglog");
    }
    $s2 = @$conn->query("SHOW COLUMNS FROM tbl_siklus_tanam LIKE 'rack_list'");
    if ($s2 && $s2->num_rows === 0) {
        @$conn->query("ALTER TABLE tbl_siklus_tanam ADD COLUMN rack_list TEXT NULL AFTER mode_catat");
    }
}

function normalizeRackList($raw): array {
    $default = ['Rak A', 'Rak B', 'Rak C', 'Rak D'];
    if (is_string($raw)) {
        $decoded = json_decode($raw, true);
        if (is_array($decoded)) $raw = $decoded;
        else $raw = array_map('trim', explode(',', $raw));
    }
    if (!is_array($raw)) return $default;
    $out = [];
    foreach ($raw as $item) {
        $name = trim((string)$item);
        if ($name !== '' && !in_array($name, $out, true)) {
            $out[] = mb_substr($name, 0, 24);
        }
    }
    return count($out) > 0 ? $out : $default;
}

function ensureSystemSettings(mysqli $conn): void {
    @$conn->query("
        CREATE TABLE IF NOT EXISTS tbl_pengaturan_sistem (
            kunci VARCHAR(60) PRIMARY KEY,
            nilai VARCHAR(255) NOT NULL,
            updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    ");
}

function ensureSensorTokenColumn(mysqli $conn): void {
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
}

function getIntervalKirim(mysqli $conn): int {
    ensureSystemSettings($conn);
    $res = @$conn->query("SELECT nilai FROM tbl_pengaturan_sistem WHERE kunci = 'interval_kirim_dtk' LIMIT 1");
    if ($res && ($row = $res->fetch_assoc())) {
        $v = intval($row['nilai']);
        if ($v >= 10 && $v <= 3600) return $v;
    }
    if ($r2 = @$conn->query("SELECT interval_kirim_dtk FROM tbl_konfigurasi_ambang WHERE id_perangkat = 1 LIMIT 1")) {
        if ($row2 = $r2->fetch_assoc()) {
            $v2 = intval($row2['interval_kirim_dtk']);
            if ($v2 >= 10 && $v2 <= 3600) return $v2;
        }
    }
    return 60;
}

function saveIntervalKirim(mysqli $conn, int $intervalDtk): bool {
    $clamped = max(10, min(3600, $intervalDtk));
    ensureSystemSettings($conn);
    $valStr = (string)$clamped;
    $now = date('Y-m-d H:i:s');
    $ok = false;
    if ($stmt = @$conn->prepare("
        INSERT INTO tbl_pengaturan_sistem (kunci, nilai, updated_at)
        VALUES ('interval_kirim_dtk', ?, ?)
        ON DUPLICATE KEY UPDATE nilai = VALUES(nilai), updated_at = VALUES(updated_at)
    ")) {
        $stmt->bind_param('ss', $valStr, $now);
        $ok = $stmt->execute();
        $stmt->close();
    }
    if ($stmt2 = @$conn->prepare("UPDATE tbl_konfigurasi_ambang SET interval_kirim_dtk = ?, updated_at = ? WHERE id_perangkat = 1")) {
        $stmt2->bind_param('is', $clamped, $now);
        @$stmt2->execute();
        $stmt2->close();
    }
    return $ok;
}

switch ($action) {
    case 'login':
        $username = trim($input['username'] ?? '');
        $password = (string)($input['password'] ?? '');

        if ($username === '' || $password === '') {
            http_response_code(400);
            echo json_encode(['ok' => false, 'message' => 'Username dan password wajib diisi.']);
            exit;
        }

        ensureFotoProfilColumn($conn);
        ensureBlynkTokenColumn($conn);
        ensureHarvestColumns($conn);
        $stmt = @$conn->prepare("SELECT id_pengguna, username, nama_lengkap, password_hash, peran, status_aktivasi, alert_suhu_kritis, alert_udara_kering, bahasa, foto_profil, blynk_token, harvest_mode, rack_list FROM tbl_pengguna WHERE username = ? LIMIT 1");
        if (!$stmt) {
            http_response_code(500);
            echo json_encode(['ok' => false, 'message' => 'Tabel tbl_pengguna belum dibuat di database hosting.']);
            exit;
        }
        $stmt->bind_param('s', $username);
        $stmt->execute();
        $user = $stmt->get_result()->fetch_assoc();
        $stmt->close();

        $hashInput = hash('sha256', $password);
        if (!$user || (!hash_equals($user['password_hash'], $hashInput) && !password_verify($password, $user['password_hash']))) {
            http_response_code(401);
            echo json_encode(['ok' => false, 'message' => 'Username atau password salah.']);
            exit;
        }

        if (($user['status_aktivasi'] ?? 'aktif') !== 'aktif') {
            echo json_encode([
                'ok' => false,
                'needs_activation' => true,
                'username' => $user['username'],
                'message' => 'Akun belum diaktivasi. Masukkan kode rahasia subscribe.'
            ]);
            exit;
        }

        unset($user['password_hash']);
        $_SESSION['petani_user'] = $user;

        echo json_encode(['ok' => true, 'user' => $user]);
        break;

    case 'register':
        $nama     = trim($input['nama_lengkap'] ?? '');
        $username = trim($input['username'] ?? '');
        $password = (string)($input['password'] ?? '');

        if ($nama === '' || $username === '' || $password === '') {
            http_response_code(400);
            echo json_encode(['ok' => false, 'message' => 'Nama lengkap, username, dan password wajib diisi.']);
            exit;
        }
        if (strlen($username) < 4) {
            http_response_code(400);
            echo json_encode(['ok' => false, 'message' => 'Username minimal 4 karakter.']);
            exit;
        }
        if (strlen($password) < 6) {
            http_response_code(400);
            echo json_encode(['ok' => false, 'message' => 'Password minimal 6 karakter.']);
            exit;
        }

        $cek = @$conn->prepare("SELECT id_pengguna FROM tbl_pengguna WHERE username = ? LIMIT 1");
        if (!$cek) {
            http_response_code(500);
            echo json_encode(['ok' => false, 'message' => 'Tabel tbl_pengguna belum dibuat di database hosting.']);
            exit;
        }
        $cek->bind_param('s', $username);
        $cek->execute();
        $exists = $cek->get_result()->fetch_assoc();
        $cek->close();

        if ($exists) {
            http_response_code(409);
            echo json_encode(['ok' => false, 'message' => 'Username sudah terdaftar. Silakan pilih username lain.']);
            exit;
        }

        $hash = password_hash($password, PASSWORD_DEFAULT);
        $now = date('Y-m-d H:i:s');
        $stmtReg = $conn->prepare("INSERT INTO tbl_pengguna (username, nama_lengkap, password_hash, peran, status_aktivasi, created_at) VALUES (?, ?, ?, 'Petani Jamur', 'pending', ?)");
        $stmtReg->bind_param('ssss', $username, $nama, $hash, $now);
        $ok = $stmtReg->execute();
        $stmtReg->close();

        echo json_encode([
            'ok' => $ok,
            'needs_activation' => true,
            'username' => $username,
            'message' => $ok ? 'Pendaftaran berhasil! Masukkan kode rahasia subscribe untuk mengaktifkan akun.' : 'Gagal mendaftarkan akun.'
        ]);
        break;

    case 'activate':
        $username = trim($input['username'] ?? '');
        $code     = strtoupper(trim($input['code'] ?? ''));
        $expected = defined('SUBSCRIPTION_CODE') ? strtoupper(SUBSCRIPTION_CODE) : 'TANIJAMUR6';

        if ($username === '' || $code === '') {
            http_response_code(400);
            echo json_encode(['ok' => false, 'message' => 'Username dan kode rahasia wajib diisi.']);
            exit;
        }
        if ($code !== $expected) {
            http_response_code(403);
            echo json_encode(['ok' => false, 'message' => 'Kode rahasia salah. Pastikan Anda sudah berlangganan aplikasi Tani Jamur.']);
            exit;
        }

        $stmtAct = @$conn->prepare("UPDATE tbl_pengguna SET status_aktivasi = 'aktif', kode_subscribe = ? WHERE username = ?");
        if (!$stmtAct) {
            http_response_code(500);
            echo json_encode(['ok' => false, 'message' => 'Tabel tbl_pengguna belum dibuat di database hosting.']);
            exit;
        }
        $stmtAct->bind_param('ss', $code, $username);
        $stmtAct->execute();
        $stmtAct->close();

        ensureFotoProfilColumn($conn);
        ensureBlynkTokenColumn($conn);
        ensureHarvestColumns($conn);
        $stmtUser = $conn->prepare("SELECT id_pengguna, username, nama_lengkap, peran, status_aktivasi, alert_suhu_kritis, alert_udara_kering, bahasa, foto_profil, blynk_token, harvest_mode, rack_list FROM tbl_pengguna WHERE username = ? LIMIT 1");
        $stmtUser->bind_param('s', $username);
        $stmtUser->execute();
        $user = $stmtUser->get_result()->fetch_assoc();
        $stmtUser->close();

        if (!$user) {
            http_response_code(404);
            echo json_encode(['ok' => false, 'message' => 'Akun tidak ditemukan.']);
            exit;
        }

        $_SESSION['petani_user'] = $user;
        echo json_encode(['ok' => true, 'user' => $user, 'message' => 'Aktivasi berhasil! Akun Anda sekarang aktif.']);
        break;

    case 'reset_password':
        $username = trim($input['username'] ?? '');
        $code     = strtoupper(trim($input['code'] ?? ''));
        $newPw    = (string)($input['new_password'] ?? '');
        $expected = defined('SUBSCRIPTION_CODE') ? strtoupper(SUBSCRIPTION_CODE) : 'TANIJAMUR6';

        if ($username === '' || $code === '' || $newPw === '') {
            http_response_code(400);
            echo json_encode(['ok' => false, 'message' => 'Username, kode rahasia, dan password baru wajib diisi.']);
            exit;
        }
        if (strlen($newPw) < 6) {
            http_response_code(400);
            echo json_encode(['ok' => false, 'message' => 'Password baru minimal 6 karakter.']);
            exit;
        }
        if ($code !== $expected) {
            http_response_code(403);
            echo json_encode(['ok' => false, 'message' => 'Kode rahasia salah. Reset password ditolak.']);
            exit;
        }

        $cek = @$conn->prepare("SELECT id_pengguna FROM tbl_pengguna WHERE username = ? LIMIT 1");
        if (!$cek) {
            http_response_code(500);
            echo json_encode(['ok' => false, 'message' => 'Tabel tbl_pengguna belum dibuat di database hosting.']);
            exit;
        }
        $cek->bind_param('s', $username);
        $cek->execute();
        $found = $cek->get_result()->fetch_assoc();
        $cek->close();

        if (!$found) {
            http_response_code(404);
            echo json_encode(['ok' => false, 'message' => 'Username tidak ditemukan.']);
            exit;
        }

        $newHash = password_hash($newPw, PASSWORD_DEFAULT);
        $stmtReset = $conn->prepare("UPDATE tbl_pengguna SET password_hash = ?, status_aktivasi = 'aktif' WHERE username = ?");
        $stmtReset->bind_param('ss', $newHash, $username);
        $ok = $stmtReset->execute();
        $stmtReset->close();

        echo json_encode(['ok' => $ok, 'message' => $ok ? 'Password berhasil direset! Silakan login dengan password baru.' : 'Gagal mereset password.']);
        break;

    case 'logout':
        session_destroy();
        echo json_encode(['ok' => true]);
        break;

    case 'status':
        $dev = null;
        if ($resDev = $conn->query("
            SELECT p.*, k.ssid_wifi, k.ip_address, k.rssi_dbm, k.status_koneksi, k.dht_fail_count, k.last_heartbeat,
                   c.suhu_nyala_min, c.suhu_mati_max, c.maks_durasi_dtk, c.jeda_cooldown_dtk, c.interval_kirim_dtk,
                   c.mode_kerja, c.durasi_pilihan, c.lcd_backlight
            FROM tbl_perangkat p
            LEFT JOIN tbl_koneksi_perangkat k ON k.id_perangkat = p.id_perangkat
            LEFT JOIN tbl_konfigurasi_ambang c ON c.id_perangkat = p.id_perangkat
            WHERE p.device_uid = '" . $conn->real_escape_string(DEFAULT_DEVICE_UID) . "'
            LIMIT 1
        ")) {
            $dev = $resDev->fetch_assoc();
        }

        ensureHarvestColumns($conn);
        ensureBlynkTokenColumn($conn);
        ensureSensorTokenColumn($conn);
        $reqUser = trim($_GET['username'] ?? $input['username'] ?? ($_SESSION['petani_user']['username'] ?? ''));

        // Ambil Auth Token Blynk milik akun ini — akun tanpa token TIDAK BOLEH melihat data suhu akun lain!
        $userToken = '';
        if ($reqUser !== '' && ($stmtTok = @$conn->prepare("SELECT blynk_token FROM tbl_pengguna WHERE username = ? LIMIT 1"))) {
            $stmtTok->bind_param('s', $reqUser);
            $stmtTok->execute();
            if ($tokRow = $stmtTok->get_result()->fetch_assoc()) {
                $userToken = trim((string)($tokRow['blynk_token'] ?? ''));
            }
            $stmtTok->close();
        }
        $hasLinkedToken = ($userToken !== '');
        $isDefaultToken = ($hasLinkedToken && defined('BLYNK_AUTH_TOKEN') && BLYNK_AUTH_TOKEN !== '' && $userToken === BLYNK_AUTH_TOKEN);

        $latest = null;
        $history = [];
        $pumpLogs = [];

        if ($hasLinkedToken) {
            if ($isDefaultToken) {
                $sqlLatest = "SELECT suhu_celsius, kelembaban_rh, status_suhu, status_pompa, DATE_FORMAT(waktu_masuk, '%H:%i:%s') AS jam_wib, waktu_masuk FROM tbl_data_suhu WHERE (blynk_token = ? OR blynk_token IS NULL OR blynk_token = '') ORDER BY id_data DESC LIMIT 1";
                $sqlHist   = "SELECT suhu_celsius, kelembaban_rh, status_pompa, DATE_FORMAT(waktu_masuk, '%H:%i:%s') AS jam_wib, waktu_masuk FROM tbl_data_suhu WHERE (blynk_token = ? OR blynk_token IS NULL OR blynk_token = '') ORDER BY id_data DESC LIMIT 20";
            } else {
                $sqlLatest = "SELECT suhu_celsius, kelembaban_rh, status_suhu, status_pompa, DATE_FORMAT(waktu_masuk, '%H:%i:%s') AS jam_wib, waktu_masuk FROM tbl_data_suhu WHERE blynk_token = ? ORDER BY id_data DESC LIMIT 1";
                $sqlHist   = "SELECT suhu_celsius, kelembaban_rh, status_pompa, DATE_FORMAT(waktu_masuk, '%H:%i:%s') AS jam_wib, waktu_masuk FROM tbl_data_suhu WHERE blynk_token = ? ORDER BY id_data DESC LIMIT 20";
            }

            if ($stmtL = @$conn->prepare($sqlLatest)) {
                $stmtL->bind_param('s', $userToken);
                $stmtL->execute();
                $latest = $stmtL->get_result()->fetch_assoc() ?: null;
                $stmtL->close();
            }

            if ($stmtHist = @$conn->prepare($sqlHist)) {
                $stmtHist->bind_param('s', $userToken);
                $stmtHist->execute();
                $historyRes = $stmtHist->get_result();
                while ($row = $historyRes->fetch_assoc()) {
                    $history[] = $row;
                }
                $stmtHist->close();
            }

            // Fallback otomatis: jika pakai tabel lama tbl_sensor_jamur di phpMyAdmin
            if (empty($history)) {
                $sqlLeg = $isDefaultToken
                    ? "SELECT suhu AS suhu_celsius, kelembaban AS kelembaban_rh, status_pompa, DATE_FORMAT(waktu, '%H:%i:%s') AS jam_wib, waktu AS waktu_masuk FROM tbl_sensor_jamur WHERE (blynk_token = ? OR blynk_token IS NULL OR blynk_token = '') ORDER BY id DESC LIMIT 20"
                    : "SELECT suhu AS suhu_celsius, kelembaban AS kelembaban_rh, status_pompa, DATE_FORMAT(waktu, '%H:%i:%s') AS jam_wib, waktu AS waktu_masuk FROM tbl_sensor_jamur WHERE blynk_token = ? ORDER BY id DESC LIMIT 20";
                if ($stmtLeg = @$conn->prepare($sqlLeg)) {
                    $stmtLeg->bind_param('s', $userToken);
                    $stmtLeg->execute();
                    $legacyRes = $stmtLeg->get_result();
                    while ($row = $legacyRes->fetch_assoc()) {
                        $history[] = $row;
                    }
                    $stmtLeg->close();
                    if (!empty($history)) {
                        $latest = $history[0];
                    }
                }
            }

            if ($isDefaultToken && ($pumpLogRes = @$conn->query("
                SELECT status_relay, durasi_semprot_dtk, alasan_aksi, DATE_FORMAT(waktu_mulai, '%H:%i:%s') AS jam_mulai, waktu_mulai
                FROM tbl_log_aktuator_pompa
                ORDER BY id_log_pompa DESC
                LIMIT 15
            "))) {
                while ($row = $pumpLogRes->fetch_assoc()) {
                    $pumpLogs[] = $row;
                }
            }
        }

        $harvests = [];
        if ($reqUser !== '' && ($stmtH = @$conn->prepare("
            SELECT id_panen, username, id_siklus, tanggal, berat_kg, kualitas, mode_catat, detail_rak, catatan, waktu_input
            FROM tbl_panen_harian
            WHERE username = ?
            ORDER BY id_panen DESC
            LIMIT 100
        "))) {
            $stmtH->bind_param('s', $reqUser);
            $stmtH->execute();
            $hRes = $stmtH->get_result();
            while ($row = $hRes->fetch_assoc()) {
                $harvests[] = $row;
            }
            $stmtH->close();
        }

        $batches = [];
        $activeBatch = null;
        if ($reqUser !== '' && ($stmtB = @$conn->prepare("
            SELECT id_siklus, username, nama_batch, tanggal_tanam, jumlah_baglog, mode_catat, rack_list, status, created_at
            FROM tbl_siklus_tanam
            WHERE username = ?
            ORDER BY (status = 'aktif') DESC, id_siklus DESC
            LIMIT 30
        "))) {
            $stmtB->bind_param('s', $reqUser);
            $stmtB->execute();
            $bRes = $stmtB->get_result();
            while ($bRow = $bRes->fetch_assoc()) {
                $bRow['mode_catat'] = ($bRow['mode_catat'] === 'rak') ? 'rak' : 'total';
                $bRow['rack_list'] = normalizeRackList($bRow['rack_list']);
                $batches[] = $bRow;
                if ($activeBatch === null && ($bRow['status'] ?? '') === 'aktif') {
                    $activeBatch = $bRow;
                }
            }
            $stmtB->close();
        }

        $harvestSettings = ['harvest_mode' => 'total', 'rack_list' => ['Rak 1', 'Rak 2', 'Rak 3', 'Rak 4']];
        if ($activeBatch !== null) {
            $harvestSettings['harvest_mode'] = $activeBatch['mode_catat'];
            $harvestSettings['rack_list'] = $activeBatch['rack_list'];
        } elseif ($reqUser !== '' && ($stmtHS = @$conn->prepare("SELECT harvest_mode, rack_list FROM tbl_pengguna WHERE username = ? LIMIT 1"))) {
            $stmtHS->bind_param('s', $reqUser);
            $stmtHS->execute();
            if ($hsRow = $stmtHS->get_result()->fetch_assoc()) {
                $harvestSettings['harvest_mode'] = ($hsRow['harvest_mode'] === 'rak') ? 'rak' : 'total';
                $harvestSettings['rack_list'] = normalizeRackList($hsRow['rack_list']);
            }
            $stmtHS->close();
        }

        $intervalKirimDtk = getIntervalKirim($conn);

        echo json_encode([
            'ok' => true,
            'device' => $dev,
            'device_linked' => $hasLinkedToken,
            'interval_kirim_dtk' => $intervalKirimDtk,
            'telemetry' => $latest,
            'history' => $history,
            'pump_logs' => $pumpLogs,
            'harvests' => $harvests,
            'batches' => $batches,
            'active_batch' => $activeBatch,
            'harvest_settings' => $harvestSettings,
            'user' => $_SESSION['petani_user'] ?? null
        ]);
        break;

    case 'get_interval':
        echo json_encode([
            'ok' => true,
            'interval_kirim_dtk' => getIntervalKirim($conn)
        ]);
        break;

    case 'save_harvest':
        ensureHarvestColumns($conn);
        $username  = trim($input['username'] ?? ($_SESSION['petani_user']['username'] ?? ''));
        $tanggal   = trim($input['tanggal'] ?? date('d M Y'));
        $beratKg   = floatval($input['berat_kg'] ?? 0);
        $kualitas  = trim($input['kualitas'] ?? 'Standar');
        $catatan   = trim($input['catatan'] ?? '-');
        $modeCatat = (($input['mode_catat'] ?? 'total') === 'rak') ? 'rak' : 'total';
        $detailRak = null;
        if (isset($input['detail_rak']) && $input['detail_rak'] !== null && $input['detail_rak'] !== '') {
            $detailRak = is_string($input['detail_rak']) ? $input['detail_rak'] : json_encode($input['detail_rak']);
        }
        $idSiklus = isset($input['id_siklus']) && intval($input['id_siklus']) > 0 ? intval($input['id_siklus']) : null;
        if ($idSiklus !== null && $username !== '' && ($stLock = @$conn->prepare("SELECT mode_catat FROM tbl_siklus_tanam WHERE id_siklus = ? AND username = ? LIMIT 1"))) {
            $stLock->bind_param('is', $idSiklus, $username);
            $stLock->execute();
            if ($lockRow = $stLock->get_result()->fetch_assoc()) {
                $modeCatat = ($lockRow['mode_catat'] === 'rak') ? 'rak' : 'total';
                if ($modeCatat === 'total') $detailRak = null;
            }
            $stLock->close();
        }
        $now      = date('Y-m-d H:i:s');

        if ($username === '') {
            http_response_code(400);
            echo json_encode(['ok' => false, 'message' => 'Username akun wajib disertakan.']);
            exit;
        }
        if ($beratKg <= 0) {
            http_response_code(400);
            echo json_encode(['ok' => false, 'message' => 'Berat panen (kg) harus lebih dari 0.']);
            exit;
        }

        // Batasi input panen: maksimal 1 data per hari per akun (privat per username)
        $todayIso = date('Y-m-d');
        if ($cek = @$conn->prepare("SELECT id_panen FROM tbl_panen_harian WHERE username = ? AND (tanggal = ? OR DATE(waktu_input) = ?) LIMIT 1")) {
            $cek->bind_param('sss', $username, $tanggal, $todayIso);
            $cek->execute();
            $dup = $cek->get_result()->fetch_assoc();
            $cek->close();
            if ($dup) {
                http_response_code(409);
                echo json_encode([
                    'ok' => false,
                    'duplicate' => true,
                    'message' => 'Input panen hari ini sudah ada. Gunakan tombol Edit pada Database Panen.'
                ]);
                exit;
            }
        }

        $stmt = $conn->prepare("
            INSERT INTO tbl_panen_harian (username, id_siklus, tanggal, berat_kg, kualitas, mode_catat, detail_rak, catatan, waktu_input)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        ");
        if (!$stmt) {
            http_response_code(500);
            echo json_encode(['ok' => false, 'message' => 'Tabel tbl_panen_harian belum dibuat di database.']);
            exit;
        }
        $stmt->bind_param('sisdsssss', $username, $idSiklus, $tanggal, $beratKg, $kualitas, $modeCatat, $detailRak, $catatan, $now);
        $ok = $stmt->execute();
        $insertId = $stmt->insert_id;
        $stmt->close();

        echo json_encode([
            'ok' => $ok,
            'id_panen' => $insertId,
            'message' => $ok ? 'Data panen berhasil disimpan ke hosting.' : 'Gagal menyimpan data panen.'
        ]);
        break;

    case 'update_harvest':
        ensureHarvestColumns($conn);
        $idPanen   = intval($input['id_panen'] ?? 0);
        $username  = trim($input['username'] ?? ($_SESSION['petani_user']['username'] ?? ''));
        $beratKg   = floatval($input['berat_kg'] ?? 0);
        $catatan   = trim($input['catatan'] ?? '-');
        if ($catatan === '') $catatan = '-';
        $hasDetail = array_key_exists('detail_rak', $input);
        $detailRak = null;
        if ($hasDetail && $input['detail_rak'] !== null && $input['detail_rak'] !== '') {
            $detailRak = is_string($input['detail_rak']) ? $input['detail_rak'] : json_encode($input['detail_rak']);
        }
        $modeCatat = (($input['mode_catat'] ?? 'total') === 'rak') ? 'rak' : 'total';

        if ($idPanen <= 0 || $username === '') {
            http_response_code(400);
            echo json_encode(['ok' => false, 'message' => 'ID panen atau username tidak valid.']);
            exit;
        }
        if ($beratKg <= 0) {
            http_response_code(400);
            echo json_encode(['ok' => false, 'message' => 'Berat panen (kg) harus lebih dari 0.']);
            exit;
        }

        if ($hasDetail) {
            $stmt = @$conn->prepare("UPDATE tbl_panen_harian SET berat_kg = ?, catatan = ?, mode_catat = ?, detail_rak = ? WHERE id_panen = ? AND username = ?");
            if (!$stmt) {
                http_response_code(500);
                echo json_encode(['ok' => false, 'message' => 'Gagal menyiapkan query update panen.']);
                exit;
            }
            $stmt->bind_param('dsssis', $beratKg, $catatan, $modeCatat, $detailRak, $idPanen, $username);
        } else {
            $stmt = @$conn->prepare("UPDATE tbl_panen_harian SET berat_kg = ?, catatan = ? WHERE id_panen = ? AND username = ?");
            if (!$stmt) {
                http_response_code(500);
                echo json_encode(['ok' => false, 'message' => 'Gagal menyiapkan query update panen.']);
                exit;
            }
            $stmt->bind_param('dsis', $beratKg, $catatan, $idPanen, $username);
        }
        $ok = $stmt->execute();
        $stmt->close();

        echo json_encode([
            'ok' => $ok,
            'message' => $ok ? 'Data panen berhasil diperbarui.' : 'Gagal memperbarui data panen.'
        ]);
        break;

    case 'delete_harvest':
        $idPanen  = intval($input['id_panen'] ?? 0);
        $username = trim($input['username'] ?? ($_SESSION['petani_user']['username'] ?? ''));
        if ($idPanen <= 0 || $username === '') {
            http_response_code(400);
            echo json_encode(['ok' => false, 'message' => 'ID panen atau username tidak valid.']);
            exit;
        }

        $stmt = @$conn->prepare("DELETE FROM tbl_panen_harian WHERE id_panen = ? AND username = ?");
        if (!$stmt) {
            http_response_code(500);
            echo json_encode(['ok' => false, 'message' => 'Gagal menyiapkan query hapus panen.']);
            exit;
        }
        $stmt->bind_param('is', $idPanen, $username);
        $ok = $stmt->execute();
        $stmt->close();

        echo json_encode([
            'ok' => $ok,
            'message' => $ok ? 'Data panen berhasil dihapus.' : 'Gagal menghapus data panen.'
        ]);
        break;

    case 'save_harvest_settings':
        ensureHarvestColumns($conn);
        $username  = trim($input['username'] ?? ($_SESSION['petani_user']['username'] ?? ''));
        $mode      = (($input['harvest_mode'] ?? 'total') === 'rak') ? 'rak' : 'total';
        $racks     = normalizeRackList($input['rack_list'] ?? null);
        $racksJson = json_encode($racks);

        if ($username === '') {
            http_response_code(400);
            echo json_encode(['ok' => false, 'message' => 'Username wajib diisi.']);
            exit;
        }

        // Cek apakah periode aktif sudah memiliki data panen (jika iya, kunci mode & jumlah rak!)
        $activeRow = null;
        $activeCount = 0;
        if ($stAct = @$conn->prepare("SELECT id_siklus, mode_catat, rack_list FROM tbl_siklus_tanam WHERE username = ? AND status = 'aktif' ORDER BY id_siklus DESC LIMIT 1")) {
            $stAct->bind_param('s', $username);
            $stAct->execute();
            $activeRow = $stAct->get_result()->fetch_assoc();
            $stAct->close();
        }
        if ($activeRow) {
            $sid = intval($activeRow['id_siklus']);
            if ($stCnt = @$conn->prepare("SELECT COUNT(*) AS jml FROM tbl_panen_harian WHERE id_siklus = ? AND username = ?")) {
                $stCnt->bind_param('is', $sid, $username);
                $stCnt->execute();
                if ($cr = $stCnt->get_result()->fetch_assoc()) $activeCount = intval($cr['jml']);
                $stCnt->close();
            }
            if ($activeCount > 0) {
                // Kembalikan mode yang terkunci agar tidak terjadi campuran data
                echo json_encode([
                    'ok' => true,
                    'locked' => true,
                    'harvest_mode' => ($activeRow['mode_catat'] === 'rak') ? 'rak' : 'total',
                    'rack_list' => normalizeRackList($activeRow['rack_list']),
                    'message' => 'Mode terkunci karena periode aktif sudah memiliki catatan panen.'
                ]);
                break;
            }
            if ($stUpB = @$conn->prepare("UPDATE tbl_siklus_tanam SET mode_catat = ?, rack_list = ? WHERE id_siklus = ? AND username = ?")) {
                $stUpB->bind_param('ssis', $mode, $racksJson, $sid, $username);
                $stUpB->execute();
                $stUpB->close();
            }
        }

        $stmt = @$conn->prepare("UPDATE tbl_pengguna SET harvest_mode = ?, rack_list = ? WHERE username = ?");
        if (!$stmt) {
            http_response_code(500);
            echo json_encode(['ok' => false, 'message' => 'Gagal menyimpan pengaturan panen.']);
            exit;
        }
        $stmt->bind_param('sss', $mode, $racksJson, $username);
        $ok = $stmt->execute();
        $stmt->close();

        echo json_encode([
            'ok' => $ok,
            'harvest_mode' => $mode,
            'rack_list' => $racks,
            'message' => $ok ? 'Pengaturan panen tersimpan.' : 'Gagal menyimpan pengaturan panen.'
        ]);
        break;

    case 'save_batch':
        ensureHarvestColumns($conn);
        $username     = trim($input['username'] ?? ($_SESSION['petani_user']['username'] ?? ''));
        $idSiklus     = intval($input['id_siklus'] ?? 0);
        $isNew        = !empty($input['is_new']);
        $namaBatch    = trim($input['nama_batch'] ?? '');
        $tanggalTanam = trim($input['tanggal_tanam'] ?? date('Y-m-d'));
        $jumlahBaglog = max(0, intval($input['jumlah_baglog'] ?? 0));
        $modeCatat    = (($input['mode_catat'] ?? 'total') === 'rak') ? 'rak' : 'total';
        $racks        = normalizeRackList($input['rack_list'] ?? null);
        $racksJson    = json_encode($racks);

        if ($username === '' || $namaBatch === '' || !preg_match('/^\d{4}-\d{2}-\d{2}$/', $tanggalTanam)) {
            http_response_code(400);
            echo json_encode(['ok' => false, 'message' => 'Nama periode dan tanggal tanam (YYYY-MM-DD) wajib valid.']);
            exit;
        }

        if (!$isNew && $idSiklus > 0) {
            $cnt = 0;
            if ($stCnt = @$conn->prepare("SELECT COUNT(*) AS jml FROM tbl_panen_harian WHERE id_siklus = ? AND username = ?")) {
                $stCnt->bind_param('is', $idSiklus, $username);
                $stCnt->execute();
                if ($cr = $stCnt->get_result()->fetch_assoc()) $cnt = intval($cr['jml']);
                $stCnt->close();
            }
            if ($cnt > 0) {
                $stmt = $conn->prepare("UPDATE tbl_siklus_tanam SET nama_batch = ?, tanggal_tanam = ?, jumlah_baglog = ? WHERE id_siklus = ? AND username = ?");
                $stmt->bind_param('ssiis', $namaBatch, $tanggalTanam, $jumlahBaglog, $idSiklus, $username);
            } else {
                $stmt = $conn->prepare("UPDATE tbl_siklus_tanam SET nama_batch = ?, tanggal_tanam = ?, jumlah_baglog = ?, mode_catat = ?, rack_list = ? WHERE id_siklus = ? AND username = ?");
                $stmt->bind_param('ssissis', $namaBatch, $tanggalTanam, $jumlahBaglog, $modeCatat, $racksJson, $idSiklus, $username);
                if ($stU = @$conn->prepare("UPDATE tbl_pengguna SET harvest_mode = ?, rack_list = ? WHERE username = ?")) {
                    $stU->bind_param('sss', $modeCatat, $racksJson, $username);
                    $stU->execute();
                    $stU->close();
                }
            }
            $ok = $stmt->execute();
            $stmt->close();
            echo json_encode(['ok' => $ok, 'id_siklus' => $idSiklus, 'locked' => ($cnt > 0), 'message' => 'Periode tanam diperbarui.']);
            break;
        }

        // Arsipkan periode aktif sebelumnya lalu buat periode baru dengan mode tetap
        if ($stmtOld = @$conn->prepare("UPDATE tbl_siklus_tanam SET status = 'selesai' WHERE username = ? AND status = 'aktif'")) {
            $stmtOld->bind_param('s', $username);
            $stmtOld->execute();
            $stmtOld->close();
        }
        $now = date('Y-m-d H:i:s');
        $stmt = $conn->prepare("INSERT INTO tbl_siklus_tanam (username, nama_batch, tanggal_tanam, jumlah_baglog, mode_catat, rack_list, status, created_at) VALUES (?, ?, ?, ?, ?, ?, 'aktif', ?)");
        $stmt->bind_param('sssisss', $username, $namaBatch, $tanggalTanam, $jumlahBaglog, $modeCatat, $racksJson, $now);
        $ok = $stmt->execute();
        $newId = $stmt->insert_id;
        $stmt->close();

        if ($stU = @$conn->prepare("UPDATE tbl_pengguna SET harvest_mode = ?, rack_list = ? WHERE username = ?")) {
            $stU->bind_param('sss', $modeCatat, $racksJson, $username);
            $stU->execute();
            $stU->close();
        }

        echo json_encode([
            'ok' => $ok,
            'id_siklus' => $newId,
            'message' => $ok ? 'Periode tanam baru dimulai!' : 'Gagal membuat periode tanam.'
        ]);
        break;

    case 'delete_batch':
        ensureHarvestColumns($conn);
        $username = trim($input['username'] ?? ($_SESSION['petani_user']['username'] ?? ''));
        $idSiklus = intval($input['id_siklus'] ?? 0);
        if ($username === '' || $idSiklus <= 0) {
            http_response_code(400);
            echo json_encode(['ok' => false, 'message' => 'Data batch tidak valid.']);
            exit;
        }
        if ($uStmt = @$conn->prepare("UPDATE tbl_panen_harian SET id_siklus = NULL WHERE id_siklus = ? AND username = ?")) {
            $uStmt->bind_param('is', $idSiklus, $username);
            $uStmt->execute();
            $uStmt->close();
        }
        $stmt = $conn->prepare("DELETE FROM tbl_siklus_tanam WHERE id_siklus = ? AND username = ?");
        $stmt->bind_param('is', $idSiklus, $username);
        $ok = $stmt->execute();
        $stmt->close();
        echo json_encode(['ok' => $ok, 'message' => $ok ? 'Batch dihapus.' : 'Gagal menghapus batch.']);
        break;

    case 'get_harvests':
        $reqUser = trim($_GET['username'] ?? $input['username'] ?? ($_SESSION['petani_user']['username'] ?? ''));
        $harvests = [];
        if ($reqUser !== '' && ($stmtH = @$conn->prepare("
            SELECT id_panen, username, tanggal, berat_kg, kualitas, catatan, waktu_input
            FROM tbl_panen_harian
            WHERE username = ?
            ORDER BY id_panen DESC
            LIMIT 100
        "))) {
            $stmtH->bind_param('s', $reqUser);
            $stmtH->execute();
            $hRes = $stmtH->get_result();
            while ($row = $hRes->fetch_assoc()) {
                $harvests[] = $row;
            }
            $stmtH->close();
        }
        echo json_encode(['ok' => true, 'harvests' => $harvests]);
        break;

    case 'update_config':
        if (isset($input['interval_kirim_dtk']) && !isset($input['suhu_nyala_min'])) {
            $intVal = intval($input['interval_kirim_dtk']);
            if ($intVal < 10 || $intVal > 3600) {
                http_response_code(400);
                echo json_encode(['ok' => false, 'message' => 'Interval kirim harus antara 10–3600 detik.']);
                exit;
            }
            $okInt = saveIntervalKirim($conn, $intVal);
            echo json_encode([
                'ok' => $okInt,
                'interval_kirim_dtk' => $intVal,
                'message' => $okInt ? 'Interval kirim ESP32 berhasil diperbarui.' : 'Gagal menyimpan interval kirim.'
            ]);
            break;
        }

        $suhuOn   = floatval($input['suhu_nyala_min'] ?? 28.0);
        $suhuOff  = floatval($input['suhu_mati_max'] ?? 26.0);
        $maksDur  = intval($input['maks_durasi_dtk'] ?? 60);
        $mode     = ($input['mode_kerja'] ?? 'Auto') === 'Manual' ? 'Manual' : 'Auto';
        $durasi   = trim($input['durasi_pilihan'] ?? 'Auto');
        $lcdOn    = isset($input['lcd_backlight']) ? intval($input['lcd_backlight']) : 1;

        if ($suhuOff >= $suhuOn) {
            http_response_code(400);
            echo json_encode(['ok' => false, 'message' => 'Batas Suhu OFF harus lebih rendah dari Batas Suhu ON (Histeresis).']);
            exit;
        }

        $okInt = true;
        if (isset($input['interval_kirim_dtk'])) {
            $okInt = saveIntervalKirim($conn, intval($input['interval_kirim_dtk']));
        }

        $now = date('Y-m-d H:i:s');
        $ok = false;
        if ($stmt = @$conn->prepare("
            UPDATE tbl_konfigurasi_ambang
            SET suhu_nyala_min = ?, suhu_mati_max = ?, maks_durasi_dtk = ?, mode_kerja = ?, durasi_pilihan = ?, lcd_backlight = ?, updated_at = ?
            WHERE id_perangkat = 1
        ")) {
            $stmt->bind_param('ddissis', $suhuOn, $suhuOff, $maksDur, $mode, $durasi, $lcdOn, $now);
            $ok = $stmt->execute();
            $stmt->close();
        }

        echo json_encode(['ok' => ($ok || $okInt), 'message' => 'Konfigurasi berhasil disimpan & siap disinkronkan ke ESP32.']);
        break;

    case 'control_pump':
        $state = intval($input['state'] ?? 0) === 1 ? 1 : 0;
        $alasan = trim($input['alasan'] ?? 'MANUAL');
        $now = date('Y-m-d H:i:s');

        $statusRelay = $state === 1 ? 'ON_LOW' : 'OFF_HIGH';
        $statusPompaStr = $state === 1 ? 'MENYEMPROT (220V)' : 'STANDBY (OFF)';

        // Catat log aktuator (jika tabel tersedia)
        if ($stmtLog = @$conn->prepare("INSERT INTO tbl_log_aktuator_pompa (id_perangkat, status_relay, durasi_semprot_dtk, alasan_aksi, waktu_mulai) VALUES (1, ?, ?, ?, ?)")) {
            $dur = $state === 1 ? 60 : 0;
            $alasanEnum = in_array($alasan, ['SUHU_PANAS', 'SUHU_AMAN', 'MAX_DURASI', 'COOLDOWN', 'MANUAL', 'UJI_5_DTK'], true) ? $alasan : 'MANUAL';
            $stmtLog->bind_param('siss', $statusRelay, $dur, $alasanEnum, $now);
            $stmtLog->execute();
            $stmtLog->close();
        }

        // Update status terakhir di tabel telemetri agar UI langsung tersinkron
        $lastTel = null;
        if ($resLast = @$conn->query("SELECT suhu_celsius, kelembaban_rh, status_suhu FROM tbl_data_suhu ORDER BY id_data DESC LIMIT 1")) {
            $lastTel = $resLast->fetch_assoc();
        }
        if ($lastTel) {
            $suhuCur = floatval($lastTel['suhu_celsius'] ?? 26.40);
            $humCur  = floatval($lastTel['kelembaban_rh'] ?? 84.20);
            $stSuhu  = $lastTel['status_suhu'] ?? 'OPTIMAL';
            if ($stmtTel = @$conn->prepare("INSERT INTO tbl_data_suhu (id_perangkat, suhu_celsius, kelembaban_rh, status_suhu, status_pompa, waktu_masuk) VALUES (1, ?, ?, ?, ?, ?)")) {
                $stmtTel->bind_param('ddsss', $suhuCur, $humCur, $stSuhu, $statusPompaStr, $now);
                $stmtTel->execute();
                $stmtTel->close();
            }
        } elseif ($resLegacyLast = @$conn->query("SELECT suhu, kelembaban FROM tbl_sensor_jamur ORDER BY id DESC LIMIT 1")) {
            $legacyRow = $resLegacyLast->fetch_assoc();
            if ($legacyRow && ($stmtLeg = @$conn->prepare("INSERT INTO tbl_sensor_jamur (suhu, kelembaban, status_pompa, waktu) VALUES (?, ?, ?, ?)"))) {
                $suhuCur = floatval($legacyRow['suhu']);
                $humCur  = floatval($legacyRow['kelembaban']);
                $stmtLeg->bind_param('ddss', $suhuCur, $humCur, $statusPompaStr, $now);
                $stmtLeg->execute();
                $stmtLeg->close();
            }
        }

        $blynkSynced = sendBlynkUpdate('v4', $state);

        echo json_encode([
            'ok' => true,
            'pump_state' => $state,
            'status_pompa' => $statusPompaStr,
            'blynk_synced' => $blynkSynced
        ]);
        break;

    case 'update_account':
        ensureFotoProfilColumn($conn);
        ensureBlynkTokenColumn($conn);
        $username = trim($input['username'] ?? 'petani_jamur_klp6');
        $nama     = trim($input['nama_lengkap'] ?? 'Petani Jamur Klp 6');
        $alertSuhu = intval($input['alert_suhu_kritis'] ?? 1);
        $alertKering = intval($input['alert_udara_kering'] ?? 1);
        $bahasa = trim($input['bahasa'] ?? 'Indonesia');

        $hasFoto = array_key_exists('foto_profil', $input);
        $hasToken = array_key_exists('blynk_token', $input);
        $fotoVal = ($hasFoto && $input['foto_profil'] !== null && $input['foto_profil'] !== '') ? (string)$input['foto_profil'] : null;
        $tokenVal = ($hasToken && $input['blynk_token'] !== null && trim((string)$input['blynk_token']) !== '') ? trim((string)$input['blynk_token']) : null;

        if ($hasFoto && $hasToken) {
            $stmt = $conn->prepare("UPDATE tbl_pengguna SET nama_lengkap = ?, alert_suhu_kritis = ?, alert_udara_kering = ?, bahasa = ?, foto_profil = ?, blynk_token = ? WHERE username = ?");
            $stmt->bind_param('siissss', $nama, $alertSuhu, $alertKering, $bahasa, $fotoVal, $tokenVal, $username);
        } elseif ($hasFoto) {
            $stmt = $conn->prepare("UPDATE tbl_pengguna SET nama_lengkap = ?, alert_suhu_kritis = ?, alert_udara_kering = ?, bahasa = ?, foto_profil = ? WHERE username = ?");
            $stmt->bind_param('siisss', $nama, $alertSuhu, $alertKering, $bahasa, $fotoVal, $username);
        } elseif ($hasToken) {
            $stmt = $conn->prepare("UPDATE tbl_pengguna SET nama_lengkap = ?, alert_suhu_kritis = ?, alert_udara_kering = ?, bahasa = ?, blynk_token = ? WHERE username = ?");
            $stmt->bind_param('siisss', $nama, $alertSuhu, $alertKering, $bahasa, $tokenVal, $username);
        } else {
            $stmt = $conn->prepare("UPDATE tbl_pengguna SET nama_lengkap = ?, alert_suhu_kritis = ?, alert_udara_kering = ?, bahasa = ? WHERE username = ?");
            $stmt->bind_param('siiss', $nama, $alertSuhu, $alertKering, $bahasa, $username);
        }
        $ok = $stmt->execute();
        $stmt->close();

        if (!empty($input['new_password'])) {
            $newHash = password_hash((string)$input['new_password'], PASSWORD_DEFAULT);
            $stmtPw = $conn->prepare("UPDATE tbl_pengguna SET password_hash = ? WHERE username = ?");
            $stmtPw->bind_param('ss', $newHash, $username);
            $stmtPw->execute();
            $stmtPw->close();
        }

        echo json_encode(['ok' => $ok, 'message' => 'Pengaturan akun petani berhasil diperbarui.']);
        break;

    default:
        http_response_code(400);
        echo json_encode(['ok' => false, 'message' => 'Aksi API tidak dikenal.']);
        break;
}

$conn->close();

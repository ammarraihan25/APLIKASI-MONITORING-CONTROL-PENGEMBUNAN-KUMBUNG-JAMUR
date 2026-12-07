<?php
/**
 * REST API Aplikasi Pengontrol Kumbung Jamur
 * Melayani data real-time, kontrol pompa V4, konfigurasi ambang suhu,
 * diagnostik, akun petani, serta input & riwayat panen harian.
 */

header('Content-Type: application/json; charset=utf-8');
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

switch ($action) {
    case 'login':
        $username = trim($input['username'] ?? '');
        $password = (string)($input['password'] ?? '');

        if ($username === '' || $password === '') {
            http_response_code(400);
            echo json_encode(['ok' => false, 'message' => 'Username dan password wajib diisi.']);
            exit;
        }

        $stmt = $conn->prepare("SELECT id_pengguna, username, nama_lengkap, password_hash, peran, alert_suhu_kritis, alert_udara_kering, bahasa FROM tbl_pengguna WHERE username = ? LIMIT 1");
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

        unset($user['password_hash']);
        $_SESSION['petani_user'] = $user;

        echo json_encode(['ok' => true, 'user' => $user]);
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

        $latest = null;
        if ($resLatest = $conn->query("
            SELECT suhu_celsius, kelembaban_rh, status_suhu, status_pompa, DATE_FORMAT(waktu_masuk, '%H:%i:%s') AS jam_wib, waktu_masuk
            FROM tbl_data_suhu
            ORDER BY id_data DESC
            LIMIT 1
        ")) {
            $latest = $resLatest->fetch_assoc();
        }

        $history = [];
        if ($historyRes = $conn->query("
            SELECT suhu_celsius, kelembaban_rh, status_pompa, DATE_FORMAT(waktu_masuk, '%H:%i:%s') AS jam_wib, waktu_masuk
            FROM tbl_data_suhu
            ORDER BY id_data DESC
            LIMIT 20
        ")) {
            while ($row = $historyRes->fetch_assoc()) {
                $history[] = $row;
            }
        }

        // Fallback otomatis: jika pakai tabel lama tbl_sensor_jamur di phpMyAdmin
        if (empty($history)) {
            if ($legacyRes = $conn->query("
                SELECT suhu AS suhu_celsius, kelembaban AS kelembaban_rh, status_pompa, DATE_FORMAT(waktu, '%H:%i:%s') AS jam_wib, waktu AS waktu_masuk
                FROM tbl_sensor_jamur
                ORDER BY id DESC
                LIMIT 20
            ")) {
                while ($row = $legacyRes->fetch_assoc()) {
                    $history[] = $row;
                }
                if (!empty($history)) {
                    $latest = $history[0];
                }
            }
        }

        $pumpLogs = [];
        if ($pumpLogRes = $conn->query("
            SELECT status_relay, durasi_semprot_dtk, alasan_aksi, DATE_FORMAT(waktu_mulai, '%H:%i:%s') AS jam_mulai, waktu_mulai
            FROM tbl_log_aktuator_pompa
            ORDER BY id_log_pompa DESC
            LIMIT 15
        ")) {
            while ($row = $pumpLogRes->fetch_assoc()) {
                $pumpLogs[] = $row;
            }
        }

        $harvests = [];
        if ($harvestRes = @$conn->query("
            SELECT id_panen, username, tanggal, berat_kg, kualitas, catatan, waktu_input
            FROM tbl_panen_harian
            ORDER BY id_panen DESC
            LIMIT 50
        ")) {
            while ($row = $harvestRes->fetch_assoc()) {
                $harvests[] = $row;
            }
        }

        echo json_encode([
            'ok' => true,
            'device' => $dev,
            'telemetry' => $latest ?: [
                'suhu_celsius' => 28.50,
                'kelembaban_rh' => 65.00,
                'status_suhu' => 'PANAS_KRITIS',
                'status_pompa' => 'MENYEMPROT (180 PSI)',
                'jam_wib' => date('H:i:s')
            ],
            'history' => $history,
            'pump_logs' => $pumpLogs,
            'harvests' => $harvests,
            'user' => $_SESSION['petani_user'] ?? null
        ]);
        break;

    case 'save_harvest':
        $username = trim($input['username'] ?? 'petani_jamur_klp6');
        $tanggal  = trim($input['tanggal'] ?? date('d M Y'));
        $beratKg  = floatval($input['berat_kg'] ?? 0);
        $kualitas = trim($input['kualitas'] ?? 'Standar');
        $catatan  = trim($input['catatan'] ?? '-');
        $now      = date('Y-m-d H:i:s');

        if ($beratKg <= 0) {
            http_response_code(400);
            echo json_encode(['ok' => false, 'message' => 'Berat panen (kg) harus lebih dari 0.']);
            exit;
        }

        $stmt = $conn->prepare("
            INSERT INTO tbl_panen_harian (username, tanggal, berat_kg, kualitas, catatan, waktu_input)
            VALUES (?, ?, ?, ?, ?, ?)
        ");
        if (!$stmt) {
            http_response_code(500);
            echo json_encode(['ok' => false, 'message' => 'Tabel tbl_panen_harian belum dibuat di database.']);
            exit;
        }
        $stmt->bind_param('ssdsss', $username, $tanggal, $beratKg, $kualitas, $catatan, $now);
        $ok = $stmt->execute();
        $insertId = $stmt->insert_id;
        $stmt->close();

        echo json_encode([
            'ok' => $ok,
            'id_panen' => $insertId,
            'message' => $ok ? 'Data panen berhasil disimpan ke hosting.' : 'Gagal menyimpan data panen.'
        ]);
        break;

    case 'get_harvests':
        $harvests = [];
        if ($harvestRes = @$conn->query("
            SELECT id_panen, username, tanggal, berat_kg, kualitas, catatan, waktu_input
            FROM tbl_panen_harian
            ORDER BY id_panen DESC
            LIMIT 100
        ")) {
            while ($row = $harvestRes->fetch_assoc()) {
                $harvests[] = $row;
            }
        }
        echo json_encode(['ok' => true, 'harvests' => $harvests]);
        break;

    case 'update_config':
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

        $now = date('Y-m-d H:i:s');
        $stmt = $conn->prepare("
            UPDATE tbl_konfigurasi_ambang
            SET suhu_nyala_min = ?, suhu_mati_max = ?, maks_durasi_dtk = ?, mode_kerja = ?, durasi_pilihan = ?, lcd_backlight = ?, updated_at = ?
            WHERE id_perangkat = 1
        ");
        $stmt->bind_param('ddissis', $suhuOn, $suhuOff, $maksDur, $mode, $durasi, $lcdOn, $now);
        $ok = $stmt->execute();
        $stmt->close();

        echo json_encode(['ok' => $ok, 'message' => 'Konfigurasi berhasil disimpan & siap disinkronkan ke ESP32.']);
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
        $username = trim($input['username'] ?? 'petani_jamur_klp6');
        $nama     = trim($input['nama_lengkap'] ?? 'Petani Jamur Klp 6');
        $alertSuhu = intval($input['alert_suhu_kritis'] ?? 1);
        $alertKering = intval($input['alert_udara_kering'] ?? 1);
        $bahasa = trim($input['bahasa'] ?? 'Indonesia');

        $stmt = $conn->prepare("UPDATE tbl_pengguna SET nama_lengkap = ?, alert_suhu_kritis = ?, alert_udara_kering = ?, bahasa = ? WHERE username = ?");
        $stmt->bind_param('siiss', $nama, $alertSuhu, $alertKering, $bahasa, $username);
        $ok = $stmt->execute();
        $stmt->close();

        if (!empty($input['new_password'])) {
            $newHash = hash('sha256', (string)$input['new_password']);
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

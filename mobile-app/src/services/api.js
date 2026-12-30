/**
 * Service Backend Hybrid:
 * 1. Database Hosting MySQL (api.php): Login, Akun Petani, Data Suhu & Kelembaban, Log 5 Terbaru, & Ambang Suhu
 * 2. Blynk Cloud REST API: Kontrol Manual Pompa (V4) & Status Online Hardware
 */

export const BLYNK_TEMPLATE_ID = 'TMPL68X4Q_iNI';
export const BLYNK_BASE_URL = 'https://blynk.cloud/external/api';
export const HOSTING_API_URL = 'http://kumbungjamurklp6.trpl24ab.com/api.php';

// Auth Token Blynk Cloud default kosong — 1 token per akun petani (diatur di menu Akun)
export const DEFAULT_BLYNK_TOKEN = '';

export async function loginPetani(username, password) {
  try {
    const res = await fetch(`${HOSTING_API_URL}?action=login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password }),
    });
    const data = await res.json();
    if (res.ok && data.ok) {
      return { ok: true, user: data.user, source: 'mysql' };
    }
    if (data && data.needs_activation) {
      return {
        ok: false,
        needs_activation: true,
        username: data.username || username,
        message: data.message || 'Akun belum diaktivasi.',
      };
    }
    return { ok: false, message: (data && data.message) || 'Username atau password salah!' };
  } catch (_) {
    // Fallback offline jika server hosting sedang tidak terjangkau
  }

  if (username === 'petani_jamur_klp6' && password === 'jamurklp6') {
    return {
      ok: true,
      source: 'local',
      user: {
        username: 'petani_jamur_klp6',
        nama_lengkap: 'Petani Jamur Klp 6',
        peran: 'Petani Jamur',
        alert_suhu_kritis: 1,
        alert_udara_kering: 1,
        bahasa: 'Indonesia',
      },
    };
  }
  return { ok: false, message: 'Gagal terhubung ke server atau username/password salah!' };
}

export async function registerPetani({ nama_lengkap, username, password }) {
  try {
    const res = await fetch(`${HOSTING_API_URL}?action=register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ nama_lengkap, username, password }),
    });
    const data = await res.json();
    if (res.ok && data.ok) {
      return {
        ok: true,
        needs_activation: Boolean(data.needs_activation),
        username: data.username || username,
        message: data.message,
      };
    }
    return { ok: false, message: (data && data.message) || 'Gagal mendaftar akun.' };
  } catch (_) {
    return { ok: false, message: 'Tidak dapat terhubung ke server hosting.' };
  }
}

export async function activatePetani({ username, code }) {
  try {
    const res = await fetch(`${HOSTING_API_URL}?action=activate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, code }),
    });
    const data = await res.json();
    if (res.ok && data.ok) {
      return { ok: true, user: data.user, message: data.message };
    }
    return { ok: false, message: (data && data.message) || 'Kode rahasia salah!' };
  } catch (_) {
    return { ok: false, message: 'Tidak dapat terhubung ke server hosting.' };
  }
}

export async function resetPasswordPetani({ username, code, new_password }) {
  try {
    const res = await fetch(`${HOSTING_API_URL}?action=reset_password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, code, new_password }),
    });
    const data = await res.json();
    if (res.ok && data.ok) {
      return { ok: true, message: data.message };
    }
    return { ok: false, message: (data && data.message) || 'Gagal mereset password.' };
  } catch (_) {
    return { ok: false, message: 'Tidak dapat terhubung ke server hosting.' };
  }
}

export async function updateAccountHosting(payload) {
  try {
    const res = await fetch(`${HOSTING_API_URL}?action=update_account`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    return res.ok;
  } catch (_) {
    return false;
  }
}

export async function saveHarvestHosting(payload) {
  try {
    const res = await fetch(`${HOSTING_API_URL}?action=save_harvest`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json().catch(() => ({}));
    return { ok: res.ok && data.ok !== false, status: res.status, data };
  } catch (_) {
    return { ok: false, offline: true, data: {} };
  }
}

export async function updateHarvestHosting(payload) {
  try {
    const res = await fetch(`${HOSTING_API_URL}?action=update_harvest`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json().catch(() => ({}));
    return { ok: res.ok && data.ok !== false, data };
  } catch (_) {
    return { ok: false, offline: true, data: {} };
  }
}

export async function deleteHarvestHosting(idPanen, username) {
  try {
    const res = await fetch(`${HOSTING_API_URL}?action=delete_harvest`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id_panen: idPanen, username }),
    });
    const data = await res.json().catch(() => ({}));
    return { ok: res.ok && data.ok !== false, data };
  } catch (_) {
    return { ok: false, offline: true, data: {} };
  }
}

export async function saveHarvestSettingsHosting(payload) {
  try {
    const res = await fetch(`${HOSTING_API_URL}?action=save_harvest_settings`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json().catch(() => ({}));
    return { ok: res.ok && data.ok !== false, status: res.status, data };
  } catch (_) {
    return { ok: false, offline: true, data: {} };
  }
}

export async function saveBatchHosting(payload) {
  try {
    const res = await fetch(`${HOSTING_API_URL}?action=save_batch`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json().catch(() => ({}));
    return { ok: res.ok && data.ok !== false, status: res.status, data };
  } catch (_) {
    return { ok: false, offline: true, data: {} };
  }
}

export async function deleteBatchHosting(idSiklus, username) {
  try {
    const res = await fetch(`${HOSTING_API_URL}?action=delete_batch`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id_siklus: idSiklus, username }),
    });
    const data = await res.json().catch(() => ({}));
    return { ok: res.ok && data.ok !== false, data };
  } catch (_) {
    return { ok: false, offline: true, data: {} };
  }
}

/**
 * Ambil data Suhu, Kelembaban, Status Pompa, Interval & Riwayat Terbaru langsung dari DB Hosting MySQL
 */
export async function fetchStatusFromHosting(username = '') {
  try {
    const uQuery = username ? `&username=${encodeURIComponent(username)}` : '';
    const res = await fetch(`${HOSTING_API_URL}?action=status${uQuery}`);
    if (!res.ok) return { ok: false };
    const data = await res.json();
    if (data && data.ok) {
      return {
        ok: true,
        device_linked: data.device_linked,
        telemetry: data.telemetry || null,
        history: Array.isArray(data.history) ? data.history : [],
        harvests: Array.isArray(data.harvests) ? data.harvests : [],
        batches: Array.isArray(data.batches) ? data.batches : [],
        active_batch: data.active_batch || null,
        harvest_settings: data.harvest_settings || null,
        device: data.device || null,
        interval_kirim_dtk: data.interval_kirim_dtk !== undefined ? parseInt(data.interval_kirim_dtk, 10) : null,
      };
    }
  } catch (_) {}
  return { ok: false };
}

export async function updateConfigHosting(config) {
  try {
    const res = await fetch(`${HOSTING_API_URL}?action=update_config`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(config),
    });
    return res.ok;
  } catch (_) {
    return false;
  }
}

function isTokenValid(token) {
  return Boolean(token && token !== 'MASUKKAN_BLYNK_AUTH_TOKEN_ANDA' && token.length >= 10);
}

/**
 * Baca status Mode Kerja (V3), Pompa (V4), Batas Suhu (V5-V6), Durasi (V7), & status Online/Offline hardware langsung dari Blynk Cloud
 */
export async function fetchBlynkState(token) {
  if (!isTokenValid(token)) return { ok: false };
  try {
    const [resPins, resConn] = await Promise.all([
      fetch(`${BLYNK_BASE_URL}/get?token=${encodeURIComponent(token)}&v3&v4&v5&v6&v7`),
      fetch(`${BLYNK_BASE_URL}/isHardwareConnected?token=${encodeURIComponent(token)}`),
    ]);
    const data = resPins.ok ? await resPins.json() : null;
    const connText = resConn.ok ? (await resConn.text()).trim().toLowerCase() : '';
    const deviceOnline = connText === 'true' ? true : connText === 'false' ? false : null;

    if (!data && deviceOnline === null) return { ok: false };
    const v5 = data && data.v5 !== undefined ? parseFloat(data.v5) : NaN;
    const v6 = data && data.v6 !== undefined ? parseFloat(data.v6) : NaN;
    const v7 = data && data.v7 !== undefined ? parseInt(data.v7, 10) : NaN;
    return {
      ok: true,
      modeManual: data && data.v3 !== undefined ? Number(data.v3) === 1 : undefined,
      pumpOn: data && data.v4 !== undefined ? Number(data.v4) === 1 : undefined,
      suhuOn: !Number.isNaN(v5) && v5 >= 20 && v5 <= 35 ? v5 : undefined,
      suhuOff: !Number.isNaN(v6) && v6 >= 18 && v6 <= 34 ? v6 : undefined,
      maksDurasi: Number.isFinite(v7) && v7 >= 5 && v7 <= 3600 ? v7 : undefined,
      deviceOnline,
    };
  } catch (_) {
    return { ok: false };
  }
}

/**
 * Ubah Mode Kerja via Blynk Cloud (V3: 0 = Auto, 1 = Manual)
 */
export async function setModeBlynk(token, isManual) {
  if (!isTokenValid(token)) return { ok: false };
  try {
    const res = await fetch(
      `${BLYNK_BASE_URL}/update?token=${encodeURIComponent(token)}&v3=${isManual ? 1 : 0}`
    );
    return { ok: res.ok };
  } catch (_) {
    return { ok: false };
  }
}

/**
 * Kirim perubahan Batas Suhu ON (V5), Suhu OFF (V6), & Maks Durasi (V7) ke ESP32 via Blynk (batch/update!)
 */
export async function syncThresholdsBlynk(token, { suhuOn, suhuOff, maksDurasi }) {
  if (!isTokenValid(token)) return { ok: false };
  try {
    const url =
      `${BLYNK_BASE_URL}/batch/update?token=${encodeURIComponent(token)}` +
      `&v5=${encodeURIComponent(suhuOn)}` +
      `&v6=${encodeURIComponent(suhuOff)}` +
      `&v7=${encodeURIComponent(maksDurasi)}`;
    const res = await fetch(url);
    return { ok: res.ok };
  } catch (_) {
    return { ok: false };
  }
}

/**
 * Kontrol Pompa Manual via Blynk Cloud (V3=1 Manual + V4=stateVal) + catat log ke DB Hosting
 */
export async function controlPumpBlynk(token, stateVal) {
  let blynkOk = false;
  if (isTokenValid(token)) {
    try {
      const res = await fetch(
        `${BLYNK_BASE_URL}/batch/update?token=${encodeURIComponent(token)}&v3=1&v4=${stateVal}`
      );
      blynkOk = res.ok;
    } catch (_) {}
  }

  // Catat juga ke log aktuator DB Hosting
  fetch(`${HOSTING_API_URL}?action=control_pump`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ state: stateVal, alasan: 'MANUAL' }),
  }).catch(() => {});

  return { ok: blynkOk };
}

/**
 * Service Backend Hybrid:
 * 1. Database Hosting MySQL (api.php): Login, Akun Petani, Data Suhu & Kelembaban, Log 5 Terbaru, & Ambang Suhu
 * 2. Blynk Cloud REST API: Kontrol Manual Pompa (V4) & Status Online Hardware
 */

export const BLYNK_TEMPLATE_ID = 'TMPL68X4Q_iNI';
export const BLYNK_BASE_URL = 'https://blynk.cloud/external/api';
export const HOSTING_API_URL = 'http://kumbungjamurklp6.trpl24ab.com/api.php';

// Auth Token Blynk Cloud perangkat Kumbung Jamur Klp 6
export const DEFAULT_BLYNK_TOKEN = 'DRz1yuW6X1N7tsC-39DsSSnRx54YlB1b';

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
    if (res.status === 401) {
      return { ok: false, message: data.message || 'Username atau password salah!' };
    }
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
  return { ok: false, message: 'Username atau password salah!' };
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
    return res.ok;
  } catch (_) {
    return false;
  }
}

/**
 * Ambil data Suhu, Kelembaban, Status Pompa & 5 Riwayat Terbaru langsung dari DB Hosting MySQL
 */
export async function fetchStatusFromHosting() {
  try {
    const res = await fetch(`${HOSTING_API_URL}?action=status`);
    if (!res.ok) return { ok: false };
    const data = await res.json();
    if (data && data.ok) {
      return {
        ok: true,
        telemetry: data.telemetry || null,
        history: Array.isArray(data.history) ? data.history : [],
        harvests: Array.isArray(data.harvests) ? data.harvests : [],
        device: data.device || null,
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
 * Baca status Mode Kerja (V3: 0=Auto, 1=Manual) & Pompa (V4: 0=OFF, 1=ON) langsung dari Blynk Cloud
 */
export async function fetchBlynkState(token) {
  if (!isTokenValid(token)) return { ok: false };
  try {
    const res = await fetch(
      `${BLYNK_BASE_URL}/get?token=${encodeURIComponent(token)}&v3&v4`
    );
    if (!res.ok) return { ok: false };
    const data = await res.json();
    return {
      ok: true,
      modeManual: Number(data?.v3) === 1,
      pumpOn: Number(data?.v4) === 1,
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
 * Kontrol Pompa Manual via Blynk Cloud (V4) + catat log ke DB Hosting
 */
export async function controlPumpBlynk(token, stateVal) {
  let blynkOk = false;
  if (isTokenValid(token)) {
    try {
      const res = await fetch(
        `${BLYNK_BASE_URL}/update?token=${encodeURIComponent(token)}&v4=${stateVal}`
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

/**
 * TANI JAMUR — RESPONSIVE WEB APPLICATION
 * Mobile (<900px) identik dengan aplikasi Android | Desktop (>=900px) Dashboard lengkap
 * Terhubung langsung ke api.php (MySQL Hosting) & Blynk Cloud REST API (V1–V7).
 */
(() => {
  'use strict';

  const BLYNK_BASE_URL = 'https://blynk.cloud/external/api';
  const DEFAULT_BLYNK_TOKEN = '';
  const DEFAULT_HOSTING_API = 'https://kumbungjamurklp6.trpl24ab.com/api.php';

  // Gunakan /api.php lokal saat preview di localhost atau di domain API utama;
  // jika diakses dari subdomain lain (mis. https://tanijamur.trpl24ab.com), arahkan ke HTTPS API hosting.
  const isLocalHost =
    window.location.hostname === 'localhost' ||
    window.location.hostname === '127.0.0.1';
  const isApiHost = window.location.hostname === 'kumbungjamurklp6.trpl24ab.com';
  const HOSTING_API_URL =
    isLocalHost || isApiHost
      ? `${window.location.origin}/api.php`
      : DEFAULT_HOSTING_API;

  const ICONS = {
    home: '<path d="M3 10.5L12 3l9 7.5V20a1 1 0 0 1-1 1h-5.5v-6.5h-5V21H4a1 1 0 0 1-1-1v-9.5z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>',
    basket: '<path d="M5 10h14l-1.5 9h-11L5 10zm3-1l3-6m5 6l-3-6M3 10h18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
    chart: '<path d="M4 20V10m6 10V4m6 16v-7m4 7H2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
    user: '<circle cx="12" cy="8" r="4" fill="none" stroke="currentColor" stroke-width="2"/><path d="M4 20c0-4 3.6-7 8-7s8 3 8 7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
    card: '<rect x="3" y="5" width="18" height="14" rx="2.5" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="9" cy="12" r="2" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M14 10h4m-4 4h3" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
    lock: '<rect x="5" y="11" width="14" height="10" rx="2.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
    shield: '<path d="M12 3l7 3v5c0 5-3.2 8.5-7 10-3.8-1.5-7-5-7-10V6l7-3z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M9 12l2 2 4-4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
    eye: '<path d="M2 12s3.8-7 10-7 10 7 10 7-3.8 7-10 7-10-7-10-7z" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="3" fill="none" stroke="currentColor" stroke-width="2"/>',
    'arrow-right': '<path d="M5 12h14m-6-6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>',
    chip: '<rect x="6" y="6" width="12" height="12" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><rect x="9.5" y="9.5" width="5" height="5" fill="currentColor"/><path d="M9 2v4m6-4v4M9 18v4m6-4v4M2 9h4m-4 6h4m12-6h4m-4 6h4" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
    options: '<path d="M4 7h10m4 0h2M4 17h4m4 0h8" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><circle cx="16" cy="7" r="2" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="10" cy="17" r="2" fill="none" stroke="currentColor" stroke-width="2"/>',
    thermometer: '<path d="M14 14.5V5a2 2 0 1 0-4 0v9.5a4 4 0 1 0 4 0z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>',
    water: '<path d="M12 2.5C12 2.5 6 9.5 6 14a6 6 0 0 0 12 0c0-4.5-6-11.5-6-11.5z" fill="currentColor"/>',
    'water-sm': '<path d="M12 2.5C12 2.5 6 9.5 6 14a6 6 0 0 0 12 0c0-4.5-6-11.5-6-11.5z" fill="currentColor"/>',
    'check-circle': '<circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2"/><path d="M8.5 12.2l2.3 2.3 4.8-5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>',
    flame: '<path d="M12 2.5c2 3.5 6 5.5 6 10.5a6 6 0 0 1-12 0c0-2.5 1.3-4.6 2.6-6-.2 1.8.8 2.8 1.8 2.8 1 0 .6-4.5 1.6-7.3z" fill="currentColor"/>',
    alert: '<circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 8v4.5m0 3.5h.01" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>',
    'chevron-right': '<path d="M9 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>',
    pencil: '<path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>',
    key: '<circle cx="8" cy="12" r="4" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 12h9m-3 0v3m-3-3v2" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
    sync: '<path d="M20 11a8 8 0 0 0-14.3-4.9L4 8m0-4v4h4M4 13a8 8 0 0 0 14.3 4.9L20 16m0 4v-4h-4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
    doc: '<path d="M6 3h9l4 4v14a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M9 13h6m-6 4h6m-6-8h3" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
    bell: '<path d="M18 8a6 6 0 0 0-12 0c0 7-3 8-3 8h18s-3-1-3-8zm-4.3 12a2 2 0 0 1-3.4 0" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
    logout: '<path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3M10 17l5-5-5-5m5 5H4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
    leaf: '<path d="M5 19c0-8 6-14 14-14 0 8-6 14-14 14zm0 0l7-7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
    layers: '<path d="M12 3l9 5-9 5-9-5 9-5zm-9 9l9 5 9-5m-18 4l9 5 9-5" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>',
    calendar: '<rect x="3" y="5" width="18" height="16" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M16 3v4M8 3v4M3 10h18" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
    pulse: '<path d="M3 12h4l3-7 4 14 3-7h4" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>',
    upload: '<path d="M12 16V6m0 0l-4 4m4-4l4 4M4 18h16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
    clock: '<circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 7v5l3 2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
    camera: '<path d="M4 8h3l2-2.5h6L17 8h3a1.5 1.5 0 0 1 1.5 1.5v9A1.5 1.5 0 0 1 20 20H4a1.5 1.5 0 0 1-1.5-1.5v-9A1.5 1.5 0 0 1 4 8z" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="13.5" r="3.2" fill="none" stroke="currentColor" stroke-width="2"/>',
    trash: '<path d="M4 7h16m-10 4v6m4-6v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
  };

  function renderIcon(name, size = 18) {
    const body = ICONS[name] || '';
    return `<svg class="icon" width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true">${body}</svg>`;
  }

  function hydrateIcons(root = document) {
    root.querySelectorAll('[data-icon]').forEach((el) => {
      const name = el.getAttribute('data-icon');
      const sz = name === 'water-sm' ? 11 : name === 'chevron-right' ? 17 : 18;
      el.innerHTML = renderIcon(name, sz);
    });
  }

  // ---- STATE ----
  const state = {
    loggedIn: false,
    authTab: 'login',
    activeTab: 'kumbung',
    panenSubTab: 'catat',
    analysisBatchId: 'aktif',
    panenRange: '1h',
    dataRange: '1h',
    reportType: 'panen',
    reportPeriod: 'hari',
    pendingUsername: '',
    tempFotoInput: null,
    editingHarvestId: null,
    editingHarvestMode: 'total',
    harvestMode: 'total',
    rackList: ['Rak 1', 'Rak 2', 'Rak 3', 'Rak 4'],
    batches: [],
    activeBatch: null,
    expandedBatchIds: {},
    tempHsMode: 'total',
    hsCreatingNew: false,
    tempIntervalSec: 60,
    blynkToken: '',
    dbConnected: false,
    iotOnline: null,
    temp: 0,
    hum: 0,
    suhuOn: 28.0,
    suhuOff: 26.0,
    maksDurasi: 60,
    intervalDb: 60,
    modeKerja: 'Auto',
    pumpOn: false,
    lastControlAt: 0,
    lastSyncTime: getTimeHHMM(),
    dbHistory: [],
    harvestLogs: [],
    user: {
      username: 'petani_jamur_klp6',
      nama: 'Petani Jamur Klp 6',
      alertSuhu: true,
      alertKering: true,
      bahasa: 'Indonesia',
      foto: null,
    },
  };

  let syncTimer = null;
  let toastTimer = null;

  function getTimeHHMM() {
    const n = new Date();
    return `${String(n.getHours()).padStart(2, '0')}:${String(n.getMinutes()).padStart(2, '0')}`;
  }

  function escapeHtml(val) {
    return String(val ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function showToast(msg, type = 'info') {
    const el = document.getElementById('toast');
    el.textContent = msg;
    el.className = `toast ${type}`;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.add('hidden'), 3200);
  }

  function isTokenValid(token) {
    return Boolean(token && token !== 'MASUKKAN_BLYNK_AUTH_TOKEN_ANDA' && token.length >= 10);
  }

  function formatIntervalShort(sec) {
    const s = parseInt(sec, 10) || 60;
    if (s >= 60 && s % 60 === 0) return { val: String(s / 60), unit: 'mnt', label: `${s / 60} menit (${s} dtk)` };
    return { val: String(s), unit: 'dtk', label: `${s} detik` };
  }

  function isSameDay(a, b) {
    return a && b && a.y === b.y && a.m === b.m && a.d === b.d;
  }

  function persistUser() {
    try {
      const toSave = { ...state.user, blynk_token: state.blynkToken || '' };
      localStorage.setItem('tani_jamur_user', JSON.stringify(toSave));
    } catch (_) {}
  }

  function loadPersistedUser() {
    try {
      const raw = localStorage.getItem('tani_jamur_user');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.username) {
          state.user = { ...state.user, ...parsed };
          state.blynkToken = (parsed.blynk_token || '').trim();
          state.loggedIn = true;
        }
      }
    } catch (_) {}
  }

  // ---- API HELPERS ----
  async function apiPost(action, body) {
    try {
      const res = await fetch(`${HOSTING_API_URL}?action=${encodeURIComponent(action)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const data = await res.json().catch(() => ({}));
      return { ok: res.ok && data.ok !== false, status: res.status, data };
    } catch (_) {
      return { ok: false, offline: true, data: {} };
    }
  }

  async function syncAll() {
    state.lastSyncTime = getTimeHHMM();
    try {
      const uParam = state.user && state.user.username ? `&username=${encodeURIComponent(state.user.username)}` : '';
      const res = await fetch(`${HOSTING_API_URL}?action=status${uParam}`);
      if (res.ok) {
        const data = await res.json();
        if (data && data.ok) {
          state.dbConnected = true;
          const hasValidTok = isTokenValid(state.blynkToken);
          const serverLinked = data.device_linked !== false && hasValidTok;
          if (!serverLinked) {
            // Akun belum menautkan Auth Token Blynk — jangan tampilkan data sensor perangkat lain!
            state.temp = 0;
            state.hum = 0;
            state.pumpOn = false;
            state.dbHistory = [];
          } else {
            if (data.telemetry) {
              const t = parseFloat(data.telemetry.suhu_celsius);
              const h = parseFloat(data.telemetry.kelembaban_rh);
              if (!Number.isNaN(t)) state.temp = t;
              if (!Number.isNaN(h)) state.hum = h;
              if (Date.now() - state.lastControlAt > 35000) {
                state.pumpOn = (data.telemetry.status_pompa || '').includes('MENYEMPROT');
              }
            } else {
              state.temp = 0;
              state.hum = 0;
            }
            if (Array.isArray(data.history)) {
              state.dbHistory = data.history;
            }
          }
          if (data.interval_kirim_dtk !== undefined && Date.now() - state.lastControlAt > 5000) {
            const iv = parseInt(data.interval_kirim_dtk, 10);
            if (Number.isFinite(iv) && iv >= 10 && iv <= 3600) state.intervalDb = iv;
          }
          if (data.device) {
            if (Date.now() - state.lastControlAt > 10000) {
              state.suhuOn = parseFloat(data.device.suhu_nyala_min || 28.0);
              state.suhuOff = parseFloat(data.device.suhu_mati_max || 26.0);
              state.maksDurasi = parseInt(data.device.maks_durasi_dtk || 60, 10);
              state.modeKerja = data.device.mode_kerja || 'Auto';
            }
            if (data.interval_kirim_dtk === undefined) {
              state.intervalDb = parseInt(data.device.interval_kirim_dtk || 60, 10);
            }
          }
          if (Array.isArray(data.harvests)) {
            state.harvestLogs = data.harvests;
          }
          if (Array.isArray(data.batches)) {
            state.batches = data.batches;
            state.activeBatch = data.active_batch || data.batches.find((b) => b.status === 'aktif') || null;
          }
          if (data.harvest_settings) {
            state.harvestMode = data.harvest_settings.harvest_mode === 'rak' ? 'rak' : 'total';
            if (Array.isArray(data.harvest_settings.rack_list) && data.harvest_settings.rack_list.length > 0) {
              state.rackList = data.harvest_settings.rack_list;
            }
          }
        }
      } else {
        state.dbConnected = false;
      }
    } catch (_) {
      state.dbConnected = false;
    }

    // Sinkronkan status Mode (V3), Pompa (V4), Batas Suhu (V5-V6), Durasi (V7), & Online/Offline ESP32 dari Blynk Cloud
    if (isTokenValid(state.blynkToken)) {
      try {
        const [resPins, resConn] = await Promise.all([
          fetch(`${BLYNK_BASE_URL}/get?token=${encodeURIComponent(state.blynkToken)}&v3&v4&v5&v6&v7`),
          fetch(`${BLYNK_BASE_URL}/isHardwareConnected?token=${encodeURIComponent(state.blynkToken)}`),
        ]);
        if (resConn.ok) {
          const txt = (await resConn.text()).trim().toLowerCase();
          if (txt === 'true') state.iotOnline = true;
          else if (txt === 'false') state.iotOnline = false;
        }
        if (resPins.ok && Date.now() - state.lastControlAt > 10000) {
          const pins = await resPins.json();
          if (pins) {
            if (pins.v3 !== undefined) state.modeKerja = Number(pins.v3) === 1 ? 'Manual' : 'Auto';
            if (pins.v4 !== undefined) state.pumpOn = Number(pins.v4) === 1;
            const v5 = parseFloat(pins.v5);
            const v6 = parseFloat(pins.v6);
            const v7 = parseInt(pins.v7, 10);
            if (!Number.isNaN(v5) && v5 >= 20 && v5 <= 35) state.suhuOn = v5;
            if (!Number.isNaN(v6) && v6 >= 18 && v6 <= 34) state.suhuOff = v6;
            if (Number.isFinite(v7) && v7 >= 5 && v7 <= 3600) state.maksDurasi = v7;
          }
        }
      } catch (_) {}
    }

    renderAll();
  }

  async function blynkUpdate(queryStr) {
    if (!isTokenValid(state.blynkToken)) return false;
    try {
      const res = await fetch(`${BLYNK_BASE_URL}/update?token=${encodeURIComponent(state.blynkToken)}&${queryStr}`);
      return res.ok;
    } catch (_) {
      return false;
    }
  }

  async function blynkBatchUpdate(paramsObj) {
    if (!isTokenValid(state.blynkToken)) return false;
    try {
      const qs = Object.entries(paramsObj)
        .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`)
        .join('&');
      const res = await fetch(`${BLYNK_BASE_URL}/batch/update?token=${encodeURIComponent(state.blynkToken)}&${qs}`);
      return res.ok;
    } catch (_) {
      return false;
    }
  }

  async function handleTogglePump(val) {
    state.lastControlAt = Date.now();
    const isOn = val === 1;
    state.pumpOn = isOn;
    state.modeKerja = 'Manual';
    renderAll();

    // Kirim V3=1 (Manual) dulu lalu V4=val agar tombol ON maupun OFF selalu langsung dieksekusi ESP32
    const ok = await blynkBatchUpdate({ v3: 1, v4: val });
    apiPost('control_pump', { state: val, alasan: 'MANUAL' });

    if (!ok) showToast('Gagal mengirim perintah pompa ke Blynk.', 'error');
    else showToast(isOn ? 'Pompa misting diaktifkan (ON).' : 'Pompa misting dimatikan (OFF).', 'success');
  }

  async function handleChangeMode(mode) {
    state.lastControlAt = Date.now();
    const isManual = mode === 'Manual';
    state.modeKerja = mode;
    renderAll();

    // Saat pindah ke Auto, kirim HANYA V3=0 agar ESP32 langsung mengambil alih kontrol pompa sesuai V5/V6/V7
    const ok = await blynkUpdate(`v3=${isManual ? 1 : 0}`);
    apiPost('update_config', {
      suhu_nyala_min: state.suhuOn,
      suhu_mati_max: state.suhuOff,
      maks_durasi_dtk: state.maksDurasi,
      mode_kerja: mode,
      durasi_pilihan: `${state.maksDurasi} dtk`,
    });

    if (!ok) showToast('Gagal mengubah mode kerja di Blynk.', 'error');
    else showToast(`Mode kerja diubah ke ${mode}.`, 'success');
  }

  async function handleStepSuhu(target, delta) {
    state.lastControlAt = Date.now();
    if (target === 'on') {
      const next = Math.round((state.suhuOn + delta) * 10) / 10;
      if (next <= state.suhuOff) {
        showToast('Batas Suhu ON harus lebih tinggi dari Suhu OFF.', 'error');
        return;
      }
      state.suhuOn = Math.min(35.0, next);
    } else {
      const next = Math.round((state.suhuOff + delta) * 10) / 10;
      if (next >= state.suhuOn) {
        showToast('Batas Suhu OFF harus lebih rendah dari Suhu ON.', 'error');
        return;
      }
      state.suhuOff = Math.max(18.0, next);
    }
    renderAll();
    const [, blynkOk] = await Promise.all([
      apiPost('update_config', {
        suhu_nyala_min: state.suhuOn,
        suhu_mati_max: state.suhuOff,
        maks_durasi_dtk: state.maksDurasi,
        mode_kerja: state.modeKerja,
        durasi_pilihan: `${state.maksDurasi} dtk`,
      }),
      blynkBatchUpdate({ v5: state.suhuOn, v6: state.suhuOff, v7: state.maksDurasi }),
    ]);
    if (!blynkOk) showToast('Gagal mengirim batas suhu ke Blynk Cloud.', 'error');
    else showToast(`Batas suhu terkirim ke ESP32: ON ${state.suhuOn.toFixed(1)}°C / OFF ${state.suhuOff.toFixed(1)}°C`, 'success');
  }

  async function handleSaveDurasi() {
    const raw = parseInt(document.getElementById('kontrol-durasi-input').value, 10);
    const val = Number.isFinite(raw) ? Math.max(5, Math.min(3600, raw)) : 60;
    state.maksDurasi = val;
    state.lastControlAt = Date.now();
    document.getElementById('kontrol-durasi-input').value = String(val);
    renderAll();
    const [, blynkOk] = await Promise.all([
      apiPost('update_config', {
        suhu_nyala_min: state.suhuOn,
        suhu_mati_max: state.suhuOff,
        maks_durasi_dtk: val,
        mode_kerja: state.modeKerja,
        durasi_pilihan: `${val} dtk`,
      }),
      blynkBatchUpdate({ v5: state.suhuOn, v6: state.suhuOff, v7: val }),
    ]);
    if (!blynkOk) showToast('Gagal mengirim durasi ke Blynk Cloud.', 'error');
    else showToast(`Durasi maksimal terkirim ke ESP32: ${val} detik`, 'success');
  }

  // ---- DATE FILTERING FOR PDF & TABLES ----
  function parseItemDate(raw) {
    if (!raw) return null;
    const str = String(raw).trim();
    const iso = str.match(/(\d{4})-(\d{2})-(\d{2})/);
    if (iso) {
      return { y: parseInt(iso[1], 10), m: parseInt(iso[2], 10) - 1, d: parseInt(iso[3], 10) };
    }
    const idMonths = {
      jan: 0, januari: 0, feb: 1, februari: 1, mar: 2, maret: 2,
      apr: 3, april: 3, mei: 4, jun: 5, juni: 5, jul: 6, juli: 6,
      agu: 7, ags: 7, agustus: 7, sep: 8, september: 8,
      okt: 9, oktober: 9, nov: 10, november: 10, des: 11, desember: 11,
    };
    const idMatch = str.toLowerCase().match(/(\d{1,2})\s+([a-z]+)\s+(\d{4})/);
    if (idMatch && idMonths[idMatch[2]] !== undefined) {
      return { y: parseInt(idMatch[3], 10), m: idMonths[idMatch[2]], d: parseInt(idMatch[1], 10) };
    }
    if (/^\d{1,2}:\d{2}(:\d{2})?$/.test(str)) {
      const now = new Date();
      return { y: now.getFullYear(), m: now.getMonth(), d: now.getDate() };
    }
    return null;
  }

  function filterByPeriod(items, dateKeys, period) {
    const now = new Date();
    const y = now.getFullYear();
    const m = now.getMonth();
    const d = now.getDate();
    return items.filter((item) => {
      let parsed = null;
      for (const k of dateKeys) {
        if (item && item[k]) {
          parsed = parseItemDate(item[k]);
          if (parsed) break;
        }
      }
      if (!parsed) return period === 'tahun';
      if (period === 'hari') return parsed.y === y && parsed.m === m && parsed.d === d;
      if (period === 'bulan') return parsed.y === y && parsed.m === m;
      return parsed.y === y;
    });
  }

  // ---- RENDERING ----
  function renderAvatar(el, foto, fallback = 'P6') {
    if (!el) return;
    if (foto) {
      el.innerHTML = `<img src="${foto}" alt="Avatar" />`;
    } else {
      el.textContent = fallback;
    }
  }

  function renderGauge() {
    const cx = 105, cy = 105, rArc = 82, startDeg = 135, sweepDeg = 270;
    const toRad = (deg) => (deg * Math.PI) / 180;
    const sx = cx + rArc * Math.cos(toRad(startDeg));
    const sy = cy + rArc * Math.sin(toRad(startDeg));
    const ex = cx + rArc * Math.cos(toRad(startDeg + sweepDeg));
    const ey = cy + rArc * Math.sin(toRad(startDeg + sweepDeg));
    const arcPath = `M ${sx} ${sy} A ${rArc} ${rArc} 0 1 1 ${ex} ${ey}`;
    const arcLen = 2 * Math.PI * rArc * (sweepDeg / 360);

    const hasTok = isTokenValid(state.blynkToken);
    const hasReading = hasTok && state.temp > 0;
    const tClamped = Math.max(20, Math.min(32, hasReading ? state.temp : 20));
    const ratio = hasReading ? (tClamped - 20) / 12 : 0;
    const activeLen = hasReading ? Math.max(8, ratio * arcLen) : 0;
    const pAngle = toRad(startDeg + ratio * sweepDeg);
    const px = cx + rArc * Math.cos(pAngle);
    const py = cy + rArc * Math.sin(pAngle);

    const isHot = hasReading && state.temp >= state.suhuOn;
    const isDry = hasReading && state.hum < 70.0;
    const arcColor = !hasReading ? '#94A3B8' : isHot ? '#DC2626' : state.temp >= state.suhuOff ? '#16A34A' : '#0284C7';

    document.getElementById('gauge-track').setAttribute('d', arcPath);
    const activeEl = document.getElementById('gauge-active');
    activeEl.setAttribute('d', arcPath);
    activeEl.setAttribute('stroke', arcColor);
    activeEl.setAttribute('stroke-dasharray', `${activeLen} ${arcLen}`);

    const knob = document.getElementById('gauge-knob');
    knob.setAttribute('cx', px);
    knob.setAttribute('cy', py);
    knob.setAttribute('stroke', arcColor);

    const pill = document.getElementById('dial-status-pill');
    pill.textContent = !hasTok ? 'BELUM DISET' : !hasReading ? 'MENUNGGU' : isHot ? 'PANAS' : 'SEJUK';
    pill.className = `dial-status-pill ${!hasReading ? 'bg-slate' : isHot ? 'bg-red' : 'bg-green'}`;

    const dTemp = document.getElementById('dial-temp');
    dTemp.textContent = hasReading ? `${state.temp.toFixed(1)}°C` : '--°C';
    dTemp.style.color = !hasReading ? '#64748B' : isHot ? '#DC2626' : '#0F172A';

    const rhChip = document.getElementById('dial-rh-chip');
    rhChip.className = `dial-rh-chip ${!hasReading ? 'bg-slate' : isDry ? 'bg-amber' : 'bg-blue'}`;
    document.getElementById('dial-rh-text').textContent = hasReading ? `RH ${state.hum.toFixed(1)}%` : 'RH --%';
  }

  function renderSensorChart() {
    const svg = document.getElementById('sensor-chart-svg');
    const xaxis = document.getElementById('sensor-chart-xaxis');
    const W = 320, H = 140, padX = 14, padY = 14;
    const plotW = W - padX * 2;
    const plotH = H - padY * 2;
    const hasTok = isTokenValid(state.blynkToken);
    if (!hasTok || state.dbHistory.length < 2) {
      svg.innerHTML = `
        ${[0.2, 0.8]
          .map(
            (f) =>
              `<line x1="${padX}" y1="${padY + plotH * f}" x2="${W - padX}" y2="${padY + plotH * f}" stroke="#E2E8F0" stroke-width="1" stroke-dasharray="4 4"/>`
          )
          .join('')}
        <text x="${W / 2}" y="${H / 2 + 4}" text-anchor="middle" fill="#64748B" font-size="11.5" font-weight="700">${
          hasTok ? 'Menunggu minimal 2 data sensor dari ESP32.' : 'Hubungkan Token Blynk di menu Akun.'
        }</text>
      `;
      xaxis.innerHTML = '';
      return;
    }
    const raw = state.dbHistory.slice(0, 6).reverse();
    const temps = raw.map((r) => parseFloat(r.suhu_celsius) || 0);
    const hums = raw.map((r) => parseFloat(r.kelembaban_rh) || 0);
    const tMin = Math.min(20, ...temps) - 1;
    const tMax = Math.max(34, ...temps) + 1;
    const hMin = Math.min(40, ...hums) - 5;
    const hMax = Math.max(100, ...hums);

    const pts = (arr, mn, mx) =>
      arr.map((v, i) => ({
        x: padX + (raw.length > 1 ? (i / (raw.length - 1)) * plotW : plotW / 2),
        y: padY + (1 - (v - mn) / Math.max(1, mx - mn)) * plotH,
      }));

    const tPts = pts(temps, tMin, tMax);
    const hPts = pts(hums, hMin, hMax);
    const lineStr = (p) => p.map((q) => `${q.x.toFixed(1)},${q.y.toFixed(1)}`).join(' ');
    const areaStr = (p) =>
      `${padX},${H - padY} ${lineStr(p)} ${p[p.length - 1].x.toFixed(1)},${H - padY}`;

    svg.innerHTML = `
      <defs>
        <linearGradient id="gTemp" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#F97316" stop-opacity="0.22" />
          <stop offset="100%" stop-color="#F97316" stop-opacity="0" />
        </linearGradient>
        <linearGradient id="gHum" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#0284C7" stop-opacity="0.18" />
          <stop offset="100%" stop-color="#0284C7" stop-opacity="0" />
        </linearGradient>
      </defs>
      ${[0.2, 0.5, 0.8]
        .map(
          (f) =>
            `<line x1="${padX}" y1="${padY + plotH * f}" x2="${W - padX}" y2="${padY + plotH * f}" stroke="#E2E8F0" stroke-width="1" stroke-dasharray="4 4"/>`
        )
        .join('')}
      <polygon points="${areaStr(hPts)}" fill="url(#gHum)" />
      <polygon points="${areaStr(tPts)}" fill="url(#gTemp)" />
      <polyline points="${lineStr(hPts)}" fill="none" stroke="#0284C7" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" />
      <polyline points="${lineStr(tPts)}" fill="none" stroke="#F97316" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" />
      ${hPts.map((p) => `<circle cx="${p.x}" cy="${p.y}" r="3.2" fill="#0284C7" stroke="#FFFFFF" stroke-width="1.2"/>`).join('')}
      ${tPts.map((p) => `<circle cx="${p.x}" cy="${p.y}" r="3.2" fill="#F97316" stroke="#FFFFFF" stroke-width="1.2"/>`).join('')}
    `;

    xaxis.innerHTML = raw.map((pt) => `<span>${escapeHtml((pt.jam_wib || '--:--').slice(0, 5))}</span>`).join('');
  }

  function renderHarvestBars() {
    const box = document.getElementById('harvest-bar-chart');
    if (!state.harvestLogs || state.harvestLogs.length === 0) {
      box.innerHTML = '<div style="width:100%;height:126px;display:flex;align-items:center;justify-content:center;color:#64748B;font-size:12px;font-weight:700;text-align:center;">Belum ada data panen pada akun ini.</div>';
      return;
    }
    const bars = state.harvestLogs.slice(0, 5).reverse();
    const maxKg = Math.max(1, ...bars.map((b) => parseFloat(b.berat_kg) || 0));
    box.innerHTML = bars
      .map((item, idx) => {
        const kg = parseFloat(item.berat_kg) || 0;
        const h = Math.max(14, Math.round((kg / maxKg) * 86));
        const isLast = idx === bars.length - 1;
        return `
          <div class="bar-col">
            <span class="bar-val ${isLast ? 'latest' : ''}">${kg.toFixed(1)}</span>
            <div class="bar-track">
              <div class="bar-fill" style="height:${h}px;background:${isLast ? '#16A34A' : '#4ADE80'};"></div>
            </div>
            <span class="bar-date ${isLast ? 'latest' : ''}">${escapeHtml((item.tanggal || '').slice(0, 6))}</span>
          </div>`;
      })
      .join('');
  }

  function getRangeLabel(rangeKey) {
    if (rangeKey === '1h') return '1 hari';
    if (rangeKey === '1m') return '1 minggu';
    return '1 bulan';
  }

  function formatSensorTime(row) {
    const jam = row.jam_wib || '--:--:--';
    const parsed = parseItemDate(row.waktu_masuk);
    if (!parsed) return jam;
    const now = new Date();
    const isToday =
      parsed.y === now.getFullYear() &&
      parsed.m === now.getMonth() &&
      parsed.d === now.getDate();
    if (isToday) return jam;
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
    return `${String(parsed.d).padStart(2, '0')} ${months[parsed.m]} · ${jam}`;
  }

  function filterByRangeTab(items, dateKeys, rangeKey) {
    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const daysBack = rangeKey === '1h' ? 1 : rangeKey === '1m' ? 7 : 31;
    const cutoff = todayStart - (daysBack - 1) * 86400000;
    return items.filter((item) => {
      let parsed = null;
      for (const k of dateKeys) {
        if (item && item[k]) {
          parsed = parseItemDate(item[k]);
          if (parsed) break;
        }
      }
      if (!parsed) return false;
      const ts = new Date(parsed.y, parsed.m, parsed.d).getTime();
      return ts >= cutoff && ts <= todayStart;
    });
  }

  function parseRackDetail(raw) {
    if (!raw) return null;
    if (typeof raw === 'object') return raw;
    try {
      const obj = JSON.parse(raw);
      return obj && typeof obj === 'object' ? obj : null;
    } catch (_) {
      return null;
    }
  }

  function calcDaysSince(isoDate, refDate = new Date()) {
    if (!isoDate) return null;
    const p = parseItemDate(isoDate);
    if (!p) return null;
    const start = new Date(p.y, p.m, p.d).getTime();
    const ref = new Date(refDate.getFullYear(), refDate.getMonth(), refDate.getDate()).getTime();
    return Math.floor((ref - start) / 86400000);
  }

  function formatShortDateId(isoDate) {
    const p = parseItemDate(isoDate);
    if (!p) return isoDate || '-';
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
    return `${String(p.d).padStart(2, '0')} ${months[p.m]} ${p.y}`;
  }

  function renderRackPreviewChips(count) {
    const box = document.getElementById('hs-rack-preview');
    if (!box) return;
    const n = Math.max(0, parseInt(count, 10) || 0);
    if (n === 0) {
      box.innerHTML = '';
      return;
    }
    box.innerHTML = Array.from({ length: n }, (_, i) => `<span class="rack-preview-chip">Rak ${i + 1}</span>`).join('');
  }

  function renderRackInputs(containerId, rackNames, existingMap = null, onChange = null) {
    const wrap = document.getElementById(containerId);
    if (!wrap) return;
    const existing = existingMap || {};
    wrap.innerHTML = rackNames
      .map((name, idx) => {
        const val = existing[name] !== undefined && Number(existing[name]) > 0 ? String(existing[name]) : '';
        return `
          <div class="rack-input-item">
            <label for="${containerId}-${idx}">${escapeHtml(name)} (kg)</label>
            <input id="${containerId}-${idx}" type="number" inputmode="decimal" step="0.1" min="0"
              data-rack-name="${escapeHtml(name)}" value="${escapeHtml(val)}" placeholder="0.0" />
          </div>`;
      })
      .join('');
    if (onChange) {
      wrap.querySelectorAll('input[data-rack-name]').forEach((inp) => {
        inp.addEventListener('input', onChange);
      });
    }
  }

  function updateRackSubmitLabel() {
    const lbl = document.getElementById('btn-save-harvest-label');
    if (!lbl) return;
    if (state.harvestMode !== 'rak') {
      lbl.textContent = 'Simpan Panen';
      return;
    }
    let sum = 0;
    document.querySelectorAll('#harvest-rack-inputs input[data-rack-name]').forEach((inp) => {
      const v = parseFloat(inp.value);
      if (!Number.isNaN(v) && v > 0) sum += v;
    });
    lbl.textContent = sum > 0 ? `Simpan Panen • ${sum.toFixed(1)} kg` : 'Simpan Panen';
  }

  function renderHarvestAnalysis() {
    const sel = document.getElementById('analysis-batch-select');
    if (!sel) return;
    const opts = [];
    if (state.activeBatch) {
      opts.push(`<option value="${escapeHtml(state.activeBatch.id_siklus)}">${escapeHtml(state.activeBatch.nama_batch)} (Aktif)</option>`);
    }
    state.batches
      .filter((b) => !state.activeBatch || Number(b.id_siklus) !== Number(state.activeBatch.id_siklus))
      .forEach((b) => {
        opts.push(`<option value="${escapeHtml(b.id_siklus)}">${escapeHtml(b.nama_batch)} (Selesai)</option>`);
      });
    opts.push('<option value="all">Semua Riwayat Panen</option>');
    sel.innerHTML = opts.join('');

    let selectedVal = state.analysisBatchId;
    if (selectedVal === 'aktif') {
      selectedVal = state.activeBatch ? String(state.activeBatch.id_siklus) : 'all';
    }
    if (![...sel.options].some((o) => o.value === selectedVal)) {
      selectedVal = sel.options[0] ? sel.options[0].value : 'all';
    }
    sel.value = selectedVal;
    state.analysisBatchId = selectedVal;

    // Sync custom themed dropdown UI
    const ddLabel = document.getElementById('analysis-dropdown-label');
    const ddMenu = document.getElementById('analysis-dropdown-menu');
    const ddWrap = document.getElementById('analysis-dropdown');
    const ddBtn = document.getElementById('analysis-dropdown-btn');
    if (ddLabel && ddMenu) {
      const selectedOpt = [...sel.options].find((o) => o.value === selectedVal);
      ddLabel.textContent = selectedOpt ? selectedOpt.textContent : 'Semua Riwayat Panen';
      ddMenu.innerHTML = [...sel.options]
        .map((o) => {
          const isActive = o.value === selectedVal;
          return `<button type="button" class="custom-dropdown-option${isActive ? ' active' : ''}" role="option" aria-selected="${isActive}" data-dd-value="${escapeHtml(o.value)}">
            <span>${escapeHtml(o.textContent)}</span>
            <svg class="custom-dropdown-check" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"></polyline></svg>
          </button>`;
        })
        .join('');
      ddMenu.querySelectorAll('.custom-dropdown-option').forEach((optBtn) => {
        optBtn.addEventListener('click', () => {
          const nextVal = optBtn.dataset.ddValue;
          state.analysisBatchId = nextVal;
          sel.value = nextVal;
          if (ddWrap) ddWrap.classList.remove('open');
          if (ddBtn) ddBtn.setAttribute('aria-expanded', 'false');
          renderHarvestAnalysis();
        });
      });
    }

    const batchObj = selectedVal === 'all' ? null : state.batches.find((b) => String(b.id_siklus) === selectedVal);
    const rows =
      selectedVal === 'all'
        ? state.harvestLogs
        : state.harvestLogs.filter((h) => String(h.id_siklus) === selectedVal);

    const totalKg = rows.reduce((a, b) => a + (parseFloat(b.berat_kg) || 0), 0);
    const avgKg = rows.length > 0 ? totalKg / rows.length : 0;

    // Panen Perdana & Rata-rata Interval
    let firstDayText = '—';
    let firstSubText = batchObj ? `Tanam ${formatShortDateId(batchObj.tanggal_tanam)}` : 'Belum ada periode tanam';
    let intervalText = 'Jeda: —';
    const sortedDates = rows
      .map((r) => parseItemDate(r.waktu_input) || parseItemDate(r.tanggal))
      .filter(Boolean)
      .map((p) => new Date(p.y, p.m, p.d).getTime())
      .sort((a, b) => a - b);

    if (batchObj && sortedDates.length > 0) {
      const startP = parseItemDate(batchObj.tanggal_tanam);
      if (startP) {
        const startTs = new Date(startP.y, startP.m, startP.d).getTime();
        const diffFirst = Math.floor((sortedDates[0] - startTs) / 86400000);
        if (diffFirst >= 0) firstDayText = `H+${diffFirst}`;
      }
    }
    if (sortedDates.length >= 2) {
      let sumGap = 0;
      for (let i = 1; i < sortedDates.length; i++) sumGap += (sortedDates[i] - sortedDates[i - 1]) / 86400000;
      intervalText = `Jeda rata²: ${(sumGap / (sortedDates.length - 1)).toFixed(1)} hari`;
    }

    const baglogCount = batchObj
      ? parseInt(batchObj.jumlah_baglog, 10) || 0
      : state.batches.reduce((acc, b) => acc + (parseInt(b.jumlah_baglog, 10) || 0), 0);
    const yieldText = baglogCount > 0 && totalKg > 0 ? `${Math.round((totalKg * 1000) / baglogCount)} g` : '—';
    const yieldSub = baglogCount > 0 ? `dari ${baglogCount} baglog` : 'Isi jml baglog di pengaturan';

    document.getElementById('ana-first-day').textContent = firstDayText;
    document.getElementById('ana-first-sub').textContent = firstSubText;
    document.getElementById('ana-total-kg').textContent = `${totalKg.toFixed(1)} kg`;
    document.getElementById('ana-count-sub').textContent = `${rows.length} catatan panen`;
    document.getElementById('ana-avg-kg').textContent = `${avgKg.toFixed(1)} kg`;
    document.getElementById('ana-interval-sub').textContent = intervalText;
    document.getElementById('ana-yield-baglog').textContent = yieldText;
    document.getElementById('ana-baglog-sub').textContent = yieldSub;
    document.getElementById('ana-total-baglog').textContent = baglogCount > 0 ? `${baglogCount}` : '—';
    document.getElementById('ana-total-baglog-sub').textContent =
      baglogCount > 0
        ? batchObj
          ? batchObj.status === 'aktif'
            ? 'baglog pada periode aktif'
            : 'baglog pada periode ini'
          : `total dari ${state.batches.length} periode`
        : 'Isi di Pengaturan Panen';

    // Peringkat Rak (Sembunyikan kartu sepenuhnya untuk periode bermode Total Harian!)
    const rackTotals = {};
    rows.forEach((r) => {
      const det = parseRackDetail(r.detail_rak);
      if (!det) return;
      Object.entries(det).forEach(([k, v]) => {
        const kg = parseFloat(v) || 0;
        if (kg > 0) rackTotals[k] = (rackTotals[k] || 0) + kg;
      });
    });
    const rackListSorted = Object.entries(rackTotals).sort((a, b) => b[1] - a[1]);
    const isTotalOnlyPeriod = batchObj
      ? batchObj.mode_catat !== 'rak'
      : rackListSorted.length === 0;
    const rackCard = document.getElementById('ana-rack-card');
    const bottomGrid = document.getElementById('ana-bottom-grid');
    if (rackCard) rackCard.classList.toggle('hidden', isTotalOnlyPeriod);
    if (bottomGrid) bottomGrid.classList.toggle('single-col', isTotalOnlyPeriod);

    const rackBox = document.getElementById('ana-rack-bars');
    if (!isTotalOnlyPeriod) {
      if (rackListSorted.length === 0) {
        rackBox.innerHTML = '<div class="empty-hint-box">Belum ada data panen pada periode <strong>Per Rak</strong> ini.</div>';
      } else {
        const maxR = Math.max(0.1, rackListSorted[0][1]);
        rackBox.innerHTML = rackListSorted
          .map(
            ([name, kg], idx) => `
            <div class="rack-bar-row">
              <div class="rack-bar-head">
                <span>${idx + 1}. ${escapeHtml(name)}</span>
                <span>${kg.toFixed(1)} kg</span>
              </div>
              <div class="rack-bar-track">
                <div class="rack-bar-fill" style="width:${Math.max(8, (kg / maxR) * 100).toFixed(0)}%;"></div>
              </div>
            </div>`
          )
          .join('');
      }
    }

    // Riwayat Periode Tanam
    const bList = document.getElementById('ana-batch-list');
    if (state.batches.length === 0) {
      bList.innerHTML = '<div class="empty-hint-box">Belum ada periode tanam. Klik <strong>+ Periode</strong> untuk menetapkan tanggal tanam pertama.</div>';
    } else {
      bList.innerHTML = state.batches
        .map((b) => {
          const bRows = state.harvestLogs.filter((h) => String(h.id_siklus) === String(b.id_siklus));
          const bKg = bRows.reduce((a, c) => a + (parseFloat(c.berat_kg) || 0), 0);
          const isAktif = b.status === 'aktif';
          const isRak = b.mode_catat === 'rak';
          const modeLabel = isRak ? `Per Rak (${(b.rack_list || []).length})` : 'Total Harian';
          const baglogCount = parseInt(b.jumlah_baglog, 10) || 0;
          const bKey = String(b.id_siklus);
          const isOpen = !!state.expandedBatchIds[bKey];
          return `
            <div class="batch-item-card${isOpen ? ' open' : ''}" data-batch-id="${escapeHtml(bKey)}">
              <button type="button" class="batch-item-head" aria-expanded="${isOpen ? 'true' : 'false'}">
                <span class="batch-item-title">${escapeHtml(b.nama_batch)}</span>
                <span class="batch-item-right">
                  <span class="badge-solid ${isAktif ? 'badge-green' : 'badge-slate'}">${isAktif ? 'AKTIF' : 'SELESAI'}</span>
                  <svg class="batch-item-chevron" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 9 12 15 18 9"></polyline></svg>
                </span>
              </button>
              <div class="batch-item-collapse">
                <div class="batch-item-detail">
                  <div class="batch-detail-grid">
                    <div class="batch-detail-cell">
                      <span class="batch-detail-lbl">Mode Catat</span>
                      <span class="batch-detail-val${isRak ? ' is-green' : ''}">${escapeHtml(modeLabel)}</span>
                    </div>
                    <div class="batch-detail-cell">
                      <span class="batch-detail-lbl">Total Panen</span>
                      <span class="batch-detail-val is-green">${bKg.toFixed(1)} kg</span>
                    </div>
                    <div class="batch-detail-cell">
                      <span class="batch-detail-lbl">Tanggal Tanam</span>
                      <span class="batch-detail-val">${escapeHtml(formatShortDateId(b.tanggal_tanam))}</span>
                    </div>
                    <div class="batch-detail-cell">
                      <span class="batch-detail-lbl">Catatan Panen</span>
                      <span class="batch-detail-val">${bRows.length} panen</span>
                    </div>
                    ${baglogCount > 0 ? `
                    <div class="batch-detail-cell batch-detail-span">
                      <span class="batch-detail-lbl">Total Baglog</span>
                      <span class="batch-detail-val">${baglogCount} baglog</span>
                    </div>` : ''}
                  </div>
                </div>
              </div>
            </div>`;
        })
        .join('');

      bList.querySelectorAll('.batch-item-head').forEach((headBtn) => {
        headBtn.addEventListener('click', () => {
          const card = headBtn.closest('.batch-item-card');
          if (!card) return;
          const id = card.dataset.batchId;
          const nextOpen = !card.classList.contains('open');
          card.classList.toggle('open', nextOpen);
          headBtn.setAttribute('aria-expanded', nextOpen ? 'true' : 'false');
          state.expandedBatchIds[id] = nextOpen;
        });
      });
    }
  }

  function renderTables() {
    // Panen Table
    const pRows = filterByRangeTab(state.harvestLogs, ['waktu_input', 'tanggal'], state.panenRange);
    const pBody = document.getElementById('panen-table-body');
    pBody.innerHTML =
      pRows.length > 0
        ? pRows
            .map((r) => {
              const det = parseRackDetail(r.detail_rak);
              const rackCount = det ? Object.values(det).filter((v) => parseFloat(v) > 0).length : 0;
              const rackTag = rackCount > 0 ? `<span class="rack-badge-mini">${rackCount} rak</span>` : '';
              const hBatch = r.id_siklus
                ? state.batches.find((b) => Number(b.id_siklus) === Number(r.id_siklus))
                : state.activeBatch;
              let ageHtml = '';
              if (hBatch && hBatch.tanggal_tanam) {
                const rp = parseItemDate(r.waktu_input) || parseItemDate(r.tanggal);
                if (rp) {
                  const days = calcDaysSince(hBatch.tanggal_tanam, new Date(rp.y, rp.m, rp.d));
                  if (days !== null && days >= 0) ageHtml = `<span class="date-age-sub">H+${days}</span>`;
                }
              }
              return `
            <tr>
              <td class="td-date">${escapeHtml(r.tanggal || '-')}${ageHtml}</td>
              <td class="td-weight">${(parseFloat(r.berat_kg) || 0).toFixed(1)} kg</td>
              <td class="td-note">${rackTag}${escapeHtml(r.catatan || '-')}</td>
              <td class="text-right td-aksi">
                <div class="row-actions">
                  <button type="button" class="btn-row-edit" title="Edit" aria-label="Edit panen" data-edit-harvest="${escapeHtml(r.id_panen || '')}" data-h-date="${escapeHtml(r.tanggal || '-')}" data-h-berat="${escapeHtml(r.berat_kg || 0)}" data-h-note="${escapeHtml(r.catatan || '-')}" data-h-mode="${escapeHtml(r.mode_catat || 'total')}" data-h-detail="${escapeHtml(r.detail_rak || '')}">
                    ${renderIcon('pencil', 13)}
                    <span class="btn-row-label">Edit</span>
                  </button>
                  <button type="button" class="btn-row-del" title="Hapus" aria-label="Hapus panen" data-del-harvest="${escapeHtml(r.id_panen || '')}" data-h-date="${escapeHtml(r.tanggal || '-')}">
                    ${renderIcon('trash', 13)}
                    <span class="btn-row-label">Hapus</span>
                  </button>
                </div>
              </td>
            </tr>`;
            })
            .join('')
        : `<tr><td colspan="4" class="td-empty">Belum ada data pada ${getRangeLabel(state.panenRange)} terakhir.</td></tr>`;

    pBody.querySelectorAll('[data-edit-harvest]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = parseInt(btn.getAttribute('data-edit-harvest'), 10);
        if (!id) return showToast('Data belum memiliki ID database, sinkronkan dulu.', 'info');
        state.editingHarvestId = id;
        const hMode = btn.getAttribute('data-h-mode') === 'rak' ? 'rak' : 'total';
        const det = parseRackDetail(btn.getAttribute('data-h-detail'));
        state.editingHarvestMode = hMode && det ? 'rak' : 'total';
        document.getElementById('edit-harvest-date-label').textContent = btn.getAttribute('data-h-date') || '-';
        document.getElementById('edit-total-wrap').classList.toggle('hidden', state.editingHarvestMode === 'rak');
        document.getElementById('edit-rack-wrap').classList.toggle('hidden', state.editingHarvestMode !== 'rak');
        if (state.editingHarvestMode === 'rak') {
          const names = [...new Set([...state.rackList, ...Object.keys(det || {})])];
          renderRackInputs('edit-rack-inputs', names, det);
        } else {
          document.getElementById('edit-harvest-berat').value = String(parseFloat(btn.getAttribute('data-h-berat')) || '');
        }
        const note = btn.getAttribute('data-h-note') || '';
        document.getElementById('edit-harvest-catatan').value = note === '-' ? '' : note;
        openModal('modal-edit-harvest');
      });
    });

    pBody.querySelectorAll('[data-del-harvest]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const id = parseInt(btn.getAttribute('data-del-harvest'), 10);
        const tgl = btn.getAttribute('data-h-date') || '-';
        if (!id) return showToast('Data belum memiliki ID database, sinkronkan dulu.', 'info');
        if (!window.confirm(`Hapus data panen tanggal ${tgl}?`)) return;
        const res = await apiPost('delete_harvest', { id_panen: id, username: state.user.username });
        if (res.ok) {
          state.harvestLogs = state.harvestLogs.filter((x) => Number(x.id_panen) !== id);
          renderAll();
          showToast('Data panen berhasil dihapus.', 'success');
        } else {
          showToast((res.data && res.data.message) || 'Gagal menghapus data panen.', 'error');
        }
      });
    });

    // Sensor Table
    const hasTokTbl = isTokenValid(state.blynkToken);
    const sRows = hasTokTbl ? filterByRangeTab(state.dbHistory, ['waktu_masuk', 'jam_wib'], state.dataRange) : [];
    const sBody = document.getElementById('sensor-table-body');
    sBody.innerHTML =
      !hasTokTbl
        ? '<tr><td colspan="4" class="td-empty">Belum ada perangkat terhubung. Masukkan Auth Token Blynk di menu Akun.</td></tr>'
        : sRows.length > 0
        ? sRows
            .map((r) => {
              const suhu = parseFloat(r.suhu_celsius) || 0;
              const rh = parseFloat(r.kelembaban_rh) || 0;
              const aktif =
                (r.status_pompa || '').includes('MENYEMPROT') ||
                (r.status_pompa || '').includes('AKTIF');
              return `
              <tr>
                <td>${escapeHtml(formatSensorTime(r))}</td>
                <td class="${suhu >= state.suhuOn ? 'td-hot' : 'td-temp'}">${suhu.toFixed(1)} °C</td>
                <td>${rh.toFixed(1)}%</td>
                <td class="text-right"><span class="badge-solid ${aktif ? 'badge-blue' : 'badge-green'}">${aktif ? 'AKTIF' : 'SIAGA'}</span></td>
              </tr>`;
            })
            .join('')
        : `<tr><td colspan="4" class="td-empty">Belum ada data pada ${getRangeLabel(state.dataRange)} terakhir.</td></tr>`;
  }

  function renderAll() {
    // View Toggle
    document.getElementById('auth-view').classList.toggle('hidden', state.loggedIn);
    document.getElementById('app-view').classList.toggle('hidden', !state.loggedIn);
    if (!state.loggedIn) return;

    // Active Tab & Titles
    const tabMeta = {
      kumbung: { title: 'Monitoring & Control System', sub: `Terpantau ${state.lastSyncTime} WIB` },
      panen: { title: 'Laporan Panen', sub: 'Catatan & Database Panen Harian' },
      data: { title: 'Data Sensor', sub: 'Pemantauan & Riwayat Data Sensor' },
      akun: { title: 'Pengaturan Akun', sub: 'Profil Petani & Akses Kumbung' },
    };
    document.getElementById('desktop-title').textContent = tabMeta[state.activeTab].title;
    document.getElementById('desktop-subtitle').textContent = tabMeta[state.activeTab].sub;
    document.getElementById('mobile-sync-time').textContent = state.lastSyncTime;

    document.querySelectorAll('.screen').forEach((s) => s.classList.remove('active'));
    document.getElementById(`screen-${state.activeTab}`).classList.add('active');
    document.querySelectorAll('[data-tab]').forEach((b) => {
      b.classList.toggle('active', b.getAttribute('data-tab') === state.activeTab);
    });

    // IoT Status Badges
    const hasTok = isTokenValid(state.blynkToken);
    const iotText = !hasTok ? 'BELUM DISET' : state.iotOnline === true ? 'ONLINE' : state.iotOnline === false ? 'OFFLINE' : 'MEMERIKSA';
    const iotClass = !hasTok ? 'badge-slate' : state.iotOnline === true ? 'badge-green' : state.iotOnline === false ? 'badge-red' : 'badge-slate';
    const iotBg = !hasTok ? 'bg-slate' : state.iotOnline === true ? 'bg-green' : state.iotOnline === false ? 'bg-red' : 'bg-slate';

    document.getElementById('iot-badge').className = `badge-solid ${iotClass}`;
    document.getElementById('iot-badge-text').textContent = iotText;
    document.getElementById('iot-icon-wrap').className = `icon-box-solid ${iotBg}`;
    document.getElementById('sidebar-iot-badge').className = `badge-solid ${iotClass}`;
    document.getElementById('sidebar-iot-text').textContent = iotText;

    // Climate Metrics
    const hasReading = hasTok && state.temp > 0;
    const isHot = hasReading && state.temp >= state.suhuOn;
    const isDry = hasReading && state.hum < 70.0;
    const tempPct = hasReading ? Math.max(8, Math.min(100, ((state.temp - 20) / 12) * 100)) : 0;
    const humPct = hasReading ? Math.max(8, Math.min(100, state.hum)) : 0;

    renderGauge();

    document.getElementById('tile-temp-icon').className = `icon-box-sm ${!hasReading ? 'bg-slate' : isHot ? 'bg-red' : 'bg-orange'}`;
    const tChip = document.getElementById('tile-temp-chip');
    tChip.textContent = !hasReading ? '—' : isHot ? 'Tinggi' : 'Normal';
    tChip.className = `mini-pill ${!hasReading ? 'bg-slate' : isHot ? 'bg-red' : 'bg-green'}`;
    const tVal = document.getElementById('tile-temp-val');
    tVal.textContent = hasReading ? state.temp.toFixed(1) : '--';
    tVal.style.color = !hasReading ? '#64748B' : isHot ? '#DC2626' : '#0F172A';
    const tBar = document.getElementById('tile-temp-bar');
    tBar.style.width = `${tempPct}%`;
    tBar.className = `progress-fill ${isHot ? 'bg-red' : 'bg-orange'}`;
    document.getElementById('tile-temp-hint').textContent = `Batas pompa ≥ ${state.suhuOn.toFixed(1)}°C`;

    document.getElementById('tile-hum-icon').className = `icon-box-sm ${!hasReading ? 'bg-slate' : isDry ? 'bg-amber' : 'bg-blue'}`;
    const hChip = document.getElementById('tile-hum-chip');
    hChip.textContent = !hasReading ? '—' : isDry ? 'Kering' : 'Ideal';
    hChip.className = `mini-pill ${!hasReading ? 'bg-slate' : isDry ? 'bg-amber' : 'bg-blue'}`;
    const hVal = document.getElementById('tile-hum-val');
    hVal.textContent = hasReading ? state.hum.toFixed(1) : '--';
    hVal.style.color = !hasReading ? '#64748B' : isDry ? '#B45309' : '#0F172A';
    const hBar = document.getElementById('tile-hum-bar');
    hBar.style.width = `${humPct}%`;
    hBar.className = `progress-fill ${isDry ? 'bg-amber' : 'bg-blue'}`;

    // Pump & Controls (main + modal)
    document.getElementById('pump-icon-circle').className = 'icon-box-lg bg-green';
    document.getElementById('pump-sub').textContent =
      state.modeKerja === 'Auto'
        ? `Otomatis aktif ≥ ${state.suhuOn.toFixed(1)}°C`
        : `Kontrol manual • Maks ${state.maksDurasi}s`;
    document.getElementById('pump-status-badge').className = `badge-solid ${state.pumpOn ? 'badge-green' : 'badge-dark'}`;
    document.getElementById('pump-status-text').textContent = state.pumpOn ? 'MENYEMPROT' : 'SIAGA';

    ['btn-mode-auto', 'modal-mode-auto'].forEach((id) => {
      document.getElementById(id).className = `seg-btn ${state.modeKerja === 'Auto' ? 'active-green' : ''}`;
    });
    ['btn-mode-manual', 'modal-mode-manual'].forEach((id) => {
      document.getElementById(id).className = `seg-btn ${state.modeKerja === 'Manual' ? 'active-green' : ''}`;
    });
    ['btn-pump-off', 'modal-pump-off'].forEach((id) => {
      document.getElementById(id).className = `seg-btn ${!state.pumpOn ? 'active-dark' : ''}`;
    });
    ['btn-pump-on', 'modal-pump-on'].forEach((id) => {
      document.getElementById(id).className = `seg-btn ${state.pumpOn ? 'active-dark' : ''}`;
    });

    // Desktop threshold & quick stats
    document.getElementById('desk-suhu-on').textContent = `${state.suhuOn.toFixed(1)} °C`;
    document.getElementById('desk-suhu-off').textContent = `${state.suhuOff.toFixed(1)} °C`;
    document.getElementById('desk-maks-durasi').textContent = `${state.maksDurasi} detik`;
    document.getElementById('desk-interval').textContent = `${state.intervalDb} detik`;

    const latestKg = state.harvestLogs.length > 0 ? parseFloat(state.harvestLogs[0].berat_kg) || 0 : 0;
    const totalKg = state.harvestLogs.reduce((a, b) => a + (parseFloat(b.berat_kg) || 0), 0);
    document.getElementById('quick-total-panen').textContent = `${totalKg.toFixed(1)} kg`;
    document.getElementById('quick-sensor-count').textContent = String(state.dbHistory.length);
    document.getElementById('quick-harvest-count').textContent = `${state.harvestLogs.length}x`;
    document.getElementById('quick-db-status').textContent = state.dbConnected ? 'Terhubung' : 'Offline';

    // Panen Sub-Tabs
    document.querySelectorAll('[data-panen-subtab]').forEach((b) => {
      b.classList.toggle('active', b.getAttribute('data-panen-subtab') === state.panenSubTab);
    });
    document.getElementById('panen-view-catat').classList.toggle('hidden', state.panenSubTab !== 'catat');
    document.getElementById('panen-view-analisis').classList.toggle('hidden', state.panenSubTab !== 'analisis');

    // Panen Summary & Active Batch Strip
    document.getElementById('panen-count-pill').textContent = `${state.harvestLogs.length} DATA`;
    document.getElementById('panen-latest-kg').textContent = latestKg.toFixed(1);
    document.getElementById('panen-total-kg').textContent = totalKg.toFixed(1);
    const activeAge = state.activeBatch ? calcDaysSince(state.activeBatch.tanggal_tanam) : null;
    if (activeAge !== null && activeAge >= 0) {
      document.getElementById('panen-third-label').textContent = 'UMUR SIKLUS';
      document.getElementById('panen-count-val').textContent = `H+${activeAge}`;
      document.getElementById('panen-third-unit').textContent = '';
      document.getElementById('panen-batch-strip-text').textContent =
        `${state.activeBatch.nama_batch} • Tanam ${formatShortDateId(state.activeBatch.tanggal_tanam)}`;
    } else {
      document.getElementById('panen-third-label').textContent = 'CATATAN';
      document.getElementById('panen-count-val').textContent = String(state.harvestLogs.length);
      document.getElementById('panen-third-unit').textContent = 'x';
      document.getElementById('panen-batch-strip-text').textContent = 'Belum ada periode tanam aktif';
    }

    // Harvest Form Mode (Total vs Per Rak)
    const isRackMode = state.harvestMode === 'rak';
    document.getElementById('harvest-mode-chip').textContent = isRackMode ? `Per Rak (${state.rackList.length})` : 'Mode Total';
    document.getElementById('harvest-total-wrap').classList.toggle('hidden', isRackMode);
    document.getElementById('harvest-rack-wrap').classList.toggle('hidden', !isRackMode);
    const rackBoxEl = document.getElementById('harvest-rack-inputs');
    const existingKeys = [...rackBoxEl.querySelectorAll('input[data-rack-name]')].map((i) => i.getAttribute('data-rack-name'));
    if (isRackMode && existingKeys.join('|') !== state.rackList.join('|')) {
      renderRackInputs('harvest-rack-inputs', state.rackList, null, updateRackSubmitLabel);
    }
    updateRackSubmitLabel();

    const akunHsSub = document.getElementById('akun-harvest-sub');
    if (akunHsSub) {
      const mText = isRackMode ? `Per Rak (${state.rackList.length})` : 'Mode Total';
      akunHsSub.textContent = state.activeBatch
        ? `${mText} • ${state.activeBatch.nama_batch}`
        : `${mText} • Belum ada periode tanam`;
    }

    renderHarvestAnalysis();

    // Data Summary
    const latestLog = hasTok && state.dbHistory.length > 0 ? state.dbHistory[0] : null;
    const lSuhu = latestLog ? (parseFloat(latestLog.suhu_celsius) || 0) : 0;
    const lHum = latestLog ? (parseFloat(latestLog.kelembaban_rh) || 0) : 0;
    const hasDataLog = latestLog !== null && lSuhu > 0;
    document.getElementById('data-temp-icon').className = `icon-box-sm mb-7 ${!hasDataLog ? 'bg-slate' : lSuhu >= state.suhuOn ? 'bg-red' : 'bg-orange'}`;
    document.getElementById('data-latest-temp').textContent = hasDataLog ? lSuhu.toFixed(1) : '--';
    document.getElementById('data-latest-hum').textContent = hasDataLog ? lHum.toFixed(1) : '--';
    const ivInfo = formatIntervalShort(state.intervalDb);
    document.getElementById('data-interval').textContent = ivInfo.val;
    document.getElementById('data-interval-unit').textContent = ivInfo.unit;
    const deskIv = document.getElementById('desk-interval');
    if (deskIv) deskIv.textContent = ivInfo.label;
    const akunIvSub = document.getElementById('akun-interval-sub');
    if (akunIvSub) akunIvSub.textContent = `Setiap ${ivInfo.label}`;
    const akunTokSub = document.getElementById('akun-token-sub');
    if (akunTokSub) {
      akunTokSub.textContent = isTokenValid(state.blynkToken)
        ? `Token aktif: ${state.blynkToken.slice(0, 6)}••••`
        : 'Belum diset — 1 token per akun';
    }
    document.getElementById('data-last-log').textContent = hasDataLog
      ? `Log terakhir: ${latestLog.jam_wib || '--:--:--'} WIB`
      : hasTok
        ? 'Log terakhir: menunggu data ESP32'
        : 'Perangkat belum dihubungkan (menu Akun)';

    // Akun Screen & Sidebar User
    document.getElementById('profile-name').textContent = state.user.nama;
    document.getElementById('profile-handle').textContent = `@${state.user.username}`;
    document.getElementById('akun-username-sub').textContent = `@${state.user.username}`;
    document.getElementById('sidebar-user-name').textContent = state.user.nama;
    document.getElementById('sidebar-user-handle').textContent = `@${state.user.username}`;
    const initials = (state.user.nama || 'TJ').slice(0, 2).toUpperCase();
    renderAvatar(document.getElementById('profile-avatar'), state.user.foto, initials);
    renderAvatar(document.getElementById('sidebar-avatar'), state.user.foto, initials);
    document.getElementById('akun-kontrol-sub').textContent =
      `ON ≥ ${state.suhuOn.toFixed(1)}°C • OFF ≤ ${state.suhuOff.toFixed(1)}°C • ${state.maksDurasi}s`;

    // Modal Kontrol Live Values
    document.getElementById('kontrol-suhu-on-val').textContent = `${state.suhuOn.toFixed(1)}°C`;
    document.getElementById('kontrol-suhu-off-val').textContent = `${state.suhuOff.toFixed(1)}°C`;

    renderSensorChart();
    renderHarvestBars();
    renderTables();
  }

  // ---- PDF REPORT GENERATOR (Separate Panen / Sensor, No klp6, Downloaded by @username) ----
  function generatePdfReport() {
    const now = new Date();
    const isPanen = state.reportType === 'panen';
    const periodLabel =
      state.reportPeriod === 'hari' ? 'Harian' : state.reportPeriod === 'bulan' ? 'Bulanan' : 'Tahunan';
    const periodDetail =
      state.reportPeriod === 'hari'
        ? now.toLocaleDateString('id-ID', { day: '2-digit', month: 'long', year: 'numeric' })
        : state.reportPeriod === 'bulan'
        ? now.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' })
        : String(now.getFullYear());
    const printedAt = now.toLocaleString('id-ID', {
      day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit',
    });

    const filteredHarvests = isPanen ? filterByPeriod(state.harvestLogs, ['waktu_input', 'tanggal'], state.reportPeriod) : [];
    const filteredSensors = !isPanen ? filterByPeriod(state.dbHistory, ['waktu_masuk', 'jam_wib'], state.reportPeriod) : [];
    const totalKg = filteredHarvests.reduce((a, i) => a + (parseFloat(i.berat_kg) || 0), 0);
    const avgKg = filteredHarvests.length > 0 ? totalKg / filteredHarvests.length : 0;
    const avgSuhu =
      filteredSensors.length > 0
        ? filteredSensors.reduce((a, r) => a + (parseFloat(r.suhu_celsius) || 0), 0) / filteredSensors.length
        : 0;
    const avgRh =
      filteredSensors.length > 0
        ? filteredSensors.reduce((a, r) => a + (parseFloat(r.kelembaban_rh) || 0), 0) / filteredSensors.length
        : 0;

    const kpiHtml = isPanen
      ? `<div class="kpi-grid">
          <div class="kpi-card"><div class="kpi-label">JUMLAH CATATAN</div><div class="kpi-value">${filteredHarvests.length}x</div></div>
          <div class="kpi-card kpi-hi"><div class="kpi-label">TOTAL HASIL PANEN</div><div class="kpi-value">${totalKg.toFixed(1)} kg</div></div>
          <div class="kpi-card"><div class="kpi-label">RATA-RATA / PANEN</div><div class="kpi-value">${avgKg.toFixed(1)} kg</div></div>
        </div>`
      : `<div class="kpi-grid">
          <div class="kpi-card"><div class="kpi-label">JUMLAH LOG SENSOR</div><div class="kpi-value">${filteredSensors.length}</div></div>
          <div class="kpi-card kpi-hi"><div class="kpi-label">RATA-RATA SUHU</div><div class="kpi-value">${avgSuhu.toFixed(1)} &deg;C</div></div>
          <div class="kpi-card"><div class="kpi-label">RATA-RATA KELEMBABAN</div><div class="kpi-value">${avgRh.toFixed(1)} %</div></div>
        </div>`;

    const batchMetaHtml =
      isPanen && state.activeBatch
        ? `<div><strong>Periode Tanam:</strong> ${escapeHtml(state.activeBatch.nama_batch)} (Tanam ${escapeHtml(formatShortDateId(state.activeBatch.tanggal_tanam))})</div>`
        : '';
    const tableHtml = isPanen
      ? `<h2>Rincian Database Panen (${periodLabel})</h2>
        <table>
          <thead><tr><th style="width:42px;text-align:center;">No</th><th style="width:130px;">Tanggal</th><th style="width:110px;">Berat Panen</th><th>Catatan &amp; Rincian Rak</th></tr></thead>
          <tbody>${
            filteredHarvests.length > 0
              ? filteredHarvests
                  .map((h, i) => {
                    const det = parseRackDetail(h.detail_rak);
                    const detStr = det
                      ? Object.entries(det)
                          .filter(([, v]) => parseFloat(v) > 0)
                          .map(([k, v]) => `${k}: ${parseFloat(v).toFixed(1)}kg`)
                          .join(' • ')
                      : '';
                    const noteOut = detStr
                      ? `[${detStr}] ${h.catatan && h.catatan !== '-' ? h.catatan : ''}`.trim()
                      : h.catatan || '-';
                    return `<tr><td style="text-align:center;color:#64748B;">${i + 1}</td><td>${escapeHtml(h.tanggal || h.waktu_input || '-')}</td><td><strong style="color:#15803D;">${(parseFloat(h.berat_kg) || 0).toFixed(1)} kg</strong></td><td>${escapeHtml(noteOut)}</td></tr>`;
                  })
                  .join('')
              : '<tr><td colspan="4" class="empty">Belum ada data panen pada periode ini.</td></tr>'
          }</tbody>
        </table>`
      : `<h2>Riwayat Pembacaan Sensor (${periodLabel})</h2>
        <table>
          <thead><tr><th style="width:42px;text-align:center;">No</th><th style="width:155px;">Waktu</th><th style="width:95px;">Suhu</th><th style="width:105px;">Kelembaban</th><th style="width:125px;">Status Pompa</th></tr></thead>
          <tbody>${
            filteredSensors.length > 0
              ? filteredSensors
                  .map((r, i) => {
                    const st = String(r.status_pompa || 'SIAGA').toUpperCase();
                    const aktif = st.includes('MENYEMPROT') || st.includes('AKTIF');
                    return `<tr><td style="text-align:center;color:#64748B;">${i + 1}</td><td>${escapeHtml(r.waktu_masuk || r.jam_wib || '-')}</td><td><strong>${(parseFloat(r.suhu_celsius) || 0).toFixed(1)} &deg;C</strong></td><td>${(parseFloat(r.kelembaban_rh) || 0).toFixed(1)} %</td><td><span class="badge ${aktif ? 'b-blue' : 'b-green'}">${escapeHtml(st)}</span></td></tr>`;
                  })
                  .join('')
              : '<tr><td colspan="5" class="empty">Belum ada riwayat sensor pada periode ini.</td></tr>'
          }</tbody>
        </table>`;

    const title = isPanen ? 'LAPORAN DATA PANEN' : 'LAPORAN DATA SENSOR';
    const docHtml = `<!DOCTYPE html><html lang="id"><head><meta charset="utf-8"/><title>${title} - ${periodLabel}</title>
      <style>
        @page{margin:22px;} *{box-sizing:border-box;}
        body{font-family:'Plus Jakarta Sans',Arial,sans-serif;color:#0F172A;margin:0;padding:18px;font-size:11.5px;}
        .banner{background:#15803D;color:#FFF;padding:18px 22px;border-radius:12px;display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;}
        .brand{font-size:10px;font-weight:700;letter-spacing:1.2px;color:#BBF7D0;margin-bottom:4px;}
        h1{margin:0;font-size:19px;}
        .pill{background:rgba(255,255,255,.18);border:1px solid rgba(255,255,255,.35);padding:6px 12px;border-radius:999px;font-size:11px;font-weight:700;text-align:right;}
        .meta{display:flex;justify-content:space-between;background:#F8FAFC;border:1px solid #CBD5E1;border-radius:10px;padding:11px 14px;margin-bottom:14px;font-size:11px;color:#334155;}
        .kpi-grid{display:flex;gap:10px;margin-bottom:16px;}
        .kpi-card{flex:1;background:#F8FAFC;border:1px solid #CBD5E1;border-radius:10px;padding:11px 13px;}
        .kpi-hi{background:#F0FDF4;border-color:#86EFAC;}
        .kpi-label{font-size:9.5px;font-weight:700;color:#475569;margin-bottom:4px;}
        .kpi-value{font-size:17px;font-weight:800;}
        .kpi-hi .kpi-value{color:#15803D;}
        h2{font-size:13px;margin:0 0 8px;padding-bottom:5px;border-bottom:2px solid #15803D;}
        table{width:100%;border-collapse:collapse;border:1px solid #CBD5E1;}
        th{background:#F1F5F9;color:#334155;text-align:left;padding:9px 10px;font-size:10.5px;border-bottom:1.5px solid #CBD5E1;text-transform:uppercase;}
        td{padding:8px 10px;border-bottom:1px solid #E2E8F0;font-size:11px;}
        tbody tr:nth-child(even){background:#F8FAFC;}
        .empty{text-align:center;color:#64748B;padding:18px;font-style:italic;}
        .badge{display:inline-block;padding:3px 8px;border-radius:999px;font-size:9.5px;font-weight:700;color:#FFF;}
        .b-green{background:#16A34A;} .b-blue{background:#0284C7;}
        .footer{margin-top:18px;padding-top:10px;border-top:1px solid #CBD5E1;display:flex;justify-content:space-between;font-size:10px;color:#475569;}
      </style></head><body>
        <div class="banner"><div><div class="brand">TANI JAMUR &bull; MONITORING &amp; CONTROL SYSTEM</div><h1>${title}</h1></div>
          <div class="pill">Periode ${periodLabel}<br/>${escapeHtml(periodDetail)}</div></div>
        <div class="meta"><div><strong>Downloaded by:</strong> ${escapeHtml(state.user.nama)} (@${escapeHtml(state.user.username)})</div>
          ${batchMetaHtml}
          <div><strong>Tanggal Cetak:</strong> ${escapeHtml(printedAt)} WIB</div></div>
        ${kpiHtml}${tableHtml}
        <div class="footer"><div>Dokumen resmi Sistem Monitoring Kumbung Tani Jamur</div><div>Downloaded by @${escapeHtml(state.user.username)}</div></div>
        <script>window.onload=function(){window.print();};</script>
      </body></html>`;

    const win = window.open('', '_blank', 'width=900,height=700');
    if (!win) {
      showToast('Pop-up diblokir browser. Izinkan pop-up untuk menyimpan PDF.', 'error');
      return;
    }
    win.document.open();
    win.document.write(docHtml);
    win.document.close();
    closeModals();
  }

  // ---- MODAL HELPERS ----
  function openModal(id) {
    document.getElementById(id).classList.remove('hidden');
  }
  function closeModals() {
    document.querySelectorAll('.modal-overlay').forEach((m) => m.classList.add('hidden'));
  }

  function startSyncLoop() {
    clearInterval(syncTimer);
    syncAll();
    syncTimer = setInterval(syncAll, 5000);
  }

  // ---- EVENT BINDING ----
  function bindEvents() {
    // Auth Tabs (with smooth sliding indicator & collapsible fields)
    document.querySelectorAll('[data-auth-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const nextTab = btn.getAttribute('data-auth-tab');
        if (nextTab === state.authTab) return;
        state.authTab = nextTab;
        const isReg = state.authTab === 'register';

        document.querySelectorAll('[data-auth-tab]').forEach((b) => b.classList.toggle('active', b === btn));
        document.getElementById('auth-tabs').classList.toggle('is-register', isReg);
        document.getElementById('group-nama').classList.toggle('open', isReg);
        document.getElementById('group-confirm').classList.toggle('open', isReg);
        document.getElementById('btn-open-reset').classList.toggle('is-hidden', isReg);

        const head = document.querySelector('.auth-card-head');
        head.classList.remove('auth-swap');
        void head.offsetWidth; // trigger reflow for smooth replay
        document.getElementById('auth-heading').textContent = isReg ? 'Buat Akun Petani' : 'Masuk Akun Petani';
        document.getElementById('auth-subtitle').textContent = isReg
          ? 'Daftar akun baru lalu aktivasi dengan kode subscribe.'
          : 'Silakan masuk untuk memantau suhu & kontrol kumbung.';
        head.classList.add('auth-swap');

        const pwInput = document.getElementById('auth-password');
        pwInput.placeholder = isReg ? 'Buat password' : 'Masukkan password';
        document.getElementById('btn-auth-label').textContent = isReg ? 'Daftar Akun' : 'Masuk ke Kumbung';
      });
    });

    // Toggle Password
    document.getElementById('btn-toggle-pw').addEventListener('click', () => {
      const inp = document.getElementById('auth-password');
      inp.type = inp.type === 'password' ? 'text' : 'password';
    });

    // Auth Submit
    document.getElementById('auth-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const username = document.getElementById('auth-username').value.trim();
      const password = document.getElementById('auth-password').value;
      const submitBtn = document.getElementById('btn-auth-submit');

      if (state.authTab === 'login') {
        if (!username || !password) return showToast('Username dan password wajib diisi.', 'error');
        submitBtn.disabled = true;
        const res = await apiPost('login', { username, password });
        submitBtn.disabled = false;

        if (res.ok && res.data.user) {
          const u = res.data.user;
          state.user = {
            username: u.username || username,
            nama: u.nama_lengkap || username,
            foto: u.foto_profil || null,
            blynk_token: (u.blynk_token || '').trim(),
            alertSuhu: u.alert_suhu_kritis !== undefined ? Boolean(Number(u.alert_suhu_kritis)) : true,
            alertKering: u.alert_udara_kering !== undefined ? Boolean(Number(u.alert_udara_kering)) : true,
            bahasa: u.bahasa || 'Indonesia',
          };
          state.blynkToken = state.user.blynk_token;
          state.harvestMode = u.harvest_mode === 'rak' ? 'rak' : 'total';
          try {
            const parsedRacks = typeof u.rack_list === 'string' ? JSON.parse(u.rack_list) : u.rack_list;
            if (Array.isArray(parsedRacks) && parsedRacks.length > 0) state.rackList = parsedRacks;
          } catch (_) {}
          state.iotOnline = null;
          state.temp = 0;
          state.hum = 0;
          state.pumpOn = false;
          state.dbHistory = [];
          state.harvestLogs = [];
          state.batches = [];
          state.activeBatch = null;
          state.analysisBatchId = 'aktif';
          state.loggedIn = true;
          persistUser();
          renderAll();
          startSyncLoop();
          showToast(`Selamat datang, ${state.user.nama}!`, 'success');
        } else if (res.data && res.data.needs_activation) {
          state.pendingUsername = res.data.username || username;
          document.getElementById('activate-username-label').textContent = state.pendingUsername;
          openModal('modal-activate');
        } else if (res.offline && username === 'petani_jamur_klp6' && password === 'jamurklp6') {
          state.loggedIn = true;
          persistUser();
          renderAll();
          startSyncLoop();
          showToast('Masuk dalam mode lokal (server offline).', 'info');
        } else if (res.offline) {
          showToast('Gagal terhubung ke server hosting (cek koneksi / CORS api.php).', 'error');
        } else {
          showToast((res.data && res.data.message) || 'Username atau password salah!', 'error');
        }
      } else {
        const nama = document.getElementById('auth-nama').value.trim();
        const confirm = document.getElementById('auth-confirm').value;
        if (!nama || !username || !password || !confirm) return showToast('Semua kolom wajib diisi.', 'error');
        if (username.length < 4) return showToast('Username minimal 4 karakter.', 'error');
        if (password.length < 6) return showToast('Password minimal 6 karakter.', 'error');
        if (password !== confirm) return showToast('Konfirmasi password tidak cocok.', 'error');

        submitBtn.disabled = true;
        const res = await apiPost('register', { nama_lengkap: nama, username, password });
        submitBtn.disabled = false;
        if (res.ok) {
          state.pendingUsername = res.data.username || username;
          document.getElementById('activate-username-label').textContent = state.pendingUsername;
          document.getElementById('activate-code-input').value = '';
          openModal('modal-activate');
          showToast(res.data.message || 'Pendaftaran berhasil!', 'success');
        } else {
          showToast((res.data && res.data.message) || 'Gagal mendaftarkan akun.', 'error');
        }
      }
    });

    // Activate Account
    document.getElementById('btn-activate-submit').addEventListener('click', async () => {
      const code = document.getElementById('activate-code-input').value.trim();
      if (!code) return showToast('Masukkan kode rahasia subscribe.', 'error');
      const res = await apiPost('activate', { username: state.pendingUsername, code });
      if (res.ok && res.data.user) {
        const u = res.data.user;
        state.user = {
          username: u.username,
          nama: u.nama_lengkap,
          foto: u.foto_profil || null,
          blynk_token: (u.blynk_token || '').trim(),
          alertSuhu: Boolean(Number(u.alert_suhu_kritis ?? 1)),
          alertKering: Boolean(Number(u.alert_udara_kering ?? 1)),
          bahasa: u.bahasa || 'Indonesia',
        };
        state.blynkToken = state.user.blynk_token;
        state.iotOnline = null;
        state.temp = 0;
        state.hum = 0;
        state.pumpOn = false;
        state.dbHistory = [];
        state.harvestLogs = [];
        state.loggedIn = true;
        persistUser();
        closeModals();
        renderAll();
        startSyncLoop();
        showToast('Akun berhasil diaktifkan!', 'success');
      } else {
        showToast((res.data && res.data.message) || 'Kode rahasia salah!', 'error');
      }
    });

    // Reset Password Modal
    document.getElementById('btn-open-reset').addEventListener('click', () => {
      document.getElementById('reset-username').value = document.getElementById('auth-username').value.trim();
      document.getElementById('reset-code').value = '';
      document.getElementById('reset-new-pw').value = '';
      openModal('modal-reset');
    });
    document.getElementById('btn-reset-submit').addEventListener('click', async () => {
      const username = document.getElementById('reset-username').value.trim();
      const code = document.getElementById('reset-code').value.trim();
      const new_password = document.getElementById('reset-new-pw').value;
      if (!username || !code || !new_password) return showToast('Semua kolom wajib diisi.', 'error');
      const res = await apiPost('reset_password', { username, code, new_password });
      if (res.ok) {
        closeModals();
        showToast(res.data.message || 'Password berhasil direset!', 'success');
      } else {
        showToast((res.data && res.data.message) || 'Gagal mereset password.', 'error');
      }
    });

    // Tab Navigation (Sidebar & Bottom Nav & Jump buttons)
    document.querySelectorAll('[data-tab], [data-tab-jump]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.activeTab = btn.getAttribute('data-tab') || btn.getAttribute('data-tab-jump');
        renderAll();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
    });

    // Mode & Pump Controls
    document.querySelectorAll('[data-mode]').forEach((btn) => {
      btn.addEventListener('click', () => handleChangeMode(btn.getAttribute('data-mode')));
    });
    document.querySelectorAll('[data-pump]').forEach((btn) => {
      btn.addEventListener('click', () => handleTogglePump(parseInt(btn.getAttribute('data-pump'), 10)));
    });

    // Range Tabs
    document.querySelectorAll('.range-tabs').forEach((grp) => {
      const key = grp.getAttribute('data-range-group');
      grp.querySelectorAll('.range-tab').forEach((btn) => {
        btn.addEventListener('click', () => {
          grp.querySelectorAll('.range-tab').forEach((b) => b.classList.remove('active'));
          btn.classList.add('active');
          if (key === 'panen') state.panenRange = btn.getAttribute('data-range');
          else state.dataRange = btn.getAttribute('data-range');
          renderTables();
        });
      });
    });

    // Panen Sub-Tab Switch & Analysis Batch Select
    document.querySelectorAll('[data-panen-subtab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.panenSubTab = btn.getAttribute('data-panen-subtab') || 'catat';
        renderAll();
      });
    });
    document.getElementById('analysis-batch-select').addEventListener('change', (e) => {
      state.analysisBatchId = e.target.value;
      renderHarvestAnalysis();
    });

    // Custom themed dropdown toggle / click-outside / Escape
    const anaDdWrap = document.getElementById('analysis-dropdown');
    const anaDdBtn = document.getElementById('analysis-dropdown-btn');
    if (anaDdWrap && anaDdBtn) {
      anaDdBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        const isOpen = anaDdWrap.classList.toggle('open');
        anaDdBtn.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
      });
      document.addEventListener('click', (e) => {
        if (!anaDdWrap.contains(e.target)) {
          anaDdWrap.classList.remove('open');
          anaDdBtn.setAttribute('aria-expanded', 'false');
        }
      });
      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && anaDdWrap.classList.contains('open')) {
          anaDdWrap.classList.remove('open');
          anaDdBtn.setAttribute('aria-expanded', 'false');
          anaDdBtn.focus();
        }
      });
    }

    // Harvest Form (1 hari 1 kali input — mendukung Total & Per Rak!)
    document.getElementById('harvest-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      let berat = 0;
      let catatan = '-';
      let detailRakObj = null;
      const modeCatat = state.harvestMode === 'rak' ? 'rak' : 'total';

      if (modeCatat === 'rak') {
        detailRakObj = {};
        document.querySelectorAll('#harvest-rack-inputs input[data-rack-name]').forEach((inp) => {
          const val = parseFloat(inp.value);
          if (!Number.isNaN(val) && val > 0) {
            detailRakObj[inp.getAttribute('data-rack-name')] = Math.round(val * 100) / 100;
            berat += val;
          }
        });
        berat = Math.round(berat * 100) / 100;
        catatan = document.getElementById('input-catatan-rak').value.trim() || '-';
        if (berat <= 0) return showToast('Isi minimal 1 rak dengan berat > 0 kg.', 'error');
      } else {
        berat = parseFloat(document.getElementById('input-berat').value);
        catatan = document.getElementById('input-catatan').value.trim() || '-';
        if (!berat || berat <= 0) return showToast('Masukkan berat panen yang valid.', 'error');
      }

      const now = new Date();
      const todayParts = { y: now.getFullYear(), m: now.getMonth(), d: now.getDate() };
      const alreadyExists = state.harvestLogs.some((item) => {
        const p = parseItemDate(item.waktu_input) || parseItemDate(item.tanggal);
        return isSameDay(p, todayParts);
      });
      if (alreadyExists) {
        return showToast('Input panen hari ini sudah ada. Gunakan tombol Edit pada Database Panen.', 'error');
      }

      const tanggal = now.toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' });
      const payload = {
        username: state.user.username,
        id_siklus: state.activeBatch ? state.activeBatch.id_siklus : null,
        tanggal,
        berat_kg: berat,
        mode_catat: modeCatat,
        detail_rak: detailRakObj ? JSON.stringify(detailRakObj) : null,
        catatan,
      };
      const res = await apiPost('save_harvest', payload);
      if (res.ok) {
        state.harvestLogs.unshift({
          ...payload,
          id_panen: res.data && res.data.id_panen ? res.data.id_panen : undefined,
          waktu_input: now.toISOString().slice(0, 19).replace('T', ' '),
        });
        document.getElementById('input-berat').value = '';
        document.getElementById('input-catatan').value = '';
        document.getElementById('input-catatan-rak').value = '';
        document.querySelectorAll('#harvest-rack-inputs input[data-rack-name]').forEach((i) => { i.value = ''; });
        renderAll();
        showToast(`Panen ${berat.toFixed(1)} kg tersimpan ke database!`, 'success');
        syncAll();
      } else if (res.status === 409 || (res.data && res.data.duplicate)) {
        showToast((res.data && res.data.message) || 'Input panen hari ini sudah ada.', 'error');
        syncAll();
      } else {
        showToast((res.data && res.data.message) || 'Gagal menyimpan data panen.', 'error');
      }
    });

    // Save Edited Harvest (Total & Per Rak)
    document.getElementById('btn-save-edit-harvest').addEventListener('click', async () => {
      const id = state.editingHarvestId;
      if (!id) return;
      const catatan = document.getElementById('edit-harvest-catatan').value.trim() || '-';
      let berat = 0;
      const body = { id_panen: id, username: state.user.username, catatan };

      if (state.editingHarvestMode === 'rak') {
        const det = {};
        document.querySelectorAll('#edit-rack-inputs input[data-rack-name]').forEach((inp) => {
          const v = parseFloat(inp.value);
          if (!Number.isNaN(v) && v > 0) {
            det[inp.getAttribute('data-rack-name')] = Math.round(v * 100) / 100;
            berat += v;
          }
        });
        berat = Math.round(berat * 100) / 100;
        if (berat <= 0) return showToast('Isi minimal 1 rak dengan berat > 0 kg.', 'error');
        body.berat_kg = berat;
        body.mode_catat = 'rak';
        body.detail_rak = JSON.stringify(det);
      } else {
        berat = parseFloat(document.getElementById('edit-harvest-berat').value);
        if (!berat || berat <= 0) return showToast('Masukkan berat panen yang valid.', 'error');
        body.berat_kg = berat;
      }

      const res = await apiPost('update_harvest', body);
      if (res.ok) {
        state.harvestLogs = state.harvestLogs.map((x) =>
          Number(x.id_panen) === id
            ? { ...x, berat_kg: berat, catatan, ...(body.detail_rak !== undefined ? { detail_rak: body.detail_rak, mode_catat: 'rak' } : {}) }
            : x
        );
        closeModals();
        renderAll();
        showToast('Data panen berhasil diperbarui.', 'success');
      } else {
        showToast((res.data && res.data.message) || 'Gagal memperbarui data panen.', 'error');
      }
    });

    // Actions (Modals, Sync, Toggle Alert, Logout)
    document.querySelectorAll('[data-action]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const act = btn.getAttribute('data-action');
        if (act === 'open-kontrol') {
          document.getElementById('kontrol-durasi-input').value = String(state.maksDurasi);
          openModal('modal-kontrol');
        } else if (act === 'open-profile') {
          state.tempFotoInput = state.user.foto || null;
          document.getElementById('profile-nama-input').value = state.user.nama;
          renderAvatar(document.getElementById('profile-preview'), state.tempFotoInput, (state.user.nama || 'P6').slice(0, 2).toUpperCase());
          document.getElementById('pick-photo-label').textContent = state.tempFotoInput ? 'Ganti Foto Profil' : 'Pilih Foto Profil';
          document.getElementById('btn-remove-photo').classList.toggle('hidden', !state.tempFotoInput);
          openModal('modal-profile');
        } else if (act === 'open-harvest-settings') {
          state.hsCreatingNew = false;
          renderHarvestSettingsModal();
          openModal('modal-harvest-settings');
        } else if (act === 'open-interval') {
          state.tempIntervalSec = state.intervalDb || 60;
          const isPreset = [60, 120, 300, 600].includes(state.tempIntervalSec);
          document.querySelectorAll('[data-interval-sec]').forEach((b) => {
            b.classList.toggle('active', parseInt(b.getAttribute('data-interval-sec'), 10) === state.tempIntervalSec);
          });
          const cInput = document.getElementById('interval-custom-input');
          cInput.value = isPreset ? '' : String(Math.max(1, Math.round(state.tempIntervalSec / 60)));
          openModal('modal-interval');
        } else if (act === 'open-token') {
          document.getElementById('token-input').value = state.blynkToken || '';
          openModal('modal-token');
        } else if (act === 'open-report') {
          openModal('modal-report');
        } else if (act === 'refresh-db') {
          await syncAll();
          showToast('Data terbaru dari server berhasil dimuat!', 'success');
        } else if (act === 'logout') {
          clearInterval(syncTimer);
          localStorage.removeItem('tani_jamur_user');
          state.loggedIn = false;
          state.blynkToken = '';
          state.iotOnline = null;
          state.temp = 0;
          state.hum = 0;
          state.pumpOn = false;
          state.dbHistory = [];
          state.harvestLogs = [];
          state.batches = [];
          state.activeBatch = null;
          state.harvestMode = 'total';
          state.rackList = ['Rak 1', 'Rak 2', 'Rak 3', 'Rak 4'];
          state.activeTab = 'kumbung';
          renderAll();
        }
      });
    });

    // Profile Photo Picker (Compress to JPEG Base64 for MySQL storage)
    document.getElementById('profile-photo-input').addEventListener('change', (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = (ev) => {
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement('canvas');
          const size = 256;
          canvas.width = size;
          canvas.height = size;
          const ctx = canvas.getContext('2d');
          const side = Math.min(img.width, img.height);
          const sx = (img.width - side) / 2;
          const sy = (img.height - side) / 2;
          ctx.drawImage(img, sx, sy, side, side, 0, 0, size, size);
          state.tempFotoInput = canvas.toDataURL('image/jpeg', 0.65);
          renderAvatar(document.getElementById('profile-preview'), state.tempFotoInput, 'P6');
          document.getElementById('pick-photo-label').textContent = 'Ganti Foto Profil';
          document.getElementById('btn-remove-photo').classList.remove('hidden');
        };
        img.src = ev.target.result;
      };
      reader.readAsDataURL(file);
    });
    document.getElementById('btn-remove-photo').addEventListener('click', () => {
      state.tempFotoInput = null;
      renderAvatar(document.getElementById('profile-preview'), null, (state.user.nama || 'P6').slice(0, 2).toUpperCase());
      document.getElementById('pick-photo-label').textContent = 'Pilih Foto Profil';
      document.getElementById('btn-remove-photo').classList.add('hidden');
    });
    document.getElementById('btn-save-profile').addEventListener('click', async () => {
      const nama = document.getElementById('profile-nama-input').value.trim();
      if (!nama) return showToast('Nama tidak boleh kosong.', 'error');
      state.user.nama = nama;
      state.user.foto = state.tempFotoInput;
      persistUser();
      closeModals();
      renderAll();
      const res = await apiPost('update_account', {
        username: state.user.username,
        nama_lengkap: state.user.nama,
        alert_suhu_kritis: state.user.alertSuhu ? 1 : 0,
        alert_udara_kering: state.user.alertKering ? 1 : 0,
        bahasa: state.user.bahasa,
        foto_profil: state.user.foto || '',
      });
      showToast(res.ok ? 'Nama & foto profil tersimpan ke database.' : 'Profil tersimpan lokal (server offline).', res.ok ? 'success' : 'info');
    });

    // Kontrol Modal Stepper & Durasi
    document.querySelectorAll('[data-step]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const [target, d] = btn.getAttribute('data-step').split(':');
        handleStepSuhu(target, parseFloat(d));
      });
    });
    document.getElementById('btn-save-durasi').addEventListener('click', handleSaveDurasi);

    // Harvest Settings & Periode Tanam Modal Handlers (1 Periode = 1 Mode Tetap)
    function isActiveBatchLocked() {
      if (!state.activeBatch) return false;
      return state.harvestLogs.some((h) => Number(h.id_siklus) === Number(state.activeBatch.id_siklus));
    }

    function renderHarvestSettingsModal() {
      const ab = state.activeBatch;
      const locked = !state.hsCreatingNew && isActiveBatchLocked();
      state.tempHsMode = state.hsCreatingNew ? (state.tempHsMode || 'total') : (ab ? (ab.mode_catat === 'rak' ? 'rak' : 'total') : state.harvestMode);
      const racksNow = state.hsCreatingNew
        ? Math.max(1, parseInt(document.getElementById('hs-rack-count').value, 10) || state.rackList.length || 4)
        : (ab && Array.isArray(ab.rack_list) && ab.rack_list.length > 0 ? ab.rack_list.length : state.rackList.length || 4);

      document.getElementById('hs-modal-title').textContent = state.hsCreatingNew
        ? 'Buat Periode Tanam Baru'
        : 'Pengaturan Panen & Periode';
      document.getElementById('hs-lock-notice').classList.toggle('hidden', !locked);
      document.getElementById('hs-mode-group').classList.toggle('is-locked', locked);
      document.getElementById('hs-mode-total').className = `seg-btn ${state.tempHsMode === 'total' ? 'active-green' : ''}`;
      document.getElementById('hs-mode-rak').className = `seg-btn ${state.tempHsMode === 'rak' ? 'active-green' : ''}`;
      document.getElementById('hs-rack-config').classList.toggle('hidden', state.tempHsMode !== 'rak');
      const rcInp = document.getElementById('hs-rack-count');
      rcInp.disabled = locked;
      rcInp.value = String(racksNow);
      renderRackPreviewChips(racksNow);

      if (state.hsCreatingNew) {
        document.getElementById('hs-batch-name').value = `Periode ${new Date().toLocaleDateString('id-ID', { month: 'short', year: 'numeric' })}`;
        document.getElementById('hs-batch-date').value = new Date().toISOString().slice(0, 10);
        document.getElementById('hs-batch-baglog').value = '';
        document.getElementById('btn-save-harvest-settings').textContent = 'Buat Periode Baru';
        document.getElementById('btn-start-new-batch').textContent = 'Batal';
        document.getElementById('btn-start-new-batch').classList.remove('hidden');
        document.getElementById('hs-btn-row').classList.remove('single');
      } else {
        document.getElementById('hs-batch-name').value = ab ? ab.nama_batch : `Periode ${new Date().toLocaleDateString('id-ID', { month: 'short', year: 'numeric' })}`;
        document.getElementById('hs-batch-date').value = ab ? ab.tanggal_tanam : new Date().toISOString().slice(0, 10);
        document.getElementById('hs-batch-baglog').value = ab && parseInt(ab.jumlah_baglog, 10) > 0 ? String(ab.jumlah_baglog) : '';
        document.getElementById('btn-save-harvest-settings').textContent = 'Simpan';
        document.getElementById('btn-start-new-batch').textContent = '+ Periode Baru';
        document.getElementById('btn-start-new-batch').classList.toggle('hidden', !ab);
        document.getElementById('hs-btn-row').classList.toggle('single', !ab);
      }
    }

    document.querySelectorAll('[data-hs-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (!state.hsCreatingNew && isActiveBatchLocked()) return;
        state.tempHsMode = btn.getAttribute('data-hs-mode') === 'rak' ? 'rak' : 'total';
        document.getElementById('hs-mode-total').className = `seg-btn ${state.tempHsMode === 'total' ? 'active-green' : ''}`;
        document.getElementById('hs-mode-rak').className = `seg-btn ${state.tempHsMode === 'rak' ? 'active-green' : ''}`;
        document.getElementById('hs-rack-config').classList.toggle('hidden', state.tempHsMode !== 'rak');
      });
    });
    document.getElementById('hs-rack-count').addEventListener('input', (e) => {
      const n = parseInt(e.target.value, 10);
      renderRackPreviewChips(Number.isFinite(n) ? n : 0);
    });
    const saveHarvestSettingsAndBatch = async (isNewBatch) => {
      const rawCount = parseInt(document.getElementById('hs-rack-count').value, 10);
      if (state.tempHsMode === 'rak' && (!Number.isFinite(rawCount) || rawCount < 1)) {
        return showToast('Masukkan jumlah rak minimal 1.', 'error');
      }
      const count = Number.isFinite(rawCount) && rawCount > 0 ? rawCount : (state.rackList.length || 4);
      const finalRacks = Array.from({ length: count }, (_, i) => `Rak ${i + 1}`);
      const bName = document.getElementById('hs-batch-name').value.trim();
      const bDate = document.getElementById('hs-batch-date').value;
      const bBaglog = Math.max(0, parseInt(document.getElementById('hs-batch-baglog').value, 10) || 0);

      if (!bName || !bDate) {
        return showToast('Nama periode dan tanggal tanam wajib diisi.', 'error');
      }

      const bRes = await apiPost('save_batch', {
        username: state.user.username,
        id_siklus: !isNewBatch && state.activeBatch ? state.activeBatch.id_siklus : 0,
        is_new: isNewBatch ? 1 : 0,
        nama_batch: bName,
        tanggal_tanam: bDate,
        jumlah_baglog: bBaglog,
        mode_catat: state.tempHsMode,
        rack_list: finalRacks,
      });
      if (!bRes.ok) return showToast((bRes.data && bRes.data.message) || 'Gagal menyimpan periode tanam.', 'error');

      state.hsCreatingNew = false;
      closeModals();
      await syncAll();
      showToast(isNewBatch ? 'Periode tanam baru dimulai!' : 'Pengaturan panen & periode tanam tersimpan!', 'success');
    };
    document.getElementById('btn-save-harvest-settings').addEventListener('click', () => {
      saveHarvestSettingsAndBatch(state.hsCreatingNew);
    });
    document.getElementById('btn-start-new-batch').addEventListener('click', () => {
      if (state.hsCreatingNew) {
        state.hsCreatingNew = false;
        renderHarvestSettingsModal();
        return;
      }
      if (!window.confirm('Buat periode tanam baru? Periode aktif sekarang akan disimpan sebagai selesai.')) return;
      state.hsCreatingNew = true;
      renderHarvestSettingsModal();
    });

    // Interval Kirim ESP32 Modal (Presets + Custom Menit)
    document.querySelectorAll('[data-interval-sec]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.tempIntervalSec = parseInt(btn.getAttribute('data-interval-sec'), 10) || 60;
        document.getElementById('interval-custom-input').value = '';
        document.querySelectorAll('[data-interval-sec]').forEach((b) => b.classList.toggle('active', b === btn));
      });
    });
    document.getElementById('interval-custom-input').addEventListener('input', (e) => {
      if (e.target.value.trim() !== '') {
        document.querySelectorAll('[data-interval-sec]').forEach((b) => b.classList.remove('active'));
      }
    });
    document.getElementById('btn-save-interval').addEventListener('click', async () => {
      const customRaw = document.getElementById('interval-custom-input').value.trim();
      let val = state.tempIntervalSec || 60;
      if (customRaw !== '') {
        const menit = parseFloat(customRaw);
        if (!Number.isFinite(menit) || menit < 1 || menit > 60) {
          return showToast('Masukkan waktu antara 1 hingga 60 menit.', 'error');
        }
        val = Math.round(menit * 60);
      }
      state.intervalDb = val;
      state.lastControlAt = Date.now();
      closeModals();
      renderAll();
      const res = await apiPost('update_config', { interval_kirim_dtk: val });
      showToast(
        res.ok
          ? `Interval kirim ESP32 disimpan: ${formatIntervalShort(val).label}.`
          : (res.data && res.data.message) || 'Gagal menyimpan interval ke server.',
        res.ok ? 'success' : 'error'
      );
    });

    // Token Save (1 token per akun, tersimpan di MySQL)
    document.getElementById('btn-save-token').addEventListener('click', async () => {
      const t = document.getElementById('token-input').value.trim();
      state.blynkToken = t;
      state.user.blynk_token = t;
      state.iotOnline = null;
      state.temp = 0;
      state.hum = 0;
      state.pumpOn = false;
      state.dbHistory = [];
      persistUser();
      closeModals();
      renderAll();
      const res = await apiPost('update_account', {
        username: state.user.username,
        nama_lengkap: state.user.nama,
        alert_suhu_kritis: state.user.alertSuhu ? 1 : 0,
        alert_udara_kering: state.user.alertKering ? 1 : 0,
        bahasa: state.user.bahasa,
        blynk_token: t,
      });
      syncAll();
      showToast(
        res.ok
          ? t ? 'Token Blynk tersimpan untuk akun ini!' : 'Token Blynk dikosongkan.'
          : 'Token tersimpan lokal (server offline).',
        res.ok ? 'success' : 'info'
      );
    });

    // PDF Report Modal Options
    document.querySelectorAll('[data-report-type]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.reportType = btn.getAttribute('data-report-type');
        document.querySelectorAll('[data-report-type]').forEach((b) => b.classList.toggle('active', b === btn));
        document.getElementById('btn-download-pdf').textContent = `Download PDF ${state.reportType === 'panen' ? 'Data Panen' : 'Data Sensor'}`;
      });
    });
    document.querySelectorAll('[data-report-period]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.reportPeriod = btn.getAttribute('data-report-period');
        document.querySelectorAll('[data-report-period]').forEach((b) => b.classList.toggle('active', b === btn));
      });
    });
    document.getElementById('btn-download-pdf').addEventListener('click', generatePdfReport);

    // Close modals
    document.querySelectorAll('[data-close-modal]').forEach((btn) => btn.addEventListener('click', closeModals));
    document.querySelectorAll('.modal-overlay').forEach((overlay) => {
      overlay.addEventListener('click', (e) => {
        if (e.target === overlay) closeModals();
      });
    });
  }

  // ---- SPLASH INTRO ----
  function initSplashScreen() {
    const splash = document.getElementById('splash-screen');
    if (!splash) {
      document.body.classList.remove('splash-active');
      return;
    }

    let dismissed = false;
    let timerId = null;

    const dismissSplash = () => {
      if (dismissed) return;
      dismissed = true;
      if (timerId) clearTimeout(timerId);
      splash.classList.add('is-leaving');
      document.body.classList.remove('splash-active');
      window.removeEventListener('keydown', onKeySkip);
      setTimeout(() => {
        splash.remove();
      }, 620);
    };

    const onKeySkip = (e) => {
      if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') {
        dismissSplash();
      }
    };

    splash.addEventListener('click', dismissSplash);
    window.addEventListener('keydown', onKeySkip);
    timerId = setTimeout(dismissSplash, 2550);
  }

  // ---- MOBILE KEYBOARD VIEWPORT HANDLER ----
  function initKeyboardHandler() {
    const root = document.documentElement;
    const isTextField = (el) => {
      if (!el || !el.tagName) return false;
      const tag = el.tagName.toUpperCase();
      if (tag === 'TEXTAREA' || tag === 'SELECT') return true;
      if (tag === 'INPUT') {
        const type = (el.getAttribute('type') || 'text').toLowerCase();
        return !['checkbox', 'radio', 'file', 'button', 'submit', 'reset', 'hidden', 'range', 'color'].includes(type);
      }
      return el.isContentEditable === true;
    };

    let baseInnerHeight = window.innerHeight;
    let lastInnerWidth = window.innerWidth;
    let focusedEl = null;
    let blurTimer = null;
    let scrollTimers = [];

    const clearScrollTimers = () => {
      scrollTimers.forEach((t) => clearTimeout(t));
      scrollTimers = [];
    };

    const getVisibleHeight = () => {
      const vv = window.visualViewport;
      return vv ? vv.height : window.innerHeight;
    };

    const updateViewportVars = () => {
      if (window.innerWidth !== lastInnerWidth) {
        lastInnerWidth = window.innerWidth;
        baseInnerHeight = window.innerHeight;
      }

      const vv = window.visualViewport;
      const vh = vv ? vv.height : window.innerHeight;
      const offsetTop = vv ? vv.offsetTop : 0;

      // Exact keyboard overlap without double-padding when browser already resizes layout viewport
      const kbOffset = Math.max(0, Math.round(window.innerHeight - (vh + offsetTop)));
      root.style.setProperty('--vv-height', `${Math.round(vh)}px`);
      root.style.setProperty('--kb-offset', `${kbOffset > 60 ? kbOffset : 0}px`);

      if (!focusedEl) {
        baseInnerHeight = Math.max(window.innerHeight, baseInnerHeight);
      }

      const shrunkBy = Math.max(0, baseInnerHeight - window.innerHeight);
      const isMobileWidth = window.innerWidth < 900;
      const kbLikelyOpen = Boolean(
        isMobileWidth && (kbOffset > 80 || (focusedEl && (shrunkBy > 100 || isTextField(focusedEl))))
      );
      document.body.classList.toggle('keyboard-open', kbLikelyOpen);

      if (focusedEl && kbLikelyOpen) {
        scrollFocusedIntoView(focusedEl);
      }
    };

    const scrollFocusedIntoView = (el) => {
      if (!el || !document.body.contains(el)) return;
      const sheet = el.closest('.modal-sheet');
      const vv = window.visualViewport;
      const visibleTop = vv ? vv.offsetTop : 0;
      const visibleHeight = getVisibleHeight();
      const visibleBottom = visibleTop + visibleHeight;

      if (sheet) {
        const elRect = el.getBoundingClientRect();
        const sheetRect = sheet.getBoundingClientRect();
        const actionBtn = sheet.querySelector('.btn-save-full');
        const targetBottom = actionBtn && el.closest('.durasi-card') == null
          ? Math.min(actionBtn.getBoundingClientRect().bottom + 12, sheetRect.bottom)
          : elRect.bottom + 16;

        const viewTop = Math.max(sheetRect.top, visibleTop + 12);
        const viewBottom = Math.min(sheetRect.bottom, visibleBottom - 12);

        if (elRect.top < viewTop + 12) {
          sheet.scrollTop += elRect.top - (viewTop + 16);
        } else if (targetBottom > viewBottom) {
          const delta = Math.min(targetBottom - viewBottom + 12, elRect.top - (viewTop + 16));
          if (delta > 0) sheet.scrollTop += delta;
        } else if (elRect.bottom + 16 > viewBottom) {
          sheet.scrollTop += elRect.bottom + 20 - viewBottom;
        }
        return;
      }

      if (window.innerWidth >= 900) return;
      const elRect = el.getBoundingClientRect();
      const card = el.closest('.card, .auth-card');
      const safeBottom = visibleBottom - 24;
      const safeTop = visibleTop + 18;

      if (elRect.bottom > safeBottom || elRect.top < safeTop) {
        try {
          el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        } catch (_) {
          window.scrollBy(0, elRect.top - safeTop - visibleHeight * 0.25);
        }
      } else if (card) {
        const submitBtn = card.querySelector('.btn-save-full, .btn-primary-full');
        if (submitBtn) {
          const btnRect = submitBtn.getBoundingClientRect();
          if (btnRect.bottom > safeBottom && elRect.top - safeTop > btnRect.bottom - safeBottom) {
            window.scrollBy({ top: btnRect.bottom - safeBottom + 12, behavior: 'smooth' });
          }
        }
      }
    };

    const scheduleScroll = (el) => {
      clearScrollTimers();
      [80, 220, 420].forEach((delay) => {
        scrollTimers.push(
          setTimeout(() => {
            if (focusedEl === el) {
              updateViewportVars();
              scrollFocusedIntoView(el);
            }
          }, delay)
        );
      });
    };

    document.addEventListener('focusin', (e) => {
      if (!isTextField(e.target)) return;
      if (blurTimer) {
        clearTimeout(blurTimer);
        blurTimer = null;
      }
      focusedEl = e.target;
      updateViewportVars();
      scheduleScroll(focusedEl);
    });

    document.addEventListener('focusout', () => {
      if (blurTimer) clearTimeout(blurTimer);
      blurTimer = setTimeout(() => {
        const active = document.activeElement;
        if (!isTextField(active)) {
          focusedEl = null;
          clearScrollTimers();
          updateViewportVars();
        }
      }, 140);
    });

    if (window.visualViewport) {
      window.visualViewport.addEventListener('resize', updateViewportVars);
      window.visualViewport.addEventListener('scroll', updateViewportVars);
    }
    window.addEventListener('resize', updateViewportVars);
    window.addEventListener('orientationchange', () => {
      setTimeout(() => {
        baseInnerHeight = window.innerHeight;
        updateViewportVars();
      }, 250);
    });

    updateViewportVars();
  }

  // ---- INIT ----
  hydrateIcons();
  loadPersistedUser();
  bindEvents();
  initKeyboardHandler();
  renderAll();
  initSplashScreen();
  if (state.loggedIn) startSyncLoop();
})();

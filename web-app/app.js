/**
 * TANI JAMUR — RESPONSIVE WEB APPLICATION
 * Mobile (<900px) identik dengan aplikasi Android | Desktop (>=900px) Dashboard lengkap
 * Terhubung langsung ke api.php (MySQL Hosting) & Blynk Cloud REST API (V1–V7).
 */
(() => {
  'use strict';

  const BLYNK_BASE_URL = 'https://blynk.cloud/external/api';
  const DEFAULT_BLYNK_TOKEN = 'DRz1yuW6X1N7tsC-39DsSSnRx54YlB1b';
  const DEFAULT_HOSTING_API = 'http://kumbungjamurklp6.trpl24ab.com/api.php';

  // Gunakan /api.php (same-origin) di hosting cPanel maupun dev_server.py lokal agar bebas CORS
  const HOSTING_API_URL =
    window.location.protocol === 'file:'
      ? DEFAULT_HOSTING_API
      : `${window.location.origin}/api.php`;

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
    panenRange: '1h',
    dataRange: '1h',
    reportType: 'panen',
    reportPeriod: 'hari',
    pendingUsername: '',
    tempFotoInput: null,
    blynkToken: localStorage.getItem('tani_jamur_token') || DEFAULT_BLYNK_TOKEN,
    dbConnected: false,
    iotOnline: null,
    temp: 26.4,
    hum: 84.2,
    suhuOn: 28.0,
    suhuOff: 26.0,
    maksDurasi: 60,
    intervalDb: 30,
    modeKerja: 'Auto',
    pumpOn: false,
    lastControlAt: 0,
    lastSyncTime: getTimeHHMM(),
    dbHistory: [
      { jam_wib: '19:28:00', suhu_celsius: 28.5, kelembaban_rh: 65.0, status_pompa: 'MENYEMPROT' },
      { jam_wib: '19:27:30', suhu_celsius: 27.8, kelembaban_rh: 71.2, status_pompa: 'STANDBY (OFF)' },
      { jam_wib: '19:27:00', suhu_celsius: 26.2, kelembaban_rh: 78.4, status_pompa: 'STANDBY (OFF)' },
      { jam_wib: '19:26:30', suhu_celsius: 26.5, kelembaban_rh: 79.1, status_pompa: 'STANDBY (OFF)' },
      { jam_wib: '19:26:00', suhu_celsius: 28.1, kelembaban_rh: 68.4, status_pompa: 'MENYEMPROT' },
    ],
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

  function persistUser() {
    try {
      localStorage.setItem('tani_jamur_user', JSON.stringify(state.user));
    } catch (_) {}
  }

  function loadPersistedUser() {
    try {
      const raw = localStorage.getItem('tani_jamur_user');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.username) {
          state.user = { ...state.user, ...parsed };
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
      const res = await fetch(`${HOSTING_API_URL}?action=status`);
      if (res.ok) {
        const data = await res.json();
        if (data && data.ok) {
          state.dbConnected = true;
          if (data.telemetry) {
            const t = parseFloat(data.telemetry.suhu_celsius);
            const h = parseFloat(data.telemetry.kelembaban_rh);
            if (!Number.isNaN(t)) state.temp = t;
            if (!Number.isNaN(h)) state.hum = h;
            if (Date.now() - state.lastControlAt > 35000) {
              state.pumpOn = (data.telemetry.status_pompa || '').includes('MENYEMPROT');
            }
          }
          if (data.device) {
            if (Date.now() - state.lastControlAt > 10000) {
              state.suhuOn = parseFloat(data.device.suhu_nyala_min || 28.0);
              state.suhuOff = parseFloat(data.device.suhu_mati_max || 26.0);
              state.maksDurasi = parseInt(data.device.maks_durasi_dtk || 60, 10);
              state.modeKerja = data.device.mode_kerja || 'Auto';
            }
            state.intervalDb = parseInt(data.device.interval_kirim_dtk || 30, 10);
          }
          if (Array.isArray(data.history) && data.history.length > 0) {
            state.dbHistory = data.history;
          }
          if (Array.isArray(data.harvests)) {
            state.harvestLogs = data.harvests;
          }
        }
      } else {
        state.dbConnected = false;
      }
    } catch (_) {
      state.dbConnected = false;
    }

    // Sinkronkan status Mode (V3), Pompa (V4), & Online/Offline ESP32 dari Blynk Cloud
    if (isTokenValid(state.blynkToken)) {
      try {
        const [resPins, resConn] = await Promise.all([
          fetch(`${BLYNK_BASE_URL}/get?token=${encodeURIComponent(state.blynkToken)}&v3&v4`),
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

  async function handleTogglePump(val) {
    state.lastControlAt = Date.now();
    const isOn = val === 1;
    state.pumpOn = isOn;
    if (isOn) state.modeKerja = 'Manual';
    renderAll();

    if (isOn) await blynkUpdate('v3=1');
    const ok = await blynkUpdate(`v4=${val}`);
    apiPost('control_pump', { state: val, alasan: 'MANUAL' });

    if (!ok) showToast('Gagal mengirim perintah pompa ke Blynk.', 'error');
    else showToast(isOn ? 'Pompa misting diaktifkan (ON).' : 'Pompa misting dimatikan (OFF).', 'success');
  }

  async function handleChangeMode(mode) {
    state.lastControlAt = Date.now();
    const isManual = mode === 'Manual';
    state.modeKerja = mode;
    if (!isManual) state.pumpOn = false;
    renderAll();

    const ok = await blynkUpdate(`v3=${isManual ? 1 : 0}`);
    if (!isManual) await blynkUpdate('v4=0');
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
    await Promise.all([
      apiPost('update_config', {
        suhu_nyala_min: state.suhuOn,
        suhu_mati_max: state.suhuOff,
        maks_durasi_dtk: state.maksDurasi,
        mode_kerja: state.modeKerja,
        durasi_pilihan: `${state.maksDurasi} dtk`,
      }),
      blynkUpdate(`v5=${state.suhuOn}&v6=${state.suhuOff}&v7=${state.maksDurasi}`),
    ]);
    showToast(`Batas suhu diperbarui: ON ${state.suhuOn.toFixed(1)}°C / OFF ${state.suhuOff.toFixed(1)}°C`, 'success');
  }

  async function handleSaveDurasi() {
    const raw = parseInt(document.getElementById('kontrol-durasi-input').value, 10);
    const val = Number.isFinite(raw) ? Math.max(5, Math.min(3600, raw)) : 60;
    state.maksDurasi = val;
    state.lastControlAt = Date.now();
    document.getElementById('kontrol-durasi-input').value = String(val);
    renderAll();
    await Promise.all([
      apiPost('update_config', {
        suhu_nyala_min: state.suhuOn,
        suhu_mati_max: state.suhuOff,
        maks_durasi_dtk: val,
        mode_kerja: state.modeKerja,
        durasi_pilihan: `${val} dtk`,
      }),
      blynkUpdate(`v5=${state.suhuOn}&v6=${state.suhuOff}&v7=${val}`),
    ]);
    showToast(`Durasi maksimal disimpan: ${val} detik`, 'success');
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

    const tClamped = Math.max(20, Math.min(32, state.temp));
    const ratio = (tClamped - 20) / 12;
    const activeLen = Math.max(8, ratio * arcLen);
    const pAngle = toRad(startDeg + ratio * sweepDeg);
    const px = cx + rArc * Math.cos(pAngle);
    const py = cy + rArc * Math.sin(pAngle);

    const isHot = state.temp >= state.suhuOn;
    const isDry = state.hum < 70.0;
    const arcColor = isHot ? '#DC2626' : state.temp >= state.suhuOff ? '#16A34A' : '#0284C7';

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
    pill.textContent = isHot ? 'PANAS' : 'SEJUK';
    pill.className = `dial-status-pill ${isHot ? 'bg-red' : 'bg-green'}`;

    const dTemp = document.getElementById('dial-temp');
    dTemp.textContent = `${state.temp.toFixed(1)}°C`;
    dTemp.style.color = isHot ? '#DC2626' : '#0F172A';

    const rhChip = document.getElementById('dial-rh-chip');
    rhChip.className = `dial-rh-chip ${isDry ? 'bg-amber' : 'bg-blue'}`;
    document.getElementById('dial-rh-text').textContent = `RH ${state.hum.toFixed(1)}%`;
  }

  function renderSensorChart() {
    const svg = document.getElementById('sensor-chart-svg');
    const xaxis = document.getElementById('sensor-chart-xaxis');
    const raw =
      state.dbHistory.length >= 2
        ? state.dbHistory.slice(0, 6).reverse()
        : [
            { jam_wib: '18:00', suhu_celsius: 26.5, kelembaban_rh: 82.0 },
            { jam_wib: '18:30', suhu_celsius: 27.1, kelembaban_rh: 79.8 },
            { jam_wib: '19:00', suhu_celsius: 28.2, kelembaban_rh: 69.5 },
            { jam_wib: '19:30', suhu_celsius: 26.4, kelembaban_rh: 84.2 },
          ];

    const W = 320, H = 140, padX = 14, padY = 14;
    const plotW = W - padX * 2;
    const plotH = H - padY * 2;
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
    const bars =
      state.harvestLogs.length > 0
        ? state.harvestLogs.slice(0, 5).reverse()
        : [
            { tanggal: '01 Des', berat_kg: 9.6 },
            { tanggal: '03 Des', berat_kg: 11.2 },
            { tanggal: '05 Des', berat_kg: 13.0 },
            { tanggal: '07 Des', berat_kg: 10.4 },
          ];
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

  function renderTables() {
    // Panen Table
    const pRows = filterByRangeTab(state.harvestLogs, ['waktu_input', 'tanggal'], state.panenRange);
    const pBody = document.getElementById('panen-table-body');
    pBody.innerHTML =
      pRows.length > 0
        ? pRows
            .map(
              (r) => `
            <tr>
              <td>${escapeHtml(r.tanggal || '-')}</td>
              <td class="td-weight">${(parseFloat(r.berat_kg) || 0).toFixed(1)} kg</td>
              <td>${escapeHtml(r.catatan || '-')}</td>
            </tr>`
            )
            .join('')
        : `<tr><td colspan="3" class="td-empty">Belum ada data pada ${getRangeLabel(state.panenRange)} terakhir.</td></tr>`;

    // Sensor Table
    const sRows = filterByRangeTab(state.dbHistory, ['waktu_masuk', 'jam_wib'], state.dataRange);
    const sBody = document.getElementById('sensor-table-body');
    sBody.innerHTML =
      sRows.length > 0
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
    const iotText = state.iotOnline === true ? 'ONLINE' : state.iotOnline === false ? 'OFFLINE' : 'MEMERIKSA';
    const iotClass = state.iotOnline === true ? 'badge-green' : state.iotOnline === false ? 'badge-red' : 'badge-slate';
    const iotBg = state.iotOnline === true ? 'bg-green' : state.iotOnline === false ? 'bg-red' : 'bg-slate';

    document.getElementById('iot-badge').className = `badge-solid ${iotClass}`;
    document.getElementById('iot-badge-text').textContent = iotText;
    document.getElementById('iot-icon-wrap').className = `icon-box-solid ${iotBg}`;
    document.getElementById('sidebar-iot-badge').className = `badge-solid ${iotClass}`;
    document.getElementById('sidebar-iot-text').textContent = iotText;

    // Climate Metrics
    const isHot = state.temp >= state.suhuOn;
    const isDry = state.hum < 70.0;
    const tempPct = Math.max(8, Math.min(100, ((state.temp - 20) / 12) * 100));
    const humPct = Math.max(8, Math.min(100, state.hum));

    renderGauge();

    document.getElementById('tile-temp-icon').className = `icon-box-sm ${isHot ? 'bg-red' : 'bg-orange'}`;
    const tChip = document.getElementById('tile-temp-chip');
    tChip.textContent = isHot ? 'Tinggi' : 'Normal';
    tChip.className = `mini-pill ${isHot ? 'bg-red' : 'bg-green'}`;
    const tVal = document.getElementById('tile-temp-val');
    tVal.textContent = state.temp.toFixed(1);
    tVal.style.color = isHot ? '#DC2626' : '#0F172A';
    const tBar = document.getElementById('tile-temp-bar');
    tBar.style.width = `${tempPct}%`;
    tBar.className = `progress-fill ${isHot ? 'bg-red' : 'bg-orange'}`;
    document.getElementById('tile-temp-hint').textContent = `Batas pompa ≥ ${state.suhuOn.toFixed(1)}°C`;

    document.getElementById('tile-hum-icon').className = `icon-box-sm ${isDry ? 'bg-amber' : 'bg-blue'}`;
    const hChip = document.getElementById('tile-hum-chip');
    hChip.textContent = isDry ? 'Kering' : 'Ideal';
    hChip.className = `mini-pill ${isDry ? 'bg-amber' : 'bg-blue'}`;
    const hVal = document.getElementById('tile-hum-val');
    hVal.textContent = state.hum.toFixed(1);
    hVal.style.color = isDry ? '#B45309' : '#0F172A';
    const hBar = document.getElementById('tile-hum-bar');
    hBar.style.width = `${humPct}%`;
    hBar.className = `progress-fill ${isDry ? 'bg-amber' : 'bg-blue'}`;

    // Conditional Insight Strip (Hidden when alertSuhu is OFF!)
    const insight = document.getElementById('hero-insight');
    if (!state.user.alertSuhu) {
      insight.classList.add('hidden');
    } else {
      insight.classList.remove('hidden');
      insight.className = `hero-insight ${isHot ? 'insight-red' : isDry ? 'insight-amber' : 'insight-green'}`;
      document.getElementById('hero-insight-icon').innerHTML = renderIcon(
        isHot ? 'flame' : isDry ? 'alert' : 'check-circle',
        16
      );
      document.getElementById('hero-insight-text').textContent = isHot
        ? `Suhu melewati batas (${state.suhuOn.toFixed(1)}°C), pengembunan dibutuhkan.`
        : isDry
        ? 'Kelembaban di bawah 70%, udara kumbung agak kering.'
        : 'Iklim kumbung optimal untuk pertumbuhan miselium jamur.';
    }

    // Pump & Controls (main + modal)
    document.getElementById('pump-icon-circle').className = `icon-box-lg ${state.pumpOn ? 'bg-blue' : 'bg-green'}`;
    document.getElementById('pump-sub').textContent =
      state.modeKerja === 'Auto'
        ? `Otomatis aktif ≥ ${state.suhuOn.toFixed(1)}°C`
        : `Kontrol manual • Maks ${state.maksDurasi}s`;
    document.getElementById('pump-status-badge').className = `badge-solid ${state.pumpOn ? 'badge-blue' : 'badge-green'}`;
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
      document.getElementById(id).className = `seg-btn ${state.pumpOn ? 'active-blue' : ''}`;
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

    // Panen Summary
    document.getElementById('panen-count-pill').textContent = `${state.harvestLogs.length} DATA`;
    document.getElementById('panen-latest-kg').textContent = latestKg.toFixed(1);
    document.getElementById('panen-total-kg').textContent = totalKg.toFixed(1);
    document.getElementById('panen-count-val').textContent = String(state.harvestLogs.length);

    // Data Summary
    const latestLog = state.dbHistory[0] || {
      suhu_celsius: state.temp,
      kelembaban_rh: state.hum,
      status_pompa: state.pumpOn ? 'MENYEMPROT' : 'SIAGA',
      jam_wib: '--:--:--',
    };
    const lSuhu = parseFloat(latestLog.suhu_celsius) || state.temp;
    const lHum = parseFloat(latestLog.kelembaban_rh) || state.hum;
    document.getElementById('data-temp-icon').className = `icon-box-sm mb-7 ${lSuhu >= state.suhuOn ? 'bg-red' : 'bg-orange'}`;
    document.getElementById('data-latest-temp').textContent = lSuhu.toFixed(1);
    document.getElementById('data-latest-hum').textContent = lHum.toFixed(1);
    document.getElementById('data-interval').textContent = String(state.intervalDb);
    document.getElementById('data-last-log').textContent = `Log terakhir: ${latestLog.jam_wib || '--:--:--'} WIB`;
    const isSpray = (latestLog.status_pompa || '').includes('MENYEMPROT');
    const dp = document.getElementById('data-pump-pill');
    dp.textContent = (latestLog.status_pompa || 'SIAGA').toUpperCase();
    dp.className = `badge-solid ${isSpray ? 'badge-blue' : 'badge-emerald'}`;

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
    const alertPill = document.getElementById('akun-alert-pill');
    alertPill.textContent = state.user.alertSuhu ? 'AKTIF' : 'MATI';
    alertPill.className = `toggle-pill ${state.user.alertSuhu ? 'on' : 'off'}`;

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

    const tableHtml = isPanen
      ? `<h2>Rincian Database Panen (${periodLabel})</h2>
        <table>
          <thead><tr><th style="width:42px;text-align:center;">No</th><th style="width:130px;">Tanggal</th><th style="width:110px;">Berat Panen</th><th>Catatan</th></tr></thead>
          <tbody>${
            filteredHarvests.length > 0
              ? filteredHarvests
                  .map(
                    (h, i) => `<tr><td style="text-align:center;color:#64748B;">${i + 1}</td><td>${escapeHtml(h.tanggal || h.waktu_input || '-')}</td><td><strong style="color:#15803D;">${(parseFloat(h.berat_kg) || 0).toFixed(1)} kg</strong></td><td>${escapeHtml(h.catatan || '-')}</td></tr>`
                  )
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
            alertSuhu: u.alert_suhu_kritis !== undefined ? Boolean(Number(u.alert_suhu_kritis)) : true,
            alertKering: u.alert_udara_kering !== undefined ? Boolean(Number(u.alert_udara_kering)) : true,
            bahasa: u.bahasa || 'Indonesia',
          };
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
          alertSuhu: Boolean(Number(u.alert_suhu_kritis ?? 1)),
          alertKering: Boolean(Number(u.alert_udara_kering ?? 1)),
          bahasa: u.bahasa || 'Indonesia',
        };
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

    // Harvest Form
    document.getElementById('harvest-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const berat = parseFloat(document.getElementById('input-berat').value);
      const catatan = document.getElementById('input-catatan').value.trim() || '-';
      if (!berat || berat <= 0) return showToast('Masukkan berat panen yang valid.', 'error');
      const now = new Date();
      const tanggal = now.toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' });
      const entry = { tanggal, berat_kg: berat, catatan, waktu_input: now.toISOString().slice(0, 19).replace('T', ' ') };
      state.harvestLogs.unshift(entry);
      document.getElementById('input-berat').value = '';
      document.getElementById('input-catatan').value = '';
      renderAll();

      const res = await apiPost('save_harvest', { username: state.user.username, tanggal, berat_kg: berat, catatan });
      if (res.ok) {
        showToast(`Panen ${berat.toFixed(1)} kg tersimpan ke database!`, 'success');
        syncAll();
      } else {
        showToast(`Panen ${berat.toFixed(1)} kg tersimpan lokal.`, 'info');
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
        } else if (act === 'open-token') {
          document.getElementById('token-input').value = state.blynkToken;
          openModal('modal-token');
        } else if (act === 'open-report') {
          openModal('modal-report');
        } else if (act === 'refresh-db') {
          await syncAll();
          showToast('Data terbaru dari server berhasil dimuat!', 'success');
        } else if (act === 'toggle-alert') {
          state.user.alertSuhu = !state.user.alertSuhu;
          state.user.alertKering = state.user.alertSuhu;
          persistUser();
          renderAll();
          apiPost('update_account', {
            username: state.user.username,
            nama_lengkap: state.user.nama,
            alert_suhu_kritis: state.user.alertSuhu ? 1 : 0,
            alert_udara_kering: state.user.alertKering ? 1 : 0,
            bahasa: state.user.bahasa,
          });
          showToast(`Peringatan iklim kritis: ${state.user.alertSuhu ? 'AKTIF' : 'MATI'}.`, 'info');
        } else if (act === 'logout') {
          clearInterval(syncTimer);
          localStorage.removeItem('tani_jamur_user');
          state.loggedIn = false;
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

    // Token Save
    document.getElementById('btn-save-token').addEventListener('click', () => {
      const t = document.getElementById('token-input').value.trim();
      if (!t) return showToast('Token tidak boleh kosong.', 'error');
      state.blynkToken = t;
      localStorage.setItem('tani_jamur_token', t);
      closeModals();
      syncAll();
      showToast('Token kontrol Blynk berhasil disimpan!', 'success');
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

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { SafeAreaView, View, Text, TouchableOpacity, StyleSheet, Alert, Platform } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';

// 4 Halaman Terpisah (1 File = 1 Halaman)
import SplashScreen from './src/components/SplashScreen';
import { useKeyboardState } from './src/components/KeyboardModalWrapper';
import LoginScreen from './src/screens/LoginScreen';
import KumbungScreen from './src/screens/KumbungScreen';
import PanenScreen from './src/screens/PanenScreen';
import DataScreen from './src/screens/DataScreen';
import AkunScreen from './src/screens/AkunScreen';

import {
  DEFAULT_BLYNK_TOKEN,
  fetchStatusFromHosting,
  updateConfigHosting,
  controlPumpBlynk,
  fetchBlynkState,
  setModeBlynk,
  syncThresholdsBlynk,
  updateAccountHosting,
  saveHarvestHosting,
  updateHarvestHosting,
  deleteHarvestHosting,
  saveHarvestSettingsHosting,
  saveBatchHosting,
} from './src/services/api';

export default function App() {
  const [showSplash, setShowSplash] = useState(true);
  const [loggedIn, setLoggedIn] = useState(false);
  const [activeTab, setActiveTab] = useState('kumbung');
  const { keyboardVisible } = useKeyboardState();

  // Koneksi Backend Hybrid: DB Hosting (Data Suhu & Akun) + Blynk (Kontrol V4)
  const [blynkToken, setBlynkToken] = useState(DEFAULT_BLYNK_TOKEN);
  const [dbConnected, setDbConnected] = useState(false);
  const [iotOnline, setIotOnline] = useState(null);

  // State Data Sensor & Kontrol Kumbung
  const [temp, setTemp] = useState(0);
  const [hum, setHum] = useState(0);
  const [suhuOn, setSuhuOn] = useState(28.0);
  const [suhuOff, setSuhuOff] = useState(26.0);
  const [maksDurasi, setMaksDurasi] = useState(60);
  const [durasiPilihan, setDurasiPilihan] = useState('Auto');
  const [modeKerja, setModeKerja] = useState('Auto');
  const [pumpOn, setPumpOn] = useState(false);
  const [intervalDb, setIntervalDb] = useState(60);
  const lastControlAtRef = useRef(0);

  const [dbHistory, setDbHistory] = useState([]);

  const [user, setUser] = useState({
    username: 'petani_jamur_klp6',
    nama: 'Petani Jamur Klp 6',
    alertSuhu: true,
    alertKering: true,
    bahasa: 'Indonesia',
  });

  const [harvestLogs, setHarvestLogs] = useState([]);
  const [batches, setBatches] = useState([]);
  const [activeBatch, setActiveBatch] = useState(null);
  const [harvestMode, setHarvestMode] = useState('total');
  const [rackList, setRackList] = useState(['Rak 1', 'Rak 2', 'Rak 3', 'Rak 4']);

  const getTimeHHMM = () => {
    const now = new Date();
    return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  };
  const [lastSyncTime, setLastSyncTime] = useState(getTimeHHMM());

  const syncFromHostingDb = useCallback(async () => {
    const res = await fetchStatusFromHosting(user.username);
    setLastSyncTime(getTimeHHMM());

    if (!res.ok) {
      setDbConnected(false);
      return;
    }

    setDbConnected(true);

    const hasValidTok = Boolean(blynkToken && blynkToken.trim().length >= 10);
    const serverLinked = res.device_linked !== false && hasValidTok;
    if (!serverLinked) {
      setTemp(0);
      setHum(0);
      setPumpOn(false);
      setDbHistory([]);
    } else {
      if (res.telemetry) {
        const t = parseFloat(res.telemetry.suhu_celsius);
        const h = parseFloat(res.telemetry.kelembaban_rh);
        if (!isNaN(t)) setTemp(t);
        if (!isNaN(h)) setHum(h);
        if (Date.now() - lastControlAtRef.current > 35000) {
          setPumpOn((res.telemetry.status_pompa || '').includes('MENYEMPROT'));
        }
      } else {
        setTemp(0);
        setHum(0);
      }
      if (Array.isArray(res.history)) {
        setDbHistory(res.history);
      }
    }

    // Sinkronkan Mode Kerja (V3), Pompa (V4), Batas Suhu (V5-V6), Durasi (V7), & status Online/Offline ESP32 dari Blynk Cloud
    const blynkState = await fetchBlynkState(blynkToken);
    if (blynkState && blynkState.ok) {
      if (blynkState.deviceOnline !== null && blynkState.deviceOnline !== undefined) {
        setIotOnline(blynkState.deviceOnline);
      }
      if (Date.now() - lastControlAtRef.current > 10000) {
        if (typeof blynkState.modeManual === 'boolean') {
          setModeKerja(blynkState.modeManual ? 'Manual' : 'Auto');
        }
        if (typeof blynkState.pumpOn === 'boolean') {
          setPumpOn(blynkState.pumpOn);
        }
        if (typeof blynkState.suhuOn === 'number') setSuhuOn(blynkState.suhuOn);
        if (typeof blynkState.suhuOff === 'number') setSuhuOff(blynkState.suhuOff);
        if (typeof blynkState.maksDurasi === 'number') setMaksDurasi(blynkState.maksDurasi);
      }
    }

    if (res.interval_kirim_dtk && res.interval_kirim_dtk >= 10 && Date.now() - lastControlAtRef.current > 5000) {
      setIntervalDb(res.interval_kirim_dtk);
    }

    if (res.device) {
      setSuhuOn(parseFloat(res.device.suhu_nyala_min || 28.0));
      setSuhuOff(parseFloat(res.device.suhu_mati_max || 26.0));
      setMaksDurasi(parseInt(res.device.maks_durasi_dtk || 60, 10));
      if (!res.interval_kirim_dtk) {
        setIntervalDb(parseInt(res.device.interval_kirim_dtk || 60, 10));
      }
      setModeKerja(res.device.mode_kerja || 'Auto');
      setDurasiPilihan(res.device.durasi_pilihan || 'Auto');
    }

    if (Array.isArray(res.harvests)) {
      setHarvestLogs(res.harvests);
    }

    if (Array.isArray(res.batches)) {
      setBatches(res.batches);
      const act = res.active_batch || res.batches.find((b) => b.status === 'aktif') || null;
      setActiveBatch(act);
    }

    if (res.harvest_settings) {
      setHarvestMode(res.harvest_settings.harvest_mode === 'rak' ? 'rak' : 'total');
      if (Array.isArray(res.harvest_settings.rack_list) && res.harvest_settings.rack_list.length > 0) {
        setRackList(res.harvest_settings.rack_list);
      }
    }
  }, [blynkToken, user.username]);

  useEffect(() => {
    if (Platform.OS === 'web' && typeof document !== 'undefined') {
      if (!document.getElementById('tani-jamur-font')) {
        const link = document.createElement('link');
        link.id = 'tani-jamur-font';
        link.rel = 'stylesheet';
        link.href = 'https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap';
        document.head.appendChild(link);
      }
      document.body.style.fontFamily = "'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, sans-serif";
    }
  }, []);

  useEffect(() => {
    if (!loggedIn) return;
    syncFromHostingDb();
    const timer = setInterval(syncFromHostingDb, 5000);
    return () => clearInterval(timer);
  }, [loggedIn, syncFromHostingDb]);

  const handleTogglePump = async (val) => {
    lastControlAtRef.current = Date.now();
    const isTurnOn = val === 1;
    setPumpOn(isTurnOn);
    setModeKerja('Manual');
    const res = await controlPumpBlynk(blynkToken, val);
    if (!res || !res.ok) {
      Alert.alert(
        'Koneksi Blynk Gagal',
        'Perintah pompa ke ESP32 gagal dikirim. Pastikan HP terhubung internet dan Token Blynk benar.'
      );
    }
  };

  const handleStepSuhu = async (target, delta) => {
    lastControlAtRef.current = Date.now();
    let nextOn = suhuOn;
    let nextOff = suhuOff;

    if (target === 'on') {
      const candidate = Math.round((suhuOn + delta) * 10) / 10;
      if (candidate <= suhuOff) {
        Alert.alert('Perhatian', 'Batas Suhu ON harus lebih tinggi dari Suhu OFF.');
        return;
      }
      nextOn = Math.min(35.0, candidate);
      setSuhuOn(nextOn);
    } else {
      const candidate = Math.round((suhuOff + delta) * 10) / 10;
      if (candidate >= suhuOn) {
        Alert.alert('Perhatian', 'Batas Suhu OFF harus lebih rendah dari Suhu ON.');
        return;
      }
      nextOff = Math.max(18.0, candidate);
      setSuhuOff(nextOff);
    }

    const [, blynkRes] = await Promise.all([
      updateConfigHosting({
        suhu_nyala_min: nextOn,
        suhu_mati_max: nextOff,
        maks_durasi_dtk: maksDurasi,
        mode_kerja: modeKerja,
        durasi_pilihan: durasiPilihan,
      }),
      syncThresholdsBlynk(blynkToken, {
        suhuOn: nextOn,
        suhuOff: nextOff,
        maksDurasi,
      }),
    ]);
    if (!blynkRes || !blynkRes.ok) {
      Alert.alert('Gagal Sinkron', 'Batas suhu gagal dikirim ke Blynk Cloud / ESP32.');
    }
  };

  const handleChangeDurasi = async (dur) => {
    lastControlAtRef.current = Date.now();
    const parsed = parseInt(String(dur), 10);
    const nextMaks = Number.isFinite(parsed) && parsed > 0 ? Math.max(5, Math.min(3600, parsed)) : 60;
    const label = `${nextMaks} dtk`;
    setDurasiPilihan(label);
    setMaksDurasi(nextMaks);
    const [, blynkRes] = await Promise.all([
      updateConfigHosting({
        suhu_nyala_min: suhuOn,
        suhu_mati_max: suhuOff,
        maks_durasi_dtk: nextMaks,
        mode_kerja: modeKerja,
        durasi_pilihan: label,
      }),
      syncThresholdsBlynk(blynkToken, {
        suhuOn,
        suhuOff,
        maksDurasi: nextMaks,
      }),
    ]);
    if (!blynkRes || !blynkRes.ok) {
      Alert.alert('Gagal Sinkron', 'Durasi maksimal gagal dikirim ke Blynk Cloud / ESP32.');
    }
  };

  const handleChangeMode = async (mode) => {
    lastControlAtRef.current = Date.now();
    const isManual = mode === 'Manual';
    setModeKerja(mode);
    const resMode = await setModeBlynk(blynkToken, isManual);
    if (!resMode || !resMode.ok) {
      Alert.alert(
        'Koneksi Blynk Gagal',
        'Perubahan Mode Kerja ke Blynk gagal dikirim.'
      );
    }
    await updateConfigHosting({
      suhu_nyala_min: suhuOn,
      suhu_mati_max: suhuOff,
      maks_durasi_dtk: maksDurasi,
      mode_kerja: mode,
      durasi_pilihan: durasiPilihan,
    });
  };

  if (!loggedIn) {
    return (
      <View style={styles.rootFull}>
        <SafeAreaView style={styles.safeArea}>
          <StatusBar style="dark" backgroundColor={showSplash ? '#F7F5EE' : '#F2F6F3'} />
          <LoginScreen
            onLoginSuccess={(u) => {
              if (u) {
                const tok = (u.blynk_token || '').trim();
                setBlynkToken(tok);
                setIotOnline(null);
                setTemp(0);
                setHum(0);
                setPumpOn(false);
                setDbHistory([]);
                setHarvestLogs([]);
                setBatches([]);
                setActiveBatch(null);
                setHarvestMode(u.harvest_mode === 'rak' ? 'rak' : 'total');
                try {
                  const parsedRacks = typeof u.rack_list === 'string' ? JSON.parse(u.rack_list) : u.rack_list;
                  if (Array.isArray(parsedRacks) && parsedRacks.length > 0) setRackList(parsedRacks);
                } catch (_) {}
                setUser((prev) => ({
                  ...prev,
                  username: u.username || prev.username,
                  nama: u.nama_lengkap || prev.nama,
                  foto: u.foto_profil || null,
                  blynk_token: tok,
                  alertSuhu:
                    u.alert_suhu_kritis !== undefined
                      ? Boolean(Number(u.alert_suhu_kritis))
                      : prev.alertSuhu,
                  alertKering:
                    u.alert_udara_kering !== undefined
                      ? Boolean(Number(u.alert_udara_kering))
                      : prev.alertKering,
                  bahasa: u.bahasa || prev.bahasa,
                }));
              }
              setLoggedIn(true);
            }}
          />
        </SafeAreaView>
        {showSplash && <SplashScreen onFinish={() => setShowSplash(false)} />}
      </View>
    );
  }

  const tabs = [
    { key: 'kumbung', label: 'Kumbung', icon: 'home-outline', activeIcon: 'home' },
    { key: 'panen', label: 'Panen', icon: 'basket-outline', activeIcon: 'basket' },
    { key: 'data', label: 'Data', icon: 'bar-chart-outline', activeIcon: 'bar-chart' },
    { key: 'akun', label: 'Akun', icon: 'person-outline', activeIcon: 'person' },
  ];

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar style="light" backgroundColor="#16A34A" />

      <View style={styles.screenArea}>
        {activeTab === 'kumbung' && (
          <KumbungScreen
            temp={temp}
            hum={hum}
            suhuOn={suhuOn}
            suhuOff={suhuOff}
            maksDurasi={maksDurasi}
            modeKerja={modeKerja}
            pumpOn={pumpOn}
            iotOnline={iotOnline}
            alertEnabled={user.alertSuhu}
            lastSyncTime={lastSyncTime}
            dbHistory={dbHistory}
            harvestLogs={harvestLogs}
            onTogglePump={handleTogglePump}
            onChangeMode={handleChangeMode}
            onNavigateKontrol={() => setActiveTab('akun')}
            onNavigateData={() => setActiveTab('data')}
            onNavigatePanen={() => setActiveTab('panen')}
          />
        )}

        {activeTab === 'panen' && (
          <PanenScreen
            user={user}
            harvestLogs={harvestLogs}
            dbHistory={dbHistory}
            batches={batches}
            activeBatch={activeBatch}
            harvestMode={harvestMode}
            rackList={rackList}
            onSaveHarvestSettings={async (payload) => {
              const hsRes = await saveHarvestSettingsHosting({
                username: user.username,
                harvest_mode: payload.harvest_mode,
                rack_list: payload.rack_list,
              });
              const bRes = await saveBatchHosting({
                username: user.username,
                id_siklus: payload.createNew ? null : payload.id_siklus,
                nama_batch: payload.nama_batch,
                tanggal_tanam: payload.tanggal_tanam,
                jumlah_baglog: payload.jumlah_baglog,
                mode_catat: payload.harvest_mode,
                rack_list: payload.rack_list,
              });
              if (bRes.ok || hsRes.ok) {
                setHarvestMode(payload.harvest_mode);
                setRackList(payload.rack_list);
                await syncFromHostingDb();
                Alert.alert(
                  'Berhasil Disimpan',
                  payload.createNew
                    ? `Periode baru "${payload.nama_batch}" aktif!`
                    : 'Pengaturan panen & periode tanam diperbarui.'
                );
                return true;
              }
              Alert.alert(
                'Gagal Menyimpan',
                (bRes.data && bRes.data.message) || (hsRes.data && hsRes.data.message) || 'Tidak dapat terhubung ke server.'
              );
              return false;
            }}
            onSaveHarvest={async (entry) => {
              const res = await saveHarvestHosting({
                username: user.username,
                id_siklus: activeBatch ? activeBatch.id_siklus : null,
                ...entry,
              });
              if (res.ok) {
                await syncFromHostingDb();
                Alert.alert('Panen Tercatat', `Panen ${parseFloat(entry.berat_kg).toFixed(1)} kg tersimpan ke database hosting!`);
              } else if (res.status === 409 || (res.data && res.data.duplicate)) {
                Alert.alert(
                  'Sudah Dicatat Hari Ini',
                  (res.data && res.data.message) || 'Input panen hari ini sudah ada. Gunakan tombol Edit.'
                );
                syncFromHostingDb();
              } else if (res.offline) {
                setHarvestLogs((prev) => [entry, ...prev]);
                Alert.alert('Tersimpan Lokal', `Panen ${parseFloat(entry.berat_kg).toFixed(1)} kg tersimpan lokal (server offline).`);
              } else {
                Alert.alert('Gagal Menyimpan', (res.data && res.data.message) || 'Gagal menyimpan data panen.');
              }
            }}
            onUpdateHarvest={async (entry) => {
              const res = await updateHarvestHosting({ ...entry, username: user.username });
              if (res.ok) {
                await syncFromHostingDb();
                Alert.alert('Berhasil', 'Data panen berhasil diperbarui.');
              } else {
                Alert.alert('Gagal', (res.data && res.data.message) || 'Gagal memperbarui data panen.');
              }
            }}
            onDeleteHarvest={async (idPanen) => {
              const res = await deleteHarvestHosting(idPanen, user.username);
              if (res.ok) {
                setHarvestLogs((prev) => prev.filter((x) => Number(x.id_panen) !== Number(idPanen)));
                Alert.alert('Dihapus', 'Data panen berhasil dihapus.');
              } else {
                Alert.alert('Gagal', (res.data && res.data.message) || 'Gagal menghapus data panen.');
              }
            }}
          />
        )}

        {activeTab === 'data' && (
          <DataScreen
            dbConnected={dbConnected}
            dbHistory={dbHistory}
            intervalDb={intervalDb}
            suhuOn={suhuOn}
            suhuOff={suhuOff}
          />
        )}

        {activeTab === 'akun' && (
          <AkunScreen
            user={user}
            blynkToken={blynkToken}
            intervalDb={intervalDb}
            batches={batches}
            activeBatch={activeBatch}
            harvestMode={harvestMode}
            rackList={rackList}
            onSaveHarvestSettings={async (payload) => {
              const hsRes = await saveHarvestSettingsHosting({
                username: user.username,
                harvest_mode: payload.harvest_mode,
                rack_list: payload.rack_list,
              });
              const bRes = await saveBatchHosting({
                username: user.username,
                id_siklus: payload.createNew ? null : payload.id_siklus,
                nama_batch: payload.nama_batch,
                tanggal_tanam: payload.tanggal_tanam,
                jumlah_baglog: payload.jumlah_baglog,
                mode_catat: payload.harvest_mode,
                rack_list: payload.rack_list,
              });
              if (bRes.ok || hsRes.ok) {
                setHarvestMode(payload.harvest_mode);
                setRackList(payload.rack_list);
                await syncFromHostingDb();
                Alert.alert(
                  'Berhasil Disimpan',
                  payload.createNew
                    ? `Periode baru "${payload.nama_batch}" aktif!`
                    : 'Pengaturan panen & periode tanam diperbarui.'
                );
                return true;
              }
              Alert.alert(
                'Gagal Menyimpan',
                (bRes.data && bRes.data.message) || (hsRes.data && hsRes.data.message) || 'Tidak dapat terhubung ke server.'
              );
              return false;
            }}
            onChangeIntervalDb={async (sec) => {
              lastControlAtRef.current = Date.now();
              setIntervalDb(sec);
              const ok = await updateConfigHosting({ interval_kirim_dtk: sec });
              Alert.alert(
                ok ? 'Interval Disimpan' : 'Info',
                ok
                  ? `Interval kirim ESP32 diatur ke ${sec >= 60 && sec % 60 === 0 ? `${sec / 60} menit` : `${sec} detik`}.`
                  : 'Gagal menyimpan interval ke server hosting.'
              );
            }}
            onSaveToken={async (newToken) => {
              const cleanTok = (newToken || '').trim();
              setBlynkToken(cleanTok);
              setIotOnline(null);
              setTemp(0);
              setHum(0);
              setPumpOn(false);
              setDbHistory([]);
              const updatedUser = { ...user, blynk_token: cleanTok };
              setUser(updatedUser);
              const ok = await updateAccountHosting({
                username: user.username,
                nama_lengkap: user.nama,
                alert_suhu_kritis: user.alertSuhu ? 1 : 0,
                alert_udara_kering: user.alertKering ? 1 : 0,
                bahasa: user.bahasa,
                blynk_token: cleanTok,
              });
              Alert.alert(
                ok ? 'Token Disimpan' : 'Tersimpan Lokal',
                cleanTok
                  ? ok
                    ? 'Token kontrol Blynk tersimpan khusus untuk akun ini.'
                    : 'Token diterapkan lokal (gagal terhubung ke server).'
                  : 'Token Blynk akun ini dikosongkan.'
              );
            }}
            dbHistory={dbHistory}
            harvestLogs={harvestLogs}
            suhuOn={suhuOn}
            suhuOff={suhuOff}
            maksDurasi={maksDurasi}
            modeKerja={modeKerja}
            pumpOn={pumpOn}
            onChangeDurasi={handleChangeDurasi}
            onStepSuhu={handleStepSuhu}
            onChangeMode={handleChangeMode}
            onTogglePump={handleTogglePump}
            onSaveHarvest={async (entry) => {
              setHarvestLogs((prev) => [entry, ...prev]);
              const ok = await saveHarvestHosting({
                username: user.username,
                ...entry,
              });
              if (ok) {
                syncFromHostingDb();
              }
              Alert.alert(
                'Panen Tercatat',
                ok
                  ? `Panen ${entry.berat_kg} kg tersimpan ke database hosting!`
                  : `Panen ${entry.berat_kg} kg tersimpan lokal & siap sinkronisasi.`
              );
            }}
            onRefreshDatabase={async () => {
              await syncFromHostingDb();
              Alert.alert('Sinkronisasi', 'Data terbaru dari DB Hosting berhasil dimuat!');
            }}
            onUpdateUser={async (updated) => {
              const profileChanged =
                updated.nama !== user.nama || updated.foto !== user.foto;
              setUser(updated);
              const payload = {
                username: updated.username,
                nama_lengkap: updated.nama,
                alert_suhu_kritis: updated.alertSuhu ? 1 : 0,
                alert_udara_kering: updated.alertKering ? 1 : 0,
                bahasa: updated.bahasa,
              };
              if ('foto' in updated) {
                payload.foto_profil = updated.foto || '';
              }
              const ok = await updateAccountHosting(payload);
              if (profileChanged) {
                Alert.alert(
                  ok ? 'Profil Tersimpan' : 'Tersimpan Lokal',
                  ok
                    ? 'Nama & foto profil berhasil disimpan ke database.'
                    : 'Perubahan diterapkan di aplikasi, namun gagal terhubung ke server.'
                );
              }
            }}
            onUpdatePassword={async (newPw) => {
              const ok = await updateAccountHosting({
                username: user.username,
                nama_lengkap: user.nama,
                new_password: newPw,
              });
              Alert.alert(
                ok ? 'Berhasil' : 'Info',
                ok
                  ? 'Password baru tersimpan di database MySQL hosting!'
                  : 'Gagal menghubungi server hosting, coba lagi.'
              );
            }}
            onLogout={() => {
              setLoggedIn(false);
              setBlynkToken('');
              setIotOnline(null);
              setTemp(0);
              setHum(0);
              setPumpOn(false);
              setDbHistory([]);
              setHarvestLogs([]);
              setBatches([]);
              setActiveBatch(null);
              setHarvestMode('total');
              setRackList(['Rak 1', 'Rak 2', 'Rak 3', 'Rak 4']);
              setActiveTab('kumbung');
            }}
          />
        )}
      </View>

      {/* Floating Pill Bottom Navigation Bar (hidden saat keyboard aktif agar input tidak tertutup) */}
      {!keyboardVisible && (
        <View style={styles.bottomNavWrap}>
          <View style={styles.bottomNav}>
            {tabs.map((tab) => {
              const active = activeTab === tab.key;
              return (
                <TouchableOpacity
                  key={tab.key}
                  style={[styles.navItem, active && styles.navItemActive]}
                  onPress={() => setActiveTab(tab.key)}
                  activeOpacity={0.85}
                >
                  <Ionicons
                    name={active ? tab.activeIcon : tab.icon}
                    size={20}
                    color={active ? '#16A34A' : '#64748B'}
                  />
                  <Text style={[styles.navText, active && styles.navTextActive]}>
                    {tab.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  rootFull: { flex: 1, position: 'relative', backgroundColor: '#F7F5EE' },
  safeArea: { flex: 1, backgroundColor: '#F8FAF9' },
  screenArea: { flex: 1 },
  bottomNavWrap: {
    backgroundColor: '#F8FAF9',
    paddingHorizontal: 16,
    paddingTop: 6,
    paddingBottom: 10,
  },
  bottomNav: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderRadius: 999,
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    padding: 5,
    elevation: 4,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
  },
  navItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    borderRadius: 999,
    gap: 2,
  },
  navItemActive: {
    backgroundColor: '#DCFCE7',
  },
  navText: {
    fontFamily: Platform.select({ web: "'Plus Jakarta Sans', sans-serif", default: undefined }),
    fontSize: 10.5,
    fontWeight: '600',
    color: '#64748B',
  },
  navTextActive: {
    color: '#16A34A',
    fontWeight: '800',
  },
});

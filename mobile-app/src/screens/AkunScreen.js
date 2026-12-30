import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  Image,
  TouchableOpacity,
  Switch,
  ScrollView,
  Modal,
  TextInput,
  StyleSheet,
  Alert,
  Share,
  Platform,
  StatusBar,
  ActivityIndicator,
  NativeModules,
  TurboModuleRegistry,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import * as ImagePicker from 'expo-image-picker';
import { KeyboardSafeModalOverlay } from '../components/KeyboardModalWrapper';
import HarvestSettingsModal from '../components/HarvestSettingsModal';

/**
 * HALAMAN 04: PENGATURAN AKUN PETANI
 * Satu file ini berisi seluruh tampilan profil petani, keamanan akun, notifikasi, & logout.
 */
const FONT_FAMILY = Platform.select({
  web: "'Plus Jakarta Sans', 'Inter', -apple-system, BlinkMacSystemFont, sans-serif",
  default: undefined,
});
export default function AkunScreen({
  user,
  blynkToken = '',
  intervalDb = 60,
  onChangeIntervalDb,
  batches = [],
  activeBatch = null,
  harvestMode = 'total',
  rackList = ['Rak 1', 'Rak 2', 'Rak 3', 'Rak 4'],
  onSaveHarvestSettings,
  dbHistory = [],
  harvestLogs = [],
  suhuOn = 28.0,
  suhuOff = 26.0,
  maksDurasi = 60,
  modeKerja = 'Auto',
  pumpOn = false,
  onChangeDurasi,
  onStepSuhu,
  onChangeMode,
  onTogglePump,
  onSaveHarvest,
  onSaveToken,
  onRefreshDatabase,
  onUpdateUser,
  onUpdatePassword,
  onLogout,
}) {
  const [modalVisible, setModalVisible] = useState(false);
  const [harvestSettingsVisible, setHarvestSettingsVisible] = useState(false);
  const [namaInput, setNamaInput] = useState(user.nama);
  const [fotoInput, setFotoInput] = useState(user.foto || null);
  const [durasiInput, setDurasiInput] = useState(String(maksDurasi || 60));

  useEffect(() => {
    setDurasiInput(String(maksDurasi || 60));
  }, [maksDurasi]);

  const handleSaveDurasi = () => {
    if (!onChangeDurasi) return;
    const val = parseInt(durasiInput.replace(/[^0-9]/g, ''), 10);
    if (!val || val < 5) {
      setDurasiInput('5');
      onChangeDurasi('5 dtk');
      return;
    }
    const clamped = Math.min(3600, val);
    setDurasiInput(String(clamped));
    onChangeDurasi(`${clamped} dtk`);
  };
  const [harvestModalVisible, setHarvestModalVisible] = useState(false);
  const [kontrolModalVisible, setKontrolModalVisible] = useState(false);
  const [tokenModalVisible, setTokenModalVisible] = useState(false);
  const [intervalModalVisible, setIntervalModalVisible] = useState(false);
  const [selectedInterval, setSelectedInterval] = useState(intervalDb || 60);
  const [customIntervalVal, setCustomIntervalVal] = useState('');
  const [reportModalVisible, setReportModalVisible] = useState(false);
  const [reportType, setReportType] = useState('panen'); // 'panen' | 'sensor'
  const [reportPeriod, setReportPeriod] = useState('hari'); // 'hari' | 'bulan' | 'tahun'
  const [exportingPdf, setExportingPdf] = useState(false);
  const [tokenInput, setTokenInput] = useState(
    blynkToken === 'MASUKKAN_BLYNK_AUTH_TOKEN_ANDA' ? '' : blynkToken
  );

  const handleSaveToken = () => {
    if (onSaveToken) {
      onSaveToken(tokenInput.trim());
    }
    setTokenModalVisible(false);
  };

  const escapeHtml = (val) =>
    String(val ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');

  const parseItemDate = (raw) => {
    if (!raw) return null;
    const str = String(raw).trim();
    const isoMatch = str.match(/(\d{4})-(\d{2})-(\d{2})/);
    if (isoMatch) {
      return {
        y: parseInt(isoMatch[1], 10),
        m: parseInt(isoMatch[2], 10) - 1,
        d: parseInt(isoMatch[3], 10),
      };
    }
    const idMonths = {
      jan: 0, januari: 0,
      feb: 1, februari: 1,
      mar: 2, maret: 2,
      apr: 3, april: 3,
      mei: 4,
      jun: 5, juni: 5,
      jul: 6, juli: 6,
      agu: 7, ags: 7, agustus: 7,
      sep: 8, september: 8,
      okt: 9, oktober: 9,
      nov: 10, november: 10,
      des: 11, desember: 11,
    };
    const idMatch = str.toLowerCase().match(/(\d{1,2})\s+([a-z]+)\s+(\d{4})/);
    if (idMatch && idMonths[idMatch[2]] !== undefined) {
      return {
        y: parseInt(idMatch[3], 10),
        m: idMonths[idMatch[2]],
        d: parseInt(idMatch[1], 10),
      };
    }
    if (/^\d{1,2}:\d{2}(:\d{2})?$/.test(str)) {
      const now = new Date();
      return { y: now.getFullYear(), m: now.getMonth(), d: now.getDate() };
    }
    return null;
  };

  const filterByPeriod = (items, dateKeys) => {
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
      if (!parsed) return reportPeriod === 'tahun';
      if (reportPeriod === 'hari') return parsed.y === y && parsed.m === m && parsed.d === d;
      if (reportPeriod === 'bulan') return parsed.y === y && parsed.m === m;
      return parsed.y === y;
    });
  };

  const handleDownloadPdf = async () => {
    if (exportingPdf) return;
    setExportingPdf(true);
    try {
      const now = new Date();
      const periodLabel =
        reportPeriod === 'hari' ? 'Harian' : reportPeriod === 'bulan' ? 'Bulanan' : 'Tahunan';
      const periodDetail =
        reportPeriod === 'hari'
          ? now.toLocaleDateString('id-ID', { day: '2-digit', month: 'long', year: 'numeric' })
          : reportPeriod === 'bulan'
          ? now.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' })
          : String(now.getFullYear());
      const printedAt = now.toLocaleString('id-ID', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
      const usernameStr = user?.username || 'petani';
      const namaStr = user?.nama || 'Petani Jamur';
      const isPanen = reportType === 'panen';

      const filteredHarvests = isPanen ? filterByPeriod(harvestLogs, ['waktu_input', 'tanggal']) : [];
      const filteredSensors = !isPanen ? filterByPeriod(dbHistory, ['waktu_masuk', 'jam_wib']) : [];

      const totalKg = filteredHarvests.reduce((acc, item) => acc + (parseFloat(item.berat_kg) || 0), 0);
      const avgKg = filteredHarvests.length > 0 ? totalKg / filteredHarvests.length : 0;

      const avgSuhu =
        filteredSensors.length > 0
          ? filteredSensors.reduce((acc, r) => acc + (parseFloat(r.suhu_celsius) || 0), 0) / filteredSensors.length
          : 0;
      const avgRh =
        filteredSensors.length > 0
          ? filteredSensors.reduce((acc, r) => acc + (parseFloat(r.kelembaban_rh) || 0), 0) / filteredSensors.length
          : 0;

      const kpiHtml = isPanen
        ? `
          <div class="kpi-grid">
            <div class="kpi-card">
              <div class="kpi-label">JUMLAH CATATAN</div>
              <div class="kpi-value">${filteredHarvests.length}x</div>
            </div>
            <div class="kpi-card kpi-highlight">
              <div class="kpi-label">TOTAL HASIL PANEN</div>
              <div class="kpi-value">${totalKg.toFixed(1)} kg</div>
            </div>
            <div class="kpi-card">
              <div class="kpi-label">RATA-RATA / PANEN</div>
              <div class="kpi-value">${avgKg.toFixed(1)} kg</div>
            </div>
          </div>`
        : `
          <div class="kpi-grid">
            <div class="kpi-card">
              <div class="kpi-label">JUMLAH LOG SENSOR</div>
              <div class="kpi-value">${filteredSensors.length}</div>
            </div>
            <div class="kpi-card kpi-highlight">
              <div class="kpi-label">RATA-RATA SUHU</div>
              <div class="kpi-value">${avgSuhu.toFixed(1)} &deg;C</div>
            </div>
            <div class="kpi-card">
              <div class="kpi-label">RATA-RATA KELEMBABAN</div>
              <div class="kpi-value">${avgRh.toFixed(1)} %</div>
            </div>
          </div>`;

      const tableHtml = isPanen
        ? `
          <h2>Rincian Database Panen (${periodLabel})</h2>
          <table>
            <thead>
              <tr>
                <th style="width:42px;text-align:center;">No</th>
                <th style="width:130px;">Tanggal</th>
                <th style="width:105px;">Berat Panen</th>
                <th>Catatan</th>
              </tr>
            </thead>
            <tbody>
              ${
                filteredHarvests.length > 0
                  ? filteredHarvests
                      .map(
                        (h, i) => `
                  <tr>
                    <td style="text-align:center;color:#64748B;">${i + 1}</td>
                    <td>${escapeHtml(h.tanggal || h.waktu_input || '-')}</td>
                    <td><strong style="color:#15803D;">${(parseFloat(h.berat_kg) || 0).toFixed(1)} kg</strong></td>
                    <td>${escapeHtml(h.catatan || '-')}</td>
                  </tr>`
                      )
                      .join('')
                  : '<tr><td colspan="4" class="empty">Belum ada data panen pada periode ini.</td></tr>'
              }
            </tbody>
          </table>`
        : `
          <h2>Riwayat Pembacaan Sensor (${periodLabel})</h2>
          <table>
            <thead>
              <tr>
                <th style="width:42px;text-align:center;">No</th>
                <th style="width:155px;">Waktu</th>
                <th style="width:95px;">Suhu</th>
                <th style="width:105px;">Kelembaban</th>
                <th style="width:120px;">Status Pompa</th>
              </tr>
            </thead>
            <tbody>
              ${
                filteredSensors.length > 0
                  ? filteredSensors
                      .map((r, i) => {
                        const statusText = String(r.status_pompa || 'SIAGA').toUpperCase();
                        const isAktif = statusText.includes('MENYEMPROT') || statusText.includes('AKTIF');
                        return `
                  <tr>
                    <td style="text-align:center;color:#64748B;">${i + 1}</td>
                    <td>${escapeHtml(r.waktu_masuk || r.jam_wib || '-')}</td>
                    <td><strong>${(parseFloat(r.suhu_celsius) || 0).toFixed(1)} &deg;C</strong></td>
                    <td>${(parseFloat(r.kelembaban_rh) || 0).toFixed(1)} %</td>
                    <td><span class="badge ${isAktif ? 'badge-blue' : 'badge-green'}">${escapeHtml(statusText)}</span></td>
                  </tr>`;
                      })
                      .join('')
                  : '<tr><td colspan="5" class="empty">Belum ada riwayat sensor pada periode ini.</td></tr>'
              }
            </tbody>
          </table>`;

      const reportTitle = isPanen ? 'LAPORAN DATA PANEN' : 'LAPORAN DATA SENSOR';
      const html = `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8" />
<style>
  @page { margin: 22px; }
  * { box-sizing: border-box; }
  body { font-family: 'Helvetica Neue', Arial, sans-serif; color: #0F172A; margin: 0; padding: 18px; font-size: 11.5px; background: #FFFFFF; }
  .banner { background: #15803D; color: #FFFFFF; padding: 18px 22px; border-radius: 12px; display: flex; justify-content: space-between; align-items: center; margin-bottom: 14px; }
  .banner-brand { font-size: 10px; font-weight: 700; letter-spacing: 1.2px; color: #BBF7D0; text-transform: uppercase; margin-bottom: 4px; }
  .banner h1 { margin: 0; font-size: 19px; letter-spacing: 0.3px; }
  .banner-pill { background: rgba(255,255,255,0.18); border: 1px solid rgba(255,255,255,0.35); padding: 6px 12px; border-radius: 999px; font-size: 11px; font-weight: 700; text-align: right; }
  .meta-box { display: flex; justify-content: space-between; flex-wrap: wrap; gap: 10px; background: #F8FAFC; border: 1px solid #CBD5E1; border-radius: 10px; padding: 11px 14px; margin-bottom: 14px; font-size: 11px; color: #334155; }
  .meta-box strong { color: #0F172A; }
  .kpi-grid { display: flex; gap: 10px; margin-bottom: 16px; }
  .kpi-card { flex: 1; background: #F8FAFC; border: 1px solid #CBD5E1; border-radius: 10px; padding: 11px 13px; }
  .kpi-highlight { background: #F0FDF4; border-color: #86EFAC; }
  .kpi-label { font-size: 9.5px; font-weight: 700; color: #475569; letter-spacing: 0.5px; margin-bottom: 4px; }
  .kpi-value { font-size: 17px; font-weight: 800; color: #0F172A; }
  .kpi-highlight .kpi-value { color: #15803D; }
  h2 { font-size: 13px; color: #0F172A; margin: 0 0 8px 0; padding-bottom: 5px; border-bottom: 2px solid #15803D; }
  table { width: 100%; border-collapse: collapse; border: 1px solid #CBD5E1; border-radius: 8px; overflow: hidden; }
  th { background: #F1F5F9; color: #334155; text-align: left; padding: 9px 10px; font-size: 10.5px; font-weight: 700; border-bottom: 1.5px solid #CBD5E1; text-transform: uppercase; letter-spacing: 0.3px; }
  td { padding: 8px 10px; border-bottom: 1px solid #E2E8F0; font-size: 11px; color: #1E293B; }
  tbody tr:nth-child(even) { background: #F8FAFC; }
  .empty { text-align: center; color: #64748B; padding: 18px; font-style: italic; }
  .badge { display: inline-block; padding: 3px 8px; border-radius: 999px; font-size: 9.5px; font-weight: 700; color: #FFFFFF; }
  .badge-green { background: #16A34A; }
  .badge-blue { background: #0284C7; }
  .footer { margin-top: 18px; padding-top: 10px; border-top: 1px solid #CBD5E1; display: flex; justify-content: space-between; font-size: 10px; color: #475569; }
</style>
</head>
<body>
  <div class="banner">
    <div>
      <div class="banner-brand">TANI JAMUR &bull; MONITORING &amp; CONTROL SYSTEM</div>
      <h1>${reportTitle}</h1>
    </div>
    <div class="banner-pill">Periode ${periodLabel}<br/>${escapeHtml(periodDetail)}</div>
  </div>
  <div class="meta-box">
    <div><strong>Downloaded by:</strong> ${escapeHtml(namaStr)} (@${escapeHtml(usernameStr)})</div>
    <div><strong>Tanggal Cetak:</strong> ${escapeHtml(printedAt)} WIB</div>
  </div>
  ${kpiHtml}
  ${tableHtml}
  <div class="footer">
    <div>Dokumen resmi Sistem Monitoring Kumbung Tani Jamur</div>
    <div>Downloaded by @${escapeHtml(usernameStr)}</div>
  </div>
</body>
</html>`;

      const pdfModule =
        NativeModules.PdfReportModule ||
        (TurboModuleRegistry?.get ? TurboModuleRegistry.get('PdfReportModule') : null);

      if (Platform.OS === 'android') {
        setReportModalVisible(false);
        if (pdfModule?.generatePdf) {
          const prefix = isPanen ? 'Laporan_Panen' : 'Laporan_Sensor';
          const safeFileName = `${prefix}_${periodLabel}_${usernameStr}_${Date.now()}.pdf`;
          const timeoutPromise = new Promise((_, reject) =>
            setTimeout(() => reject(new Error('Waktu pembuatan PDF habis (timeout).')), 15000)
          );
          const savedPath = await Promise.race([
            pdfModule.generatePdf({
              fileName: safeFileName,
              subtitle: `${reportTitle} (${periodLabel} • ${periodDetail})`,
              metaLeft: `Downloaded by: ${namaStr} (@${usernameStr})`,
              metaRight: `Periode: ${periodLabel} | Dicetak: ${printedAt} WIB`,
              harvestTitle: isPanen
                ? `Database Panen (${filteredHarvests.length} catatan • Total ${totalKg.toFixed(1)} kg)`
                : '',
              sensorTitle: !isPanen
                ? `Riwayat Data Sensor (${filteredSensors.length} log • Rata-rata ${avgSuhu.toFixed(1)}°C / ${avgRh.toFixed(1)}%)`
                : '',
              harvests: filteredHarvests.map((h) => ({
                tanggal: String(h.tanggal || h.waktu_input || '-'),
                berat: `${(parseFloat(h.berat_kg) || 0).toFixed(1)} kg`,
                catatan: String(h.catatan || '-'),
              })),
              sensors: filteredSensors.map((r) => ({
                waktu: String(r.waktu_masuk || r.jam_wib || '-'),
                suhu: `${(parseFloat(r.suhu_celsius) || 0).toFixed(1)} °C`,
                rh: `${(parseFloat(r.kelembaban_rh) || 0).toFixed(1)} %`,
                pompa: String(r.status_pompa || 'SIAGA'),
              })),
            }),
            timeoutPromise,
          ]);
          Alert.alert('Laporan PDF Siap', `File PDF tersimpan di folder ${savedPath}`);
        } else {
          await Print.printAsync({ html });
        }
      } else {
        const result = await Print.printToFileAsync({ html });
        const uri = result?.uri;
        setReportModalVisible(false);
        if (uri && (await Sharing.isAvailableAsync())) {
          await Sharing.shareAsync(uri, {
            mimeType: 'application/pdf',
            dialogTitle: `${reportTitle} (${periodLabel})`,
            UTI: 'com.adobe.pdf',
          });
        } else {
          Alert.alert('PDF Tersimpan', `Laporan PDF dibuat di: ${uri}`);
        }
      }
    } catch (err) {
      Alert.alert(
        'Gagal Membuat PDF',
        `Terjadi kendala saat membuat laporan PDF: ${err?.message || 'Coba lagi.'}`
      );
    } finally {
      setExportingPdf(false);
    }
  };
  const [beratInput, setBeratInput] = useState('');
  const [kualitasInput, setKualitasInput] = useState('Super');
  const [catatanInput, setCatatanInput] = useState('');

  const handleSaveHarvest = () => {
    const berat = parseFloat(beratInput.replace(',', '.'));
    if (!berat || berat <= 0) {
      Alert.alert('Perhatian', 'Masukkan berat panen dalam kg yang valid.');
      return;
    }
    const now = new Date();
    const tgl = now.toLocaleDateString('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
    if (onSaveHarvest) {
      onSaveHarvest({
        tanggal: tgl,
        berat_kg: berat,
        kualitas: kualitasInput,
        catatan: catatanInput.trim() || 'Panen harian kumbung',
      });
    }
    setBeratInput('');
    setCatatanInput('');
    setHarvestModalVisible(false);
  };

  const handleDownloadReport = async () => {
    const lines = [
      '=== LAPORAN HARIAN TANI JAMUR ===',
      `Petani,${user.nama} (@${user.username})`,
      '',
      'LAPORAN PANEN JAMUR',
      'Tanggal,Berat (kg),Kualitas,Catatan',
      ...harvestLogs.map(
        (h) => `"${h.tanggal}",${h.berat_kg},"${h.kualitas}","${(h.catatan || '').replace(/"/g, "'")}"`
      ),
      '',
      'RIWAYAT SENSOR KUMBUNG',
      'Waktu (WIB),Suhu (C),Kelembaban (%),Status Pompa',
      ...dbHistory.map(
        (r) => `"${r.jam_wib || ''}",${r.suhu_celsius},${r.kelembaban_rh},"${r.status_pompa || ''}"`
      ),
    ];
    const csv = lines.join('\n');

    if (Platform.OS === 'web' && typeof document !== 'undefined') {
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `laporan_tani_jamur_${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      return;
    }

    try {
      await Share.share({
        title: 'Laporan Harian Tani Jamur',
        message: csv,
      });
    } catch (_) {
      Alert.alert('Laporan Siap', 'Gagal membagikan laporan.');
    }
  };

  const openEditNama = () => {
    setNamaInput(user.nama);
    setFotoInput(user.foto || null);
    setModalVisible(true);
  };

  const handlePickPhoto = async () => {
    try {
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) {
        Alert.alert('Izin Diperlukan', 'Izinkan akses galeri untuk mengganti foto profil.');
        return;
      }
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.4,
        base64: true,
      });
      if (!result.canceled && result.assets && result.assets.length > 0) {
        const asset = result.assets[0];
        const dataUri = asset.base64
          ? `data:image/jpeg;base64,${asset.base64}`
          : asset.uri;
        setFotoInput(dataUri);
      }
    } catch (err) {
      Alert.alert('Gagal', 'Tidak dapat membuka galeri foto.');
    }
  };

  const handleSaveModal = () => {
    if (!namaInput.trim()) {
      Alert.alert('Perhatian', 'Nama tidak boleh kosong.');
      return;
    }
    onUpdateUser({ ...user, nama: namaInput.trim(), foto: fotoInput || null });
    setModalVisible(false);
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Curved Brown Header */}
      <View style={styles.curvedHeader}>
        <View style={styles.headerGlow} />
        <View style={styles.headerTopRow}>
          <View style={styles.headerBrandRow}>
            <View>
              <Text style={styles.headerBrandTitle}>PENGATURAN AKUN</Text>
              <Text style={styles.headerGreeting}>Profil Petani &amp; Akses Kumbung</Text>
            </View>
          </View>
        </View>
      </View>

      <View style={styles.bodyPadding}>

        {/* Kartu Profil Petani */}
        <View style={styles.profileCard}>
          <View style={styles.avatar}>
            {user.foto ? (
              <Image source={{ uri: user.foto }} style={styles.avatarImg} />
            ) : (
              <Text style={styles.avatarText}>P6</Text>
            )}
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.profileName} numberOfLines={1}>{user.nama}</Text>
            <Text style={styles.profileHandle} numberOfLines={1}>@{user.username}</Text>
          </View>
          <TouchableOpacity style={styles.btnEdit} onPress={openEditNama}>
            <Ionicons name="pencil" size={12} color="#FFFFFF" />
            <Text style={styles.btnEditText}>Edit</Text>
          </TouchableOpacity>
        </View>

        {/* Profil & Akses Akun */}
        <Text style={styles.sectionLabel}>PROFIL &amp; AKSES AKUN</Text>
        <View style={styles.listCard}>
          <TouchableOpacity style={[styles.listItem, { borderBottomWidth: 0 }]} onPress={openEditNama}>
            <View style={styles.listLeft}>
              <View style={[styles.listIcon, { backgroundColor: '#16A34A' }]}>
                <Ionicons name="person" size={16} color="#FFFFFF" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.listKey}>Edit Profil &amp; Foto</Text>
                <Text style={styles.listSub} numberOfLines={1}>@{user.username}</Text>
              </View>
            </View>
            <Ionicons name="chevron-forward" size={17} color="#64748B" />
          </TouchableOpacity>
        </View>

        {/* Pengaturan Sistem Kumbung */}
        <Text style={styles.sectionLabel}>PENGATURAN SISTEM KUMBUNG</Text>
        <View style={styles.listCard}>
          <TouchableOpacity
            style={styles.listItem}
            onPress={() => setKontrolModalVisible(true)}
          >
            <View style={styles.listLeft}>
              <View style={[styles.listIcon, { backgroundColor: '#16A34A' }]}>
                <Ionicons name="options" size={16} color="#FFFFFF" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.listKey}>Kontrol &amp; Batas Suhu</Text>
                <Text style={styles.listSub}>
                  ON ≥ {suhuOn.toFixed(1)}°C • OFF ≤ {suhuOff.toFixed(1)}°C • {maksDurasi}s
                </Text>
              </View>
            </View>
            <Ionicons name="chevron-forward" size={17} color="#64748B" />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.listItem}
            onPress={() => setHarvestSettingsVisible(true)}
          >
            <View style={styles.listLeft}>
              <View style={[styles.listIcon, { backgroundColor: '#16A34A' }]}>
                <Ionicons name="basket" size={16} color="#FFFFFF" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.listKey}>Pengaturan Panen &amp; Periode</Text>
                <Text style={styles.listSub}>
                  {(() => {
                    const effMode = activeBatch ? activeBatch.mode_catat : harvestMode;
                    const effLen = activeBatch && Array.isArray(activeBatch.rack_list)
                      ? activeBatch.rack_list.length
                      : (rackList || []).length;
                    const mTxt = effMode === 'rak' ? `Per Rak (${effLen})` : 'Total Harian';
                    return `${mTxt} • ${activeBatch ? activeBatch.nama_batch : 'Belum ada periode'}`;
                  })()}
                </Text>
              </View>
            </View>
            <Ionicons name="chevron-forward" size={17} color="#64748B" />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.listItem}
            onPress={() => {
              const cur = intervalDb || 60;
              setSelectedInterval(cur);
              setCustomIntervalVal(
                [60, 120, 300, 600].includes(cur) ? '' : String(Math.max(1, Math.round(cur / 60)))
              );
              setIntervalModalVisible(true);
            }}
          >
            <View style={styles.listLeft}>
              <View style={[styles.listIcon, { backgroundColor: '#0284C7' }]}>
                <Ionicons name="time" size={16} color="#FFFFFF" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.listKey}>Interval Kirim Data ESP32</Text>
                <Text style={styles.listSub}>
                  {intervalDb >= 60 && intervalDb % 60 === 0
                    ? `Setiap ${intervalDb / 60} menit (${intervalDb} dtk)`
                    : `Setiap ${intervalDb} detik`}
                </Text>
              </View>
            </View>
            <Ionicons name="chevron-forward" size={17} color="#64748B" />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.listItem}
            onPress={() => {
              setTokenInput(blynkToken === 'MASUKKAN_BLYNK_AUTH_TOKEN_ANDA' ? '' : blynkToken);
              setTokenModalVisible(true);
            }}
          >
            <View style={styles.listLeft}>
              <View style={[styles.listIcon, { backgroundColor: '#15803D' }]}>
                <Ionicons name="key" size={16} color="#FFFFFF" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.listKey}>Token Kontrol Blynk</Text>
                <Text style={styles.listSub}>
                  {blynkToken && blynkToken.length >= 10
                    ? `Token aktif: ${blynkToken.slice(0, 6)}••••`
                    : 'Belum diset — 1 token per akun'}
                </Text>
              </View>
            </View>
            <Ionicons name="chevron-forward" size={17} color="#64748B" />
          </TouchableOpacity>

          <TouchableOpacity style={styles.listItem} onPress={onRefreshDatabase}>
            <View style={styles.listLeft}>
              <View style={[styles.listIcon, { backgroundColor: '#0284C7' }]}>
                <Ionicons name="sync" size={16} color="#FFFFFF" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.listKey}>Sinkronkan Data</Text>
                <Text style={styles.listSub}>Perbarui data terbaru dari server</Text>
              </View>
            </View>
            <Ionicons name="chevron-forward" size={17} color="#64748B" />
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.listItem, { borderBottomWidth: 0 }]}
            onPress={() => setReportModalVisible(true)}
          >
            <View style={styles.listLeft}>
              <View style={[styles.listIcon, { backgroundColor: '#0F766E' }]}>
                <Ionicons name="document-text" size={16} color="#FFFFFF" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.listKey}>Download Laporan</Text>
                <Text style={styles.listSub}>Ekspor PDF DB Panen &amp; Riwayat Sensor</Text>
              </View>
            </View>
            <Ionicons name="chevron-forward" size={17} color="#64748B" />
          </TouchableOpacity>
        </View>

        {/* Tombol Keluar */}
        <TouchableOpacity style={styles.btnLogout} onPress={onLogout}>
          <Ionicons name="log-out-outline" size={18} color="#B91C1C" />
          <Text style={styles.btnLogoutText}>Keluar dari Akun</Text>
        </TouchableOpacity>

      </View>

      {/* Modal Edit Profil & Ganti Foto */}
      <Modal
        visible={modalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setModalVisible(false)}
      >
        <KeyboardSafeModalOverlay
          variant="sheet"
          onBackdropPress={() => setModalVisible(false)}
        >
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Edit Profil Petani</Text>
            <TouchableOpacity onPress={() => setModalVisible(false)}>
              <Ionicons name="close" size={22} color="#64748B" />
            </TouchableOpacity>
          </View>

          <View style={styles.photoEditRow}>
            <View style={styles.avatarPreview}>
              {fotoInput ? (
                <Image source={{ uri: fotoInput }} style={styles.avatarImg} />
              ) : (
                <Text style={styles.avatarPreviewText}>P6</Text>
              )}
            </View>
            <View style={{ flex: 1, gap: 8 }}>
              <TouchableOpacity style={styles.btnPickPhoto} onPress={handlePickPhoto}>
                <Ionicons name="camera" size={15} color="#FFFFFF" />
                <Text style={styles.btnPickPhotoText}>
                  {fotoInput ? 'Ganti Foto Profil' : 'Pilih Foto Profil'}
                </Text>
              </TouchableOpacity>
              {fotoInput && (
                <TouchableOpacity
                  style={styles.btnRemovePhoto}
                  onPress={() => setFotoInput(null)}
                >
                  <Ionicons name="trash-outline" size={14} color="#B91C1C" />
                  <Text style={styles.btnRemovePhotoText}>Hapus Foto</Text>
                </TouchableOpacity>
              )}
            </View>
          </View>

          <TextInput
            style={styles.modalInput}
            value={namaInput}
            onChangeText={setNamaInput}
            returnKeyType="done"
            onSubmitEditing={handleSaveModal}
            placeholder="Nama Lengkap"
            placeholderTextColor="#94A3B8"
          />
          <TouchableOpacity style={styles.btnSaveModal} onPress={handleSaveModal}>
            <Text style={styles.btnSaveModalText}>Simpan Perubahan</Text>
          </TouchableOpacity>
        </KeyboardSafeModalOverlay>
      </Modal>
      {/* Modal Input Blynk Auth Token */}
      <Modal
        visible={tokenModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setTokenModalVisible(false)}
      >
        <KeyboardSafeModalOverlay
          variant="sheet"
          onBackdropPress={() => setTokenModalVisible(false)}
        >
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Auth Token Blynk</Text>
            <TouchableOpacity onPress={() => setTokenModalVisible(false)}>
              <Ionicons name="close" size={22} color="#64748B" />
            </TouchableOpacity>
          </View>
          <Text style={{ fontSize: 12.5, color: '#64748B', marginBottom: 10 }}>
            Masukkan token Blynk Anda
          </Text>
          <TextInput
            style={styles.modalInput}
            value={tokenInput}
            onChangeText={setTokenInput}
            returnKeyType="done"
            onSubmitEditing={handleSaveToken}
            placeholder="Contoh: DRz1yuW6X1N7tsC..."
            placeholderTextColor="#94A3B8"
            autoCapitalize="none"
            autoCorrect={false}
          />
          <TouchableOpacity style={styles.btnSaveModal} onPress={handleSaveToken}>
            <Text style={styles.btnSaveModalText}>Simpan Token</Text>
          </TouchableOpacity>
        </KeyboardSafeModalOverlay>
      </Modal>
      {/* Modal Pengaturan Panen & Periode Tanam */}
      <HarvestSettingsModal
        visible={harvestSettingsVisible}
        onClose={() => setHarvestSettingsVisible(false)}
        activeBatch={activeBatch}
        harvestLogs={harvestLogs}
        harvestMode={harvestMode}
        rackList={rackList}
        onSave={onSaveHarvestSettings}
      />
      {/* Modal Interval Kirim Data ESP32 */}
      <Modal
        visible={intervalModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setIntervalModalVisible(false)}
      >
        <KeyboardSafeModalOverlay
          variant="sheet"
          onBackdropPress={() => setIntervalModalVisible(false)}
        >
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Interval Kirim Data ESP32</Text>
            <TouchableOpacity onPress={() => setIntervalModalVisible(false)}>
              <Ionicons name="close" size={22} color="#64748B" />
            </TouchableOpacity>
          </View>
          <Text style={{ fontSize: 12.5, color: '#64748B', marginBottom: 12 }}>
            Pilih seberapa sering ESP32 mengirim data suhu &amp; kelembaban ke database hosting:
          </Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 14 }}>
            {[
              { sec: 60, label: '1 Menit' },
              { sec: 120, label: '2 Menit' },
              { sec: 300, label: '5 Menit' },
              { sec: 600, label: '10 Menit' },
            ].map((opt) => {
              const active = customIntervalVal.trim() === '' && Number(selectedInterval) === opt.sec;
              return (
                <TouchableOpacity
                  key={opt.sec}
                  style={[
                    styles.kualitasBtn,
                    { flexBasis: '48%', flex: 0, flexGrow: 1, paddingVertical: 12 },
                    active && styles.kualitasBtnActive,
                  ]}
                  onPress={() => {
                    setSelectedInterval(opt.sec);
                    setCustomIntervalVal('');
                  }}
                >
                  <Text style={[styles.kualitasText, active && { color: '#FFFFFF' }]}>
                    {opt.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
          <Text style={{ fontSize: 10.5, fontWeight: '800', color: '#334155', marginBottom: 6 }}>
            MASUKKAN WAKTU KIRIM KE DATABASE
          </Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 16 }}>
            <TextInput
              style={[styles.modalInput, { flex: 1, marginBottom: 0 }]}
              value={customIntervalVal}
              onChangeText={setCustomIntervalVal}
              keyboardType="numeric"
            />
            <Text style={{ fontFamily: FONT_FAMILY, fontSize: 13, fontWeight: '800', color: '#334155', paddingRight: 4 }}>
              Menit
            </Text>
          </View>
          <TouchableOpacity
            style={styles.btnSaveModal}
            onPress={() => {
              let finalSec = selectedInterval || 60;
              if (customIntervalVal.trim() !== '') {
                const menit = parseFloat(customIntervalVal.replace(',', '.'));
                if (!Number.isFinite(menit) || menit < 1 || menit > 60) {
                  Alert.alert('Perhatian', 'Masukkan waktu antara 1 hingga 60 menit.');
                  return;
                }
                finalSec = Math.round(menit * 60);
              }
              if (onChangeIntervalDb) onChangeIntervalDb(finalSec);
              setIntervalModalVisible(false);
            }}
          >
            <Text style={styles.btnSaveModalText}>Simpan Interval</Text>
          </TouchableOpacity>
        </KeyboardSafeModalOverlay>
      </Modal>
      {/* Modal Download Laporan PDF (Terpisah: Data Panen / Data Sensor) */}
      <Modal
        visible={reportModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setReportModalVisible(false)}
      >
        <KeyboardSafeModalOverlay
          variant="sheet"
          onBackdropPress={() => setReportModalVisible(false)}
        >
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Download Laporan PDF</Text>
            <TouchableOpacity onPress={() => setReportModalVisible(false)}>
              <Ionicons name="close" size={22} color="#64748B" />
            </TouchableOpacity>
          </View>

            <Text style={{ fontSize: 11, fontWeight: '800', color: '#334155', marginBottom: 8 }}>
              PILIH JENIS DATA
            </Text>
            <View style={{ flexDirection: 'row', gap: 8, marginBottom: 14 }}>
              {[
                { key: 'panen', label: 'Data Panen', icon: 'basket' },
                { key: 'sensor', label: 'Data Sensor', icon: 'pulse' },
              ].map((opt) => {
                const active = reportType === opt.key;
                return (
                  <TouchableOpacity
                    key={opt.key}
                    style={{
                      flex: 1,
                      flexDirection: 'row',
                      justifyContent: 'center',
                      alignItems: 'center',
                      gap: 6,
                      paddingVertical: 11,
                      borderRadius: 12,
                      borderWidth: 1.5,
                      borderColor: active ? '#15803D' : '#CBD5E1',
                      backgroundColor: active ? '#15803D' : '#F8FAFC',
                    }}
                    onPress={() => setReportType(opt.key)}
                  >
                    <Ionicons
                      name={opt.icon}
                      size={15}
                      color={active ? '#FFFFFF' : '#475569'}
                    />
                    <Text
                      style={{
                        fontSize: 13,
                        fontWeight: '800',
                        color: active ? '#FFFFFF' : '#475569',
                      }}
                    >
                      {opt.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <Text style={{ fontSize: 11, fontWeight: '800', color: '#334155', marginBottom: 8 }}>
              PILIH PERIODE LAPORAN
            </Text>
            <View style={{ flexDirection: 'row', gap: 8, marginBottom: 16 }}>
              {[
                { key: 'hari', label: 'Harian' },
                { key: 'bulan', label: 'Bulanan' },
                { key: 'tahun', label: 'Tahunan' },
              ].map((opt) => {
                const active = reportPeriod === opt.key;
                return (
                  <TouchableOpacity
                    key={opt.key}
                    style={[
                      {
                        flex: 1,
                        paddingVertical: 11,
                        borderRadius: 12,
                        alignItems: 'center',
                        borderWidth: 1.5,
                        borderColor: active ? '#15803D' : '#CBD5E1',
                        backgroundColor: active ? '#DCFCE7' : '#F8FAFC',
                      },
                    ]}
                    onPress={() => setReportPeriod(opt.key)}
                  >
                    <Text
                      style={{
                        fontSize: 13,
                        fontWeight: '800',
                        color: active ? '#15803D' : '#475569',
                      }}
                    >
                      {opt.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
            <TouchableOpacity
              style={[styles.btnSaveModal, exportingPdf && { opacity: 0.7 }]}
              onPress={handleDownloadPdf}
              disabled={exportingPdf}
            >
              {exportingPdf ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={styles.btnSaveModalText}>
                  Download PDF {reportType === 'panen' ? 'Data Panen' : 'Data Sensor'}
                </Text>
              )}
            </TouchableOpacity>
        </KeyboardSafeModalOverlay>
      </Modal>
      {/* Modal Kontrol & Batas Suhu */}
      <Modal
        visible={kontrolModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setKontrolModalVisible(false)}
      >
        <KeyboardSafeModalOverlay
          variant="sheet"
          onBackdropPress={() => setKontrolModalVisible(false)}
        >
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Kontrol &amp; Batas Suhu</Text>
              <TouchableOpacity onPress={() => setKontrolModalVisible(false)}>
                <Ionicons name="close" size={22} color="#64748B" />
              </TouchableOpacity>
            </View>

            <View style={styles.durasiCard}>
              <View style={{ flex: 1 }}>
                <Text style={styles.durasiLabel}>DURASI SEMPROT (DETIK)</Text>
                <View style={styles.durasiInputRow}>
                  <TextInput
                    style={styles.durasiInput}
                    value={durasiInput}
                    onChangeText={(t) => setDurasiInput(t.replace(/[^0-9]/g, ''))}
                    keyboardType="numeric"
                    returnKeyType="done"
                    onSubmitEditing={handleSaveDurasi}
                    maxLength={3}
                    placeholder="60"
                    placeholderTextColor="#94A3B8"
                  />
                  <Text style={styles.durasiUnit}>Detik</Text>
                </View>
              </View>
              <TouchableOpacity style={styles.durasiSaveBtn} onPress={handleSaveDurasi}>
                <Text style={styles.durasiSaveText}>Simpan</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.twoColGrid}>
              <View style={[styles.colCard, { borderColor: '#FECACA' }]}>
                <Text style={[styles.cardLabel, { color: '#EF4444' }]}>BATAS ON</Text>
                <Text style={styles.stepperVal}>≥ {suhuOn.toFixed(1)}°C</Text>
                <View style={styles.stepperBtns}>
                  <TouchableOpacity
                    style={styles.stepBtn}
                    onPress={() => onStepSuhu && onStepSuhu('on', -0.5)}
                  >
                    <Ionicons name="remove" size={20} color="#FFFFFF" />
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.stepBtn, { backgroundColor: '#EF4444', borderColor: '#EF4444' }]}
                    onPress={() => onStepSuhu && onStepSuhu('on', 0.5)}
                  >
                    <Ionicons name="add" size={20} color="#FFFFFF" />
                  </TouchableOpacity>
                </View>
              </View>

              <View style={[styles.colCard, { borderColor: '#BAE6FD' }]}>
                <Text style={[styles.cardLabel, { color: '#0284C7' }]}>BATAS OFF</Text>
                <Text style={styles.stepperVal}>≤ {suhuOff.toFixed(1)}°C</Text>
                <View style={styles.stepperBtns}>
                  <TouchableOpacity
                    style={styles.stepBtn}
                    onPress={() => onStepSuhu && onStepSuhu('off', -0.5)}
                  >
                    <Ionicons name="remove" size={20} color="#FFFFFF" />
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.stepBtn, { backgroundColor: '#0284C7', borderColor: '#0284C7' }]}
                    onPress={() => onStepSuhu && onStepSuhu('off', 0.5)}
                  >
                    <Ionicons name="add" size={20} color="#FFFFFF" />
                  </TouchableOpacity>
                </View>
              </View>
            </View>

            <View style={[styles.twoColGrid, { marginBottom: 0 }]}>
              <View style={styles.colCard}>
                <Text style={[styles.cardLabel, { color: '#0F172A' }]}>MODE KERJA</Text>
                <View style={styles.segFull}>
                  <TouchableOpacity
                    style={[styles.segFullBtn, modeKerja === 'Auto' && styles.segFullBtnBrown]}
                    onPress={() => onChangeMode && onChangeMode('Auto')}
                  >
                    <Text style={[styles.segFullText, modeKerja === 'Auto' && { color: '#FFFFFF' }]}>
                      Auto
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.segFullBtn, modeKerja === 'Manual' && styles.segFullBtnBrown]}
                    onPress={() => onChangeMode && onChangeMode('Manual')}
                  >
                    <Text style={[styles.segFullText, modeKerja === 'Manual' && { color: '#FFFFFF' }]}>
                      Manual
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>

              <View style={styles.colCard}>
                <Text style={[styles.cardLabel, { color: '#0F172A' }]}>POMPA</Text>
                <View style={styles.segFull}>
                  <TouchableOpacity
                    style={[styles.segFullBtn, !pumpOn && styles.segFullBtnActive]}
                    onPress={() => onTogglePump && onTogglePump(0)}
                  >
                    <Text style={[styles.segFullText, !pumpOn && { color: '#FFFFFF' }]}>OFF</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.segFullBtn, pumpOn && styles.segFullBtnActive]}
                    onPress={() => onTogglePump && onTogglePump(1)}
                  >
                    <Text style={[styles.segFullText, pumpOn && { color: '#FFFFFF' }]}>ON</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>
        </KeyboardSafeModalOverlay>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F4F7F5' },
  content: { paddingBottom: 34 },
  curvedHeader: {
    backgroundColor: '#15803D',
    paddingTop: Platform.OS === 'android' ? (StatusBar.currentHeight || 34) + 12 : 18,
    paddingBottom: 38,
    paddingHorizontal: 24,
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
    overflow: 'hidden',
    position: 'relative',
  },
  headerGlow: {
    position: 'absolute',
    top: -40,
    right: -30,
    width: 150,
    height: 150,
    borderRadius: 75,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
  },
  headerTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerBrandRow: {
    flex: 1,
    justifyContent: 'center',
  },
  headerBrandTitle: {
    fontFamily: FONT_FAMILY,
    fontSize: 17,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: 0.3,
  },
  headerGreeting: {
    fontFamily: FONT_FAMILY,
    fontSize: 11.5,
    fontWeight: '500',
    color: '#DCFCE7',
    marginTop: 2,
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  statusDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: '#16A34A' },
  statusPillText: { fontFamily: FONT_FAMILY, fontSize: 11, fontWeight: '700', color: '#166534' },
  bodyPadding: { paddingHorizontal: 16 },
  profileCard: {
    marginTop: -22,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    borderWidth: 1.2,
    borderColor: '#CBD5E1',
    padding: 15,
    elevation: 4,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.07,
    shadowRadius: 10,
    gap: 12,
    marginBottom: 16,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#15803D',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  avatarImg: {
    width: '100%',
    height: '100%',
  },
  avatarText: { color: '#FFFFFF', fontFamily: FONT_FAMILY, fontSize: 16.5, fontWeight: '800' },
  photoEditRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    marginBottom: 14,
    backgroundColor: '#F8FAFC',
    borderWidth: 1.2,
    borderColor: '#E2E8F0',
    borderRadius: 16,
    padding: 12,
  },
  avatarPreview: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: '#15803D',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  avatarPreviewText: {
    color: '#FFFFFF',
    fontFamily: FONT_FAMILY,
    fontSize: 22,
    fontWeight: '800',
  },
  btnPickPhoto: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#15803D',
    paddingVertical: 9,
    paddingHorizontal: 12,
    borderRadius: 10,
  },
  btnPickPhotoText: {
    fontFamily: FONT_FAMILY,
    fontSize: 12,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  btnRemovePhoto: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    backgroundColor: '#FEE2E2',
    paddingVertical: 7,
    paddingHorizontal: 10,
    borderRadius: 10,
  },
  btnRemovePhotoText: {
    fontFamily: FONT_FAMILY,
    fontSize: 11.5,
    fontWeight: '700',
    color: '#B91C1C',
  },
  profileName: { fontFamily: FONT_FAMILY, fontSize: 15.5, fontWeight: '800', color: '#0F172A' },
  profileHandle: { fontFamily: FONT_FAMILY, fontSize: 11.5, fontWeight: '600', color: '#475569', marginTop: 1 },
  roleBadge: {
    alignSelf: 'flex-start',
    backgroundColor: '#DCFCE7',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
  },
  roleText: { fontFamily: FONT_FAMILY, fontSize: 9.5, fontWeight: '800', color: '#15803D' },
  btnEdit: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#15803D',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
  },
  btnEditText: { fontFamily: FONT_FAMILY, fontSize: 11.5, fontWeight: '800', color: '#FFFFFF' },
  sectionLabel: {
    fontFamily: FONT_FAMILY,
    fontSize: 10.5,
    fontWeight: '800',
    color: '#334155',
    letterSpacing: 0.6,
    paddingLeft: 4,
    marginTop: 2,
    marginBottom: 8,
  },
  listCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    borderWidth: 1.2,
    borderColor: '#CBD5E1',
    marginBottom: 16,
    overflow: 'hidden',
    elevation: 2,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
  },
  listItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 15,
    paddingVertical: 13.5,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  listLeft: { flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 },
  listIcon: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  listKey: { fontFamily: FONT_FAMILY, fontSize: 13, fontWeight: '700', color: '#0F172A' },
  listSub: { fontFamily: FONT_FAMILY, fontSize: 10.5, fontWeight: '600', color: '#475569', marginTop: 2 },
  listVal: { fontFamily: FONT_FAMILY, fontSize: 11.5, fontWeight: '700', color: '#475569' },
  togglePill: {
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: 999,
  },
  togglePillOn: { backgroundColor: '#16A34A' },
  togglePillOff: { backgroundColor: '#475569' },
  togglePillText: {
    fontFamily: FONT_FAMILY,
    fontSize: 10,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: 0.4,
  },
  btnLogout: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#FEE2E2',
    borderWidth: 1.2,
    borderColor: '#FCA5A5',
    borderRadius: 16,
    paddingVertical: 14,
    marginTop: 2,
    marginBottom: 6,
  },
  btnLogoutText: { color: '#B91C1C', fontFamily: FONT_FAMILY, fontSize: 13.5, fontWeight: '800' },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15,23,42,0.45)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    padding: 20,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  modalTitle: { fontFamily: FONT_FAMILY, fontSize: 16, fontWeight: '800', color: '#0F172A' },
  modalInput: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontFamily: FONT_FAMILY,
    fontSize: 14,
    fontWeight: '600',
    color: '#0F172A',
    marginBottom: 14,
  },
  btnSaveModal: {
    backgroundColor: '#16A34A',
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: 'center',
  },
  btnSaveModalText: { color: '#FFFFFF', fontFamily: FONT_FAMILY, fontSize: 14, fontWeight: '800' },
  durasiCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    backgroundColor: '#16A34A',
    borderRadius: 18,
    borderWidth: 1.5,
    borderColor: '#15803D',
    padding: 14,
    marginBottom: 12,
  },
  durasiLabel: {
    fontFamily: FONT_FAMILY,
    fontSize: 10.5,
    fontWeight: '800',
    color: '#DCFCE7',
    letterSpacing: 0.5,
    marginBottom: 6,
  },
  durasiInputRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  durasiInput: {
    width: 76,
    height: 38,
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    paddingHorizontal: 10,
    fontFamily: FONT_FAMILY,
    fontSize: 16,
    fontWeight: '800',
    color: '#0F172A',
    textAlign: 'center',
  },
  durasiUnit: { fontFamily: FONT_FAMILY, fontSize: 13, fontWeight: '700', color: '#FFFFFF' },
  durasiSaveBtn: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 18,
    paddingVertical: 11,
    borderRadius: 12,
  },
  durasiSaveText: { fontFamily: FONT_FAMILY, fontSize: 13, fontWeight: '800', color: '#16A34A' },
  twoColGrid: { flexDirection: 'row', gap: 12, marginBottom: 12 },
  colCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    padding: 13,
  },
  cardLabel: { fontFamily: FONT_FAMILY, fontSize: 10.5, fontWeight: '800', letterSpacing: 0.4, marginBottom: 4 },
  stepperVal: { fontFamily: FONT_FAMILY, fontSize: 20, fontWeight: '900', color: '#0F172A', marginBottom: 9 },
  stepperBtns: { flexDirection: 'row', gap: 8 },
  stepBtn: {
    flex: 1,
    height: 36,
    borderRadius: 11,
    borderWidth: 1.5,
    borderColor: '#1E293B',
    backgroundColor: '#1E293B',
    alignItems: 'center',
    justifyContent: 'center',
  },
  segFull: {
    flexDirection: 'row',
    backgroundColor: '#F1F5F9',
    padding: 4,
    borderRadius: 12,
    gap: 4,
    marginTop: 6,
  },
  segFullBtn: { flex: 1, paddingVertical: 9, borderRadius: 9, alignItems: 'center' },
  segFullBtnActive: { backgroundColor: '#1E293B' },
  segFullBtnBrown: { backgroundColor: '#16A34A' },
  segFullText: { fontFamily: FONT_FAMILY, fontSize: 12, fontWeight: '800', color: '#475569' },
  modalLabel: {
    fontFamily: FONT_FAMILY,
    fontSize: 11.5,
    fontWeight: '700',
    color: '#475569',
    marginBottom: 6,
  },
  kualitasRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  kualitasBtn: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: '#CBD5E1',
    backgroundColor: '#F8FAFC',
    alignItems: 'center',
  },
  kualitasBtnActive: {
    backgroundColor: '#16A34A',
    borderColor: '#16A34A',
  },
  kualitasText: {
    fontFamily: FONT_FAMILY,
    fontSize: 12,
    fontWeight: '800',
    color: '#334155',
  },
});


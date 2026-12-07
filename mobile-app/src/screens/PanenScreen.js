import React, { useState } from 'react';
import {
  View,
  Text,
  Image,
  TouchableOpacity,
  TextInput,
  ScrollView,
  StyleSheet,
  Alert,
  Share,
  Platform,
  StatusBar,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

const FONT_FAMILY = Platform.select({
  web: "'Plus Jakarta Sans', 'Inter', -apple-system, BlinkMacSystemFont, sans-serif",
  default: undefined,
});

/**
 * HALAMAN 02: LAPORAN PANEN HARIAN & DATABASE PANEN
 */
export default function PanenScreen({
  user,
  harvestLogs = [],
  dbHistory = [],
  onSaveHarvest,
}) {
  const [beratInput, setBeratInput] = useState('');
  const [catatanInput, setCatatanInput] = useState('');
  const [rangeTab, setRangeTab] = useState('1h'); // '1h' | '1m' | '1b'

  const latestKg = harvestLogs.length > 0 ? parseFloat(harvestLogs[0].berat_kg) || 0 : 0;
  const totalKg = harvestLogs.reduce((acc, item) => acc + (parseFloat(item.berat_kg) || 0), 0);

  const handleSimpan = () => {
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
    onSaveHarvest({
      tanggal: tgl,
      berat_kg: berat,
      catatan: catatanInput.trim() || '-',
    });
    setBeratInput('');
    setCatatanInput('');
  };

  const getFilteredHarvests = () => {
    if (rangeTab === '1h') {
      return harvestLogs.slice(0, 4);
    }
    if (rangeTab === '1m') {
      if (harvestLogs.length > 3) return harvestLogs;
      return [
        ...harvestLogs,
        { tanggal: '03 Des 2026', berat_kg: 11.2, kualitas: 'Super', catatan: 'Panen pagi rak A-B' },
        { tanggal: '01 Des 2026', berat_kg: 9.6, kualitas: 'Grade A', catatan: 'Panen sore' },
        { tanggal: '29 Nov 2026', berat_kg: 13.0, kualitas: 'Super', catatan: 'Panen puncak' },
      ];
    }
    return [
      ...harvestLogs,
      { tanggal: '03 Des 2026', berat_kg: 11.2, kualitas: 'Super', catatan: 'Panen pagi rak A-B' },
      { tanggal: '01 Des 2026', berat_kg: 9.6, kualitas: 'Grade A', catatan: 'Panen sore' },
      { tanggal: '27 Nov 2026', berat_kg: 13.4, kualitas: 'Super', catatan: 'Panen utama' },
      { tanggal: '22 Nov 2026', berat_kg: 10.1, kualitas: 'Grade A', catatan: 'Panen rutin' },
      { tanggal: '15 Nov 2026', berat_kg: 8.9, kualitas: 'Grade B', catatan: 'Panen akhir siklus' },
    ];
  };

  const visibleLogs = getFilteredHarvests();

  const handleDownloadCsv = async () => {
    const lines = [
      '=== LAPORAN PANEN HARIAN TANI JAMUR ===',
      `Petani,${user?.nama || 'Petani Jamur'} (@${user?.username || 'petani'})`,
      '',
      'Tanggal,Berat (kg),Kualitas,Catatan',
      ...visibleLogs.map(
        (h) => `"${h.tanggal}",${h.berat_kg},"${h.kualitas}","${(h.catatan || '').replace(/"/g, "'")}"`
      ),
      '',
      'RIWAYAT SENSOR TERKINI',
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
      a.download = `laporan_panen_jamur_${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      return;
    }

    try {
      await Share.share({
        title: 'Laporan Panen Harian Tani Jamur',
        message: csv,
      });
    } catch (_) {
      Alert.alert('Info', 'Gagal mengekspor laporan.');
    }
  };

  const getQualityBadgeStyle = (k) => {
    if (k === 'Super') return { bg: '#16A34A' };
    if (k === 'Grade A') return { bg: '#0284C7' };
    return { bg: '#0F766E' };
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Curved Brown Header */}
      <View style={styles.curvedHeader}>
        <View style={styles.headerGlow} />
        <View style={styles.headerTopRow}>
          <View style={styles.headerBrandRow}>
            <Image
              source={require('../../assets/img/logo-kumbung-header.png')}
              style={styles.headerLogoImg}
              resizeMode="contain"
            />
            <View>
              <Text style={styles.headerBrandTitle}>LAPORAN PANEN</Text>
              <Text style={styles.headerGreeting}>Catatan &amp; Database Panen Harian</Text>
            </View>
          </View>
        </View>
      </View>

      <View style={styles.bodyPadding}>
        {/* Ringkasan Panen (3 Tile Visual) */}
        <View style={styles.heroCard}>
          <View style={styles.heroHeaderRow}>
            <View style={styles.heroTitleLeft}>
              <View style={styles.heroIconWrap}>
                <Ionicons name="basket" size={16} color="#FFFFFF" />
              </View>
              <Text style={styles.heroTitle}>Ringkasan Panen</Text>
            </View>
            <TouchableOpacity style={styles.csvBtn} onPress={handleDownloadCsv}>
              <Ionicons name="download-outline" size={13} color="#FFFFFF" />
              <Text style={styles.csvBtnText}>Unduh CSV</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.statGrid}>
            <View style={[styles.statTile, { backgroundColor: '#16A34A' }]}>
              <View style={styles.tileGlow} />
              <Text style={[styles.statLabel, { color: '#DCFCE7' }]}>TERAKHIR</Text>
              <Text style={styles.statVal}>{latestKg.toFixed(1)} kg</Text>
            </View>
            <View style={[styles.statTile, { backgroundColor: '#0284C7' }]}>
              <View style={styles.tileGlow} />
              <Text style={[styles.statLabel, { color: '#E0F2FE' }]}>TOTAL</Text>
              <Text style={styles.statVal}>{totalKg.toFixed(1)} kg</Text>
            </View>
            <View style={[styles.statTile, { backgroundColor: '#0F766E' }]}>
              <View style={styles.tileGlow} />
              <Text style={[styles.statLabel, { color: '#CCFBF1' }]}>CATATAN</Text>
              <Text style={styles.statVal}>{harvestLogs.length}x</Text>
            </View>
          </View>
        </View>

        {/* Form Input Panen Harian */}
        <View style={styles.formCard}>
          <Text style={styles.formTitle}>Input Panen Harian</Text>

          <View style={styles.inputRowTwo}>
            <View style={{ width: 96 }}>
              <Text style={styles.inputLabel}>BERAT (KG)</Text>
              <TextInput
                style={styles.inputBox}
                value={beratInput}
                onChangeText={setBeratInput}
                keyboardType="decimal-pad"
                placeholder="0.0"
                placeholderTextColor="#94A3B8"
              />
            </View>

            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={styles.inputLabel}>CATATAN</Text>
              <TextInput
                style={[styles.inputBox, { width: '100%', minWidth: 0 }]}
                value={catatanInput}
                onChangeText={setCatatanInput}
              />
            </View>
          </View>

          <TouchableOpacity style={styles.saveBtnFull} onPress={handleSimpan}>
            <Text style={styles.saveBtnText}>Simpan Panen</Text>
          </TouchableOpacity>
        </View>

        {/* Database Panen Harian (Mirip Screen Data) */}
        <View style={styles.tableCard}>
          <View style={styles.tableHeaderRow}>
            <Text style={styles.tableTitle}>Database Panen</Text>
            <View style={styles.rangeTabs}>
              {[
                { key: '1h', label: '1 Hari' },
                { key: '1m', label: '1 Minggu' },
                { key: '1b', label: '1 Bulan' },
              ].map((tab) => {
                const active = rangeTab === tab.key;
                return (
                  <TouchableOpacity
                    key={tab.key}
                    style={[styles.rangeTabBtn, active && styles.rangeTabBtnActive]}
                    onPress={() => setRangeTab(tab.key)}
                  >
                    <Text style={[styles.rangeTabText, active && styles.rangeTabTextActive]}>
                      {tab.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          <View style={styles.tableHead}>
            <Text style={[styles.th, { flex: 1.1 }]}>TANGGAL</Text>
            <Text style={[styles.th, { flex: 0.8 }]}>BERAT</Text>
            <Text style={[styles.th, { flex: 1.6 }]}>CATATAN</Text>
          </View>

          <ScrollView style={styles.tableScroll} nestedScrollEnabled showsVerticalScrollIndicator>
            {visibleLogs.map((row, idx) => (
              <View
                key={`${rangeTab}-${row.tanggal}-${idx}`}
                style={[styles.tableRow, idx === visibleLogs.length - 1 && { borderBottomWidth: 0 }]}
              >
                <Text style={[styles.cellDate, { flex: 1.1 }]}>{row.tanggal}</Text>
                <Text style={[styles.cellWeight, { flex: 0.8 }]}>
                  {parseFloat(row.berat_kg).toFixed(1)} kg
                </Text>
                <Text style={[styles.cellNote, { flex: 1.6 }]} numberOfLines={2}>
                  {row.catatan || '-'}
                </Text>
              </View>
            ))}
          </ScrollView>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAF9' },
  content: { paddingBottom: 28 },
  curvedHeader: {
    backgroundColor: '#16A34A',
    paddingTop: Platform.OS === 'android' ? (StatusBar.currentHeight || 34) + 12 : 18,
    paddingBottom: 56,
    paddingHorizontal: 16,
    borderBottomLeftRadius: 32,
    borderBottomRightRadius: 32,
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
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  headerLogoImg: { width: 48, height: 48 },
  headerBrandTitle: {
    fontFamily: FONT_FAMILY,
    fontSize: 17,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: 0.5,
  },
  headerGreeting: {
    fontFamily: FONT_FAMILY,
    fontSize: 11.5,
    fontWeight: '500',
    color: '#DCFCE7',
    marginTop: 2,
  },
  bodyPadding: { paddingHorizontal: 16 },
  heroCard: {
    marginTop: -38,
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    borderWidth: 1.5,
    borderColor: '#BBF7D0',
    padding: 15,
    elevation: 4,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.08,
    shadowRadius: 14,
    marginBottom: 14,
  },
  heroHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  heroTitleLeft: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  heroIconWrap: {
    width: 30,
    height: 30,
    borderRadius: 9,
    backgroundColor: '#16A34A',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroTitle: { fontFamily: FONT_FAMILY, fontSize: 15.5, fontWeight: '800', color: '#0F172A' },
  csvBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#16A34A',
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 999,
  },
  csvBtnText: { fontFamily: FONT_FAMILY, fontSize: 11, fontWeight: '800', color: '#FFFFFF' },
  statGrid: { flexDirection: 'row', gap: 9 },
  statTile: {
    flex: 1,
    borderRadius: 15,
    paddingVertical: 11,
    paddingHorizontal: 8,
    alignItems: 'center',
    overflow: 'hidden',
    position: 'relative',
  },
  tileGlow: {
    position: 'absolute',
    top: -14,
    right: -14,
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
  },
  statLabel: { fontFamily: FONT_FAMILY, fontSize: 8.5, fontWeight: '800', letterSpacing: 0.4, marginBottom: 2 },
  statVal: { fontFamily: FONT_FAMILY, fontSize: 16, fontWeight: '900', color: '#FFFFFF' },
  formCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    padding: 14,
    marginBottom: 14,
    elevation: 3,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 10,
  },
  formTitle: { fontFamily: FONT_FAMILY, fontSize: 14.5, fontWeight: '800', color: '#0F172A', marginBottom: 10 },
  inputRowTwo: { flexDirection: 'row', gap: 10, marginBottom: 10 },
  inputLabel: { fontFamily: FONT_FAMILY, fontSize: 9.5, fontWeight: '800', color: '#64748B', letterSpacing: 0.4, marginBottom: 5 },
  inputBox: {
    height: 40,
    backgroundColor: '#F8FAFC',
    borderWidth: 1.5,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    paddingHorizontal: 11,
    fontFamily: FONT_FAMILY,
    fontSize: 13.5,
    fontWeight: '700',
    color: '#0F172A',
  },
  kualitasRow: { flexDirection: 'row', gap: 5, height: 40 },
  kualitasBtn: {
    flex: 1,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: '#CBD5E1',
    backgroundColor: '#F8FAFC',
    alignItems: 'center',
    justifyContent: 'center',
  },
  kualitasBtnActive: { backgroundColor: '#16A34A', borderColor: '#16A34A' },
  kualitasText: { fontFamily: FONT_FAMILY, fontSize: 10.5, fontWeight: '800', color: '#334155' },
  saveBtnFull: {
    height: 42,
    backgroundColor: '#16A34A',
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveBtnText: { fontFamily: FONT_FAMILY, fontSize: 13, fontWeight: '800', color: '#FFFFFF' },
  tableCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    padding: 14,
    elevation: 3,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 10,
  },
  tableHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
    gap: 8,
  },
  tableTitle: { fontFamily: FONT_FAMILY, fontSize: 14.5, fontWeight: '800', color: '#0F172A' },
  rangeTabs: {
    flexDirection: 'row',
    backgroundColor: '#F1F5F9',
    borderRadius: 10,
    padding: 3,
    gap: 3,
  },
  rangeTabBtn: { paddingHorizontal: 8, paddingVertical: 5, borderRadius: 7 },
  rangeTabBtnActive: { backgroundColor: '#16A34A' },
  rangeTabText: { fontFamily: FONT_FAMILY, fontSize: 10, fontWeight: '700', color: '#475569' },
  rangeTabTextActive: { color: '#FFFFFF' },
  tableHead: {
    flexDirection: 'row',
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 10,
  },
  th: { fontFamily: FONT_FAMILY, fontSize: 10, fontWeight: '800', color: '#475569' },
  tableScroll: { maxHeight: 220 },
  tableRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 11,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  cellDate: { fontFamily: FONT_FAMILY, fontSize: 11.5, fontWeight: '700', color: '#334155' },
  cellWeight: { fontFamily: FONT_FAMILY, fontSize: 12.5, fontWeight: '800', color: '#16A34A' },
  cellNote: { fontFamily: FONT_FAMILY, fontSize: 11.5, fontWeight: '600', color: '#475569', paddingRight: 6 },
  mutuPill: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 999 },
  mutuPillText: { fontFamily: FONT_FAMILY, fontSize: 9.5, fontWeight: '800', color: '#FFFFFF' },
});

import React, { useState, useRef, useCallback } from 'react';
import {
  View,
  Text,
  Image,
  TouchableOpacity,
  TextInput,
  ScrollView,
  StyleSheet,
  Alert,
  Platform,
  StatusBar,
  Keyboard,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { filterByRangeTab, getRangeLabel } from '../utils/dateFilter';
import { useAdaptiveBottomInset } from '../components/KeyboardModalWrapper';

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
  const scrollRef = useRef(null);
  const catatanRef = useRef(null);
  const formCardYRef = useRef(0);
  const bodyYRef = useRef(0);
  const { keyboardVisible, extraBottom, onLayout } = useAdaptiveBottomInset();

  const scrollToHarvestForm = useCallback(() => {
    const targetY = Math.max(0, bodyYRef.current + formCardYRef.current - 16);
    [80, 240, 420].forEach((delay) => {
      setTimeout(() => {
        scrollRef.current?.scrollTo({ y: targetY, animated: true });
      }, delay);
    });
  }, []);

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
      waktu_input: `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`,
    });
    setBeratInput('');
    setCatatanInput('');
    Keyboard.dismiss();
  };

  const visibleLogs = filterByRangeTab(harvestLogs, ['waktu_input', 'tanggal'], rangeTab);

  const getQualityBadgeStyle = (k) => {
    if (k === 'Super') return { bg: '#16A34A' };
    if (k === 'Grade A') return { bg: '#0284C7' };
    return { bg: '#0F766E' };
  };

  return (
    <View style={styles.container} onLayout={onLayout}>
      <ScrollView
        ref={scrollRef}
        style={styles.outerScroll}
        contentContainerStyle={[
          styles.content,
          keyboardVisible && { paddingBottom: extraBottom + 140 },
        ]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
      {/* Curved Emerald Header (Selaras dengan Menu Kumbung) */}
      <View style={styles.curvedHeader}>
        <View style={styles.headerGlow} />
        <View style={styles.headerTopRow}>
          <View style={styles.headerBrandRow}>
            <View>
              <Text style={styles.headerBrandTitle}>LAPORAN PANEN</Text>
              <Text style={styles.headerGreeting}>Catatan &amp; Database Panen Harian</Text>
            </View>
          </View>
        </View>
      </View>

      <View
        style={styles.bodyPadding}
        onLayout={(e) => {
          bodyYRef.current = e.nativeEvent.layout.y;
        }}
      >
        {/* Ringkasan Panen (Clean White + Aksen Tegas) */}
        <View style={styles.heroCard}>
          <View style={styles.heroHeaderRow}>
            <View style={styles.heroTitleLeft}>
              <View style={styles.heroIconWrap}>
                <Ionicons name="basket" size={16} color="#FFFFFF" />
              </View>
              <View>
                <Text style={styles.heroTitle}>Ringkasan Panen</Text>
                <Text style={styles.heroSub}>Rekap hasil panen kumbung jamur</Text>
              </View>
            </View>
            <View style={styles.heroCountPill}>
              <Text style={styles.heroCountText}>{harvestLogs.length} DATA</Text>
            </View>
          </View>

          <View style={styles.statGrid}>
            <View style={styles.statTile}>
              <View style={[styles.statIconBox, { backgroundColor: '#16A34A' }]}>
                <Ionicons name="leaf" size={14} color="#FFFFFF" />
              </View>
              <Text style={styles.statLabel}>TERAKHIR</Text>
              <View style={styles.statValRow}>
                <Text style={styles.statVal}>{latestKg.toFixed(1)}</Text>
                <Text style={styles.statUnit}>kg</Text>
              </View>
            </View>

            <View style={styles.statTile}>
              <View style={[styles.statIconBox, { backgroundColor: '#0284C7' }]}>
                <Ionicons name="layers" size={14} color="#FFFFFF" />
              </View>
              <Text style={styles.statLabel}>TOTAL PANEN</Text>
              <View style={styles.statValRow}>
                <Text style={styles.statVal}>{totalKg.toFixed(1)}</Text>
                <Text style={styles.statUnit}>kg</Text>
              </View>
            </View>

            <View style={styles.statTile}>
              <View style={[styles.statIconBox, { backgroundColor: '#EA580C' }]}>
                <Ionicons name="calendar" size={14} color="#FFFFFF" />
              </View>
              <Text style={styles.statLabel}>CATATAN</Text>
              <View style={styles.statValRow}>
                <Text style={styles.statVal}>{harvestLogs.length}</Text>
                <Text style={styles.statUnit}>x</Text>
              </View>
            </View>
          </View>
        </View>

        {/* Form Input Panen Harian */}
        <View
          style={styles.formCard}
          onLayout={(e) => {
            formCardYRef.current = e.nativeEvent.layout.y;
          }}
        >
          <Text style={[styles.formTitle, { marginBottom: 11 }]}>Input Panen Harian</Text>

          <View style={styles.inputRowTwo}>
            <View style={{ width: 96 }}>
              <Text style={styles.inputLabel}>BERAT (KG)</Text>
              <TextInput
                style={styles.inputBox}
                value={beratInput}
                onChangeText={setBeratInput}
                onFocus={scrollToHarvestForm}
                keyboardType="decimal-pad"
                returnKeyType="next"
                onSubmitEditing={() => catatanRef.current?.focus()}
                placeholder="0.0"
                placeholderTextColor="#94A3B8"
              />
            </View>

            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={styles.inputLabel}>CATATAN</Text>
              <TextInput
                ref={catatanRef}
                style={[styles.inputBox, { width: '100%', minWidth: 0 }]}
                value={catatanInput}
                onChangeText={setCatatanInput}
                onFocus={scrollToHarvestForm}
                returnKeyType="done"
                onSubmitEditing={handleSimpan}
                placeholder="Contoh: Panen pagi rak A"
                placeholderTextColor="#94A3B8"
              />
            </View>
          </View>

          <TouchableOpacity style={styles.saveBtnFull} onPress={handleSimpan}>
            <Ionicons name="checkmark-circle" size={17} color="#FFFFFF" />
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
            {visibleLogs.length > 0 ? (
              visibleLogs.map((row, idx) => (
                <View
                  key={`${rangeTab}-${row.id_panen || row.tanggal}-${idx}`}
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
              ))
            ) : (
              <View style={{ paddingVertical: 22, alignItems: 'center' }}>
                <Text style={{ fontFamily: FONT_FAMILY, fontSize: 12.5, color: '#64748B', fontWeight: '600' }}>
                  Belum ada data pada {getRangeLabel(rangeTab)} terakhir.
                </Text>
              </View>
            )}
          </ScrollView>
        </View>
      </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F4F7F5' },
  outerScroll: { flex: 1 },
  content: { paddingBottom: 24 },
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
  bodyPadding: { paddingHorizontal: 16, paddingBottom: 10 },
  heroCard: {
    marginTop: -22,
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
    marginBottom: 14,
  },
  heroHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  heroTitleLeft: { flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 },
  heroIconWrap: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: '#15803D',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroTitle: { fontFamily: FONT_FAMILY, fontSize: 15.5, fontWeight: '800', color: '#0F172A' },
  heroSub: { fontFamily: FONT_FAMILY, fontSize: 10.5, fontWeight: '600', color: '#475569', marginTop: 1 },
  heroCountPill: {
    backgroundColor: '#15803D',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  heroCountText: { fontFamily: FONT_FAMILY, fontSize: 10, fontWeight: '800', color: '#FFFFFF', letterSpacing: 0.4 },
  statGrid: { flexDirection: 'row', gap: 9 },
  statTile: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.2,
    borderColor: '#CBD5E1',
    borderRadius: 15,
    paddingVertical: 11,
    paddingHorizontal: 9,
  },
  statIconBox: {
    width: 28,
    height: 28,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 7,
  },
  statLabel: { fontFamily: FONT_FAMILY, fontSize: 9.5, fontWeight: '800', color: '#334155', letterSpacing: 0.3, marginBottom: 2 },
  statValRow: { flexDirection: 'row', alignItems: 'baseline', gap: 2 },
  statVal: { fontFamily: FONT_FAMILY, fontSize: 18, fontWeight: '900', color: '#0F172A', letterSpacing: -0.3 },
  statUnit: { fontFamily: FONT_FAMILY, fontSize: 11, fontWeight: '800', color: '#475569' },
  formCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    borderWidth: 1.2,
    borderColor: '#CBD5E1',
    padding: 15,
    marginBottom: 14,
    elevation: 2,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
  },
  formHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    marginBottom: 11,
  },
  formIconWrap: {
    width: 30,
    height: 30,
    borderRadius: 9,
    backgroundColor: '#16A34A',
    alignItems: 'center',
    justifyContent: 'center',
  },
  formTitle: { fontFamily: FONT_FAMILY, fontSize: 14.5, fontWeight: '800', color: '#0F172A' },
  inputRowTwo: { flexDirection: 'row', gap: 10, marginBottom: 11 },
  inputLabel: { fontFamily: FONT_FAMILY, fontSize: 10, fontWeight: '800', color: '#334155', letterSpacing: 0.4, marginBottom: 5 },
  inputBox: {
    height: 42,
    backgroundColor: '#F8FAFC',
    borderWidth: 1.2,
    borderColor: '#CBD5E1',
    borderRadius: 12,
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
  kualitasBtnActive: { backgroundColor: '#15803D', borderColor: '#15803D' },
  kualitasText: { fontFamily: FONT_FAMILY, fontSize: 10.5, fontWeight: '800', color: '#334155' },
  saveBtnFull: {
    height: 43,
    backgroundColor: '#15803D',
    borderRadius: 12,
    flexDirection: 'row',
    gap: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveBtnText: { fontFamily: FONT_FAMILY, fontSize: 13, fontWeight: '800', color: '#FFFFFF' },
  tableCard: {
    minHeight: 200,
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    borderWidth: 1.2,
    borderColor: '#CBD5E1',
    padding: 15,
    elevation: 2,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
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
  rangeTabBtnActive: { backgroundColor: '#15803D' },
  rangeTabText: { fontFamily: FONT_FAMILY, fontSize: 10, fontWeight: '700', color: '#475569' },
  rangeTabTextActive: { color: '#FFFFFF' },
  tableHead: {
    flexDirection: 'row',
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 10,
  },
  th: { fontFamily: FONT_FAMILY, fontSize: 10, fontWeight: '800', color: '#334155' },
  tableScroll: { maxHeight: 320 },
  tableRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 11,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  cellDate: { fontFamily: FONT_FAMILY, fontSize: 11.5, fontWeight: '700', color: '#334155' },
  cellWeight: { fontFamily: FONT_FAMILY, fontSize: 12.5, fontWeight: '800', color: '#15803D' },
  cellNote: { fontFamily: FONT_FAMILY, fontSize: 11.5, fontWeight: '600', color: '#475569', paddingRight: 6 },
  mutuPill: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 999 },
  mutuPillText: { fontFamily: FONT_FAMILY, fontSize: 9.5, fontWeight: '800', color: '#FFFFFF' },
});

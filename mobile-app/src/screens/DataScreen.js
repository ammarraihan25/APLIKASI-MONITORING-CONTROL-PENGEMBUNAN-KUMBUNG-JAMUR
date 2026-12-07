import React, { useState } from 'react';
import {
  View,
  Text,
  Image,
  TouchableOpacity,
  ScrollView,
  Modal,
  TextInput,
  StyleSheet,
  Platform,
  StatusBar,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

/**
 * HALAMAN 03: DATA SENSOR & PENAMPIL DATABASE HOSTING
 * Menampilkan data Suhu & Kelembaban yang masuk ke DB Hosting (kirim_data.php -> api.php),
 * riwayat data (1 Hari, 1 Minggu, 1 Bulan), dan pengaturan Auth Token Blynk untuk kontrol pompa.
 */
const FONT_FAMILY = Platform.select({
  web: "'Plus Jakarta Sans', 'Inter', -apple-system, BlinkMacSystemFont, sans-serif",
  default: undefined,
});
export default function DataScreen({
  blynkToken,
  dbConnected,
  dbHistory,
  intervalDb,
  suhuOn,
  suhuOff,
  onSaveToken,
  onRefreshDatabase,
}) {
  const [modalVisible, setModalVisible] = useState(false);
  const [rangeTab, setRangeTab] = useState('1h'); // '1h' | '1m' | '1b'
  const [tokenInput, setTokenInput] = useState(
    blynkToken === 'MASUKKAN_BLYNK_AUTH_TOKEN_ANDA' ? '' : blynkToken
  );

  const latest = dbHistory[0] || {
    suhu_celsius: 28.5,
    kelembaban_rh: 65.0,
    status_pompa: 'MENYEMPROT',
  };

  const getHistoryByRange = () => {
    if (rangeTab === '1h') {
      if (dbHistory.length > 5) return dbHistory;
      return [
        ...dbHistory,
        { jam_wib: '19:00:00', suhu_celsius: 27.6, kelembaban_rh: 74.2, status_pompa: 'SIAGA' },
        { jam_wib: '18:30:00', suhu_celsius: 28.2, kelembaban_rh: 69.5, status_pompa: 'MENYEMPROT' },
        { jam_wib: '18:00:00', suhu_celsius: 27.1, kelembaban_rh: 79.8, status_pompa: 'SIAGA' },
        { jam_wib: '17:30:00', suhu_celsius: 26.8, kelembaban_rh: 82.0, status_pompa: 'SIAGA' },
      ];
    }
    if (rangeTab === '1m') {
      return [
        { jam_wib: 'Sab, 19:28', suhu_celsius: 28.5, kelembaban_rh: 65.0, status_pompa: 'MENYEMPROT' },
        { jam_wib: 'Jum, 15:30', suhu_celsius: 28.1, kelembaban_rh: 68.4, status_pompa: 'MENYEMPROT' },
        { jam_wib: 'Kam, 13:15', suhu_celsius: 27.4, kelembaban_rh: 76.0, status_pompa: 'SIAGA' },
        { jam_wib: 'Rab, 16:40', suhu_celsius: 26.9, kelembaban_rh: 81.2, status_pompa: 'SIAGA' },
        { jam_wib: 'Sel, 14:20', suhu_celsius: 28.3, kelembaban_rh: 67.8, status_pompa: 'MENYEMPROT' },
        { jam_wib: 'Sen, 18:10', suhu_celsius: 27.2, kelembaban_rh: 78.5, status_pompa: 'SIAGA' },
        { jam_wib: 'Min, 11:45', suhu_celsius: 26.5, kelembaban_rh: 83.4, status_pompa: 'SIAGA' },
      ];
    }
    return [
      { jam_wib: '05 Des', suhu_celsius: 28.5, kelembaban_rh: 65.0, status_pompa: 'MENYEMPROT' },
      { jam_wib: '02 Des', suhu_celsius: 27.9, kelembaban_rh: 73.5, status_pompa: 'SIAGA' },
      { jam_wib: '29 Nov', suhu_celsius: 28.4, kelembaban_rh: 66.2, status_pompa: 'MENYEMPROT' },
      { jam_wib: '25 Nov', suhu_celsius: 26.7, kelembaban_rh: 82.1, status_pompa: 'SIAGA' },
      { jam_wib: '21 Nov', suhu_celsius: 27.3, kelembaban_rh: 77.4, status_pompa: 'SIAGA' },
      { jam_wib: '17 Nov', suhu_celsius: 28.2, kelembaban_rh: 69.0, status_pompa: 'MENYEMPROT' },
      { jam_wib: '12 Nov', suhu_celsius: 26.4, kelembaban_rh: 84.0, status_pompa: 'SIAGA' },
      { jam_wib: '08 Nov', suhu_celsius: 27.5, kelembaban_rh: 75.8, status_pompa: 'SIAGA' },
    ];
  };

  const visibleHistory = getHistoryByRange();

  const handleSave = () => {
    onSaveToken(tokenInput.trim());
    setModalVisible(false);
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
              <Text style={styles.headerBrandTitle}>DATA SENSOR</Text>
              <Text style={styles.headerGreeting}>Kumbung Jamur Klp 6</Text>
            </View>
          </View>
        </View>
      </View>

      <View style={styles.bodyPadding}>
      {/* Hero Kartu Status Data Sensor */}
      <View style={styles.heroCard}>
        <View style={styles.heroHeaderRow}>
          <View style={styles.heroTitleLeft}>
            <View style={styles.heroIconWrap}>
              <Ionicons name="pulse" size={16} color="#FFFFFF" />
            </View>
            <Text style={styles.heroTitle}>Status Data Sensor</Text>
          </View>
          <View style={styles.liveTag}>
            <View style={styles.liveDot} />
            <Text style={styles.liveTagText}>Live</Text>
          </View>
        </View>

        <View style={styles.statGrid}>
          <View style={[styles.statTile, { backgroundColor: '#F97316' }]}>
            <View style={styles.tileGlow} />
            <View style={styles.statTileIcon}>
              <Ionicons name="thermometer" size={15} color="#FFFFFF" />
            </View>
            <Text style={[styles.statLabel, { color: '#FFEDD5' }]}>SUHU MASUK</Text>
            <Text style={styles.statVal}>
              {parseFloat(latest.suhu_celsius).toFixed(1)}°C
            </Text>
          </View>

          <View style={[styles.statTile, { backgroundColor: '#0284C7' }]}>
            <View style={styles.tileGlow} />
            <View style={styles.statTileIcon}>
              <Ionicons name="water" size={15} color="#FFFFFF" />
            </View>
            <Text style={[styles.statLabel, { color: '#E0F2FE' }]}>KELEMBABAN</Text>
            <Text style={styles.statVal}>
              {parseFloat(latest.kelembaban_rh).toFixed(1)}%
            </Text>
          </View>

          <View style={[styles.statTile, { backgroundColor: '#16A34A' }]}>
            <View style={styles.tileGlow} />
            <View style={styles.statTileIcon}>
              <Ionicons name="cloud-upload" size={15} color="#FFFFFF" />
            </View>
            <Text style={[styles.statLabel, { color: '#DCFCE7' }]}>INTERVAL</Text>
            <Text style={styles.statVal}>{intervalDb} dtk</Text>
          </View>
        </View>

        <View style={styles.heroFooterStrip}>
          <View style={styles.heroFooterItem}>
            <Ionicons name="time-outline" size={13} color="#16A34A" />
            <Text style={styles.heroFooterText}>
              Log terakhir: {latest.jam_wib || '--:--:--'} WIB
            </Text>
          </View>
          <Text style={styles.heroFooterStatus}>
            {(latest.status_pompa || 'SIAGA').toUpperCase()}
          </Text>
        </View>
      </View>

      {/* Tabel Riwayat Sensor (Scrollable + Filter 1 Hari / 1 Minggu / 1 Bulan) */}
      <View style={styles.tableCard}>
        <View style={styles.tableHeaderRow}>
          <Text style={styles.tableTitle}>Riwayat Sensor</Text>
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
          <Text style={[styles.th, { flex: 1.2 }]}>WAKTU</Text>
          <Text style={[styles.th, { flex: 1 }]}>SUHU</Text>
          <Text style={[styles.th, { flex: 0.9 }]}>RH</Text>
          <Text style={[styles.th, { flex: 1, textAlign: 'right' }]}>POMPA</Text>
        </View>

        <ScrollView style={styles.tableScroll} nestedScrollEnabled showsVerticalScrollIndicator>
          {visibleHistory.map((row, idx) => {
            const suhuVal = parseFloat(row.suhu_celsius);
            const humVal = parseFloat(row.kelembaban_rh);
            const isAktif =
              (row.status_pompa || '').includes('MENYEMPROT') ||
              (row.status_pompa || '').includes('AKTIF');
            const tempColor = suhuVal >= suhuOn ? '#EF4444' : '#0F172A';

            return (
              <View
                key={`${rangeTab}-${row.jam_wib}-${idx}`}
                style={[styles.tableRow, idx === visibleHistory.length - 1 && { borderBottomWidth: 0 }]}
              >
                <Text style={[styles.cellTime, { flex: 1.2 }]}>{row.jam_wib || '--:--:--'}</Text>
                <Text style={[styles.cellTemp, { flex: 1, color: tempColor }]}>
                  {suhuVal.toFixed(1)} °C
                </Text>
                <Text style={[styles.cellRh, { flex: 0.9 }]}>{humVal.toFixed(1)}%</Text>
                <View style={{ flex: 1, alignItems: 'flex-end' }}>
                  <View style={[styles.statusPillRow, isAktif ? styles.pillAktif : styles.pillStandby]}>
                    <Text style={styles.statusPillRowText}>
                      {isAktif ? 'AKTIF' : 'SIAGA'}
                    </Text>
                  </View>
                </View>
              </View>
            );
          })}
        </ScrollView>
      </View>

      {/* Tombol Atur Token Blynk */}
      <TouchableOpacity
        style={styles.btnToken}
        onPress={() => {
          setTokenInput(blynkToken === 'MASUKKAN_BLYNK_AUTH_TOKEN_ANDA' ? '' : blynkToken);
          setModalVisible(true);
        }}
      >
        <Ionicons name="key-outline" size={16} color="#16A34A" />
        <Text style={styles.btnTokenText}>Token Kontrol Blynk</Text>
      </TouchableOpacity>

      {/* Tombol Sinkronkan Data */}
      <TouchableOpacity style={styles.btnPrimary} onPress={onRefreshDatabase}>
        <Text style={styles.btnPrimaryText}>Sinkronkan Data</Text>
      </TouchableOpacity>

      </View>

      {/* Modal Input Blynk Auth Token */}
      <Modal visible={modalVisible} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Auth Token Blynk (Kontrol V4)</Text>
              <TouchableOpacity onPress={() => setModalVisible(false)}>
                <Ionicons name="close" size={22} color="#64748B" />
              </TouchableOpacity>
            </View>
            <Text style={styles.modalDesc}>
              Token ini dipakai khusus untuk tombol sakelar pompa manual:
            </Text>
            <TextInput
              style={styles.modalInput}
              value={tokenInput}
              onChangeText={setTokenInput}
              placeholder="Contoh: DRz1yuW6X1N7tsC..."
              autoCapitalize="none"
            />
            <TouchableOpacity style={styles.btnPrimary} onPress={handleSave}>
              <Text style={styles.btnPrimaryText}>Simpan Token</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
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
  statusPill: {
    flexShrink: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  statusDot: { width: 7, height: 7, borderRadius: 4 },
  statusPillText: { fontFamily: FONT_FAMILY, fontSize: 11, fontWeight: '700' },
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
  heroTitleLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  heroIconWrap: {
    width: 30,
    height: 30,
    borderRadius: 9,
    backgroundColor: '#16A34A',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroTitle: { fontFamily: FONT_FAMILY, fontSize: 15.5, fontWeight: '800', color: '#0F172A' },
  liveTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#DCFCE7',
    borderWidth: 1,
    borderColor: '#BBF7D0',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
  },
  liveDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#16A34A' },
  liveTagText: { fontFamily: FONT_FAMILY, fontSize: 10, fontWeight: '800', color: '#15803D' },
  statGrid: {
    flexDirection: 'row',
    gap: 9,
  },
  statTile: {
    flex: 1,
    borderRadius: 15,
    paddingVertical: 12,
    paddingHorizontal: 8,
    alignItems: 'center',
    overflow: 'hidden',
    position: 'relative',
    elevation: 2,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.12,
    shadowRadius: 6,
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
  statTileIcon: {
    width: 30,
    height: 30,
    borderRadius: 10,
    backgroundColor: 'rgba(255, 255, 255, 0.22)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  statLabel: { fontFamily: FONT_FAMILY, fontSize: 8.5, fontWeight: '800', letterSpacing: 0.4, marginBottom: 2 },
  statVal: { fontFamily: FONT_FAMILY, fontSize: 16.5, fontWeight: '900', color: '#FFFFFF' },
  heroFooterStrip: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 10,
    backgroundColor: '#F0FDF4',
    borderWidth: 1,
    borderColor: '#BBF7D0',
    borderRadius: 11,
    paddingHorizontal: 11,
    paddingVertical: 7,
  },
  heroFooterItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  heroFooterText: { fontFamily: FONT_FAMILY, fontSize: 11, fontWeight: '600', color: '#166534' },
  heroFooterStatus: { fontFamily: FONT_FAMILY, fontSize: 10.5, fontWeight: '800', color: '#16A34A' },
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
    marginBottom: 14,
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
  rangeTabBtn: {
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 7,
  },
  rangeTabBtnActive: {
    backgroundColor: '#16A34A',
  },
  rangeTabText: {
    fontFamily: FONT_FAMILY,
    fontSize: 10,
    fontWeight: '700',
    color: '#475569',
  },
  rangeTabTextActive: {
    color: '#FFFFFF',
  },
  tableScroll: {
    maxHeight: 240,
  },
  tableHead: {
    flexDirection: 'row',
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 10,
  },
  th: { fontFamily: FONT_FAMILY, fontSize: 10, fontWeight: '800', color: '#475569' },
  tableRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 11,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  cellTime: { fontFamily: FONT_FAMILY, fontSize: 12, fontWeight: '700', color: '#334155' },
  cellTemp: { fontFamily: FONT_FAMILY, fontSize: 12.5, fontWeight: '800' },
  cellRh: { fontFamily: FONT_FAMILY, fontSize: 12, fontWeight: '700', color: '#0F172A' },
  statusPillRow: { paddingHorizontal: 9, paddingVertical: 4, borderRadius: 999 },
  pillAktif: { backgroundColor: '#0284C7' },
  pillStandby: { backgroundColor: '#16A34A' },
  statusPillRowText: { fontFamily: FONT_FAMILY, fontSize: 9.5, fontWeight: '800', color: '#FFFFFF' },
  btnToken: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#16A34A',
    borderRadius: 14,
    paddingVertical: 12,
    marginBottom: 12,
  },
  btnTokenText: { color: '#16A34A', fontFamily: FONT_FAMILY, fontSize: 13.5, fontWeight: '800' },
  btnPrimary: {
    backgroundColor: '#16A34A',
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: 'center',
  },
  btnPrimaryText: { color: '#FFFFFF', fontFamily: FONT_FAMILY, fontSize: 14, fontWeight: '800' },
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
    marginBottom: 10,
  },
  modalTitle: { fontFamily: FONT_FAMILY, fontSize: 16, fontWeight: '800', color: '#0F172A' },
  modalDesc: { fontFamily: FONT_FAMILY, fontSize: 12, color: '#64748B', marginBottom: 12 },
  modalInput: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontFamily: FONT_FAMILY, fontSize: 13.5, fontWeight: '600',
    marginBottom: 14,
  },
});

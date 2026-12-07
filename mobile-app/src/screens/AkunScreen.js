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
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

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
  onRefreshDatabase,
  onUpdateUser,
  onUpdatePassword,
  onLogout,
}) {
  const [modalVisible, setModalVisible] = useState(false);
  const [modalMode, setModalMode] = useState('nama'); // 'nama' | 'password'
  const [namaInput, setNamaInput] = useState(user.nama);
  const [pwInput, setPwInput] = useState('');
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
    const clamped = Math.min(300, val);
    setDurasiInput(String(clamped));
    onChangeDurasi(`${clamped} dtk`);
  };
  const [harvestModalVisible, setHarvestModalVisible] = useState(false);
  const [kontrolModalVisible, setKontrolModalVisible] = useState(false);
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
    setModalMode('nama');
    setModalVisible(true);
  };

  const openGantiPw = () => {
    setPwInput('');
    setModalMode('password');
    setModalVisible(true);
  };

  const handleSaveModal = () => {
    if (modalMode === 'nama') {
      if (!namaInput.trim()) return;
      onUpdateUser({ ...user, nama: namaInput.trim() });
      setModalVisible(false);
    } else {
      if (pwInput.length < 6) {
        Alert.alert('Perhatian', 'Password baru minimal 6 karakter.');
        return;
      }
      onUpdatePassword(pwInput);
      setModalVisible(false);
    }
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
            <Text style={styles.avatarText}>P6</Text>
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

        {/* Keamanan & Akses Akun */}
        <Text style={styles.sectionLabel}>KEAMANAN &amp; AKSES AKUN</Text>
        <View style={styles.listCard}>
          <TouchableOpacity style={styles.listItem} onPress={openEditNama}>
            <View style={styles.listLeft}>
              <View style={[styles.listIcon, { backgroundColor: '#16A34A' }]}>
                <Ionicons name="person" size={16} color="#FFFFFF" />
              </View>
              <Text style={styles.listKey}>Ubah Username &amp; Nama</Text>
            </View>
            <Text style={styles.listVal}>{user.username} ›</Text>
          </TouchableOpacity>

          <TouchableOpacity style={[styles.listItem, { borderBottomWidth: 0 }]} onPress={openGantiPw}>
            <View style={styles.listLeft}>
              <View style={[styles.listIcon, { backgroundColor: '#1E293B' }]}>
                <Ionicons name="lock-closed" size={16} color="#FFFFFF" />
              </View>
              <Text style={styles.listKey}>Ganti Password</Text>
            </View>
            <Text style={styles.listVal}>•••••••••• ›</Text>
          </TouchableOpacity>
        </View>

        {/* Pengaturan Kumbung */}
        <Text style={styles.sectionLabel}>PENGATURAN KUMBUNG</Text>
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

          <TouchableOpacity style={styles.listItem} onPress={onRefreshDatabase}>
            <View style={styles.listLeft}>
              <View style={[styles.listIcon, { backgroundColor: '#0284C7' }]}>
                <Ionicons name="sync" size={16} color="#FFFFFF" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.listKey}>Sinkronkan Data Database</Text>
                <Text style={styles.listSub}>Perbarui data terbaru dari server</Text>
              </View>
            </View>
            <Ionicons name="chevron-forward" size={17} color="#64748B" />
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.listItem, { borderBottomWidth: 0 }]}
            onPress={() =>
              onUpdateUser({
                ...user,
                alertSuhu: !user.alertSuhu,
                alertKering: !user.alertSuhu,
              })
            }
          >
            <View style={styles.listLeft}>
              <View style={[styles.listIcon, { backgroundColor: '#F97316' }]}>
                <Ionicons name="notifications" size={16} color="#FFFFFF" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.listKey}>Peringatan Iklim Kritis</Text>
                <Text style={styles.listSub}>Suhu &gt; 29°C atau RH &lt; 70%</Text>
              </View>
            </View>
            <View
              style={[
                styles.togglePill,
                user.alertSuhu ? styles.togglePillOn : styles.togglePillOff,
              ]}
            >
              <Text style={styles.togglePillText}>
                {user.alertSuhu ? 'AKTIF' : 'MATI'}
              </Text>
            </View>
          </TouchableOpacity>
        </View>

        {/* Tombol Keluar */}
        <TouchableOpacity style={styles.btnLogout} onPress={onLogout}>
          <Ionicons name="log-out-outline" size={18} color="#EF4444" />
          <Text style={styles.btnLogoutText}>Keluar dari Akun</Text>
        </TouchableOpacity>

      </View>

      {/* Modal Edit Nama / Password */}
      <Modal visible={modalVisible} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                {modalMode === 'nama' ? 'Edit Profil Petani' : 'Ganti Password Akun'}
              </Text>
              <TouchableOpacity onPress={() => setModalVisible(false)}>
                <Ionicons name="close" size={22} color="#64748B" />
              </TouchableOpacity>
            </View>
            <TextInput
              style={styles.modalInput}
              value={modalMode === 'nama' ? namaInput : pwInput}
              onChangeText={modalMode === 'nama' ? setNamaInput : setPwInput}
              placeholder={modalMode === 'nama' ? 'Nama Lengkap' : 'Password Baru (min. 6 karakter)'}
              secureTextEntry={modalMode === 'password'}
            />
            <TouchableOpacity style={styles.btnSaveModal} onPress={handleSaveModal}>
              <Text style={styles.btnSaveModalText}>Simpan Perubahan</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
      {/* Modal Kontrol & Batas Suhu */}
      <Modal visible={kontrolModalVisible} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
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
                    style={[styles.segFullBtn, pumpOn && styles.segFullBtnBrown]}
                    onPress={() => onTogglePump && onTogglePump(1)}
                  >
                    <Text style={[styles.segFullText, pumpOn && { color: '#FFFFFF' }]}>ON</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>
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
    marginTop: -38,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 14,
    elevation: 4,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.08,
    shadowRadius: 14,
    gap: 12,
    marginBottom: 14,
  },
  avatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#16A34A',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { color: '#FFFFFF', fontFamily: FONT_FAMILY, fontSize: 17, fontWeight: '800' },
  profileName: { fontFamily: FONT_FAMILY, fontSize: 15, fontWeight: '800', color: '#0F172A' },
  profileHandle: { fontFamily: FONT_FAMILY, fontSize: 11.5, color: '#64748B', marginVertical: 2 },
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
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
  },
  btnEditText: { fontFamily: FONT_FAMILY, fontSize: 11.5, fontWeight: '700', color: '#0F172A' },
  sectionLabel: {
    fontFamily: FONT_FAMILY, fontSize: 10, fontWeight: '800',
    color: '#64748B',
    letterSpacing: 0.6,
    marginBottom: 7,
  },
  listCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginBottom: 14,
    overflow: 'hidden',
  },
  listItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 13,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  listLeft: { flexDirection: 'row', alignItems: 'center', gap: 11, flex: 1 },
  listIcon: {
    width: 32,
    height: 32,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  listKey: { fontFamily: FONT_FAMILY, fontSize: 12.5, fontWeight: '700', color: '#0F172A' },
  listSub: { fontFamily: FONT_FAMILY, fontSize: 10.5, color: '#64748B', marginTop: 1 },
  listVal: { fontFamily: FONT_FAMILY, fontSize: 11.5, fontWeight: '600', color: '#64748B' },
  togglePill: {
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: 999,
  },
  togglePillOn: { backgroundColor: '#16A34A' },
  togglePillOff: { backgroundColor: '#94A3B8' },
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
    backgroundColor: '#FEF2F2',
    borderWidth: 1.5,
    borderColor: '#FECACA',
    borderRadius: 14,
    paddingVertical: 13,
    marginTop: 4,
  },
  btnLogoutText: { color: '#EF4444', fontFamily: FONT_FAMILY, fontSize: 13.5, fontWeight: '700' },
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
    fontFamily: FONT_FAMILY, fontSize: 14, fontWeight: '600',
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


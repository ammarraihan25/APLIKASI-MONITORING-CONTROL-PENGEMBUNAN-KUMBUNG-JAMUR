import React, { useState, useEffect, useMemo } from 'react';
import {
  Modal,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Alert,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { KeyboardSafeModalOverlay } from './KeyboardModalWrapper';

const FONT_FAMILY = Platform.select({
  web: "'Plus Jakarta Sans', 'Inter', -apple-system, BlinkMacSystemFont, sans-serif",
  default: undefined,
});

function getTodayIso() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
    now.getDate()
  ).padStart(2, '0')}`;
}

function getDefaultPeriodName() {
  const now = new Date();
  const bulan = now.toLocaleDateString('id-ID', { month: 'short', year: 'numeric' });
  return `Periode ${bulan}`;
}

function buildRackList(count) {
  const n = Math.max(1, parseInt(count, 10) || 1);
  return Array.from({ length: n }, (_, i) => `Rak ${i + 1}`);
}

/**
 * Modal Pengaturan Panen & Periode Tanam (Dipakai bersama oleh Menu Panen & Menu Akun)
 */
export default function HarvestSettingsModal({
  visible,
  onClose,
  activeBatch = null,
  harvestLogs = [],
  harvestMode = 'total',
  rackList = ['Rak 1', 'Rak 2', 'Rak 3', 'Rak 4'],
  initialCreatingNew = false,
  onSave,
}) {
  const [creatingNew, setCreatingNew] = useState(false);
  const [mode, setMode] = useState('total');
  const [rackCountText, setRackCountText] = useState('4');
  const [namaPeriode, setNamaPeriode] = useState('');
  const [tanggalTanam, setTanggalTanam] = useState(getTodayIso());
  const [baglogText, setBaglogText] = useState('');
  const [saving, setSaving] = useState(false);

  const activeHarvestCount = useMemo(() => {
    if (!activeBatch) return 0;
    return harvestLogs.filter((h) => String(h.id_siklus) === String(activeBatch.id_siklus)).length;
  }, [activeBatch, harvestLogs]);

  const isModeLocked = !creatingNew && Boolean(activeBatch) && activeHarvestCount > 0;

  useEffect(() => {
    if (!visible) return;
    const startAsNew = initialCreatingNew || !activeBatch;
    setCreatingNew(startAsNew);
    if (startAsNew) {
      setMode(harvestMode === 'rak' ? 'rak' : 'total');
      setRackCountText(String(Math.max(1, (rackList || []).length || 4)));
      setNamaPeriode(getDefaultPeriodName());
      setTanggalTanam(getTodayIso());
      setBaglogText('');
    } else {
      const m = activeBatch.mode_catat === 'rak' ? 'rak' : 'total';
      setMode(m);
      const list = Array.isArray(activeBatch.rack_list) && activeBatch.rack_list.length > 0
        ? activeBatch.rack_list
        : rackList;
      setRackCountText(String(Math.max(1, (list || []).length || 4)));
      setNamaPeriode(activeBatch.nama_batch || getDefaultPeriodName());
      setTanggalTanam(activeBatch.tanggal_tanam || getTodayIso());
      setBaglogText(parseInt(activeBatch.jumlah_baglog, 10) > 0 ? String(activeBatch.jumlah_baglog) : '');
    }
  }, [visible, activeBatch, harvestMode, rackList, initialCreatingNew]);

  const parsedRackCount = Math.max(1, parseInt(rackCountText, 10) || 0);
  const previewRacks = useMemo(() => {
    if (mode !== 'rak' || !rackCountText.trim() || parsedRackCount < 1) return [];
    const displayMax = Math.min(parsedRackCount, 40);
    return Array.from({ length: displayMax }, (_, i) => `Rak ${i + 1}`);
  }, [mode, rackCountText, parsedRackCount]);

  const handleStartNew = () => {
    setCreatingNew(true);
    setNamaPeriode(getDefaultPeriodName());
    setTanggalTanam(getTodayIso());
    setBaglogText('');
  };

  const handleSave = async () => {
    const cleanName = namaPeriode.trim() || getDefaultPeriodName();
    const cleanDate = tanggalTanam.trim() || getTodayIso();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(cleanDate)) {
      Alert.alert('Format Tanggal Salah', 'Gunakan format YYYY-MM-DD, contoh: 2026-12-30');
      return;
    }
    const baglog = Math.max(0, parseInt(baglogText, 10) || 0);
    const finalMode = isModeLocked ? (activeBatch.mode_catat === 'rak' ? 'rak' : 'total') : mode;
    const finalRackCount = Math.max(1, parseInt(rackCountText, 10) || 4);
    const finalRacks = isModeLocked
      ? (activeBatch.rack_list || buildRackList(finalRackCount))
      : buildRackList(finalRackCount);

    setSaving(true);
    try {
      const ok = await onSave({
        createNew: creatingNew || !activeBatch,
        id_siklus: !creatingNew && activeBatch ? activeBatch.id_siklus : null,
        nama_batch: cleanName,
        tanggal_tanam: cleanDate,
        jumlah_baglog: baglog,
        harvest_mode: finalMode,
        rack_list: finalRacks,
      });
      if (ok) onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardSafeModalOverlay variant="sheet" onBackdropPress={onClose}>
        <View style={styles.header}>
          <Text style={styles.title}>
            {creatingNew && activeBatch ? 'Periode Tanam Baru' : 'Pengaturan Panen & Periode'}
          </Text>
          <TouchableOpacity onPress={onClose}>
            <Ionicons name="close" size={22} color="#64748B" />
          </TouchableOpacity>
        </View>

        <ScrollView style={{ maxHeight: 430 }} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          <Text style={styles.label}>MODE PENCATATAN PANEN</Text>
          <View style={styles.segWrap}>
            <TouchableOpacity
              style={[styles.segBtn, mode === 'total' && styles.segBtnActive, isModeLocked && { opacity: 0.65 }]}
              disabled={isModeLocked}
              onPress={() => setMode('total')}
            >
              <Text style={[styles.segText, mode === 'total' && styles.segTextActive]}>
                Total Harian
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.segBtn, mode === 'rak' && styles.segBtnActive, isModeLocked && { opacity: 0.65 }]}
              disabled={isModeLocked}
              onPress={() => setMode('rak')}
            >
              <Text style={[styles.segText, mode === 'rak' && styles.segTextActive]}>
                Per Rak
              </Text>
            </TouchableOpacity>
          </View>

          {isModeLocked ? (
            <View style={styles.lockNotice}>
              <Ionicons name="lock-closed" size={14} color="#B45309" />
              <Text style={styles.lockNoticeText}>
                Mode dikunci karena periode ini sudah memiliki {activeHarvestCount} catatan panen. Mulai{' '}
                <Text style={{ fontWeight: '800' }}>+ Periode Baru</Text> untuk mengganti mode.
              </Text>
            </View>
          ) : (
            <Text style={styles.hint}>
              Pilih mode di awal periode. <Text style={{ fontWeight: '800' }}>Total Harian</Text> untuk catat cepat,{' '}
              <Text style={{ fontWeight: '800' }}>Per Rak</Text> untuk analisis produktivitas tiap rak.
            </Text>
          )}

          {mode === 'rak' && (
            <View style={styles.rackBox}>
              <Text style={styles.label}>JUMLAH RAK</Text>
              <TextInput
                style={[styles.input, isModeLocked && { backgroundColor: '#F1F5F9', color: '#64748B' }]}
                editable={!isModeLocked}
                value={rackCountText}
                onChangeText={setRackCountText}
                keyboardType="number-pad"
                placeholder="Contoh: 6"
                placeholderTextColor="#94A3B8"
              />
              {previewRacks.length > 0 && (
                <View style={styles.chipsWrap}>
                  {previewRacks.map((name) => (
                    <View key={name} style={styles.rackChip}>
                      <Text style={styles.rackChipText}>{name}</Text>
                    </View>
                  ))}
                  {parsedRackCount > 40 && (
                    <View style={[styles.rackChip, { backgroundColor: '#F1F5F9', borderColor: '#CBD5E1' }]}>
                      <Text style={[styles.rackChipText, { color: '#475569' }]}>
                        +{parsedRackCount - 40} lainnya
                      </Text>
                    </View>
                  )}
                </View>
              )}
            </View>
          )}

          <View style={styles.divider} />

          <Text style={styles.sectionTitle}>
            {creatingNew || !activeBatch ? 'DATA PERIODE TANAM BARU' : 'PERIODE TANAM AKTIF'}
          </Text>

          <Text style={styles.label}>NAMA PERIODE</Text>
          <TextInput
            style={styles.input}
            value={namaPeriode}
            onChangeText={setNamaPeriode}
            placeholder="Contoh: Periode Des 2026"
            placeholderTextColor="#94A3B8"
          />

          <View style={styles.twoCol}>
            <View style={{ flex: 1 }}>
              <Text style={styles.label}>TANGGAL TANAM</Text>
              <TextInput
                style={styles.input}
                value={tanggalTanam}
                onChangeText={setTanggalTanam}
                placeholder="YYYY-MM-DD"
                placeholderTextColor="#94A3B8"
              />
            </View>
            <View style={{ flex: 0.9 }}>
              <Text style={styles.label}>JML BAGLOG</Text>
              <TextInput
                style={styles.input}
                value={baglogText}
                onChangeText={setBaglogText}
                keyboardType="number-pad"
                placeholder="0"
                placeholderTextColor="#94A3B8"
              />
            </View>
          </View>
        </ScrollView>

        <View style={styles.btnRow}>
          <TouchableOpacity
            style={[styles.btnSave, saving && { opacity: 0.7 }]}
            disabled={saving}
            onPress={handleSave}
          >
            <Text style={styles.btnSaveText}>
              {saving ? 'Menyimpan...' : creatingNew && activeBatch ? 'Buat Periode' : 'Simpan'}
            </Text>
          </TouchableOpacity>
          {Boolean(activeBatch) && !creatingNew && (
            <TouchableOpacity style={styles.btnNewOutline} onPress={handleStartNew}>
              <Text style={styles.btnNewOutlineText}>+ Periode Baru</Text>
            </TouchableOpacity>
          )}
        </View>
      </KeyboardSafeModalOverlay>
    </Modal>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  title: {
    fontFamily: FONT_FAMILY,
    fontSize: 17,
    fontWeight: '800',
    color: '#0F172A',
    flex: 1,
    paddingRight: 8,
  },
  sectionTitle: {
    fontFamily: FONT_FAMILY,
    fontSize: 10.5,
    fontWeight: '800',
    color: '#64748B',
    letterSpacing: 0.6,
    marginBottom: 10,
  },
  label: {
    fontFamily: FONT_FAMILY,
    fontSize: 10.5,
    fontWeight: '800',
    color: '#475569',
    letterSpacing: 0.5,
    marginBottom: 6,
  },
  segWrap: {
    flexDirection: 'row',
    backgroundColor: '#F1F5F9',
    borderRadius: 12,
    padding: 4,
    gap: 4,
    marginBottom: 8,
  },
  segBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 9,
    alignItems: 'center',
  },
  segBtnActive: {
    backgroundColor: '#15803D',
  },
  segText: {
    fontFamily: FONT_FAMILY,
    fontSize: 12.5,
    fontWeight: '800',
    color: '#475569',
  },
  segTextActive: {
    color: '#FFFFFF',
  },
  hint: {
    fontFamily: FONT_FAMILY,
    fontSize: 11.5,
    color: '#64748B',
    lineHeight: 16,
    marginBottom: 12,
  },
  lockNotice: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 7,
    backgroundColor: '#FEF3C7',
    borderWidth: 1,
    borderColor: '#FCD34D',
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 8,
    marginBottom: 12,
  },
  lockNoticeText: {
    fontFamily: FONT_FAMILY,
    fontSize: 11.5,
    color: '#78350F',
    lineHeight: 16,
    flex: 1,
  },
  rackBox: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    padding: 10,
    marginBottom: 6,
  },
  chipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 8,
  },
  rackChip: {
    backgroundColor: '#DCFCE7',
    borderWidth: 1,
    borderColor: '#BBF7D0',
    borderRadius: 8,
    paddingHorizontal: 9,
    paddingVertical: 4,
  },
  rackChipText: {
    fontFamily: FONT_FAMILY,
    fontSize: 11,
    fontWeight: '800',
    color: '#15803D',
  },
  divider: {
    height: 1,
    backgroundColor: '#E2E8F0',
    marginVertical: 14,
  },
  input: {
    height: 44,
    borderRadius: 12,
    borderWidth: 1.3,
    borderColor: '#CBD5E1',
    backgroundColor: '#F8FAFC',
    paddingHorizontal: 12,
    fontFamily: FONT_FAMILY,
    fontSize: 13.5,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 12,
  },
  twoCol: {
    flexDirection: 'row',
    gap: 10,
  },
  btnRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 12,
  },
  btnSave: {
    flex: 1,
    backgroundColor: '#15803D',
    borderRadius: 12,
    paddingVertical: 13,
    alignItems: 'center',
  },
  btnSaveText: {
    fontFamily: FONT_FAMILY,
    fontSize: 13.5,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  btnNewOutline: {
    flex: 1,
    borderWidth: 1.5,
    borderColor: '#15803D',
    borderRadius: 12,
    paddingVertical: 13,
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
  },
  btnNewOutlineText: {
    fontFamily: FONT_FAMILY,
    fontSize: 13,
    fontWeight: '800',
    color: '#15803D',
  },
});

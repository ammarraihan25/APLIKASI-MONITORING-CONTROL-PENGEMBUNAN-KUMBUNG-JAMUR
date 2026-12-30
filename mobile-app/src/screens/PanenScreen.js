import React, { useState, useRef, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  TextInput,
  ScrollView,
  StyleSheet,
  Alert,
  Platform,
  StatusBar,
  Keyboard,
  Modal,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { filterByRangeTab, getRangeLabel, parseItemDate } from '../utils/dateFilter';
import { useAdaptiveBottomInset } from '../components/KeyboardModalWrapper';
import HarvestSettingsModal from '../components/HarvestSettingsModal';

const FONT_FAMILY = Platform.select({
  web: "'Plus Jakarta Sans', 'Inter', -apple-system, BlinkMacSystemFont, sans-serif",
  default: undefined,
});

const MONTH_SHORT_ID = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

function formatShortDateId(raw) {
  const p = parseItemDate(raw);
  if (!p) return raw || '-';
  return `${String(p.d).padStart(2, '0')} ${MONTH_SHORT_ID[p.m] || ''} ${p.y}`;
}

function calcDaysSince(startRaw, refDate = new Date()) {
  const p = parseItemDate(startRaw);
  if (!p) return null;
  const start = new Date(p.y, p.m, p.d);
  const ref = new Date(refDate.getFullYear(), refDate.getMonth(), refDate.getDate());
  return Math.floor((ref.getTime() - start.getTime()) / 86400000);
}

function parseRackDetail(raw) {
  if (!raw) return null;
  if (typeof raw === 'object') return raw;
  try {
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch (_) {
    return null;
  }
}

/**
 * HALAMAN 02: LAPORAN PANEN HARIAN, ANALISIS PRODUKTIVITAS & PERIODE TANAM
 */
export default function PanenScreen({
  user,
  harvestLogs = [],
  dbHistory = [],
  batches = [],
  activeBatch = null,
  harvestMode = 'total',
  rackList = ['Rak 1', 'Rak 2', 'Rak 3', 'Rak 4'],
  onSaveHarvestSettings,
  onSaveHarvest,
  onUpdateHarvest,
  onDeleteHarvest,
}) {
  const [subTab, setSubTab] = useState('catat'); // 'catat' | 'analisis'
  const [analysisBatchId, setAnalysisBatchId] = useState('aktif');
  const [batchPickerOpen, setBatchPickerOpen] = useState(false);
  const [expandedBatchIds, setExpandedBatchIds] = useState({});

  const [settingsModalOpen, setSettingsModalOpen] = useState(false);
  const [settingsCreateNew, setSettingsCreateNew] = useState(false);

  const [beratInput, setBeratInput] = useState('');
  const [rackInputs, setRackInputs] = useState({});
  const [catatanInput, setCatatanInput] = useState('');
  const [rangeTab, setRangeTab] = useState('1h'); // '1h' | '1m' | '1b'

  const [editModal, setEditModal] = useState(false);
  const [editRow, setEditRow] = useState(null);
  const [editMode, setEditMode] = useState('total');
  const [editBerat, setEditBerat] = useState('');
  const [editRackInputs, setEditRackInputs] = useState({});
  const [editRackNames, setEditRackNames] = useState([]);
  const [editCatatan, setEditCatatan] = useState('');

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

  const effectiveMode = activeBatch ? (activeBatch.mode_catat === 'rak' ? 'rak' : 'total') : harvestMode;
  const effectiveRacks = useMemo(() => {
    if (activeBatch && Array.isArray(activeBatch.rack_list) && activeBatch.rack_list.length > 0) {
      return activeBatch.rack_list;
    }
    return Array.isArray(rackList) && rackList.length > 0 ? rackList : ['Rak 1', 'Rak 2', 'Rak 3', 'Rak 4'];
  }, [activeBatch, rackList]);

  const rackSum = useMemo(() => {
    return effectiveRacks.reduce((sum, name) => {
      const v = parseFloat(String(rackInputs[name] || '').replace(',', '.'));
      return sum + (!Number.isNaN(v) && v > 0 ? v : 0);
    }, 0);
  }, [effectiveRacks, rackInputs]);

  const latestKg = harvestLogs.length > 0 ? parseFloat(harvestLogs[0].berat_kg) || 0 : 0;
  const totalKg = harvestLogs.reduce((acc, item) => acc + (parseFloat(item.berat_kg) || 0), 0);
  const activeAge = activeBatch ? calcDaysSince(activeBatch.tanggal_tanam) : null;

  const openSettings = (createNew = false) => {
    setSettingsCreateNew(createNew);
    setSettingsModalOpen(true);
  };

  const handleSimpan = () => {
    const now = new Date();
    const alreadyExists = harvestLogs.some((item) => {
      const p = parseItemDate(item.waktu_input) || parseItemDate(item.tanggal);
      return p && p.y === now.getFullYear() && p.m === now.getMonth() && p.d === now.getDate();
    });
    if (alreadyExists) {
      Alert.alert(
        'Sudah Dicatat Hari Ini',
        'Input panen dibatasi 1 kali per hari. Gunakan tombol Edit pada Database Panen untuk mengubah data hari ini.'
      );
      return;
    }

    let berat = 0;
    let detailRak = null;
    if (effectiveMode === 'rak') {
      const det = {};
      effectiveRacks.forEach((name) => {
        const v = parseFloat(String(rackInputs[name] || '').replace(',', '.'));
        if (!Number.isNaN(v) && v > 0) {
          det[name] = Number(v.toFixed(2));
          berat += v;
        }
      });
      if (berat <= 0) {
        Alert.alert('Perhatian', 'Isi berat minimal pada salah satu rak.');
        return;
      }
      detailRak = det;
    } else {
      berat = parseFloat(String(beratInput || '').replace(',', '.'));
      if (!berat || berat <= 0) {
        Alert.alert('Perhatian', 'Masukkan berat panen dalam kg yang valid.');
        return;
      }
    }

    const tgl = now.toLocaleDateString('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
    onSaveHarvest({
      tanggal: tgl,
      berat_kg: Number(berat.toFixed(2)),
      mode_catat: effectiveMode,
      detail_rak: detailRak,
      catatan: catatanInput.trim() || '-',
      waktu_input: `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`,
    });
    setBeratInput('');
    setRackInputs({});
    setCatatanInput('');
    Keyboard.dismiss();
  };

  const openEditRow = (row) => {
    if (!row.id_panen) {
      Alert.alert('Info', 'Data belum tersinkron dengan ID database.');
      return;
    }
    const det = parseRackDetail(row.detail_rak);
    const isRak = row.mode_catat === 'rak' && det;
    setEditRow(row);
    setEditMode(isRak ? 'rak' : 'total');
    if (isRak) {
      const names = [...new Set([...effectiveRacks, ...Object.keys(det)])];
      setEditRackNames(names);
      const map = {};
      names.forEach((n) => {
        map[n] = det[n] !== undefined ? String(det[n]) : '';
      });
      setEditRackInputs(map);
    } else {
      setEditBerat(String(parseFloat(row.berat_kg) || ''));
    }
    setEditCatatan(row.catatan === '-' ? '' : row.catatan || '');
    setEditModal(true);
  };

  const handleSaveEdit = () => {
    let berat = 0;
    let detailRak = null;
    if (editMode === 'rak') {
      const det = {};
      editRackNames.forEach((n) => {
        const v = parseFloat(String(editRackInputs[n] || '').replace(',', '.'));
        if (!Number.isNaN(v) && v > 0) {
          det[n] = Number(v.toFixed(2));
          berat += v;
        }
      });
      if (berat <= 0) {
        Alert.alert('Perhatian', 'Isi berat minimal pada salah satu rak.');
        return;
      }
      detailRak = det;
    } else {
      berat = parseFloat(String(editBerat || '').replace(',', '.'));
      if (!berat || berat <= 0) {
        Alert.alert('Perhatian', 'Masukkan berat panen dalam kg yang valid.');
        return;
      }
    }
    if (onUpdateHarvest && editRow?.id_panen) {
      onUpdateHarvest({
        id_panen: editRow.id_panen,
        berat_kg: Number(berat.toFixed(2)),
        mode_catat: editMode,
        detail_rak: detailRak,
        catatan: editCatatan.trim() || '-',
      });
    }
    setEditModal(false);
  };

  const confirmDeleteRow = (row) => {
    if (!row.id_panen) {
      Alert.alert('Info', 'Data belum tersinkron dengan ID database.');
      return;
    }
    Alert.alert(
      'Hapus Data Panen',
      `Yakin ingin menghapus catatan panen tanggal ${row.tanggal}?`,
      [
        { text: 'Batal', style: 'cancel' },
        {
          text: 'Hapus',
          style: 'destructive',
          onPress: () => onDeleteHarvest && onDeleteHarvest(row.id_panen),
        },
      ]
    );
  };

  const visibleLogs = filterByRangeTab(harvestLogs, ['waktu_input', 'tanggal'], rangeTab);

  // ---- ANALISIS & SIKLUS COMPUTATIONS ----
  const pickerOptions = useMemo(() => {
    const opts = [];
    if (activeBatch) {
      opts.push({ value: String(activeBatch.id_siklus), label: `${activeBatch.nama_batch} (Aktif)` });
    }
    batches
      .filter((b) => !activeBatch || Number(b.id_siklus) !== Number(activeBatch.id_siklus))
      .forEach((b) => {
        opts.push({ value: String(b.id_siklus), label: `${b.nama_batch} (Selesai)` });
      });
    opts.push({ value: 'all', label: 'Semua Riwayat Panen' });
    return opts;
  }, [activeBatch, batches]);

  const resolvedBatchId = useMemo(() => {
    let val = analysisBatchId;
    if (val === 'aktif') {
      val = activeBatch ? String(activeBatch.id_siklus) : 'all';
    }
    if (!pickerOptions.some((o) => o.value === val)) {
      return pickerOptions[0] ? pickerOptions[0].value : 'all';
    }
    return val;
  }, [analysisBatchId, activeBatch, pickerOptions]);

  const selectedPickerLabel =
    pickerOptions.find((o) => o.value === resolvedBatchId)?.label || 'Semua Riwayat Panen';

  const analysisBatchObj =
    resolvedBatchId === 'all' ? null : batches.find((b) => String(b.id_siklus) === resolvedBatchId) || null;

  const analysisRows = useMemo(() => {
    if (resolvedBatchId === 'all') return harvestLogs;
    return harvestLogs.filter((h) => String(h.id_siklus) === resolvedBatchId);
  }, [resolvedBatchId, harvestLogs]);

  const analysisTotalKg = analysisRows.reduce((a, b) => a + (parseFloat(b.berat_kg) || 0), 0);
  const analysisAvgKg = analysisRows.length > 0 ? analysisTotalKg / analysisRows.length : 0;

  const { firstDayText, firstSubText, intervalText } = useMemo(() => {
    let fd = '—';
    let fs = analysisBatchObj
      ? `Tanam ${formatShortDateId(analysisBatchObj.tanggal_tanam)}`
      : 'Belum ada periode tanam';
    let iv = 'Jeda: —';
    const sortedDates = analysisRows
      .map((r) => parseItemDate(r.waktu_input) || parseItemDate(r.tanggal))
      .filter(Boolean)
      .map((p) => new Date(p.y, p.m, p.d).getTime())
      .sort((a, b) => a - b);

    if (analysisBatchObj && sortedDates.length > 0) {
      const startP = parseItemDate(analysisBatchObj.tanggal_tanam);
      if (startP) {
        const startTs = new Date(startP.y, startP.m, startP.d).getTime();
        const diffFirst = Math.floor((sortedDates[0] - startTs) / 86400000);
        if (diffFirst >= 0) fd = `H+${diffFirst}`;
      }
    }
    if (sortedDates.length >= 2) {
      let sumGap = 0;
      for (let i = 1; i < sortedDates.length; i++) {
        sumGap += (sortedDates[i] - sortedDates[i - 1]) / 86400000;
      }
      iv = `Jeda rata²: ${(sumGap / (sortedDates.length - 1)).toFixed(1)} hari`;
    }
    return { firstDayText: fd, firstSubText: fs, intervalText: iv };
  }, [analysisBatchObj, analysisRows]);

  const analysisBaglog = analysisBatchObj
    ? parseInt(analysisBatchObj.jumlah_baglog, 10) || 0
    : batches.reduce((acc, b) => acc + (parseInt(b.jumlah_baglog, 10) || 0), 0);

  const yieldText =
    analysisBaglog > 0 && analysisTotalKg > 0
      ? `${Math.round((analysisTotalKg * 1000) / analysisBaglog)} g`
      : '—';

  const rackRanking = useMemo(() => {
    const totals = {};
    analysisRows.forEach((r) => {
      const det = parseRackDetail(r.detail_rak);
      if (!det) return;
      Object.entries(det).forEach(([k, v]) => {
        const kg = parseFloat(v) || 0;
        if (kg > 0) totals[k] = (totals[k] || 0) + kg;
      });
    });
    return Object.entries(totals).sort((a, b) => b[1] - a[1]);
  }, [analysisRows]);

  const hideRackCard = analysisBatchObj ? analysisBatchObj.mode_catat !== 'rak' : rackRanking.length === 0;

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
        {/* Curved Green Header */}
        <View style={styles.curvedHeader}>
          <View style={styles.headerGlow} />
          <View style={styles.headerTopRow}>
            <View style={styles.headerBrandRow}>
              <View>
                <Text style={styles.headerBrandTitle}>LAPORAN PANEN</Text>
                <Text style={styles.headerGreeting}>Catatan, Analisis &amp; Periode Tanam</Text>
              </View>
            </View>
          </View>
        </View>

        <View style={styles.bodyPadding} onLayout={(e) => { bodyYRef.current = e.nativeEvent.layout.y; }}>
          {/* Floating Sub-Tabs */}
          <View style={styles.subTabsWrap}>
            <TouchableOpacity
              style={[styles.subTabBtn, subTab === 'catat' && styles.subTabBtnActive]}
              onPress={() => setSubTab('catat')}
              activeOpacity={0.85}
            >
              <Text style={[styles.subTabText, subTab === 'catat' && styles.subTabTextActive]}>
                Catat Harian
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.subTabBtn, subTab === 'analisis' && styles.subTabBtnActive]}
              onPress={() => setSubTab('analisis')}
              activeOpacity={0.85}
            >
              <Text style={[styles.subTabText, subTab === 'analisis' && styles.subTabTextActive]}>
                Analisis &amp; Siklus
              </Text>
            </TouchableOpacity>
          </View>

          {subTab === 'catat' ? (
            <>
              {/* Hero Ringkasan Panen */}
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
                  <View style={styles.countPill}>
                    <Text style={styles.countPillText}>{harvestLogs.length} DATA</Text>
                  </View>
                </View>

                <View style={styles.statGrid}>
                  <View style={styles.statTile}>
                    <View style={[styles.statTileIcon, { backgroundColor: '#16A34A' }]}>
                      <Ionicons name="leaf" size={14} color="#FFFFFF" />
                    </View>
                    <Text style={styles.statLabel}>TERAKHIR</Text>
                    <View style={styles.statValRow}>
                      <Text style={styles.statVal}>{latestKg.toFixed(1)}</Text>
                      <Text style={styles.statUnit}>kg</Text>
                    </View>
                  </View>

                  <View style={styles.statTile}>
                    <View style={[styles.statTileIcon, { backgroundColor: '#0284C7' }]}>
                      <Ionicons name="layers" size={14} color="#FFFFFF" />
                    </View>
                    <Text style={styles.statLabel}>TOTAL PANEN</Text>
                    <View style={styles.statValRow}>
                      <Text style={styles.statVal}>{totalKg.toFixed(1)}</Text>
                      <Text style={styles.statUnit}>kg</Text>
                    </View>
                  </View>

                  <View style={styles.statTile}>
                    <View style={[styles.statTileIcon, { backgroundColor: '#EA580C' }]}>
                      <Ionicons name="calendar" size={14} color="#FFFFFF" />
                    </View>
                    <Text style={styles.statLabel}>
                      {activeAge !== null && activeAge >= 0 ? 'UMUR SIKLUS' : 'CATATAN'}
                    </Text>
                    <View style={styles.statValRow}>
                      <Text style={styles.statVal}>
                        {activeAge !== null && activeAge >= 0 ? `H+${activeAge}` : harvestLogs.length}
                      </Text>
                      {!(activeAge !== null && activeAge >= 0) && (
                        <Text style={styles.statUnit}>x</Text>
                      )}
                    </View>
                  </View>
                </View>

                {/* Active Period Strip */}
                <View style={styles.periodStrip}>
                  <Ionicons name="calendar-outline" size={14} color="#15803D" />
                  <Text style={styles.periodStripText} numberOfLines={1}>
                    {activeBatch
                      ? `${activeBatch.nama_batch} • Tanam ${formatShortDateId(activeBatch.tanggal_tanam)}`
                      : 'Belum ada periode tanam'}
                  </Text>
                  <TouchableOpacity
                    style={styles.periodStripBtn}
                    onPress={() => openSettings(!activeBatch)}
                  >
                    <Text style={styles.periodStripBtnText}>
                      {activeBatch ? 'Atur' : '+ Periode'}
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>

              {/* Form Input Panen Harian */}
              <View
                style={styles.formCard}
                onLayout={(e) => {
                  formCardYRef.current = e.nativeEvent.layout.y;
                }}
              >
                <View style={styles.formHeaderRow}>
                  <Text style={styles.sectionTitle}>Input Panen Harian</Text>
                  <View style={styles.modePill}>
                    <Text style={styles.modePillText}>
                      {effectiveMode === 'rak' ? `Per Rak (${effectiveRacks.length})` : 'Total Harian'}
                    </Text>
                  </View>
                </View>

                {effectiveMode === 'rak' ? (
                  <View style={styles.rackInputGrid}>
                    {effectiveRacks.map((name) => (
                      <View key={name} style={styles.rackInputCol}>
                        <Text style={styles.inputLabel}>{name.toUpperCase()} (KG)</Text>
                        <TextInput
                          style={styles.inputBox}
                          value={rackInputs[name] || ''}
                          onChangeText={(txt) =>
                            setRackInputs((prev) => ({ ...prev, [name]: txt }))
                          }
                          onFocus={scrollToHarvestForm}
                          keyboardType="decimal-pad"
                          placeholder="0.0"
                          placeholderTextColor="#94A3B8"
                        />
                      </View>
                    ))}
                  </View>
                ) : (
                  <View style={{ marginBottom: 10 }}>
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
                )}

                <View style={{ marginBottom: 12 }}>
                  <Text style={styles.inputLabel}>CATATAN</Text>
                  <TextInput
                    ref={catatanRef}
                    style={styles.inputBox}
                    value={catatanInput}
                    onChangeText={setCatatanInput}
                    onFocus={scrollToHarvestForm}
                    returnKeyType="done"
                    onSubmitEditing={handleSimpan}
                    placeholder=""
                    placeholderTextColor="#94A3B8"
                  />
                </View>

                <TouchableOpacity style={styles.saveBtnFull} onPress={handleSimpan}>
                  <Ionicons name="checkmark-circle" size={17} color="#FFFFFF" />
                  <Text style={styles.saveBtnText}>
                    {effectiveMode === 'rak' && rackSum > 0
                      ? `Simpan Panen • ${rackSum.toFixed(1)} kg`
                      : 'Simpan Panen'}
                  </Text>
                </TouchableOpacity>
              </View>

              {/* Database Panen Harian */}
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
                  <Text style={[styles.th, { flex: 1.15 }]}>TANGGAL</Text>
                  <Text style={[styles.th, { flex: 0.78 }]}>BERAT</Text>
                  <Text style={[styles.th, { flex: 1.25 }]}>CATATAN</Text>
                  <Text style={[styles.th, { width: 64, textAlign: 'right' }]}>AKSI</Text>
                </View>

                <ScrollView style={styles.tableScroll} nestedScrollEnabled showsVerticalScrollIndicator>
                  {visibleLogs.length > 0 ? (
                    visibleLogs.map((row, idx) => {
                      const det = parseRackDetail(row.detail_rak);
                      const rackCount = det
                        ? Object.values(det).filter((v) => parseFloat(v) > 0).length
                        : 0;
                      const hBatch = row.id_siklus
                        ? batches.find((b) => Number(b.id_siklus) === Number(row.id_siklus))
                        : activeBatch;
                      let ageLabel = '';
                      if (hBatch && hBatch.tanggal_tanam) {
                        const rp = parseItemDate(row.waktu_input) || parseItemDate(row.tanggal);
                        if (rp) {
                          const d = calcDaysSince(hBatch.tanggal_tanam, new Date(rp.y, rp.m, rp.d));
                          if (d !== null && d >= 0) ageLabel = `H+${d}`;
                        }
                      }
                      return (
                        <View
                          key={`${rangeTab}-${row.id_panen || row.tanggal}-${idx}`}
                          style={[
                            styles.tableRow,
                            idx === visibleLogs.length - 1 && { borderBottomWidth: 0 },
                          ]}
                        >
                          <View style={{ flex: 1.15, paddingRight: 4 }}>
                            <Text style={styles.cellDate} numberOfLines={1}>
                              {row.tanggal}
                            </Text>
                            {ageLabel !== '' && (
                              <Text style={styles.cellDateAge}>{ageLabel}</Text>
                            )}
                          </View>
                          <Text style={[styles.cellWeight, { flex: 0.78 }]} numberOfLines={1}>
                            {parseFloat(row.berat_kg).toFixed(1)} kg
                          </Text>
                          <View style={{ flex: 1.25, paddingRight: 4 }}>
                            {rackCount > 0 && (
                              <View style={styles.rackMiniBadge}>
                                <Text style={styles.rackMiniBadgeText}>{rackCount} rak</Text>
                              </View>
                            )}
                            <Text style={styles.cellNote} numberOfLines={2}>
                              {row.catatan || '-'}
                            </Text>
                          </View>
                          <View style={styles.actionBtnCol}>
                            <TouchableOpacity
                              style={styles.btnRowEdit}
                              onPress={() => openEditRow(row)}
                              activeOpacity={0.82}
                            >
                              <Ionicons name="pencil" size={13} color="#FFFFFF" />
                            </TouchableOpacity>
                            <TouchableOpacity
                              style={styles.btnRowDel}
                              onPress={() => confirmDeleteRow(row)}
                              activeOpacity={0.82}
                            >
                              <Ionicons name="trash" size={13} color="#FFFFFF" />
                            </TouchableOpacity>
                          </View>
                        </View>
                      );
                    })
                  ) : (
                    <View style={{ paddingVertical: 22, alignItems: 'center' }}>
                      <Text
                        style={{
                          fontFamily: FONT_FAMILY,
                          fontSize: 12.5,
                          color: '#64748B',
                          fontWeight: '600',
                        }}
                      >
                        Belum ada data pada {getRangeLabel(rangeTab)} terakhir.
                      </Text>
                    </View>
                  )}
                </ScrollView>
              </View>
            </>
          ) : (
            /* ================= SUB-VIEW 2: ANALISIS & SIKLUS ================= */
            <>
              <View style={styles.analysisCard}>
                <Text style={styles.sectionTitle}>Analisis Produktivitas</Text>
                <Text style={styles.analysisSub}>Evaluasi hasil panen per periode tanam &amp; rak</Text>

                {/* Custom Emerald Dropdown Trigger */}
                <TouchableOpacity
                  style={styles.dropdownBtn}
                  onPress={() => setBatchPickerOpen(true)}
                  activeOpacity={0.85}
                >
                  <Text style={styles.dropdownBtnText} numberOfLines={1}>
                    {selectedPickerLabel}
                  </Text>
                  <Ionicons name="chevron-down" size={17} color="#475569" />
                </TouchableOpacity>

                {/* 5 KPI Cards */}
                <View style={styles.kpiGrid}>
                  <View style={styles.kpiCard}>
                    <Text style={styles.kpiLabel}>PANEN PERDANA</Text>
                    <Text style={[styles.kpiVal, { color: '#EA580C' }]}>{firstDayText}</Text>
                    <Text style={styles.kpiSub}>{firstSubText}</Text>
                  </View>

                  <View style={[styles.kpiCard, styles.kpiCardHighlight]}>
                    <Text style={styles.kpiLabel}>TOTAL PERIODE</Text>
                    <Text style={[styles.kpiVal, { color: '#15803D' }]}>
                      {analysisTotalKg.toFixed(1)} kg
                    </Text>
                    <Text style={styles.kpiSub}>{analysisRows.length} catatan panen</Text>
                  </View>

                  <View style={styles.kpiCard}>
                    <Text style={styles.kpiLabel}>RATA-RATA / PANEN</Text>
                    <Text style={styles.kpiVal}>{analysisAvgKg.toFixed(1)} kg</Text>
                    <Text style={styles.kpiSub}>{intervalText}</Text>
                  </View>

                  <View style={styles.kpiCard}>
                    <Text style={styles.kpiLabel}>HASIL / BAGLOG</Text>
                    <Text style={styles.kpiVal}>{yieldText}</Text>
                    <Text style={styles.kpiSub}>
                      {analysisBaglog > 0
                        ? `dari ${analysisBaglog} baglog`
                        : 'Isi jml baglog di pengaturan'}
                    </Text>
                  </View>

                  <View style={[styles.kpiCard, { width: '100%' }]}>
                    <Text style={styles.kpiLabel}>TOTAL BAGLOG</Text>
                    <Text style={[styles.kpiVal, { color: '#0284C7' }]}>
                      {analysisBaglog > 0 ? String(analysisBaglog) : '—'}
                    </Text>
                    <Text style={styles.kpiSub}>
                      {analysisBaglog > 0
                        ? analysisBatchObj
                          ? analysisBatchObj.status === 'aktif'
                            ? 'baglog pada periode aktif'
                            : 'baglog pada periode ini'
                          : `total dari ${batches.length} periode`
                        : 'Isi di Pengaturan Panen'}
                    </Text>
                  </View>
                </View>
              </View>

              {/* Peringkat Rak Produktif (Disembunyikan untuk mode Total Harian) */}
              {!hideRackCard && (
                <View style={styles.analysisCard}>
                  <Text style={styles.sectionTitle}>Peringkat Rak Produktif</Text>
                  <Text style={styles.analysisSub}>Total hasil panen dari mode Per Rak</Text>

                  {rackRanking.length === 0 ? (
                    <View style={styles.emptyBox}>
                      <Text style={styles.emptyBoxText}>
                        Belum ada data panen pada periode Per Rak ini.
                      </Text>
                    </View>
                  ) : (
                    <View style={{ gap: 10 }}>
                      {rackRanking.map(([name, kg], idx) => {
                        const pct = Math.max(8, (kg / Math.max(0.1, rackRanking[0][1])) * 100);
                        return (
                          <View key={name}>
                            <View style={styles.rackBarHead}>
                              <Text style={styles.rackBarName}>
                                {idx + 1}. {name}
                              </Text>
                              <Text style={styles.rackBarKg}>{kg.toFixed(1)} kg</Text>
                            </View>
                            <View style={styles.rackBarTrack}>
                              <View style={[styles.rackBarFill, { width: `${pct}%` }]} />
                            </View>
                          </View>
                        );
                      })}
                    </View>
                  )}
                </View>
              )}

              {/* Riwayat Periode Tanam (Accordion) */}
              <View style={styles.analysisCard}>
                <View style={styles.batchListHeader}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.sectionTitle}>Riwayat Periode Tanam</Text>
                    <Text style={[styles.analysisSub, { marginBottom: 0 }]}>
                      Arsip periode lama &amp; periode aktif
                    </Text>
                  </View>
                  <TouchableOpacity
                    style={styles.btnAddPeriod}
                    onPress={() => openSettings(true)}
                  >
                    <Text style={styles.btnAddPeriodText}>+ Periode</Text>
                  </TouchableOpacity>
                </View>

                {batches.length === 0 ? (
                  <View style={[styles.emptyBox, { marginTop: 12 }]}>
                    <Text style={styles.emptyBoxText}>
                      Belum ada periode tanam. Klik + Periode untuk menetapkan tanggal tanam pertama.
                    </Text>
                  </View>
                ) : (
                  <View style={{ gap: 9, marginTop: 12 }}>
                    {batches.map((b) => {
                      const bKey = String(b.id_siklus);
                      const isOpen = Boolean(expandedBatchIds[bKey]);
                      const isAktif = b.status === 'aktif';
                      const isRak = b.mode_catat === 'rak';
                      const bRows = harvestLogs.filter((h) => String(h.id_siklus) === bKey);
                      const bKg = bRows.reduce((a, c) => a + (parseFloat(c.berat_kg) || 0), 0);
                      const baglogCount = parseInt(b.jumlah_baglog, 10) || 0;
                      const modeLabel = isRak
                        ? `Per Rak (${(b.rack_list || []).length})`
                        : 'Total Harian';

                      return (
                        <View
                          key={bKey}
                          style={[styles.batchCard, isOpen && styles.batchCardOpen]}
                        >
                          <TouchableOpacity
                            style={styles.batchHead}
                            onPress={() =>
                              setExpandedBatchIds((prev) => ({ ...prev, [bKey]: !prev[bKey] }))
                            }
                            activeOpacity={0.8}
                          >
                            <Text style={styles.batchTitle} numberOfLines={1}>
                              {b.nama_batch}
                            </Text>
                            <View style={styles.batchHeadRight}>
                              <View
                                style={[
                                  styles.batchStatusBadge,
                                  { backgroundColor: isAktif ? '#16A34A' : '#64748B' },
                                ]}
                              >
                                <Text style={styles.batchStatusText}>
                                  {isAktif ? 'AKTIF' : 'SELESAI'}
                                </Text>
                              </View>
                              <Ionicons
                                name={isOpen ? 'chevron-up' : 'chevron-down'}
                                size={17}
                                color={isOpen ? '#15803D' : '#64748B'}
                              />
                            </View>
                          </TouchableOpacity>

                          {isOpen && (
                            <View style={styles.batchDetailGrid}>
                              <View style={styles.batchDetailCell}>
                                <Text style={styles.batchDetailLbl}>MODE CATAT</Text>
                                <Text
                                  style={[
                                    styles.batchDetailVal,
                                    isRak && { color: '#15803D' },
                                  ]}
                                >
                                  {modeLabel}
                                </Text>
                              </View>
                              <View style={styles.batchDetailCell}>
                                <Text style={styles.batchDetailLbl}>TOTAL PANEN</Text>
                                <Text style={[styles.batchDetailVal, { color: '#15803D' }]}>
                                  {bKg.toFixed(1)} kg
                                </Text>
                              </View>
                              <View style={styles.batchDetailCell}>
                                <Text style={styles.batchDetailLbl}>TANGGAL TANAM</Text>
                                <Text style={styles.batchDetailVal}>
                                  {formatShortDateId(b.tanggal_tanam)}
                                </Text>
                              </View>
                              <View style={styles.batchDetailCell}>
                                <Text style={styles.batchDetailLbl}>CATATAN PANEN</Text>
                                <Text style={styles.batchDetailVal}>{bRows.length} panen</Text>
                              </View>
                              {baglogCount > 0 && (
                                <View
                                  style={[
                                    styles.batchDetailCell,
                                    {
                                      width: '100%',
                                      flexDirection: 'row',
                                      justifyContent: 'space-between',
                                      alignItems: 'center',
                                    },
                                  ]}
                                >
                                  <Text style={styles.batchDetailLbl}>TOTAL BAGLOG</Text>
                                  <Text style={styles.batchDetailVal}>{baglogCount} baglog</Text>
                                </View>
                              )}
                            </View>
                          )}
                        </View>
                      );
                    })}
                  </View>
                )}
              </View>
            </>
          )}
        </View>
      </ScrollView>

      {/* Modal Picker Pilih Periode Analisis (Emerald Theme) */}
      <Modal
        visible={batchPickerOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setBatchPickerOpen(false)}
      >
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setBatchPickerOpen(false)}
        >
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Pilih Periode Analisis</Text>
              <TouchableOpacity onPress={() => setBatchPickerOpen(false)}>
                <Ionicons name="close" size={22} color="#64748B" />
              </TouchableOpacity>
            </View>
            <ScrollView style={{ maxHeight: 300 }}>
              {pickerOptions.map((opt) => {
                const isActive = opt.value === resolvedBatchId;
                return (
                  <TouchableOpacity
                    key={opt.value}
                    style={[styles.pickerOption, isActive && styles.pickerOptionActive]}
                    onPress={() => {
                      setAnalysisBatchId(opt.value);
                      setBatchPickerOpen(false);
                    }}
                  >
                    <Text
                      style={[
                        styles.pickerOptionText,
                        isActive && styles.pickerOptionTextActive,
                      ]}
                    >
                      {opt.label}
                    </Text>
                    {isActive && <Ionicons name="checkmark" size={18} color="#FFFFFF" />}
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>
        </TouchableOpacity>
      </Modal>

      {/* Modal Edit Data Panen */}
      <Modal
        visible={editModal}
        transparent
        animationType="fade"
        onRequestClose={() => setEditModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Edit Data Panen</Text>
              <TouchableOpacity onPress={() => setEditModal(false)}>
                <Ionicons name="close" size={22} color="#64748B" />
              </TouchableOpacity>
            </View>
            <Text style={styles.modalSub}>Tanggal: {editRow?.tanggal || '-'}</Text>
            <ScrollView style={{ maxHeight: 340 }} keyboardShouldPersistTaps="handled">
              {editMode === 'rak' ? (
                <View style={styles.rackInputGrid}>
                  {editRackNames.map((n) => (
                    <View key={n} style={styles.rackInputCol}>
                      <Text style={styles.inputLabel}>{n.toUpperCase()} (KG)</Text>
                      <TextInput
                        style={styles.inputBox}
                        value={editRackInputs[n] || ''}
                        onChangeText={(txt) =>
                          setEditRackInputs((prev) => ({ ...prev, [n]: txt }))
                        }
                        keyboardType="decimal-pad"
                        placeholder="0.0"
                        placeholderTextColor="#94A3B8"
                      />
                    </View>
                  ))}
                </View>
              ) : (
                <>
                  <Text style={styles.inputLabel}>BERAT (KG)</Text>
                  <TextInput
                    style={[styles.inputBox, { marginBottom: 10 }]}
                    value={editBerat}
                    onChangeText={setEditBerat}
                    keyboardType="decimal-pad"
                    placeholder="0.0"
                    placeholderTextColor="#94A3B8"
                  />
                </>
              )}
              <Text style={styles.inputLabel}>CATATAN</Text>
              <TextInput
                style={[styles.inputBox, { marginBottom: 14 }]}
                value={editCatatan}
                onChangeText={setEditCatatan}
                placeholder=""
                placeholderTextColor="#94A3B8"
              />
            </ScrollView>
            <TouchableOpacity style={styles.saveBtnFull} onPress={handleSaveEdit}>
              <Ionicons name="checkmark-circle" size={17} color="#FFFFFF" />
              <Text style={styles.saveBtnText}>Simpan Perubahan</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Modal Pengaturan Panen & Periode */}
      <HarvestSettingsModal
        visible={settingsModalOpen}
        onClose={() => setSettingsModalOpen(false)}
        activeBatch={activeBatch}
        harvestLogs={harvestLogs}
        harvestMode={harvestMode}
        rackList={rackList}
        initialCreatingNew={settingsCreateNew}
        onSave={onSaveHarvestSettings}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F4F7F5' },
  outerScroll: { flex: 1 },
  content: { paddingBottom: 28 },
  curvedHeader: {
    backgroundColor: '#15803D',
    paddingTop: Platform.OS === 'android' ? (StatusBar.currentHeight || 28) + 12 : 16,
    paddingHorizontal: 18,
    paddingBottom: 38,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
    overflow: 'hidden',
    position: 'relative',
  },
  headerGlow: {
    position: 'absolute',
    width: 190,
    height: 190,
    borderRadius: 95,
    backgroundColor: 'rgba(255,255,255,0.08)',
    top: -65,
    right: -45,
  },
  headerTopRow: { flexDirection: 'row', alignItems: 'center' },
  headerBrandRow: { flexDirection: 'row', alignItems: 'center', gap: 11 },
  headerBrandTitle: {
    fontFamily: FONT_FAMILY,
    fontSize: 17,
    fontWeight: '900',
    color: '#FFFFFF',
    letterSpacing: 0.4,
  },
  headerGreeting: {
    fontFamily: FONT_FAMILY,
    fontSize: 12,
    fontWeight: '600',
    color: '#DCFCE7',
    marginTop: 2,
  },
  bodyPadding: { paddingHorizontal: 16, paddingBottom: 20 },
  subTabsWrap: {
    flexDirection: 'row',
    backgroundColor: '#E2E8F0',
    borderRadius: 14,
    padding: 4,
    gap: 4,
    marginTop: -22,
    marginBottom: 12,
    zIndex: 5,
    elevation: 4,
    shadowColor: '#0F172A',
    shadowOpacity: 0.08,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
  },
  subTabBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    alignItems: 'center',
  },
  subTabBtnActive: {
    backgroundColor: '#15803D',
  },
  subTabText: {
    fontFamily: FONT_FAMILY,
    fontSize: 12.5,
    fontWeight: '800',
    color: '#475569',
  },
  subTabTextActive: {
    color: '#FFFFFF',
  },
  heroCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 15,
    borderWidth: 1.2,
    borderColor: '#E2E8F0',
    marginBottom: 13,
    shadowColor: '#0F172A',
    shadowOpacity: 0.05,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 3 },
    elevation: 2,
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
    borderRadius: 11,
    backgroundColor: '#15803D',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroTitle: { fontFamily: FONT_FAMILY, fontSize: 14.5, fontWeight: '800', color: '#0F172A' },
  heroSub: { fontFamily: FONT_FAMILY, fontSize: 11, color: '#64748B', fontWeight: '600' },
  countPill: {
    backgroundColor: '#15803D',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 99,
  },
  countPillText: { fontFamily: FONT_FAMILY, fontSize: 10.5, fontWeight: '800', color: '#FFFFFF' },
  statGrid: { flexDirection: 'row', gap: 8 },
  statTile: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.1,
    borderColor: '#E2E8F0',
    borderRadius: 13,
    padding: 10,
  },
  statTileIcon: {
    width: 26,
    height: 26,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 7,
  },
  statLabel: {
    fontFamily: FONT_FAMILY,
    fontSize: 9.5,
    fontWeight: '800',
    color: '#64748B',
    letterSpacing: 0.4,
  },
  statValRow: { flexDirection: 'row', alignItems: 'baseline', gap: 2, marginTop: 2 },
  statVal: { fontFamily: FONT_FAMILY, fontSize: 17, fontWeight: '900', color: '#0F172A' },
  statUnit: { fontFamily: FONT_FAMILY, fontSize: 11, fontWeight: '700', color: '#64748B' },
  periodStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#F0FDF4',
    borderWidth: 1,
    borderColor: '#BBF7D0',
    borderRadius: 11,
    paddingVertical: 8,
    paddingLeft: 10,
    paddingRight: 8,
    marginTop: 11,
  },
  periodStripText: {
    flex: 1,
    fontFamily: FONT_FAMILY,
    fontSize: 11.5,
    fontWeight: '700',
    color: '#14532D',
  },
  periodStripBtn: {
    backgroundColor: '#15803D',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  periodStripBtnText: {
    fontFamily: FONT_FAMILY,
    fontSize: 11,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  formCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 15,
    borderWidth: 1.2,
    borderColor: '#E2E8F0',
    marginBottom: 13,
  },
  formHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  modePill: {
    backgroundColor: '#DCFCE7',
    borderRadius: 99,
    paddingHorizontal: 9,
    paddingVertical: 4,
  },
  modePillText: {
    fontFamily: FONT_FAMILY,
    fontSize: 10.5,
    fontWeight: '800',
    color: '#15803D',
  },
  sectionTitle: { fontFamily: FONT_FAMILY, fontSize: 14.5, fontWeight: '800', color: '#0F172A' },
  rackInputGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 9,
    marginBottom: 10,
  },
  rackInputCol: {
    width: '48.2%',
  },
  inputLabel: {
    fontFamily: FONT_FAMILY,
    fontSize: 10,
    fontWeight: '800',
    color: '#475569',
    letterSpacing: 0.4,
    marginBottom: 5,
  },
  inputBox: {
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
  },
  saveBtnFull: {
    backgroundColor: '#15803D',
    borderRadius: 12,
    paddingVertical: 13,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  saveBtnText: { fontFamily: FONT_FAMILY, fontSize: 13.5, fontWeight: '800', color: '#FFFFFF' },
  tableCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 15,
    borderWidth: 1.2,
    borderColor: '#E2E8F0',
  },
  tableHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
    flexWrap: 'wrap',
    gap: 6,
  },
  tableTitle: { fontFamily: FONT_FAMILY, fontSize: 14, fontWeight: '800', color: '#0F172A' },
  rangeTabs: {
    flexDirection: 'row',
    backgroundColor: '#F1F5F9',
    borderRadius: 10,
    padding: 3,
    gap: 2,
  },
  rangeTabBtn: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 7 },
  rangeTabBtnActive: { backgroundColor: '#15803D' },
  rangeTabText: { fontFamily: FONT_FAMILY, fontSize: 10.5, fontWeight: '700', color: '#475569' },
  rangeTabTextActive: { color: '#FFFFFF' },
  tableHead: {
    flexDirection: 'row',
    backgroundColor: '#F8FAFC',
    paddingVertical: 8,
    paddingHorizontal: 8,
    borderRadius: 8,
    marginBottom: 4,
  },
  th: { fontFamily: FONT_FAMILY, fontSize: 9.5, fontWeight: '800', color: '#64748B' },
  tableScroll: { maxHeight: 280 },
  tableRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 6,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  cellDate: { fontFamily: FONT_FAMILY, fontSize: 11.5, fontWeight: '700', color: '#334155' },
  cellDateAge: { fontFamily: FONT_FAMILY, fontSize: 10, fontWeight: '800', color: '#15803D', marginTop: 1 },
  cellWeight: { fontFamily: FONT_FAMILY, fontSize: 12, fontWeight: '900', color: '#15803D' },
  cellNote: { fontFamily: FONT_FAMILY, fontSize: 11, color: '#475569', fontWeight: '600' },
  rackMiniBadge: {
    alignSelf: 'flex-start',
    backgroundColor: '#DCFCE7',
    borderRadius: 5,
    paddingHorizontal: 5,
    paddingVertical: 1,
    marginBottom: 2,
  },
  rackMiniBadgeText: { fontFamily: FONT_FAMILY, fontSize: 9.5, fontWeight: '800', color: '#15803D' },
  actionBtnCol: { width: 64, flexDirection: 'row', justifyContent: 'flex-end', gap: 5 },
  btnRowEdit: {
    width: 28,
    height: 28,
    borderRadius: 8,
    backgroundColor: '#15803D',
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnRowDel: {
    width: 28,
    height: 28,
    borderRadius: 8,
    backgroundColor: '#DC2626',
    alignItems: 'center',
    justifyContent: 'center',
  },
  analysisCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 15,
    borderWidth: 1.2,
    borderColor: '#E2E8F0',
    marginBottom: 13,
  },
  analysisSub: {
    fontFamily: FONT_FAMILY,
    fontSize: 11.5,
    color: '#64748B',
    fontWeight: '600',
    marginTop: 2,
    marginBottom: 12,
  },
  dropdownBtn: {
    height: 42,
    borderRadius: 12,
    borderWidth: 1.4,
    borderColor: '#CBD5E1',
    backgroundColor: '#F8FAFC',
    paddingHorizontal: 13,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  dropdownBtnText: {
    fontFamily: FONT_FAMILY,
    fontSize: 13,
    fontWeight: '700',
    color: '#0F172A',
    flex: 1,
    paddingRight: 8,
  },
  kpiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 9,
  },
  kpiCard: {
    width: '48.2%',
    backgroundColor: '#F8FAFC',
    borderWidth: 1.1,
    borderColor: '#CBD5E1',
    borderRadius: 13,
    padding: 11,
  },
  kpiCardHighlight: {
    backgroundColor: '#F0FDF4',
    borderColor: '#86EFAC',
  },
  kpiLabel: {
    fontFamily: FONT_FAMILY,
    fontSize: 9.5,
    fontWeight: '800',
    color: '#64748B',
    letterSpacing: 0.4,
  },
  kpiVal: {
    fontFamily: FONT_FAMILY,
    fontSize: 20,
    fontWeight: '900',
    color: '#0F172A',
    marginTop: 3,
  },
  kpiSub: {
    fontFamily: FONT_FAMILY,
    fontSize: 10.5,
    color: '#64748B',
    fontWeight: '600',
    marginTop: 2,
  },
  rackBarHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  rackBarName: { fontFamily: FONT_FAMILY, fontSize: 12.5, fontWeight: '800', color: '#0F172A' },
  rackBarKg: { fontFamily: FONT_FAMILY, fontSize: 12.5, fontWeight: '900', color: '#15803D' },
  rackBarTrack: {
    height: 10,
    borderRadius: 99,
    backgroundColor: '#E2E8F0',
    overflow: 'hidden',
  },
  rackBarFill: {
    height: '100%',
    borderRadius: 99,
    backgroundColor: '#16A34A',
  },
  batchListHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  btnAddPeriod: {
    backgroundColor: '#15803D',
    borderRadius: 9,
    paddingHorizontal: 11,
    paddingVertical: 7,
  },
  btnAddPeriodText: { fontFamily: FONT_FAMILY, fontSize: 11.5, fontWeight: '800', color: '#FFFFFF' },
  emptyBox: {
    borderWidth: 1.2,
    borderStyle: 'dashed',
    borderColor: '#CBD5E1',
    borderRadius: 12,
    padding: 16,
    backgroundColor: '#F8FAFC',
    alignItems: 'center',
  },
  emptyBoxText: {
    fontFamily: FONT_FAMILY,
    fontSize: 12,
    color: '#64748B',
    fontWeight: '600',
    textAlign: 'center',
    lineHeight: 18,
  },
  batchCard: {
    borderWidth: 1.2,
    borderColor: '#E2E8F0',
    backgroundColor: '#F8FAFC',
    borderRadius: 14,
    overflow: 'hidden',
  },
  batchCardOpen: {
    borderColor: '#86EFAC',
    backgroundColor: '#FFFFFF',
  },
  batchHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 13,
    paddingVertical: 12,
    gap: 10,
  },
  batchTitle: {
    flex: 1,
    fontFamily: FONT_FAMILY,
    fontSize: 13.5,
    fontWeight: '800',
    color: '#0F172A',
  },
  batchHeadRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  batchStatusBadge: {
    borderRadius: 99,
    paddingHorizontal: 9,
    paddingVertical: 3,
  },
  batchStatusText: {
    fontFamily: FONT_FAMILY,
    fontSize: 10,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  batchDetailGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    paddingHorizontal: 13,
    paddingTop: 10,
    paddingBottom: 13,
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
  },
  batchDetailCell: {
    width: '48.2%',
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  batchDetailLbl: {
    fontFamily: FONT_FAMILY,
    fontSize: 9.5,
    fontWeight: '700',
    color: '#64748B',
    letterSpacing: 0.4,
  },
  batchDetailVal: {
    fontFamily: FONT_FAMILY,
    fontSize: 12.5,
    fontWeight: '800',
    color: '#0F172A',
    marginTop: 2,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15,23,42,0.52)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 18,
  },
  modalCard: {
    width: '100%',
    maxWidth: 420,
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 18,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  modalTitle: { fontFamily: FONT_FAMILY, fontSize: 16, fontWeight: '800', color: '#0F172A' },
  modalSub: { fontFamily: FONT_FAMILY, fontSize: 12, color: '#64748B', fontWeight: '600', marginBottom: 10 },
  pickerOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 11,
    paddingHorizontal: 12,
    borderRadius: 10,
    marginBottom: 4,
  },
  pickerOptionActive: {
    backgroundColor: '#15803D',
  },
  pickerOptionText: {
    fontFamily: FONT_FAMILY,
    fontSize: 13.5,
    fontWeight: '700',
    color: '#1E293B',
  },
  pickerOptionTextActive: {
    color: '#FFFFFF',
  },
});

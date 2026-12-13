import React from 'react';
import { View, Text, Image, TouchableOpacity, ScrollView, StyleSheet, Platform, StatusBar } from 'react-native';
import Svg, { Path, Polyline, Polygon, Line, Circle, Defs, LinearGradient, Stop } from 'react-native-svg';
import { Ionicons } from '@expo/vector-icons';

const FONT_FAMILY = Platform.select({
  web: "'Plus Jakarta Sans', 'Inter', -apple-system, BlinkMacSystemFont, sans-serif",
  default: undefined,
});

/**
 * HALAMAN 01: KONDISI KUMBUNG & IKLIM (HOME)
 */
export default function KumbungScreen({
  temp,
  hum,
  suhuOn,
  suhuOff = 26.0,
  maksDurasi,
  modeKerja,
  pumpOn,
  iotOnline = null,
  alertEnabled = true,
  lastSyncTime,
  dbHistory = [],
  harvestLogs = [],
  onTogglePump,
  onChangeMode,
  onNavigateKontrol,
  onNavigateData,
  onNavigatePanen,
}) {
  const isHot = temp >= suhuOn;
  const isDry = hum < 70.0;
  const tempPercent = Math.max(8, Math.min(100, ((temp - 20) / 12) * 100));
  const humPercent = Math.max(8, Math.min(100, hum));

  // Smooth 270° Circular Thermostat Arc Gauge (terintegrasi live dengan Suhu 20-32°C)
  const cx = 105;
  const cy = 105;
  const rArc = 82;
  const startDeg = 135;
  const sweepDeg = 270;
  const startRad = (startDeg * Math.PI) / 180;
  const endRad = ((startDeg + sweepDeg) * Math.PI) / 180;
  const startX = cx + rArc * Math.cos(startRad);
  const startY = cy + rArc * Math.sin(startRad);
  const endX = cx + rArc * Math.cos(endRad);
  const endY = cy + rArc * Math.sin(endRad);
  const arcPath = `M ${startX} ${startY} A ${rArc} ${rArc} 0 1 1 ${endX} ${endY}`;
  const arcLength = 2 * Math.PI * rArc * (sweepDeg / 360);

  const tempClamped = Math.max(20, Math.min(32, temp));
  const tempRatio = (tempClamped - 20) / 12;
  const activeArcLength = Math.max(8, tempRatio * arcLength);
  const pointerAngle = (startDeg + tempRatio * sweepDeg) * (Math.PI / 180);
  const pointerX = cx + rArc * Math.cos(pointerAngle);
  const pointerY = cy + rArc * Math.sin(pointerAngle);
  const arcColor = isHot ? '#DC2626' : temp >= suhuOff ? '#16A34A' : '#0284C7';

  // Siapkan titik grafik dari riwayat terbaru (kronologis kiri -> kanan)
  const rawSeries =
    dbHistory.length >= 2
      ? dbHistory.slice(0, 6).reverse()
      : [
        { jam_wib: '18:00', suhu_celsius: 26.5, kelembaban_rh: 82.0 },
        { jam_wib: '18:30', suhu_celsius: 27.1, kelembaban_rh: 78.4 },
        { jam_wib: '19:00', suhu_celsius: 27.8, kelembaban_rh: 71.2 },
        { jam_wib: '19:30', suhu_celsius: 28.1, kelembaban_rh: 68.4 },
        { jam_wib: '20:00', suhu_celsius: temp, kelembaban_rh: hum },
      ];

  const chartW = 320;
  const chartH = 112;
  const padX = 16;
  const padY = 14;
  const plotW = chartW - padX * 2;
  const plotH = chartH - padY * 2;
  const stepX = rawSeries.length > 1 ? plotW / (rawSeries.length - 1) : plotW;

  const tempPoints = rawSeries.map((pt, i) => {
    const t = Math.max(20, Math.min(34, parseFloat(pt.suhu_celsius) || 26));
    const x = padX + i * stepX;
    const y = padY + plotH - ((t - 20) / 14) * plotH;
    return { x, y };
  });

  const humPoints = rawSeries.map((pt, i) => {
    const h = Math.max(40, Math.min(100, parseFloat(pt.kelembaban_rh) || 80));
    const x = padX + i * stepX;
    const y = padY + plotH - ((h - 40) / 60) * plotH;
    return { x, y };
  });

  const toLineStr = (pts) => pts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
  const toAreaStr = (pts) =>
    `${padX},${chartH - padY} ${toLineStr(pts)} ${(padX + (pts.length - 1) * stepX).toFixed(1)},${chartH - padY}`;

  // Siapkan data grafik batang panen (kronologis kiri -> kanan)
  const fallbackHarvest = [
    { tanggal: '01 Des', berat_kg: 9.6 },
    { tanggal: '02 Des', berat_kg: 11.2 },
    { tanggal: '03 Des', berat_kg: 10.4 },
  ];
  const harvestBars =
    harvestLogs.length >= 4
      ? harvestLogs.slice(0, 5).reverse()
      : [...fallbackHarvest.slice(0, Math.max(0, 5 - harvestLogs.length)), ...harvestLogs.slice().reverse()];
  const maxPanenKg = Math.max(10, ...harvestBars.map((b) => parseFloat(b.berat_kg) || 0));

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>

      {/* Curved Brown Dashboard Header Menyatu dengan Banner */}
      <View style={styles.curvedHeader}>
        <View style={styles.headerGlow} />
        <View style={styles.headerTopRow}>
          <View style={styles.headerBrandRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.headerBrandTitle} numberOfLines={1}>
                MONITORING &amp; CONTROL SYSTEM
              </Text>
              <Text style={styles.headerGreeting}>Terpantau {lastSyncTime} WIB</Text>
            </View>
          </View>
        </View>
      </View>

      {/* Body Putih Bersih */}
      <View style={styles.bodyPadding}>

        {/* Info Status Online / Offline Perangkat IoT dari Blynk */}
        <View style={styles.iotStatusBar}>
          <View style={styles.iotStatusLeft}>
            <View
              style={[
                styles.iotIconWrap,
                {
                  backgroundColor:
                    iotOnline === true ? '#16A34A' : iotOnline === false ? '#DC2626' : '#64748B',
                },
              ]}
            >
              <Ionicons
                name="hardware-chip-outline"
                size={16}
                color="#FFFFFF"
              />
            </View>
            <View>
              <Text style={styles.iotTitle}>Perangkat IoT Kumbung</Text>
              <Text style={styles.iotSub}>Status koneksi ESP32 • Blynk Cloud</Text>
            </View>
          </View>
          <View
            style={[
              styles.iotBadge,
              {
                backgroundColor:
                  iotOnline === true ? '#16A34A' : iotOnline === false ? '#DC2626' : '#64748B',
                borderColor:
                  iotOnline === true ? '#15803D' : iotOnline === false ? '#B91C1C' : '#475569',
              },
            ]}
          >
            <View
              style={[
                styles.iotDot,
                {
                  backgroundColor: '#FFFFFF',
                },
              ]}
            />
            <Text
              style={[
                styles.iotBadgeText,
                {
                  color: '#FFFFFF',
                },
              ]}
            >
              {iotOnline === true ? 'ONLINE' : iotOnline === false ? 'OFFLINE' : 'MEMERIKSA'}
            </Text>
          </View>
        </View>

        {/* Hero Iklim Kumbung (Clean White Card) */}
        <View style={styles.climateHeroCard}>
          <View style={styles.climateHeroTop}>
            <View style={{ flex: 1 }}>
              <Text style={styles.climateHeroTitle}>Kondisi Iklim Kumbung</Text>
              <Text style={styles.climateHeroSub}>
                Ideal 24–28°C • RH 80–90%
              </Text>
            </View>
            <TouchableOpacity style={styles.btnHeroGhost} onPress={onNavigateKontrol}>
              <Ionicons name="options-outline" size={13} color="#FFFFFF" />
              <Text style={styles.btnHeroGhostText}>Atur Batas</Text>
            </TouchableOpacity>
          </View>

          {/* Smooth Circular Thermostat Gauge */}
          <View style={styles.dialWrapper}>
            <Svg width={206} height={188} viewBox="0 0 210 190">
              {/* Track Latar Halus */}
              <Path
                d={arcPath}
                fill="none"
                stroke="#E2E8F0"
                strokeWidth={15}
                strokeLinecap="round"
              />
              {/* Arc Aktif */}
              <Path
                d={arcPath}
                fill="none"
                stroke={arcColor}
                strokeWidth={15}
                strokeLinecap="round"
                strokeDasharray={`${activeArcLength} ${arcLength}`}
              />
              {/* Indikator Titik Suhu */}
              <Circle
                cx={pointerX}
                cy={pointerY}
                r={9.5}
                fill="#FFFFFF"
                stroke={arcColor}
                strokeWidth={4}
              />
            </Svg>
            <View style={styles.dialCenterReadout}>
              <View
                style={[
                  styles.dialStatusPill,
                  { backgroundColor: isHot ? '#DC2626' : '#16A34A' },
                ]}
              >
                <Text style={styles.dialStatusTag}>{isHot ? 'PANAS' : 'SEJUK'}</Text>
              </View>
              <Text style={[styles.dialTemp, { color: isHot ? '#DC2626' : '#0F172A' }]}>
                {temp.toFixed(1)}°C
              </Text>
              <View
                style={[
                  styles.dialRhChip,
                  { backgroundColor: isDry ? '#D97706' : '#0284C7' },
                ]}
              >
                <Ionicons name="water" size={11} color="#FFFFFF" />
                <Text style={[styles.dialDelta, { color: '#FFFFFF' }]}>
                  RH {hum.toFixed(1)}%
                </Text>
              </View>
            </View>
          </View>

          <View style={styles.arcScaleRow}>
            <Text style={styles.arcScaleEdge}>20°C</Text>
            <Text style={styles.arcScaleMid}>Target 24–28°C</Text>
            <Text style={styles.arcScaleEdge}>32°C</Text>
          </View>

          {/* 2 Stat Tiles Tegas (Suhu & Kelembaban) */}
          <View style={styles.heroStatsRow}>
            <View style={styles.heroStatTile}>
              <View style={styles.heroStatHead}>
                <View
                  style={[
                    styles.heroStatIconBox,
                    { backgroundColor: isHot ? '#DC2626' : '#EA580C' },
                  ]}
                >
                  <Ionicons name="thermometer" size={15} color="#FFFFFF" />
                </View>
                <View
                  style={[
                    styles.heroStatChip,
                    { backgroundColor: isHot ? '#DC2626' : '#16A34A' },
                  ]}
                >
                  <Text style={[styles.heroStatState, { color: '#FFFFFF' }]}>
                    {isHot ? 'Tinggi' : 'Normal'}
                  </Text>
                </View>
              </View>
              <Text style={styles.heroStatLabel}>Suhu Udara</Text>
              <View style={styles.heroStatValueRow}>
                <Text style={[styles.heroStatValue, { color: isHot ? '#DC2626' : '#0F172A' }]}>
                  {temp.toFixed(1)}
                </Text>
                <Text style={styles.heroStatUnit}>°C</Text>
              </View>
              <View style={styles.heroBarTrack}>
                <View
                  style={[
                    styles.heroBarFill,
                    {
                      width: `${tempPercent}%`,
                      backgroundColor: isHot ? '#DC2626' : '#EA580C',
                    },
                  ]}
                />
              </View>
              <Text style={styles.heroStatHint}>Batas pompa ≥ {suhuOn.toFixed(1)}°C</Text>
            </View>

            <View style={styles.heroStatTile}>
              <View style={styles.heroStatHead}>
                <View
                  style={[
                    styles.heroStatIconBox,
                    { backgroundColor: isDry ? '#D97706' : '#0284C7' },
                  ]}
                >
                  <Ionicons name="water" size={15} color="#FFFFFF" />
                </View>
                <View
                  style={[
                    styles.heroStatChip,
                    { backgroundColor: isDry ? '#D97706' : '#0284C7' },
                  ]}
                >
                  <Text style={[styles.heroStatState, { color: '#FFFFFF' }]}>
                    {isDry ? 'Kering' : 'Ideal'}
                  </Text>
                </View>
              </View>
              <Text style={styles.heroStatLabel}>Kelembaban (RH)</Text>
              <View style={styles.heroStatValueRow}>
                <Text style={[styles.heroStatValue, { color: isDry ? '#B45309' : '#0F172A' }]}>
                  {hum.toFixed(1)}
                </Text>
                <Text style={styles.heroStatUnit}>%</Text>
              </View>
              <View style={styles.heroBarTrack}>
                <View
                  style={[
                    styles.heroBarFill,
                    {
                      width: `${humPercent}%`,
                      backgroundColor: isDry ? '#D97706' : '#0284C7',
                    },
                  ]}
                />
              </View>
              <Text style={styles.heroStatHint}>Target optimal 80–90%</Text>
            </View>
          </View>

          {/* Insight Strip Ringkas (Hanya muncul saat Peringatan Iklim Kritis AKTIF di Akun) */}
          {alertEnabled && (
            <View
              style={[
                styles.heroInsight,
                {
                  backgroundColor: isHot ? '#FEE2E2' : isDry ? '#FEF3C7' : '#DCFCE7',
                  borderColor: isHot ? '#FCA5A5' : isDry ? '#FCD34D' : '#86EFAC',
                },
              ]}
            >
              <Ionicons
                name={isHot ? 'flame' : isDry ? 'alert-circle' : 'checkmark-circle'}
                size={16}
                color={isHot ? '#B91C1C' : isDry ? '#B45309' : '#15803D'}
              />
              <Text
                style={[
                  styles.heroInsightText,
                  { color: isHot ? '#7F1D1D' : isDry ? '#78350F' : '#14532D' },
                ]}
              >
                {isHot
                  ? `Suhu melewati batas (${suhuOn.toFixed(1)}°C), pengembunan dibutuhkan.`
                  : isDry
                    ? 'Kelembaban di bawah 70%, udara kumbung agak kering.'
                    : 'Iklim kumbung optimal untuk pertumbuhan miselium jamur.'}
              </Text>
            </View>
          )}
        </View>

        {/* Kartu Terpadu Status & Kontrol Pompa Misting */}
        <View style={styles.pumpControlHub}>
          <View style={styles.pumpHubHeader}>
            <View style={styles.pumpLeft}>
              <View
                style={[
                  styles.pumpIconCircle,
                  { backgroundColor: pumpOn ? '#0284C7' : '#16A34A' },
                ]}
              >
                <Ionicons
                  name="water"
                  size={18}
                  color="#FFFFFF"
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.pumpTitle}>Pompa Misting</Text>
                <Text style={styles.pumpSub} numberOfLines={1}>
                  {modeKerja === 'Auto'
                    ? `Otomatis aktif ≥ ${suhuOn.toFixed(1)}°C`
                    : `Kontrol manual • Maks ${maksDurasi}s`}
                </Text>
              </View>
            </View>
            <View
              style={[
                styles.pumpSolidBadge,
                { backgroundColor: pumpOn ? '#0284C7' : '#16A34A' },
              ]}
            >
              <View style={[styles.pumpStatusDot, { backgroundColor: '#FFFFFF' }]} />
              <Text style={styles.pumpSolidBadgeText}>
                {pumpOn ? 'MENYEMPROT' : 'SIAGA'}
              </Text>
            </View>
          </View>

          <View style={styles.pumpHubDivider} />

          {/* Mode Kerja & Pompa (2 Kolom) */}
          <View style={styles.controlGrid}>
            <View style={styles.controlCol}>
              <Text style={styles.controlLabel}>MODE KERJA</Text>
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

            <View style={styles.controlCol}>
              <Text style={styles.controlLabel}>POMPA</Text>
              <View style={styles.segFull}>
                <TouchableOpacity
                  style={[styles.segFullBtn, !pumpOn && styles.segFullBtnActive]}
                  onPress={() => onTogglePump && onTogglePump(0)}
                >
                  <Text style={[styles.segFullText, !pumpOn && { color: '#FFFFFF' }]}>OFF</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.segFullBtn, pumpOn && styles.segFullBtnBlue]}
                  onPress={() => onTogglePump && onTogglePump(1)}
                >
                  <Text style={[styles.segFullText, pumpOn && { color: '#FFFFFF' }]}>ON</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </View>
        {/* Grafik Data Sensor + Tombol ke Screen Data */}
        <View style={styles.chartCard}>
          <View style={styles.chartHeader}>
            <View>
              <Text style={styles.chartTitle}>Grafik Data Sensor</Text>
              <View style={styles.legendRow}>
                <View style={styles.legendItem}>
                  <View style={[styles.legendDot, { backgroundColor: '#F97316' }]} />
                  <Text style={styles.legendText}>Suhu (°C)</Text>
                </View>
                <View style={styles.legendItem}>
                  <View style={[styles.legendDot, { backgroundColor: '#0284C7' }]} />
                  <Text style={styles.legendText}>Kelembaban (%)</Text>
                </View>
              </View>
            </View>
            <TouchableOpacity style={styles.btnBrownOutline} onPress={onNavigateData}>
              <Text style={styles.btnBrownOutlineText}>Lihat Data</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.chartBox}>
            <Svg width="100%" height={chartH} viewBox={`0 0 ${chartW} ${chartH}`}>
              <Defs>
                <LinearGradient id="gradTemp" x1="0" y1="0" x2="0" y2="1">
                  <Stop offset="0%" stopColor="#F97316" stopOpacity="0.22" />
                  <Stop offset="100%" stopColor="#F97316" stopOpacity="0.0" />
                </LinearGradient>
                <LinearGradient id="gradHum" x1="0" y1="0" x2="0" y2="1">
                  <Stop offset="0%" stopColor="#0284C7" stopOpacity="0.18" />
                  <Stop offset="100%" stopColor="#0284C7" stopOpacity="0.0" />
                </LinearGradient>
              </Defs>

              {[0.2, 0.5, 0.8].map((frac, idx) => (
                <Line
                  key={idx}
                  x1={padX}
                  y1={padY + plotH * frac}
                  x2={chartW - padX}
                  y2={padY + plotH * frac}
                  stroke="#E2E8F0"
                  strokeWidth="1"
                  strokeDasharray="4 4"
                />
              ))}

              <Polygon points={toAreaStr(humPoints)} fill="url(#gradHum)" />
              <Polygon points={toAreaStr(tempPoints)} fill="url(#gradTemp)" />

              <Polyline
                points={toLineStr(humPoints)}
                fill="none"
                stroke="#0284C7"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <Polyline
                points={toLineStr(tempPoints)}
                fill="none"
                stroke="#F97316"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />

              {humPoints.map((p, i) => (
                <Circle key={`h-${i}`} cx={p.x} cy={p.y} r="3.2" fill="#0284C7" stroke="#FFFFFF" strokeWidth="1.2" />
              ))}
              {tempPoints.map((p, i) => (
                <Circle key={`t-${i}`} cx={p.x} cy={p.y} r="3.2" fill="#F97316" stroke="#FFFFFF" strokeWidth="1.2" />
              ))}
            </Svg>

            <View style={styles.chartXAxis}>
              {rawSeries.map((pt, idx) => (
                <Text key={idx} style={styles.chartXLabel}>
                  {(pt.jam_wib || '--:--').slice(0, 5)}
                </Text>
              ))}
            </View>
          </View>
        </View>

        {/* Grafik Batang Data Panen */}
        <View style={styles.chartCard}>
          <View style={styles.chartHeader}>
            <View>
              <Text style={styles.chartTitle}>Grafik Data Panen</Text>
              <Text style={styles.barSub}>Hasil panen harian (kg)</Text>
            </View>
            <TouchableOpacity style={styles.btnBrownOutline} onPress={onNavigatePanen}>
              <Text style={styles.btnBrownOutlineText}>Lihat Panen</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.barChartBox}>
            {harvestBars.map((item, idx) => {
              const kg = parseFloat(item.berat_kg) || 0;
              const barH = Math.max(16, Math.round((kg / maxPanenKg) * 84));
              const isLatest = idx === harvestBars.length - 1;
              return (
                <View key={idx} style={styles.barCol}>
                  <Text style={[styles.barValText, isLatest && { color: '#16A34A' }]}>
                    {kg.toFixed(1)}
                  </Text>
                  <View style={styles.barTrack}>
                    <View
                      style={[
                        styles.barFill,
                        {
                          height: barH,
                          backgroundColor: isLatest ? '#16A34A' : '#4ADE80',
                        },
                      ]}
                    />
                  </View>
                  <Text style={[styles.barDateText, isLatest && { color: '#16A34A', fontWeight: '800' }]}>
                    {(item.tanggal || '').slice(0, 6)}
                  </Text>
                </View>
              );
            })}
          </View>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F2F6F3' },
  content: { paddingBottom: 28 },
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
  espStatusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  espStatusDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: '#16A34A',
  },
  espStatusText: {
    fontFamily: FONT_FAMILY,
    fontSize: 11,
    fontWeight: '700',
    color: '#166534',
  },
  bodyPadding: {
    paddingHorizontal: 16,
  },
  iotStatusBar: {
    marginTop: -22,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingHorizontal: 13,
    paddingVertical: 11,
    marginBottom: 14,
    elevation: 4,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.07,
    shadowRadius: 10,
  },
  iotStatusLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  iotIconWrap: {
    width: 32,
    height: 32,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iotTitle: {
    fontFamily: FONT_FAMILY,
    fontSize: 12.5,
    fontWeight: '800',
    color: '#0F172A',
  },
  iotSub: {
    fontFamily: FONT_FAMILY,
    fontSize: 10.5,
    fontWeight: '500',
    color: '#64748B',
    marginTop: 1,
  },
  iotBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
  },
  iotDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  iotBadgeText: {
    fontFamily: FONT_FAMILY,
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
  pillBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 999,
  },
  pillIdeal: { backgroundColor: '#DCFCE7', borderWidth: 1, borderColor: '#BBF7D0' },
  pillHot: { backgroundColor: '#FFE4E6', borderWidth: 1, borderColor: '#FECDD3' },
  pillSiagaContrast: { backgroundColor: '#DCFCE7', borderWidth: 1, borderColor: '#86EFAC' },
  pillSpraySolid: { backgroundColor: '#2563EB' },
  dot: { width: 7, height: 7, borderRadius: 4 },
  pillText: { fontFamily: FONT_FAMILY, fontSize: 11, fontWeight: '800' },
  heroCard: {
    marginTop: -38,
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    borderWidth: 2,
    borderColor: '#16A34A',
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
  heroOnlineTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#16A34A',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  heroOnlineDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#4ADE80' },
  heroOnlineText: { fontFamily: FONT_FAMILY, fontSize: 10.5, fontWeight: '800', color: '#FFFFFF' },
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
  statVal: { fontFamily: FONT_FAMILY, fontSize: 15, fontWeight: '900', color: '#FFFFFF' },
  climateHeroCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    borderWidth: 1.2,
    borderColor: '#CBD5E1',
    padding: 17,
    marginBottom: 14,
    elevation: 3,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 12,
  },
  climateHeroTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
    marginBottom: 4,
  },
  climateHeroTitle: {
    fontFamily: FONT_FAMILY,
    fontSize: 16,
    fontWeight: '800',
    color: '#0F172A',
  },
  climateHeroSub: {
    fontFamily: FONT_FAMILY,
    fontSize: 11,
    fontWeight: '600',
    color: '#475569',
    marginTop: 2,
  },
  btnHeroGhost: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#15803D',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
  },
  btnHeroGhostText: {
    fontFamily: FONT_FAMILY,
    color: '#FFFFFF',
    fontSize: 11.5,
    fontWeight: '800',
  },
  dialWrapper: {
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
    position: 'relative',
  },
  dialCenterReadout: {
    position: 'absolute',
    top: 54,
    alignItems: 'center',
    justifyContent: 'center',
  },
  arcScaleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 32,
    marginTop: -12,
    marginBottom: 12,
  },
  arcScaleEdge: {
    fontFamily: FONT_FAMILY,
    fontSize: 10.5,
    fontWeight: '700',
    color: '#475569',
  },
  arcScaleMid: {
    fontFamily: FONT_FAMILY,
    fontSize: 10.5,
    fontWeight: '800',
    color: '#15803D',
  },
  dialStatusPill: {
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 999,
    marginBottom: 4,
  },
  dialStatusTag: {
    fontFamily: FONT_FAMILY,
    fontSize: 9.5,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: 0.7,
  },
  dialTemp: {
    fontFamily: FONT_FAMILY,
    fontSize: 31,
    fontWeight: '900',
    letterSpacing: -0.6,
  },
  dialRhChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 3.5,
    borderRadius: 999,
    marginTop: 4,
  },
  dialDelta: { fontFamily: FONT_FAMILY, fontSize: 11, fontWeight: '800' },
  heroStatsRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 4,
    marginBottom: 10,
  },
  heroStatTile: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.2,
    borderColor: '#CBD5E1',
    borderRadius: 16,
    padding: 12,
  },
  heroStatHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  heroStatIconBox: {
    width: 30,
    height: 30,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroStatChip: {
    paddingHorizontal: 9,
    paddingVertical: 3.5,
    borderRadius: 999,
  },
  heroStatLabel: {
    fontFamily: FONT_FAMILY,
    fontSize: 11.5,
    fontWeight: '700',
    color: '#334155',
  },
  heroStatState: {
    fontFamily: FONT_FAMILY,
    fontSize: 10,
    fontWeight: '800',
  },
  heroStatValueRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 2,
    marginTop: 2,
    marginBottom: 7,
  },
  heroStatValue: {
    fontFamily: FONT_FAMILY,
    fontSize: 24,
    fontWeight: '900',
    letterSpacing: -0.5,
  },
  heroStatUnit: {
    fontFamily: FONT_FAMILY,
    fontSize: 13,
    fontWeight: '800',
    color: '#475569',
  },
  heroBarTrack: {
    height: 7,
    backgroundColor: '#E2E8F0',
    borderRadius: 999,
    overflow: 'hidden',
    marginBottom: 6,
  },
  heroBarFill: {
    height: '100%',
    borderRadius: 999,
  },
  heroStatHint: {
    fontFamily: FONT_FAMILY,
    fontSize: 10,
    fontWeight: '700',
    color: '#475569',
  },
  heroInsight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 12,
    borderWidth: 1,
  },
  heroInsightText: {
    flex: 1,
    fontFamily: FONT_FAMILY,
    fontSize: 11.5,
    fontWeight: '700',
  },
  pumpControlHub: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 15,
    marginBottom: 14,
    elevation: 2,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
  },
  pumpHubHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
  },
  pumpHubDivider: {
    height: 1,
    backgroundColor: '#F1F5F9',
    marginVertical: 13,
  },
  pumpSolidBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 11,
    paddingVertical: 6.5,
    borderRadius: 999,
  },
  pumpStatusDot: { width: 7, height: 7, borderRadius: 4 },
  pumpSolidBadgeText: {
    fontFamily: FONT_FAMILY,
    fontSize: 10,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: 0.4,
  },
  pumpLeft: { flexDirection: 'row', alignItems: 'center', gap: 11, flex: 1 },
  pumpIconCircle: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pumpTitle: { fontFamily: FONT_FAMILY, fontSize: 14.5, fontWeight: '800', color: '#0F172A' },
  pumpSub: { fontFamily: FONT_FAMILY, fontSize: 11.5, color: '#475569', marginTop: 2, fontWeight: '600' },
  controlGrid: {
    flexDirection: 'row',
    gap: 12,
  },
  controlCol: {
    flex: 1,
  },
  controlLabel: {
    fontFamily: FONT_FAMILY,
    fontSize: 10.5,
    fontWeight: '800',
    color: '#475569',
    letterSpacing: 0.4,
    marginBottom: 4,
  },
  segFull: {
    flexDirection: 'row',
    backgroundColor: '#F1F5F9',
    padding: 4,
    borderRadius: 12,
    gap: 4,
    marginTop: 4,
  },
  segFullBtn: { flex: 1, paddingVertical: 9, borderRadius: 9, alignItems: 'center' },
  segFullBtnActive: { backgroundColor: '#1E293B' },
  segFullBtnBrown: { backgroundColor: '#16A34A' },
  segFullBtnBlue: { backgroundColor: '#0284C7' },
  segFullText: { fontFamily: FONT_FAMILY, fontSize: 12, fontWeight: '800', color: '#475569' },
  chartCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 14,
    marginTop: 12,
    elevation: 2,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
  },
  chartHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
    gap: 8,
  },
  chartTitle: { fontFamily: FONT_FAMILY, fontSize: 14.5, fontWeight: '800', color: '#0F172A' },
  legendRow: { flexDirection: 'row', gap: 12, marginTop: 4 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  legendDot: { width: 8, height: 8, borderRadius: 4 },
  legendText: { fontFamily: FONT_FAMILY, fontSize: 11, fontWeight: '700', color: '#475569' },
  chartBox: {
    backgroundColor: '#F8FAFC',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingTop: 6,
    paddingBottom: 8,
    paddingHorizontal: 4,
  },
  chartXAxis: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    marginTop: 2,
  },
  chartXLabel: { fontFamily: FONT_FAMILY, fontSize: 9.5, fontWeight: '700', color: '#64748B' },
  barHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    flex: 1,
  },
  barIconBadge: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: '#16A34A',
    alignItems: 'center',
    justifyContent: 'center',
  },
  barSub: { fontFamily: FONT_FAMILY, fontSize: 10.5, fontWeight: '600', color: '#64748B', marginTop: 1 },
  barChartBox: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    backgroundColor: '#F8FAFC',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingHorizontal: 12,
    paddingTop: 14,
    paddingBottom: 10,
    gap: 8,
  },
  barCol: {
    flex: 1,
    alignItems: 'center',
  },
  barValText: {
    fontFamily: FONT_FAMILY,
    fontSize: 10.5,
    fontWeight: '800',
    color: '#15803D',
    marginBottom: 4,
  },
  barTrack: {
    width: '100%',
    maxWidth: 34,
    height: 88,
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  barFill: {
    width: '100%',
    borderTopLeftRadius: 7,
    borderTopRightRadius: 7,
    borderBottomLeftRadius: 3,
    borderBottomRightRadius: 3,
  },
  barDateText: {
    fontFamily: FONT_FAMILY,
    fontSize: 9.5,
    fontWeight: '700',
    color: '#64748B',
    marginTop: 6,
  },
});
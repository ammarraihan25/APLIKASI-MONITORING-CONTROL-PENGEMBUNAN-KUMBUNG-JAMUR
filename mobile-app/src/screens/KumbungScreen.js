import React from 'react';
import { View, Text, Image, TouchableOpacity, ScrollView, StyleSheet, Platform, StatusBar } from 'react-native';
import Svg, { Polyline, Polygon, Line, Circle, Defs, LinearGradient, Stop } from 'react-native-svg';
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

  // Radial Gauge Ticks (terintegrasi live dengan Suhu 20-32°C & Kelembaban)
  const totalTicks = 40;
  const cx = 105;
  const cy = 105;
  const rInner = 82;
  const rOuter = 94;
  const tempClamped = Math.max(20, Math.min(32, temp));
  const tempRatio = (tempClamped - 20) / 12;
  const activeTickIdx = Math.round(tempRatio * (totalTicks - 1));
  const pointerAngle = (-225 + tempRatio * 270) * (Math.PI / 180);
  const pointerX = cx + 76 * Math.cos(pointerAngle);
  const pointerY = cy + 76 * Math.sin(pointerAngle);

  const ticks = Array.from({ length: totalTicks }, (_, i) => {
    const angleDeg = -225 + i * (270 / (totalTicks - 1));
    const rad = (angleDeg * Math.PI) / 180;
    const tickTemp = 20 + (i / (totalTicks - 1)) * 12;
    let color = '#E2E8F0';
    if (i <= activeTickIdx) {
      if (tickTemp >= suhuOn) color = '#EF4444';
      else if (tickTemp >= suhuOff) color = '#16A34A';
      else color = '#0EA5E9';
    }
    return {
      key: i,
      x1: cx + rInner * Math.cos(rad),
      y1: cy + rInner * Math.sin(rad),
      x2: cx + rOuter * Math.cos(rad),
      y2: cy + rOuter * Math.sin(rad),
      color,
    };
  });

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
            <Image
              source={require('../../assets/img/logo-kumbung-header.png')}
              style={styles.headerLogoImg}
              resizeMode="contain"
            />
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

        {/* Judul Section & Tombol Atur Batas */}
        <View style={styles.summaryRow}>
          <Text style={styles.summaryTitle}>Ringkasan Kondisi</Text>
          <TouchableOpacity style={styles.btnBrownOutline} onPress={onNavigateKontrol}>
            <Text style={styles.btnBrownOutlineText}>Atur Batas</Text>
          </TouchableOpacity>
        </View>

        {/* Ilustrasi Radial Gauge Dial (Terintegrasi Suhu & Kelembaban) */}
        <View style={styles.dialWrapper}>
          <Svg width={196} height={196} viewBox="0 0 210 210">
            {ticks.map((t) => (
              <Line
                key={t.key}
                x1={t.x1}
                y1={t.y1}
                x2={t.x2}
                y2={t.y2}
                stroke={t.color}
                strokeWidth={3.2}
                strokeLinecap="round"
              />
            ))}
            <Circle
              cx={pointerX}
              cy={pointerY}
              r={4.5}
              fill={isHot ? '#EF4444' : '#16A34A'}
              stroke="#FFFFFF"
              strokeWidth={1.5}
            />
          </Svg>
          <View style={styles.dialCenterCard}>
            <Text style={[styles.dialStatusTag, { color: isHot ? '#EF4444' : '#16A34A' }]}>
              {isHot ? 'PANAS' : 'SEJUK'}
            </Text>
            <Text style={[styles.dialTemp, { color: isHot ? '#EF4444' : '#0F172A' }]}>
              {temp.toFixed(1)}°C
            </Text>
            <Text style={[styles.dialDelta, { color: isDry ? '#D97706' : '#0284C7' }]}>
              RH {hum.toFixed(1)}%
            </Text>
          </View>
        </View>

        {/* Kartu Metrik Suhu & Kelembaban (Inti Aplikasi - Kontras Tinggi) */}
        <View style={styles.metricsGrid}>
          {/* Kartu Suhu */}
          <View
            style={[
              styles.metricCard,
              {
                backgroundColor: '#FFFFFF',
                borderColor: isHot ? '#FECACA' : '#BBF7D0',
              },
            ]}
          >
            <View style={styles.metricCardTop}>
              <View
                style={[
                  styles.metricIconCircle,
                  { backgroundColor: isHot ? '#EF4444' : '#F97316' },
                ]}
              >
                <Ionicons
                  name="thermometer"
                  size={16}
                  color="#FFFFFF"
                />
              </View>
              <View
                style={[
                  styles.metricSolidBadge,
                  { backgroundColor: isHot ? '#EF4444' : '#16A34A' },
                ]}
              >
                <Text style={styles.metricSolidBadgeText}>{isHot ? 'PANAS' : 'SEJUK'}</Text>
              </View>
            </View>
            <Text style={styles.metricLabel}>Suhu Udara</Text>
            <Text style={[styles.metricValue, { color: isHot ? '#EF4444' : '#0F172A' }]}>
              {temp.toFixed(1)}°C
            </Text>
            <View style={styles.rangeBar}>
              <View
                style={[
                  styles.rangeFillTemp,
                  { width: `${tempPercent}%`, backgroundColor: isHot ? '#EF4444' : '#F97316' },
                ]}
              />
            </View>
            <View style={styles.rangeLabels}>
              <Text style={styles.rangeText}>20°</Text>
              <Text style={[styles.rangeText, { color: '#16A34A', fontWeight: '800' }]}>
                Ideal 24–28°
              </Text>
              <Text style={styles.rangeText}>32°</Text>
            </View>
          </View>

          {/* Kartu Kelembaban */}
          <View
            style={[
              styles.metricCard,
              {
                backgroundColor: '#FFFFFF',
                borderColor: isDry ? '#FDE68A' : '#BAE6FD',
              },
            ]}
          >
            <View style={styles.metricCardTop}>
              <View
                style={[
                  styles.metricIconCircle,
                  { backgroundColor: isDry ? '#D97706' : '#0284C7' },
                ]}
              >
                <Ionicons
                  name="water"
                  size={16}
                  color="#FFFFFF"
                />
              </View>
              <View
                style={[
                  styles.metricSolidBadge,
                  { backgroundColor: isDry ? '#D97706' : '#16A34A' },
                ]}
              >
                <Text style={styles.metricSolidBadgeText}>{isDry ? 'KERING' : 'IDEAL'}</Text>
              </View>
            </View>
            <Text style={styles.metricLabel}>Kelembaban (RH)</Text>
            <Text style={[styles.metricValue, { color: isDry ? '#B45309' : '#0F172A' }]}>
              {hum.toFixed(1)}%
            </Text>
            <View style={styles.rangeBar}>
              <View
                style={[
                  styles.rangeFillHum,
                  { width: `${humPercent}%`, backgroundColor: isDry ? '#D97706' : '#0284C7' },
                ]}
              />
            </View>
            <View style={styles.rangeLabels}>
              <Text style={styles.rangeText}>0%</Text>
              <Text style={[styles.rangeText, { color: '#0284C7', fontWeight: '800' }]}>
                Target 80–90%
              </Text>
              <Text style={styles.rangeText}>100%</Text>
            </View>
          </View>
        </View>

        {/* Status Pompa Misting (Hijau Emerald saat Siaga / Biru Langit saat Menyemprot) */}
        <View
          style={[
            styles.pumpStatusCard,
            {
              backgroundColor: pumpOn ? '#0284C7' : '#16A34A',
              borderColor: pumpOn ? '#0369A1' : '#15803D',
              shadowColor: pumpOn ? '#0284C7' : '#16A34A',
            },
          ]}
        >
          <View style={styles.pumpLeft}>
            <View style={styles.pumpIconCircle}>
              <Ionicons name="water" size={18} color="#FFFFFF" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.pumpTitleWhite}>Pompa Misting</Text>
              <Text style={styles.pumpSubWhite} numberOfLines={1}>
                {modeKerja === 'Auto'
                  ? `Otomatis aktif ≥ ${suhuOn.toFixed(1)}°C`
                  : `Kontrol manual • Maks ${maksDurasi}s`}
              </Text>
            </View>
          </View>
          <View style={styles.pumpWhiteBadge}>
            <View
              style={[
                styles.pumpStatusDot,
                { backgroundColor: pumpOn ? '#0284C7' : '#16A34A' },
              ]}
            />
            <Text
              style={[
                styles.pumpWhiteBadgeText,
                { color: pumpOn ? '#0369A1' : '#15803D' },
              ]}
            >
              {pumpOn ? 'MENYEMPROT' : 'SIAGA'}
            </Text>
          </View>
        </View>

        {/* Mode Kerja & Pompa (2 Kolom) */}
        <View style={styles.controlGrid}>
          <View style={styles.controlCard}>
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

          <View style={styles.controlCard}>
            <Text style={styles.controlLabel}>POMPA</Text>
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
  container: { flex: 1, backgroundColor: '#F8FAF9' },
  content: { paddingBottom: 28 },
  curvedHeader: {
    backgroundColor: '#16A34A',
    paddingTop: Platform.OS === 'android' ? (StatusBar.currentHeight || 34) + 12 : 18,
    paddingBottom: 22,
    paddingHorizontal: 16,
    borderBottomLeftRadius: 32,
    borderBottomRightRadius: 32,
    overflow: 'hidden',
    position: 'relative',
    marginBottom: 14,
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
  headerLogoImg: {
    width: 48,
    height: 48,
  },
  headerBrandTitle: {
    fontFamily: FONT_FAMILY,
    fontSize: 17,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: 0.1,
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
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
    marginBottom: 12,
  },
  summaryTitle: { flex: 1, fontFamily: FONT_FAMILY, fontSize: 16, fontWeight: '800', color: '#0F172A' },
  dialWrapper: {
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 0,
    marginBottom: 10,
    position: 'relative',
  },
  dialCenterCard: {
    position: 'absolute',
    width: 130,
    height: 130,
    borderRadius: 65,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#BBF7D0',
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 4,
    shadowColor: '#16A34A',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.10,
    shadowRadius: 12,
  },
  dialStatusTag: {
    fontFamily: FONT_FAMILY,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.6,
    marginBottom: 2,
  },
  dialTemp: { fontFamily: FONT_FAMILY, fontSize: 28, fontWeight: '900', letterSpacing: -0.5 },
  dialDelta: { fontFamily: FONT_FAMILY, fontSize: 12, fontWeight: '800', marginTop: 3 },
  btnBrownOutline: {
    backgroundColor: '#DCFCE7',
    borderWidth: 1,
    borderColor: '#BBF7D0',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
  },
  btnBrownOutlineText: { fontFamily: FONT_FAMILY, color: '#15803D', fontSize: 11.5, fontWeight: '700' },
  metricsGrid: { flexDirection: 'row', gap: 12, marginBottom: 12 },
  metricCard: {
    flex: 1,
    borderRadius: 18,
    borderWidth: 2,
    padding: 14,
    elevation: 3,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 10,
  },
  metricCardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  metricIconCircle: {
    width: 30,
    height: 30,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  metricSolidBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  metricSolidBadgeText: {
    fontFamily: FONT_FAMILY,
    fontSize: 9.5,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: 0.4,
  },
  metricLabel: { fontFamily: FONT_FAMILY, fontSize: 12, color: '#475569', fontWeight: '700' },
  metricValue: {
    fontFamily: FONT_FAMILY,
    fontSize: 26,
    fontWeight: '900',
    letterSpacing: -0.5,
    marginTop: 2,
    marginBottom: 8,
  },
  rangeBar: {
    height: 8,
    backgroundColor: 'rgba(15, 23, 42, 0.08)',
    borderRadius: 999,
    overflow: 'hidden',
    marginBottom: 5,
  },
  rangeFillTemp: { height: '100%', borderRadius: 999 },
  rangeFillHum: { height: '100%', borderRadius: 999 },
  rangeLabels: { flexDirection: 'row', justifyContent: 'space-between' },
  rangeText: { fontFamily: FONT_FAMILY, fontSize: 9.5, color: '#64748B', fontWeight: '600' },
  pumpStatusCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
    borderRadius: 18,
    borderWidth: 1.5,
    padding: 14,
    marginBottom: 12,
    elevation: 3,
    shadowColor: '#16A34A',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.14,
    shadowRadius: 10,
  },
  pumpWhiteBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
  },
  pumpStatusDot: { width: 7, height: 7, borderRadius: 4 },
  pumpWhiteBadgeText: {
    fontFamily: FONT_FAMILY,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  pumpLeft: { flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 },
  pumpIconCircle: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.22)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pumpTitleWhite: { fontFamily: FONT_FAMILY, fontSize: 14.5, fontWeight: '800', color: '#FFFFFF' },
  pumpSubWhite: { fontFamily: FONT_FAMILY, fontSize: 12, color: 'rgba(255, 255, 255, 0.92)', marginTop: 2, fontWeight: '600' },
  pumpTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  pumpTitle: { fontFamily: FONT_FAMILY, fontSize: 13.5, fontWeight: '800', color: '#0F172A' },
  miniPillBrown: {
    backgroundColor: '#DCFCE7',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 999,
  },
  miniPillBrownText: { fontFamily: FONT_FAMILY, fontSize: 9, fontWeight: '800', color: '#16A34A' },
  pumpSub: { fontFamily: FONT_FAMILY, fontSize: 10.5, color: '#64748B', marginTop: 2 },
  controlGrid: {
    flexDirection: 'row',
    gap: 12,
  },
  controlCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    padding: 13,
    elevation: 2,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
  },
  controlLabel: {
    fontFamily: FONT_FAMILY,
    fontSize: 10.5,
    fontWeight: '800',
    color: '#0F172A',
    letterSpacing: 0.4,
    marginBottom: 4,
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
  chartCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    padding: 14,
    marginTop: 12,
    elevation: 3,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 10,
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
    backgroundColor: '#F0FDF4',
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: '#BBF7D0',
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
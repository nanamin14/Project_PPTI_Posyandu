import React, { useEffect, useMemo, useState } from 'react';
import {
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import Svg, {
  Circle,
  G,
  Line,
  Polygon,
  Polyline,
  Rect,
  Text as SvgText,
} from 'react-native-svg';
import BottomNavBar from '../components/BottomNavBar';
import {
  POSYANDU_KADER,
  hitungUmurBulan,
  usePosyandu,
} from '../context/PosyanduContext';

const COLORS = {
  background: '#FFFFFF',
  surfacePage: '#F7F9FA',
  blueLight: '#EFF4FF',
  blueBadge: '#E6EEFF',
  primary: '#006768',
  primaryDark: '#1D686A',
  mintLight: '#E6F4F1',
  mintSoft: '#D5EDE8',
  emerald: '#10B981',
  emeraldSoft: '#ECFDF5',
  warning: '#B45309',
  warningSoft: '#FEF3C7',
  textPrimary: '#121C2A',
  textSecondary: '#3D4949',
  textMuted: '#525F5D',
  textLight: '#6D7979',
  borderSubtle: '#E2ECEA',
};

const METRIC_TABS = [
  {
    key: 'BB',
    label: 'Berat Badan',
    chartTitle: 'Kurva Pertumbuhan KMS (BB/U)',
    unit: 'kg',
    minY: 0,
    maxY: 16,
    yTicks: [0, 4, 8, 12, 16],
    // Kurva referensi KMS (umur bulan: 0, 6, 12, 18, 24)
    upperNormal: [4.4, 9.2, 11.4, 13.0, 14.5],
    median: [3.3, 7.6, 9.5, 10.9, 12.2],
    lowerNormal: [2.5, 6.2, 7.9, 9.1, 10.2],
    bgmThreshold: [2.1, 5.4, 6.9, 8.0, 9.0],
  },
  {
    key: 'TB',
    label: 'Tinggi',
    chartTitle: 'Kurva Pertumbuhan KMS (TB/U)',
    unit: 'cm',
    minY: 45,
    maxY: 100,
    yTicks: [45, 60, 75, 90, 100],
    upperNormal: [53.7, 71.9, 80.5, 87.3, 93.2],
    median: [49.9, 67.6, 75.7, 82.3, 87.8],
    lowerNormal: [46.1, 63.3, 71.0, 77.2, 82.5],
    bgmThreshold: [44.2, 61.2, 68.6, 74.7, 79.7],
  },
  {
    key: 'LINGKAR',
    label: 'Lingkar',
    chartTitle: 'Kurva Lingkar Kepala & LiLA',
    unit: 'cm',
    minY: 10,
    maxY: 55,
    yTicks: [10, 22, 34, 44, 55],
    upperNormal: [37.0, 45.8, 48.6, 50.2, 51.4],
    median: [34.5, 43.3, 46.1, 47.6, 48.7],
    lowerNormal: [31.9, 40.9, 43.6, 45.0, 46.1],
    bgmThreshold: [30.7, 39.7, 42.3, 43.7, 44.8],
  },
];

const REFERENCE_AGES = [0, 6, 12, 18, 24];
const X_AXIS_TICKS = [0, 3, 6, 9, 12, 18, 24];

function KmsChartSvg({
  metricConfig,
  records,
  chartWidth = 326,
  selectedPointId,
  onSelectPoint,
}) {
  const width = Math.max(260, chartWidth);
  const height = Math.round(Math.min(280, Math.max(228, width * 0.65)));
  const padLeft = 38;
  const padRight = 18;
  const padTop = 28;
  const padBottom = 30;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const maxAge = useMemo(() => {
    const highest = records.reduce(
      (max, r) => Math.max(max, Number(r.umur_bulan) || 0),
      24
    );
    return highest > 24 ? Math.ceil(highest / 6) * 6 : 24;
  }, [records]);

  const mapX = (age) =>
    padLeft + (Math.min(Math.max(age, 0), maxAge) / maxAge) * plotW;
  const mapY = (val) => {
    const ratio =
      (val - metricConfig.minY) / (metricConfig.maxY - metricConfig.minY);
    const clamped = Math.min(Math.max(ratio, 0), 1);
    return padTop + plotH - clamped * plotH;
  };

  const buildBandPolygon = (topArr, bottomArr) => {
    const topPts = REFERENCE_AGES.map(
      (age, idx) => `${mapX(age).toFixed(1)},${mapY(topArr[idx]).toFixed(1)}`
    );
    const botPts = [...REFERENCE_AGES]
      .reverse()
      .map((age, revIdx) => {
        const idx = REFERENCE_AGES.length - 1 - revIdx;
        return `${mapX(age).toFixed(1)},${mapY(bottomArr[idx]).toFixed(1)}`;
      });
    return [...topPts, ...botPts].join(' ');
  };

  const greenBandPoints = buildBandPolygon(
    metricConfig.upperNormal,
    metricConfig.lowerNormal
  );
  const yellowBandPoints = buildBandPolygon(
    metricConfig.lowerNormal,
    metricConfig.bgmThreshold
  );
  const medianPoints = REFERENCE_AGES.map(
    (age, idx) =>
      `${mapX(age).toFixed(1)},${mapY(metricConfig.median[idx]).toFixed(1)}`
  ).join(' ');
  const bgmPoints = REFERENCE_AGES.map(
    (age, idx) =>
      `${mapX(age).toFixed(1)},${mapY(metricConfig.bgmThreshold[idx]).toFixed(1)}`
  ).join(' ');

  const sortedRecords = useMemo(
    () => [...records].sort((a, b) => a.umur_bulan - b.umur_bulan),
    [records]
  );

  const dataCoords = sortedRecords
    .map((item) => {
      const value =
        metricConfig.key === 'BB'
          ? item.berat_badan
          : metricConfig.key === 'TB'
          ? item.tinggi_badan
          : item.lingkar_kepala || item.lingkar_lengan;
      if (!value || value <= 0) return null;
      return {
        x: mapX(item.umur_bulan),
        y: mapY(value),
        value,
        umur: item.umur_bulan,
        record: item,
      };
    })
    .filter(Boolean);

  const dataPolyline = dataCoords
    .map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`)
    .join(' ');

  const activePoint =
    dataCoords.find((p) => p.record.id_kunjungan === selectedPointId) ||
    (dataCoords.length > 0 ? dataCoords[dataCoords.length - 1] : null);

  return (
    <Svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`}>
      {/* Satuan Sumbu Y */}
      <SvgText
        x={padLeft - 4}
        y={13}
        fontSize="10"
        fontWeight="600"
        fill={COLORS.textSecondary}
        textAnchor="end"
      >
        ({metricConfig.unit})
      </SvgText>

      {/* Grid Vertikal Tipis */}
      {X_AXIS_TICKS.map((age) => {
        const x = mapX(age);
        return (
          <Line
            key={`vx-${age}`}
            x1={x}
            y1={padTop}
            x2={x}
            y2={padTop + plotH}
            stroke="#EDF2F1"
            strokeWidth="0.9"
            strokeDasharray="3,3"
          />
        );
      })}

      {/* Grid Horizontal Tipis */}
      {metricConfig.yTicks.map((tick) => {
        const y = mapY(tick);
        return (
          <G key={`y-${tick}`}>
            <Line
              x1={padLeft}
              y1={y}
              x2={width - padRight}
              y2={y}
              stroke="#E2ECEA"
              strokeWidth="0.9"
              strokeDasharray="3,3"
            />
            <SvgText
              x={padLeft - 6}
              y={y + 3}
              fontSize="10"
              fill={COLORS.textMuted}
              textAnchor="end"
            >
              {tick}
            </SvgText>
          </G>
        );
      })}

      {/* Pita Warna KMS */}
      <Polygon points={greenBandPoints} fill="rgba(16, 185, 129, 0.22)" />
      <Polygon points={yellowBandPoints} fill="rgba(245, 158, 11, 0.26)" />

      {/* Garis Median Kemenkes */}
      <Polyline
        points={medianPoints}
        fill="none"
        stroke="#10B981"
        strokeWidth="1.2"
        strokeDasharray="4,4"
      />

      {/* Garis Batas Merah Tipis (BGM) di bawah pita kuning */}
      <Polyline
        points={bgmPoints}
        fill="none"
        stroke="#EF4444"
        strokeWidth="1.4"
      />

      {/* Sumbu X & Y */}
      <Line
        x1={padLeft}
        y1={padTop}
        x2={padLeft}
        y2={padTop + plotH}
        stroke="#94A3B8"
        strokeWidth="1.2"
      />
      <Line
        x1={padLeft}
        y1={padTop + plotH}
        x2={width - padRight}
        y2={padTop + plotH}
        stroke="#94A3B8"
        strokeWidth="1.2"
      />

      {/* Label Sumbu X (Umur Bulan) */}
      {X_AXIS_TICKS.map((age) => {
        const x = mapX(age);
        return (
          <SvgText
            key={`x-${age}`}
            x={x}
            y={height - 9}
            fontSize="10"
            fill={COLORS.textMuted}
            textAnchor="middle"
          >
            {age === 24 ? '24 bln' : `${age}`}
          </SvgText>
        );
      })}

      {/* Garis Penghubung Kurva Balita */}
      {dataCoords.length > 1 && (
        <Polyline
          points={dataPolyline}
          fill="none"
          stroke={COLORS.primary}
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}

      {/* Titik Data Interaktif (radius kecil agar tidak saling menempel) */}
      {dataCoords.map((pt, index) => {
        const isActive =
          activePoint &&
          pt.record.id_kunjungan === activePoint.record.id_kunjungan;
        return (
          <G key={`pt-${pt.umur}-${index}`}>
            <Circle
              cx={pt.x}
              cy={pt.y}
              r={isActive ? 4 : 2.6}
              fill={isActive ? COLORS.primary : '#FFFFFF'}
              stroke={isActive ? '#FFFFFF' : COLORS.primary}
              strokeWidth={isActive ? 1.8 : 1.5}
            />
            {isActive && (
              <Circle
                cx={pt.x}
                cy={pt.y}
                r={5.8}
                fill="none"
                stroke={COLORS.primary}
                strokeWidth="1.2"
                strokeOpacity="0.45"
              />
            )}
            {/* Hit area transparan untuk klik titik */}
            <Circle
              cx={pt.x}
              cy={pt.y}
              r={13}
              fill="transparent"
              onPress={() => onSelectPoint?.(pt.record)}
            />
          </G>
        );
      })}

      {/* Pill Label Nilai Titik Aktif/Terakhir agar tidak menabrak garis median */}
      {activePoint && (() => {
        const labelText = `${activePoint.value} ${metricConfig.unit}`;
        const pillW = Math.max(46, labelText.length * 6.4 + 12);
        const pillH = 18;
        const clampedX = Math.min(
          Math.max(activePoint.x - pillW / 2, padLeft + 2),
          width - padRight - pillW
        );
        const preferredY = activePoint.y - pillH - 10;
        const pillY =
          preferredY < 4 ? Math.min(activePoint.y + 10, padTop + plotH - pillH) : preferredY;
        return (
          <G>
            <Rect
              x={clampedX}
              y={pillY}
              width={pillW}
              height={pillH}
              rx={6}
              fill={COLORS.primary}
            />
            <SvgText
              x={clampedX + pillW / 2}
              y={pillY + 12.5}
              fontSize="10"
              fontWeight="bold"
              fill="#FFFFFF"
              textAnchor="middle"
            >
              {labelText}
            </SvgText>
          </G>
        );
      })()}
    </Svg>
  );
}

export default function GrafikKMS({ navigation, route }) {
  const { width } = useWindowDimensions();
  const isNarrow = width < 360;
  const isTablet = width >= 720;
  const { balitaList, riwayatKmsByBalita, showConfirm } = usePosyandu();
  const paramBalita = route?.params?.balita || null;

  const [selectedBalitaId, setSelectedBalitaId] = useState(
    paramBalita?.id_balita || balitaList[0]?.id_balita || null
  );
  const [activeMetric, setActiveMetric] = useState('BB');
  const [pickerVisible, setPickerVisible] = useState(false);
  const [selectedPoint, setSelectedPoint] = useState(null);

  useEffect(() => {
    setSelectedPoint(null);
  }, [selectedBalitaId, activeMetric]);

  useEffect(() => {
    if (route?.params?.balita?.id_balita) {
      setSelectedBalitaId(route.params.balita.id_balita);
    }
  }, [route?.params?.balita]);

  const selectedBalita = useMemo(
    () => balitaList.find((b) => b.id_balita === selectedBalitaId) || null,
    [balitaList, selectedBalitaId]
  );

  const records = useMemo(
    () => (selectedBalita ? riwayatKmsByBalita[selectedBalita.id_balita] || [] : []),
    [selectedBalita, riwayatKmsByBalita]
  );

  const latestRecord =
    records.length > 0 ? records[records.length - 1] : null;

  const metricConfig =
    METRIC_TABS.find((t) => t.key === activeMetric) || METRIC_TABS[0];

  const latestMetricValue = useMemo(() => {
    if (!latestRecord) return '-';
    if (activeMetric === 'BB') return `${latestRecord.berat_badan}`;
    if (activeMetric === 'TB') return `${latestRecord.tinggi_badan}`;
    return latestRecord.lingkar_kepala
      ? `${latestRecord.lingkar_kepala}`
      : latestRecord.lingkar_lengan
      ? `${latestRecord.lingkar_lengan}`
      : '-';
  }, [latestRecord, activeMetric]);

  const hasChartData = records.some((item) => {
    if (activeMetric === 'BB') return item.berat_badan > 0;
    if (activeMetric === 'TB') return item.tinggi_badan > 0;
    return item.lingkar_kepala > 0 || item.lingkar_lengan > 0;
  });

  const isWarningStatus = Boolean(latestRecord?.perlu_perhatian);

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      <StatusBar style="dark" backgroundColor={COLORS.surfacePage} />

      {/* Header (Figma node 1:1891) */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <View style={styles.logoCircle}>
            <MaterialCommunityIcons
              name="hospital-building"
              size={18}
              color={COLORS.primary}
            />
          </View>
          <View>
            <Text style={styles.headerOrgName}>{POSYANDU_KADER.poskesdes}</Text>
            <Text style={styles.headerTitle}>Grafik KMS Balita</Text>
          </View>
        </View>

        <TouchableOpacity
          style={styles.avatarButton}
          onPress={() => navigation.navigate('ProfilScreen')}
          activeOpacity={0.8}
        >
          <Ionicons name="person-outline" size={16} color="#FFFFFF" />
        </TouchableOpacity>
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={[
          styles.scrollContent,
          isTablet && styles.scrollContentTablet,
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={[styles.contentInner, isTablet && styles.tabletInner]}>
        {/* Top Banner (Figma node 29:623) */}
        <View style={styles.heroBanner}>
          <View style={styles.heroBannerDecoration} />
          <View style={styles.heroBannerContent}>
            <MaterialCommunityIcons
              name="chart-timeline-variant"
              size={20}
              color="#FFFFFF"
            />
            <Text style={styles.heroBannerText}>
              Pantauan Pertumbuhan Balita
            </Text>
          </View>
          <Text style={styles.heroBannerSub}>
            Kurva antropometri bulanan berdasarkan standar KMS Kemenkes RI
          </Text>
        </View>

        {/* 1. Pemilih Balita & Ringkasan Identitas (Figma node 1:1717) */}
        <View style={styles.selectorSection}>
          <View style={styles.selectorLabelRow}>
            <Text style={styles.selectorLabel}>Pilih Balita</Text>
            <Text style={styles.selectorLink}>Buku KIA / KMS Online</Text>
          </View>

          <TouchableOpacity
            style={styles.selectorTrigger}
            onPress={() => setPickerVisible(true)}
            activeOpacity={0.8}
          >
            <View style={styles.selectorTriggerLeft}>
              <Ionicons name="search-outline" size={18} color={COLORS.primary} />
              <Text
                style={[
                  styles.selectorTriggerText,
                  selectedBalita && styles.selectorTriggerTextActive,
                ]}
                numberOfLines={1}
              >
                {selectedBalita ? selectedBalita.nama_balita : 'Pilih balita'}
              </Text>
            </View>
            <Ionicons name="chevron-down" size={18} color={COLORS.textMuted} />
          </TouchableOpacity>

          {/* Kartu Identitas Balita (Figma node 1:1733) */}
          <View style={styles.profileCard}>
            <View style={styles.profileTopRow}>
              <Text style={styles.profileTitle}>Profil Balita Terpilih</Text>
              <View
                style={[
                  styles.profileStatusPill,
                  selectedBalita && styles.profileStatusPillActive,
                ]}
              >
                <Text
                  style={[
                    styles.profileStatusText,
                    selectedBalita && styles.profileStatusTextActive,
                  ]}
                >
                  {selectedBalita ? 'Terpilih' : 'Belum Dipilih'}
                </Text>
              </View>
            </View>

            <View style={[styles.profileGrid, isNarrow && styles.profileGridWrap]}>
              <View style={styles.profileTile}>
                <Text style={styles.profileTileLabel}>Nama Balita</Text>
                <Text style={styles.profileTileValue} numberOfLines={1}>
                  {selectedBalita ? selectedBalita.nama_balita : '-'}
                </Text>
              </View>

              <View style={styles.profileTile}>
                <Text style={styles.profileTileLabel}>Umur</Text>
                <Text style={styles.profileTileValue}>
                  {selectedBalita
                    ? `${hitungUmurBulan(selectedBalita.tanggal_lahir)} bulan`
                    : '- bulan'}
                </Text>
              </View>

              <View style={styles.profileTile}>
                <Text style={styles.profileTileLabel}>Jenis Kelamin</Text>
                <Text style={styles.profileTileValue}>
                  {selectedBalita
                    ? selectedBalita.jenis_kelamin === 'L'
                      ? 'Laki-laki'
                      : 'Perempuan'
                    : '-'}
                </Text>
              </View>
            </View>
          </View>
        </View>

        {/* 2. Tab Switcher Metrik KMS (Figma node 1:1756) */}
        <View style={styles.metricTabBar}>
          {METRIC_TABS.map((tab) => {
            const active = tab.key === activeMetric;
            return (
              <TouchableOpacity
                key={tab.key}
                style={[styles.metricTab, active && styles.metricTabActive]}
                onPress={() => setActiveMetric(tab.key)}
                activeOpacity={0.8}
              >
                <MaterialCommunityIcons
                  name={
                    tab.key === 'BB'
                      ? 'scale-bathroom'
                      : tab.key === 'TB'
                      ? 'human-male-height'
                      : 'ruler'
                  }
                  size={15}
                  color={active ? '#FFFFFF' : COLORS.textSecondary}
                />
                <Text
                  style={[
                    styles.metricTabText,
                    active && styles.metricTabTextActive,
                  ]}
                >
                  {tab.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* 3. Area Grafik Pertumbuhan KMS (Figma node 1:1804) */}
        <View style={styles.chartCard}>
          <View style={styles.chartHeader}>
            <View style={styles.chartTitleRow}>
              <Text style={styles.chartTitle}>{metricConfig.chartTitle}</Text>
              <TouchableOpacity
                onPress={() =>
                  showConfirm({
                    title: 'Panduan Kurva KMS',
                    message:
                      'Pita hijau menandakan pertumbuhan sesuai jalur normal Kemenkes RI. Pita kuning/oranye menandakan perlu pemantauan berkala dan edukasi gizi di Meja 4 / Meja 5. Garis merah putus-putus menandakan batas BGM.',
                    confirmText: 'Mengerti',
                    hideCancel: true,
                    icon: 'information-circle-outline',
                  })
                }
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <Ionicons
                  name="information-circle-outline"
                  size={20}
                  color={COLORS.primary}
                />
              </TouchableOpacity>
            </View>
            <Text style={styles.chartSubtitle}>
              Pita standar antropometri Kemenkes RI (
              {selectedBalita
                ? selectedBalita.jenis_kelamin === 'L'
                  ? 'Balita Laki-laki'
                  : 'Balita Perempuan'
                : 'Balita Laki-laki / Perempuan'}
              )
            </Text>
          </View>

          <View style={styles.chartCanvasBox}>
            <KmsChartSvg
              metricConfig={metricConfig}
              records={records}
              chartWidth={Math.min(width - 64, 620)}
              selectedPointId={selectedPoint?.id_kunjungan}
              onSelectPoint={(rec) => setSelectedPoint(rec)}
            />

            {!hasChartData && (
              <View style={styles.chartEmptyOverlay}>
                <View style={styles.chartEmptyIconCircle}>
                  <MaterialCommunityIcons
                    name="chart-line"
                    size={24}
                    color={COLORS.primary}
                  />
                </View>
                <Text style={styles.chartEmptyTitle}>
                  Belum ada data timbang
                </Text>
                <Text style={styles.chartEmptyDesc}>
                  Pilih balita terdaftar dan catat penimbangan untuk melihat
                  kurva pertumbuhan.
                </Text>
              </View>
            )}
          </View>

          {/* Info Interaktif Titik Terpilih */}
          {hasChartData && (
            selectedPoint ? (
              <View style={styles.pointInfoCard}>
                <View style={styles.pointInfoLeft}>
                  <Text style={styles.pointInfoTitle}>
                    Umur {selectedPoint.umur_bulan} bln •{' '}
                    {selectedPoint.tanggalDisplay}
                  </Text>
                  <Text style={styles.pointInfoMetrics}>
                    BB {selectedPoint.berat_badan} kg • TB{' '}
                    {selectedPoint.tinggi_badan} cm •{' '}
                    <Text
                      style={
                        selectedPoint.perlu_perhatian
                          ? styles.pointStatusWarn
                          : styles.pointStatusNormal
                      }
                    >
                      {selectedPoint.status_gizi}
                    </Text>
                  </Text>
                </View>
                <TouchableOpacity
                  onPress={() => setSelectedPoint(null)}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                >
                  <Ionicons
                    name="close-circle-outline"
                    size={18}
                    color={COLORS.textMuted}
                  />
                </TouchableOpacity>
              </View>
            ) : (
              <Text style={styles.chartTapHint}>
                Ketuk titik pada kurva untuk melihat detail bulan & status gizi
              </Text>
            )
          )}

          {/* Legenda Sederhana KMS (Figma node 1:1857) */}
          <View style={styles.legendRow}>
            <View style={styles.legendItem}>
              <View style={[styles.legendSwatch, styles.legendGreen]} />
              <Text style={styles.legendLabel}>Gizi Baik (Normal)</Text>
            </View>
            <View style={styles.legendItem}>
              <View style={[styles.legendSwatch, styles.legendAmber]} />
              <Text style={styles.legendLabel}>Waspada / Pantau</Text>
            </View>
            <View style={styles.legendItem}>
              <View style={styles.legendBgmLine} />
              <Text style={styles.legendLabel}>Batas BGM</Text>
            </View>
            <View style={styles.legendItem}>
              <View style={styles.legendLine} />
              <Text style={styles.legendLabel}>Kurva Balita</Text>
            </View>
          </View>
        </View>

        {/* 4. Hasil Timbang Terakhir (Figma node 1:1773) */}
        <View style={styles.latestCard}>
          <View style={styles.latestLeft}>
            <Text style={styles.latestLabel}>Hasil Timbang Terakhir</Text>
            <View style={styles.latestValueRow}>
              <Text style={styles.latestValue}>{latestMetricValue}</Text>
              <Text style={styles.latestUnit}>{metricConfig.unit}</Text>
            </View>
            <Text style={styles.latestDate}>
              Tanggal: {latestRecord ? latestRecord.tanggalDisplay : '-'}
            </Text>
          </View>

          <View style={styles.latestRight}>
            <View
              style={[
                styles.latestStatusPill,
                !latestRecord
                  ? styles.latestStatusEmpty
                  : isWarningStatus
                  ? styles.latestStatusWarning
                  : styles.latestStatusNormal,
              ]}
            >
              <Text
                style={[
                  styles.latestStatusText,
                  !latestRecord
                    ? styles.latestStatusTextEmpty
                    : isWarningStatus
                    ? styles.latestStatusTextWarning
                    : styles.latestStatusTextNormal,
                ]}
              >
                {latestRecord ? latestRecord.status_gizi : 'Belum ada data'}
              </Text>
            </View>
            <Text style={styles.zScoreText}>
              Z-Score: {latestRecord ? latestRecord.z_score : '-'}
            </Text>
          </View>
        </View>

        {/* 5. Tabel Riwayat Kunjungan & Penimbangan (Figma node 1:1867) */}
        <View style={styles.historyCard}>
          <View style={styles.historyHeader}>
            <Text style={styles.historyTitle}>
              Riwayat Kunjungan & Penimbangan
            </Text>
            <Text style={styles.historySubtitle}>
              Data berkala posyandu bulanan
            </Text>
          </View>

          <View style={styles.tableHeaderRow}>
            <Text style={[styles.tableHeaderCell, styles.colDate]}>Tanggal</Text>
            <Text style={[styles.tableHeaderCell, styles.colAge]}>Umur</Text>
            <Text style={[styles.tableHeaderCell, styles.colMetric]}>Berat</Text>
            <Text style={[styles.tableHeaderCell, styles.colMetric]}>
              Tinggi
            </Text>
          </View>

          {records.length === 0 ? (
            <View style={styles.historyEmptyState}>
              <View style={styles.historyEmptyIconCircle}>
                <MaterialCommunityIcons
                  name="clipboard-text-outline"
                  size={24}
                  color={COLORS.primary}
                />
              </View>
              <Text style={styles.historyEmptyTitle}>
                Belum ada riwayat penimbangan
              </Text>
              <Text style={styles.historyEmptyDesc}>
                Belum ada catatan penimbangan yang tersimpan untuk periode balita
                ini.
              </Text>
            </View>
          ) : (
            <View>
              {[...records].reverse().map((row, idx) => (
                <View
                  key={row.id_kunjungan}
                  style={[
                    styles.tableDataRow,
                    idx % 2 === 1 && styles.tableDataRowAlt,
                  ]}
                >
                  <View style={styles.colDate}>
                    <Text style={styles.tableCellDate}>{row.tanggalDisplay}</Text>
                    {row.imunisasi_vitamin?.length > 0 ? (
                      <Text style={styles.tableCellBadge} numberOfLines={1}>
                        {row.imunisasi_vitamin[0]}
                      </Text>
                    ) : null}
                  </View>
                  <Text style={[styles.tableCellCenter, styles.colAge]}>
                    {row.umur_bulan} bln
                  </Text>
                  <Text style={[styles.tableCellRight, styles.colMetric]}>
                    {row.berat_badan} kg
                  </Text>
                  <Text style={[styles.tableCellRight, styles.colMetric]}>
                    {row.tinggi_badan} cm
                  </Text>
                </View>
              ))}
            </View>
          )}
        </View>

        {/* 6. Tombol Aksi Cepat Bawah (Figma node 1:1790) */}
        <TouchableOpacity
          style={styles.quickActionBtn}
          onPress={() =>
            navigation.navigate(
              'PencatatanKunjungan',
              selectedBalita ? { balita: selectedBalita } : undefined
            )
          }
          activeOpacity={0.85}
        >
          <Ionicons name="add-circle-outline" size={20} color={COLORS.primary} />
          <Text style={styles.quickActionText}>+ Catat Penimbangan Baru</Text>
        </TouchableOpacity>
        </View>
      </ScrollView>

      <BottomNavBar activeTab="Grafik" />

      {/* Modal Pemilih Balita */}
      <Modal
        visible={pickerVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setPickerVisible(false)}
      >
        <Pressable
          style={styles.modalBackdrop}
          onPress={() => setPickerVisible(false)}
        >
          <Pressable style={styles.modalCard} onPress={() => {}}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Pilih Nama Balita</Text>
              <TouchableOpacity onPress={() => setPickerVisible(false)}>
                <Ionicons name="close" size={22} color={COLORS.textSecondary} />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalList} showsVerticalScrollIndicator={false}>
              {balitaList.map((item) => {
                const isSelected = item.id_balita === selectedBalitaId;
                const count = (riwayatKmsByBalita[item.id_balita] || []).length;
                return (
                  <TouchableOpacity
                    key={item.id_balita}
                    style={[
                      styles.pickerOption,
                      isSelected && styles.pickerOptionActive,
                    ]}
                    onPress={() => {
                      setSelectedBalitaId(item.id_balita);
                      setPickerVisible(false);
                    }}
                  >
                    <View style={styles.flexOne}>
                      <Text
                        style={[
                          styles.pickerName,
                          isSelected && styles.pickerNameActive,
                        ]}
                      >
                        {item.nama_balita}
                      </Text>
                      <Text style={styles.pickerSub}>
                        {hitungUmurBulan(item.tanggal_lahir)} bln •{' '}
                        {item.jenis_kelamin === 'L' ? 'Laki-laki' : 'Perempuan'}{' '}
                        • {count} catatan KMS
                      </Text>
                    </View>
                    {isSelected && (
                      <Ionicons
                        name="checkmark-circle"
                        size={20}
                        color={COLORS.primary}
                      />
                    )}
                  </TouchableOpacity>
                );
              })}

              <TouchableOpacity
                style={styles.pickerClearOption}
                onPress={() => {
                  setSelectedBalitaId(null);
                  setPickerVisible(false);
                }}
              >
                <Text style={styles.pickerClearText}>
                  Kosongkan Pilihan (Lihat Empty State)
                </Text>
              </TouchableOpacity>
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>
    </SafeAreaView>
  );
}

const CARD_SHADOW = Platform.select({
  ios: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
  },
  android: {
    elevation: 2,
  },
  default: {},
});

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.surfacePage,
  },
  flexOne: {
    flex: 1,
  },
  header: {
    height: 64,
    paddingHorizontal: 16,
    backgroundColor: COLORS.surfacePage,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.borderSubtle,
    zIndex: 10,
    elevation: 2,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  logoCircle: {
    width: 32,
    height: 32,
    borderRadius: 9999,
    backgroundColor: COLORS.mintLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerOrgName: {
    fontSize: 13,
    fontWeight: '600',
    lineHeight: 16,
    color: COLORS.primaryDark,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    lineHeight: 22,
    color: COLORS.textPrimary,
  },
  avatarButton: {
    width: 32,
    height: 32,
    borderRadius: 9999,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollView: {
    flex: 1,
    backgroundColor: COLORS.surfacePage,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 140,
  },
  scrollContentTablet: {
    alignItems: 'center',
  },
  contentInner: {
    width: '100%',
    gap: 16,
  },
  tabletInner: {
    maxWidth: 720,
  },
  profileGridWrap: {
    flexWrap: 'wrap',
  },
  heroBanner: {
    backgroundColor: '#1E3A47',
    borderRadius: 12,
    padding: 16,
    overflow: 'hidden',
    justifyContent: 'flex-end',
    minHeight: 88,
  },
  heroBannerDecoration: {
    position: 'absolute',
    right: -20,
    top: -24,
    width: 110,
    height: 110,
    borderRadius: 9999,
    backgroundColor: 'rgba(16, 185, 129, 0.22)',
  },
  heroBannerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  heroBannerText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  heroBannerSub: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.85)',
    marginTop: 4,
  },
  selectorSection: {
    gap: 8,
  },
  selectorLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  selectorLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  selectorLink: {
    fontSize: 13,
    fontWeight: '500',
    color: COLORS.primaryDark,
  },
  selectorTrigger: {
    height: 48,
    backgroundColor: COLORS.background,
    borderRadius: 12,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    ...CARD_SHADOW,
  },
  selectorTriggerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
    marginRight: 8,
  },
  selectorTriggerText: {
    fontSize: 16,
    color: COLORS.textMuted,
    flexShrink: 1,
  },
  selectorTriggerTextActive: {
    color: COLORS.textPrimary,
    fontWeight: '600',
  },
  profileCard: {
    backgroundColor: COLORS.background,
    borderRadius: 12,
    padding: 16,
    gap: 10,
    ...CARD_SHADOW,
  },
  profileTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  profileTitle: {
    fontSize: 13,
    fontWeight: '500',
    color: COLORS.textMuted,
  },
  profileStatusPill: {
    backgroundColor: COLORS.blueBadge,
    paddingHorizontal: 10,
    paddingVertical: 2,
    borderRadius: 9999,
  },
  profileStatusPillActive: {
    backgroundColor: COLORS.mintLight,
  },
  profileStatusText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  profileStatusTextActive: {
    color: COLORS.primary,
  },
  profileGrid: {
    flexDirection: 'row',
    gap: 6,
  },
  profileTile: {
    flex: 1,
    backgroundColor: COLORS.blueLight,
    borderRadius: 8,
    padding: 8,
    gap: 2,
  },
  profileTileLabel: {
    fontSize: 12,
    fontWeight: '500',
    color: COLORS.textMuted,
  },
  profileTileValue: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  metricTabBar: {
    backgroundColor: COLORS.blueLight,
    borderRadius: 12,
    padding: 6,
    flexDirection: 'row',
    gap: 4,
  },
  metricTab: {
    flex: 1,
    borderRadius: 8,
    paddingVertical: 9,
    paddingHorizontal: 6,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
  },
  metricTabActive: {
    backgroundColor: COLORS.primary,
    ...CARD_SHADOW,
  },
  metricTabText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  metricTabTextActive: {
    color: '#FFFFFF',
  },
  chartCard: {
    backgroundColor: COLORS.background,
    borderRadius: 12,
    padding: 16,
    gap: 12,
    ...CARD_SHADOW,
  },
  chartHeader: {
    gap: 4,
  },
  chartTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  chartTitle: {
    fontSize: 17,
    fontWeight: '600',
    color: COLORS.textPrimary,
    flexShrink: 1,
  },
  chartSubtitle: {
    fontSize: 13,
    fontWeight: '500',
    lineHeight: 18,
    color: COLORS.textMuted,
  },
  chartCanvasBox: {
    backgroundColor: COLORS.background,
    borderRadius: 8,
    overflow: 'hidden',
    position: 'relative',
  },
  chartEmptyOverlay: {
    position: 'absolute',
    inset: 0,
    backgroundColor: 'rgba(255, 255, 255, 0.85)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
  },
  chartEmptyIconCircle: {
    width: 48,
    height: 48,
    borderRadius: 9999,
    backgroundColor: COLORS.mintSoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  chartEmptyTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textPrimary,
    textAlign: 'center',
  },
  chartEmptyDesc: {
    fontSize: 13,
    fontWeight: '500',
    lineHeight: 18,
    color: COLORS.textMuted,
    textAlign: 'center',
    maxWidth: 230,
    marginTop: 4,
  },
  legendRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 14,
    paddingTop: 2,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  legendSwatch: {
    width: 14,
    height: 14,
    borderRadius: 4,
  },
  legendGreen: {
    backgroundColor: 'rgba(16, 185, 129, 0.35)',
  },
  legendAmber: {
    backgroundColor: 'rgba(245, 158, 11, 0.45)',
  },
  legendLine: {
    width: 14,
    height: 3,
    borderRadius: 2,
    backgroundColor: COLORS.primary,
  },
  legendBgmLine: {
    width: 14,
    height: 2,
    borderRadius: 2,
    backgroundColor: '#EF4444',
  },
  chartTapHint: {
    fontSize: 11,
    color: COLORS.textLight,
    textAlign: 'center',
  },
  pointInfoCard: {
    backgroundColor: COLORS.mintLight,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  pointInfoLeft: {
    flex: 1,
    gap: 2,
  },
  pointInfoTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.primary,
  },
  pointInfoMetrics: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  pointStatusNormal: {
    fontWeight: '700',
    color: COLORS.emerald,
  },
  pointStatusWarn: {
    fontWeight: '700',
    color: COLORS.warning,
  },
  legendLabel: {
    fontSize: 12,
    fontWeight: '500',
    color: COLORS.textMuted,
  },
  latestCard: {
    backgroundColor: COLORS.background,
    borderRadius: 12,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    ...CARD_SHADOW,
  },
  latestLeft: {
    flex: 1,
    gap: 2,
  },
  latestLabel: {
    fontSize: 13,
    fontWeight: '500',
    color: COLORS.textMuted,
  },
  latestValueRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 4,
  },
  latestValue: {
    fontSize: 22,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  latestUnit: {
    fontSize: 15,
    color: COLORS.textMuted,
  },
  latestDate: {
    fontSize: 13,
    fontWeight: '500',
    color: COLORS.textLight,
  },
  latestRight: {
    alignItems: 'flex-end',
    gap: 6,
  },
  latestStatusPill: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 9999,
  },
  latestStatusEmpty: {
    backgroundColor: COLORS.blueBadge,
  },
  latestStatusNormal: {
    backgroundColor: COLORS.emeraldSoft,
  },
  latestStatusWarning: {
    backgroundColor: COLORS.warningSoft,
  },
  latestStatusText: {
    fontSize: 12,
    fontWeight: '600',
  },
  latestStatusTextEmpty: {
    color: COLORS.textSecondary,
  },
  latestStatusTextNormal: {
    color: COLORS.emerald,
  },
  latestStatusTextWarning: {
    color: COLORS.warning,
  },
  zScoreText: {
    fontSize: 13,
    fontWeight: '500',
    color: COLORS.textLight,
  },
  historyCard: {
    backgroundColor: COLORS.background,
    borderRadius: 12,
    overflow: 'hidden',
    ...CARD_SHADOW,
  },
  historyHeader: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 14,
    gap: 2,
  },
  historyTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  historySubtitle: {
    fontSize: 13,
    fontWeight: '500',
    color: COLORS.textMuted,
  },
  tableHeaderRow: {
    backgroundColor: COLORS.blueLight,
    paddingHorizontal: 16,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
  },
  tableHeaderCell: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  colDate: {
    flex: 1.5,
  },
  colAge: {
    flex: 0.9,
    textAlign: 'center',
  },
  colMetric: {
    flex: 0.9,
    textAlign: 'right',
  },
  tableDataRow: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: COLORS.borderSubtle,
  },
  tableDataRowAlt: {
    backgroundColor: '#FAFBFD',
  },
  tableCellDate: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  tableCellBadge: {
    fontSize: 11,
    fontWeight: '500',
    color: COLORS.primary,
    marginTop: 2,
  },
  tableCellCenter: {
    fontSize: 13,
    fontWeight: '500',
    color: COLORS.textSecondary,
  },
  tableCellRight: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  historyEmptyState: {
    paddingHorizontal: 16,
    paddingVertical: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  historyEmptyIconCircle: {
    width: 48,
    height: 48,
    borderRadius: 9999,
    backgroundColor: COLORS.mintSoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  historyEmptyTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textPrimary,
    textAlign: 'center',
  },
  historyEmptyDesc: {
    fontSize: 13,
    fontWeight: '500',
    lineHeight: 18,
    color: COLORS.textMuted,
    textAlign: 'center',
    maxWidth: 250,
    marginTop: 4,
  },
  quickActionBtn: {
    height: 48,
    backgroundColor: COLORS.mintSoft,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    ...CARD_SHADOW,
  },
  quickActionText: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.primary,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(18, 28, 42, 0.45)',
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  modalCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 18,
    maxHeight: '75%',
    gap: 12,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  modalList: {
    maxHeight: 320,
  },
  pickerOption: {
    padding: 12,
    borderRadius: 10,
    backgroundColor: COLORS.surfacePage,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
    gap: 10,
  },
  pickerOptionActive: {
    backgroundColor: COLORS.mintLight,
    borderWidth: 1,
    borderColor: COLORS.primary,
  },
  pickerName: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  pickerNameActive: {
    color: COLORS.primary,
  },
  pickerSub: {
    fontSize: 12,
    color: COLORS.textMuted,
    marginTop: 2,
  },
  pickerClearOption: {
    paddingVertical: 10,
    alignItems: 'center',
  },
  pickerClearText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
});

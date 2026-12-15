import React, { useMemo, useState } from 'react';
import {
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import Svg, { G, Line, Rect, Text as SvgText } from 'react-native-svg';
import BidanNavBar, { BidanHeader } from '../../components/BidanNavBar';
import { hitungUmurBulan, usePosyandu } from '../../context/PosyanduContext';

const COLORS = {
  background: '#FFFFFF',
  surfacePage: '#F7F9FA',
  slateSoft: '#F1F5F9',
  primary: '#006768',
  primaryDark: '#1D686A',
  mintLight: '#D5EDE8',
  mintSoft: '#E6F4F1',
  emerald: '#10B981',
  emeraldSoft: '#ECFDF5',
  warning: '#B45309',
  warningSoft: '#FEF3C7',
  textPrimary: '#121C2A',
  textSecondary: '#3D4949',
  textMuted: '#6D7979',
  borderSubtle: '#E2ECEA',
  barInactive: '#D0DBED',
};

const PERIOD_OPTIONS = [
  'Desember 2026',
  'November 2026',
  'Januari 2025 (Kosong)',
];

function AttendanceBarChart({ data, chartWidth }) {
  const svgW = Math.max(260, chartWidth);
  const svgH = 200;
  const padLeft = 36;
  const padRight = 14;
  const padTop = 14;
  const padBottom = 34;
  const plotW = svgW - padLeft - padRight;
  const plotH = svgH - padTop - padBottom;

  const yTicks = [0, 25, 50, 75, 100];
  const groupW = data.length > 0 ? plotW / data.length : plotW;
  const barW = Math.min(20, Math.max(10, groupW * 0.28));

  return (
    <Svg width="100%" height={svgH} viewBox={`0 0 ${svgW} ${svgH}`}>
      {yTicks.map((tick) => {
        const y = padTop + plotH - (tick / 100) * plotH;
        return (
          <G key={`tick-${tick}`}>
            <Line
              x1={padLeft}
              y1={y}
              x2={svgW - padRight}
              y2={y}
              stroke="#D9E3F6"
              strokeWidth="1"
            />
            <SvgText
              x={padLeft - 6}
              y={y + 3}
              fontSize="10"
              fill={COLORS.textMuted}
              textAnchor="end"
            >
              {tick}%
            </SvgText>
          </G>
        );
      })}

      {data.map((item, idx) => {
        const cx = padLeft + groupW * idx + groupW / 2;
        const hadirH = (item.hadirPct / 100) * plotH;
        const absenH = (item.absenPct / 100) * plotH;
        return (
          <G key={item.label}>
            <Rect
              x={cx - barW - 2}
              y={padTop + plotH - hadirH}
              width={barW}
              height={Math.max(2, hadirH)}
              rx={4}
              fill={COLORS.primary}
            />
            <Rect
              x={cx + 2}
              y={padTop + plotH - absenH}
              width={barW}
              height={Math.max(2, absenH)}
              rx={4}
              fill={COLORS.barInactive}
            />
            <SvgText
              x={cx}
              y={svgH - 12}
              fontSize="10"
              fill={COLORS.textSecondary}
              textAnchor="middle"
            >
              {item.label}
            </SvgText>
          </G>
        );
      })}
    </Svg>
  );
}

export default function DashboardBidan({ navigation }) {
  const {
    posyanduList,
    usersList,
    balitaList,
    riwayatKmsByBalita,
    laporanList,
    validasiLaporan,
    tambahPosyandu,
    firebaseUrl,
    syncNow,
    showToast,
    showConfirm,
  } = usePosyandu();
  const { width } = useWindowDimensions();

  const isTiny = width < 340;
  const isTablet = width >= 768;
  const contentMaxWidth = isTablet ? 1040 : undefined;

  const [selectedPeriod, setSelectedPeriod] = useState('Desember 2026');
  const [periodModalOpen, setPeriodModalOpen] = useState(false);
  const [posyanduModalOpen, setPosyanduModalOpen] = useState(false);
  const [activeStatModal, setActiveStatModal] = useState(null); // null | 'posyandu' | 'kader' | 'balita' | 'laporan'
  const [newPosyanduName, setNewPosyanduName] = useState('');
  const [newBanjar, setNewBanjar] = useState('');
  const [newJadwal, setNewJadwal] = useState('');

  const activeKaderCount = useMemo(
    () =>
      usersList.filter((u) => u.role === 'kader' && u.status === 'Aktif')
        .length,
    [usersList]
  );

  const pendingReports = useMemo(
    () => laporanList.filter((l) => l.status === 'Menunggu Validasi'),
    [laporanList]
  );

  const chartData = useMemo(() => {
    if (selectedPeriod.includes('Kosong')) return [];
    const base =
      selectedPeriod === 'Desember 2026'
        ? [88, 83, 72, 79]
        : [92, 85, 78, 81];
    return posyanduList.slice(0, 4).map((p, idx) => {
      const pct = base[idx % base.length];
      return {
        label: p.banjar.replace('Banjar Sesandan ', ''),
        hadirPct: pct,
        absenPct: 100 - pct,
      };
    });
  }, [selectedPeriod, posyanduList]);

  const handleExportSummary = async () => {
    const summaryText = [
      'REKAPITULASI POSKESDES SESANDAN (BIDAN DESA)',
      `Periode: ${selectedPeriod}`,
      `Total Posyandu: ${posyanduList.length}`,
      `Total Kader Aktif: ${activeKaderCount}`,
      `Total Balita Terdata: ${balitaList.length}`,
      `Laporan Masuk: ${laporanList.length} (${pendingReports.length} menunggu validasi)`,
    ].join('\n');

    try {
      await Share.share({ message: summaryText });
    } catch {
      showConfirm({
        title: 'Ringkasan Rekapitulasi',
        message: summaryText,
        confirmText: 'Tutup',
        hideCancel: true,
        icon: 'document-text-outline',
      });
    }
  };

  const handleAddPosyandu = () => {
    if (!newPosyanduName.trim() || !newBanjar.trim()) {
      showToast('Nama posyandu dan nama banjar wajib diisi.', 'error');
      return;
    }
    tambahPosyandu({
      nama_posyandu: newPosyanduName,
      banjar: newBanjar,
      jadwal: newJadwal,
    });
    setNewPosyanduName('');
    setNewBanjar('');
    setNewJadwal('');
    setPosyanduModalOpen(false);
    showToast('Unit Posyandu baru berhasil didaftarkan!', 'success');
  };

  const metricCards = [
    {
      key: 'posyandu',
      title: 'Total Posyandu',
      value: posyanduList.length,
      sub: `${posyanduList.length} unit posyandu terdaftar`,
      icon: 'hospital-building',
    },
    {
      key: 'kader',
      title: 'Total Kader',
      value: activeKaderCount,
      sub: `${activeKaderCount} kader aktif terverifikasi`,
      icon: 'account-group-outline',
    },
    {
      key: 'balita',
      title: 'Total Balita',
      value: balitaList.length,
      sub: `${balitaList.length} balita wilayah Poskesdes`,
      icon: 'baby-face-outline',
    },
    {
      key: 'laporan',
      title: 'Laporan Bulan Ini',
      value: laporanList.length,
      sub: `${pendingReports.length} menunggu validasi`,
      icon: 'file-document-outline',
    },
  ];

  const kaderListAll = useMemo(
    () => usersList.filter((u) => u.role === 'kader'),
    [usersList]
  );

  const handleRefreshData = async () => {
    if (firebaseUrl) {
      const res = await syncNow();
      if (res.ok) {
        showToast(
          `Sinkronisasi cloud selesai (${balitaList.length} balita, ${laporanList.length} laporan).`,
          'success',
          { title: 'Data Tersinkron' }
        );
      } else {
        showToast(res.error || 'Gagal menyinkronkan ke cloud.', 'error');
      }
      return;
    }
    showToast(
      `Data lokal mutakhir (${balitaList.length} balita, ${laporanList.length} laporan).`,
      'info',
      { title: 'Data Diperbarui' }
    );
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      <StatusBar style="dark" backgroundColor={COLORS.surfacePage} />

      <BidanHeader
        breadcrumb="Poskesdes Sesandan"
        activeTab="Dashboard"
        unreadCount={pendingReports.length}
      />

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={[
          styles.scrollContent,
          isTablet && styles.scrollContentTablet,
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View
          style={[
            styles.pageInner,
            contentMaxWidth ? { maxWidth: contentMaxWidth } : null,
          ]}
        >
          {/* 1. Header & Quick Controls (Figma 4:336) */}
          <View style={styles.heroBlock}>
            <View style={styles.systemPill}>
              <View style={styles.emeraldDot} />
              <Text style={styles.systemPillText}>
                Sistem Terhubung • Tahun 2026
              </Text>
            </View>
            <Text style={styles.pageTitle}>Dashboard Utama</Text>
            <Text style={styles.pageSubtitle}>
              Ringkasan data pemantauan posyandu, balita, dan validasi laporan
              Poskesdes Sesandan
            </Text>

            <View style={styles.heroBtnRow}>
              <TouchableOpacity
                style={styles.secondaryHeroBtn}
                onPress={handleExportSummary}
                activeOpacity={0.8}
              >
                <Ionicons
                  name="download-outline"
                  size={17}
                  color={COLORS.textSecondary}
                />
                <Text style={styles.secondaryHeroBtnText}>
                  Export Rekapitulasi
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.primaryHeroBtn}
                onPress={handleRefreshData}
                activeOpacity={0.85}
              >
                <Ionicons name="refresh" size={17} color="#FFFFFF" />
                <Text style={styles.primaryHeroBtnText}>Perbarui Data</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* 2. Metric Cards Grid (1-2 cols HP, 4 cols Tablet — Interaktif) */}
          <View style={styles.metricsGrid}>
            {metricCards.map((card) => (
              <TouchableOpacity
                key={card.key}
                style={[
                  styles.metricCard,
                  isTiny
                    ? styles.metricCardFull
                    : isTablet
                    ? styles.metricCardQuarter
                    : styles.metricCardHalf,
                ]}
                onPress={() => setActiveStatModal(card.key)}
                activeOpacity={0.82}
                accessibilityRole="button"
                accessibilityLabel={`Lihat detail ${card.title}`}
              >
                <View style={styles.metricTop}>
                  <View style={styles.flexOne}>
                    <Text style={styles.metricLabel} numberOfLines={1}>
                      {card.title}
                    </Text>
                    <Text style={styles.metricValue}>{card.value}</Text>
                  </View>
                  <View style={styles.metricIconCircle}>
                    <MaterialCommunityIcons
                      name={card.icon}
                      size={20}
                      color={COLORS.primary}
                    />
                  </View>
                </View>
                <View style={styles.metricSubRow}>
                  <View style={styles.metricSubDot} />
                  <Text style={styles.metricSubText} numberOfLines={2}>
                    {card.sub}
                  </Text>
                </View>
                <View style={styles.metricDetailLinkRow}>
                  <Text style={styles.metricDetailLinkText}>Lihat detail</Text>
                  <Ionicons
                    name="arrow-forward"
                    size={13}
                    color={COLORS.primary}
                  />
                </View>
              </TouchableOpacity>
            ))}
          </View>

          {/* 3. Konten Utama: Chart + Antrean Validasi */}
          <View
            style={[
              styles.bentoSection,
              isTablet && styles.bentoSectionRow,
            ]}
          >
            {/* Kehadiran Balita per Posyandu */}
            <View style={[styles.card, isTablet && styles.bentoLeft]}>
              <View style={styles.cardHeaderStack}>
                <Text style={styles.cardTitle}>
                  Kehadiran Balita per Posyandu
                </Text>
                <Text style={styles.cardSubtitle}>
                  Rasio partisipasi kehadiran sesi penimbangan bulanan
                </Text>

                <TouchableOpacity
                  style={styles.periodPickerBtn}
                  onPress={() => setPeriodModalOpen(true)}
                  activeOpacity={0.8}
                >
                  <Text style={styles.periodPickerText}>{selectedPeriod}</Text>
                  <Ionicons
                    name="chevron-down"
                    size={16}
                    color={COLORS.primary}
                  />
                </TouchableOpacity>
              </View>

              <View style={styles.chartContainer}>
                {chartData.length > 0 ? (
                  <AttendanceBarChart
                    data={chartData}
                    chartWidth={Math.min(width - 64, 520)}
                  />
                ) : (
                  <View style={styles.emptyChartBox}>
                    <View style={styles.emptyChartIconCircle}>
                      <Ionicons
                        name="bar-chart"
                        size={24}
                        color={COLORS.primary}
                      />
                    </View>
                    <Text style={styles.emptyChartTitle}>
                      Belum ada data kehadiran
                    </Text>
                    <Text style={styles.emptyChartDesc}>
                      Data kehadiran balita akan ditampilkan dalam bentuk grafik
                      batang setelah posyandu mencatat kegiatan bulan ini.
                    </Text>
                  </View>
                )}
              </View>

              <View style={styles.chartFooter}>
                <View style={styles.legendGroup}>
                  <View style={styles.legendItem}>
                    <View
                      style={[
                        styles.legendDot,
                        { backgroundColor: COLORS.primary },
                      ]}
                    />
                    <Text style={styles.legendText}>Hadir Timbang</Text>
                  </View>
                  <View style={styles.legendItem}>
                    <View
                      style={[
                        styles.legendDot,
                        { backgroundColor: COLORS.barInactive },
                      ]}
                    />
                    <Text style={styles.legendText}>Tidak Hadir</Text>
                  </View>
                </View>
                <Text style={styles.sourceLabel}>
                  Sumber: Form SIP Posyandu Banjar
                </Text>
              </View>
            </View>

            {/* Laporan Menunggu Validasi */}
            <View style={[styles.card, isTablet && styles.bentoRight]}>
              <View style={styles.validationHeader}>
                <View style={styles.validationTitleWrap}>
                  <Text style={styles.cardTitle}>Laporan Menunggu Validasi</Text>
                  <View style={styles.countPill}>
                    <Text style={styles.countPillText}>
                      {pendingReports.length}
                    </Text>
                  </View>
                </View>
                <TouchableOpacity
                  onPress={() => navigation.navigate('RekapLaporan')}
                >
                  <Text style={styles.linkText}>Lihat Semua</Text>
                </TouchableOpacity>
              </View>

              {pendingReports.length === 0 ? (
                <View style={styles.emptyValidationBox}>
                  <View style={styles.emptyChartIconCircle}>
                    <Ionicons
                      name="checkmark-done-outline"
                      size={24}
                      color={COLORS.primary}
                    />
                  </View>
                  <Text style={styles.emptyChartTitle}>
                    Tidak ada laporan yang menunggu validasi
                  </Text>
                  <Text style={styles.emptyChartDesc}>
                    Laporan bulanan atau berkala yang dikirim kader dari tiap
                    banjar akan muncul di sini untuk disetujui Bidan Desa.
                  </Text>
                </View>
              ) : (
                <View style={styles.pendingList}>
                  {pendingReports.map((lap) => (
                    <View key={lap.id_laporan} style={styles.pendingCard}>
                      <View style={styles.flexOne}>
                        <Text style={styles.pendingName}>{lap.banjar}</Text>
                        <Text style={styles.pendingMeta}>
                          {lap.bulan} {lap.tahun} • {lap.hadir}/{lap.totalBalita}{' '}
                          hadir • Kader: {lap.kader}
                        </Text>
                      </View>
                      <TouchableOpacity
                        style={styles.validateChipBtn}
                        onPress={() => {
                          validasiLaporan(lap.id_laporan, 'Tervalidasi');
                          showToast(
                            `Laporan ${lap.banjar} (${lap.bulan} ${lap.tahun}) telah disetujui.`,
                            'success',
                            { title: 'Laporan Tervalidasi' }
                          );
                        }}
                      >
                        <Text style={styles.validateChipText}>Validasi</Text>
                      </TouchableOpacity>
                    </View>
                  ))}
                </View>
              )}

              <View style={styles.simpusFooter}>
                <Ionicons
                  name="shield-checkmark-outline"
                  size={15}
                  color={COLORS.textSecondary}
                />
                <Text style={styles.simpusFooterText}>
                  Status verifikasi tercatat otomatis pada sistem SIMPUS
                </Text>
              </View>
            </View>
          </View>

          {/* 4. Panduan Operasional & Aksi Cepat (Figma 4:524) */}
          <View style={styles.guidesSection}>
            <Text style={styles.cardTitle}>
              Panduan Operasional & Aksi Cepat
            </Text>
            <Text style={styles.cardSubtitle}>
              Langkah awal melengkapi basis data kesehatan wilayah Poskesdes
              Sesandan
            </Text>

            <View
              style={[
                styles.guidesGrid,
                isTablet && styles.guidesGridRow,
              ]}
            >
              <TouchableOpacity
                style={[styles.guideCard, isTablet && styles.flexOne]}
                onPress={() => setPosyanduModalOpen(true)}
                activeOpacity={0.8}
              >
                <View style={styles.guideTop}>
                  <View style={styles.guideIconBox}>
                    <MaterialCommunityIcons
                      name="home-plus-outline"
                      size={22}
                      color={COLORS.primary}
                    />
                  </View>
                  <View style={styles.flexOne}>
                    <Text style={styles.guideTitle}>
                      Pendaftaran Posyandu Baru
                    </Text>
                    <Text style={styles.guideDesc}>
                      Kelola data posyandu banjar, lokasi penimbangan, dan
                      jadwal giat rutin.
                    </Text>
                  </View>
                </View>
                <View style={styles.guideLinkRow}>
                  <Text style={styles.guideLinkText}>Daftarkan Posyandu</Text>
                  <Ionicons
                    name="arrow-forward"
                    size={15}
                    color={COLORS.primary}
                  />
                </View>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.guideCard, isTablet && styles.flexOne]}
                onPress={() => navigation.navigate('KelolaPengguna')}
                activeOpacity={0.8}
              >
                <View style={styles.guideTop}>
                  <View style={styles.guideIconBox}>
                    <Ionicons
                      name="person-add-outline"
                      size={21}
                      color={COLORS.primary}
                    />
                  </View>
                  <View style={styles.flexOne}>
                    <Text style={styles.guideTitle}>Verifikasi Akun Kader</Text>
                    <Text style={styles.guideDesc}>
                      Pengaturan hak akses pencatatan KMS balita dan aktivasi
                      akun kader posyandu.
                    </Text>
                  </View>
                </View>
                <View style={styles.guideLinkRow}>
                  <Text style={styles.guideLinkText}>Kelola Kader</Text>
                  <Ionicons
                    name="arrow-forward"
                    size={15}
                    color={COLORS.primary}
                  />
                </View>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.guideCard, isTablet && styles.flexOne]}
                onPress={() => navigation.navigate('RekapLaporan')}
                activeOpacity={0.8}
              >
                <View style={styles.guideTop}>
                  <View style={styles.guideIconBox}>
                    <Ionicons
                      name="book-outline"
                      size={21}
                      color={COLORS.primary}
                    />
                  </View>
                  <View style={styles.flexOne}>
                    <Text style={styles.guideTitle}>
                      Laporan Tahunan & Gizi Kemenkes
                    </Text>
                    <Text style={styles.guideDesc}>
                      Format standar pelaporan berkala KIA/KMS dan pemantauan
                      stunting nasional.
                    </Text>
                  </View>
                </View>
                <View style={styles.guideLinkRow}>
                  <Text style={styles.guideLinkText}>Lihat Standar Format</Text>
                  <Ionicons
                    name="arrow-forward"
                    size={15}
                    color={COLORS.primary}
                  />
                </View>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </ScrollView>

      <BidanNavBar activeTab="Dashboard" />

      {/* Modal Detail 4 Kartu Statistik Bidan */}
      <Modal
        visible={Boolean(activeStatModal)}
        transparent
        animationType="fade"
        onRequestClose={() => setActiveStatModal(null)}
      >
        <Pressable
          style={styles.modalBackdrop}
          onPress={() => setActiveStatModal(null)}
        >
          <Pressable style={styles.statModalCard} onPress={() => {}}>
            <View style={styles.statModalHeader}>
              <Text style={styles.modalTitle}>
                {activeStatModal === 'posyandu'
                  ? `Daftar Posyandu (${posyanduList.length})`
                  : activeStatModal === 'kader'
                  ? `Daftar Kader Posyandu (${kaderListAll.length})`
                  : activeStatModal === 'balita'
                  ? `Daftar Balita Terdaftar (${balitaList.length})`
                  : `Rincian Laporan Bulanan (${laporanList.length})`}
              </Text>
              <TouchableOpacity
                onPress={() => setActiveStatModal(null)}
                style={styles.statModalCloseBtn}
              >
                <Ionicons name="close" size={20} color={COLORS.textSecondary} />
              </TouchableOpacity>
            </View>

            <ScrollView
              style={styles.statModalScroll}
              contentContainerStyle={styles.statModalList}
              showsVerticalScrollIndicator={false}
            >
              {activeStatModal === 'posyandu' &&
                posyanduList.map((pos) => {
                  const kaderPj = usersList
                    .filter(
                      (u) =>
                        u.role === 'kader' &&
                        (u.posyandu === pos.nama_posyandu ||
                          u.posyandu === pos.banjar)
                    )
                    .map((u) => u.namaLengkap)
                    .join(', ');
                  const jumlahBalitaPos = balitaList.filter(
                    (b) =>
                      b.nama_posyandu === pos.banjar ||
                      b.nama_posyandu === pos.nama_posyandu
                  ).length;
                  return (
                    <View key={pos.id_posyandu} style={styles.statDetailItem}>
                      <View style={styles.statDetailTop}>
                        <Text style={styles.statDetailName}>
                          {pos.nama_posyandu}
                        </Text>
                        <View style={styles.statCountBadge}>
                          <Text style={styles.statCountBadgeText}>
                            {jumlahBalitaPos} balita
                          </Text>
                        </View>
                      </View>
                      <Text style={styles.statDetailMeta}>
                        Wilayah: {pos.banjar} • Jadwal: {pos.jadwal}
                      </Text>
                      <Text style={styles.statDetailSub}>
                        Kader PJ: {kaderPj || 'Belum ditugaskan'}
                      </Text>
                    </View>
                  );
                })}

              {activeStatModal === 'kader' &&
                kaderListAll.map((kader) => {
                  const isAktif = kader.status === 'Aktif';
                  return (
                    <View key={kader.id} style={styles.statDetailItem}>
                      <View style={styles.statDetailTop}>
                        <Text style={styles.statDetailName}>
                          {kader.namaLengkap}
                        </Text>
                        <View
                          style={[
                            styles.statStatusPill,
                            isAktif
                              ? styles.statStatusOk
                              : styles.statStatusWarn,
                          ]}
                        >
                          <Text
                            style={[
                              styles.statStatusText,
                              isAktif
                                ? styles.statStatusTextOk
                                : styles.statStatusTextWarn,
                            ]}
                          >
                            {kader.status}
                          </Text>
                        </View>
                      </View>
                      <Text style={styles.statDetailMeta}>
                        @{kader.username} • {kader.posyandu}
                      </Text>
                    </View>
                  );
                })}

              {activeStatModal === 'balita' &&
                balitaList.map((b) => {
                  const riwayat = riwayatKmsByBalita[b.id_balita] || [];
                  const latest =
                    riwayat.length > 0 ? riwayat[riwayat.length - 1] : null;
                  const statusLabel =
                    latest?.status_gizi || 'Belum Ditimbang';
                  const isWarn = Boolean(latest?.perlu_perhatian);
                  return (
                    <View key={b.id_balita} style={styles.statDetailItem}>
                      <View style={styles.statDetailTop}>
                        <Text style={styles.statDetailName}>
                          {b.nama_balita}
                        </Text>
                        <View
                          style={[
                            styles.statStatusPill,
                            isWarn
                              ? styles.statStatusWarn
                              : styles.statStatusOk,
                          ]}
                        >
                          <Text
                            style={[
                              styles.statStatusText,
                              isWarn
                                ? styles.statStatusTextWarn
                                : styles.statStatusTextOk,
                            ]}
                          >
                            {statusLabel}
                          </Text>
                        </View>
                      </View>
                      <Text style={styles.statDetailMeta}>
                        Umur {hitungUmurBulan(b.tanggal_lahir)} bln •{' '}
                        {b.nama_posyandu} • Ortu: {b.nama_orang_tua}
                      </Text>
                    </View>
                  );
                })}

              {activeStatModal === 'laporan' &&
                (laporanList.length === 0 ? (
                  <Text style={styles.statDetailMeta}>
                    Belum ada laporan bulanan tercatat.
                  </Text>
                ) : (
                  laporanList.map((lap) => {
                    const isDone =
                      lap.status === 'Tervalidasi' || lap.status === 'Final';
                    return (
                      <View key={lap.id_laporan} style={styles.statDetailItem}>
                        <View style={styles.statDetailTop}>
                          <Text style={styles.statDetailName}>
                            {lap.banjar}
                          </Text>
                          <View
                            style={[
                              styles.statStatusPill,
                              isDone
                                ? styles.statStatusOk
                                : styles.statStatusWarn,
                            ]}
                          >
                            <Text
                              style={[
                                styles.statStatusText,
                                isDone
                                  ? styles.statStatusTextOk
                                  : styles.statStatusTextWarn,
                              ]}
                            >
                              {lap.status}
                            </Text>
                          </View>
                        </View>
                        <Text style={styles.statDetailMeta}>
                          Periode: {lap.bulan} {lap.tahun} • {lap.hadir}/
                          {lap.totalBalita} hadir • Kader: {lap.kader}
                        </Text>
                      </View>
                    );
                  })
                ))}
            </ScrollView>

            <View style={styles.modalBtnRow}>
              <TouchableOpacity
                style={styles.modalGhostBtn}
                onPress={() => setActiveStatModal(null)}
              >
                <Text style={styles.modalGhostText}>Tutup</Text>
              </TouchableOpacity>
              {activeStatModal === 'kader' && (
                <TouchableOpacity
                  style={styles.modalPrimaryBtn}
                  onPress={() => {
                    setActiveStatModal(null);
                    navigation.navigate('KelolaPengguna');
                  }}
                >
                  <Text style={styles.modalPrimaryText}>
                    Buka Kelola Pengguna →
                  </Text>
                </TouchableOpacity>
              )}
              {activeStatModal === 'balita' && (
                <TouchableOpacity
                  style={styles.modalPrimaryBtn}
                  onPress={() => {
                    setActiveStatModal(null);
                    navigation.navigate('DataBalita');
                  }}
                >
                  <Text style={styles.modalPrimaryText}>
                    Lihat Semua Data Balita →
                  </Text>
                </TouchableOpacity>
              )}
              {activeStatModal === 'laporan' && (
                <TouchableOpacity
                  style={styles.modalPrimaryBtn}
                  onPress={() => {
                    setActiveStatModal(null);
                    navigation.navigate('RekapLaporan');
                  }}
                >
                  <Text style={styles.modalPrimaryText}>
                    Buka Rekap &amp; Laporan →
                  </Text>
                </TouchableOpacity>
              )}
            </View>
          </Pressable>
        </Pressable>
      </Modal>

      {/* Modal Periode Grafik */}
      <Modal
        visible={periodModalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setPeriodModalOpen(false)}
      >
        <Pressable
          style={styles.modalBackdrop}
          onPress={() => setPeriodModalOpen(false)}
        >
          <Pressable style={styles.modalCard} onPress={() => {}}>
            <Text style={styles.modalTitle}>Pilih Periode Kehadiran</Text>
            {PERIOD_OPTIONS.map((opt) => (
              <TouchableOpacity
                key={opt}
                style={[
                  styles.modalOption,
                  selectedPeriod === opt && styles.modalOptionActive,
                ]}
                onPress={() => {
                  setSelectedPeriod(opt);
                  setPeriodModalOpen(false);
                }}
              >
                <Text
                  style={[
                    styles.modalOptionText,
                    selectedPeriod === opt && styles.modalOptionTextActive,
                  ]}
                >
                  {opt}
                </Text>
              </TouchableOpacity>
            ))}
          </Pressable>
        </Pressable>
      </Modal>

      {/* Modal Tambah Posyandu */}
      <Modal
        visible={posyanduModalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setPosyanduModalOpen(false)}
      >
        <Pressable
          style={styles.modalBackdrop}
          onPress={() => setPosyanduModalOpen(false)}
        >
          <Pressable style={styles.modalCard} onPress={() => {}}>
            <Text style={styles.modalTitle}>Daftarkan Posyandu Baru</Text>
            <TextInput
              style={styles.modalInput}
              placeholder="Nama Posyandu (mis. Posyandu Banjar Dauhpala)"
              placeholderTextColor={COLORS.textMuted}
              value={newPosyanduName}
              onChangeText={setNewPosyanduName}
            />
            <TextInput
              style={styles.modalInput}
              placeholder="Nama Banjar (mis. Banjar Dauhpala)"
              placeholderTextColor={COLORS.textMuted}
              value={newBanjar}
              onChangeText={setNewBanjar}
            />
            <TextInput
              style={styles.modalInput}
              placeholder="Jadwal Rutin (mis. Tanggal 20 Setiap Bulan)"
              placeholderTextColor={COLORS.textMuted}
              value={newJadwal}
              onChangeText={setNewJadwal}
            />
            <View style={styles.modalBtnRow}>
              <TouchableOpacity
                style={styles.modalGhostBtn}
                onPress={() => setPosyanduModalOpen(false)}
              >
                <Text style={styles.modalGhostText}>Batal</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.modalPrimaryBtn}
                onPress={handleAddPosyandu}
              >
                <Text style={styles.modalPrimaryText}>Simpan</Text>
              </TouchableOpacity>
            </View>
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
  android: { elevation: 2 },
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
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 128,
  },
  scrollContentTablet: {
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  pageInner: {
    width: '100%',
    gap: 18,
  },
  heroBlock: {
    gap: 8,
  },
  systemPill: {
    alignSelf: 'flex-start',
    backgroundColor: COLORS.mintLight,
    borderRadius: 9999,
    paddingHorizontal: 12,
    paddingVertical: 4,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  emeraldDot: {
    width: 8,
    height: 8,
    borderRadius: 9999,
    backgroundColor: COLORS.emerald,
  },
  systemPillText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.primary,
  },
  pageTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  pageSubtitle: {
    fontSize: 14,
    lineHeight: 20,
    color: COLORS.textSecondary,
  },
  heroBtnRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginTop: 4,
  },
  secondaryHeroBtn: {
    height: 44,
    backgroundColor: COLORS.slateSoft,
    borderRadius: 12,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  secondaryHeroBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  primaryHeroBtn: {
    height: 44,
    backgroundColor: COLORS.primary,
    borderRadius: 12,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    ...CARD_SHADOW,
  },
  primaryHeroBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  metricsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  metricCard: {
    backgroundColor: COLORS.background,
    borderRadius: 14,
    padding: 16,
    justifyContent: 'space-between',
    gap: 12,
    ...CARD_SHADOW,
  },
  metricCardFull: {
    width: '100%',
  },
  metricCardHalf: {
    width: '48%',
    flexGrow: 1,
  },
  metricCardQuarter: {
    width: '23%',
    flexGrow: 1,
  },
  metricTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
  },
  metricLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  metricValue: {
    fontSize: 26,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginTop: 4,
  },
  metricIconCircle: {
    width: 40,
    height: 40,
    borderRadius: 9999,
    backgroundColor: COLORS.mintLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  metricSubRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  metricSubDot: {
    width: 6,
    height: 6,
    borderRadius: 9999,
    backgroundColor: '#BDC9C9',
  },
  metricSubText: {
    flex: 1,
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  bentoSection: {
    gap: 16,
  },
  bentoSectionRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
  },
  bentoLeft: {
    flex: 1.3,
  },
  bentoRight: {
    flex: 1,
  },
  card: {
    backgroundColor: COLORS.background,
    borderRadius: 14,
    padding: 18,
    gap: 14,
    ...CARD_SHADOW,
  },
  cardHeaderStack: {
    gap: 4,
  },
  cardTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: COLORS.textPrimary,
    flexShrink: 1,
  },
  cardSubtitle: {
    fontSize: 13,
    color: COLORS.textSecondary,
  },
  periodPickerBtn: {
    alignSelf: 'flex-start',
    marginTop: 6,
    backgroundColor: COLORS.mintLight,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 7,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  periodPickerText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.primary,
  },
  chartContainer: {
    backgroundColor: COLORS.surfacePage,
    borderRadius: 12,
    padding: 12,
  },
  emptyChartBox: {
    paddingVertical: 24,
    paddingHorizontal: 12,
    alignItems: 'center',
    gap: 6,
  },
  emptyChartIconCircle: {
    width: 52,
    height: 52,
    borderRadius: 9999,
    backgroundColor: COLORS.mintLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  emptyChartTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.textPrimary,
    textAlign: 'center',
  },
  emptyChartDesc: {
    fontSize: 13,
    lineHeight: 19,
    color: COLORS.textSecondary,
    textAlign: 'center',
  },
  chartFooter: {
    gap: 6,
  },
  legendGroup: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 14,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  legendDot: {
    width: 10,
    height: 10,
    borderRadius: 9999,
  },
  legendText: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  sourceLabel: {
    fontSize: 11,
    color: COLORS.textMuted,
  },
  validationHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  validationTitleWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  countPill: {
    backgroundColor: COLORS.mintLight,
    paddingHorizontal: 9,
    paddingVertical: 2,
    borderRadius: 9999,
  },
  countPillText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.primary,
  },
  linkText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.primary,
  },
  emptyValidationBox: {
    backgroundColor: COLORS.surfacePage,
    borderRadius: 12,
    padding: 20,
    alignItems: 'center',
    gap: 6,
  },
  pendingList: {
    gap: 10,
  },
  pendingCard: {
    backgroundColor: COLORS.surfacePage,
    borderRadius: 12,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  pendingName: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  pendingMeta: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  validateChipBtn: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
  },
  validateChipText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  simpusFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingTop: 4,
  },
  simpusFooterText: {
    flex: 1,
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  guidesSection: {
    gap: 8,
  },
  guidesGrid: {
    gap: 12,
    marginTop: 4,
  },
  guidesGridRow: {
    flexDirection: 'row',
  },
  guideCard: {
    backgroundColor: COLORS.background,
    borderRadius: 14,
    padding: 18,
    gap: 14,
    justifyContent: 'space-between',
    ...CARD_SHADOW,
  },
  guideTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  guideIconBox: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: COLORS.mintLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  guideTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  guideDesc: {
    fontSize: 13,
    lineHeight: 19,
    color: COLORS.textSecondary,
    marginTop: 3,
  },
  guideLinkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  guideLinkText: {
    fontSize: 13,
    fontWeight: '700',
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
    gap: 12,
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  modalOption: {
    padding: 12,
    borderRadius: 10,
    backgroundColor: COLORS.surfacePage,
  },
  modalOptionActive: {
    backgroundColor: COLORS.mintSoft,
    borderWidth: 1,
    borderColor: COLORS.primary,
  },
  modalOptionText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  modalOptionTextActive: {
    color: COLORS.primary,
  },
  modalInput: {
    height: 46,
    borderRadius: 10,
    backgroundColor: COLORS.surfacePage,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
    paddingHorizontal: 12,
    fontSize: 14,
    color: COLORS.textPrimary,
  },
  modalBtnRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 4,
  },
  modalGhostBtn: {
    flex: 1,
    height: 44,
    borderRadius: 10,
    backgroundColor: COLORS.slateSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalGhostText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  modalPrimaryBtn: {
    flex: 1,
    height: 44,
    borderRadius: 10,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalPrimaryText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  metricDetailLinkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 4,
    marginTop: 6,
    paddingTop: 6,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: COLORS.borderSubtle,
  },
  metricDetailLinkText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: COLORS.primary,
  },
  statModalCard: {
    width: '100%',
    maxWidth: 480,
    maxHeight: '84%',
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 18,
    gap: 12,
    alignSelf: 'center',
  },
  statModalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  statModalCloseBtn: {
    width: 32,
    height: 32,
    borderRadius: 999,
    backgroundColor: COLORS.surfacePage,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statModalScroll: {
    maxHeight: 380,
  },
  statModalList: {
    gap: 10,
    paddingBottom: 4,
  },
  statDetailItem: {
    backgroundColor: COLORS.surfacePage,
    borderRadius: 12,
    padding: 12,
    gap: 4,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
  },
  statDetailTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  statDetailName: {
    fontSize: 13.5,
    fontWeight: '700',
    color: COLORS.textPrimary,
    flex: 1,
  },
  statDetailMeta: {
    fontSize: 12,
    color: COLORS.textSecondary,
    lineHeight: 17,
  },
  statDetailSub: {
    fontSize: 11.5,
    color: COLORS.textMuted,
  },
  statCountBadge: {
    backgroundColor: COLORS.mintSoft,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  statCountBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.primary,
  },
  statStatusPill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  statStatusOk: {
    backgroundColor: COLORS.emeraldSoft,
  },
  statStatusWarn: {
    backgroundColor: COLORS.warningSoft,
  },
  statStatusText: {
    fontSize: 10.5,
    fontWeight: '700',
  },
  statStatusTextOk: {
    color: COLORS.emerald,
  },
  statStatusTextWarn: {
    color: COLORS.warning,
  },
});

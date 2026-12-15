import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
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
import BidanNavBar, { BidanHeader } from '../../components/BidanNavBar';
import DataTableFilter from '../../components/DataTableFilter';
import { hitungUmurBulan, usePosyandu } from '../../context/PosyanduContext';
import {
  exportFormatEPPGBM,
  exportRekapExcel,
  exportRekapPDF,
  previewCetakPDF,
} from '../../utils/exportLaporan';

const COLORS = {
  background: '#FFFFFF',
  surfacePage: '#F7F9FA',
  cardTint: '#F8F9FF',
  slateSoft: '#F1F5F9',
  blueSoft: '#E6EEFF',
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
};

const BULAN_LIST = [
  { label: 'Semua Bulan', value: 'ALL', monthNum: null },
  { label: 'Desember', value: 'Desember', monthNum: '12' },
  { label: 'November', value: 'November', monthNum: '11' },
  { label: 'Oktober', value: 'Oktober', monthNum: '10' },
  { label: 'September', value: 'September', monthNum: '09' },
  { label: 'Agustus', value: 'Agustus', monthNum: '08' },
  { label: 'Juli', value: 'Juli', monthNum: '07' },
  { label: 'Januari', value: 'Januari', monthNum: '01' },
];

const TAHUN_LIST = ['2026', '2025', '2024'];

const TABLE_COLUMNS = [
  { key: 'no', title: 'No', width: 48, align: 'center' },
  { key: 'nama', title: 'Nama Balita', width: 170 },
  { key: 'umur', title: 'Umur', width: 76, align: 'center' },
  { key: 'bb', title: 'Berat (kg)', width: 88, align: 'center' },
  { key: 'tb', title: 'Tinggi (cm)', width: 92, align: 'center' },
  { key: 'lik', title: 'LiK (cm)', width: 88, align: 'center' },
  { key: 'lila', title: 'LiLA (cm)', width: 88, align: 'center' },
  { key: 'status', title: 'Status Gizi', width: 145, align: 'center' },
];

export default function RekapLaporan() {
  const {
    posyanduList,
    balitaList,
    riwayatKmsByBalita,
    laporanList,
    validasiLaporan,
    currentUser,
    showToast,
  } = usePosyandu();
  const { width } = useWindowDimensions();
  const isTiny = width < 340;
  const isTablet = width >= 768;

  // Filter draft vs applied
  const [selectedBanjar, setSelectedBanjar] = useState('ALL');
  const [selectedBulan, setSelectedBulan] = useState('Desember');
  const [selectedTahun, setSelectedTahun] = useState('2026');

  const [appliedFilter, setAppliedFilter] = useState({
    banjar: 'ALL',
    bulan: 'Desember',
    tahun: '2026',
  });
  const [searchQuery, setSearchQuery] = useState('');
  const [pickerModal, setPickerModal] = useState(null); // { title, options, value, onSelect }
  const [exportModalOpen, setExportModalOpen] = useState(false);
  const [exportingType, setExportingType] = useState(null); // null | 'excel' | 'pdf' | 'eppgbm'

  const activeMonthNum = useMemo(() => {
    const found = BULAN_LIST.find((b) => b.value === appliedFilter.bulan);
    return found?.monthNum || null;
  }, [appliedFilter.bulan]);

  const rekapRows = useMemo(() => {
    const rows = [];
    const q = searchQuery.trim().toLowerCase();

    balitaList.forEach((balita) => {
      if (
        appliedFilter.banjar !== 'ALL' &&
        balita.nama_posyandu !== appliedFilter.banjar
      ) {
        return;
      }

      if (q && !balita.nama_balita.toLowerCase().includes(q)) {
        return;
      }

      const riwayat = riwayatKmsByBalita[balita.id_balita] || [];
      const matchingVisit = riwayat.find((rec) => {
        const [yr, mo] = String(rec.tanggal || '').split('-');
        const matchYr = !appliedFilter.tahun || yr === appliedFilter.tahun;
        const matchMo = !activeMonthNum || mo === activeMonthNum;
        return matchYr && matchMo;
      });

      if (matchingVisit) {
        rows.push({
          id: `${balita.id_balita}-${matchingVisit.id_kunjungan}`,
          nama_balita: balita.nama_balita,
          jenis_kelamin: balita.jenis_kelamin || '-',
          tanggal_lahir: balita.tanggal_lahir || '-',
          nama_orang_tua: balita.nama_orang_tua || '-',
          banjar: balita.nama_posyandu,
          tanggal: matchingVisit.tanggal || '-',
          tanggalDisplay: matchingVisit.tanggalDisplay || '-',
          umur_bulan: matchingVisit.umur_bulan,
          berat_badan: matchingVisit.berat_badan,
          tinggi_badan: matchingVisit.tinggi_badan,
          lingkar_kepala: matchingVisit.lingkar_kepala,
          lingkar_lengan: matchingVisit.lingkar_lengan,
          status_gizi: matchingVisit.status_gizi || 'Gizi Baik (Normal)',
          imunisasi_vitamin: matchingVisit.imunisasi_vitamin || [],
          catatan: matchingVisit.catatan || '-',
          perlu_perhatian: Boolean(matchingVisit.perlu_perhatian),
          hadir: true,
        });
      } else if (appliedFilter.bulan === 'ALL') {
        rows.push({
          id: `${balita.id_balita}-absent`,
          nama_balita: balita.nama_balita,
          jenis_kelamin: balita.jenis_kelamin || '-',
          tanggal_lahir: balita.tanggal_lahir || '-',
          nama_orang_tua: balita.nama_orang_tua || '-',
          banjar: balita.nama_posyandu,
          tanggal: '-',
          tanggalDisplay: '-',
          umur_bulan: hitungUmurBulan(balita.tanggal_lahir),
          berat_badan: '-',
          tinggi_badan: '-',
          lingkar_kepala: '-',
          lingkar_lengan: '-',
          status_gizi: 'Belum Ditimbang',
          imunisasi_vitamin: [],
          catatan: 'Belum ditimbang pada periode ini',
          perlu_perhatian: false,
          hadir: false,
        });
      }
    });

    return rows;
  }, [balitaList, riwayatKmsByBalita, appliedFilter, activeMonthNum, searchQuery]);

  const summary = useMemo(() => {
    const total = rekapRows.length;
    const hadir = rekapRows.filter((r) => r.hadir).length;
    const tidakHadir = Math.max(0, total - hadir);
    const partisipasi = total > 0 ? Math.round((hadir / total) * 100) : 0;
    return { total, hadir, tidakHadir, partisipasi };
  }, [rekapRows]);

  const currentLaporan = useMemo(() => {
    return (
      laporanList.find(
        (l) =>
          (appliedFilter.banjar === 'ALL' ||
            l.banjar === appliedFilter.banjar) &&
          (appliedFilter.bulan === 'ALL' || l.bulan === appliedFilter.bulan) &&
          l.tahun === appliedFilter.tahun
      ) || null
    );
  }, [laporanList, appliedFilter]);

  const reportStatus =
    rekapRows.length === 0
      ? 'Draf'
      : currentLaporan?.status || 'Menunggu Validasi';

  const handleApplyFilter = () => {
    setAppliedFilter({
      banjar: selectedBanjar,
      bulan: selectedBulan,
      tahun: selectedTahun,
    });
  };

  const handleResetFilter = () => {
    setSelectedBanjar('ALL');
    setSelectedBulan('Desember');
    setSelectedTahun('2026');
    setSearchQuery('');
    setAppliedFilter({
      banjar: 'ALL',
      bulan: 'Desember',
      tahun: '2026',
    });
  };

  const totalTerdaftarWilayah = useMemo(() => {
    if (appliedFilter.banjar === 'ALL') return balitaList.length;
    return balitaList.filter((b) => b.nama_posyandu === appliedFilter.banjar)
      .length;
  }, [balitaList, appliedFilter.banjar]);

  const isExporting = Boolean(exportingType);

  const buildExportPayload = () => ({
    rows: rekapRows,
    bulan: appliedFilter.bulan,
    tahun: appliedFilter.tahun,
    banjar: appliedFilter.banjar,
    totalTerdaftar: totalTerdaftarWilayah,
    statusLaporan: reportStatus,
    namaBidan: currentUser?.namaLengkap || 'Bd. Ni Wayan Sariani, S.Tr.Keb',
    nipBidan: currentUser?.nip || '19850312 201001 2 014',
  });

  const handleOpenExportModal = () => {
    if (rekapRows.length === 0) {
      showToast(
        `Belum ada data penimbangan pada periode ${
          appliedFilter.bulan === 'ALL' ? 'Semua Bulan' : appliedFilter.bulan
        } ${appliedFilter.tahun}.`,
        'warning',
        { title: 'Data Periode Kosong' }
      );
      return;
    }
    setExportModalOpen(true);
  };

  const handleRunExport = async (type) => {
    if (isExporting) return;

    if (rekapRows.length === 0) {
      showToast(
        `Belum ada data penimbangan pada periode ${
          appliedFilter.bulan === 'ALL' ? 'Semua Bulan' : appliedFilter.bulan
        } ${appliedFilter.tahun} untuk diekspor.`,
        'warning',
        { title: 'Data Periode Kosong' }
      );
      return;
    }

    if (type === 'eppgbm' && !rekapRows.some((r) => r.hadir)) {
      showToast(
        'Format e-PPGBM memerlukan minimal 1 balita yang sudah ditimbang pada periode terpilih.',
        'warning',
        { title: 'Belum Ada Data Penimbangan' }
      );
      return;
    }

    const wasModalOpen = exportModalOpen;
    setExportModalOpen(false);
    setExportingType(type);
    try {
      // Beri jeda singkat agar animasi tutup Modal selesai di Android/iOS
      // sebelum Print.printToFileAsync atau Sharing.shareAsync dipanggil.
      if (wasModalOpen) {
        await new Promise((resolve) => setTimeout(resolve, 280));
      }

      const payload = buildExportPayload();
      if (type === 'excel') {
        await exportRekapExcel(payload);
        if (Platform.OS === 'web') {
          showToast('File Excel Rekap Posyandu berhasil diunduh!', 'success');
        }
      } else if (type === 'pdf') {
        await exportRekapPDF(payload);
      } else if (type === 'print_pdf') {
        await previewCetakPDF(payload);
      } else if (type === 'eppgbm') {
        await exportFormatEPPGBM(payload);
        if (Platform.OS === 'web') {
          showToast('File Excel Format e-PPGBM berhasil diunduh!', 'success');
        }
      }
    } catch (error) {
      const detail =
        error?.message ||
        (typeof error === 'string' ? error : JSON.stringify(error));
      showToast(
        detail ||
          'Terjadi kesalahan saat membuat file laporan. Silakan coba lagi.',
        'error',
        { title: 'Gagal Mengekspor Laporan' }
      );
    } finally {
      setExportingType(null);
    }
  };

  const handleValidateReport = (nextStatus) => {
    if (rekapRows.length === 0) return;
    if (currentLaporan) {
      validasiLaporan(currentLaporan.id_laporan, nextStatus);
    }
    showToast(
      `Status laporan periode ${appliedFilter.bulan} ${appliedFilter.tahun} kini "${nextStatus}".`,
      'success',
      {
        title:
          nextStatus === 'Final'
            ? 'Laporan Disimpan Final'
            : 'Rekap Tervalidasi',
      }
    );
  };

  const renderMobileCard = (row, idx) => {
    const isWarn = row.perlu_perhatian;
    return (
      <View style={styles.rekapCard}>
        <View style={styles.rekapCardTop}>
          <View style={styles.rowNumBadge}>
            <Text style={styles.rowNumText}>{idx + 1}</Text>
          </View>
          <View style={styles.flexOne}>
            <Text style={styles.rekapName} numberOfLines={1}>
              {row.nama_balita}
            </Text>
            <Text style={styles.rekapMeta}>
              {row.banjar} • Umur {row.umur_bulan} bln
            </Text>
          </View>
          <View
            style={[
              styles.giziBadge,
              !row.hadir
                ? styles.giziBadgeMuted
                : isWarn
                ? styles.giziBadgeWarn
                : styles.giziBadgeNormal,
            ]}
          >
            <Text
              style={[
                styles.giziBadgeText,
                !row.hadir
                  ? styles.giziBadgeTextMuted
                  : isWarn
                  ? styles.giziBadgeTextWarn
                  : styles.giziBadgeTextNormal,
              ]}
            >
              {row.status_gizi}
            </Text>
          </View>
        </View>

        <View style={styles.metricsChipsRow}>
          <View style={styles.metricChip}>
            <Text style={styles.metricChipLabel}>BB</Text>
            <Text style={styles.metricChipVal}>{row.berat_badan} kg</Text>
          </View>
          <View style={styles.metricChip}>
            <Text style={styles.metricChipLabel}>TB</Text>
            <Text style={styles.metricChipVal}>{row.tinggi_badan} cm</Text>
          </View>
          <View style={styles.metricChip}>
            <Text style={styles.metricChipLabel}>LiK</Text>
            <Text style={styles.metricChipVal}>{row.lingkar_kepala} cm</Text>
          </View>
          <View style={styles.metricChip}>
            <Text style={styles.metricChipLabel}>LiLA</Text>
            <Text style={styles.metricChipVal}>{row.lingkar_lengan} cm</Text>
          </View>
        </View>
      </View>
    );
  };

  const renderTableRow = (row, idx) => (
    <View style={styles.tableRow}>
      <View style={[styles.tableCell, styles.alignCenter, { width: 48 }]}>
        <Text style={styles.tableText}>{idx + 1}</Text>
      </View>
      <View style={[styles.tableCell, { width: 170 }]}>
        <Text style={styles.tableNameText} numberOfLines={1}>
          {row.nama_balita}
        </Text>
      </View>
      <View style={[styles.tableCell, styles.alignCenter, { width: 76 }]}>
        <Text style={styles.tableText}>{row.umur_bulan} bln</Text>
      </View>
      <View style={[styles.tableCell, styles.alignCenter, { width: 88 }]}>
        <Text style={styles.tableText}>{row.berat_badan}</Text>
      </View>
      <View style={[styles.tableCell, styles.alignCenter, { width: 92 }]}>
        <Text style={styles.tableText}>{row.tinggi_badan}</Text>
      </View>
      <View style={[styles.tableCell, styles.alignCenter, { width: 88 }]}>
        <Text style={styles.tableText}>{row.lingkar_kepala}</Text>
      </View>
      <View style={[styles.tableCell, styles.alignCenter, { width: 88 }]}>
        <Text style={styles.tableText}>{row.lingkar_lengan}</Text>
      </View>
      <View style={[styles.tableCell, styles.alignCenter, { width: 145 }]}>
        <View
          style={[
            styles.giziBadge,
            row.perlu_perhatian ? styles.giziBadgeWarn : styles.giziBadgeNormal,
          ]}
        >
          <Text
            style={[
              styles.giziBadgeText,
              row.perlu_perhatian
                ? styles.giziBadgeTextWarn
                : styles.giziBadgeTextNormal,
            ]}
          >
            {row.status_gizi}
          </Text>
        </View>
      </View>
    </View>
  );

  const canActOnReport = rekapRows.length > 0;

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      <StatusBar style="dark" backgroundColor={COLORS.surfacePage} />

      <BidanHeader breadcrumb="Rekap dan Laporan" activeTab="Rekap" />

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
            isTablet && { maxWidth: 1040 },
          ]}
        >
          {/* Title Card (Figma 4:670) */}
          <View style={styles.titleCard}>
            <View style={styles.flexOne}>
              <Text style={styles.pageTitle}>
                Rekap & Laporan Pelayanan Posyandu
              </Text>
              <Text style={styles.pageSubtitle}>
                Rekapitulasi berkala data penimbangan dan status gizi balita
                Poskesdes Sesandan untuk validasi Bidan Desa dan pelaporan
                e-PPGBM.
              </Text>
            </View>
            <View style={styles.authorityBadge}>
              <Ionicons
                name="shield-checkmark-outline"
                size={18}
                color={COLORS.primary}
              />
              <View>
                <Text style={styles.authorityLabel}>Otoritas Validasi</Text>
                <Text style={styles.authorityValue}>Bidan Desa Poskesdes</Text>
              </View>
            </View>
          </View>

          {/* Filter Control Bar (Figma 4:692) */}
          <View style={styles.filterCard}>
            <View style={[styles.filterFieldsRow, isTablet && styles.filterFieldsTablet]}>
              <View style={[styles.filterField, isTablet && { flex: 1.4 }]}>
                <Text style={styles.filterFieldLabel}>Posyandu Banjar</Text>
                <TouchableOpacity
                  style={styles.selectBox}
                  onPress={() =>
                    setPickerModal({
                      title: 'Pilih Posyandu Banjar',
                      value: selectedBanjar,
                      options: [
                        { label: 'Semua Posyandu Banjar', value: 'ALL' },
                        ...posyanduList.map((p) => ({
                          label: p.nama_posyandu,
                          value: p.banjar,
                        })),
                      ],
                      onSelect: setSelectedBanjar,
                    })
                  }
                >
                  <MaterialCommunityIcons
                    name="hospital-building"
                    size={16}
                    color={COLORS.primary}
                  />
                  <Text style={styles.selectText} numberOfLines={1}>
                    {selectedBanjar === 'ALL'
                      ? 'Semua Posyandu Banjar'
                      : selectedBanjar}
                  </Text>
                  <Ionicons
                    name="chevron-down"
                    size={16}
                    color={COLORS.textMuted}
                  />
                </TouchableOpacity>
              </View>

              <View style={[styles.filterField, isTablet && { flex: 1 }]}>
                <Text style={styles.filterFieldLabel}>Bulan Pelayanan</Text>
                <TouchableOpacity
                  style={styles.selectBox}
                  onPress={() =>
                    setPickerModal({
                      title: 'Pilih Bulan Pelayanan',
                      value: selectedBulan,
                      options: BULAN_LIST,
                      onSelect: setSelectedBulan,
                    })
                  }
                >
                  <Ionicons
                    name="calendar-outline"
                    size={16}
                    color={COLORS.primary}
                  />
                  <Text style={styles.selectText} numberOfLines={1}>
                    {selectedBulan === 'ALL' ? 'Semua Bulan' : selectedBulan}
                  </Text>
                  <Ionicons
                    name="chevron-down"
                    size={16}
                    color={COLORS.textMuted}
                  />
                </TouchableOpacity>
              </View>

              <View style={[styles.filterField, isTablet && { width: 130 }]}>
                <Text style={styles.filterFieldLabel}>Tahun</Text>
                <TouchableOpacity
                  style={styles.selectBox}
                  onPress={() =>
                    setPickerModal({
                      title: 'Pilih Tahun',
                      value: selectedTahun,
                      options: TAHUN_LIST.map((t) => ({ label: t, value: t })),
                      onSelect: setSelectedTahun,
                    })
                  }
                >
                  <Ionicons
                    name="time-outline"
                    size={16}
                    color={COLORS.primary}
                  />
                  <Text style={styles.selectText}>{selectedTahun}</Text>
                  <Ionicons
                    name="chevron-down"
                    size={16}
                    color={COLORS.textMuted}
                  />
                </TouchableOpacity>
              </View>
            </View>

            <View style={styles.filterActionsRow}>
              <TouchableOpacity
                style={styles.applyFilterBtn}
                onPress={handleApplyFilter}
                activeOpacity={0.85}
              >
                <Ionicons name="funnel-outline" size={16} color="#FFFFFF" />
                <Text style={styles.applyFilterText}>Terapkan Filter</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.resetFilterIconBtn}
                onPress={handleResetFilter}
                activeOpacity={0.8}
                accessibilityLabel="Reset filter laporan"
              >
                <Ionicons
                  name="refresh-outline"
                  size={18}
                  color={COLORS.primary}
                />
              </TouchableOpacity>
            </View>
          </View>

          {/* 3 Metric Cards */}
          <View style={styles.metricsRow}>
            <View
              style={[
                styles.metricCard,
                isTiny ? styles.metricFull : isTablet ? styles.flexOne : styles.metricHalf,
              ]}
            >
              <View style={styles.metricTop}>
                <Text style={styles.metricLabel}>Balita Ditimbang</Text>
                <View style={[styles.metricIconBox, { backgroundColor: COLORS.blueSoft }]}>
                  <MaterialCommunityIcons
                    name="scale-bathroom"
                    size={18}
                    color={COLORS.primary}
                  />
                </View>
              </View>
              <Text style={styles.metricValue}>
                {summary.total} <Text style={styles.metricUnit}>Balita</Text>
              </Text>
              <Text style={styles.metricSub}>
                {summary.total} balita terdata pada periode ini
              </Text>
            </View>

            <View
              style={[
                styles.metricCard,
                isTiny ? styles.metricFull : isTablet ? styles.flexOne : styles.metricHalf,
              ]}
            >
              <View style={styles.metricTop}>
                <Text style={styles.metricLabel}>Hadir Penimbangan</Text>
                <View
                  style={[styles.metricIconBox, { backgroundColor: COLORS.emeraldSoft }]}
                >
                  <Ionicons
                    name="checkmark-done"
                    size={18}
                    color={COLORS.emerald}
                  />
                </View>
              </View>
              <View style={styles.metricValRow}>
                <Text style={styles.metricValue}>
                  {summary.hadir} <Text style={styles.metricUnit}>Anak</Text>
                </Text>
                <View style={styles.partisipasiPill}>
                  <Text style={styles.partisipasiText}>
                    {summary.partisipasi}% Partisipasi
                  </Text>
                </View>
              </View>
              <Text style={styles.metricSub}>
                Tingkat kehadiran sasaran balita
              </Text>
            </View>

            <View
              style={[
                styles.metricCard,
                isTablet ? styles.flexOne : styles.metricFull,
              ]}
            >
              <View style={styles.metricTop}>
                <Text style={styles.metricLabel}>Tidak Hadir</Text>
                <View
                  style={[styles.metricIconBox, { backgroundColor: COLORS.warningSoft }]}
                >
                  <Ionicons
                    name="alert-circle-outline"
                    size={18}
                    color={COLORS.warning}
                  />
                </View>
              </View>
              <Text style={styles.metricValue}>
                {summary.tidakHadir} <Text style={styles.metricUnit}>Balita</Text>
              </Text>
              <Text style={styles.metricSub}>
                {summary.tidakHadir} balita absen penimbangan periode ini
              </Text>
            </View>
          </View>

          {/* Split Section: Data Pengukuran + Status Laporan Panel */}
          <View style={[styles.splitSection, isTablet && styles.splitSectionRow]}>
            <View style={isTablet ? styles.splitLeft : undefined}>
              <DataTableFilter
                headerTitle="Data Pengukuran & Antropometri"
                headerBadgeText={`Total ${rekapRows.length} Baris`}
                searchValue={searchQuery}
                onSearchChange={setSearchQuery}
                searchPlaceholder="Cari nama balita pada rekap..."
                columns={TABLE_COLUMNS}
                data={rekapRows}
                keyExtractor={(item) => item.id}
                renderMobileCard={renderMobileCard}
                renderTableRow={renderTableRow}
                emptyTitle="Belum ada data untuk filter terpilih"
                emptyDescription="Data hasil pengukuran dan antropometri balita dari banjar & periode terpilih akan muncul di sini."
                emptyIcon="file-search-outline"
                footerEntityLabel="data balita"
              />
            </View>

            {/* Right Panel: Status Laporan & Ekspor */}
            <View style={[styles.rightPanel, isTablet && styles.splitRight]}>
              <View style={styles.statusCard}>
                <View style={styles.statusHeader}>
                  <Text style={styles.statusCardTitle}>
                    Status Laporan Bulanan
                  </Text>
                  <View
                    style={[
                      styles.reportBadge,
                      reportStatus === 'Final' || reportStatus === 'Tervalidasi'
                        ? styles.reportBadgeOk
                        : styles.reportBadgeDraft,
                    ]}
                  >
                    <Text
                      style={[
                        styles.reportBadgeText,
                        reportStatus === 'Final' ||
                        reportStatus === 'Tervalidasi'
                          ? styles.reportBadgeTextOk
                          : styles.reportBadgeTextDraft,
                      ]}
                    >
                      {reportStatus}
                    </Text>
                  </View>
                </View>

                <View style={styles.statusNoteBox}>
                  <Ionicons
                    name="information-circle-outline"
                    size={18}
                    color={COLORS.primary}
                  />
                  <Text style={styles.statusNoteText}>
                    {canActOnReport
                      ? `Rekap periode ${
                          appliedFilter.bulan === 'ALL'
                            ? 'Semua Bulan'
                            : appliedFilter.bulan
                        } ${appliedFilter.tahun} siap divalidasi dan diekspor oleh Bidan Desa.`
                      : 'Laporan belum dapat divalidasi karena belum ada data tercatat pada filter terpilih.'}
                  </Text>
                </View>

                <View style={styles.panelBtnStack}>
                  <TouchableOpacity
                    style={[
                      styles.validateBtn,
                      !canActOnReport && styles.btnDisabled,
                    ]}
                    disabled={!canActOnReport}
                    onPress={() => handleValidateReport('Tervalidasi')}
                    activeOpacity={0.85}
                  >
                    <Ionicons
                      name="checkmark-circle-outline"
                      size={18}
                      color="#FFFFFF"
                    />
                    <Text style={styles.validateBtnText}>Validasi Rekap</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[
                      styles.secondaryPanelBtn,
                      !canActOnReport && styles.btnDisabled,
                    ]}
                    disabled={!canActOnReport}
                    onPress={() => handleValidateReport('Final')}
                    activeOpacity={0.85}
                  >
                    <Ionicons
                      name="lock-closed-outline"
                      size={17}
                      color={COLORS.primary}
                    />
                    <Text style={styles.secondaryPanelBtnText}>
                      Simpan sebagai Final
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[
                      styles.secondaryPanelBtn,
                      (!canActOnReport || isExporting) && styles.btnDisabled,
                    ]}
                    disabled={isExporting}
                    onPress={handleOpenExportModal}
                    activeOpacity={0.85}
                  >
                    {exportingType === 'excel' ||
                    exportingType === 'pdf' ||
                    exportingType === 'print_pdf' ? (
                      <ActivityIndicator size="small" color={COLORS.primary} />
                    ) : (
                      <Ionicons
                        name="share-social-outline"
                        size={17}
                        color={COLORS.primary}
                      />
                    )}
                    <Text style={styles.secondaryPanelBtnText}>
                      {exportingType === 'excel'
                        ? 'Menyiapkan File Excel...'
                        : exportingType === 'pdf'
                        ? 'Menyiapkan Laporan PDF...'
                        : exportingType === 'print_pdf'
                        ? 'Membuka Pratinjau PDF...'
                        : 'Ekspor / Bagikan Laporan'}
                    </Text>
                  </TouchableOpacity>
                </View>

                {/* Integrasi e-PPGBM */}
                <View style={styles.eppgbmBox}>
                  <View style={styles.eppgbmTop}>
                    <MaterialCommunityIcons
                      name="swap-horizontal-bold"
                      size={18}
                      color={COLORS.primary}
                    />
                    <View style={styles.flexOne}>
                      <Text style={styles.eppgbmTitle}>Integrasi e-PPGBM</Text>
                      <Text style={styles.eppgbmDesc}>
                        Data ini digunakan untuk input ke sistem e-PPGBM
                        Kemenkes RI setelah divalidasi Bidan Desa.
                      </Text>
                    </View>
                  </View>

                  <TouchableOpacity
                    style={[
                      styles.eppgbmBtn,
                      (!canActOnReport || isExporting) && styles.btnDisabled,
                    ]}
                    disabled={isExporting}
                    onPress={() => handleRunExport('eppgbm')}
                    activeOpacity={0.85}
                  >
                    {exportingType === 'eppgbm' ? (
                      <ActivityIndicator size="small" color={COLORS.primary} />
                    ) : (
                      <MaterialCommunityIcons
                        name="microsoft-excel"
                        size={17}
                        color={COLORS.primary}
                      />
                    )}
                    <Text style={styles.eppgbmBtnText}>
                      {exportingType === 'eppgbm'
                        ? 'Menyiapkan Excel e-PPGBM...'
                        : 'Bagikan Format e-PPGBM'}
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>

              <View style={styles.whoCard}>
                <View style={styles.whoIconCircle}>
                  <Ionicons
                    name="shield-checkmark"
                    size={18}
                    color={COLORS.primary}
                  />
                </View>
                <View style={styles.flexOne}>
                  <Text style={styles.whoTitle}>
                    Panduan Standar WHO & Kemenkes
                  </Text>
                  <Text style={styles.whoDesc}>
                    Z-Score dihitung otomatis setelah data antropometri dimuat.
                  </Text>
                </View>
              </View>
            </View>
          </View>
        </View>
      </ScrollView>

      <BidanNavBar activeTab="Rekap" />

      {/* Export Format Options Modal */}
      <Modal
        visible={exportModalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setExportModalOpen(false)}
      >
        <Pressable
          style={styles.modalBackdrop}
          onPress={() => setExportModalOpen(false)}
        >
          <Pressable style={styles.exportModalCard} onPress={() => {}}>
            <View style={styles.exportModalHeader}>
              <View style={styles.flexOne}>
                <Text style={styles.modalTitle}>Ekspor / Bagikan Laporan</Text>
                <Text style={styles.exportModalSub}>
                  Periode:{' '}
                  {appliedFilter.bulan === 'ALL'
                    ? 'Semua Bulan'
                    : appliedFilter.bulan}{' '}
                  {appliedFilter.tahun} • {rekapRows.length} data balita
                </Text>
              </View>
              <TouchableOpacity
                onPress={() => setExportModalOpen(false)}
                style={styles.exportCloseBtn}
                accessibilityLabel="Tutup pilihan ekspor"
              >
                <Ionicons name="close" size={20} color={COLORS.textMuted} />
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              style={styles.exportOptionCard}
              onPress={() => handleRunExport('excel')}
              activeOpacity={0.85}
            >
              <View
                style={[
                  styles.exportIconCircle,
                  { backgroundColor: COLORS.emeraldSoft },
                ]}
              >
                <MaterialCommunityIcons
                  name="file-excel-outline"
                  size={24}
                  color={COLORS.emerald}
                />
              </View>
              <View style={styles.flexOne}>
                <Text style={styles.exportOptionTitle}>
                  Excel Lengkap (.xlsx)
                </Text>
                <Text style={styles.exportOptionDesc}>
                  3 sheet otomatis: Ringkasan, Data Pengukuran lengkap, dan
                  daftar Balita Perlu Perhatian.
                </Text>
              </View>
              <Ionicons
                name="chevron-forward"
                size={18}
                color={COLORS.textMuted}
              />
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.exportOptionCard}
              onPress={() => handleRunExport('pdf')}
              activeOpacity={0.85}
            >
              <View
                style={[
                  styles.exportIconCircle,
                  { backgroundColor: '#FEE2E2' },
                ]}
              >
                <MaterialCommunityIcons
                  name="file-pdf-box"
                  size={24}
                  color="#DC2626"
                />
              </View>
              <View style={styles.flexOne}>
                <Text style={styles.exportOptionTitle}>
                  Bagikan Laporan Resmi PDF (.pdf)
                </Text>
                <Text style={styles.exportOptionDesc}>
                  Format A4 Landscape dengan kop Poskesdes Sesandan &amp; tanda
                  tangan Bidan Desa, siap kirim via WhatsApp / Email.
                </Text>
              </View>
              <Ionicons
                name="chevron-forward"
                size={18}
                color={COLORS.textMuted}
              />
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.exportOptionCard}
              onPress={() => handleRunExport('print_pdf')}
              activeOpacity={0.85}
            >
              <View
                style={[
                  styles.exportIconCircle,
                  { backgroundColor: COLORS.blueSoft },
                ]}
              >
                <Ionicons
                  name="print-outline"
                  size={22}
                  color={COLORS.primary}
                />
              </View>
              <View style={styles.flexOne}>
                <Text style={styles.exportOptionTitle}>
                  Cetak / Simpan PDF ke HP
                </Text>
                <Text style={styles.exportOptionDesc}>
                  Buka pratinjau tabel PDF langsung di dialog cetak HP dan pilih
                  Save as PDF tanpa perlu lewat WhatsApp.
                </Text>
              </View>
              <Ionicons
                name="chevron-forward"
                size={18}
                color={COLORS.textMuted}
              />
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.exportCancelBtn}
              onPress={() => setExportModalOpen(false)}
              activeOpacity={0.8}
            >
              <Text style={styles.exportCancelText}>Batal</Text>
            </TouchableOpacity>
          </Pressable>
        </Pressable>
      </Modal>

      {/* Picker Modal */}
      <Modal
        visible={Boolean(pickerModal)}
        transparent
        animationType="fade"
        onRequestClose={() => setPickerModal(null)}
      >
        <Pressable
          style={styles.modalBackdrop}
          onPress={() => setPickerModal(null)}
        >
          <Pressable style={styles.modalCard} onPress={() => {}}>
            <Text style={styles.modalTitle}>
              {pickerModal?.title || 'Pilih'}
            </Text>
            <ScrollView style={styles.modalList}>
              {(pickerModal?.options || []).map((opt) => {
                const active = pickerModal?.value === opt.value;
                return (
                  <TouchableOpacity
                    key={opt.value}
                    style={[
                      styles.modalOption,
                      active && styles.modalOptionActive,
                    ]}
                    onPress={() => {
                      pickerModal?.onSelect?.(opt.value);
                      setPickerModal(null);
                    }}
                  >
                    <Text
                      style={[
                        styles.modalOptionText,
                        active && styles.modalOptionTextActive,
                      ]}
                    >
                      {opt.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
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
    gap: 16,
  },
  titleCard: {
    backgroundColor: COLORS.background,
    borderRadius: 14,
    padding: 18,
    gap: 12,
    ...CARD_SHADOW,
  },
  pageTitle: {
    fontSize: 21,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  pageSubtitle: {
    fontSize: 13,
    lineHeight: 19,
    color: COLORS.textSecondary,
    marginTop: 4,
  },
  authorityBadge: {
    alignSelf: 'flex-start',
    backgroundColor: COLORS.slateSoft,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  authorityLabel: {
    fontSize: 11,
    color: COLORS.textSecondary,
  },
  authorityValue: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  filterCard: {
    backgroundColor: COLORS.background,
    borderRadius: 14,
    padding: 16,
    gap: 12,
    ...CARD_SHADOW,
  },
  filterFieldsRow: {
    gap: 10,
  },
  filterFieldsTablet: {
    flexDirection: 'row',
    alignItems: 'flex-end',
  },
  filterField: {
    gap: 5,
  },
  filterFieldLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  selectBox: {
    height: 46,
    backgroundColor: COLORS.cardTint,
    borderRadius: 10,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
  },
  selectText: {
    flex: 1,
    fontSize: 14,
    color: COLORS.textPrimary,
  },
  filterActionsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  applyFilterBtn: {
    flex: 1,
    height: 44,
    backgroundColor: COLORS.primary,
    borderRadius: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  applyFilterText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  resetFilterIconBtn: {
    width: 44,
    height: 44,
    borderRadius: 10,
    backgroundColor: COLORS.blueSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  metricsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  metricCard: {
    backgroundColor: COLORS.background,
    borderRadius: 12,
    padding: 14,
    gap: 6,
    borderBottomWidth: 3,
    borderBottomColor: COLORS.blueSoft,
    ...CARD_SHADOW,
  },
  metricFull: { width: '100%' },
  metricHalf: { width: '48%', flexGrow: 1 },
  metricTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
  },
  metricLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textSecondary,
    flexShrink: 1,
  },
  metricIconBox: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  metricValRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
  },
  metricValue: {
    fontSize: 22,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  metricUnit: {
    fontSize: 13,
    fontWeight: '400',
    color: COLORS.textSecondary,
  },
  partisipasiPill: {
    backgroundColor: COLORS.slateSoft,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 9999,
  },
  partisipasiText: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  metricSub: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  splitSection: {
    gap: 16,
  },
  splitSectionRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  splitLeft: {
    flex: 1.7,
  },
  splitRight: {
    flex: 1,
  },
  rekapCard: {
    backgroundColor: COLORS.background,
    borderRadius: 12,
    padding: 14,
    gap: 10,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
  },
  rekapCardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  rowNumBadge: {
    width: 28,
    height: 28,
    borderRadius: 9999,
    backgroundColor: COLORS.mintSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowNumText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.primary,
  },
  rekapName: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  rekapMeta: {
    fontSize: 12,
    color: COLORS.textMuted,
  },
  giziBadge: {
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 9999,
  },
  giziBadgeNormal: {
    backgroundColor: COLORS.emeraldSoft,
  },
  giziBadgeWarn: {
    backgroundColor: COLORS.warningSoft,
  },
  giziBadgeMuted: {
    backgroundColor: COLORS.slateSoft,
  },
  giziBadgeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  giziBadgeTextNormal: {
    color: COLORS.emerald,
  },
  giziBadgeTextWarn: {
    color: COLORS.warning,
  },
  giziBadgeTextMuted: {
    color: COLORS.textSecondary,
  },
  metricsChipsRow: {
    flexDirection: 'row',
    gap: 6,
  },
  metricChip: {
    flex: 1,
    backgroundColor: COLORS.surfacePage,
    borderRadius: 8,
    paddingVertical: 6,
    paddingHorizontal: 6,
    alignItems: 'center',
  },
  metricChipLabel: {
    fontSize: 10,
    color: COLORS.textMuted,
  },
  metricChipVal: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginTop: 1,
  },
  tableRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.borderSubtle,
    minHeight: 48,
  },
  tableCell: {
    paddingHorizontal: 8,
    paddingVertical: 8,
    justifyContent: 'center',
  },
  alignCenter: {
    alignItems: 'center',
  },
  tableNameText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  tableText: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  rightPanel: {
    gap: 12,
  },
  statusCard: {
    backgroundColor: COLORS.background,
    borderRadius: 14,
    padding: 18,
    gap: 14,
    ...CARD_SHADOW,
  },
  statusHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  statusCardTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.textPrimary,
    flexShrink: 1,
  },
  reportBadge: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 9999,
  },
  reportBadgeDraft: {
    backgroundColor: COLORS.blueSoft,
  },
  reportBadgeOk: {
    backgroundColor: COLORS.emeraldSoft,
  },
  reportBadgeText: {
    fontSize: 12,
    fontWeight: '700',
  },
  reportBadgeTextDraft: {
    color: COLORS.textSecondary,
  },
  reportBadgeTextOk: {
    color: COLORS.emerald,
  },
  statusNoteBox: {
    backgroundColor: COLORS.slateSoft,
    borderRadius: 12,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  statusNoteText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 19,
    color: COLORS.textSecondary,
  },
  panelBtnStack: {
    gap: 8,
  },
  validateBtn: {
    height: 46,
    backgroundColor: COLORS.primary,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  validateBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  secondaryPanelBtn: {
    height: 46,
    backgroundColor: COLORS.cardTint,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
  },
  secondaryPanelBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.primary,
  },
  btnDisabled: {
    opacity: 0.45,
  },
  eppgbmBox: {
    backgroundColor: COLORS.blueSoft,
    borderRadius: 12,
    padding: 14,
    gap: 10,
  },
  eppgbmTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  eppgbmTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.primary,
  },
  eppgbmDesc: {
    fontSize: 12,
    lineHeight: 17,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  eppgbmBtn: {
    height: 40,
    backgroundColor: 'rgba(255, 255, 255, 0.75)',
    borderRadius: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  eppgbmBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.primary,
  },
  whoCard: {
    backgroundColor: COLORS.background,
    borderRadius: 12,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    ...CARD_SHADOW,
  },
  whoIconCircle: {
    width: 38,
    height: 38,
    borderRadius: 9999,
    backgroundColor: COLORS.mintSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  whoTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  whoDesc: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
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
    maxHeight: '70%',
    gap: 12,
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  modalList: {
    maxHeight: 280,
  },
  modalOption: {
    padding: 12,
    borderRadius: 10,
    backgroundColor: COLORS.surfacePage,
    marginBottom: 8,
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
  exportModalCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 18,
    gap: 12,
  },
  exportModalHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 10,
  },
  exportModalSub: {
    fontSize: 12,
    color: COLORS.textMuted,
    marginTop: 2,
  },
  exportCloseBtn: {
    width: 30,
    height: 30,
    borderRadius: 9999,
    backgroundColor: COLORS.surfacePage,
    alignItems: 'center',
    justifyContent: 'center',
  },
  exportOptionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 13,
    borderRadius: 14,
    backgroundColor: COLORS.surfacePage,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
  },
  exportIconCircle: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  exportOptionTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  exportOptionDesc: {
    fontSize: 12,
    lineHeight: 17,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  exportCancelBtn: {
    height: 42,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.slateSoft,
    marginTop: 2,
  },
  exportCancelText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
});

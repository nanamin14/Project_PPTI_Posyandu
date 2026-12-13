import React, { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import {
  POSYANDU_KADER,
  formatTanggalIndonesia,
  hitungUmurBulan,
  usePosyandu,
} from '../context/PosyanduContext';

const COLORS = {
  background: '#FFFFFF',
  surfacePage: '#F7F9FA',
  slateSoft: '#F1F5F9',
  primary: '#006768',
  primaryDark: '#1D686A',
  mintLight: '#E6F4F1',
  mintBadge: '#C4E6E0',
  cyanSoft: 'rgba(169, 239, 240, 0.4)',
  cyanBox: '#A9EFF0',
  cyanText: '#256E70',
  emerald: '#10B981',
  emeraldSoft: '#ECFDF5',
  textPrimary: '#121C2A',
  textSecondary: '#3D4949',
  textMuted: '#6D7979',
  danger: '#BA1A1A',
  dangerBright: '#EF4444',
  dangerSoft: '#FEF2F2',
  dangerCircle: '#FFDAD6',
  borderSubtle: '#E2ECEA',
};

const IMUNISASI_VITAMIN_OPTIONS = [
  'Vitamin A Biru (6-11 bln)',
  'Vitamin A Merah (12-59 bln)',
  'Imunisasi Lengkap',
  'Polio / DPT',
  'Campak Rubella',
  'PMT Pemulihan',
];

function sanitizeDecimalInput(text) {
  const normalized = text.replace(',', '.').replace(/[^0-9.]/g, '');
  const parts = normalized.split('.');
  if (parts.length <= 2) return normalized;
  return `${parts[0]}.${parts.slice(1).join('')}`;
}

export default function PencatatanKunjungan({ navigation, route }) {
  const { width } = useWindowDimensions();
  const isNarrow = width < 350;
  const isTablet = width >= 720;
  const { balitaList, tambahKunjungan } = usePosyandu();
  const initialBalita = route?.params?.balita || null;

  const [searchQuery, setSearchQuery] = useState(
    initialBalita ? initialBalita.nama_balita : ''
  );
  const [selectedBalita, setSelectedBalita] = useState(initialBalita);
  const [statusHadir, setStatusHadir] = useState(1); // 1 = Hadir, 0 = Tidak Hadir

  const [beratBadan, setBeratBadan] = useState('');
  const [tinggiBadan, setTinggiBadan] = useState('');
  const [lingkarKepala, setLingkarKepala] = useState('');
  const [lingkarLengan, setLingkarLengan] = useState('');
  const [selectedImunisasi, setSelectedImunisasi] = useState([]);
  const [catatan, setCatatan] = useState('');
  const [rujukMeja5, setRujukMeja5] = useState(false);

  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (route?.params?.balita) {
      setSelectedBalita(route.params.balita);
      setSearchQuery(route.params.balita.nama_balita);
      setErrors({});
    }
  }, [route?.params?.balita]);

  const tanggalHariIni = useMemo(() => formatTanggalIndonesia(new Date()), []);

  const matchedBalita = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return balitaList;
    return balitaList.filter(
      (b) =>
        b.nama_balita.toLowerCase().includes(q) ||
        b.nama_orang_tua.toLowerCase().includes(q)
    );
  }, [balitaList, searchQuery]);

  const umurBalita = selectedBalita
    ? hitungUmurBulan(selectedBalita.tanggal_lahir)
    : null;

  const activeStep = selectedBalita ? 2 : 1;

  const clearError = (field) => {
    if (errors[field]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
  };

  const toggleImunisasi = (label) => {
    setSelectedImunisasi((prev) =>
      prev.includes(label) ? prev.filter((item) => item !== label) : [...prev, label]
    );
  };

  const validate = () => {
    const nextErrors = {};

    if (!selectedBalita) {
      nextErrors.balita = 'Pilih balita terlebih dahulu pada Langkah 1.';
    }

    if (statusHadir === 1) {
      const bb = Number(beratBadan);
      const tb = Number(tinggiBadan);
      const lk = lingkarKepala ? Number(lingkarKepala) : null;
      const lila = lingkarLengan ? Number(lingkarLengan) : null;

      if (!beratBadan.trim() || !Number.isFinite(bb) || bb <= 0 || bb > 40) {
        nextErrors.beratBadan =
          'Berat badan wajib diisi dengan nilai valid (0.5 - 40 kg).';
      }

      if (!tinggiBadan.trim() || !Number.isFinite(tb) || tb <= 25 || tb > 140) {
        nextErrors.tinggiBadan =
          'Tinggi badan wajib diisi untuk grafik stunting';
      }

      if (lk !== null && (!Number.isFinite(lk) || lk < 20 || lk > 65)) {
        nextErrors.lingkarKepala = 'Lingkar kepala tidak valid (20 - 65 cm).';
      }

      if (lila !== null && (!Number.isFinite(lila) || lila < 6 || lila > 30)) {
        nextErrors.lingkarLengan = 'Lingkar lengan tidak valid (6 - 30 cm).';
      }
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSimpan = () => {
    if (!validate()) return;

    const saved = tambahKunjungan({
      balita: selectedBalita,
      hadir: statusHadir,
      berat_badan: beratBadan,
      tinggi_badan: tinggiBadan,
      lingkar_kepala: lingkarKepala,
      lingkar_lengan: lingkarLengan,
      imunisasi_vitamin: selectedImunisasi,
      catatan,
      rujuk_meja_5: rujukMeja5,
    });

    Alert.alert(
      'Kunjungan Tersimpan',
      statusHadir === 1
        ? `Data kunjungan ${saved.nama_balita} (BB ${saved.berat_badan} kg, TB ${saved.tinggi_badan} cm) berhasil dicatat.`
        : `Status ketidakhadiran ${saved.nama_balita} berhasil dicatat.`,
      [
        ...(statusHadir === 1
          ? [
              {
                text: 'Lihat Grafik KMS',
                onPress: () =>
                  navigation.replace('GrafikKMS', { balita: selectedBalita }),
              },
            ]
          : []),
        {
          text: 'Kembali ke Beranda',
          onPress: () => navigation.navigate('Beranda'),
        },
      ]
    );
  };

  const errorKeys = Object.keys(errors);

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right', 'bottom']}>
      <StatusBar style="dark" backgroundColor={COLORS.background} />

      {/* Header (Figma node 21:537) */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => navigation.goBack()}
            activeOpacity={0.75}
            accessibilityLabel="Kembali"
          >
            <Ionicons name="arrow-back" size={22} color={COLORS.textPrimary} />
          </TouchableOpacity>
          <View>
            <Text style={styles.headerTitle}>Catat Kunjungan</Text>
            <Text style={styles.headerSubtitle}>
              {POSYANDU_KADER.poskesdes}
            </Text>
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

      <KeyboardAvoidingView
        style={styles.flexOne}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 12}
      >
        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={[
            styles.scrollContent,
            isTablet && styles.scrollContentTablet,
          ]}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <View style={[styles.contentInner, isTablet && styles.tabletInner]}>
          {/* Step Progress Card (Figma node 1:1113) */}
          <View style={styles.card}>
            <View style={styles.stepHeaderRow}>
              <Text style={styles.stepHeaderLeft}>Proses Input Data</Text>
              <Text style={styles.stepHeaderRight}>
                Langkah {activeStep} dari 2
              </Text>
            </View>

            <View style={[styles.stepPillsRow, isNarrow && styles.wrapRow]}>
              <View
                style={[
                  styles.stepPill,
                  activeStep === 1
                    ? styles.stepPillActive
                    : styles.stepPillDone,
                ]}
              >
                <View style={styles.stepCircle}>
                  <Ionicons name="checkmark" size={14} color="#FFFFFF" />
                </View>
                <View style={styles.flexOne}>
                  <Text style={styles.stepLabelSmall}>Langkah 1</Text>
                  <Text style={styles.stepLabelTitle}>Kehadiran</Text>
                </View>
              </View>

              <View
                style={[
                  styles.stepPill,
                  activeStep === 2
                    ? styles.stepPillActive
                    : styles.stepPillDone,
                ]}
              >
                <View style={styles.stepCircle}>
                  <MaterialCommunityIcons
                    name="ruler"
                    size={14}
                    color="#FFFFFF"
                  />
                </View>
                <View style={styles.flexOne}>
                  <Text
                    style={[
                      styles.stepLabelSmall,
                      activeStep === 2 && styles.stepTextActive,
                    ]}
                  >
                    Langkah 2
                  </Text>
                  <Text
                    style={[
                      styles.stepLabelTitle,
                      activeStep === 2 && styles.stepTextActive,
                    ]}
                  >
                    Pengukuran
                  </Text>
                </View>
              </View>
            </View>
          </View>

          {/* Validation Banner (Figma node 1:1139) */}
          {errorKeys.length > 0 && (
            <View style={styles.errorBanner}>
              <View style={styles.errorBannerIconCircle}>
                <Ionicons
                  name="warning-outline"
                  size={18}
                  color={COLORS.danger}
                />
              </View>
              <View style={styles.flexOne}>
                <Text style={styles.errorBannerTitle}>
                  Ada {errorKeys.length} isian yang belum sesuai
                </Text>
                <Text style={styles.errorBannerBody}>
                  Periksa kembali data antropometri atau pilihan balita yang
                  ditandai merah di bawah.
                </Text>
              </View>
            </View>
          )}

          {/* Card Langkah 1: Kehadiran (Figma node 1:1151) */}
          <View style={styles.sectionCard}>
            <View style={styles.sectionHeaderRow}>
              <View style={styles.sectionAccentBar} />
              <Text style={styles.sectionTitle}>Langkah 1: Kehadiran</Text>
            </View>

            {/* Cari Balita */}
            <View style={styles.fieldBlock}>
              <Text style={styles.fieldLabel}>
                Cari Balita <Text style={styles.requiredMark}>*</Text>
              </Text>
              <View
                style={[
                  styles.searchWrapper,
                  errors.balita && styles.inputWrapperError,
                ]}
              >
                <Ionicons
                  name="search"
                  size={18}
                  color={COLORS.textMuted}
                  style={styles.searchIcon}
                />
                <TextInput
                  style={styles.searchInput}
                  placeholder="Cari nama balita atau orang tua..."
                  placeholderTextColor={COLORS.textMuted}
                  value={searchQuery}
                  onChangeText={(text) => {
                    setSearchQuery(text);
                    if (
                      selectedBalita &&
                      text.trim() !== selectedBalita.nama_balita
                    ) {
                      setSelectedBalita(null);
                    }
                    clearError('balita');
                  }}
                />
                {searchQuery.length > 0 && (
                  <TouchableOpacity
                    onPress={() => {
                      setSearchQuery('');
                      setSelectedBalita(null);
                    }}
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  >
                    <Ionicons
                      name="close-circle"
                      size={18}
                      color={COLORS.textMuted}
                    />
                  </TouchableOpacity>
                )}
              </View>

              {selectedBalita ? (
                <View style={styles.selectedBalitaCard}>
                  <View style={styles.selectedBalitaInfo}>
                    <Text style={styles.selectedBalitaName}>
                      {selectedBalita.nama_balita}
                    </Text>
                    <Text style={styles.selectedBalitaMeta}>
                      Orang tua: {selectedBalita.nama_orang_tua} •{' '}
                      {selectedBalita.jenis_kelamin === 'L'
                        ? 'Laki-laki'
                        : 'Perempuan'}
                    </Text>
                  </View>
                  <TouchableOpacity
                    style={styles.changeBalitaBtn}
                    onPress={() => {
                      setSelectedBalita(null);
                      setSearchQuery('');
                    }}
                  >
                    <Text style={styles.changeBalitaText}>Ganti</Text>
                  </TouchableOpacity>
                </View>
              ) : matchedBalita.length === 0 ? (
                <View style={styles.notFoundBox}>
                  <Ionicons
                    name="person-remove-outline"
                    size={20}
                    color={COLORS.textSecondary}
                    style={{ marginTop: 2 }}
                  />
                  <View style={styles.flexOne}>
                    <Text style={styles.notFoundTitle}>
                      Balita tidak ditemukan
                    </Text>
                    <Text style={styles.notFoundDesc}>
                      Pastikan ejaan benar atau daftarkan di Meja 1 Poskesdes.
                    </Text>
                    <TouchableOpacity
                      style={styles.quickRegisterLink}
                      onPress={() => navigation.navigate('FormDaftar')}
                    >
                      <Ionicons
                        name="person-add-outline"
                        size={14}
                        color={COLORS.primary}
                      />
                      <Text style={styles.quickRegisterText}>
                        Daftarkan Balita Baru
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>
              ) : (
                <View style={styles.suggestionList}>
                  {matchedBalita.slice(0, 4).map((item) => (
                    <TouchableOpacity
                      key={item.id_balita}
                      style={styles.suggestionItem}
                      onPress={() => {
                        setSelectedBalita(item);
                        setSearchQuery(item.nama_balita);
                        clearError('balita');
                      }}
                      activeOpacity={0.75}
                    >
                      <View style={styles.flexOne}>
                        <Text style={styles.suggestionName}>
                          {item.nama_balita}
                        </Text>
                        <Text style={styles.suggestionSub}>
                          {hitungUmurBulan(item.tanggal_lahir)} bln • Ortu:{' '}
                          {item.nama_orang_tua}
                        </Text>
                      </View>
                      <Ionicons
                        name="chevron-forward"
                        size={16}
                        color={COLORS.primary}
                      />
                    </TouchableOpacity>
                  ))}
                </View>
              )}

              {errors.balita ? (
                <Text style={styles.fieldErrorText}>{errors.balita}</Text>
              ) : null}
            </View>

            {/* Tanggal Kunjungan */}
            <View style={styles.fieldBlock}>
              <Text style={styles.fieldLabel}>Tanggal Kunjungan</Text>
              <View style={styles.autoDateBox}>
                <View style={styles.autoDateLeft}>
                  <Ionicons
                    name="calendar-outline"
                    size={18}
                    color={COLORS.primary}
                  />
                  <View style={styles.flexOne}>
                    <Text style={styles.autoDateTitle}>
                      Hari Ini (Sesuai Jadwal Buka)
                    </Text>
                    <Text style={styles.autoDateSub}>{tanggalHariIni}</Text>
                  </View>
                </View>
                <View style={styles.autoPill}>
                  <Text style={styles.autoPillText}>Otomatis</Text>
                </View>
              </View>
            </View>

            {/* Status Kehadiran */}
            <View style={styles.fieldBlock}>
              <Text style={styles.fieldLabel}>Status Kehadiran</Text>
              <View style={styles.radioGroup}>
                <TouchableOpacity
                  style={[
                    styles.radioButton,
                    statusHadir === 1 && styles.radioButtonActive,
                  ]}
                  onPress={() => setStatusHadir(1)}
                  activeOpacity={0.85}
                >
                  <Ionicons
                    name="checkmark-circle-outline"
                    size={18}
                    color={statusHadir === 1 ? '#FFFFFF' : COLORS.textSecondary}
                  />
                  <Text
                    style={[
                      styles.radioButtonText,
                      statusHadir === 1 && styles.radioButtonTextActive,
                    ]}
                  >
                    Hadir
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    styles.radioButton,
                    statusHadir === 0 && styles.radioButtonActive,
                  ]}
                  onPress={() => {
                    setStatusHadir(0);
                    setErrors((prev) =>
                      prev.balita ? { balita: prev.balita } : {}
                    );
                  }}
                  activeOpacity={0.85}
                >
                  <Ionicons
                    name="close-circle-outline"
                    size={18}
                    color={statusHadir === 0 ? '#FFFFFF' : COLORS.textSecondary}
                  />
                  <Text
                    style={[
                      styles.radioButtonText,
                      statusHadir === 0 && styles.radioButtonTextActive,
                    ]}
                  >
                    Tidak Hadir
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>

          {/* Card Langkah 2: Pengukuran Fisik (Figma node 1:1196) */}
          <View style={styles.sectionCard}>
            <View style={styles.step2HeaderRow}>
              <View style={styles.step2TitleWrap}>
                <View style={styles.sectionAccentBar} />
                <Text style={styles.sectionTitle}>
                  Langkah 2: Pengukuran Fisik
                </Text>
              </View>

              <View
                style={[
                  styles.statusBadge,
                  statusHadir === 1
                    ? styles.statusBadgeHadir
                    : styles.statusBadgeAbsent,
                ]}
              >
                <Ionicons
                  name={statusHadir === 1 ? 'checkmark' : 'remove-circle-outline'}
                  size={12}
                  color={
                    statusHadir === 1 ? COLORS.emerald : COLORS.textSecondary
                  }
                />
                <Text
                  style={[
                    styles.statusBadgeText,
                    statusHadir === 1
                      ? styles.statusBadgeTextHadir
                      : styles.statusBadgeTextAbsent,
                  ]}
                >
                  {statusHadir === 1 ? 'Hadir' : 'Tidak Hadir'}
                </Text>
              </View>
            </View>

            {/* Banner Umur Balita (Figma node 1:1206) */}
            <View style={styles.ageBanner}>
              <View style={styles.ageBannerLeft}>
                <View style={styles.ageIconBox}>
                  <MaterialCommunityIcons
                    name="calendar-clock"
                    size={18}
                    color={COLORS.cyanText}
                  />
                </View>
                <View style={styles.flexOne}>
                  <Text style={styles.ageBannerTitle}>
                    Umur: {umurBalita !== null ? `${umurBalita} bulan` : '- bulan'}
                  </Text>
                  <Text style={styles.ageBannerSub}>
                    Dihitung dari tanggal lahir balita
                  </Text>
                </View>
              </View>
              <Ionicons
                name="calculator-outline"
                size={18}
                color={COLORS.cyanText}
              />
            </View>

            {statusHadir === 1 ? (
              <View style={styles.inputsStack}>
                {/* Berat Badan */}
                <View style={styles.fieldBlock}>
                  <View style={styles.labelRow}>
                    <Text
                      style={[
                        styles.fieldLabel,
                        errors.beratBadan && styles.labelError,
                      ]}
                    >
                      Berat Badan <Text style={styles.requiredMark}>*</Text>
                    </Text>
                    {errors.beratBadan ? (
                      <Text style={styles.requiredTag}>Wajib Diisi</Text>
                    ) : null}
                  </View>
                  <View
                    style={[
                      styles.metricInputBox,
                      errors.beratBadan && styles.metricInputBoxError,
                    ]}
                  >
                    <TextInput
                      style={styles.metricInput}
                      placeholder="0.0"
                      placeholderTextColor={
                        errors.beratBadan
                          ? 'rgba(186, 26, 26, 0.5)'
                          : COLORS.textMuted
                      }
                      value={beratBadan}
                      onChangeText={(val) => {
                        setBeratBadan(sanitizeDecimalInput(val));
                        clearError('beratBadan');
                      }}
                      keyboardType="decimal-pad"
                    />
                    <View
                      style={[
                        styles.unitPill,
                        errors.beratBadan && styles.unitPillError,
                      ]}
                    >
                      <Text
                        style={[
                          styles.unitPillText,
                          errors.beratBadan && styles.unitPillTextError,
                        ]}
                      >
                        kg
                      </Text>
                    </View>
                  </View>
                  {errors.beratBadan ? (
                    <Text style={styles.fieldErrorText}>{errors.beratBadan}</Text>
                  ) : null}
                </View>

                {/* Tinggi / Panjang Badan */}
                <View style={styles.fieldBlock}>
                  <View style={styles.labelRow}>
                    <Text
                      style={[
                        styles.fieldLabel,
                        errors.tinggiBadan && styles.labelError,
                      ]}
                    >
                      Tinggi / Panjang Badan{' '}
                      <Text style={styles.requiredMark}>*</Text>
                    </Text>
                    {errors.tinggiBadan ? (
                      <Text style={styles.requiredTag}>Wajib Diisi</Text>
                    ) : null}
                  </View>
                  <View
                    style={[
                      styles.metricInputBox,
                      errors.tinggiBadan && styles.metricInputBoxError,
                    ]}
                  >
                    <TextInput
                      style={styles.metricInput}
                      placeholder="0.0"
                      placeholderTextColor={
                        errors.tinggiBadan
                          ? 'rgba(186, 26, 26, 0.5)'
                          : COLORS.textMuted
                      }
                      value={tinggiBadan}
                      onChangeText={(val) => {
                        setTinggiBadan(sanitizeDecimalInput(val));
                        clearError('tinggiBadan');
                      }}
                      keyboardType="decimal-pad"
                    />
                    {errors.tinggiBadan ? (
                      <Ionicons
                        name="alert-circle"
                        size={18}
                        color={COLORS.dangerBright}
                        style={{ marginRight: 6 }}
                      />
                    ) : null}
                    <View
                      style={[
                        styles.unitPill,
                        errors.tinggiBadan && styles.unitPillError,
                      ]}
                    >
                      <Text
                        style={[
                          styles.unitPillText,
                          errors.tinggiBadan && styles.unitPillTextError,
                        ]}
                      >
                        cm
                      </Text>
                    </View>
                  </View>
                  {errors.tinggiBadan ? (
                    <View style={styles.errorHelperRow}>
                      <Ionicons
                        name="alert"
                        size={13}
                        color={COLORS.dangerBright}
                      />
                      <Text style={styles.fieldErrorText}>
                        {errors.tinggiBadan}
                      </Text>
                    </View>
                  ) : null}
                </View>

                {/* Lingkar Kepala */}
                <View style={styles.fieldBlock}>
                  <Text style={styles.fieldLabel}>Lingkar Kepala</Text>
                  <View
                    style={[
                      styles.metricInputBox,
                      errors.lingkarKepala && styles.metricInputBoxError,
                    ]}
                  >
                    <TextInput
                      style={styles.metricInput}
                      placeholder="0.0"
                      placeholderTextColor={COLORS.textMuted}
                      value={lingkarKepala}
                      onChangeText={(val) => {
                        setLingkarKepala(sanitizeDecimalInput(val));
                        clearError('lingkarKepala');
                      }}
                      keyboardType="decimal-pad"
                    />
                    <View style={styles.unitPill}>
                      <Text style={styles.unitPillText}>cm</Text>
                    </View>
                  </View>
                  {errors.lingkarKepala ? (
                    <Text style={styles.fieldErrorText}>
                      {errors.lingkarKepala}
                    </Text>
                  ) : null}
                </View>

                {/* Lingkar Lengan (LiLA) */}
                <View style={styles.fieldBlock}>
                  <Text style={styles.fieldLabel}>Lingkar Lengan (LiLA)</Text>
                  <View
                    style={[
                      styles.metricInputBox,
                      errors.lingkarLengan && styles.metricInputBoxError,
                    ]}
                  >
                    <TextInput
                      style={styles.metricInput}
                      placeholder="0.0"
                      placeholderTextColor={COLORS.textMuted}
                      value={lingkarLengan}
                      onChangeText={(val) => {
                        setLingkarLengan(sanitizeDecimalInput(val));
                        clearError('lingkarLengan');
                      }}
                      keyboardType="decimal-pad"
                    />
                    <View style={styles.unitPill}>
                      <Text style={styles.unitPillText}>cm</Text>
                    </View>
                  </View>
                  {errors.lingkarLengan ? (
                    <Text style={styles.fieldErrorText}>
                      {errors.lingkarLengan}
                    </Text>
                  ) : null}
                </View>

                {/* Status Imunisasi & Vitamin */}
                <View style={styles.fieldBlock}>
                  <Text style={styles.fieldLabel}>
                    Status Imunisasi / Vitamin
                  </Text>
                  <Text style={styles.helperSmall}>
                    Pilih layanan yang diterima balita pada kunjungan ini (opsional)
                  </Text>
                  <View style={styles.chipsWrap}>
                    {IMUNISASI_VITAMIN_OPTIONS.map((opt) => {
                      const active = selectedImunisasi.includes(opt);
                      return (
                        <TouchableOpacity
                          key={opt}
                          style={[
                            styles.chipButton,
                            active && styles.chipButtonActive,
                          ]}
                          onPress={() => toggleImunisasi(opt)}
                          activeOpacity={0.8}
                        >
                          <Ionicons
                            name={
                              active ? 'checkmark-circle' : 'add-circle-outline'
                            }
                            size={15}
                            color={active ? '#FFFFFF' : COLORS.primary}
                          />
                          <Text
                            style={[
                              styles.chipText,
                              active && styles.chipTextActive,
                            ]}
                          >
                            {opt}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </View>

                {/* Catatan & Rujukan Meja 5 */}
                <View style={styles.fieldBlock}>
                  <Text style={styles.fieldLabel}>Catatan Kunjungan</Text>
                  <TextInput
                    style={styles.textArea}
                    placeholder="Tulis catatan perkembangan, keluhan, atau anjuran untuk orang tua..."
                    placeholderTextColor={COLORS.textMuted}
                    value={catatan}
                    onChangeText={setCatatan}
                    multiline
                    numberOfLines={3}
                    textAlignVertical="top"
                  />
                </View>

                <View style={styles.rujukanRow}>
                  <View style={styles.flexOne}>
                    <Text style={styles.rujukanTitle}>
                      Tandai Rujukan Meja 5
                    </Text>
                    <Text style={styles.rujukanSub}>
                      Aktifkan jika balita perlu konsultasi bidan/petugas kesehatan
                    </Text>
                  </View>
                  <Switch
                    value={rujukMeja5}
                    onValueChange={setRujukMeja5}
                    trackColor={{ false: '#CBD5E1', true: COLORS.mintBadge }}
                    thumbColor={rujukMeja5 ? COLORS.primary : '#F8FAFC'}
                  />
                </View>
              </View>
            ) : (
              <View style={styles.inputsStack}>
                <View style={styles.absentNoticeBox}>
                  <Ionicons
                    name="information-circle-outline"
                    size={18}
                    color={COLORS.primary}
                  />
                  <Text style={styles.absentNoticeText}>
                    Pengukuran fisik dilewati karena status balita Tidak Hadir.
                    Anda tetap dapat menambahkan catatan alasan ketidakhadiran.
                  </Text>
                </View>

                <View style={styles.fieldBlock}>
                  <Text style={styles.fieldLabel}>Catatan Ketidakhadiran</Text>
                  <TextInput
                    style={styles.textArea}
                    placeholder="Mis. sedang sakit, bepergian, atau izin tidak hadir..."
                    placeholderTextColor={COLORS.textMuted}
                    value={catatan}
                    onChangeText={setCatatan}
                    multiline
                    numberOfLines={3}
                    textAlignVertical="top"
                  />
                </View>
              </View>
            )}
          </View>

          {/* Bottom Action Buttons (Figma node 1:1282) */}
          <View style={styles.bottomActions}>
            <TouchableOpacity
              style={styles.saveButton}
              onPress={handleSimpan}
              activeOpacity={0.85}
            >
              <Ionicons name="save-outline" size={18} color="#FFFFFF" />
              <Text style={styles.saveButtonText}>Simpan Kunjungan</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.cancelButton}
              onPress={() => navigation.goBack()}
              activeOpacity={0.75}
            >
              <Text style={styles.cancelButtonText}>Batal</Text>
            </TouchableOpacity>
          </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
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
    height: 60,
    paddingHorizontal: 16,
    backgroundColor: COLORS.background,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.borderSubtle,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: -6,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    lineHeight: 24,
    color: COLORS.textPrimary,
  },
  headerSubtitle: {
    fontSize: 13,
    fontWeight: '500',
    lineHeight: 18,
    color: COLORS.textSecondary,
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
    paddingBottom: 48,
  },
  scrollContentTablet: {
    alignItems: 'center',
  },
  contentInner: {
    width: '100%',
    gap: 16,
  },
  tabletInner: {
    maxWidth: 680,
  },
  wrapRow: {
    flexWrap: 'wrap',
  },
  card: {
    backgroundColor: COLORS.background,
    borderRadius: 12,
    padding: 16,
    gap: 12,
    ...CARD_SHADOW,
  },
  stepHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  stepHeaderLeft: {
    fontSize: 13,
    fontWeight: '500',
    color: COLORS.textSecondary,
  },
  stepHeaderRight: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.primary,
  },
  stepPillsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  stepPill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 10,
    borderRadius: 8,
  },
  stepPillDone: {
    backgroundColor: COLORS.mintLight,
  },
  stepPillActive: {
    backgroundColor: COLORS.mintBadge,
  },
  stepCircle: {
    width: 24,
    height: 24,
    borderRadius: 9999,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepLabelSmall: {
    fontSize: 12,
    fontWeight: '500',
    color: COLORS.textSecondary,
  },
  stepLabelTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  stepTextActive: {
    color: COLORS.primary,
    fontWeight: '700',
  },
  errorBanner: {
    backgroundColor: COLORS.dangerSoft,
    borderRadius: 12,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    ...CARD_SHADOW,
  },
  errorBannerIconCircle: {
    width: 32,
    height: 32,
    borderRadius: 9999,
    backgroundColor: COLORS.dangerCircle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  errorBannerTitle: {
    fontSize: 16,
    fontWeight: '600',
    lineHeight: 22,
    color: COLORS.danger,
  },
  errorBannerBody: {
    fontSize: 13,
    fontWeight: '500',
    lineHeight: 18,
    color: COLORS.danger,
    marginTop: 2,
  },
  sectionCard: {
    backgroundColor: COLORS.background,
    borderRadius: 12,
    padding: 20,
    gap: 16,
    ...CARD_SHADOW,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingBottom: 2,
  },
  sectionAccentBar: {
    width: 8,
    height: 20,
    borderRadius: 9999,
    backgroundColor: COLORS.primary,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    lineHeight: 24,
    color: COLORS.textPrimary,
    flexShrink: 1,
  },
  fieldBlock: {
    gap: 6,
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  fieldLabel: {
    fontSize: 16,
    fontWeight: '600',
    lineHeight: 22,
    color: COLORS.textPrimary,
  },
  labelError: {
    color: COLORS.danger,
  },
  requiredMark: {
    color: COLORS.danger,
  },
  requiredTag: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.danger,
  },
  searchWrapper: {
    height: 48,
    backgroundColor: COLORS.surfacePage,
    borderRadius: 12,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E5ECF0',
  },
  inputWrapperError: {
    backgroundColor: COLORS.dangerSoft,
    borderColor: COLORS.dangerBright,
    borderWidth: 1.5,
  },
  searchIcon: {
    marginRight: 10,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    color: COLORS.textPrimary,
    paddingVertical: 0,
  },
  suggestionList: {
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
    backgroundColor: '#FFFFFF',
    overflow: 'hidden',
  },
  suggestionItem: {
    paddingHorizontal: 14,
    paddingVertical: 11,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.borderSubtle,
  },
  suggestionName: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  suggestionSub: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  selectedBalitaCard: {
    backgroundColor: COLORS.mintLight,
    borderRadius: 12,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  selectedBalitaInfo: {
    flex: 1,
  },
  selectedBalitaName: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.primary,
  },
  selectedBalitaMeta: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  changeBalitaBtn: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  changeBalitaText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.primary,
  },
  notFoundBox: {
    backgroundColor: COLORS.slateSoft,
    borderRadius: 12,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  notFoundTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  notFoundDesc: {
    fontSize: 13,
    lineHeight: 18,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  quickRegisterLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 8,
  },
  quickRegisterText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.primary,
  },
  autoDateBox: {
    backgroundColor: COLORS.slateSoft,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  autoDateLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  autoDateTitle: {
    fontSize: 15,
    fontWeight: '500',
    color: COLORS.textPrimary,
  },
  autoDateSub: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 1,
  },
  autoPill: {
    backgroundColor: COLORS.mintLight,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 9999,
  },
  autoPillText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.primary,
  },
  radioGroup: {
    backgroundColor: COLORS.slateSoft,
    borderRadius: 12,
    padding: 4,
    flexDirection: 'row',
    gap: 6,
  },
  radioButton: {
    flex: 1,
    height: 48,
    borderRadius: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  radioButtonActive: {
    backgroundColor: COLORS.primary,
    ...CARD_SHADOW,
  },
  radioButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  radioButtonTextActive: {
    color: '#FFFFFF',
  },
  step2HeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  step2TitleWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 9999,
  },
  statusBadgeHadir: {
    backgroundColor: COLORS.emeraldSoft,
  },
  statusBadgeAbsent: {
    backgroundColor: COLORS.slateSoft,
  },
  statusBadgeText: {
    fontSize: 13,
    fontWeight: '600',
  },
  statusBadgeTextHadir: {
    color: COLORS.emerald,
  },
  statusBadgeTextAbsent: {
    color: COLORS.textSecondary,
  },
  ageBanner: {
    backgroundColor: COLORS.cyanSoft,
    borderRadius: 12,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  ageBannerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  ageIconBox: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: COLORS.cyanBox,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ageBannerTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.cyanText,
  },
  ageBannerSub: {
    fontSize: 12,
    fontWeight: '500',
    color: 'rgba(37, 110, 112, 0.85)',
  },
  inputsStack: {
    gap: 16,
  },
  metricInputBox: {
    height: 48,
    backgroundColor: COLORS.surfacePage,
    borderRadius: 12,
    paddingLeft: 16,
    paddingRight: 8,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E5ECF0',
  },
  metricInputBoxError: {
    backgroundColor: COLORS.dangerSoft,
    borderColor: COLORS.dangerBright,
    borderWidth: 2,
  },
  metricInput: {
    flex: 1,
    fontSize: 16,
    color: COLORS.textPrimary,
    paddingVertical: 0,
  },
  unitPill: {
    backgroundColor: COLORS.mintBadge,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 8,
  },
  unitPillError: {
    backgroundColor: COLORS.dangerBright,
  },
  unitPillText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  unitPillTextError: {
    color: '#FFFFFF',
  },
  errorHelperRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  fieldErrorText: {
    fontSize: 13,
    fontWeight: '500',
    color: COLORS.dangerBright,
    lineHeight: 18,
  },
  helperSmall: {
    fontSize: 12,
    color: COLORS.textMuted,
  },
  chipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    paddingTop: 2,
  },
  chipButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 9999,
    backgroundColor: COLORS.mintLight,
  },
  chipButtonActive: {
    backgroundColor: COLORS.primary,
  },
  chipText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.primaryDark,
  },
  chipTextActive: {
    color: '#FFFFFF',
  },
  textArea: {
    minHeight: 88,
    backgroundColor: COLORS.surfacePage,
    borderRadius: 12,
    padding: 14,
    fontSize: 15,
    color: COLORS.textPrimary,
    borderWidth: 1,
    borderColor: '#E5ECF0',
  },
  rujukanRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: COLORS.surfacePage,
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: '#E5ECF0',
  },
  rujukanTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  rujukanSub: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  absentNoticeBox: {
    backgroundColor: COLORS.mintLight,
    borderRadius: 12,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  absentNoticeText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 18,
    color: COLORS.primaryDark,
  },
  bottomActions: {
    gap: 8,
  },
  saveButton: {
    height: 56,
    backgroundColor: COLORS.primary,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    ...Platform.select({
      ios: {
        shadowColor: '#000000',
        shadowOffset: { width: 0, height: 3 },
        shadowOpacity: 0.12,
        shadowRadius: 6,
      },
      android: {
        elevation: 3,
      },
      default: {},
    }),
  },
  saveButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  cancelButton: {
    height: 48,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.primaryDark,
  },
});

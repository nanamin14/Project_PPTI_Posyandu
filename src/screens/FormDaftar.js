import React, { useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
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
import {
  POSYANDU_KADER,
  parseTanggalInput,
  usePosyandu,
} from '../context/PosyanduContext';

const COLORS = {
  background: '#FFFFFF',
  surfacePage: '#F7F9FA',
  inputBg: '#F8F9FF',
  lockedBg: 'rgba(208, 219, 237, 0.4)',
  primary: '#006768',
  primaryDark: '#1D686A',
  mintLight: '#E6F4F1',
  mintSoft: 'rgba(230, 244, 241, 0.6)',
  mintIconBg: 'rgba(0, 103, 104, 0.1)',
  textPrimary: '#121C2A',
  textSecondary: '#3D4949',
  textMuted: '#525F5D',
  placeholder: 'rgba(109, 121, 121, 0.7)',
  danger: '#BA1A1A',
  dangerBorder: '#EF4444',
  dangerSoft: '#FEF2F2',
  borderSubtle: '#E2ECEA',
};

function formatAutoSlashDate(text) {
  const digits = text.replace(/\D/g, '').slice(0, 8);
  if (digits.length <= 2) return digits;
  if (digits.length <= 4) return `${digits.slice(0, 2)}/${digits.slice(2)}`;
  return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`;
}

export default function FormDaftar({ navigation }) {
  const { width } = useWindowDimensions();
  const isNarrow = width < 350;
  const isTablet = width >= 720;
  const { tambahBalita } = usePosyandu();

  const [namaBalita, setNamaBalita] = useState('');
  const [tanggalLahir, setTanggalLahir] = useState('');
  const [jenisKelamin, setJenisKelamin] = useState('');
  const [namaOrtu, setNamaOrtu] = useState('');
  const [errors, setErrors] = useState({});

  const clearFieldError = (field) => {
    if (errors[field]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
  };

  const handleTanggalChange = (value) => {
    clearFieldError('tanggalLahir');
    if (/^\d[\d/]*$/.test(value) || value === '') {
      // Auto-format DD/MM/YYYY saat mengetik angka
      if (value.length < tanggalLahir.length && tanggalLahir.endsWith('/')) {
        setTanggalLahir(value);
      } else {
        setTanggalLahir(formatAutoSlashDate(value));
      }
      return;
    }
    setTanggalLahir(value);
  };

  const validateForm = () => {
    const nextErrors = {};
    const namaTrimmed = namaBalita.trim();
    const ortuTrimmed = namaOrtu.trim();

    if (!namaTrimmed) {
      nextErrors.namaBalita = 'Nama lengkap balita wajib diisi.';
    } else if (namaTrimmed.length < 2) {
      nextErrors.namaBalita = 'Nama balita minimal 2 karakter.';
    }

    const parsedDate = parseTanggalInput(tanggalLahir);
    if (!parsedDate.valid) {
      nextErrors.tanggalLahir = parsedDate.error;
    }

    if (!jenisKelamin) {
      nextErrors.jenisKelamin = 'Pilih jenis kelamin balita (L atau P).';
    }

    if (!ortuTrimmed) {
      nextErrors.namaOrtu = 'Nama orang tua / wali wajib diisi.';
    } else if (ortuTrimmed.length < 2) {
      nextErrors.namaOrtu = 'Nama orang tua minimal 2 karakter.';
    }

    setErrors(nextErrors);
    return {
      isValid: Object.keys(nextErrors).length === 0,
      normalizedDate: parsedDate.normalizedDate,
    };
  };

  const handleSimpan = () => {
    const { isValid, normalizedDate } = validateForm();
    if (!isValid) return;

    const balitaBaru = tambahBalita({
      nama_balita: namaBalita.trim(),
      tanggal_lahir: normalizedDate,
      jenis_kelamin: jenisKelamin,
      nama_orang_tua: namaOrtu.trim(),
    });

    Alert.alert(
      'Pendaftaran Berhasil',
      `${balitaBaru.nama_balita} berhasil didaftarkan di ${POSYANDU_KADER.nama_posyandu}.`,
      [
        {
          text: 'Catat Kunjungan',
          onPress: () =>
            navigation.replace('PencatatanKunjungan', { balita: balitaBaru }),
        },
        {
          text: 'Ke Data Balita',
          onPress: () => navigation.navigate('DataBalita'),
        },
      ]
    );
  };

  const errorCount = Object.keys(errors).length;

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right', 'bottom']}>
      <StatusBar style="dark" backgroundColor={COLORS.surfacePage} />

      {/* Header (Figma node 1:961) */}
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
          <Text style={styles.headerTitle} numberOfLines={1}>
            Form Pendaftaran Balita Baru
          </Text>
        </View>

        <TouchableOpacity
          style={styles.avatarButton}
          onPress={() => navigation.navigate('ProfilScreen')}
          activeOpacity={0.8}
          accessibilityLabel="Akun Kader"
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
          {/* Meja Badge (Figma node 1:859) */}
          <View style={styles.badgeRow}>
            <View style={styles.mejaBadge}>
              <MaterialCommunityIcons
                name="account-check-outline"
                size={16}
                color={COLORS.primary}
              />
              <Text style={styles.mejaBadgeText}>Meja 1: Pendaftaran</Text>
            </View>
          </View>

          {/* Banner Petunjuk Singkat (Figma node 1:868) */}
          <View style={styles.infoBanner}>
            <View style={styles.infoIconCircle}>
              <Ionicons
                name="information-circle"
                size={20}
                color={COLORS.primary}
              />
            </View>
            <Text style={styles.infoBannerText}>
              Lengkapi data identitas dasar balita untuk memulai pemantauan
              tumbuh kembang KMS.
            </Text>
          </View>

          {errorCount > 0 && (
            <View style={styles.summaryErrorCard}>
              <View style={styles.summaryErrorIcon}>
                <Ionicons name="warning" size={18} color={COLORS.danger} />
              </View>
              <View style={styles.flexOne}>
                <Text style={styles.summaryErrorTitle}>
                  Ada {errorCount} isian yang belum lengkap
                </Text>
                <Text style={styles.summaryErrorDesc}>
                  Lengkapi kolom bertanda merah sebelum menyimpan data balita.
                </Text>
              </View>
            </View>
          )}

          {/* Form Container (Figma node 1:876) */}
          <View style={styles.formCard}>
            {/* Field 1: Nama Balita */}
            <View style={styles.fieldGroup}>
              <Text style={styles.label}>
                Nama Lengkap Balita <Text style={styles.requiredMark}>*</Text>
              </Text>
              <TextInput
                style={[
                  styles.input,
                  errors.namaBalita && styles.inputError,
                ]}
                placeholder="Masukkan nama lengkap balita"
                placeholderTextColor={COLORS.placeholder}
                value={namaBalita}
                onChangeText={(val) => {
                  setNamaBalita(val);
                  clearFieldError('namaBalita');
                }}
                autoCapitalize="words"
                returnKeyType="next"
              />
              {errors.namaBalita ? (
                <Text style={styles.errorText}>{errors.namaBalita}</Text>
              ) : null}
            </View>

            {/* Field 2: Tanggal Lahir */}
            <View style={styles.fieldGroup}>
              <Text style={styles.label}>
                Tanggal Lahir <Text style={styles.requiredMark}>*</Text>
              </Text>
              <View
                style={[
                  styles.inputWithIcon,
                  errors.tanggalLahir && styles.inputError,
                ]}
              >
                <TextInput
                  style={styles.inputInner}
                  placeholder="DD/MM/YYYY (mis. 15/08/2025)"
                  placeholderTextColor={COLORS.placeholder}
                  value={tanggalLahir}
                  onChangeText={handleTanggalChange}
                  keyboardType="number-pad"
                  maxLength={10}
                />
                <Ionicons
                  name="calendar-outline"
                  size={20}
                  color={errors.tanggalLahir ? COLORS.danger : COLORS.primary}
                />
              </View>
              {errors.tanggalLahir ? (
                <Text style={styles.errorText}>{errors.tanggalLahir}</Text>
              ) : (
                <Text style={styles.helperText}>
                  Ketik angka DDMMYYYY, format garis miring otomatis terisi.
                </Text>
              )}
            </View>

            {/* Field 3: Jenis Kelamin */}
            <View style={styles.fieldGroup}>
              <Text style={styles.label}>
                Jenis Kelamin <Text style={styles.requiredMark}>*</Text>
              </Text>
              <View style={[styles.genderRow, isNarrow && styles.genderRowNarrow]}>
                <TouchableOpacity
                  style={[
                    styles.genderButton,
                    jenisKelamin === 'L' && styles.genderButtonActive,
                    errors.jenisKelamin && styles.genderButtonError,
                  ]}
                  onPress={() => {
                    setJenisKelamin('L');
                    clearFieldError('jenisKelamin');
                  }}
                  activeOpacity={0.8}
                >
                  <Ionicons
                    name="male"
                    size={18}
                    color={jenisKelamin === 'L' ? '#FFFFFF' : COLORS.textPrimary}
                  />
                  <Text
                    style={[
                      styles.genderButtonText,
                      jenisKelamin === 'L' && styles.genderButtonTextActive,
                    ]}
                  >
                    Laki-laki (L)
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    styles.genderButton,
                    jenisKelamin === 'P' && styles.genderButtonActive,
                    errors.jenisKelamin && styles.genderButtonError,
                  ]}
                  onPress={() => {
                    setJenisKelamin('P');
                    clearFieldError('jenisKelamin');
                  }}
                  activeOpacity={0.8}
                >
                  <Ionicons
                    name="female"
                    size={18}
                    color={jenisKelamin === 'P' ? '#FFFFFF' : COLORS.textPrimary}
                  />
                  <Text
                    style={[
                      styles.genderButtonText,
                      jenisKelamin === 'P' && styles.genderButtonTextActive,
                    ]}
                  >
                    Perempuan (P)
                  </Text>
                </TouchableOpacity>
              </View>
              {errors.jenisKelamin ? (
                <Text style={styles.errorText}>{errors.jenisKelamin}</Text>
              ) : null}
            </View>

            {/* Field 4: Nama Orang Tua */}
            <View style={styles.fieldGroup}>
              <Text style={styles.label}>
                Nama Orang Tua / Wali <Text style={styles.requiredMark}>*</Text>
              </Text>
              <TextInput
                style={[styles.input, errors.namaOrtu && styles.inputError]}
                placeholder="Masukkan nama ibu atau ayah kandung"
                placeholderTextColor={COLORS.placeholder}
                value={namaOrtu}
                onChangeText={(val) => {
                  setNamaOrtu(val);
                  clearFieldError('namaOrtu');
                }}
                autoCapitalize="words"
                returnKeyType="done"
              />
              {errors.namaOrtu ? (
                <Text style={styles.errorText}>{errors.namaOrtu}</Text>
              ) : null}
            </View>

            {/* Field 5: Posyandu (Read Only / Terkunci) */}
            <View style={styles.fieldGroup}>
              <Text style={styles.label}>Posyandu Terdaftar (Otomatis)</Text>
              <View style={styles.lockedInput}>
                <Text style={styles.lockedInputText} numberOfLines={1}>
                  {POSYANDU_KADER.nama_posyandu}
                </Text>
                <Ionicons
                  name="lock-closed-outline"
                  size={18}
                  color={COLORS.textMuted}
                />
              </View>
              <View style={styles.lockedHelperRow}>
                <Ionicons
                  name="shield-checkmark-outline"
                  size={14}
                  color={COLORS.textMuted}
                />
                <Text style={styles.lockedHelperText}>
                  Terkunci otomatis sesuai lokasi tugas kader saat ini.
                </Text>
              </View>
            </View>

            {/* Visual Divider Accent (Figma node 1:948) */}
            <View style={styles.dividerPill} />

            {/* Tombol Aksi */}
            <View style={styles.actionGroup}>
              <TouchableOpacity
                style={styles.saveButton}
                onPress={handleSimpan}
                activeOpacity={0.85}
              >
                <Ionicons
                  name="checkmark-circle-outline"
                  size={20}
                  color="#FFFFFF"
                />
                <Text style={styles.saveButtonText}>Simpan Data Balita</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.cancelButton}
                onPress={() => navigation.goBack()}
                activeOpacity={0.8}
              >
                <Text style={styles.cancelButtonText}>Batal</Text>
              </TouchableOpacity>
            </View>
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
    backgroundColor: 'rgba(247, 249, 250, 0.95)',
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
    marginRight: 8,
  },
  backButton: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: -8,
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: '600',
    lineHeight: 24,
    color: COLORS.textPrimary,
    flexShrink: 1,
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
    maxWidth: 640,
  },
  genderRowNarrow: {
    flexDirection: 'column',
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  mejaBadge: {
    backgroundColor: COLORS.mintLight,
    borderRadius: 9999,
    paddingHorizontal: 12,
    paddingVertical: 5,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  mejaBadgeText: {
    fontSize: 14,
    fontWeight: '600',
    lineHeight: 20,
    color: COLORS.primary,
  },
  infoBanner: {
    backgroundColor: COLORS.mintLight,
    borderRadius: 12,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    ...CARD_SHADOW,
  },
  infoIconCircle: {
    width: 32,
    height: 32,
    borderRadius: 9999,
    backgroundColor: COLORS.mintIconBg,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  infoBannerText: {
    flex: 1,
    fontSize: 15,
    fontWeight: '400',
    lineHeight: 22,
    color: COLORS.textSecondary,
  },
  summaryErrorCard: {
    backgroundColor: COLORS.dangerSoft,
    borderRadius: 12,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    borderWidth: 1,
    borderColor: '#FECACA',
  },
  summaryErrorIcon: {
    width: 30,
    height: 30,
    borderRadius: 9999,
    backgroundColor: '#FFDAD6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  summaryErrorTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.danger,
  },
  summaryErrorDesc: {
    fontSize: 13,
    lineHeight: 18,
    color: COLORS.danger,
    marginTop: 2,
  },
  formCard: {
    backgroundColor: COLORS.background,
    borderRadius: 12,
    padding: 20,
    gap: 20,
    ...CARD_SHADOW,
  },
  fieldGroup: {
    gap: 6,
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    lineHeight: 22,
    color: COLORS.textPrimary,
  },
  requiredMark: {
    color: COLORS.danger,
  },
  input: {
    height: 48,
    backgroundColor: COLORS.inputBg,
    borderRadius: 12,
    paddingHorizontal: 16,
    fontSize: 16,
    color: COLORS.textPrimary,
    borderWidth: 1,
    borderColor: '#EEF2F7',
  },
  inputWithIcon: {
    height: 48,
    backgroundColor: COLORS.inputBg,
    borderRadius: 12,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderColor: '#EEF2F7',
  },
  inputInner: {
    flex: 1,
    fontSize: 16,
    color: COLORS.textPrimary,
    paddingVertical: 0,
  },
  inputError: {
    backgroundColor: COLORS.dangerSoft,
    borderColor: COLORS.dangerBorder,
    borderWidth: 1.5,
  },
  errorText: {
    fontSize: 13,
    fontWeight: '500',
    color: COLORS.danger,
    lineHeight: 18,
  },
  helperText: {
    fontSize: 12,
    color: COLORS.textMuted,
    lineHeight: 16,
  },
  genderRow: {
    flexDirection: 'row',
    gap: 10,
    paddingTop: 2,
  },
  genderButton: {
    flex: 1,
    minHeight: 56,
    backgroundColor: COLORS.inputBg,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: '#EEF2F7',
    ...CARD_SHADOW,
  },
  genderButtonActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  genderButtonError: {
    borderColor: COLORS.dangerBorder,
  },
  genderButtonText: {
    fontSize: 15,
    fontWeight: '600',
    lineHeight: 20,
    color: COLORS.textPrimary,
    textAlign: 'center',
    flexShrink: 1,
  },
  genderButtonTextActive: {
    color: '#FFFFFF',
  },
  lockedInput: {
    height: 48,
    backgroundColor: COLORS.lockedBg,
    borderRadius: 12,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  lockedInputText: {
    flex: 1,
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  lockedHelperRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 6,
    paddingTop: 2,
  },
  lockedHelperText: {
    flex: 1,
    fontSize: 13,
    fontWeight: '500',
    lineHeight: 18,
    color: COLORS.textMuted,
  },
  dividerPill: {
    height: 4,
    borderRadius: 9999,
    backgroundColor: COLORS.mintLight,
    width: '100%',
  },
  actionGroup: {
    gap: 12,
  },
  saveButton: {
    minHeight: 50,
    backgroundColor: COLORS.primary,
    borderRadius: 12,
    paddingHorizontal: 24,
    paddingVertical: 14,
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
    lineHeight: 22,
    color: '#FFFFFF',
  },
  cancelButton: {
    minHeight: 48,
    backgroundColor: COLORS.mintSoft,
    borderRadius: 12,
    paddingHorizontal: 24,
    paddingVertical: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelButtonText: {
    fontSize: 16,
    fontWeight: '600',
    lineHeight: 22,
    color: COLORS.primaryDark,
  },
});

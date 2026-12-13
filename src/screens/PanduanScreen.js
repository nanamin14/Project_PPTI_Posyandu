import React, { useState } from 'react';
import {
  Platform,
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

const COLORS = {
  background: '#FFFFFF',
  surfacePage: '#F7F9FA',
  primary: '#006768',
  primaryDark: '#1D686A',
  mintLight: '#E6F4F1',
  mintSoft: '#D5EDE8',
  blueLight: '#EFF4FF',
  textPrimary: '#121C2A',
  textSecondary: '#3D4949',
  textMuted: '#6D7979',
  borderSubtle: '#E2ECEA',
};

const ALUR_KADER_STEPS = [
  {
    step: 1,
    title: 'Login sebagai Kader Posyandu',
    icon: 'login',
    desc: 'Pilih peran "Masuk sebagai Kader" di halaman Login, masukkan username & kata sandi (atau tekan tombol cepat "Demo Kader"). Sesi tersimpan otomatis agar tidak perlu login ulang.',
    tip: 'Akun demo: kader_sesandankaja • Sandi: sesandan123',
  },
  {
    step: 2,
    title: 'Daftarkan Balita Baru (Meja 1)',
    icon: 'account-plus-outline',
    desc: 'Tekan "Daftarkan Balita" di Beranda atau "Daftarkan Balita Baru" di tab Balita. Isi Nama Balita, Tanggal Lahir (DD/MM/YYYY), Jenis Kelamin, dan Nama Orang Tua, lalu tekan Simpan.',
    tip: 'Lokasi Posyandu terkunci otomatis sesuai unit tugas Kader.',
  },
  {
    step: 3,
    title: 'Catat Kunjungan & Penimbangan',
    icon: 'scale-bathroom',
    desc: 'Tekan tombol bulat (+) Catat di tengah navigasi bawah. Pilih balita dan status Hadir, lalu input Berat Badan (kg), Tinggi Badan (cm), Lingkar Kepala, LiLA, status imunisasi/vitamin, serta catatan.',
    tip: 'Status gizi dihitung otomatis dan langsung masuk ke rekap Bidan.',
  },
  {
    step: 4,
    title: 'Pantau & Baca Grafik KMS',
    icon: 'chart-areaspline',
    desc: 'Buka tab Grafik, pilih nama balita, lalu pilih metrik Berat Badan, Tinggi, atau Lingkar. Ketuk titik pada kurva untuk melihat detail umur, tanggal, angka pengukuran, dan status gizi.',
    tip: 'Pita hijau = Normal, kuning = Waspada, garis merah = Batas BGM (rujuk Meja 5).',
  },
  {
    step: 5,
    title: 'Cek & Filter Data Balita',
    icon: 'baby-face-outline',
    desc: 'Di tab Balita, cari nama balita atau orang tua dan gunakan tombol Filter untuk menyaring jenis kelamin atau kelompok umur. Ketuk kartu balita untuk melihat detail lengkapnya.',
    tip: 'Dari detail balita Anda bisa langsung membuka Grafik KMS atau Catat Kunjungan.',
  },
  {
    step: 6,
    title: 'Keluar Akun (Logout)',
    icon: 'logout',
    desc: 'Buka tab Akun di pojok kanan bawah untuk melihat informasi profil dan unit tugas Anda, lalu tekan tombol "Keluar dari Akun (Logout)" saat selesai bertugas.',
    tip: 'Data yang sudah disimpan tetap aman tersimpan di perangkat.',
  },
];

const ALUR_BIDAN_STEPS = [
  {
    step: 1,
    title: 'Login sebagai Bidan Desa',
    icon: 'stethoscope',
    desc: 'Pilih peran "Masuk sebagai Bidan" pada halaman Login, masukkan kredensial Bidan Desa (atau tekan "Demo Bidan") untuk masuk ke Dashboard Bidan.',
    tip: 'Akun demo: bidan_sesandan • Sandi: sesandan123',
  },
  {
    step: 2,
    title: 'Pantau Dashboard & Peringatan Gizi',
    icon: 'view-dashboard-outline',
    desc: 'Lihat ringkasan Total Posyandu, Kader, Balita, dan Laporan Bulan Ini. Pantau grafik batang kehadiran tiap banjar serta antrean Laporan Menunggu Validasi secara real-time.',
    tip: 'Gunakan tombol menu (☰) di kiri atas untuk membuka Drawer Navigasi cepat.',
  },
  {
    step: 3,
    title: 'Gunakan Tabel & Filter Responsif',
    icon: 'table-search',
    desc: 'Pada menu Pengguna dan Rekap, gunakan pencarian serta filter Peran, Posyandu, Bulan, atau Tahun. Di layar HP, data otomatis tampil sebagai daftar kartu agar tidak terpotong.',
    tip: 'Ketuk ikon grid/list di sebelah filter untuk beralih antara mode Kartu dan Tabel Horizontal.',
  },
  {
    step: 4,
    title: 'Validasi & Ekspor Rekap Bulanan',
    icon: 'file-chart-outline',
    desc: 'Buka tab Rekap, pilih Posyandu Banjar & periode bulan/tahun, lalu tekan "Terapkan Filter". Periksa tabel antropometri & status gizi (Normal/Waspada/BGM/Stunting), lalu Validasi atau Simpan Final.',
    tip: 'Gunakan "Ekspor / Bagikan Laporan" atau "Bagikan Format e-PPGBM" untuk pelaporan.',
  },
  {
    step: 5,
    title: 'Kelola Akun Kader & Bidan',
    icon: 'account-cog-outline',
    desc: 'Buka tab Pengguna untuk menambah akun Kader/Bidan baru, mengedit data akun, atau mengaktifkan/menonaktifkan akses login pengguna.',
    tip: 'Akun berstatus Nonaktif otomatis ditolak saat mencoba login.',
  },
  {
    step: 6,
    title: 'Keluar Akun (Logout)',
    icon: 'logout',
    desc: 'Buka tab Akun di navigasi bawah (atau ketuk ikon keluar pada Drawer Menu) lalu tekan "Keluar dari Akun (Logout)" untuk menutup sesi dengan aman.',
    tip: 'Anda dapat membuka kembali Panduan Penggunaan kapan saja dari halaman Login maupun Profil.',
  },
];

export default function PanduanScreen({ navigation, route }) {
  const { width } = useWindowDimensions();
  const isTablet = width >= 720;
  const initialTab = route?.params?.initialTab === 'bidan' ? 'bidan' : 'kader';
  const [activeTab, setActiveTab] = useState(initialTab);

  const steps = activeTab === 'bidan' ? ALUR_BIDAN_STEPS : ALUR_KADER_STEPS;

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right', 'bottom']}>
      <StatusBar style="dark" backgroundColor={COLORS.surfacePage} />

      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <TouchableOpacity
            style={styles.backBtn}
            onPress={() => navigation.goBack()}
            activeOpacity={0.75}
            accessibilityLabel="Kembali"
          >
            <Ionicons name="arrow-back" size={22} color={COLORS.textPrimary} />
          </TouchableOpacity>
          <View style={styles.flexOne}>
            <Text style={styles.headerSub}>SIP Posyandu Sesandan</Text>
            <Text style={styles.headerTitle} numberOfLines={1}>
              Panduan Penggunaan
            </Text>
          </View>
        </View>
        <View style={styles.headerBadge}>
          <Ionicons name="book-outline" size={16} color={COLORS.primary} />
        </View>
      </View>

      {/* Switcher 2 Tab Terpisah: Alur Kader & Alur Bidan */}
      <View style={styles.tabBarContainer}>
        <View style={[styles.tabBar, isTablet && styles.tabletWidth]}>
          <TouchableOpacity
            style={[styles.tabBtn, activeTab === 'kader' && styles.tabBtnActive]}
            onPress={() => setActiveTab('kader')}
            activeOpacity={0.85}
          >
            <MaterialCommunityIcons
              name="account-heart-outline"
              size={18}
              color={activeTab === 'kader' ? '#FFFFFF' : COLORS.textSecondary}
            />
            <Text
              style={[
                styles.tabText,
                activeTab === 'kader' && styles.tabTextActive,
              ]}
            >
              Alur Kader
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.tabBtn, activeTab === 'bidan' && styles.tabBtnActive]}
            onPress={() => setActiveTab('bidan')}
            activeOpacity={0.85}
          >
            <MaterialCommunityIcons
              name="stethoscope"
              size={18}
              color={activeTab === 'bidan' ? '#FFFFFF' : COLORS.textSecondary}
            />
            <Text
              style={[
                styles.tabText,
                activeTab === 'bidan' && styles.tabTextActive,
              ]}
            >
              Alur Bidan
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={[
          styles.scrollContent,
          isTablet && styles.scrollContentTablet,
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={[styles.contentInner, isTablet && styles.tabletWidth]}>
          {/* Intro Banner */}
          <View style={styles.introBanner}>
            <View style={styles.introIconCircle}>
              <MaterialCommunityIcons
                name={
                  activeTab === 'bidan'
                    ? 'clipboard-check-outline'
                    : 'baby-carriage'
                }
                size={24}
                color={COLORS.primary}
              />
            </View>
            <View style={styles.flexOne}>
              <Text style={styles.introTitle}>
                {activeTab === 'bidan'
                  ? 'Tutorial Peran Bidan Desa'
                  : 'Tutorial Peran Kader Posyandu'}
              </Text>
              <Text style={styles.introDesc}>
                {activeTab === 'bidan'
                  ? 'Panduan memantau dashboard posyandu, memvalidasi laporan bulanan, memakai filter tabel, dan mengelola akun.'
                  : 'Panduan lengkap pelayanan Meja 1–4 mulai dari pendaftaran balita, pencatatan kunjungan, hingga membaca kurva KMS.'}
              </Text>
            </View>
          </View>

          {/* Step-by-step Cards */}
          {steps.map((item) => (
            <View key={`${activeTab}-${item.step}`} style={styles.stepCard}>
              <View style={styles.stepHeader}>
                <View style={styles.stepNumBadge}>
                  <Text style={styles.stepNumText}>{item.step}</Text>
                </View>
                <Text style={styles.stepTitle}>{item.title}</Text>
                <View style={styles.stepIconBox}>
                  <MaterialCommunityIcons
                    name={item.icon}
                    size={18}
                    color={COLORS.primary}
                  />
                </View>
              </View>

              <Text style={styles.stepDesc}>{item.desc}</Text>

              <View style={styles.tipBox}>
                <Ionicons
                  name="bulb-outline"
                  size={15}
                  color={COLORS.primaryDark}
                />
                <Text style={styles.tipText}>{item.tip}</Text>
              </View>
            </View>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const CARD_SHADOW = Platform.select({
  ios: {
    shadowColor: '#0F8B8D',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.07,
    shadowRadius: 4,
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
    gap: 8,
    flex: 1,
  },
  backBtn: {
    width: 42,
    height: 42,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: -8,
  },
  headerSub: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.primary,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  headerBadge: {
    width: 36,
    height: 36,
    borderRadius: 9999,
    backgroundColor: COLORS.mintLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabBarContainer: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 6,
    alignItems: 'center',
    backgroundColor: COLORS.surfacePage,
  },
  tabBar: {
    width: '100%',
    backgroundColor: COLORS.blueLight,
    borderRadius: 12,
    padding: 5,
    flexDirection: 'row',
    gap: 6,
  },
  tabletWidth: {
    maxWidth: 720,
  },
  tabBtn: {
    flex: 1,
    height: 44,
    borderRadius: 9,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  tabBtnActive: {
    backgroundColor: COLORS.primary,
    ...CARD_SHADOW,
  },
  tabText: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  tabTextActive: {
    color: '#FFFFFF',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 48,
  },
  scrollContentTablet: {
    alignItems: 'center',
  },
  contentInner: {
    width: '100%',
    gap: 14,
  },
  introBanner: {
    backgroundColor: COLORS.mintLight,
    borderRadius: 14,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  introIconCircle: {
    width: 44,
    height: 44,
    borderRadius: 9999,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    ...CARD_SHADOW,
  },
  introTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.primary,
  },
  introDesc: {
    fontSize: 13,
    lineHeight: 19,
    color: COLORS.textSecondary,
    marginTop: 3,
  },
  stepCard: {
    backgroundColor: COLORS.background,
    borderRadius: 14,
    padding: 16,
    gap: 10,
    borderWidth: 1,
    borderColor: '#EEF2F1',
    ...CARD_SHADOW,
  },
  stepHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  stepNumBadge: {
    width: 28,
    height: 28,
    borderRadius: 9999,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepNumText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  stepTitle: {
    flex: 1,
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  stepIconBox: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: COLORS.mintLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepDesc: {
    fontSize: 13.5,
    lineHeight: 20,
    color: COLORS.textSecondary,
  },
  tipBox: {
    backgroundColor: COLORS.surfacePage,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 8,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 6,
  },
  tipText: {
    flex: 1,
    fontSize: 12,
    lineHeight: 17,
    fontWeight: '500',
    color: COLORS.primaryDark,
  },
});

import React from 'react';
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
import BottomNavBar from '../components/BottomNavBar';
import BidanNavBar from '../components/BidanNavBar';
import { POSYANDU_KADER, usePosyandu } from '../context/PosyanduContext';

const COLORS = {
  background: '#FFFFFF',
  surfacePage: '#F7F9FA',
  primary: '#006768',
  primaryDark: '#1D686A',
  mintLight: '#E6F4F1',
  mintSoft: '#D5EDE8',
  emerald: '#10B981',
  emeraldSoft: '#ECFDF5',
  textPrimary: '#121C2A',
  textSecondary: '#3D4949',
  textMuted: '#6D7979',
  danger: '#BA1A1A',
  dangerSoft: '#FEF2F2',
  borderSubtle: '#E2ECEA',
};

export default function ProfilScreen({ navigation }) {
  const {
    currentUser,
    logout,
    balitaList,
    usersList,
    laporanList,
    showConfirm,
    showToast,
  } = usePosyandu();
  const { width } = useWindowDimensions();
  const isTablet = width >= 720;

  const isBidan = currentUser?.role === 'bidan';
  const displayName =
    currentUser?.namaLengkap ||
    (isBidan ? 'Bd. Ni Wayan Sariani, S.Tr.Keb' : 'Ni Made Rado Astuti');
  const displayUsername =
    currentUser?.username || (isBidan ? 'bidan_sesandan' : 'kader_sesandankaja');
  const displayEmail =
    currentUser?.email ||
    (isBidan ? 'bidan@poskesdessesandan.id' : 'rado@poskesdessesandan.id');
  const displayUnit =
    currentUser?.posyandu ||
    (isBidan ? POSYANDU_KADER.poskesdes : POSYANDU_KADER.nama_posyandu);

  const handleLogout = () => {
    showConfirm({
      title: 'Konfirmasi Keluar',
      message: 'Apakah Anda yakin ingin keluar dari akun saat ini?',
      confirmText: 'Ya, Logout',
      cancelText: 'Batal',
      destructive: true,
      icon: 'log-out-outline',
      onConfirm: async () => {
        await logout();
        showToast('Anda telah keluar dari akun.', 'info');
      },
    });
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      <StatusBar style="dark" backgroundColor={COLORS.surfacePage} />

      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <TouchableOpacity
            style={styles.backBtn}
            onPress={() => navigation.goBack()}
            activeOpacity={0.75}
          >
            <Ionicons name="arrow-back" size={20} color={COLORS.textPrimary} />
          </TouchableOpacity>
          <View>
            <Text style={styles.headerSub}>SIP Posyandu Sesandan</Text>
            <Text style={styles.headerTitle}>Profil Akun</Text>
          </View>
        </View>

        <View style={styles.activePill}>
          <View style={styles.emeraldDot} />
          <Text style={styles.activePillText}>Aktif</Text>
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
        <View
          style={[
            styles.contentInner,
            isTablet && styles.contentInnerTablet,
          ]}
        >
          {/* Kartu Profil Utama */}
          <View style={styles.profileHeroCard}>
            <View style={styles.avatarCircle}>
              <MaterialCommunityIcons
                name={isBidan ? 'stethoscope' : 'account-heart-outline'}
                size={34}
                color="#FFFFFF"
              />
            </View>
            <Text style={styles.profileName}>{displayName}</Text>
            <View style={styles.roleChip}>
              <Text style={styles.roleChipText}>
                {isBidan ? 'Bidan Desa • Poskesdes' : 'Kader Posyandu'}
              </Text>
            </View>
            <Text style={styles.profileUnit}>{displayUnit}</Text>
          </View>

          {/* Info Detail Akun */}
          <View style={styles.infoCard}>
            <Text style={styles.sectionTitle}>Informasi Akun</Text>

            <View style={styles.infoRow}>
              <Ionicons
                name="at-outline"
                size={18}
                color={COLORS.primary}
              />
              <View style={styles.flexOne}>
                <Text style={styles.infoLabel}>Username</Text>
                <Text style={styles.infoValue}>{displayUsername}</Text>
              </View>
            </View>

            <View style={styles.divider} />

            <View style={styles.infoRow}>
              <Ionicons
                name="mail-outline"
                size={18}
                color={COLORS.primary}
              />
              <View style={styles.flexOne}>
                <Text style={styles.infoLabel}>Email Terdaftar</Text>
                <Text style={styles.infoValue}>{displayEmail}</Text>
              </View>
            </View>

            <View style={styles.divider} />

            <View style={styles.infoRow}>
              <MaterialCommunityIcons
                name="hospital-building"
                size={18}
                color={COLORS.primary}
              />
              <View style={styles.flexOne}>
                <Text style={styles.infoLabel}>Unit Tugas</Text>
                <Text style={styles.infoValue}>{displayUnit}</Text>
              </View>
            </View>

            {isBidan && (
              <>
                <View style={styles.divider} />
                <View style={styles.infoRow}>
                  <Ionicons
                    name="card-outline"
                    size={18}
                    color={COLORS.primary}
                  />
                  <View style={styles.flexOne}>
                    <Text style={styles.infoLabel}>NIP / STR</Text>
                    <Text style={styles.infoValue}>
                      {currentUser?.nip || '19850312 201001 2 014'}
                    </Text>
                  </View>
                </View>
              </>
            )}
          </View>

          {/* Ringkasan Aktivitas Peran */}
          <View style={styles.statsCard}>
            <Text style={styles.sectionTitle}>Ringkasan Akses Peran</Text>
            <View style={styles.statsRow}>
              <View style={styles.statTile}>
                <Text style={styles.statNumber}>{balitaList.length}</Text>
                <Text style={styles.statLabel}>Balita Terdata</Text>
              </View>
              {isBidan ? (
                <>
                  <View style={styles.statTile}>
                    <Text style={styles.statNumber}>{usersList.length}</Text>
                    <Text style={styles.statLabel}>Akun Sistem</Text>
                  </View>
                  <View style={styles.statTile}>
                    <Text style={styles.statNumber}>{laporanList.length}</Text>
                    <Text style={styles.statLabel}>Laporan Masuk</Text>
                  </View>
                </>
              ) : (
                <View style={styles.statTile}>
                  <Text style={styles.statNumber}>Meja 1 - 4</Text>
                  <Text style={styles.statLabel}>Akses Kader</Text>
                </View>
              )}
            </View>
          </View>

          {/* Tombol Panduan Penggunaan */}
          <TouchableOpacity
            style={styles.guideBtn}
            onPress={() =>
              navigation.navigate('PanduanScreen', {
                initialTab: isBidan ? 'bidan' : 'kader',
              })
            }
            activeOpacity={0.85}
          >
            <View style={styles.guideBtnLeft}>
              <View style={styles.guideIconCircle}>
                <Ionicons
                  name="book-outline"
                  size={18}
                  color={COLORS.primary}
                />
              </View>
              <View style={styles.flexOne}>
                <Text style={styles.guideBtnTitle}>Panduan Penggunaan</Text>
                <Text style={styles.guideBtnSub}>
                  Tutorial langkah demi langkah alur Kader & Bidan
                </Text>
              </View>
            </View>
            <Ionicons
              name="chevron-forward"
              size={18}
              color={COLORS.primary}
            />
          </TouchableOpacity>

          {/* Tombol Logout */}
          <TouchableOpacity
            style={styles.logoutBtn}
            onPress={handleLogout}
            activeOpacity={0.85}
          >
            <Ionicons name="log-out-outline" size={20} color="#FFFFFF" />
            <Text style={styles.logoutBtnText}>Keluar dari Akun (Logout)</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>

      {isBidan ? (
        <BidanNavBar activeTab="Akun" />
      ) : (
        <BottomNavBar activeTab="Akun" />
      )}
    </SafeAreaView>
  );
}

const CARD_SHADOW = Platform.select({
  ios: {
    shadowColor: '#0F8B8D',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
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
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: -6,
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
  activePill: {
    backgroundColor: COLORS.emeraldSoft,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 9999,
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
  activePillText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.emerald,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 136,
  },
  scrollContentTablet: {
    alignItems: 'center',
  },
  contentInner: {
    width: '100%',
    gap: 16,
  },
  contentInnerTablet: {
    maxWidth: 640,
  },
  profileHeroCard: {
    backgroundColor: COLORS.background,
    borderRadius: 16,
    padding: 24,
    alignItems: 'center',
    gap: 8,
    ...CARD_SHADOW,
  },
  avatarCircle: {
    width: 72,
    height: 72,
    borderRadius: 9999,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  profileName: {
    fontSize: 19,
    fontWeight: '700',
    color: COLORS.textPrimary,
    textAlign: 'center',
  },
  roleChip: {
    backgroundColor: COLORS.mintLight,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 9999,
  },
  roleChipText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.primary,
  },
  profileUnit: {
    fontSize: 14,
    color: COLORS.textSecondary,
    textAlign: 'center',
  },
  infoCard: {
    backgroundColor: COLORS.background,
    borderRadius: 14,
    padding: 18,
    gap: 12,
    ...CARD_SHADOW,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginBottom: 2,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  infoLabel: {
    fontSize: 12,
    color: COLORS.textMuted,
  },
  infoValue: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textPrimary,
    marginTop: 1,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: COLORS.borderSubtle,
  },
  statsCard: {
    backgroundColor: COLORS.background,
    borderRadius: 14,
    padding: 18,
    gap: 12,
    ...CARD_SHADOW,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  statTile: {
    flex: 1,
    backgroundColor: COLORS.surfacePage,
    borderRadius: 12,
    padding: 12,
    alignItems: 'center',
    gap: 4,
  },
  statNumber: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.primary,
  },
  statLabel: {
    fontSize: 12,
    color: COLORS.textSecondary,
    textAlign: 'center',
  },
  logoutBtn: {
    height: 50,
    backgroundColor: COLORS.danger,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    ...CARD_SHADOW,
  },
  logoutBtnText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  guideBtn: {
    backgroundColor: COLORS.background,
    borderRadius: 14,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    borderWidth: 1,
    borderColor: COLORS.mintSoft,
    ...CARD_SHADOW,
  },
  guideBtnLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  guideIconCircle: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: COLORS.mintLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  guideBtnTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  guideBtnSub: {
    fontSize: 12,
    color: COLORS.textMuted,
    marginTop: 1,
  },
});

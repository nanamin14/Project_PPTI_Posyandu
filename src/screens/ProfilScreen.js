import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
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
    firebaseUrl,
    cloudSyncStatus,
    cloudSyncError,
    lastSyncedAt,
    saveAndConnectCloud,
    syncNow,
    disconnectCloud,
    showConfirm,
    showToast,
  } = usePosyandu();
  const [cloudUrlInput, setCloudUrlInput] = useState(firebaseUrl || '');
  const [cloudBusy, setCloudBusy] = useState(false);

  useEffect(() => {
    setCloudUrlInput(firebaseUrl || '');
  }, [firebaseUrl]);

  const handleSaveCloudUrl = async () => {
    if (cloudBusy) return;
    setCloudBusy(true);
    try {
      const res = await saveAndConnectCloud(cloudUrlInput);
      if (res.ok) {
        if (res.mode === 'local') {
          showToast('Beralih ke Mode Lokal (penyimpanan perangkat).', 'info');
        } else {
          showToast('Berhasil terhubung & tersinkron ke Firebase Cloud!', 'success');
        }
      } else {
        showToast(res.error || 'Gagal menghubungkan ke Firebase.', 'error');
      }
    } finally {
      setCloudBusy(false);
    }
  };

  const handleSyncNow = async () => {
    if (cloudBusy) return;
    setCloudBusy(true);
    try {
      const res = await syncNow();
      if (res.ok) {
        showToast('Sinkronisasi data cloud berhasil!', 'success');
      } else {
        showToast(res.error || 'Gagal menyinkronkan data.', 'error');
      }
    } finally {
      setCloudBusy(false);
    }
  };

  const handleDisconnectCloud = () => {
    showConfirm({
      title: 'Putuskan Sinkronisasi Cloud?',
      message:
        'Aplikasi akan kembali ke Mode Lokal. Data yang sudah tersimpan di perangkat tidak akan dihapus.',
      confirmText: 'Putuskan',
      cancelText: 'Batal',
      destructive: true,
      icon: 'cloud-offline-outline',
      onConfirm: async () => {
        await disconnectCloud();
        setCloudUrlInput('');
        showToast('Sinkronisasi cloud diputuskan (Mode Lokal aktif).', 'info');
      },
    });
  };

  const syncMeta = (() => {
    if (cloudSyncStatus === 'synced') {
      return {
        label: 'Tersinkron',
        bg: COLORS.emeraldSoft,
        dot: COLORS.emerald,
        text: '#065F46',
      };
    }
    if (cloudSyncStatus === 'syncing') {
      return {
        label: 'Menyinkronkan...',
        bg: '#E6F4F1',
        dot: COLORS.primary,
        text: COLORS.primary,
      };
    }
    if (cloudSyncStatus === 'error') {
      return {
        label: 'Gagal Terhubung',
        bg: COLORS.dangerSoft,
        dot: COLORS.danger,
        text: COLORS.danger,
      };
    }
    return {
      label: 'Mode Lokal / Belum Diatur',
      bg: '#F1F5F9',
      dot: '#64748B',
      text: '#475569',
    };
  })();

  const formattedLastSync = lastSyncedAt
    ? new Date(lastSyncedAt).toLocaleTimeString('id-ID', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      })
    : null;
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

          {/* Kartu Sinkronisasi Cloud (Web & HP) */}
          <View style={styles.cloudCard}>
            <View style={styles.cloudHeaderRow}>
              <View style={styles.cloudTitleWrap}>
                <View style={styles.cloudIconCircle}>
                  <Ionicons
                    name={
                      cloudSyncStatus === 'synced'
                        ? 'cloud-done-outline'
                        : cloudSyncStatus === 'error'
                        ? 'cloud-offline-outline'
                        : 'cloud-upload-outline'
                    }
                    size={18}
                    color={COLORS.primary}
                  />
                </View>
                <View style={styles.flexOne}>
                  <Text style={styles.sectionTitle}>
                    Sinkronisasi Cloud (Web &amp; HP)
                  </Text>
                  <Text style={styles.cloudSub}>
                    Sinkronkan data dua arah via Firebase Realtime Database
                  </Text>
                </View>
              </View>
              <View
                style={[styles.syncStatusPill, { backgroundColor: syncMeta.bg }]}
              >
                <View
                  style={[styles.syncStatusDot, { backgroundColor: syncMeta.dot }]}
                />
                <Text
                  style={[styles.syncStatusText, { color: syncMeta.text }]}
                >
                  {syncMeta.label}
                </Text>
              </View>
            </View>

            <Text style={styles.cloudInputLabel}>
              URL Firebase Realtime Database
            </Text>
            <TextInput
              style={styles.cloudInput}
              placeholder="https://proyek-anda-default-rtdb.asia-southeast1.firebasedatabase.app"
              placeholderTextColor={COLORS.textMuted}
              value={cloudUrlInput}
              onChangeText={setCloudUrlInput}
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="url"
            />

            {cloudSyncError ? (
              <Text style={styles.cloudErrorText}>{cloudSyncError}</Text>
            ) : formattedLastSync && cloudSyncStatus === 'synced' ? (
              <Text style={styles.cloudHintText}>
                Terakhir tersinkron pukul {formattedLastSync} • Sinkron otomatis
                tiap 4 detik
              </Text>
            ) : (
              <Text style={styles.cloudHintText}>
                Tempelkan URL Firebase yang sama di Web &amp; Expo Go agar data
                otomatis sinkron antar perangkat.
              </Text>
            )}

            <View style={styles.cloudBtnRow}>
              <TouchableOpacity
                style={[styles.cloudPrimaryBtn, cloudBusy && styles.btnDisabled]}
                onPress={handleSaveCloudUrl}
                disabled={cloudBusy}
                activeOpacity={0.85}
              >
                {cloudBusy ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <Ionicons name="link-outline" size={16} color="#FFFFFF" />
                )}
                <Text style={styles.cloudPrimaryBtnText}>
                  Simpan &amp; Hubungkan
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.cloudSecondaryBtn,
                  (!firebaseUrl || cloudBusy) && styles.btnDisabled,
                ]}
                onPress={handleSyncNow}
                disabled={!firebaseUrl || cloudBusy}
                activeOpacity={0.85}
              >
                <Ionicons
                  name="sync-outline"
                  size={16}
                  color={COLORS.primary}
                />
                <Text style={styles.cloudSecondaryBtnText}>
                  Sinkronkan Sekarang
                </Text>
              </TouchableOpacity>
            </View>

            {firebaseUrl ? (
              <TouchableOpacity
                style={styles.disconnectLink}
                onPress={handleDisconnectCloud}
                activeOpacity={0.75}
              >
                <Text style={styles.disconnectLinkText}>
                  Putuskan Cloud (Kembali ke Mode Lokal)
                </Text>
              </TouchableOpacity>
            ) : null}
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
  cloudCard: {
    backgroundColor: COLORS.background,
    borderRadius: 16,
    padding: 16,
    gap: 10,
    borderWidth: 1,
    borderColor: COLORS.mintSoft,
    ...CARD_SHADOW,
  },
  cloudHeaderRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 8,
  },
  cloudTitleWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
    minWidth: 180,
  },
  cloudIconCircle: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: COLORS.mintLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cloudSub: {
    fontSize: 11.5,
    color: COLORS.textMuted,
    marginTop: 1,
  },
  syncStatusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  syncStatusDot: {
    width: 7,
    height: 7,
    borderRadius: 999,
  },
  syncStatusText: {
    fontSize: 11,
    fontWeight: '700',
  },
  cloudInputLabel: {
    fontSize: 12.5,
    fontWeight: '700',
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  cloudInput: {
    height: 44,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
    backgroundColor: COLORS.surfacePage,
    paddingHorizontal: 12,
    fontSize: 13,
    color: COLORS.textPrimary,
  },
  cloudHintText: {
    fontSize: 11.5,
    lineHeight: 16,
    color: COLORS.textMuted,
  },
  cloudErrorText: {
    fontSize: 12,
    lineHeight: 17,
    color: COLORS.danger,
    fontWeight: '600',
  },
  cloudBtnRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 2,
  },
  cloudPrimaryBtn: {
    flex: 1,
    minWidth: 145,
    height: 42,
    borderRadius: 10,
    backgroundColor: COLORS.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 12,
  },
  cloudPrimaryBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  cloudSecondaryBtn: {
    flex: 1,
    minWidth: 145,
    height: 42,
    borderRadius: 10,
    backgroundColor: COLORS.mintLight,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 12,
  },
  cloudSecondaryBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.primary,
  },
  btnDisabled: {
    opacity: 0.5,
  },
  disconnectLink: {
    alignSelf: 'center',
    paddingVertical: 4,
  },
  disconnectLinkText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.danger,
  },
});

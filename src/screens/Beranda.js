import React, { useMemo, useState } from 'react';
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
import BottomNavBar from '../components/BottomNavBar';
import RiwayatKunjunganModal from '../components/RiwayatKunjunganModal';
import {
  formatTanggalIndonesia,
  usePosyandu,
} from '../context/PosyanduContext';

const COLORS = {
  background: '#FFFFFF',
  surfaceSubtle: '#F7F9FA',
  primary: '#006768',
  primaryDark: '#1D686A',
  mintLight: '#E6F4F1',
  emerald: '#10B981',
  textPrimary: '#121C2A',
  textSecondary: '#3D4949',
  danger: '#BA1A1A',
  dangerSoft: '#FDECEC',
  warning: '#B45309',
  warningSoft: '#FEF3C7',
  borderSubtle: '#E2ECEA',
  shadowTeal: '#0F8B8D',
};

const TARGET_BALITA_POSYANDU = 24;

const SAMPLE_KUNJUNGAN_HARI_INI = [
  {
    id_kunjungan: 'demo-1',
    id_balita: 1,
    nama_balita: 'Ni Putu Ayumi Lestari',
    nama_orang_tua: 'Ni Luh Sari Dewi',
    jenis_kelamin: 'P',
    umur_bulan: 19,
    hadir: 1,
    waktu_catat: '09:15',
    berat_badan: 9.9,
    tinggi_badan: 78.9,
    lingkar_kepala: 46.0,
    lingkar_lengan: 14.8,
    perlu_perhatian: false,
    catatan: 'Pertumbuhan baik dan sesuai pita hijau KMS.',
  },
  {
    id_kunjungan: 'demo-2',
    id_balita: 2,
    nama_balita: 'I Made Bagus Mahendra',
    nama_orang_tua: 'I Wayan Adi Putra',
    jenis_kelamin: 'L',
    umur_bulan: 12,
    hadir: 1,
    waktu_catat: '09:30',
    berat_badan: 8.3,
    tinggi_badan: 73.0,
    lingkar_kepala: 44.9,
    lingkar_lengan: 13.3,
    perlu_perhatian: true,
    catatan: 'Perlu pemantauan berat badan di Meja 5 dan PMT pemulihan.',
  },
];

const NOTIFIKASI_DUMMY = [
  {
    id: 'n1',
    judul: 'Jadwal Posyandu Hari Ini Aktif',
    deskripsi: 'Pelayanan Meja 1 - Meja 5 di Poskesdes Sesandan sedang berlangsung.',
    waktu: 'Baru saja',
  },
];

export default function Beranda({ navigation, route }) {
  const { width } = useWindowDimensions();
  const isNarrow = width < 360;
  const isTablet = width >= 720;
  const {
    currentUser,
    balitaList,
    kunjunganList: allKunjunganList,
    kunjunganHariIni,
    notifications,
    readNotificationIds,
    unreadNotificationCount,
    markNotificationRead,
    markAllNotificationsRead,
    cloudSyncStatus,
    showToast,
  } = usePosyandu();
  const namaKader =
    currentUser?.namaLengkap || route?.params?.namaLengkap || 'Rado';
  const [showSample, setShowSample] = useState(false);
  const kunjunganList =
    kunjunganHariIni.length > 0
      ? kunjunganHariIni
      : showSample
      ? SAMPLE_KUNJUNGAN_HARI_INI
      : [];
  const [notifModalVisible, setNotifModalVisible] = useState(false);
  const [selectedHistoryTarget, setSelectedHistoryTarget] = useState(null);

  // Kelompokkan Kunjungan Terakhir per balitaId agar setiap balita hanya muncul 1x (pengukuran terbaru)
  const groupedKunjungan = useMemo(() => {
    const byBalita = new Map();
    kunjunganList.forEach((rec) => {
      const key = String(rec.id_balita);
      if (!byBalita.has(key)) {
        const matchedBalita = balitaList.find(
          (b) => String(b.id_balita) === key
        );
        const fullHistory =
          kunjunganHariIni.length > 0
            ? allKunjunganList.filter((k) => String(k.id_balita) === key)
            : kunjunganList.filter((k) => String(k.id_balita) === key);
        byBalita.set(key, {
          latest: rec,
          totalCount: Math.max(fullHistory.length, 1),
          balita: matchedBalita || {
            id_balita: rec.id_balita,
            nama_balita: rec.nama_balita,
            nama_orang_tua: rec.nama_orang_tua,
            jenis_kelamin: rec.jenis_kelamin,
            umur_bulan: rec.umur_bulan,
          },
          history: fullHistory.length > 0 ? fullHistory : [rec],
        });
      }
    });
    return Array.from(byBalita.values());
  }, [kunjunganList, kunjunganHariIni.length, allKunjunganList, balitaList]);

  const tanggalHariIni = useMemo(() => formatTanggalIndonesia(new Date()), []);

  const jumlahHadir = useMemo(
    () => kunjunganList.filter((item) => item.hadir === 1).length,
    [kunjunganList]
  );

  const jumlahPerluPerhatian = useMemo(
    () => kunjunganList.filter((item) => item.perlu_perhatian).length,
    [kunjunganList]
  );

  const rasioKehadiran = Math.min(
    100,
    Math.round((jumlahHadir / TARGET_BALITA_POSYANDU) * 100)
  );
  const rasioPerhatian = Math.min(
    100,
    Math.round((jumlahPerluPerhatian / TARGET_BALITA_POSYANDU) * 100)
  );

  const navigateSafely = (routeNames, fallbackTitle, fallbackMessage, params) => {
    if (navigation && typeof navigation.navigate === 'function') {
      const stateRoutes = navigation.getState?.()?.routeNames || [];
      const matchedRoute = routeNames.find((name) => stateRoutes.includes(name));
      if (matchedRoute) {
        navigation.navigate(matchedRoute, params);
        return;
      }
    }
    showToast(fallbackMessage, 'info', { title: fallbackTitle });
  };

  const handleOpenCatatKunjungan = () => {
    navigation.navigate('PencatatanKunjungan');
  };

  const handleOpenDaftarBalita = () => {
    navigation.navigate('FormDaftar');
  };

  const handleOpenBalitaList = () => {
    navigation.navigate('DataBalita');
  };

  const handleOpenGrafikKMS = (balita = null) => {
    navigation.navigate('GrafikKMS', balita ? { balita } : undefined);
  };

  const handleOpenAkun = () => {
    navigation.navigate('ProfilScreen');
  };

  const handleToggleNotifikasi = () => {
    markAllNotificationsRead();
    setNotifModalVisible(true);
  };

  const handleToggleEmptyDemo = () => {
    setShowSample((prev) => !prev);
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      <StatusBar style="dark" backgroundColor={COLORS.surfaceSubtle} />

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
            <Text style={styles.headerOrgName} numberOfLines={1}>
              Poskesdes Sesandan
            </Text>
            <Text style={styles.headerTitle} numberOfLines={1}>
              Beranda
            </Text>
          </View>
        </View>

        <View style={styles.headerRight}>
          <TouchableOpacity
            style={styles.headerStatusPill}
            onPress={handleOpenAkun}
            activeOpacity={0.75}
            accessibilityLabel="Status sinkronisasi cloud"
          >
            <Ionicons
              name={
                cloudSyncStatus === 'synced'
                  ? 'cloud-done-outline'
                  : cloudSyncStatus === 'error'
                  ? 'cloud-offline-outline'
                  : cloudSyncStatus === 'syncing'
                  ? 'sync-outline'
                  : 'phone-portrait-outline'
              }
              size={14}
              color={
                cloudSyncStatus === 'synced'
                  ? COLORS.emerald
                  : cloudSyncStatus === 'error'
                  ? COLORS.danger
                  : COLORS.primary
              }
            />
            <View
              style={[
                styles.emeraldDot,
                cloudSyncStatus === 'error' && { backgroundColor: COLORS.danger },
                cloudSyncStatus === 'local' && { backgroundColor: '#94A3B8' },
              ]}
            />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.notifButton}
            onPress={handleToggleNotifikasi}
            activeOpacity={0.7}
            accessibilityLabel="Notifikasi"
          >
            <Ionicons
              name="notifications-outline"
              size={22}
              color={COLORS.textPrimary}
            />
            {unreadNotificationCount > 0 && (
              <View style={styles.notifBadgeDot} />
            )}
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.avatarButton}
            onPress={handleOpenAkun}
            activeOpacity={0.8}
            accessibilityLabel="Akun Pengguna"
          >
            <Ionicons name="person-outline" size={16} color="#FFFFFF" />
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
        <View style={[styles.contentInner, isTablet && styles.tabletInner]}>
          <View style={styles.card}>
          <View style={styles.greetingTopRow}>
            <Text style={styles.greetingText}>Halo, {namaKader}!</Text>
            <View style={styles.statusPill}>
              <View style={styles.emeraldDot} />
              <Text style={styles.statusPillText}>Siap Melayani</Text>
            </View>
          </View>

          <View style={styles.dateRow}>
            <MaterialCommunityIcons
              name="calendar-blank-outline"
              size={16}
              color={COLORS.textSecondary}
            />
            <Text style={styles.dateLabel}>
              Tanggal Hari Ini:{' '}
              <Text style={styles.dateValue}>{tanggalHariIni}</Text>
            </Text>
          </View>
        </View>

        <View style={[styles.summaryRow, isNarrow && styles.summaryColumn]}>
          {/* Kartu 1: Balita Hadir */}
          <View style={[styles.card, styles.summaryCard]}>
            <View style={styles.summaryHeader}>
              <Text style={styles.summaryLabel}>Balita Hadir</Text>
              <View style={styles.summaryIconCircle}>
                <MaterialCommunityIcons
                  name="baby-face-outline"
                  size={16}
                  color={COLORS.primary}
                />
              </View>
            </View>
            <Text style={styles.summaryNumberPrimary}>{jumlahHadir}</Text>
            <Text style={styles.summarySubtext}>
              {jumlahHadir} dari {TARGET_BALITA_POSYANDU} target balita
            </Text>
            <View style={styles.progressTrack}>
              <View
                style={[
                  styles.progressFillPrimary,
                  { width: `${rasioKehadiran}%` },
                ]}
              />
            </View>
          </View>

          <View style={[styles.card, styles.summaryCard]}>
            <View style={styles.summaryHeader}>
              <Text style={styles.summaryLabel}>Perlu Perhatian</Text>
              <View style={styles.summaryIconCircle}>
                <MaterialCommunityIcons
                  name="shield-plus-outline"
                  size={16}
                  color={COLORS.primary}
                />
              </View>
            </View>
            <Text style={styles.summaryNumberDark}>{jumlahPerluPerhatian}</Text>
            <Text style={styles.summarySubtext}>
              {jumlahPerluPerhatian} balita BGM / rujukan
            </Text>
            <View style={styles.progressTrack}>
              <View
                style={[
                  styles.progressFillWarning,
                  { width: `${rasioPerhatian}%` },
                ]}
              />
            </View>
          </View>
        </View>

        <View style={styles.actionsSection}>
          <TouchableOpacity
            style={styles.primaryActionButton}
            onPress={handleOpenCatatKunjungan}
            activeOpacity={0.85}
          >
            <View style={styles.primaryActionLeft}>
              <View style={styles.primaryActionIconBox}>
                <MaterialCommunityIcons
                  name="scale-bathroom"
                  size={20}
                  color="#FFFFFF"
                />
              </View>
              <Text style={styles.primaryActionText}>
                Catat Kunjungan Hari Ini
              </Text>
            </View>
            <Ionicons name="arrow-forward" size={18} color="#FFFFFF" />
          </TouchableOpacity>

          <View style={[styles.secondaryActionsRow, isNarrow && styles.secondaryActionsWrap]}>
            <TouchableOpacity
              style={styles.secondaryActionButton}
              onPress={handleOpenDaftarBalita}
              activeOpacity={0.8}
            >
              <Ionicons
                name="person-add-outline"
                size={18}
                color={COLORS.primary}
              />
              <Text style={styles.secondaryActionText}>Daftarkan Balita</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.secondaryActionButton}
              onPress={() => handleOpenGrafikKMS(null)}
              activeOpacity={0.8}
            >
              <MaterialCommunityIcons
                name="chart-line-variant"
                size={18}
                color={COLORS.primary}
              />
              <Text style={styles.secondaryActionText}>Lihat Grafik KMS</Text>
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.sectionBlock}>
          <View style={styles.sectionHeaderRow}>
            <Text style={styles.sectionTitle}>Kunjungan Terakhir</Text>
            {kunjunganHariIni.length > 0 ? (
              <View style={styles.refreshDemoBtn}>
                <Ionicons
                  name="checkmark-circle-outline"
                  size={14}
                  color={COLORS.primaryDark}
                />
                <Text style={styles.sectionMetaLink}>
                  {groupedKunjungan.length} balita tercatat
                </Text>
              </View>
            ) : (
              <TouchableOpacity
                style={styles.refreshDemoBtn}
                onPress={handleToggleEmptyDemo}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                activeOpacity={0.75}
              >
                <Ionicons
                  name="refresh"
                  size={14}
                  color={COLORS.primaryDark}
                />
                <Text style={styles.sectionMetaLink}>
                  {showSample ? 'Tutup Contoh' : 'Muat Contoh'}
                </Text>
              </TouchableOpacity>
            )}
          </View>

          {kunjunganList.length === 0 ? (
            <View style={[styles.card, styles.emptyStateCard]}>
              <View style={styles.emptyIconCircle}>
                <MaterialCommunityIcons
                  name="clipboard-plus-outline"
                  size={26}
                  color={COLORS.primary}
                />
              </View>
              <Text style={styles.emptyTitle}>Belum ada kunjungan tercatat</Text>
              <Text style={styles.emptySubtitle}>
                Data balita yang ditimbang hari ini akan muncul di sini secara
                otomatis setelah pencatatan dilakukan.
              </Text>
              <TouchableOpacity
                style={styles.emptyCtaButton}
                onPress={handleOpenCatatKunjungan}
                activeOpacity={0.8}
              >
                <MaterialCommunityIcons
                  name="playlist-edit"
                  size={18}
                  color={COLORS.primary}
                />
                <Text style={styles.emptyCtaText}>Mulai Pencatatan</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <View style={styles.visitList}>
              {groupedKunjungan.map((group) => {
                const item = group.latest;
                return (
                <TouchableOpacity
                  key={String(item.id_balita)}
                  style={[styles.card, styles.visitCard]}
                  onPress={() => setSelectedHistoryTarget(group)}
                  activeOpacity={0.85}
                >
                  <View style={styles.visitCardTop}>
                    <View style={styles.visitIdentityRow}>
                      <View
                        style={[
                          styles.visitAvatar,
                          item.perlu_perhatian && styles.visitAvatarWarning,
                        ]}
                      >
                        <MaterialCommunityIcons
                          name="baby-face-outline"
                          size={20}
                          color={
                            item.perlu_perhatian
                              ? COLORS.warning
                              : COLORS.primary
                          }
                        />
                      </View>
                      <View style={styles.visitNameBlock}>
                        <Text style={styles.visitName} numberOfLines={1}>
                          {item.nama_balita}
                        </Text>
                        <Text style={styles.visitMeta} numberOfLines={1}>
                          {item.umur_bulan} bln •{' '}
                          {item.jenis_kelamin === 'L'
                            ? 'Laki-laki'
                            : 'Perempuan'}{' '}
                          • {item.waktu_catat} WITA
                        </Text>
                      </View>
                    </View>

                    <View
                      style={[
                        styles.visitBadge,
                        item.perlu_perhatian
                          ? styles.visitBadgeWarning
                          : styles.visitBadgeNormal,
                      ]}
                    >
                      <Text
                        style={[
                          styles.visitBadgeText,
                          item.perlu_perhatian
                            ? styles.visitBadgeTextWarning
                            : styles.visitBadgeTextNormal,
                        ]}
                      >
                        {item.perlu_perhatian ? 'Rujuk Meja 5' : 'Tercatat'}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.metricsRow}>
                    <View style={styles.metricChip}>
                      <Text style={styles.metricLabel}>BB</Text>
                      <Text style={styles.metricValue}>
                        {item.berat_badan} kg
                      </Text>
                    </View>
                    <View style={styles.metricChip}>
                      <Text style={styles.metricLabel}>TB</Text>
                      <Text style={styles.metricValue}>
                        {item.tinggi_badan} cm
                      </Text>
                    </View>
                    <View style={styles.metricChip}>
                      <Text style={styles.metricLabel}>LiK</Text>
                      <Text style={styles.metricValue}>
                        {item.lingkar_kepala} cm
                      </Text>
                    </View>
                    <View style={styles.metricChip}>
                      <Text style={styles.metricLabel}>LiLA</Text>
                      <Text style={styles.metricValue}>
                        {item.lingkar_lengan} cm
                      </Text>
                    </View>
                  </View>

                  <View style={styles.historyFooterRow}>
                    <View style={styles.historyCountPill}>
                      <Ionicons
                        name="time-outline"
                        size={13}
                        color={COLORS.primary}
                      />
                      <Text style={styles.historyCountText}>
                        {group.totalCount > 1
                          ? `${group.totalCount} kunjungan • Lihat Riwayat`
                          : 'Lihat Riwayat Kunjungan'}
                      </Text>
                    </View>
                    <Ionicons
                      name="chevron-forward"
                      size={15}
                      color={COLORS.primary}
                    />
                  </View>
                </TouchableOpacity>
                );
              })}
            </View>
          )}
        </View>

        
        <View style={styles.meja5Banner}>
          <View style={styles.meja5IconCircle}>
            <MaterialCommunityIcons
              name="hospital-box-outline"
              size={20}
              color={COLORS.primary}
            />
          </View>
          <View style={styles.meja5TextContainer}>
            <Text style={styles.meja5Title}>Petugas Kesehatan / Bidan Desa</Text>
            <Text style={styles.meja5Subtitle}>Standby di Meja 5</Text>
            <Text style={styles.meja5Body}>
              Segera arahkan orang tua ke Meja 5 apabila ditemukan balita
              terindikasi gizi kurang atau membutuhkan rujukan penanganan
              lanjutan.
            </Text>
          </View>
        </View>
        </View>
      </ScrollView>

      <BottomNavBar activeTab="Beranda" />

      <Modal
        visible={notifModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setNotifModalVisible(false)}
      >
        <Pressable
          style={styles.modalBackdrop}
          onPress={() => setNotifModalVisible(false)}
        >
          <Pressable style={styles.modalCard} onPress={() => {}}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Notifikasi Posyandu</Text>
              <TouchableOpacity onPress={() => setNotifModalVisible(false)}>
                <Ionicons name="close" size={22} color={COLORS.textSecondary} />
              </TouchableOpacity>
            </View>
            {notifications.map((notif) => {
              const isRead = readNotificationIds.includes(notif.id);
              return (
                <TouchableOpacity
                  key={notif.id}
                  style={styles.notifItem}
                  onPress={() => markNotificationRead(notif.id)}
                  activeOpacity={0.8}
                >
                  <View style={styles.notifItemTop}>
                    <Text style={styles.notifItemTitle}>{notif.judul}</Text>
                    {!isRead && <View style={styles.notifUnreadDot} />}
                  </View>
                  <Text style={styles.notifItemDesc}>{notif.deskripsi}</Text>
                  <Text style={styles.notifItemTime}>{notif.waktu}</Text>
                </TouchableOpacity>
              );
            })}
          </Pressable>
        </Pressable>
      </Modal>

      <RiwayatKunjunganModal
        visible={Boolean(selectedHistoryTarget)}
        balita={selectedHistoryTarget?.balita}
        riwayatList={selectedHistoryTarget?.history || []}
        onClose={() => setSelectedHistoryTarget(null)}
        onOpenGrafik={(balita) => {
          setSelectedHistoryTarget(null);
          handleOpenGrafikKMS(balita);
        }}
        onCatatKunjungan={(balita) => {
          setSelectedHistoryTarget(null);
          navigation.navigate('PencatatanKunjungan', { balita });
        }}
      />
    </SafeAreaView>
  );
}

const CARD_SHADOW = Platform.select({
  ios: {
    shadowColor: COLORS.shadowTeal,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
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
    backgroundColor: COLORS.background,
  },
  header: {
    height: 64,
    paddingHorizontal: 16,
    backgroundColor: COLORS.surfaceSubtle,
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
  logoCircle: {
    width: 32,
    height: 32,
    borderRadius: 9999,
    backgroundColor: COLORS.mintLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerOrgName: {
    fontSize: 14,
    fontWeight: '600',
    lineHeight: 18,
    letterSpacing: -0.35,
    color: COLORS.primary,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    lineHeight: 22.5,
    color: COLORS.textPrimary,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  headerStatusPill: {
    backgroundColor: COLORS.mintLight,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 9999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emeraldDot: {
    width: 8,
    height: 8,
    borderRadius: 9999,
    backgroundColor: COLORS.emerald,
  },
  notifButton: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  notifBadgeDot: {
    position: 'absolute',
    top: 10,
    right: 10,
    width: 8,
    height: 8,
    borderRadius: 9999,
    backgroundColor: COLORS.danger,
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
    backgroundColor: COLORS.background,
  },
  scrollContent: {
    paddingHorizontal: 20,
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
  refreshDemoBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    backgroundColor: COLORS.mintLight,
  },
  summaryColumn: {
    flexDirection: 'column',
  },
  secondaryActionsWrap: {
    flexWrap: 'wrap',
  },
  card: {
    backgroundColor: COLORS.background,
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: '#F1F5F4',
    ...CARD_SHADOW,
  },
  greetingTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
    gap: 8,
  },
  greetingText: {
    fontSize: 18,
    fontWeight: '600',
    lineHeight: 26,
    color: COLORS.textPrimary,
    flexShrink: 1,
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.mintLight,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 9999,
  },
  statusPillText: {
    fontSize: 13,
    fontWeight: '600',
    lineHeight: 18,
    color: COLORS.primaryDark,
  },
  dateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingTop: 2,
  },
  dateLabel: {
    fontSize: 13,
    fontWeight: '500',
    lineHeight: 18,
    color: COLORS.textSecondary,
    flexShrink: 1,
  },
  dateValue: {
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  summaryRow: {
    flexDirection: 'row',
    gap: 14,
  },
  summaryCard: {
    flex: 1,
  },
  summaryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
    gap: 4,
  },
  summaryLabel: {
    fontSize: 14,
    fontWeight: '600',
    lineHeight: 20,
    color: COLORS.textSecondary,
    flexShrink: 1,
  },
  summaryIconCircle: {
    width: 28,
    height: 28,
    borderRadius: 9999,
    backgroundColor: COLORS.mintLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  summaryNumberPrimary: {
    fontSize: 28,
    fontWeight: '700',
    lineHeight: 36,
    color: COLORS.primary,
    marginBottom: 2,
  },
  summaryNumberDark: {
    fontSize: 28,
    fontWeight: '700',
    lineHeight: 36,
    color: COLORS.textPrimary,
    marginBottom: 2,
  },
  summarySubtext: {
    fontSize: 13,
    fontWeight: '500',
    lineHeight: 18,
    color: COLORS.textSecondary,
    marginBottom: 10,
  },
  progressTrack: {
    height: 6,
    borderRadius: 9999,
    backgroundColor: COLORS.mintLight,
    overflow: 'hidden',
  },
  progressFillPrimary: {
    height: '100%',
    borderRadius: 9999,
    backgroundColor: COLORS.primary,
  },
  progressFillWarning: {
    height: '100%',
    borderRadius: 9999,
    backgroundColor: COLORS.warning,
  },
  actionsSection: {
    gap: 8,
  },
  primaryActionButton: {
    height: 52,
    borderRadius: 12,
    backgroundColor: COLORS.primary,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    ...Platform.select({
      ios: {
        shadowColor: COLORS.shadowTeal,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.24,
        shadowRadius: 6,
      },
      android: {
        elevation: 4,
      },
      default: {},
    }),
  },
  primaryActionLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  primaryActionIconBox: {
    width: 36,
    height: 36,
    borderRadius: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryActionText: {
    fontSize: 16,
    fontWeight: '700',
    lineHeight: 22,
    letterSpacing: 0.4,
    color: '#FFFFFF',
  },
  secondaryActionsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  secondaryActionButton: {
    flex: 1,
    height: 50,
    borderRadius: 12,
    backgroundColor: COLORS.mintLight,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 10,
  },
  secondaryActionText: {
    fontSize: 14,
    fontWeight: '600',
    lineHeight: 20,
    color: COLORS.primary,
  },
  sectionBlock: {
    gap: 8,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 4,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    lineHeight: 26,
    color: COLORS.textPrimary,
  },
  sectionMetaLink: {
    fontSize: 12,
    fontWeight: '500',
    color: COLORS.primaryDark,
  },
  emptyStateCard: {
    padding: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyIconCircle: {
    width: 56,
    height: 56,
    borderRadius: 9999,
    backgroundColor: COLORS.mintLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '600',
    lineHeight: 22,
    color: COLORS.textPrimary,
    textAlign: 'center',
    marginBottom: 6,
  },
  emptySubtitle: {
    fontSize: 15,
    fontWeight: '400',
    lineHeight: 24,
    color: COLORS.textSecondary,
    textAlign: 'center',
    maxWidth: 280,
    marginBottom: 22,
  },
  emptyCtaButton: {
    height: 48,
    borderRadius: 12,
    backgroundColor: COLORS.mintLight,
    paddingHorizontal: 24,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  emptyCtaText: {
    fontSize: 14,
    fontWeight: '600',
    lineHeight: 20,
    color: COLORS.primary,
  },
  visitList: {
    gap: 10,
  },
  visitCard: {
    padding: 14,
    gap: 10,
  },
  visitCardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  visitIdentityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  visitAvatar: {
    width: 38,
    height: 38,
    borderRadius: 9999,
    backgroundColor: COLORS.mintLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  visitAvatarWarning: {
    backgroundColor: COLORS.warningSoft,
  },
  visitNameBlock: {
    flex: 1,
  },
  visitName: {
    fontSize: 15,
    fontWeight: '600',
    lineHeight: 20,
    color: COLORS.textPrimary,
  },
  visitMeta: {
    fontSize: 12,
    fontWeight: '500',
    lineHeight: 16,
    color: COLORS.textSecondary,
  },
  visitBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 9999,
  },
  visitBadgeNormal: {
    backgroundColor: COLORS.mintLight,
  },
  visitBadgeWarning: {
    backgroundColor: COLORS.warningSoft,
  },
  visitBadgeText: {
    fontSize: 11,
    fontWeight: '600',
  },
  visitBadgeTextNormal: {
    color: COLORS.primaryDark,
  },
  visitBadgeTextWarning: {
    color: COLORS.warning,
  },
  metricsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  metricChip: {
    flex: 1,
    backgroundColor: COLORS.surfaceSubtle,
    borderRadius: 8,
    paddingVertical: 6,
    paddingHorizontal: 8,
    alignItems: 'center',
  },
  metricLabel: {
    fontSize: 11,
    fontWeight: '500',
    color: COLORS.textSecondary,
  },
  metricValue: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textPrimary,
    marginTop: 2,
  },
  meja5Banner: {
    backgroundColor: COLORS.mintLight,
    borderRadius: 12,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  meja5IconCircle: {
    width: 40,
    height: 40,
    borderRadius: 9999,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
    ...CARD_SHADOW,
  },
  meja5TextContainer: {
    flex: 1,
  },
  meja5Title: {
    fontSize: 14,
    fontWeight: '700',
    lineHeight: 20,
    color: COLORS.primary,
  },
  meja5Subtitle: {
    fontSize: 13,
    fontWeight: '500',
    lineHeight: 18,
    color: COLORS.primaryDark,
    marginBottom: 4,
  },
  meja5Body: {
    fontSize: 14,
    fontWeight: '400',
    lineHeight: 22,
    color: COLORS.textSecondary,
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
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: COLORS.textPrimary,
    flex: 1,
  },
  notifItem: {
    backgroundColor: COLORS.surfaceSubtle,
    borderRadius: 10,
    padding: 12,
    gap: 4,
  },
  notifItemTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.primary,
  },
  notifItemDesc: {
    fontSize: 13,
    lineHeight: 18,
    color: COLORS.textSecondary,
  },
  notifItemTime: {
    fontSize: 11,
    color: COLORS.primaryDark,
    marginTop: 2,
  },
  detailSub: {
    fontSize: 13,
    color: COLORS.textSecondary,
  },
  detailNote: {
    fontSize: 14,
    lineHeight: 20,
    color: COLORS.textPrimary,
    backgroundColor: COLORS.mintLight,
    padding: 12,
    borderRadius: 10,
  },
  modalActions: {
    marginTop: 4,
  },
  modalPrimaryBtn: {
    height: 44,
    borderRadius: 10,
    backgroundColor: COLORS.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  modalPrimaryBtnText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  historyFooterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
    paddingTop: 8,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: COLORS.borderSubtle,
  },
  historyCountPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  historyCountText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.primary,
  },
  notifItemTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  notifUnreadDot: {
    width: 8,
    height: 8,
    borderRadius: 999,
    backgroundColor: COLORS.danger,
  },
});
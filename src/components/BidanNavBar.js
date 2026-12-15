import React, { useState } from 'react';
import {
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { usePosyandu } from '../context/PosyanduContext';

const COLORS = {
  background: '#FFFFFF',
  surfaceSubtle: '#F7F9FA',
  primary: '#006768',
  primaryDark: '#1D686A',
  mintLight: '#D5EDE8',
  mintSoft: '#E6F4F1',
  textPrimary: '#121C2A',
  textNav: '#3D4949',
  textMuted: '#6D7979',
  danger: '#BA1A1A',
  borderSubtle: '#E2ECEA',
};

const BIDAN_MENU_ITEMS = [
  {
    key: 'Dashboard',
    label: 'Dashboard',
    route: 'DashboardBidan',
    icon: 'grid-outline',
  },
  {
    key: 'Pengguna',
    label: 'Kelola Pengguna',
    route: 'KelolaPengguna',
    icon: 'people-outline',
  },
  {
    key: 'Rekap',
    label: 'Rekap dan Laporan',
    route: 'RekapLaporan',
    icon: 'bar-chart-outline',
  },
  {
    key: 'Balita',
    label: 'Data Balita',
    route: 'DataBalita',
    icon: 'happy-outline',
  },
  {
    key: 'Akun',
    label: 'Akun & Profil',
    route: 'ProfilScreen',
    icon: 'person-outline',
  },
];

export function BidanHeader({
  breadcrumb = 'Poskesdes Sesandan',
  activeTab = 'Dashboard',
}) {
  const navigation = useNavigation();
  const {
    currentUser,
    logout,
    notifications,
    readNotificationIds,
    unreadNotificationCount,
    markNotificationRead,
    markAllNotificationsRead,
    cloudSyncStatus,
    showConfirm,
    showToast,
  } = usePosyandu();
  const { width } = useWindowDimensions();
  const isCompact = width < 380;
  const isTablet = width >= 768;

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  const handleNavigate = (route) => {
    setDrawerOpen(false);
    navigation.navigate(route);
  };

  const handleLogout = () => {
    setDrawerOpen(false);
    showConfirm({
      title: 'Keluar Akun',
      message: 'Yakin ingin keluar dari sesi Bidan Desa?',
      confirmText: 'Ya, Keluar',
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
    <>
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <TouchableOpacity
            style={styles.menuButton}
            onPress={() => setDrawerOpen(true)}
            activeOpacity={0.75}
            accessibilityLabel="Buka menu Bidan"
          >
            <Ionicons name="menu" size={22} color={COLORS.primary} />
          </TouchableOpacity>

          <View style={styles.headerTitleBlock}>
            <Text style={styles.breadcrumbText} numberOfLines={1}>
              SIP Posyandu › <Text style={styles.breadcrumbActive}>{breadcrumb}</Text>
            </Text>
            <Text
              style={[styles.greetingText, isCompact && styles.greetingTextCompact]}
              numberOfLines={1}
            >
              Selamat Datang, Ibu Bidan
            </Text>
          </View>
        </View>

        <View style={styles.headerRight}>
          {isTablet && (
            <View style={styles.schedulePill}>
              <Ionicons name="calendar-outline" size={14} color={COLORS.primary} />
              <Text style={styles.schedulePillText}>
                Jadwal Aktif: Banjar Sesandan Kaja
              </Text>
            </View>
          )}

          <TouchableOpacity
            style={styles.syncHeaderPill}
            onPress={() => navigation.navigate('ProfilScreen')}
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
                styles.syncHeaderDot,
                {
                  backgroundColor:
                    cloudSyncStatus === 'synced'
                      ? COLORS.emerald
                      : cloudSyncStatus === 'error'
                      ? COLORS.danger
                      : cloudSyncStatus === 'syncing'
                      ? COLORS.primary
                      : '#94A3B8',
                },
              ]}
            />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.notifBtn}
            onPress={() => {
              markAllNotificationsRead();
              setNotifOpen(true);
            }}
            activeOpacity={0.75}
            accessibilityLabel="Notifikasi Bidan"
          >
            <Ionicons
              name="notifications-outline"
              size={20}
              color={COLORS.textPrimary}
            />
            {unreadNotificationCount > 0 && <View style={styles.notifDot} />}
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.avatarBtn}
            onPress={() => navigation.navigate('ProfilScreen')}
            activeOpacity={0.8}
            accessibilityLabel="Profil Bidan"
          >
            <Ionicons name="person-outline" size={16} color="#FFFFFF" />
          </TouchableOpacity>
        </View>
      </View>

      {/* Drawer Menu (Adaptasi Mobile dari Sidebar Web Figma) */}
      <Modal
        visible={drawerOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setDrawerOpen(false)}
      >
        <Pressable
          style={styles.drawerBackdrop}
          onPress={() => setDrawerOpen(false)}
        >
          <Pressable
            style={[styles.drawerPanel, { width: Math.min(300, width * 0.82) }]}
            onPress={() => {}}
          >
            <SafeAreaView edges={['top', 'bottom']} style={styles.drawerSafe}>
              <View style={styles.drawerTop}>
                <View style={styles.drawerBrandRow}>
                  <View style={styles.drawerLogoCircle}>
                    <MaterialCommunityIcons
                      name="hospital-building"
                      size={22}
                      color={COLORS.primary}
                    />
                  </View>
                  <View style={styles.flexOne}>
                    <Text style={styles.drawerBrandTitle}>
                      Poskesdes Sesandan
                    </Text>
                    <Text style={styles.drawerBrandSub}>Tabanan, Bali</Text>
                  </View>
                  <TouchableOpacity
                    onPress={() => setDrawerOpen(false)}
                    style={styles.drawerCloseBtn}
                  >
                    <Ionicons
                      name="close"
                      size={20}
                      color={COLORS.textNav}
                    />
                  </TouchableOpacity>
                </View>

                <View style={styles.roleBadge}>
                  <View style={styles.roleDot} />
                  <Text style={styles.roleBadgeText}>Bidan Desa</Text>
                </View>

                <View style={styles.drawerMenuList}>
                  {BIDAN_MENU_ITEMS.map((item) => {
                    const isActive = activeTab === item.key;
                    return (
                      <TouchableOpacity
                        key={item.key}
                        style={[
                          styles.drawerMenuItem,
                          isActive && styles.drawerMenuItemActive,
                        ]}
                        onPress={() => handleNavigate(item.route)}
                        activeOpacity={0.8}
                      >
                        <Ionicons
                          name={item.icon}
                          size={19}
                          color={isActive ? '#FFFFFF' : COLORS.textNav}
                        />
                        <Text
                          style={[
                            styles.drawerMenuText,
                            isActive && styles.drawerMenuTextActive,
                          ]}
                        >
                          {item.label}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>

              <View style={styles.drawerFooter}>
                <View style={styles.drawerUserCard}>
                  <View style={styles.avatarBtn}>
                    <Ionicons name="person-outline" size={16} color="#FFFFFF" />
                  </View>
                  <View style={styles.flexOne}>
                    <Text style={styles.drawerUserName} numberOfLines={1}>
                      {currentUser?.namaLengkap || 'Bd. Ni Wayan S.'}
                    </Text>
                    <Text style={styles.drawerUserMeta} numberOfLines={1}>
                      NIP. {currentUser?.nip || '19850312...'}
                    </Text>
                  </View>
                  <TouchableOpacity
                    onPress={handleLogout}
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                    accessibilityLabel="Logout"
                  >
                    <Ionicons
                      name="log-out-outline"
                      size={20}
                      color={COLORS.danger}
                    />
                  </TouchableOpacity>
                </View>
              </View>
            </SafeAreaView>
          </Pressable>
        </Pressable>
      </Modal>

      {/* Modal Notifikasi Bidan */}
      <Modal
        visible={notifOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setNotifOpen(false)}
      >
        <Pressable
          style={styles.notifBackdrop}
          onPress={() => setNotifOpen(false)}
        >
          <Pressable style={styles.notifCard} onPress={() => {}}>
            <View style={styles.notifHeader}>
              <Text style={styles.notifTitle}>Notifikasi Bidan Desa</Text>
              <TouchableOpacity onPress={() => setNotifOpen(false)}>
                <Ionicons name="close" size={20} color={COLORS.textNav} />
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
                  <View style={styles.notifItemHeader}>
                    <Text style={styles.notifItemTitle}>{notif.judul}</Text>
                    {!isRead && <View style={styles.notifItemUnreadDot} />}
                  </View>
                  <Text style={styles.notifItemDesc}>{notif.deskripsi}</Text>
                </TouchableOpacity>
              );
            })}
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
}

export default function BidanNavBar({ activeTab = 'Dashboard' }) {
  const navigation = useNavigation();

  const tabs = [
    {
      key: 'Dashboard',
      label: 'Beranda',
      route: 'DashboardBidan',
      icon: 'grid-outline',
    },
    {
      key: 'Pengguna',
      label: 'Pengguna',
      route: 'KelolaPengguna',
      icon: 'people-outline',
    },
    {
      key: 'Rekap',
      label: 'Rekap',
      route: 'RekapLaporan',
      icon: 'bar-chart-outline',
    },
    {
      key: 'Balita',
      label: 'Balita',
      route: 'DataBalita',
      icon: 'happy-outline',
    },
    {
      key: 'Akun',
      label: 'Akun',
      route: 'ProfilScreen',
      icon: 'person-outline',
    },
  ];

  return (
    <SafeAreaView edges={['bottom']} style={styles.bottomNavSafeArea}>
      <View style={styles.bottomNav}>
        {tabs.map((tab) => {
          const isActive = activeTab === tab.key;
          return (
            <TouchableOpacity
              key={tab.key}
              style={styles.navItem}
              onPress={() => {
                if (!isActive) {
                  navigation.navigate(tab.route);
                }
              }}
              activeOpacity={0.75}
              accessibilityRole="tab"
              accessibilityState={{ selected: isActive }}
              accessibilityLabel={tab.label}
            >
              <Ionicons
                name={tab.icon}
                size={20}
                color={isActive ? COLORS.primary : COLORS.textNav}
              />
              <Text
                style={[styles.navLabel, isActive && styles.navLabelActive]}
                numberOfLines={1}
              >
                {tab.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flexOne: {
    flex: 1,
  },
  header: {
    minHeight: 64,
    paddingHorizontal: 14,
    paddingVertical: 8,
    backgroundColor: 'rgba(247, 249, 250, 0.96)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.borderSubtle,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  menuButton: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: COLORS.mintSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitleBlock: {
    flex: 1,
  },
  breadcrumbText: {
    fontSize: 12,
    color: COLORS.textNav,
  },
  breadcrumbActive: {
    color: COLORS.primary,
    fontWeight: '600',
  },
  greetingText: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginTop: 1,
  },
  greetingTextCompact: {
    fontSize: 15,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  schedulePill: {
    backgroundColor: COLORS.mintLight,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 9999,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  schedulePillText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  syncHeaderPill: {
    height: 34,
    paddingHorizontal: 9,
    borderRadius: 9999,
    backgroundColor: COLORS.mintSoft,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  syncHeaderDot: {
    width: 7,
    height: 7,
    borderRadius: 9999,
  },
  notifBtn: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: COLORS.borderSubtle,
  },
  notifDot: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 7,
    height: 7,
    borderRadius: 9999,
    backgroundColor: COLORS.danger,
  },
  avatarBtn: {
    width: 34,
    height: 34,
    borderRadius: 9999,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  drawerBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(18, 28, 42, 0.45)',
    flexDirection: 'row',
  },
  drawerPanel: {
    backgroundColor: '#FFFFFF',
    height: '100%',
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 2, height: 0 },
        shadowOpacity: 0.15,
        shadowRadius: 10,
      },
      android: { elevation: 12 },
      default: {},
    }),
  },
  drawerSafe: {
    flex: 1,
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  drawerTop: {
    gap: 14,
  },
  drawerBrandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  drawerLogoCircle: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: COLORS.mintLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  drawerBrandTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.primary,
  },
  drawerBrandSub: {
    fontSize: 12,
    color: COLORS.textNav,
  },
  drawerCloseBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.surfaceSubtle,
  },
  roleBadge: {
    alignSelf: 'flex-start',
    backgroundColor: COLORS.mintLight,
    borderRadius: 9999,
    paddingHorizontal: 12,
    paddingVertical: 5,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  roleDot: {
    width: 8,
    height: 8,
    borderRadius: 9999,
    backgroundColor: COLORS.primary,
  },
  roleBadgeText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  drawerMenuList: {
    gap: 6,
    marginTop: 6,
  },
  drawerMenuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 12,
  },
  drawerMenuItemActive: {
    backgroundColor: COLORS.primary,
  },
  drawerMenuText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textNav,
  },
  drawerMenuTextActive: {
    color: '#FFFFFF',
  },
  drawerFooter: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: COLORS.borderSubtle,
    paddingTop: 12,
  },
  drawerUserCard: {
    backgroundColor: COLORS.surfaceSubtle,
    borderRadius: 12,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  drawerUserName: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  drawerUserMeta: {
    fontSize: 11,
    color: COLORS.textMuted,
  },
  notifBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(18, 28, 42, 0.45)',
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  notifCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 18,
    gap: 12,
  },
  notifHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  notifTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  notifItem: {
    backgroundColor: COLORS.surfaceSubtle,
    borderRadius: 12,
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
    color: COLORS.textNav,
  },
  notifItemHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  notifItemUnreadDot: {
    width: 8,
    height: 8,
    borderRadius: 999,
    backgroundColor: COLORS.danger,
  },
  bottomNavSafeArea: {
    backgroundColor: COLORS.surfaceSubtle,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: COLORS.borderSubtle,
    ...Platform.select({
      ios: {
        shadowColor: COLORS.primary,
        shadowOffset: { width: 0, height: -2 },
        shadowOpacity: 0.08,
        shadowRadius: 10,
      },
      android: { elevation: 8 },
      default: {},
    }),
  },
  bottomNav: {
    height: 68,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingHorizontal: 6,
    backgroundColor: COLORS.surfaceSubtle,
  },
  navItem: {
    flex: 1,
    height: 54,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  navLabel: {
    fontSize: 12,
    fontWeight: '500',
    color: COLORS.textNav,
  },
  navLabelActive: {
    color: COLORS.primary,
    fontWeight: '700',
  },
});

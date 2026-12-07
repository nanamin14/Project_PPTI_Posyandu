import React from 'react';
import {
  Alert,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';

const COLORS = {
  surfaceSubtle: '#F7F9FA',
  primary: '#006768',
  textNav: '#3D4949',
  borderSubtle: '#E2ECEA',
};

/**
 * Navigasi bawah bersama untuk halaman Kader Posyandu
 * (Beranda, Balita, Catat [FAB], Grafik, Akun).
 */
export default function BottomNavBar({ activeTab = 'Beranda' }) {
  const navigation = useNavigation();

  const navigateIfRegistered = (
    routeNames,
    fallbackTitle,
    fallbackMessage,
    params
  ) => {
    const stateRoutes = navigation.getState?.()?.routeNames || [];
    const matched = routeNames.find((name) => stateRoutes.includes(name));
    if (matched) {
      navigation.navigate(matched, params);
      return;
    }
    Alert.alert(fallbackTitle, fallbackMessage);
  };

  const handlePressBeranda = () => {
    if (activeTab === 'Beranda') return;
    navigation.navigate('Beranda');
  };

  const handlePressBalita = () => {
    if (activeTab === 'Balita') return;
    navigation.navigate('DataBalita');
  };

  const handlePressCatat = () => {
    if (activeTab === 'Catat') return;
    navigateIfRegistered(
      ['CatatKunjungan', 'Catat'],
      'Catat Kunjungan',
      'Halaman Catat Kunjungan belum dibuat. Lanjutkan ke pembuatan layar Catat Kunjungan untuk mengaktifkannya.'
    );
  };

  const handlePressGrafik = () => {
    if (activeTab === 'Grafik') return;
    navigateIfRegistered(
      ['GrafikKMS', 'Grafik'],
      'Grafik KMS',
      'Halaman Grafik KMS belum dibuat. Lanjutkan ke pembuatan layar Grafik KMS untuk mengaktifkannya.'
    );
  };

  const handlePressAkun = () => {
    if (activeTab === 'Akun') return;
    navigateIfRegistered(
      ['Akun', 'AkunScreen'],
      'Akun Kader',
      'Halaman Akun belum dibuat. Lanjutkan ke pembuatan layar Akun untuk mengaktifkannya.'
    );
  };

  const isBeranda = activeTab === 'Beranda';
  const isBalita = activeTab === 'Balita';
  const isGrafik = activeTab === 'Grafik';
  const isAkun = activeTab === 'Akun';

  return (
    <SafeAreaView edges={['bottom']} style={styles.bottomNavSafeArea}>
      <View style={styles.bottomNav}>
        <TouchableOpacity
          style={styles.navItem}
          onPress={handlePressBeranda}
          activeOpacity={0.75}
          accessibilityRole="tab"
          accessibilityState={{ selected: isBeranda }}
          accessibilityLabel="Beranda"
        >
          <Ionicons
            name="home-outline"
            size={20}
            color={isBeranda ? COLORS.primary : COLORS.textNav}
          />
          <Text style={[styles.navLabel, isBeranda && styles.navLabelActive]}>
            Beranda
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.navItem}
          onPress={handlePressBalita}
          activeOpacity={0.75}
          accessibilityRole="tab"
          accessibilityState={{ selected: isBalita }}
          accessibilityLabel="Balita"
        >
          <MaterialCommunityIcons
            name="baby-face-outline"
            size={21}
            color={isBalita ? COLORS.primary : COLORS.textNav}
          />
          <Text style={[styles.navLabel, isBalita && styles.navLabelActive]}>
            Balita
          </Text>
        </TouchableOpacity>

        <View style={styles.navCenterWrapper}>
          <TouchableOpacity
            style={styles.navCenterFab}
            onPress={handlePressCatat}
            activeOpacity={0.85}
            accessibilityRole="button"
            accessibilityLabel="Catat Pemeriksaan"
          >
            <Ionicons name="add" size={26} color="#FFFFFF" />
          </TouchableOpacity>
          <Text
            style={[
              styles.navCenterLabel,
              activeTab === 'Catat' && styles.navLabelActive,
            ]}
          >
            Catat
          </Text>
        </View>

        <TouchableOpacity
          style={styles.navItem}
          onPress={handlePressGrafik}
          activeOpacity={0.75}
          accessibilityRole="tab"
          accessibilityState={{ selected: isGrafik }}
          accessibilityLabel="Grafik"
        >
          <MaterialCommunityIcons
            name="chart-areaspline"
            size={21}
            color={isGrafik ? COLORS.primary : COLORS.textNav}
          />
          <Text style={[styles.navLabel, isGrafik && styles.navLabelActive]}>
            Grafik
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.navItem}
          onPress={handlePressAkun}
          activeOpacity={0.75}
          accessibilityRole="tab"
          accessibilityState={{ selected: isAkun }}
          accessibilityLabel="Akun"
        >
          <Ionicons
            name="person-outline"
            size={20}
            color={isAkun ? COLORS.primary : COLORS.textNav}
          />
          <Text style={[styles.navLabel, isAkun && styles.navLabelActive]}>
            Akun
          </Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  bottomNavSafeArea: {
    backgroundColor: COLORS.surfaceSubtle,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: COLORS.borderSubtle,
    ...Platform.select({
      ios: {
        shadowColor: COLORS.primary,
        shadowOffset: { width: 0, height: -2 },
        shadowOpacity: 0.08,
        shadowRadius: 12,
      },
      android: {
        elevation: 8,
      },
      default: {},
    }),
  },
  bottomNav: {
    height: 72,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingHorizontal: 8,
    backgroundColor: COLORS.surfaceSubtle,
  },
  navItem: {
    flex: 1,
    height: 56,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  navLabel: {
    fontSize: 13,
    fontWeight: '500',
    lineHeight: 14,
    color: COLORS.textNav,
  },
  navLabelActive: {
    color: COLORS.primary,
    fontWeight: '600',
  },
  navCenterWrapper: {
    width: 64,
    alignItems: 'center',
    justifyContent: 'flex-end',
    height: 72,
    paddingBottom: 10,
    zIndex: 10,
  },
  navCenterFab: {
    position: 'absolute',
    top: -18,
    width: 56,
    height: 56,
    borderRadius: 9999,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    ...Platform.select({
      ios: {
        shadowColor: COLORS.primary,
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
      },
      android: {
        elevation: 6,
      },
      default: {},
    }),
  },
  navCenterLabel: {
    fontSize: 13,
    fontWeight: '500',
    lineHeight: 14,
    color: COLORS.textNav,
  },
});

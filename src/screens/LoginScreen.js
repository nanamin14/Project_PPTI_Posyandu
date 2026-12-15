import React, { useState } from 'react';
import {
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
import { usePosyandu } from '../context/PosyanduContext';

const COLORS = {
  background: '#FFFFFF',
  surfacePage: '#F7F9FA',
  inputBg: '#F8F9FF',
  primary: '#006768',
  primaryDark: '#1D686A',
  mintLight: '#E6F4F1',
  mintSoft: '#D5EDE8',
  emerald: '#10B981',
  textPrimary: '#121C2A',
  textSecondary: '#3D4949',
  textMuted: '#6D7979',
  danger: '#BA1A1A',
  dangerSoft: '#FEF2F2',
  borderSubtle: '#E2ECEA',
};

export default function LoginScreen({ navigation }) {
  const { login, loginDemo } = usePosyandu();
  const { width } = useWindowDimensions();
  const isTablet = width >= 720;

  const [role, setRole] = useState('kader'); // 'kader' | 'bidan'
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const [loading, setLoading] = useState(false);

  // Navigasi ditangani AppNavigator: begitu currentUser terisi, layar berganti otomatis.
  const handleLogin = async () => {
    setErrorMsg('');
    setLoading(true);
    try {
      const result = await login({ identifier, password, role });
      if (!result.ok) {
        setErrorMsg(
          result.error || result.message || 'Username atau kata sandi salah.'
        );
      }
    } catch {
      setErrorMsg('Terjadi kesalahan saat masuk. Coba lagi.');
    } finally {
      setLoading(false);
    }
  };

  const handleQuickDemo = async (demoRole) => {
    setErrorMsg('');
    setLoading(true);
    try {
      await loginDemo(demoRole);
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom', 'left', 'right']}>
      <StatusBar style="dark" backgroundColor={COLORS.surfacePage} />

      <KeyboardAvoidingView
        style={styles.flexOne}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          contentContainerStyle={[
            styles.scrollContent,
            isTablet && styles.scrollContentTablet,
          ]}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <View
            style={[
              styles.contentContainer,
              isTablet && styles.contentContainerTablet,
            ]}
          >
            {/* Header Branding */}
            <View style={styles.brandHeader}>
              <View style={styles.logoCircle}>
                <MaterialCommunityIcons
                  name="hospital-building"
                  size={34}
                  color={COLORS.primary}
                />
              </View>
              <View style={styles.statusBadge}>
                <View style={styles.emeraldDot} />
                <Text style={styles.statusBadgeText}>
                  Poskesdes Sesandan • Tabanan
                </Text>
              </View>
              <Text style={styles.appTitle}>SIP Posyandu Sesandan</Text>
              <Text style={styles.appSubtitle}>
                Sistem Informasi Pelayanan & Pemantauan Tumbuh Kembang Balita
              </Text>
            </View>

            {/* Form Card */}
            <View style={styles.card}>
              <Text style={styles.cardTitle}>Masuk ke Akun</Text>
              <Text style={styles.cardSubtitle}>
                Pilih peran Anda terlebih dahulu sebelum masuk.
              </Text>

              {/* Role Selector */}
              <View style={styles.roleGroup}>
                <TouchableOpacity
                  style={[
                    styles.roleTab,
                    role === 'kader' && styles.roleTabActive,
                  ]}
                  onPress={() => {
                    setRole('kader');
                    setErrorMsg('');
                  }}
                  activeOpacity={0.85}
                >
                  <MaterialCommunityIcons
                    name="account-heart-outline"
                    size={18}
                    color={role === 'kader' ? '#FFFFFF' : COLORS.textSecondary}
                  />
                  <Text
                    style={[
                      styles.roleTabText,
                      role === 'kader' && styles.roleTabTextActive,
                    ]}
                    numberOfLines={1}
                  >
                    Masuk sebagai Kader
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    styles.roleTab,
                    role === 'bidan' && styles.roleTabActive,
                  ]}
                  onPress={() => {
                    setRole('bidan');
                    setErrorMsg('');
                  }}
                  activeOpacity={0.85}
                >
                  <MaterialCommunityIcons
                    name="stethoscope"
                    size={18}
                    color={role === 'bidan' ? '#FFFFFF' : COLORS.textSecondary}
                  />
                  <Text
                    style={[
                      styles.roleTabText,
                      role === 'bidan' && styles.roleTabTextActive,
                    ]}
                    numberOfLines={1}
                  >
                    Masuk sebagai Bidan
                  </Text>
                </TouchableOpacity>
              </View>

              {errorMsg ? (
                <View style={styles.errorBox}>
                  <Ionicons
                    name="alert-circle-outline"
                    size={18}
                    color={COLORS.danger}
                  />
                  <Text style={styles.errorText}>{errorMsg}</Text>
                </View>
              ) : null}

              {/* Username / Email */}
              <View style={styles.fieldBlock}>
                <Text style={styles.inputLabel}>Username atau Email</Text>
                <View style={styles.inputWrapper}>
                  <Ionicons
                    name="person-outline"
                    size={18}
                    color={COLORS.textMuted}
                  />
                  <TextInput
                    style={styles.inputField}
                    placeholder={
                      role === 'bidan'
                        ? 'Contoh: bidan_sesandan'
                        : 'Contoh: kader_sesandankaja'
                    }
                    placeholderTextColor={COLORS.textMuted}
                    value={identifier}
                    onChangeText={(val) => {
                      setIdentifier(val);
                      if (errorMsg) setErrorMsg('');
                    }}
                    autoCapitalize="none"
                    autoCorrect={false}
                    keyboardType="email-address"
                    returnKeyType="next"
                  />
                </View>
              </View>

              {/* Password */}
              <View style={styles.fieldBlock}>
                <Text style={styles.inputLabel}>Kata Sandi</Text>
                <View style={styles.inputWrapper}>
                  <Ionicons
                    name="lock-closed-outline"
                    size={18}
                    color={COLORS.textMuted}
                  />
                  <TextInput
                    style={styles.inputField}
                    placeholder="Masukkan kata sandi"
                    placeholderTextColor={COLORS.textMuted}
                    value={password}
                    onChangeText={(val) => {
                      setPassword(val);
                      if (errorMsg) setErrorMsg('');
                    }}
                    secureTextEntry={!showPassword}
                    returnKeyType="done"
                  />
                  <TouchableOpacity
                    onPress={() => setShowPassword((prev) => !prev)}
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  >
                    <Ionicons
                      name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                      size={20}
                      color={COLORS.textMuted}
                    />
                  </TouchableOpacity>
                </View>
              </View>

              <Text style={styles.credentialHint}>
                {role === 'bidan'
                  ? 'Akun uji coba Bidan: bidan_sesandan • Kata sandi: sesandan123'
                  : 'Akun Kader wilayah: kader_sesandankaja, kader_sesandantengah, kader_sesandankelod, kader_sesandankangin • Kata sandi: sesandan123'}
              </Text>

              <TouchableOpacity
                style={[styles.loginBtn, loading && { opacity: 0.6 }]}
                onPress={handleLogin}
                disabled={loading}
                activeOpacity={0.85}
              >
                <Ionicons name="log-in-outline" size={20} color="#FFFFFF" />
                <Text style={styles.loginBtnText}>
                  Masuk ({role === 'bidan' ? 'Bidan Desa' : 'Kader Posyandu'})
                </Text>
              </TouchableOpacity>
            </View>

            {/* Quick Demo Login */}
            <View style={styles.demoCard}>
              <View style={styles.demoHeader}>
                <Ionicons
                  name="flash-outline"
                  size={16}
                  color={COLORS.primary}
                />
                <Text style={styles.demoTitle}>
                  Login Cepat untuk Demo / Pengujian
                </Text>
              </View>
              <Text style={styles.demoSubtitle}>
                Masuk langsung tanpa mengetik kredensial untuk mencoba alur kerja
                Kader atau Bidan Desa.
              </Text>

              <View style={styles.demoBtnRow}>
                <TouchableOpacity
                  style={styles.demoBtn}
                  onPress={() => handleQuickDemo('kader')}
                  activeOpacity={0.8}
                >
                  <MaterialCommunityIcons
                    name="baby-face-outline"
                    size={18}
                    color={COLORS.primary}
                  />
                  <Text style={styles.demoBtnText}>Demo Kader</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.demoBtn}
                  onPress={() => handleQuickDemo('bidan')}
                  activeOpacity={0.8}
                >
                  <MaterialCommunityIcons
                    name="stethoscope"
                    size={18}
                    color={COLORS.primary}
                  />
                  <Text style={styles.demoBtnText}>Demo Bidan</Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* Tombol Panduan Penggunaan */}
            <TouchableOpacity
              style={styles.guideButton}
              onPress={() =>
                navigation.navigate('PanduanScreen', { initialTab: role })
              }
              activeOpacity={0.8}
            >
              <Ionicons
                name="book-outline"
                size={18}
                color={COLORS.primary}
              />
              <Text style={styles.guideButtonText}>
                Panduan Penggunaan Aplikasi
              </Text>
              <Ionicons
                name="chevron-forward"
                size={16}
                color={COLORS.primary}
              />
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const CARD_SHADOW = Platform.select({
  ios: {
    shadowColor: '#0F8B8D',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
  },
  android: { elevation: 3 },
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
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 20,
    paddingVertical: 24,
    justifyContent: 'center',
  },
  scrollContentTablet: {
    alignItems: 'center',
  },
  contentContainer: {
    width: '100%',
    gap: 18,
  },
  contentContainerTablet: {
    maxWidth: 480,
  },
  brandHeader: {
    alignItems: 'center',
    gap: 8,
  },
  logoCircle: {
    width: 68,
    height: 68,
    borderRadius: 9999,
    backgroundColor: COLORS.mintLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
    ...CARD_SHADOW,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.mintSoft,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 9999,
  },
  emeraldDot: {
    width: 8,
    height: 8,
    borderRadius: 9999,
    backgroundColor: COLORS.emerald,
  },
  statusBadgeText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.primary,
  },
  appTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: COLORS.textPrimary,
    textAlign: 'center',
  },
  appSubtitle: {
    fontSize: 14,
    lineHeight: 20,
    color: COLORS.textSecondary,
    textAlign: 'center',
    maxWidth: 320,
  },
  card: {
    backgroundColor: COLORS.background,
    borderRadius: 16,
    padding: 20,
    gap: 16,
    borderWidth: 1,
    borderColor: '#EEF2F1',
    ...CARD_SHADOW,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  cardSubtitle: {
    fontSize: 13,
    color: COLORS.textSecondary,
    marginTop: -10,
  },
  roleGroup: {
    backgroundColor: COLORS.surfacePage,
    borderRadius: 12,
    padding: 4,
    flexDirection: 'row',
    gap: 6,
  },
  roleTab: {
    flex: 1,
    minHeight: 46,
    borderRadius: 10,
    paddingHorizontal: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  roleTabActive: {
    backgroundColor: COLORS.primary,
    ...CARD_SHADOW,
  },
  roleTabText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textSecondary,
    flexShrink: 1,
  },
  roleTabTextActive: {
    color: '#FFFFFF',
  },
  errorBox: {
    backgroundColor: COLORS.dangerSoft,
    borderRadius: 10,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: '#FECACA',
  },
  errorText: {
    flex: 1,
    fontSize: 13,
    color: COLORS.danger,
    fontWeight: '500',
  },
  fieldBlock: {
    gap: 6,
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  inputWrapper: {
    height: 48,
    backgroundColor: COLORS.inputBg,
    borderRadius: 12,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
  },
  inputField: {
    flex: 1,
    fontSize: 15,
    color: COLORS.textPrimary,
    paddingVertical: 0,
  },
  loginBtn: {
    height: 52,
    backgroundColor: COLORS.primary,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 4,
    ...CARD_SHADOW,
  },
  credentialHint: {
    fontSize: 12,
    lineHeight: 17,
    color: COLORS.textMuted,
  },
  loginBtnText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  demoCard: {
    backgroundColor: COLORS.mintLight,
    borderRadius: 14,
    padding: 16,
    gap: 10,
  },
  demoHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  demoTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.primary,
  },
  demoSubtitle: {
    fontSize: 13,
    lineHeight: 18,
    color: COLORS.textSecondary,
  },
  demoBtnRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 2,
  },
  demoBtn: {
    flex: 1,
    height: 44,
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderWidth: 1,
    borderColor: COLORS.mintSoft,
  },
  demoBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.primary,
  },
  guideButton: {
    height: 48,
    backgroundColor: COLORS.background,
    borderRadius: 12,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: COLORS.mintSoft,
    ...CARD_SHADOW,
  },
  guideButtonText: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.primary,
  },
});

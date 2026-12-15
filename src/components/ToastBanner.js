import React, { useEffect, useRef } from 'react';
import {
  Animated,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

const TOAST_THEMES = {
  success: {
    bg: '#065F46',
    border: '#10B981',
    icon: 'checkmark-circle',
    iconColor: '#A7F3D0',
    titleColor: '#FFFFFF',
  },
  error: {
    bg: '#991B1B',
    border: '#EF4444',
    icon: 'alert-circle',
    iconColor: '#FECACA',
    titleColor: '#FFFFFF',
  },
  warning: {
    bg: '#92400E',
    border: '#F59E0B',
    icon: 'warning',
    iconColor: '#FDE68A',
    titleColor: '#FFFFFF',
  },
  info: {
    bg: '#006768',
    border: '#2DD4BF',
    icon: 'information-circle',
    iconColor: '#CCFBF1',
    titleColor: '#FFFFFF',
  },
};

export default function ToastBanner({ toast, onDismiss }) {
  const insets = useSafeAreaInsets();
  const opacity = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(-24)).current;

  useEffect(() => {
    if (!toast) return;
    opacity.setValue(0);
    translateY.setValue(-24);
    Animated.parallel([
      Animated.timing(opacity, {
        toValue: 1,
        duration: 200,
        useNativeDriver: Platform.OS !== 'web',
      }),
      Animated.timing(translateY, {
        toValue: 0,
        duration: 220,
        useNativeDriver: Platform.OS !== 'web',
      }),
    ]).start();
  }, [toast, opacity, translateY]);

  if (!toast || !toast.message) return null;

  const theme = TOAST_THEMES[toast.type] || TOAST_THEMES.success;
  const topOffset = Math.max(insets.top, 12) + 8;

  return (
    <View
      pointerEvents="box-none"
      style={[styles.container, { top: topOffset }]}
    >
      <Animated.View
        style={[
          styles.banner,
          {
            backgroundColor: theme.bg,
            borderColor: theme.border,
            opacity,
            transform: [{ translateY }],
          },
        ]}
      >
        <Ionicons
          name={theme.icon}
          size={22}
          color={theme.iconColor}
          style={styles.icon}
        />
        <View style={styles.textWrap}>
          {toast.title ? (
            <Text style={[styles.title, { color: theme.titleColor }]}>
              {toast.title}
            </Text>
          ) : null}
          <Text style={[styles.message, { color: theme.titleColor }]}>
            {toast.message}
          </Text>
        </View>
        <TouchableOpacity
          onPress={onDismiss}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          style={styles.closeBtn}
          accessibilityLabel="Tutup notifikasi"
        >
          <Ionicons name="close" size={18} color="rgba(255,255,255,0.85)" />
        </TouchableOpacity>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: Platform.OS === 'web' ? 'fixed' : 'absolute',
    left: 14,
    right: 14,
    zIndex: 99999,
    elevation: 30,
    alignItems: 'center',
  },
  banner: {
    width: '100%',
    maxWidth: 480,
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 14,
    borderWidth: 1,
    gap: 10,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.2,
        shadowRadius: 10,
      },
      android: { elevation: 8 },
      web: {
        boxShadow: '0px 8px 24px rgba(15, 23, 42, 0.22)',
      },
    }),
  },
  icon: {
    flexShrink: 0,
  },
  textWrap: {
    flex: 1,
    gap: 2,
  },
  title: {
    fontSize: 13,
    fontWeight: '700',
  },
  message: {
    fontSize: 13,
    fontWeight: '500',
    lineHeight: 18,
  },
  closeBtn: {
    padding: 4,
    borderRadius: 999,
  },
});

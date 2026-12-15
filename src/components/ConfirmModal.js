import React from 'react';
import {
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

export default function ConfirmModal({ config, onClose }) {
  if (!config) return null;

  const {
    title = 'Konfirmasi',
    message = '',
    confirmText = 'Ya, Lanjutkan',
    cancelText = 'Batal',
    destructive = false,
    hideCancel = false,
    icon,
    onConfirm,
    onCancel,
  } = config;

  const handleCancel = () => {
    onClose?.();
    if (typeof onCancel === 'function') {
      onCancel();
    }
  };

  const handleConfirm = () => {
    onClose?.();
    if (typeof onConfirm === 'function') {
      onConfirm();
    }
  };

  const resolvedIcon =
    icon || (destructive ? 'warning-outline' : 'help-circle-outline');

  return (
    <Modal
      visible={Boolean(config)}
      transparent
      animationType="fade"
      onRequestClose={handleCancel}
    >
      <Pressable style={styles.backdrop} onPress={handleCancel}>
        <Pressable style={styles.card} onPress={() => {}}>
          <View
            style={[
              styles.iconCircle,
              destructive ? styles.iconCircleDanger : styles.iconCirclePrimary,
            ]}
          >
            <Ionicons
              name={resolvedIcon}
              size={26}
              color={destructive ? '#DC2626' : '#006768'}
            />
          </View>

          <Text style={styles.title}>{title}</Text>
          {message ? <Text style={styles.message}>{message}</Text> : null}

          <View style={styles.actionsRow}>
            {!hideCancel ? (
              <TouchableOpacity
                style={styles.cancelBtn}
                onPress={handleCancel}
                activeOpacity={0.8}
              >
                <Text style={styles.cancelText}>{cancelText}</Text>
              </TouchableOpacity>
            ) : null}

            <TouchableOpacity
              style={[
                styles.confirmBtn,
                destructive ? styles.confirmBtnDanger : styles.confirmBtnPrimary,
              ]}
              onPress={handleConfirm}
              activeOpacity={0.85}
            >
              <Text style={styles.confirmText}>{confirmText}</Text>
            </TouchableOpacity>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(18, 28, 42, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  card: {
    width: '100%',
    maxWidth: 400,
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 22,
    alignItems: 'center',
    gap: 10,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.18,
        shadowRadius: 16,
      },
      android: { elevation: 8 },
      web: {
        boxShadow: '0px 12px 32px rgba(15, 23, 42, 0.2)',
      },
    }),
  },
  iconCircle: {
    width: 52,
    height: 52,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 2,
  },
  iconCirclePrimary: {
    backgroundColor: '#E6F4F1',
  },
  iconCircleDanger: {
    backgroundColor: '#FEE2E2',
  },
  title: {
    fontSize: 17,
    fontWeight: '700',
    color: '#121C2A',
    textAlign: 'center',
  },
  message: {
    fontSize: 13.5,
    lineHeight: 20,
    color: '#475569',
    textAlign: 'center',
    marginBottom: 6,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 10,
    width: '100%',
    marginTop: 6,
  },
  cancelBtn: {
    flex: 1,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  cancelText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#475569',
  },
  confirmBtn: {
    flex: 1,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  confirmBtnPrimary: {
    backgroundColor: '#006768',
  },
  confirmBtnDanger: {
    backgroundColor: '#DC2626',
  },
  confirmText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});

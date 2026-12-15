import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

export const POSYANDU_DATA_KEY = '@sip_posyandu_data_v1';
export const POSYANDU_SESSION_KEY = '@sip_posyandu_session_v1';

// Kunci lama untuk migrasi aman tanpa menghilangkan data yang sudah pernah disimpan
export const LEGACY_STORAGE_KEYS = {
  session: '@sip/session',
  balita: '@sip/balita',
  kunjungan: '@sip/kunjungan',
  users: '@sip/users',
  posyandu: '@sip/posyandu',
  laporanStatus: '@sip/laporan_status',
  readNotifications: '@sip/read_notifications',
};

function isWebStorageAvailable() {
  return (
    Platform.OS === 'web' &&
    typeof window !== 'undefined' &&
    typeof window.localStorage !== 'undefined'
  );
}

/**
 * Membaca string dari storage secara aman (Web: localStorage, Mobile: AsyncStorage).
 */
export async function getStorageItem(key) {
  if (isWebStorageAvailable()) {
    try {
      return window.localStorage.getItem(key);
    } catch (error) {
      console.warn(`[storage] Gagal membaca localStorage (${key}):`, error?.message);
      return null;
    }
  }

  try {
    return await AsyncStorage.getItem(key);
  } catch (error) {
    console.warn(`[storage] Gagal membaca AsyncStorage (${key}):`, error?.message);
    return null;
  }
}

/**
 * Menyimpan string ke storage secara aman.
 * Di Web menulis langsung secara sinkron ke window.localStorage agar F5 seketika tetap aman.
 */
export async function setStorageItem(key, value) {
  const stringVal = typeof value === 'string' ? value : JSON.stringify(value);

  if (isWebStorageAvailable()) {
    try {
      window.localStorage.setItem(key, stringVal);
      return true;
    } catch (error) {
      console.warn(`[storage] Gagal menyimpan localStorage (${key}):`, error?.message);
      return false;
    }
  }

  try {
    await AsyncStorage.setItem(key, stringVal);
    return true;
  } catch (error) {
    console.warn(`[storage] Gagal menyimpan AsyncStorage (${key}):`, error?.message);
    return false;
  }
}

/**
 * Menghapus SATU kunci spesifik dari storage (TIDAK pernah memanggil clear()).
 */
export async function removeStorageItem(key) {
  if (isWebStorageAvailable()) {
    try {
      window.localStorage.removeItem(key);
      return true;
    } catch (error) {
      console.warn(`[storage] Gagal menghapus localStorage (${key}):`, error?.message);
      return false;
    }
  }

  try {
    await AsyncStorage.removeItem(key);
    return true;
  } catch (error) {
    console.warn(`[storage] Gagal menghapus AsyncStorage (${key}):`, error?.message);
    return false;
  }
}

export async function getJsonItem(key) {
  const raw = await getStorageItem(key);
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch (error) {
    console.warn(`[storage] JSON rusak pada (${key}):`, error?.message);
    return null;
  }
}

export async function setJsonItem(key, data) {
  try {
    const serialized = JSON.stringify(data);
    return await setStorageItem(key, serialized);
  } catch (error) {
    console.warn(`[storage] Gagal serialize JSON (${key}):`, error?.message);
    return false;
  }
}

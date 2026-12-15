import {
  getStorageItem,
  removeStorageItem,
  setStorageItem,
} from '../utils/storage';

/**
 * URL default Firebase Realtime Database (isi di sini agar Web & Mobile otomatis terhubung
 * ke database cloud yang sama tanpa perlu mengetik ulang di HP).
 * Contoh: 'https://nama-proyek-default-rtdb.asia-southeast1.firebasedatabase.app'
 * Bisa juga diisi lewat env EXPO_PUBLIC_FIREBASE_URL atau langsung di layar Profil Akun.
 */
export const DEFAULT_FIREBASE_URL = process.env.EXPO_PUBLIC_FIREBASE_URL || 'https://posyandu-sesandan-default-rtdb.asia-southeast1.firebasedatabase.app/';

export const FIREBASE_URL_STORAGE_KEY = '@sip_firebase_url_v1';

/**
 * Membersihkan URL Firebase agar konsisten tanpa trailing slash atau akhiran .json.
 */
export function normalizeFirebaseUrl(rawUrl) {
  let clean = String(rawUrl || '').trim();
  if (!clean) return '';
  clean = clean.replace(/\/posyandu_shared\.json.*$/i, '');
  clean = clean.replace(/\.json$/i, '');
  clean = clean.replace(/\/+$/, '');
  return clean;
}

export function isValidFirebaseUrl(url) {
  const clean = normalizeFirebaseUrl(url);
  if (!clean) return false;
  return /^https:\/\/[a-zA-Z0-9.-]+(\.[a-zA-Z]{2,})(:\d+)?(\/.*)?$/.test(clean);
}

export async function getSavedFirebaseUrl() {
  const stored = await getStorageItem(FIREBASE_URL_STORAGE_KEY);
  const cleanStored = normalizeFirebaseUrl(stored);
  if (cleanStored) {
    return cleanStored;
  }
  return normalizeFirebaseUrl(DEFAULT_FIREBASE_URL);
}

export async function saveFirebaseUrl(rawUrl) {
  const clean = normalizeFirebaseUrl(rawUrl);
  if (!clean) {
    await removeStorageItem(FIREBASE_URL_STORAGE_KEY);
    return '';
  }
  await setStorageItem(FIREBASE_URL_STORAGE_KEY, clean);
  return clean;
}

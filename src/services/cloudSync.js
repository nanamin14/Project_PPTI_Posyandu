import {
  isValidFirebaseUrl,
  normalizeFirebaseUrl,
} from '../config/cloudConfig';

function buildSharedEndpoint(baseUrl) {
  const cleanUrl = normalizeFirebaseUrl(baseUrl);
  if (!cleanUrl) {
    throw new Error('URL Firebase belum diisi.');
  }
  if (!isValidFirebaseUrl(cleanUrl)) {
    throw new Error(
      'Format URL Firebase tidak valid. Pastikan diawali https:// (contoh: https://proyek-rtdb.firebasedatabase.app).'
    );
  }
  return `${cleanUrl}/posyandu_shared.json`;
}

/**
 * Membaca seluruh objek data bersama dari Firebase Realtime Database REST API (GET).
 */
export async function fetchCloudData(baseUrl) {
  try {
    const endpoint = buildSharedEndpoint(baseUrl);
    const response = await fetch(endpoint, {
      method: 'GET',
      headers: {
        Accept: 'application/json',
      },
      cache: 'no-store',
    });

    if (!response.ok) {
      let detail = `HTTP ${response.status}`;
      try {
        const errText = await response.text();
        if (errText) detail = `${detail}: ${errText.slice(0, 120)}`;
      } catch {
        // abaikan
      }
      return { ok: false, error: detail, data: null };
    }

    const data = await response.json();
    return { ok: true, data: data || null, error: null };
  } catch (error) {
    return {
      ok: false,
      error:
        error?.message ||
        'Gagal terhubung ke Firebase Realtime Database. Periksa koneksi internet & URL.',
      data: null,
    };
  }
}

/**
 * Menulis objek data bersama ke Firebase Realtime Database REST API (PUT).
 * Struktur: balitaList, kunjunganList, usersList, posyanduList, laporanStatusMap,
 * readNotificationIds, dan updatedAt (timestamp ms).
 */
export async function pushCloudData(baseUrl, snapshot) {
  try {
    const endpoint = buildSharedEndpoint(baseUrl);
    const payload = {
      balitaList: Array.isArray(snapshot.balitaList) ? snapshot.balitaList : [],
      kunjunganList: Array.isArray(snapshot.kunjunganList)
        ? snapshot.kunjunganList
        : [],
      usersList: Array.isArray(snapshot.usersList) ? snapshot.usersList : [],
      posyanduList: Array.isArray(snapshot.posyanduList)
        ? snapshot.posyanduList
        : [],
      laporanStatusMap:
        snapshot.laporanStatusMap && typeof snapshot.laporanStatusMap === 'object'
          ? snapshot.laporanStatusMap
          : {},
      readNotificationIds: Array.isArray(snapshot.readNotificationIds)
        ? snapshot.readNotificationIds
        : [],
      updatedAt: Number(snapshot.updatedAt) || Date.now(),
    };

    const response = await fetch(endpoint, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      let detail = `HTTP ${response.status}`;
      try {
        const errText = await response.text();
        if (errText) detail = `${detail}: ${errText.slice(0, 120)}`;
      } catch {
        // abaikan
      }
      return { ok: false, error: detail };
    }

    return { ok: true, updatedAt: payload.updatedAt, error: null };
  } catch (error) {
    return {
      ok: false,
      error:
        error?.message ||
        'Gagal mengirim data ke Firebase Realtime Database.',
    };
  }
}

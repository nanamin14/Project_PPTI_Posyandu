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

/**
 * Menggabungkan dua array berdasarkan field ID unik (tanpa menimpa item yang hanya ada di satu sisi).
 * Jika ID sama, memilih versi dengan updatedAt lebih baru (atau fallback ke sisi yang lebih baru).
 */
function mergeArrayById(localArr = [], remoteArr = [], idField, preferRemoteOnTie = true) {
  const safeLocal = Array.isArray(localArr) ? localArr : [];
  const safeRemote = Array.isArray(remoteArr) ? remoteArr : [];
  const map = new Map();

  safeLocal.forEach((item) => {
    if (!item || item[idField] === undefined || item[idField] === null) return;
    map.set(String(item[idField]), item);
  });

  safeRemote.forEach((remoteItem) => {
    if (!remoteItem || remoteItem[idField] === undefined || remoteItem[idField] === null) {
      return;
    }
    const key = String(remoteItem[idField]);
    const existing = map.get(key);
    if (!existing) {
      map.set(key, remoteItem);
      return;
    }
    const localItemTs = Number(existing.updatedAt || 0);
    const remoteItemTs = Number(remoteItem.updatedAt || 0);
    if (remoteItemTs > localItemTs) {
      map.set(key, remoteItem);
    } else if (localItemTs === remoteItemTs && preferRemoteOnTie) {
      map.set(key, remoteItem);
    }
  });

  return Array.from(map.values());
}

/**
 * Smart Merge dua arah untuk sinkronisasi awal (Web <-> Mobile):
 * Menggabungkan balitaList, kunjunganList, usersList, posyanduList, laporanStatusMap,
 * dan readNotificationIds berdasarkan ID unik agar data dari kedua perangkat tidak saling menimpa.
 */
export function smartMergeSnapshots(localSnapshot = {}, remoteSnapshot = {}) {
  const localTs = Number(localSnapshot?.updatedAt || 0);
  const remoteTs = Number(remoteSnapshot?.updatedAt || 0);
  const preferRemote = remoteTs >= localTs;

  const balitaList = mergeArrayById(
    localSnapshot.balitaList,
    remoteSnapshot.balitaList,
    'id_balita',
    preferRemote
  );

  const kunjunganList = mergeArrayById(
    localSnapshot.kunjunganList,
    remoteSnapshot.kunjunganList,
    'id_kunjungan',
    preferRemote
  ).sort((a, b) => {
    const keyA = `${a.tanggal || ''} ${a.waktu_catat || ''}`;
    const keyB = `${b.tanggal || ''} ${b.waktu_catat || ''}`;
    return keyB.localeCompare(keyA);
  });

  const usersList = mergeArrayById(
    localSnapshot.usersList,
    remoteSnapshot.usersList,
    'id',
    preferRemote
  );

  const posyanduList = mergeArrayById(
    localSnapshot.posyanduList,
    remoteSnapshot.posyanduList,
    'id_posyandu',
    preferRemote
  );

  const laporanStatusMap = preferRemote
    ? {
        ...(localSnapshot.laporanStatusMap || {}),
        ...(remoteSnapshot.laporanStatusMap || {}),
      }
    : {
        ...(remoteSnapshot.laporanStatusMap || {}),
        ...(localSnapshot.laporanStatusMap || {}),
      };

  const readNotificationIds = Array.from(
    new Set([
      ...(Array.isArray(localSnapshot.readNotificationIds)
        ? localSnapshot.readNotificationIds
        : []),
      ...(Array.isArray(remoteSnapshot.readNotificationIds)
        ? remoteSnapshot.readNotificationIds
        : []),
    ])
  );

  return {
    balitaList,
    kunjunganList,
    usersList,
    posyanduList,
    laporanStatusMap,
    readNotificationIds,
    updatedAt: Math.max(localTs, remoteTs, Date.now()),
  };
}

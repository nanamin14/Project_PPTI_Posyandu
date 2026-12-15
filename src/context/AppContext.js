import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { AppState, Platform } from 'react-native';
import * as api from '../services/api';
import ToastBanner from '../components/ToastBanner';
import ConfirmModal from '../components/ConfirmModal';
import {
  getSavedFirebaseUrl,
  isValidFirebaseUrl,
  normalizeFirebaseUrl,
  saveFirebaseUrl,
} from '../config/cloudConfig';
import {
  fetchCloudData,
  pushCloudData,
  smartMergeSnapshots,
} from '../services/cloudSync';
import {
  LEGACY_STORAGE_KEYS,
  POSYANDU_DATA_KEY,
  POSYANDU_SESSION_KEY,
  getJsonItem,
  removeStorageItem,
  setJsonItem,
} from '../utils/storage';
import {
  INITIAL_BALITA_LIST,
  INITIAL_POSYANDU_LIST,
  POSYANDU_KADER,
  SEED_KUNJUNGAN,
  SEED_USERS,
  computeLaporanBulanan,
  ensureDefaultUsers,
  formatTanggalLahirDisplay,
  hitungStatusGizi,
  hitungUmurBulan,
  toIsoDate,
} from './posyanduData';

const DEFAULT_SNAPSHOT = {
  usersList: SEED_USERS,
  posyanduList: INITIAL_POSYANDU_LIST,
  balitaList: INITIAL_BALITA_LIST,
  kunjunganList: SEED_KUNJUNGAN,
  laporanStatusMap: {},
  readNotificationIds: [],
  updatedAt: 0,
};

function mergeWithDefaults(raw = {}) {
  const safe = raw && typeof raw === 'object' ? raw : {};
  return {
    usersList: ensureDefaultUsers(
      Array.isArray(safe.usersList) ? safe.usersList : SEED_USERS
    ),
    posyanduList: Array.isArray(safe.posyanduList)
      ? safe.posyanduList
      : INITIAL_POSYANDU_LIST,
    balitaList: Array.isArray(safe.balitaList)
      ? safe.balitaList
      : INITIAL_BALITA_LIST,
    kunjunganList: Array.isArray(safe.kunjunganList)
      ? safe.kunjunganList
      : SEED_KUNJUNGAN,
    laporanStatusMap:
      safe.laporanStatusMap && typeof safe.laporanStatusMap === 'object'
        ? safe.laporanStatusMap
        : {},
    readNotificationIds: Array.isArray(safe.readNotificationIds)
      ? safe.readNotificationIds
      : [],
    updatedAt: Number(safe.updatedAt) || 0,
  };
}

const AppContext = createContext(null);

export function AppProvider({ children }) {
  const [isHydrated, setIsHydrated] = useState(false);
  const isHydratedRef = useRef(false);

  const [currentUser, setCurrentUser] = useState(null);
  const [usersList, setUsersList] = useState(DEFAULT_SNAPSHOT.usersList);
  const [posyanduList, setPosyanduList] = useState(
    DEFAULT_SNAPSHOT.posyanduList
  );
  const [balitaList, setBalitaList] = useState(DEFAULT_SNAPSHOT.balitaList);
  const [kunjunganList, setKunjunganList] = useState(
    DEFAULT_SNAPSHOT.kunjunganList
  );
  const [laporanStatusMap, setLaporanStatusMap] = useState(
    DEFAULT_SNAPSHOT.laporanStatusMap
  );
  const [readNotificationIds, setReadNotificationIds] = useState(
    DEFAULT_SNAPSHOT.readNotificationIds
  );

  // Ref sinkron menyimpan snapshot terbaru agar setiap mutasi langsung menulis data utuh
  // ke POSYANDU_DATA_KEY tanpa menunggu siklus useEffect (anti-hilang saat F5 seketika).
  const dataRef = useRef({ ...DEFAULT_SNAPSHOT });

  // State & Ref Sinkronisasi Cloud (Firebase Realtime Database REST API)
  const [firebaseUrl, setFirebaseUrl] = useState('');
  const [cloudSyncStatus, setCloudSyncStatus] = useState('local'); // 'local' | 'syncing' | 'synced' | 'error'
  const [cloudSyncError, setCloudSyncError] = useState('');
  const [lastSyncedAt, setLastSyncedAt] = useState(0);

  const firebaseUrlRef = useRef('');
  const isSyncingWriteRef = useRef(false);
  const activeWritesCountRef = useRef(0);
  const isPollingRef = useRef(false);
  const lastSyncedAtRef = useRef(0);

  const [toast, setToast] = useState(null);
  const [confirmConfig, setConfirmConfig] = useState(null);
  const toastTimerRef = useRef(null);

  const hideToast = useCallback(() => {
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
      toastTimerRef.current = null;
    }
    setToast(null);
  }, []);

  const showToast = useCallback((message, type = 'success', options = {}) => {
    if (!message) return;
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
    }
    const duration = options.duration ?? 3400;
    setToast({
      id: Date.now(),
      message,
      type,
      title: options.title || '',
    });
    toastTimerRef.current = setTimeout(() => {
      setToast(null);
      toastTimerRef.current = null;
    }, duration);
  }, []);

  const hideConfirm = useCallback(() => {
    setConfirmConfig(null);
  }, []);

  const showConfirm = useCallback((config) => {
    setConfirmConfig(config);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const applySnapshotToState = useCallback((snapshot, persistLocal = true) => {
    const merged = mergeWithDefaults(snapshot);
    dataRef.current = merged;
    setUsersList(merged.usersList);
    setPosyanduList(merged.posyanduList);
    setBalitaList(merged.balitaList);
    setKunjunganList(merged.kunjunganList);
    setLaporanStatusMap(merged.laporanStatusMap);
    setReadNotificationIds(merged.readNotificationIds);
    if (merged.updatedAt) {
      lastSyncedAtRef.current = merged.updatedAt;
      setLastSyncedAt(merged.updatedAt);
    }
    if (persistLocal && isHydratedRef.current) {
      setJsonItem(POSYANDU_DATA_KEY, merged).catch(() => {});
    }
    return merged;
  }, []);

  const pushSnapshotToCloud = useCallback(async (url, snapshot) => {
    const cleanUrl = normalizeFirebaseUrl(url);
    if (!cleanUrl) return { ok: false, error: 'URL Firebase belum diatur.' };

    activeWritesCountRef.current += 1;
    isSyncingWriteRef.current = true;
    setCloudSyncStatus('syncing');

    try {
      const res = await pushCloudData(cleanUrl, snapshot);
      if (res.ok) {
        const ts = res.updatedAt || snapshot.updatedAt || Date.now();
        lastSyncedAtRef.current = Math.max(lastSyncedAtRef.current, ts);
        setLastSyncedAt(lastSyncedAtRef.current);
        setCloudSyncStatus('synced');
        setCloudSyncError('');
      } else {
        setCloudSyncStatus('error');
        setCloudSyncError(res.error || 'Gagal mengunggah ke Firebase.');
      }
      return res;
    } finally {
      activeWritesCountRef.current = Math.max(
        0,
        activeWritesCountRef.current - 1
      );
      if (activeWritesCountRef.current === 0) {
        isSyncingWriteRef.current = false;
      }
    }
  }, []);

  const syncWithCloud = useCallback(
    async (targetUrl, { silent = false, smartMerge = false } = {}) => {
      const cleanUrl = normalizeFirebaseUrl(
        targetUrl !== undefined ? targetUrl : firebaseUrlRef.current
      );
      if (!cleanUrl) {
        setCloudSyncStatus('local');
        setCloudSyncError('');
        return { ok: false, mode: 'local' };
      }

      if (isSyncingWriteRef.current) {
        return { ok: true, skipped: true };
      }

      if (!silent) {
        setCloudSyncStatus('syncing');
      }

      const remoteRes = await fetchCloudData(cleanUrl);
      if (!remoteRes.ok) {
        setCloudSyncStatus('error');
        setCloudSyncError(remoteRes.error || 'Gagal terhubung ke Firebase.');
        return remoteRes;
      }

      // Jika ada write baru yang mulai saat GET berlangsung, jangan timpa state lokal
      if (isSyncingWriteRef.current) {
        return { ok: true, skipped: true };
      }

      const remote = remoteRes.data;
      const local = dataRef.current;
      const localTs = Number(local.updatedAt || 0);
      const remoteTs = Number(remote?.updatedAt || 0);

      if (!remote || typeof remote !== 'object') {
        // Cloud masih kosong -> unggah data lokal sebagai data awal cloud
        const seeded = { ...local, updatedAt: localTs || Date.now() };
        dataRef.current = seeded;
        await setJsonItem(POSYANDU_DATA_KEY, seeded);
        return pushSnapshotToCloud(cleanUrl, seeded);
      }

      // Smart Merge / Union Merge pada sinkronisasi awal / manual agar data dari Web & HP
      // digabung berdasarkan ID unik tanpa saling menimpa
      if (smartMerge) {
        const merged = mergeWithDefaults(smartMergeSnapshots(local, remote));
        const sameIdSet = (a = [], b = [], field) => {
          if (a.length !== b.length) return false;
          const setB = new Set(b.map((x) => String(x?.[field])));
          return a.every((x) => setB.has(String(x?.[field])));
        };
        const remoteNeedsUpdate =
          !sameIdSet(merged.balitaList, remote.balitaList || [], 'id_balita') ||
          !sameIdSet(
            merged.kunjunganList,
            remote.kunjunganList || [],
            'id_kunjungan'
          ) ||
          !sameIdSet(merged.usersList, remote.usersList || [], 'id') ||
          !sameIdSet(
            merged.posyanduList,
            remote.posyanduList || [],
            'id_posyandu'
          ) ||
          merged.readNotificationIds.length !==
            (remote.readNotificationIds || []).length ||
          localTs > remoteTs;

        applySnapshotToState(merged, true);
        if (remoteNeedsUpdate) {
          return pushSnapshotToCloud(cleanUrl, merged);
        }
        lastSyncedAtRef.current = Math.max(lastSyncedAtRef.current, remoteTs);
        setLastSyncedAt(lastSyncedAtRef.current || Date.now());
        setCloudSyncStatus('synced');
        setCloudSyncError('');
        return { ok: true, direction: 'merge', updatedAt: merged.updatedAt };
      }

      // Polling rutin: terima versi cloud terbaru jika remoteTs lebih baru
      if (remoteTs > localTs || (localTs === 0 && remoteTs > 0)) {
        const mergedRemote = mergeWithDefaults({
          ...local,
          ...remote,
          updatedAt: remoteTs,
        });
        applySnapshotToState(mergedRemote, true);
        setCloudSyncStatus('synced');
        setCloudSyncError('');
        return { ok: true, direction: 'pull', updatedAt: remoteTs };
      }

      if (localTs > remoteTs) {
        return pushSnapshotToCloud(cleanUrl, local);
      }

      lastSyncedAtRef.current = Math.max(lastSyncedAtRef.current, remoteTs);
      setLastSyncedAt(lastSyncedAtRef.current || Date.now());
      setCloudSyncStatus('synced');
      setCloudSyncError('');
      return { ok: true, direction: 'noop', updatedAt: remoteTs };
    },
    [applySnapshotToState, pushSnapshotToCloud]
  );

  /**
   * Commit mutasi data secara atomik: perbarui dataRef, state React,
   * langsung simpan ke POSYANDU_DATA_KEY, lalu unggah ke Firebase jika terhubung.
   */
  const commitDataUpdate = useCallback(
    (updater) => {
      const prev = dataRef.current;
      const partial = typeof updater === 'function' ? updater(prev) : updater;
      const now = Date.now();
      const next = { ...prev, ...partial, updatedAt: now };
      dataRef.current = next;

      if (partial.usersList !== undefined) setUsersList(next.usersList);
      if (partial.posyanduList !== undefined) setPosyanduList(next.posyanduList);
      if (partial.balitaList !== undefined) setBalitaList(next.balitaList);
      if (partial.kunjunganList !== undefined)
        setKunjunganList(next.kunjunganList);
      if (partial.laporanStatusMap !== undefined)
        setLaporanStatusMap(next.laporanStatusMap);
      if (partial.readNotificationIds !== undefined)
        setReadNotificationIds(next.readNotificationIds);

      if (isHydratedRef.current) {
        setJsonItem(POSYANDU_DATA_KEY, next).catch(() => {});
        if (firebaseUrlRef.current) {
          pushSnapshotToCloud(firebaseUrlRef.current, next).catch(() => {});
        }
      }
      return next;
    },
    [pushSnapshotToCloud]
  );

  // ---------------------------------------------------------------------
  // Hydrate: baca data & sesi dari storage (dengan migrasi aman dari key lama).
  // Dilarang keras menulis data default ke storage sebelum baca selesai.
  // ---------------------------------------------------------------------
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        // 1. Pulihkan sesi login (prioritaskan POSYANDU_SESSION_KEY, fallback key lama)
        let savedSession = await getJsonItem(POSYANDU_SESSION_KEY);
        if (!savedSession) {
          const legacySession = await getJsonItem(LEGACY_STORAGE_KEYS.session);
          if (legacySession?.currentUser) {
            savedSession = legacySession;
            await setJsonItem(POSYANDU_SESSION_KEY, legacySession);
          }
        }

        // 2. Pulihkan data utama dari POSYANDU_DATA_KEY (atau migrasi aman dari key lama)
        const existingData = await getJsonItem(POSYANDU_DATA_KEY);
        let hydratedSnapshot;
        let shouldPersistAfterRead = false;

        if (existingData && typeof existingData === 'object') {
          hydratedSnapshot = mergeWithDefaults(existingData);
          // Jika ada field baru yang belum ada di data lama, lengkapi tanpa menimpa data yang sudah ada
          const hasMissingField = Object.keys(DEFAULT_SNAPSHOT).some(
            (k) => existingData[k] === undefined
          );
          shouldPersistAfterRead = hasMissingField;
        } else {
          // Cek apakah ada data dari key versi lama (@sip/balita, dll.) agar tidak hilang
          const [
            legacyUsers,
            legacyPosyandu,
            legacyBalita,
            legacyKunjungan,
            legacyLaporanStatus,
            legacyReadNotifs,
          ] = await Promise.all([
            getJsonItem(LEGACY_STORAGE_KEYS.users),
            getJsonItem(LEGACY_STORAGE_KEYS.posyandu),
            getJsonItem(LEGACY_STORAGE_KEYS.balita),
            getJsonItem(LEGACY_STORAGE_KEYS.kunjungan),
            getJsonItem(LEGACY_STORAGE_KEYS.laporanStatus),
            getJsonItem(LEGACY_STORAGE_KEYS.readNotifications),
          ]);

          hydratedSnapshot = mergeWithDefaults({
            usersList: Array.isArray(legacyUsers) ? legacyUsers : undefined,
            posyanduList: Array.isArray(legacyPosyandu)
              ? legacyPosyandu
              : undefined,
            balitaList: Array.isArray(legacyBalita) ? legacyBalita : undefined,
            kunjunganList: Array.isArray(legacyKunjungan)
              ? legacyKunjungan
              : undefined,
            laporanStatusMap:
              legacyLaporanStatus && typeof legacyLaporanStatus === 'object'
                ? legacyLaporanStatus
                : undefined,
            readNotificationIds: Array.isArray(legacyReadNotifs)
              ? legacyReadNotifs
              : undefined,
          });
          shouldPersistAfterRead = true;
        }

        // Jika mode online (Supabase/REST) aktif, sinkronkan dari server
        if (api.getApiMode() !== 'local') {
          try {
            const [onlineUsers, onlinePosyandu, onlineBalita, onlineKunjungan] =
              await Promise.all([
                api.manageUsers('list'),
                api.getPosyandu(),
                api.getBalita(),
                api.getKunjungan(),
              ]);
            hydratedSnapshot = mergeWithDefaults({
              ...hydratedSnapshot,
              usersList: Array.isArray(onlineUsers)
                ? onlineUsers
                : hydratedSnapshot.usersList,
              posyanduList: Array.isArray(onlinePosyandu)
                ? onlinePosyandu
                : hydratedSnapshot.posyanduList,
              balitaList: Array.isArray(onlineBalita)
                ? onlineBalita
                : hydratedSnapshot.balitaList,
              kunjunganList: Array.isArray(onlineKunjungan)
                ? onlineKunjungan
                : hydratedSnapshot.kunjunganList,
            });
            shouldPersistAfterRead = true;
          } catch (onlineErr) {
            console.warn(
              '[AppContext] Sinkronisasi online gagal, memakai data lokal:',
              onlineErr?.message
            );
          }
        }

        if (cancelled) return;

        // Terapkan snapshot hasil baca ke ref & state
        dataRef.current = hydratedSnapshot;
        setUsersList(hydratedSnapshot.usersList);
        setPosyanduList(hydratedSnapshot.posyanduList);
        setBalitaList(hydratedSnapshot.balitaList);
        setKunjunganList(hydratedSnapshot.kunjunganList);
        setLaporanStatusMap(hydratedSnapshot.laporanStatusMap);
        setReadNotificationIds(hydratedSnapshot.readNotificationIds);

        if (savedSession?.currentUser) {
          // Pastikan info currentUser selaras jika ada pembaruan di usersList
          const freshUser =
            hydratedSnapshot.usersList.find(
              (u) => u.id === savedSession.currentUser.id
            ) || savedSession.currentUser;
          setCurrentUser(freshUser);
        }

        // Tandai terhidrasi SEBELUM menulis hasil migrasi/inisialisasi pertama kali
        isHydratedRef.current = true;
        lastSyncedAtRef.current = Number(hydratedSnapshot.updatedAt || 0);
        if (hydratedSnapshot.updatedAt) {
          setLastSyncedAt(hydratedSnapshot.updatedAt);
        }
        if (shouldPersistAfterRead) {
          await setJsonItem(POSYANDU_DATA_KEY, hydratedSnapshot);
        }

        // 3. Muat URL Firebase tersimpan lalu lakukan Smart Merge dua arah jika tersedia
        const savedCloudUrl = await getSavedFirebaseUrl();
        if (!cancelled && savedCloudUrl) {
          firebaseUrlRef.current = savedCloudUrl;
          setFirebaseUrl(savedCloudUrl);
          syncWithCloud(savedCloudUrl, { silent: false, smartMerge: true }).catch(
            () => {}
          );
        }
      } catch (error) {
        console.warn('[AppContext] Gagal memuat data awal:', error?.message);
        isHydratedRef.current = true;
      } finally {
        if (!cancelled) {
          setIsHydrated(true);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [syncWithCloud]);

  // ---------------------------------------------------------------------
  // Polling Otomatis 4 Detik (Web <-> Mobile Real-Time Sync) saat aktif
  // ---------------------------------------------------------------------
  useEffect(() => {
    if (!isHydrated || !firebaseUrl) return undefined;

    const tick = async () => {
      if (isSyncingWriteRef.current || isPollingRef.current) return;
      if (
        Platform.OS === 'web' &&
        typeof document !== 'undefined' &&
        document.visibilityState === 'hidden'
      ) {
        return;
      }
      if (Platform.OS !== 'web' && AppState.currentState !== 'active') {
        return;
      }

      isPollingRef.current = true;
      try {
        await syncWithCloud(firebaseUrlRef.current, { silent: true });
      } finally {
        isPollingRef.current = false;
      }
    };

    const intervalId = setInterval(tick, 4000);
    return () => clearInterval(intervalId);
  }, [isHydrated, firebaseUrl, syncWithCloud]);

  // ---------------------------------------------------------------------
  // Pengaturan Cloud Sync dari UI (ProfilScreen)
  // ---------------------------------------------------------------------
  const saveAndConnectCloud = useCallback(
    async (rawUrl) => {
      const clean = normalizeFirebaseUrl(rawUrl);
      if (!clean) {
        await saveFirebaseUrl('');
        firebaseUrlRef.current = '';
        setFirebaseUrl('');
        setCloudSyncStatus('local');
        setCloudSyncError('');
        return { ok: true, mode: 'local' };
      }
      if (!isValidFirebaseUrl(clean)) {
        const errMsg =
          'Format URL Firebase tidak valid. Contoh: https://nama-proyek-default-rtdb.asia-southeast1.firebasedatabase.app';
        setCloudSyncStatus('error');
        setCloudSyncError(errMsg);
        return { ok: false, error: errMsg };
      }

      await saveFirebaseUrl(clean);
      firebaseUrlRef.current = clean;
      setFirebaseUrl(clean);
      return syncWithCloud(clean, { silent: false, smartMerge: true });
    },
    [syncWithCloud]
  );

  const syncNow = useCallback(async () => {
    if (!firebaseUrlRef.current) {
      return {
        ok: false,
        error: 'URL Firebase belum diatur. Masukkan URL terlebih dahulu.',
      };
    }
    return syncWithCloud(firebaseUrlRef.current, {
      silent: false,
      smartMerge: true,
    });
  }, [syncWithCloud]);

  const disconnectCloud = useCallback(async () => {
    await saveFirebaseUrl('');
    firebaseUrlRef.current = '';
    setFirebaseUrl('');
    setCloudSyncStatus('local');
    setCloudSyncError('');
  }, []);

  // ---------------------------------------------------------------------
  // Sesi autentikasi (HANYA menyentuh POSYANDU_SESSION_KEY, TIDAK mereset data)
  // ---------------------------------------------------------------------
  const persistSession = async (user) => {
    await setJsonItem(POSYANDU_SESSION_KEY, {
      currentUser: user,
      userRole: user.role,
    });
  };

  const login = async ({ identifier, password, role }) => {
    // Jika mode online aktif, gunakan API server
    if (api.getApiMode() !== 'local') {
      const result = await api.loginUser({ identifier, password, role });
      if (result.ok) {
        setCurrentUser(result.user);
        await persistSession(result.user);
      }
      return result;
    }

    // Mode lokal: validasi dinamis terhadap seluruh usersList di AppContext
    // (mendukung input dengan/tanpa awalan '@', case-insensitive, dan akun tambahan Bidan)
    const clean = String(identifier || '')
      .trim()
      .replace(/^@+/, '')
      .toLowerCase();
    const cleanPass = String(password || '').trim();

    if (!clean) {
      const msg = 'Masukkan username atau email terlebih dahulu.';
      return { ok: false, error: msg, message: msg };
    }
    if (!cleanPass) {
      const msg = 'Masukkan kata sandi terlebih dahulu.';
      return { ok: false, error: msg, message: msg };
    }

    const list = ensureDefaultUsers(dataRef.current.usersList || SEED_USERS);
    const matched = list.find(
      (u) =>
        u.role === role &&
        (String(u.username || '').trim().toLowerCase() === clean ||
          String(u.email || '').trim().toLowerCase() === clean)
    );
    if (!matched) {
      const msg = 'Username/email tidak ditemukan untuk peran yang dipilih.';
      return { ok: false, error: msg, message: msg };
    }
    if (matched.status !== 'Aktif') {
      const msg =
        'Akun ini sedang dinonaktifkan oleh Bidan Desa. Hubungi Bidan untuk mengaktifkan kembali.';
      return { ok: false, error: msg, message: msg };
    }
    if (matched.password && cleanPass !== matched.password) {
      const msg = 'Kata sandi tidak sesuai.';
      return { ok: false, error: msg, message: msg };
    }

    setCurrentUser(matched);
    await persistSession(matched);
    return { ok: true, user: matched };
  };

  const loginDemo = async (role) => {
    const list = dataRef.current.usersList || SEED_USERS;
    const target =
      list.find((u) => u.role === role && u.status === 'Aktif') ||
      SEED_USERS.find((u) => u.role === role);
    setCurrentUser(target);
    await persistSession(target);
    return target;
  };

  const logout = async () => {
    // HANYA hapus sesi login & reset currentUser. Dilarang menghapus POSYANDU_DATA_KEY!
    setCurrentUser(null);
    await removeStorageItem(POSYANDU_SESSION_KEY);
    await removeStorageItem(LEGACY_STORAGE_KEYS.session);
  };

  // ---------------------------------------------------------------------
  // Pengguna & Posyandu (Kelola Pengguna Bidan) — simpan instan
  // ---------------------------------------------------------------------
  const tambahPengguna = ({
    namaLengkap,
    username,
    role,
    posyandu,
    email = '',
    nip = '',
    password = '',
  }) => {
    const clean = username.trim().toLowerCase();
    const newUser = {
      id: `usr-${Date.now()}`,
      namaLengkap: namaLengkap.trim(),
      username: clean,
      email: email.trim() || `${clean}@poskesdessesandan.id`,
      role,
      posyandu:
        role === 'bidan'
          ? 'Poskesdes Sesandan'
          : posyandu || POSYANDU_KADER.nama_posyandu,
      nip: role === 'bidan' ? nip || '19900415 201802 2 001' : undefined,
      status: 'Aktif',
      password,
    };

    commitDataUpdate((prev) => ({
      usersList: [newUser, ...prev.usersList],
    }));

    if (api.getApiMode() !== 'local') {
      api.manageUsers('create', newUser).catch(() => {});
    }
    return newUser;
  };

  const editPengguna = (id, updates) => {
    const cleanUpdates = { ...updates };
    if (!cleanUpdates.password) delete cleanUpdates.password;

    commitDataUpdate((prev) => ({
      usersList: prev.usersList.map((u) =>
        u.id === id ? { ...u, ...cleanUpdates } : u
      ),
    }));

    setCurrentUser((prev) => {
      if (prev && prev.id === id) {
        const updatedSelf = { ...prev, ...cleanUpdates };
        persistSession(updatedSelf).catch(() => {});
        return updatedSelf;
      }
      return prev;
    });

    if (api.getApiMode() !== 'local') {
      api.manageUsers('update', { id, ...cleanUpdates }).catch(() => {});
    }
  };

  const toggleStatusPengguna = (id) => {
    commitDataUpdate((prev) => ({
      usersList: prev.usersList.map((u) =>
        u.id === id
          ? {
              ...u,
              status: u.status === 'Aktif' ? 'Nonaktif' : 'Aktif',
              statusToggledByBidan: true,
              updatedAt: Date.now(),
            }
          : u
      ),
    }));

    if (api.getApiMode() !== 'local') {
      api.manageUsers('toggle', { id }).catch(() => {});
    }
  };

  const tambahPosyandu = ({ nama_posyandu, banjar, jadwal }) => {
    const currentPos = dataRef.current.posyanduList || [];
    const nextId =
      currentPos.reduce((max, p) => Math.max(max, Number(p.id_posyandu) || 0), 0) +
      1;
    const item = {
      id_posyandu: nextId,
      nama_posyandu: nama_posyandu.trim(),
      banjar: banjar.trim(),
      jadwal: (jadwal || '').trim() || 'Jadwal Bulanan Posyandu',
    };

    commitDataUpdate((prev) => ({
      posyanduList: [...prev.posyanduList, item],
    }));

    if (api.getApiMode() !== 'local') {
      api.createPosyandu(item).catch(() => {});
    }
    return item;
  };

  // ---------------------------------------------------------------------
  // Balita & Kunjungan — simpan instan ke POSYANDU_DATA_KEY
  // ---------------------------------------------------------------------
  const tambahBalita = ({
    nama_balita,
    tanggal_lahir,
    jenis_kelamin,
    nama_orang_tua,
  }) => {
    const currentBalita = dataRef.current.balitaList || [];
    const currentPos = dataRef.current.posyanduList || [];
    const nextId =
      currentBalita.reduce(
        (max, item) => Math.max(max, Number(item.id_balita) || 0),
        0
      ) + 1;
    const unit =
      currentPos.find((p) => p.nama_posyandu === currentUser?.posyandu) ||
      currentPos[0] ||
      POSYANDU_KADER;
    const newBalita = {
      id_balita: nextId,
      id_posyandu: unit.id_posyandu,
      nama_balita: nama_balita.trim(),
      tanggal_lahir: tanggal_lahir.trim(),
      jenis_kelamin,
      nama_orang_tua: nama_orang_tua.trim(),
      nama_posyandu: unit.banjar,
    };

    commitDataUpdate((prev) => ({
      balitaList: [newBalita, ...prev.balitaList],
    }));

    if (api.getApiMode() !== 'local') {
      api.createBalita(newBalita).catch(() => {});
    }
    return newBalita;
  };

  const updateBalita = (id, updatedData) => {
    const cleanPatch = {
      ...(updatedData.nama_balita !== undefined
        ? { nama_balita: updatedData.nama_balita.trim() }
        : {}),
      ...(updatedData.tanggal_lahir !== undefined
        ? { tanggal_lahir: updatedData.tanggal_lahir.trim() }
        : {}),
      ...(updatedData.jenis_kelamin !== undefined
        ? { jenis_kelamin: updatedData.jenis_kelamin }
        : {}),
      ...(updatedData.nama_orang_tua !== undefined
        ? { nama_orang_tua: updatedData.nama_orang_tua.trim() }
        : {}),
    };

    if (updatedData.nama_posyandu) {
      const currentPos = dataRef.current.posyanduList || [];
      const unit = currentPos.find(
        (p) =>
          p.banjar === updatedData.nama_posyandu ||
          p.nama_posyandu === updatedData.nama_posyandu
      );
      if (unit) {
        cleanPatch.id_posyandu = unit.id_posyandu;
        cleanPatch.nama_posyandu = unit.banjar;
      } else {
        cleanPatch.nama_posyandu = updatedData.nama_posyandu.trim();
      }
    }

    let updatedRecord = null;
    commitDataUpdate((prev) => ({
      balitaList: prev.balitaList.map((item) => {
        if (String(item.id_balita) === String(id)) {
          updatedRecord = { ...item, ...cleanPatch };
          return updatedRecord;
        }
        return item;
      }),
      kunjunganList: prev.kunjunganList.map((k) =>
        String(k.id_balita) === String(id)
          ? {
              ...k,
              ...(cleanPatch.nama_balita
                ? { nama_balita: cleanPatch.nama_balita }
                : {}),
              ...(cleanPatch.nama_orang_tua
                ? { nama_orang_tua: cleanPatch.nama_orang_tua }
                : {}),
              ...(cleanPatch.jenis_kelamin
                ? { jenis_kelamin: cleanPatch.jenis_kelamin }
                : {}),
            }
          : k
      ),
    }));

    if (api.getApiMode() !== 'local') {
      api.updateBalita(id, cleanPatch).catch(() => {});
    }
    return updatedRecord;
  };

  const deleteBalita = (id) => {
    commitDataUpdate((prev) => ({
      balitaList: prev.balitaList.filter(
        (item) => String(item.id_balita) !== String(id)
      ),
      kunjunganList: prev.kunjunganList.filter(
        (k) => String(k.id_balita) !== String(id)
      ),
    }));

    if (api.getApiMode() !== 'local') {
      api.deleteBalita(id).catch(() => {});
    }
  };

  const tambahKunjungan = ({
    id_kunjungan,
    balita,
    hadir,
    berat_badan,
    tinggi_badan,
    lingkar_kepala,
    lingkar_lengan,
    imunisasi_vitamin = [],
    catatan = '',
    rujuk_meja_5 = false,
  }) => {
    const now = new Date();
    const isoDate = toIsoDate(now);
    const umurBulan = hitungUmurBulan(balita.tanggal_lahir);
    const jam = `${String(now.getHours()).padStart(2, '0')}:${String(
      now.getMinutes()
    ).padStart(2, '0')}`;

    const gizi =
      hadir === 1
        ? hitungStatusGizi(
            umurBulan,
            berat_badan,
            tinggi_badan,
            balita.jenis_kelamin
          )
        : { status: 'Tidak Hadir', zScore: '-', perluPerhatian: false };

    const record = {
      id_kunjungan: id_kunjungan || `kunj-${Date.now()}`,
      id_balita: balita.id_balita,
      nama_balita: balita.nama_balita,
      nama_orang_tua: balita.nama_orang_tua,
      jenis_kelamin: balita.jenis_kelamin,
      umur_bulan: umurBulan,
      hadir,
      waktu_catat: jam,
      tanggal: isoDate,
      tanggalDisplay: formatTanggalLahirDisplay(isoDate),
      berat_badan: hadir === 1 ? Number(berat_badan) : 0,
      tinggi_badan: hadir === 1 ? Number(tinggi_badan) : 0,
      lingkar_kepala:
        hadir === 1 && lingkar_kepala ? Number(lingkar_kepala) : 0,
      lingkar_lengan:
        hadir === 1 && lingkar_lengan ? Number(lingkar_lengan) : 0,
      imunisasi_vitamin,
      catatan:
        catatan.trim() ||
        (hadir === 1
          ? 'Penimbangan dan pemeriksaan rutin Posyandu.'
          : 'Balita tidak hadir pada jadwal Posyandu hari ini.'),
      z_score: gizi.zScore,
      status_gizi: gizi.status,
      perlu_perhatian: Boolean(rujuk_meja_5 || gizi.perluPerhatian),
    };

    if (id_kunjungan) {
      commitDataUpdate((prev) => ({
        kunjunganList: prev.kunjunganList.map((k) =>
          String(k.id_kunjungan) === String(id_kunjungan)
            ? { ...k, ...record }
            : k
        ),
      }));
      if (api.getApiMode() !== 'local') {
        api.updateKunjungan(id_kunjungan, record).catch(() => {});
      }
    } else {
      commitDataUpdate((prev) => ({
        kunjunganList: [record, ...prev.kunjunganList],
      }));
      if (api.getApiMode() !== 'local') {
        api.createKunjungan(record).catch(() => {});
      }
    }
    return record;
  };

  const updateKunjungan = (idKunjungan, updatedData) => {
    let updatedRecord = null;
    commitDataUpdate((prev) => ({
      kunjunganList: prev.kunjunganList.map((k) => {
        if (String(k.id_kunjungan) === String(idKunjungan)) {
          updatedRecord = { ...k, ...updatedData };
          return updatedRecord;
        }
        return k;
      }),
    }));

    if (api.getApiMode() !== 'local') {
      api.updateKunjungan(idKunjungan, updatedData).catch(() => {});
    }
    return updatedRecord;
  };

  // ---------------------------------------------------------------------
  // Validasi laporan oleh Bidan — simpan instan
  // ---------------------------------------------------------------------
  const validasiLaporan = (idLaporan, nextStatus = 'Tervalidasi') => {
    commitDataUpdate((prev) => ({
      laporanStatusMap: { ...prev.laporanStatusMap, [idLaporan]: nextStatus },
    }));

    if (api.getApiMode() !== 'local') {
      api.setLaporanStatus(idLaporan, nextStatus).catch(() => {});
    }
  };

  // ---------------------------------------------------------------------
  // Data turunan (otomatis ikut berubah saat Kader menginput data)
  // ---------------------------------------------------------------------
  const riwayatKmsByBalita = useMemo(() => {
    const map = {};
    balitaList.forEach((b) => {
      map[b.id_balita] = [];
    });
    [...kunjunganList].reverse().forEach((k) => {
      if (k.hadir === 0) return;
      if (!map[k.id_balita]) map[k.id_balita] = [];
      map[k.id_balita].push(k);
    });
    Object.keys(map).forEach((id) => {
      map[id].sort((a, b) =>
        a.tanggal < b.tanggal ? -1 : a.tanggal > b.tanggal ? 1 : 0
      );
    });
    return map;
  }, [balitaList, kunjunganList]);

  const kunjunganHariIni = useMemo(() => {
    const today = toIsoDate();
    return kunjunganList.filter((k) => k.tanggal === today);
  }, [kunjunganList]);

  const laporanList = useMemo(
    () =>
      computeLaporanBulanan({
        balitaList,
        kunjunganList,
        usersList,
        statusMap: laporanStatusMap,
      }),
    [balitaList, kunjunganList, usersList, laporanStatusMap]
  );

  // ---------------------------------------------------------------------
  // Notifikasi Global (sinkron di seluruh header Kader & Bidan + permanen)
  // ---------------------------------------------------------------------
  const notifications = useMemo(() => {
    const isBidanRole = currentUser?.role === 'bidan';
    const pendingCount = laporanList.filter(
      (l) => l.status === 'Menunggu Validasi'
    ).length;
    const attentionCount = kunjunganList.filter(
      (k) => k.perlu_perhatian
    ).length;

    if (isBidanRole) {
      const items = [];
      if (pendingCount > 0) {
        items.push({
          id: `bidan-pending-${pendingCount}`,
          judul: 'Laporan Bulanan Menunggu Validasi',
          deskripsi: `${pendingCount} rekap laporan kegiatan posyandu siap divalidasi pada menu Rekap & Laporan.`,
          waktu: 'Terbaru',
          type: 'info',
        });
      }
      if (attentionCount > 0) {
        items.push({
          id: `bidan-attention-${attentionCount}`,
          judul: 'Balita Perlu Pemantauan Gizi',
          deskripsi: `Terdapat ${attentionCount} catatan kunjungan dengan status Waspada / BGM / Rujukan Meja 5.`,
          waktu: 'Pemantauan',
          type: 'warning',
        });
      }
      items.push({
        id: 'bidan-jadwal-aktif',
        judul: 'Jadwal Posyandu Poskesdes Sesandan Aktif',
        deskripsi:
          'Pelayanan Posyandu Banjar Sesandan Kaja & Tengah berjalan sesuai jadwal bulan ini.',
        waktu: 'Hari ini',
        type: 'info',
      });
      return items;
    }

    const items = [
      {
        id: 'kader-jadwal-aktif',
        judul: 'Jadwal Posyandu Hari Ini Aktif',
        deskripsi:
          'Pelayanan Meja 1 - Meja 5 di Poskesdes Sesandan sedang berlangsung.',
        waktu: 'Hari ini',
        type: 'info',
      },
    ];
    if (attentionCount > 0) {
      items.push({
        id: `kader-attention-${attentionCount}`,
        judul: 'Pengingat Tindak Lanjut Meja 5',
        deskripsi: `${attentionCount} catatan penimbangan perlu perhatian/rujukan Bidan Desa.`,
        waktu: 'Pemantauan',
        type: 'warning',
      });
    }
    return items;
  }, [currentUser?.role, laporanList, kunjunganList]);

  const unreadNotificationCount = useMemo(
    () =>
      notifications.filter((n) => !readNotificationIds.includes(n.id)).length,
    [notifications, readNotificationIds]
  );

  const markNotificationRead = useCallback(
    (id) => {
      if (!id) return;
      if (dataRef.current.readNotificationIds.includes(id)) return;
      commitDataUpdate((prev) => ({
        readNotificationIds: [...prev.readNotificationIds, id],
      }));
    },
    [commitDataUpdate]
  );

  const markAllNotificationsRead = useCallback(() => {
    const allIds = notifications.map((n) => n.id);
    const merged = Array.from(
      new Set([...dataRef.current.readNotificationIds, ...allIds])
    );
    if (merged.length === dataRef.current.readNotificationIds.length) return;
    commitDataUpdate({ readNotificationIds: merged });
  }, [notifications, commitDataUpdate]);

  const value = {
    isReady: isHydrated,
    isHydrated,
    currentUser,
    userRole: currentUser?.role || null,
    login,
    loginDemo,
    logout,
    usersList,
    tambahPengguna,
    editPengguna,
    toggleStatusPengguna,
    posyanduList,
    tambahPosyandu,
    balitaList,
    tambahBalita,
    updateBalita,
    deleteBalita,
    kunjunganList,
    kunjunganHariIni,
    riwayatKmsByBalita,
    tambahKunjungan,
    updateKunjungan,
    laporanList,
    validasiLaporan,
    notifications,
    readNotificationIds,
    unreadNotificationCount,
    markNotificationRead,
    markAllNotificationsRead,
    firebaseUrl,
    cloudSyncStatus,
    cloudSyncError,
    lastSyncedAt,
    saveAndConnectCloud,
    syncNow,
    disconnectCloud,
    showToast,
    hideToast,
    showConfirm,
    hideConfirm,
  };

  return (
    <AppContext.Provider value={value}>
      {children}
      <ToastBanner toast={toast} onDismiss={hideToast} />
      <ConfirmModal config={confirmConfig} onClose={hideConfirm} />
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useApp harus dipakai di dalam <AppProvider>');
  }
  return ctx;
}

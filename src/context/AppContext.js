import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as api from '../services/api';
import ToastBanner from '../components/ToastBanner';
import ConfirmModal from '../components/ConfirmModal';
import {
  INITIAL_BALITA_LIST,
  INITIAL_POSYANDU_LIST,
  POSYANDU_KADER,
  SEED_KUNJUNGAN,
  SEED_USERS,
  computeLaporanBulanan,
  formatTanggalLahirDisplay,
  hitungStatusGizi,
  hitungUmurBulan,
  toIsoDate,
} from './posyanduData';

const SESSION_KEY = '@sip/session';
const READ_NOTIF_KEY = '@sip/read_notifications';

const AppContext = createContext(null);

export function AppProvider({ children }) {
  const [isReady, setIsReady] = useState(false);
  const [currentUser, setCurrentUser] = useState(null);
  const [usersList, setUsersList] = useState(SEED_USERS);
  const [posyanduList, setPosyanduList] = useState(INITIAL_POSYANDU_LIST);
  const [balitaList, setBalitaList] = useState(INITIAL_BALITA_LIST);
  const [kunjunganList, setKunjunganList] = useState(SEED_KUNJUNGAN);
  const [laporanStatusMap, setLaporanStatusMap] = useState({});
  const [readNotificationIds, setReadNotificationIds] = useState([]);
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

  const showToast = useCallback(
    (message, type = 'success', options = {}) => {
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
    },
    []
  );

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

  // ---------------------------------------------------------------------
  // Hydrate: pulihkan sesi + data dari AsyncStorage / server saat aplikasi dibuka
  // ---------------------------------------------------------------------
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [
          rawSession,
          rawReadNotifs,
          users,
          posyandu,
          balita,
          kunjungan,
          statusMap,
        ] = await Promise.all([
          AsyncStorage.getItem(SESSION_KEY),
          AsyncStorage.getItem(READ_NOTIF_KEY),
          api.manageUsers('list'),
          api.getPosyandu(),
          api.getBalita(),
          api.getKunjungan(),
          api.getLaporanStatus(),
        ]);
        if (cancelled) return;
        setUsersList(users);
        setPosyanduList(posyandu);
        setBalitaList(balita);
        setKunjunganList(kunjungan);
        setLaporanStatusMap(statusMap || {});
        if (rawReadNotifs) {
          try {
            const parsedIds = JSON.parse(rawReadNotifs);
            if (Array.isArray(parsedIds)) setReadNotificationIds(parsedIds);
          } catch {
            // abaikan data rusak
          }
        }
        if (rawSession) {
          try {
            const parsed = JSON.parse(rawSession);
            if (parsed?.currentUser) setCurrentUser(parsed.currentUser);
          } catch {
            await AsyncStorage.removeItem(SESSION_KEY);
          }
        }
      } catch (error) {
        console.warn('[AppContext] Gagal memuat data awal:', error.message);
      } finally {
        if (!cancelled) setIsReady(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // ---------------------------------------------------------------------
  // Sesi autentikasi
  // ---------------------------------------------------------------------
  const persistSession = async (user) => {
    await AsyncStorage.setItem(
      SESSION_KEY,
      JSON.stringify({ currentUser: user, userRole: user.role })
    );
  };

  const login = async ({ identifier, password, role }) => {
    const result = await api.loginUser({ identifier, password, role });
    if (result.ok) {
      setCurrentUser(result.user);
      await persistSession(result.user);
    }
    return result;
  };

  const loginDemo = async (role) => {
    const target =
      usersList.find((u) => u.role === role && u.status === 'Aktif') ||
      SEED_USERS.find((u) => u.role === role);
    setCurrentUser(target);
    await persistSession(target);
    return target;
  };

  const logout = async () => {
    setCurrentUser(null);
    try {
      await AsyncStorage.removeItem(SESSION_KEY);
    } catch {
      // Abaikan error penyimpanan, sesi memori sudah dikosongkan
    }
    if (
      Platform.OS === 'web' &&
      typeof window !== 'undefined' &&
      window.localStorage
    ) {
      try {
        window.localStorage.removeItem(SESSION_KEY);
      } catch {
        // Abaikan jika localStorage dibatasi browser
      }
    }
  };

  // ---------------------------------------------------------------------
  // Pengguna & Posyandu (Kelola Pengguna Bidan)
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
    setUsersList((prev) => [newUser, ...prev]);
    api.manageUsers('create', newUser).catch(() => {});
    return newUser;
  };

  const editPengguna = (id, updates) => {
    const cleanUpdates = { ...updates };
    if (!cleanUpdates.password) delete cleanUpdates.password;
    setUsersList((prev) =>
      prev.map((u) => (u.id === id ? { ...u, ...cleanUpdates } : u))
    );
    setCurrentUser((prev) =>
      prev && prev.id === id ? { ...prev, ...cleanUpdates } : prev
    );
    api.manageUsers('update', { id, ...cleanUpdates }).catch(() => {});
  };

  const toggleStatusPengguna = (id) => {
    setUsersList((prev) =>
      prev.map((u) =>
        u.id === id
          ? { ...u, status: u.status === 'Aktif' ? 'Nonaktif' : 'Aktif' }
          : u
      )
    );
    api.manageUsers('toggle', { id }).catch(() => {});
  };

  const tambahPosyandu = ({ nama_posyandu, banjar, jadwal }) => {
    const nextId =
      posyanduList.reduce((max, p) => Math.max(max, p.id_posyandu), 0) + 1;
    const item = {
      id_posyandu: nextId,
      nama_posyandu: nama_posyandu.trim(),
      banjar: banjar.trim(),
      jadwal: (jadwal || '').trim() || 'Jadwal Bulanan Posyandu',
    };
    setPosyanduList((prev) => [...prev, item]);
    api.createPosyandu(item).catch(() => {});
    return item;
  };

  // ---------------------------------------------------------------------
  // Balita & Kunjungan (diinput Kader)
  // ---------------------------------------------------------------------
  const tambahBalita = ({
    nama_balita,
    tanggal_lahir,
    jenis_kelamin,
    nama_orang_tua,
  }) => {
    const nextId =
      balitaList.reduce((max, item) => Math.max(max, item.id_balita), 0) + 1;
    const unit =
      posyanduList.find((p) => p.nama_posyandu === currentUser?.posyandu) ||
      posyanduList[0] ||
      POSYANDU_KADER;
    const newBalita = {
      id_balita: nextId,
      id_posyandu: unit.id_posyandu,
      nama_balita,
      tanggal_lahir,
      jenis_kelamin,
      nama_orang_tua,
      nama_posyandu: unit.banjar,
    };
    setBalitaList((prev) => [newBalita, ...prev]);
    api.createBalita(newBalita).catch(() => {});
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
      const unit = posyanduList.find(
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
    setBalitaList((prev) =>
      prev.map((item) => {
        if (String(item.id_balita) === String(id)) {
          updatedRecord = { ...item, ...cleanPatch };
          return updatedRecord;
        }
        return item;
      })
    );

    // Sinkronkan identitas balita di riwayat kunjungan agar Beranda/Grafik/Laporan ikut terbarui
    setKunjunganList((prev) =>
      prev.map((k) =>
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
      )
    );

    api.updateBalita(id, cleanPatch).catch(() => {});
    return updatedRecord;
  };

  const deleteBalita = (id) => {
    setBalitaList((prev) =>
      prev.filter((item) => String(item.id_balita) !== String(id))
    );
    setKunjunganList((prev) =>
      prev.filter((k) => String(k.id_balita) !== String(id))
    );
    api.deleteBalita(id).catch(() => {});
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
      setKunjunganList((prev) =>
        prev.map((k) =>
          String(k.id_kunjungan) === String(id_kunjungan)
            ? { ...k, ...record }
            : k
        )
      );
      api.updateKunjungan(id_kunjungan, record).catch(() => {});
    } else {
      setKunjunganList((prev) => [record, ...prev]);
      api.createKunjungan(record).catch(() => {});
    }
    return record;
  };

  const updateKunjungan = (idKunjungan, updatedData) => {
    let updatedRecord = null;
    setKunjunganList((prev) =>
      prev.map((k) => {
        if (String(k.id_kunjungan) === String(idKunjungan)) {
          updatedRecord = { ...k, ...updatedData };
          return updatedRecord;
        }
        return k;
      })
    );
    api.updateKunjungan(idKunjungan, updatedData).catch(() => {});
    return updatedRecord;
  };

  // ---------------------------------------------------------------------
  // Validasi laporan oleh Bidan
  // ---------------------------------------------------------------------
  const validasiLaporan = (idLaporan, nextStatus = 'Tervalidasi') => {
    setLaporanStatusMap((prev) => ({ ...prev, [idLaporan]: nextStatus }));
    api.setLaporanStatus(idLaporan, nextStatus).catch(() => {});
  };

  // ---------------------------------------------------------------------
  // Data turunan (otomatis ikut berubah saat Kader menginput data)
  // ---------------------------------------------------------------------
  const riwayatKmsByBalita = useMemo(() => {
    const map = {};
    balitaList.forEach((b) => {
      map[b.id_balita] = [];
    });
    // list newest-first -> balik agar urutan kronologis, lalu urutkan stabil
    [...kunjunganList].reverse().forEach((k) => {
      if (k.hadir === 0) return;
      if (!map[k.id_balita]) map[k.id_balita] = [];
      map[k.id_balita].push(k);
    });
    Object.keys(map).forEach((id) => {
      map[id].sort((a, b) => (a.tanggal < b.tanggal ? -1 : a.tanggal > b.tanggal ? 1 : 0));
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
    const attentionCount = kunjunganList.filter((k) => k.perlu_perhatian).length;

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

    // Notifikasi untuk Kader Posyandu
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

  const persistReadNotifs = useCallback((ids) => {
    AsyncStorage.setItem(READ_NOTIF_KEY, JSON.stringify(ids)).catch(() => {});
  }, []);

  const markNotificationRead = useCallback(
    (id) => {
      if (!id) return;
      setReadNotificationIds((prev) => {
        if (prev.includes(id)) return prev;
        const next = [...prev, id];
        persistReadNotifs(next);
        return next;
      });
    },
    [persistReadNotifs]
  );

  const markAllNotificationsRead = useCallback(() => {
    setReadNotificationIds((prev) => {
      const merged = Array.from(
        new Set([...prev, ...notifications.map((n) => n.id)])
      );
      if (merged.length === prev.length) return prev;
      persistReadNotifs(merged);
      return merged;
    });
  }, [notifications, persistReadNotifs]);

  const value = {
    isReady,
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

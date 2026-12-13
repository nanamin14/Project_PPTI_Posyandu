import React, {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as api from '../services/api';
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

const AppContext = createContext(null);

export function AppProvider({ children }) {
  const [isReady, setIsReady] = useState(false);
  const [currentUser, setCurrentUser] = useState(null);
  const [usersList, setUsersList] = useState(SEED_USERS);
  const [posyanduList, setPosyanduList] = useState(INITIAL_POSYANDU_LIST);
  const [balitaList, setBalitaList] = useState(INITIAL_BALITA_LIST);
  const [kunjunganList, setKunjunganList] = useState(SEED_KUNJUNGAN);
  const [laporanStatusMap, setLaporanStatusMap] = useState({});

  // ---------------------------------------------------------------------
  // Hydrate: pulihkan sesi + data dari AsyncStorage / server saat aplikasi dibuka
  // ---------------------------------------------------------------------
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [rawSession, users, posyandu, balita, kunjungan, statusMap] =
          await Promise.all([
            AsyncStorage.getItem(SESSION_KEY),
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
    await AsyncStorage.removeItem(SESSION_KEY);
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

  const tambahKunjungan = ({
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
      id_kunjungan: `kunj-${Date.now()}`,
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

    setKunjunganList((prev) => [record, ...prev]);
    api.createKunjungan(record).catch(() => {});
    return record;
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
    kunjunganList,
    kunjunganHariIni,
    riwayatKmsByBalita,
    tambahKunjungan,
    laporanList,
    validasiLaporan,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useApp harus dipakai di dalam <AppProvider>');
  }
  return ctx;
}

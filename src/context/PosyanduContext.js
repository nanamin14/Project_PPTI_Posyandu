import React, { createContext, useContext, useMemo, useState } from 'react';

export const POSYANDU_KADER = {
  id_posyandu: 1,
  nama_posyandu: 'Posyandu Banjar Sesandan Kaja',
  banjar: 'Banjar Sesandan Kaja',
  poskesdes: 'Poskesdes Sesandan',
};

const BULAN_PENDEK = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'Mei',
  'Jun',
  'Jul',
  'Agu',
  'Sep',
  'Okt',
  'Nov',
  'Des',
];

const BULAN_PANJANG = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

const HARI_PANJANG = [
  'Minggu',
  'Senin',
  'Selasa',
  'Rabu',
  'Kamis',
  'Jumat',
  'Sabtu',
];

export function hitungUmurBulan(tanggalLahir) {
  const parts = String(tanggalLahir || '')
    .split('-')
    .map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return 0;
  const [tahun, bulan, hari] = parts;
  const lahir = new Date(tahun, bulan - 1, hari);
  const sekarang = new Date();
  let totalBulan =
    (sekarang.getFullYear() - lahir.getFullYear()) * 12 +
    (sekarang.getMonth() - lahir.getMonth());
  if (sekarang.getDate() < lahir.getDate()) {
    totalBulan -= 1;
  }
  return Math.max(0, totalBulan);
}

export function formatTanggalLahirDisplay(tanggalLahir) {
  const parts = String(tanggalLahir || '')
    .split('-')
    .map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return tanggalLahir || '-';
  const [tahun, bulan, hari] = parts;
  return `${hari} ${BULAN_PENDEK[(bulan - 1 + 12) % 12]} ${tahun}`;
}

export function formatTanggalIndonesia(date = new Date()) {
  return `${HARI_PANJANG[date.getDay()]}, ${date.getDate()} ${
    BULAN_PANJANG[date.getMonth()]
  } ${date.getFullYear()}`;
}

export function parseTanggalInput(rawInput) {
  const tgl = String(rawInput || '').trim();
  if (!tgl) {
    return { valid: false, error: 'Tanggal lahir wajib diisi.' };
  }

  let normalizedDate = tgl;
  if (/^\d{2}\/\d{2}\/\d{4}$/.test(tgl)) {
    const [dd, mm, yyyy] = tgl.split('/');
    normalizedDate = `${yyyy}-${mm}-${dd}`;
  }

  if (!/^\d{4}-\d{2}-\d{2}$/.test(normalizedDate)) {
    return {
      valid: false,
      error:
        'Format tanggal lahir gunakan DD/MM/YYYY atau YYYY-MM-DD (contoh: 15/08/2025).',
    };
  }

  const [y, m, d] = normalizedDate.split('-').map(Number);
  const parsedDate = new Date(y, m - 1, d);
  if (
    parsedDate.getFullYear() !== y ||
    parsedDate.getMonth() !== m - 1 ||
    parsedDate.getDate() !== d ||
    parsedDate > new Date()
  ) {
    return {
      valid: false,
      error: 'Tanggal lahir tidak valid atau melebihi tanggal hari ini.',
    };
  }

  return { valid: true, normalizedDate };
}

export function hitungStatusKMS(umurBulan, beratBadan, jenisKelamin = 'L') {
  const bb = Number(beratBadan);
  if (!Number.isFinite(bb) || bb <= 0) {
    return {
      status: 'Belum ada data',
      zScore: '-',
      perluPerhatian: false,
    };
  }
  const faktorJk = jenisKelamin === 'P' ? -0.35 : 0;
  const medianEstimasi =
    3.3 +
    Math.min(umurBulan, 6) * 0.72 +
    Math.max(0, Math.min(umurBulan - 6, 18)) * 0.25 +
    Math.max(0, umurBulan - 24) * 0.16 +
    faktorJk;
  const sdEstimasi = Math.max(0.6, medianEstimasi * 0.12);
  const z = Number(((bb - medianEstimasi) / sdEstimasi).toFixed(1));
  const zText = z > 0 ? `+${z.toFixed(1)}` : z.toFixed(1);

  if (z < -2.0) {
    return {
      status: 'BGM / Rujuk Meja 5',
      zScore: zText,
      perluPerhatian: true,
    };
  }
  if (z < -1.0 || z > 2.0) {
    return {
      status: 'Waspada / Pantau',
      zScore: zText,
      perluPerhatian: true,
    };
  }
  return {
    status: 'Gizi Baik (Normal)',
    zScore: zText,
    perluPerhatian: false,
  };
}

export const INITIAL_POSYANDU_LIST = [
  {
    id_posyandu: 1,
    nama_posyandu: 'Posyandu Banjar Sesandan Kaja',
    banjar: 'Banjar Sesandan Kaja',
    jadwal: 'Tanggal 10 Setiap Bulan',
  },
  {
    id_posyandu: 2,
    nama_posyandu: 'Posyandu Banjar Sesandan Tengah',
    banjar: 'Banjar Sesandan Tengah',
    jadwal: 'Tanggal 12 Setiap Bulan',
  },
  {
    id_posyandu: 3,
    nama_posyandu: 'Posyandu Banjar Sesandan Kelod',
    banjar: 'Banjar Sesandan Kelod',
    jadwal: 'Tanggal 15 Setiap Bulan',
  },
  {
    id_posyandu: 4,
    nama_posyandu: 'Posyandu Banjar Sesandan Kangin',
    banjar: 'Banjar Sesandan Kangin',
    jadwal: 'Tanggal 18 Setiap Bulan',
  },
];

export const INITIAL_USERS_LIST = [
  {
    id: 'usr-1',
    namaLengkap: 'Bd. Ni Wayan Sariani, S.Tr.Keb',
    username: 'bidan_sesandan',
    email: 'bidan@poskesdessesandan.id',
    role: 'bidan',
    posyandu: 'Poskesdes Sesandan',
    nip: '19850312 201001 2 014',
    status: 'Aktif',
  },
  {
    id: 'usr-2',
    namaLengkap: 'Ni Made Rado Astuti',
    username: 'kader_sesandankaja',
    email: 'rado@poskesdessesandan.id',
    role: 'kader',
    posyandu: 'Posyandu Banjar Sesandan Kaja',
    status: 'Aktif',
  },
  {
    id: 'usr-3',
    namaLengkap: 'Ni Luh Putu Ayu',
    username: 'kader_sesandantengah',
    email: 'ayu@poskesdessesandan.id',
    role: 'kader',
    posyandu: 'Posyandu Banjar Sesandan Tengah',
    status: 'Aktif',
  },
  {
    id: 'usr-4',
    namaLengkap: 'I Wayan Gede Suardika',
    username: 'kader_sesandankelod',
    email: 'gede@poskesdessesandan.id',
    role: 'kader',
    posyandu: 'Posyandu Banjar Sesandan Kelod',
    status: 'Nonaktif',
  },
];

export const INITIAL_BALITA_LIST = [
  {
    id_balita: 1,
    id_posyandu: 1,
    nama_balita: 'Ni Putu Ayumi Lestari',
    tanggal_lahir: '2025-05-12',
    jenis_kelamin: 'P',
    nama_orang_tua: 'Ni Luh Sari Dewi',
    nama_posyandu: 'Banjar Sesandan Kaja',
  },
  {
    id_balita: 2,
    id_posyandu: 1,
    nama_balita: 'I Made Bagus Mahendra',
    tanggal_lahir: '2025-11-20',
    jenis_kelamin: 'L',
    nama_orang_tua: 'I Wayan Adi Putra',
    nama_posyandu: 'Banjar Sesandan Kaja',
  },
  {
    id_balita: 3,
    id_posyandu: 2,
    nama_balita: 'Ni Komang Kirana Dewi',
    tanggal_lahir: '2026-06-10',
    jenis_kelamin: 'P',
    nama_orang_tua: 'Ni Ketut Ayu Lestari',
    nama_posyandu: 'Banjar Sesandan Tengah',
  },
];

export const INITIAL_RIWAYAT_KMS = {
  1: [
    {
      id_kunjungan: 'kms-1-1',
      id_balita: 1,
      tanggal: '2026-07-10',
      tanggalDisplay: '10 Jul 2026',
      umur_bulan: 14,
      berat_badan: 8.7,
      tinggi_badan: 74.2,
      lingkar_kepala: 44.8,
      lingkar_lengan: 14.1,
      imunisasi_vitamin: ['Vitamin A Merah'],
      catatan: 'Nafsu makan baik, pertumbuhan sesuai jalur hijau.',
      z_score: '-0.5',
      status_gizi: 'Gizi Baik (Normal)',
      perlu_perhatian: false,
    },
    {
      id_kunjungan: 'kms-1-2',
      id_balita: 1,
      tanggal: '2026-08-12',
      tanggalDisplay: '12 Agu 2026',
      umur_bulan: 15,
      berat_badan: 8.9,
      tinggi_badan: 75.1,
      lingkar_kepala: 45.1,
      lingkar_lengan: 14.2,
      imunisasi_vitamin: [],
      catatan: 'Aktif bermain, berat badan naik 200 gram.',
      z_score: '-0.4',
      status_gizi: 'Gizi Baik (Normal)',
      perlu_perhatian: false,
    },
    {
      id_kunjungan: 'kms-1-3',
      id_balita: 1,
      tanggal: '2026-09-11',
      tanggalDisplay: '11 Sep 2026',
      umur_bulan: 16,
      berat_badan: 9.2,
      tinggi_badan: 76.0,
      lingkar_kepala: 45.4,
      lingkar_lengan: 14.4,
      imunisasi_vitamin: [],
      catatan: 'Tumbuh kembang normal.',
      z_score: '-0.3',
      status_gizi: 'Gizi Baik (Normal)',
      perlu_perhatian: false,
    },
    {
      id_kunjungan: 'kms-1-4',
      id_balita: 1,
      tanggal: '2026-10-14',
      tanggalDisplay: '14 Okt 2026',
      umur_bulan: 17,
      berat_badan: 9.4,
      tinggi_badan: 77.1,
      lingkar_kepala: 45.6,
      lingkar_lengan: 14.5,
      imunisasi_vitamin: ['Imunisasi Lengkap'],
      catatan: 'Sudah mendapat imunisasi lanjutan.',
      z_score: '-0.3',
      status_gizi: 'Gizi Baik (Normal)',
      perlu_perhatian: false,
    },
    {
      id_kunjungan: 'kms-1-5',
      id_balita: 1,
      tanggal: '2026-11-12',
      tanggalDisplay: '12 Nov 2026',
      umur_bulan: 18,
      berat_badan: 9.7,
      tinggi_badan: 78.0,
      lingkar_kepala: 45.8,
      lingkar_lengan: 14.6,
      imunisasi_vitamin: [],
      catatan: 'Kenaikan berat badan stabil.',
      z_score: '-0.2',
      status_gizi: 'Gizi Baik (Normal)',
      perlu_perhatian: false,
    },
    {
      id_kunjungan: 'kms-1-6',
      id_balita: 1,
      tanggal: '2026-12-02',
      tanggalDisplay: '02 Des 2026',
      umur_bulan: 19,
      berat_badan: 9.9,
      tinggi_badan: 78.9,
      lingkar_kepala: 46.0,
      lingkar_lengan: 14.8,
      imunisasi_vitamin: ['PMT Pemulihan'],
      catatan: 'Pertumbuhan baik dan sehat.',
      z_score: '-0.1',
      status_gizi: 'Gizi Baik (Normal)',
      perlu_perhatian: false,
    },
  ],
  2: [
    {
      id_kunjungan: 'kms-2-1',
      id_balita: 2,
      tanggal: '2026-07-10',
      tanggalDisplay: '10 Jul 2026',
      umur_bulan: 7,
      berat_badan: 8.0,
      tinggi_badan: 68.5,
      lingkar_kepala: 43.6,
      lingkar_lengan: 13.8,
      imunisasi_vitamin: ['Vitamin A Biru'],
      catatan: 'Mulai MPASI bertahap.',
      z_score: '-0.3',
      status_gizi: 'Gizi Baik (Normal)',
      perlu_perhatian: false,
    },
    {
      id_kunjungan: 'kms-2-2',
      id_balita: 2,
      tanggal: '2026-08-12',
      tanggalDisplay: '12 Agu 2026',
      umur_bulan: 8,
      berat_badan: 8.2,
      tinggi_badan: 69.8,
      lingkar_kepala: 44.0,
      lingkar_lengan: 13.9,
      imunisasi_vitamin: [],
      catatan: 'Berat badan naik cukup baik.',
      z_score: '-0.4',
      status_gizi: 'Gizi Baik (Normal)',
      perlu_perhatian: false,
    },
    {
      id_kunjungan: 'kms-2-3',
      id_balita: 2,
      tanggal: '2026-09-11',
      tanggalDisplay: '11 Sep 2026',
      umur_bulan: 9,
      berat_badan: 8.3,
      tinggi_badan: 70.9,
      lingkar_kepala: 44.3,
      lingkar_lengan: 13.8,
      imunisasi_vitamin: ['Imunisasi Campak Rubella'],
      catatan: 'Imunisasi usia 9 bulan selesai.',
      z_score: '-0.7',
      status_gizi: 'Gizi Baik (Normal)',
      perlu_perhatian: false,
    },
    {
      id_kunjungan: 'kms-2-4',
      id_balita: 2,
      tanggal: '2026-10-14',
      tanggalDisplay: '14 Okt 2026',
      umur_bulan: 10,
      berat_badan: 8.1,
      tinggi_badan: 71.6,
      lingkar_kepala: 44.5,
      lingkar_lengan: 13.4,
      imunisasi_vitamin: [],
      catatan: 'Berat badan turun pasca batuk pilek, edukasi MPASI.',
      z_score: '-1.2',
      status_gizi: 'Waspada / Pantau',
      perlu_perhatian: true,
    },
    {
      id_kunjungan: 'kms-2-5',
      id_balita: 2,
      tanggal: '2026-11-12',
      tanggalDisplay: '12 Nov 2026',
      umur_bulan: 11,
      berat_badan: 8.0,
      tinggi_badan: 72.2,
      lingkar_kepala: 44.7,
      lingkar_lengan: 13.1,
      imunisasi_vitamin: ['PMT Pemulihan'],
      catatan: 'Arahkan konsultasi Meja 5 untuk pemantauan gizi.',
      z_score: '-1.6',
      status_gizi: 'Waspada / Pantau',
      perlu_perhatian: true,
    },
    {
      id_kunjungan: 'kms-2-6',
      id_balita: 2,
      tanggal: '2026-12-02',
      tanggalDisplay: '02 Des 2026',
      umur_bulan: 12,
      berat_badan: 8.3,
      tinggi_badan: 73.0,
      lingkar_kepala: 44.9,
      lingkar_lengan: 13.3,
      imunisasi_vitamin: ['PMT Pemulihan'],
      catatan: 'Berat mulai membaik (+300g), tetap dipantau bulan depan.',
      z_score: '-1.3',
      status_gizi: 'Waspada / Pantau',
      perlu_perhatian: true,
    },
  ],
  3: [],
};

export const INITIAL_LAPORAN_LIST = [
  {
    id_laporan: 'lap-1',
    posyandu: 'Posyandu Banjar Sesandan Kaja',
    banjar: 'Banjar Sesandan Kaja',
    bulan: 'Desember',
    tahun: '2026',
    kader: 'Ni Made Rado Astuti',
    totalBalita: 24,
    hadir: 21,
    tidakHadir: 3,
    status: 'Menunggu Validasi',
    dikirimPada: '10 Des 2026',
  },
  {
    id_laporan: 'lap-2',
    posyandu: 'Posyandu Banjar Sesandan Tengah',
    banjar: 'Banjar Sesandan Tengah',
    bulan: 'Desember',
    tahun: '2026',
    kader: 'Ni Luh Putu Ayu',
    totalBalita: 18,
    hadir: 15,
    tidakHadir: 3,
    status: 'Menunggu Validasi',
    dikirimPada: '11 Des 2026',
  },
  {
    id_laporan: 'lap-3',
    posyandu: 'Posyandu Banjar Sesandan Kaja',
    banjar: 'Banjar Sesandan Kaja',
    bulan: 'November',
    tahun: '2026',
    kader: 'Ni Made Rado Astuti',
    totalBalita: 24,
    hadir: 22,
    tidakHadir: 2,
    status: 'Final',
    dikirimPada: '12 Nov 2026',
  },
];

const PosyanduContext = createContext(null);

export function PosyanduProvider({ children }) {
  const [currentUser, setCurrentUser] = useState(null);
  const [usersList, setUsersList] = useState(INITIAL_USERS_LIST);
  const [posyanduList, setPosyanduList] = useState(INITIAL_POSYANDU_LIST);
  const [balitaList, setBalitaList] = useState(INITIAL_BALITA_LIST);
  const [riwayatKmsByBalita, setRiwayatKmsByBalita] =
    useState(INITIAL_RIWAYAT_KMS);
  const [kunjunganHariIni, setKunjunganHariIni] = useState([]);
  const [laporanList, setLaporanList] = useState(INITIAL_LAPORAN_LIST);

  const login = ({ identifier, password, role }) => {
    const cleanId = String(identifier || '')
      .trim()
      .toLowerCase();
    if (!cleanId || !String(password || '').trim()) {
      return {
        ok: false,
        error: 'Username/email dan kata sandi wajib diisi.',
      };
    }

    const found = usersList.find(
      (u) =>
        (u.username.toLowerCase() === cleanId ||
          (u.email && u.email.toLowerCase() === cleanId)) &&
        u.role === role
    );

    if (found) {
      if (found.status !== 'Aktif') {
        return {
          ok: false,
          error:
            'Akun Anda berstatus Nonaktif. Hubungi Bidan Desa untuk aktivasi kembali.',
        };
      }
      setCurrentUser(found);
      return { ok: true, user: found };
    }

    // Izinkan login fleksibel untuk demo apabila akun belum terdaftar eksplisit
    const fallbackUser =
      role === 'bidan'
        ? {
            id: 'usr-demo-bidan',
            namaLengkap: 'Bd. Ni Wayan Sariani, S.Tr.Keb',
            username: cleanId,
            email: cleanId.includes('@') ? cleanId : `${cleanId}@poskesdes.id`,
            role: 'bidan',
            posyandu: 'Poskesdes Sesandan',
            nip: '19850312 201001 2 014',
            status: 'Aktif',
          }
        : {
            id: 'usr-demo-kader',
            namaLengkap: cleanId.split('@')[0] || 'Kader Rado',
            username: cleanId,
            email: cleanId.includes('@') ? cleanId : `${cleanId}@poskesdes.id`,
            role: 'kader',
            posyandu: POSYANDU_KADER.nama_posyandu,
            status: 'Aktif',
          };

    setCurrentUser(fallbackUser);
    return { ok: true, user: fallbackUser };
  };

  const loginDemo = (role) => {
    const target =
      usersList.find((u) => u.role === role && u.status === 'Aktif') ||
      (role === 'bidan' ? INITIAL_USERS_LIST[0] : INITIAL_USERS_LIST[1]);
    setCurrentUser(target);
    return target;
  };

  const logout = () => {
    setCurrentUser(null);
  };

  const tambahPengguna = ({
    namaLengkap,
    username,
    role,
    posyandu,
    email = '',
    nip = '',
  }) => {
    const newUser = {
      id: `usr-${Date.now()}`,
      namaLengkap: namaLengkap.trim(),
      username: username.trim().toLowerCase(),
      email:
        email.trim() || `${username.trim().toLowerCase()}@poskesdessesandan.id`,
      role,
      posyandu:
        role === 'bidan'
          ? 'Poskesdes Sesandan'
          : posyandu || POSYANDU_KADER.nama_posyandu,
      nip: role === 'bidan' ? nip || '19900415 201802 2 001' : undefined,
      status: 'Aktif',
    };
    setUsersList((prev) => [newUser, ...prev]);
    return newUser;
  };

  const editPengguna = (id, updates) => {
    setUsersList((prev) =>
      prev.map((u) => (u.id === id ? { ...u, ...updates } : u))
    );
  };

  const toggleStatusPengguna = (id) => {
    setUsersList((prev) =>
      prev.map((u) =>
        u.id === id
          ? { ...u, status: u.status === 'Aktif' ? 'Nonaktif' : 'Aktif' }
          : u
      )
    );
  };

  const tambahPosyandu = ({ nama_posyandu, banjar, jadwal }) => {
    const nextId =
      posyanduList.reduce((max, p) => Math.max(max, p.id_posyandu), 0) + 1;
    const item = {
      id_posyandu: nextId,
      nama_posyandu: nama_posyandu.trim(),
      banjar: banjar.trim(),
      jadwal: jadwal.trim() || 'Jadwal Bulanan Posyandu',
    };
    setPosyanduList((prev) => [...prev, item]);
    return item;
  };

  const validasiLaporan = (idLaporan, nextStatus = 'Tervalidasi') => {
    setLaporanList((prev) =>
      prev.map((lap) =>
        lap.id_laporan === idLaporan ? { ...lap, status: nextStatus } : lap
      )
    );
  };

  const tambahBalita = ({
    nama_balita,
    tanggal_lahir,
    jenis_kelamin,
    nama_orang_tua,
  }) => {
    const nextId =
      balitaList.reduce((max, item) => Math.max(max, item.id_balita), 0) + 1;
    const newBalita = {
      id_balita: nextId,
      id_posyandu: POSYANDU_KADER.id_posyandu,
      nama_balita,
      tanggal_lahir,
      jenis_kelamin,
      nama_orang_tua,
      nama_posyandu: POSYANDU_KADER.banjar,
    };

    setBalitaList((prev) => [newBalita, ...prev]);
    setRiwayatKmsByBalita((prev) => ({
      ...prev,
      [nextId]: [],
    }));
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
    const isoDate = `${now.getFullYear()}-${String(
      now.getMonth() + 1
    ).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    const umurBulan = hitungUmurBulan(balita.tanggal_lahir);
    const jam = `${String(now.getHours()).padStart(2, '0')}:${String(
      now.getMinutes()
    ).padStart(2, '0')}`;

    const kmsEval =
      hadir === 1
        ? hitungStatusKMS(umurBulan, berat_badan, balita.jenis_kelamin)
        : {
            status: 'Tidak Hadir',
            zScore: '-',
            perluPerhatian: false,
          };

    const perluPerhatian = Boolean(rujuk_meja_5 || kmsEval.perluPerhatian);
    const idKunjungan = `kunj-${Date.now()}`;

    const kunjunganRecord = {
      id_kunjungan: idKunjungan,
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
      z_score: kmsEval.zScore,
      status_gizi: kmsEval.status,
      perlu_perhatian: perluPerhatian,
    };

    setKunjunganHariIni((prev) => [kunjunganRecord, ...prev]);

    if (hadir === 1) {
      setRiwayatKmsByBalita((prev) => {
        const existing = prev[balita.id_balita] || [];
        return {
          ...prev,
          [balita.id_balita]: [...existing, kunjunganRecord],
        };
      });
    }

    return kunjunganRecord;
  };

  const value = useMemo(
    () => ({
      currentUser,
      login,
      loginDemo,
      logout,
      usersList,
      tambahPengguna,
      editPengguna,
      toggleStatusPengguna,
      posyanduList,
      tambahPosyandu,
      laporanList,
      validasiLaporan,
      balitaList,
      riwayatKmsByBalita,
      kunjunganHariIni,
      setKunjunganHariIni,
      tambahBalita,
      tambahKunjungan,
    }),
    [
      currentUser,
      usersList,
      posyanduList,
      laporanList,
      balitaList,
      riwayatKmsByBalita,
      kunjunganHariIni,
    ]
  );

  return (
    <PosyanduContext.Provider value={value}>{children}</PosyanduContext.Provider>
  );
}

export function usePosyandu() {
  const ctx = useContext(PosyanduContext);
  if (!ctx) {
    throw new Error('usePosyandu must be used inside PosyanduProvider');
  }
  return ctx;
}

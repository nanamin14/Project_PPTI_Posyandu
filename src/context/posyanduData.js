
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
    status: 'Aktif',
  },
  {
    id: 'usr-5',
    namaLengkap: 'Ni Komang Sri Wahyuni',
    username: 'kader_sesandankangin',
    email: 'sri@poskesdessesandan.id',
    role: 'kader',
    posyandu: 'Posyandu Banjar Sesandan Kangin',
    status: 'Aktif',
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



// ---------------------------------------------------------------------------
// Tambahan untuk arsitektur AppContext + services/api (data seed & perhitungan)
// ---------------------------------------------------------------------------

export const NAMA_BULAN = BULAN_PANJANG;
export const DEFAULT_PASSWORD_DEMO = 'sesandan123';

/** Akun seed dilengkapi kata sandi demo agar login lokal tetap tervalidasi. */
export const SEED_USERS = INITIAL_USERS_LIST.map((u) => ({
  password: DEFAULT_PASSWORD_DEMO,
  ...u,
}));

export const DEFAULT_USERS = SEED_USERS;

/**
 * Migrasi aman usersList: memastikan kelima akun default wilayah tersedia & aktif
 * (termasuk kader_sesandankangin dan migrasi kader_sesandankelod lama yang belum diubah Bidan)
 * tanpa menghapus akun tambahan yang dibuat oleh Bidan.
 */
export function ensureDefaultUsers(existingUsers = []) {
  const list = Array.isArray(existingUsers) ? [...existingUsers] : [];
  const normalized = list.map((u) => {
    if (
      u &&
      String(u.username || '').toLowerCase() === 'kader_sesandankelod' &&
      u.status === 'Nonaktif' &&
      !u.statusToggledByBidan
    ) {
      return {
        ...u,
        status: 'Aktif',
        password: u.password || DEFAULT_PASSWORD_DEMO,
      };
    }
    return u;
  });

  const existingUsernames = new Set(
    normalized.map((u) => String(u?.username || '').toLowerCase())
  );

  DEFAULT_USERS.forEach((defUser) => {
    if (!existingUsernames.has(defUser.username.toLowerCase())) {
      normalized.push({ ...defUser });
      existingUsernames.add(defUser.username.toLowerCase());
    }
  });

  return normalized;
}

/** Riwayat KMS seed diratakan menjadi daftar kunjungan (terbaru di depan). */
export const SEED_KUNJUNGAN = (() => {
  const balitaById = {};
  INITIAL_BALITA_LIST.forEach((b) => {
    balitaById[b.id_balita] = b;
  });
  const flat = [];
  Object.values(INITIAL_RIWAYAT_KMS).forEach((rows) => {
    rows.forEach((row) => {
      const b = balitaById[row.id_balita] || {};
      flat.push({
        ...row,
        hadir: 1,
        nama_balita: b.nama_balita || '',
        nama_orang_tua: b.nama_orang_tua || '',
        jenis_kelamin: b.jenis_kelamin || 'L',
        waktu_catat: '09:00',
      });
    });
  });
  return flat.sort((a, b) => (a.tanggal < b.tanggal ? 1 : -1));
})();

export function toIsoDate(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(
    2,
    '0'
  )}-${String(date.getDate()).padStart(2, '0')}`;
}

/**
 * Status gizi otomatis berdasarkan berat badan (BB/U) dan tinggi badan (TB/U).
 * Pendekatan sederhana (estimasi median & SD) sebagai pengganti tabel Z-Score WHO penuh.
 */
export function hitungStatusGizi(
  umurBulan,
  beratBadan,
  tinggiBadan,
  jenisKelamin = 'L'
) {
  const bb = hitungStatusKMS(umurBulan, beratBadan, jenisKelamin);
  const tb = Number(tinggiBadan);

  if (bb.status === 'Belum ada data') return bb;

  let medianTB;
  if (umurBulan <= 12) medianTB = 50 + umurBulan * 2.0;
  else if (umurBulan <= 24) medianTB = 74 + (umurBulan - 12) * 1.2;
  else medianTB = 88.4 + (umurBulan - 24) * 0.55;
  if (jenisKelamin === 'P') medianTB -= 0.8;
  const sdTB = umurBulan <= 12 ? 2.3 : umurBulan <= 24 ? 2.9 : 3.4;

  if (Number.isFinite(tb) && tb > 0) {
    const zTB = (tb - medianTB) / sdTB;
    if (zTB < -3) {
      return {
        status: 'Sangat Pendek (Stunting Berat)',
        zScore: bb.zScore,
        zScoreTB: zTB.toFixed(1),
        perluPerhatian: true,
      };
    }
    if (zTB < -2) {
      return {
        status: 'Pendek (Stunting)',
        zScore: bb.zScore,
        zScoreTB: zTB.toFixed(1),
        perluPerhatian: true,
      };
    }
    return { ...bb, zScoreTB: zTB.toFixed(1) };
  }
  return bb;
}

/**
 * Menyusun laporan bulanan otomatis dari data kunjungan yang tersimpan.
 * Laporan bulan-bulan sebelum bulan berjalan dianggap "Final";
 * bulan berjalan berstatus "Menunggu Validasi" sampai Bidan memvalidasi.
 */
export function computeLaporanBulanan({
  balitaList = [],
  kunjunganList = [],
  usersList = [],
  statusMap = {},
}) {
  const balitaById = {};
  balitaList.forEach((b) => {
    balitaById[b.id_balita] = b;
  });

  const now = new Date();
  const currentKey = now.getFullYear() * 12 + now.getMonth();
  const groups = {};

  kunjunganList.forEach((k) => {
    const b = balitaById[k.id_balita];
    if (!b) return;
    const [yr, mo] = String(k.tanggal || '').split('-');
    const mIdx = Number(mo) - 1;
    if (!yr || Number.isNaN(mIdx) || mIdx < 0 || mIdx > 11) return;

    const banjar = b.nama_posyandu;
    const bulan = BULAN_PANJANG[mIdx];
    const id = `${banjar}|${bulan}|${yr}`;
    if (!groups[id]) {
      groups[id] = {
        id_laporan: id,
        banjar,
        posyandu: `Posyandu ${banjar}`,
        bulan,
        tahun: yr,
        mIdx,
        hadirSet: new Set(),
        lastDate: '',
      };
    }
    if (k.hadir !== 0) groups[id].hadirSet.add(b.id_balita);
    if (k.tanggal > groups[id].lastDate) groups[id].lastDate = k.tanggal;
  });

  return Object.values(groups)
    .map((g) => {
      const totalBalita = balitaList.filter(
        (b) => b.nama_posyandu === g.banjar
      ).length;
      const hadir = g.hadirSet.size;
      const periodKey = Number(g.tahun) * 12 + g.mIdx;
      const defaultStatus =
        periodKey < currentKey ? 'Final' : 'Menunggu Validasi';
      const kader = usersList.find(
        (u) => u.role === 'kader' && u.posyandu && u.posyandu.includes(g.banjar)
      );
      return {
        id_laporan: g.id_laporan,
        posyandu: g.posyandu,
        banjar: g.banjar,
        bulan: g.bulan,
        tahun: g.tahun,
        kader: kader ? kader.namaLengkap : '-',
        totalBalita,
        hadir,
        tidakHadir: Math.max(0, totalBalita - hadir),
        status: statusMap[g.id_laporan] || defaultStatus,
        dikirimPada: formatTanggalLahirDisplay(g.lastDate),
        _sort: periodKey,
      };
    })
    .sort((a, b) => b._sort - a._sort);
}

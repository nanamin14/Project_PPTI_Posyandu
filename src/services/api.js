/**
 * ============================================================================
 *  src/services/api.js — Layer Service Data (Mode Hybrid: Lokal / Online)
 * ============================================================================
 *
 *  CARA KERJA
 *  - Jika API_CONFIG di bawah KOSONG  -> semua data disimpan di AsyncStorage
 *    (offline, 100% berfungsi tanpa server).
 *  - Jika API_CONFIG DIISI            -> semua fungsi otomatis memakai server
 *    online (Supabase atau REST API PHP/MySQL). Jika permintaan online gagal
 *    (mis. tidak ada internet), data tetap disimpan lokal agar tidak hilang.
 *
 *  PANDUAN SINGKAT — SUPABASE
 *  1. Buat proyek di https://supabase.com, lalu buka Project Settings > API.
 *  2. Isi SUPABASE_URL  (contoh: https://abcdxyz.supabase.co)
 *     dan SUPABASE_ANON_KEY (anon public key) pada API_CONFIG di bawah.
 *     (Disarankan memakai env Expo: process.env.EXPO_PUBLIC_SUPABASE_URL.)
 *  3. Buat tabel (SQL Editor) dengan nama kolom persis berikut:
 *       balita      (id_balita bigint PK, id_posyandu int, nama_balita text,
 *                    tanggal_lahir date, jenis_kelamin text, nama_orang_tua text,
 *                    nama_posyandu text)
 *       kunjungan   (id_kunjungan text PK, id_balita bigint, tanggal date,
 *                    hadir int, umur_bulan int, berat_badan numeric,
 *                    tinggi_badan numeric, lingkar_kepala numeric,
 *                    lingkar_lengan numeric, imunisasi_vitamin jsonb,
 *                    catatan text, z_score text, status_gizi text,
 *                    perlu_perhatian boolean, nama_balita text,
 *                    nama_orang_tua text, jenis_kelamin text, waktu_catat text,
 *                    tanggalDisplay text)
 *       app_users   (id text PK, nama_lengkap text, username text unique,
 *                    email text, role text, posyandu text, nip text,
 *                    status text, password text)
 *       posyandu    (id_posyandu int PK, nama_posyandu text, banjar text, jadwal text)
 *  4. Aktifkan Row Level Security + policy sesuai kebutuhan. PENTING: untuk
 *     produksi, JANGAN simpan kata sandi plaintext — gunakan Supabase Auth
 *     atau hash (bcrypt) di sisi server.
 *
 *  PANDUAN SINGKAT — REST API PHP/MySQL
 *  1. Isi REST_API_URL (contoh: https://domain-anda.com/api) dan
 *     REST_API_KEY (opsional, dikirim di header "X-API-Key").
 *  2. Sediakan endpoint JSON berikut (GET = ambil, POST = buat, PUT = ubah):
 *       /balita.php       /kunjungan.php     /users.php     /posyandu.php
 *       /login.php        (POST {identifier, password, role} -> {user})
 *     Respons GET berupa array JSON dengan nama field sama seperti tabel di atas
 *     (users memakai camelCase: namaLengkap).
 *
 *  Status laporan bulanan (Menunggu Validasi/Tervalidasi/Final) disimpan lokal
 *  di perangkat Bidan; tambahkan tabel "laporan_status" jika perlu sinkronisasi.
 * ============================================================================
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  INITIAL_BALITA_LIST,
  INITIAL_POSYANDU_LIST,
  SEED_KUNJUNGAN,
  SEED_USERS,
  computeLaporanBulanan,
} from '../context/posyanduData';

// ---------------------------------------------------------------------------
// KONFIGURASI — isi saat siap online. Biarkan string kosong untuk mode lokal.
// ---------------------------------------------------------------------------
export const API_CONFIG = {
  SUPABASE_URL: process.env.EXPO_PUBLIC_SUPABASE_URL || '',
  SUPABASE_ANON_KEY: process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || '',
  REST_API_URL: process.env.EXPO_PUBLIC_REST_API_URL || '',
  REST_API_KEY: process.env.EXPO_PUBLIC_REST_API_KEY || '',
};

export function getApiMode() {
  if (API_CONFIG.SUPABASE_URL && API_CONFIG.SUPABASE_ANON_KEY) return 'supabase';
  if (API_CONFIG.REST_API_URL) return 'rest';
  return 'local';
}

const KEYS = {
  balita: '@sip/balita',
  kunjungan: '@sip/kunjungan',
  users: '@sip/users',
  posyandu: '@sip/posyandu',
  laporanStatus: '@sip/laporan_status',
};

// ---------------------------------------------------------------------------
// Penyimpanan lokal (AsyncStorage)
// ---------------------------------------------------------------------------
async function readLocal(key, seed) {
  try {
    const raw = await AsyncStorage.getItem(key);
    if (raw) return JSON.parse(raw);
  } catch {
    // data rusak -> pakai seed
  }
  await AsyncStorage.setItem(key, JSON.stringify(seed));
  return seed;
}

async function writeLocal(key, value) {
  await AsyncStorage.setItem(key, JSON.stringify(value));
  return value;
}

// ---------------------------------------------------------------------------
// Klien online
// ---------------------------------------------------------------------------
async function http(url, options = {}) {
  const res = await fetch(url, {
    ...options,
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
  });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status}: ${await res.text()}`);
  }
  const text = await res.text();
  return text ? JSON.parse(text) : null;
}

const supabase = {
  headers: () => ({
    apikey: API_CONFIG.SUPABASE_ANON_KEY,
    Authorization: `Bearer ${API_CONFIG.SUPABASE_ANON_KEY}`,
    Prefer: 'return=representation',
  }),
  url: (table, query = '') =>
    `${API_CONFIG.SUPABASE_URL}/rest/v1/${table}${query}`,
  select: (table, query = '?select=*') =>
    http(supabase.url(table, query), { headers: supabase.headers() }),
  insert: (table, body) =>
    http(supabase.url(table), {
      method: 'POST',
      headers: supabase.headers(),
      body: JSON.stringify(body),
    }),
  update: (table, match, body) =>
    http(supabase.url(table, `?${match}`), {
      method: 'PATCH',
      headers: supabase.headers(),
      body: JSON.stringify(body),
    }),
  remove: (table, match) =>
    http(supabase.url(table, `?${match}`), {
      method: 'DELETE',
      headers: supabase.headers(),
    }),
};

const rest = {
  headers: () =>
    API_CONFIG.REST_API_KEY ? { 'X-API-Key': API_CONFIG.REST_API_KEY } : {},
  call: (path, method = 'GET', body) =>
    http(`${API_CONFIG.REST_API_URL}/${path}`, {
      method,
      headers: rest.headers(),
      body: body ? JSON.stringify(body) : undefined,
    }),
};

// Pemetaan user (camelCase di aplikasi <-> snake_case di Supabase)
const userToDb = (u) => ({
  id: u.id,
  nama_lengkap: u.namaLengkap,
  username: u.username,
  email: u.email,
  role: u.role,
  posyandu: u.posyandu,
  nip: u.nip || null,
  status: u.status,
  password: u.password,
});
const userFromDb = (r) => ({
  id: r.id,
  namaLengkap: r.nama_lengkap,
  username: r.username,
  email: r.email,
  role: r.role,
  posyandu: r.posyandu,
  nip: r.nip || undefined,
  status: r.status,
  password: r.password,
});

/**
 * Menjalankan operasi online lalu jatuh ke lokal bila gagal.
 * @param {() => Promise<any>} onlineFn  operasi online (boleh null)
 * @param {() => Promise<any>} localFn   operasi lokal (selalu berhasil)
 */
async function hybrid(onlineFn, localFn) {
  if (getApiMode() !== 'local' && onlineFn) {
    try {
      return await onlineFn();
    } catch (error) {
      console.warn('[api] Online gagal, memakai penyimpanan lokal:', error.message);
    }
  }
  return localFn();
}

// ---------------------------------------------------------------------------
// BALITA
// ---------------------------------------------------------------------------
export async function getBalita() {
  return hybrid(
    () =>
      getApiMode() === 'supabase'
        ? supabase.select('balita')
        : rest.call('balita.php'),
    () => readLocal(KEYS.balita, INITIAL_BALITA_LIST)
  );
}

export async function createBalita(balita) {
  // Selalu simpan salinan lokal agar data tidak hilang saat offline.
  const list = await readLocal(KEYS.balita, INITIAL_BALITA_LIST);
  await writeLocal(KEYS.balita, [balita, ...list.filter((b) => b.id_balita !== balita.id_balita)]);
  if (getApiMode() !== 'local') {
    try {
      if (getApiMode() === 'supabase') await supabase.insert('balita', balita);
      else await rest.call('balita.php', 'POST', balita);
    } catch (error) {
      console.warn('[api] createBalita online gagal:', error.message);
    }
  }
  return balita;
}

export async function updateBalita(id, updatedData) {
  const list = await readLocal(KEYS.balita, INITIAL_BALITA_LIST);
  let updatedItem = null;
  const nextList = list.map((b) => {
    if (String(b.id_balita) === String(id)) {
      updatedItem = { ...b, ...updatedData };
      return updatedItem;
    }
    return b;
  });
  await writeLocal(KEYS.balita, nextList);

  // Sinkronkan identitas balita pada riwayat kunjungan tersimpan
  if (updatedItem) {
    const visits = await readLocal(KEYS.kunjungan, SEED_KUNJUNGAN);
    const syncedVisits = visits.map((k) =>
      String(k.id_balita) === String(id)
        ? {
            ...k,
            nama_balita: updatedItem.nama_balita,
            nama_orang_tua: updatedItem.nama_orang_tua,
            jenis_kelamin: updatedItem.jenis_kelamin,
          }
        : k
    );
    await writeLocal(KEYS.kunjungan, syncedVisits);
  }

  if (getApiMode() !== 'local') {
    try {
      if (getApiMode() === 'supabase') {
        await supabase.update('balita', `id_balita=eq.${id}`, updatedData);
      } else {
        await rest.call('balita.php', 'PUT', { id_balita: id, ...updatedData });
      }
    } catch (error) {
      console.warn('[api] updateBalita online gagal:', error.message);
    }
  }
  return updatedItem;
}

export async function deleteBalita(id) {
  const list = await readLocal(KEYS.balita, INITIAL_BALITA_LIST);
  const nextList = list.filter((b) => String(b.id_balita) !== String(id));
  await writeLocal(KEYS.balita, nextList);

  // Hapus seluruh riwayat kunjungan terkait balita ini agar tidak menyisakan data yatim
  const visits = await readLocal(KEYS.kunjungan, SEED_KUNJUNGAN);
  const nextVisits = visits.filter((k) => String(k.id_balita) !== String(id));
  await writeLocal(KEYS.kunjungan, nextVisits);

  if (getApiMode() !== 'local') {
    try {
      if (getApiMode() === 'supabase') {
        await supabase.remove('kunjungan', `id_balita=eq.${id}`);
        await supabase.remove('balita', `id_balita=eq.${id}`);
      } else {
        await rest.call(`balita.php?id_balita=${encodeURIComponent(id)}`, 'DELETE');
      }
    } catch (error) {
      console.warn('[api] deleteBalita online gagal:', error.message);
    }
  }
  return true;
}

// ---------------------------------------------------------------------------
// KUNJUNGAN
// ---------------------------------------------------------------------------
export async function getKunjungan() {
  return hybrid(
    () =>
      getApiMode() === 'supabase'
        ? supabase.select('kunjungan')
        : rest.call('kunjungan.php'),
    () => readLocal(KEYS.kunjungan, SEED_KUNJUNGAN)
  );
}

export async function createKunjungan(kunjungan) {
  const list = await readLocal(KEYS.kunjungan, SEED_KUNJUNGAN);
  await writeLocal(KEYS.kunjungan, [
    kunjungan,
    ...list.filter((k) => k.id_kunjungan !== kunjungan.id_kunjungan),
  ]);
  if (getApiMode() !== 'local') {
    try {
      if (getApiMode() === 'supabase') await supabase.insert('kunjungan', kunjungan);
      else await rest.call('kunjungan.php', 'POST', kunjungan);
    } catch (error) {
      console.warn('[api] createKunjungan online gagal:', error.message);
    }
  }
  return kunjungan;
}

export async function updateKunjungan(idKunjungan, updatedData) {
  const list = await readLocal(KEYS.kunjungan, SEED_KUNJUNGAN);
  let updatedItem = null;
  const nextList = list.map((k) => {
    if (String(k.id_kunjungan) === String(idKunjungan)) {
      updatedItem = { ...k, ...updatedData };
      return updatedItem;
    }
    return k;
  });
  await writeLocal(KEYS.kunjungan, nextList);
  if (getApiMode() !== 'local') {
    try {
      if (getApiMode() === 'supabase') {
        await supabase.update('kunjungan', `id_kunjungan=eq.${idKunjungan}`, updatedData);
      } else {
        await rest.call('kunjungan.php', 'PUT', {
          id_kunjungan: idKunjungan,
          ...updatedData,
        });
      }
    } catch (error) {
      console.warn('[api] updateKunjungan online gagal:', error.message);
    }
  }
  return updatedItem;
}

// ---------------------------------------------------------------------------
// POSYANDU
// ---------------------------------------------------------------------------
export async function getPosyandu() {
  return hybrid(
    () =>
      getApiMode() === 'supabase'
        ? supabase.select('posyandu')
        : rest.call('posyandu.php'),
    () => readLocal(KEYS.posyandu, INITIAL_POSYANDU_LIST)
  );
}

export async function createPosyandu(posyandu) {
  const list = await readLocal(KEYS.posyandu, INITIAL_POSYANDU_LIST);
  await writeLocal(KEYS.posyandu, [...list, posyandu]);
  if (getApiMode() !== 'local') {
    try {
      if (getApiMode() === 'supabase') await supabase.insert('posyandu', posyandu);
      else await rest.call('posyandu.php', 'POST', posyandu);
    } catch (error) {
      console.warn('[api] createPosyandu online gagal:', error.message);
    }
  }
  return posyandu;
}

// ---------------------------------------------------------------------------
// PENGGUNA (Kader & Bidan)
// action: 'list' | 'create' | 'update' | 'toggle'
// ---------------------------------------------------------------------------
export async function manageUsers(action, payload) {
  const localList = await readLocal(KEYS.users, SEED_USERS);

  if (action === 'list') {
    return hybrid(
      async () => {
        const rows =
          getApiMode() === 'supabase'
            ? (await supabase.select('app_users')).map(userFromDb)
            : await rest.call('users.php');
        await writeLocal(KEYS.users, rows);
        return rows;
      },
      async () => localList
    );
  }

  let next = localList;
  if (action === 'create') next = [payload, ...localList];
  else if (action === 'update')
    next = localList.map((u) => (u.id === payload.id ? { ...u, ...payload } : u));
  else if (action === 'toggle')
    next = localList.map((u) =>
      u.id === payload.id
        ? { ...u, status: u.status === 'Aktif' ? 'Nonaktif' : 'Aktif' }
        : u
    );
  await writeLocal(KEYS.users, next);

  if (getApiMode() !== 'local') {
    try {
      const target = next.find((u) => u.id === payload.id);
      if (getApiMode() === 'supabase') {
        if (action === 'create') await supabase.insert('app_users', userToDb(target));
        else
          await supabase.update(
            'app_users',
            `id=eq.${payload.id}`,
            userToDb(target)
          );
      } else {
        await rest.call('users.php', action === 'create' ? 'POST' : 'PUT', target);
      }
    } catch (error) {
      console.warn('[api] manageUsers online gagal:', error.message);
    }
  }
  return next;
}

// ---------------------------------------------------------------------------
// LOGIN
// ---------------------------------------------------------------------------
export async function loginUser({ identifier, password, role }) {
  const cleanId = String(identifier || '').trim().toLowerCase();
  if (!cleanId || !String(password || '').trim()) {
    return { ok: false, error: 'Username/email dan kata sandi wajib diisi.' };
  }

  if (getApiMode() !== 'local') {
    try {
      let user = null;
      if (getApiMode() === 'supabase') {
        const q = `?select=*&role=eq.${role}&password=eq.${encodeURIComponent(
          password
        )}&or=(username.eq.${encodeURIComponent(cleanId)},email.eq.${encodeURIComponent(
          cleanId
        )})`;
        const rows = await supabase.select('app_users', q);
        user = rows[0] ? userFromDb(rows[0]) : null;
      } else {
        const res = await rest.call('login.php', 'POST', {
          identifier: cleanId,
          password,
          role,
        });
        user = res?.user || null;
      }
      if (!user) return { ok: false, error: 'Username atau kata sandi salah.' };
      if (user.status !== 'Aktif')
        return { ok: false, error: 'Akun Anda berstatus Nonaktif. Hubungi Bidan Desa.' };
      return { ok: true, user };
    } catch (error) {
      console.warn('[api] loginUser online gagal, coba lokal:', error.message);
    }
  }

  const users = await readLocal(KEYS.users, SEED_USERS);
  const found = users.find(
    (u) =>
      u.role === role &&
      (u.username.toLowerCase() === cleanId ||
        (u.email && u.email.toLowerCase() === cleanId))
  );
  if (!found || found.password !== password) {
    return { ok: false, error: 'Username atau kata sandi salah.' };
  }
  if (found.status !== 'Aktif') {
    return {
      ok: false,
      error: 'Akun Anda berstatus Nonaktif. Hubungi Bidan Desa untuk aktivasi kembali.',
    };
  }
  return { ok: true, user: found };
}

// ---------------------------------------------------------------------------
// LAPORAN BULANAN (dihitung otomatis dari balita + kunjungan)
// ---------------------------------------------------------------------------
export async function getLaporanStatus() {
  return readLocal(KEYS.laporanStatus, {});
}

export async function setLaporanStatus(idLaporan, status) {
  const map = await readLocal(KEYS.laporanStatus, {});
  return writeLocal(KEYS.laporanStatus, { ...map, [idLaporan]: status });
}

export async function getLaporanBulanan() {
  const [balitaList, kunjunganList, usersList, statusMap] = await Promise.all([
    getBalita(),
    getKunjungan(),
    manageUsers('list'),
    getLaporanStatus(),
  ]);
  return computeLaporanBulanan({ balitaList, kunjunganList, usersList, statusMap });
}

/** Hapus seluruh data lokal (berguna untuk reset saat pengujian). */
export async function resetLocalData() {
  await AsyncStorage.multiRemove(Object.values(KEYS));
}

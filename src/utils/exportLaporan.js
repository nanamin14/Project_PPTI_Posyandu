import * as XLSX from 'xlsx';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import * as Print from 'expo-print';

const XLSX_MIME =
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
const XLSX_UTI = 'org.openxmlformats.spreadsheetml.sheet';
const PDF_MIME = 'application/pdf';
const PDF_UTI = 'com.adobe.pdf';

function sanitizeFileToken(value, fallback = 'Semua') {
  const clean = String(value || fallback)
    .trim()
    .replace(/\s+/g, '_')
    .replace(/[^a-zA-Z0-9_-]/g, '');
  return clean || fallback;
}

function escapeHtml(value) {
  return String(value ?? '-')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function classifyGiziCounts(rows = []) {
  let giziBaik = 0;
  let waspada = 0;
  let bgmRujukan = 0;

  rows.forEach((row) => {
    if (!row.hadir) return;
    const st = String(row.status_gizi || '').toLowerCase();
    if (
      st.includes('bgm') ||
      st.includes('rujuk') ||
      st.includes('stunting') ||
      st.includes('buruk')
    ) {
      bgmRujukan += 1;
    } else if (
      st.includes('waspada') ||
      st.includes('pantau') ||
      st.includes('kurang') ||
      row.perlu_perhatian
    ) {
      waspada += 1;
    } else {
      giziBaik += 1;
    }
  });

  return { giziBaik, waspada, bgmRujukan };
}

function formatVitAPmt(imunisasiList = []) {
  const list = Array.isArray(imunisasiList) ? imunisasiList : [];
  if (list.length === 0) return '-';
  return list.join(', ');
}

function extractVitA(imunisasiList = []) {
  const list = Array.isArray(imunisasiList) ? imunisasiList : [];
  const vit = list.find((item) => String(item).toLowerCase().includes('vitamin a'));
  return vit ? 'Ya' : 'Tidak';
}

function extractPMT(imunisasiList = []) {
  const list = Array.isArray(imunisasiList) ? imunisasiList : [];
  const pmt = list.find((item) => String(item).toLowerCase().includes('pmt'));
  return pmt ? 'Ya' : 'Tidak';
}

async function saveBase64WorkbookAndShare(workbook, fileName, dialogTitle) {
  const isAvailable = await Sharing.isAvailableAsync();
  if (!isAvailable) {
    throw new Error('Fitur berbagi file tidak tersedia pada perangkat ini.');
  }

  const base64 = XLSX.write(workbook, { type: 'base64', bookType: 'xlsx' });
  const file = new File(Paths.cache, fileName);
  await file.write(base64, { encoding: 'base64' });

  await Sharing.shareAsync(file.uri, {
    mimeType: XLSX_MIME,
    dialogTitle: dialogTitle || fileName,
    UTI: XLSX_UTI,
  });

  return file.uri;
}

/**
 * Fungsi 1: Ekspor Rekap Lengkap (.xlsx) dengan 3 sheet:
 * - Ringkasan
 * - Data Pengukuran
 * - Perlu Perhatian
 */
export async function exportRekapExcel({
  rows = [],
  bulan = 'Semua',
  tahun = '2026',
  banjar = 'Semua Posyandu Banjar',
  totalTerdaftar = 0,
  statusLaporan = 'Draf',
  namaPoskesdes = 'Poskesdes Sesandan, Tabanan, Bali',
}) {
  if (!rows || rows.length === 0) {
    throw new Error(
      'Tidak ada data pengukuran pada periode ini untuk diekspor.'
    );
  }

  const hadirCount = rows.filter((r) => r.hadir).length;
  const counts = classifyGiziCounts(rows);
  const periodeLabel = `${bulan === 'ALL' ? 'Semua Bulan' : bulan} ${tahun}`;

  // Sheet 1: Ringkasan
  const ringkasanData = [
    ['REKAPITULASI PELAYANAN POSYANDU', ''],
    ['Nama Poskesdes / Desa', namaPoskesdes],
    ['Wilayah / Posyandu', banjar === 'ALL' ? 'Semua Posyandu Banjar' : banjar],
    ['Periode Laporan', periodeLabel],
    ['Status Laporan', statusLaporan],
    ['', ''],
    ['INDIKATOR RINGKASAN', 'JUMLAH'],
    ['Total Balita Terdaftar', totalTerdaftar || rows.length],
    ['Total Hadir / Ditimbang', hadirCount],
    ['Jumlah Gizi Baik (Normal)', counts.giziBaik],
    ['Jumlah Waspada / Gizi Kurang', counts.waspada],
    ['Jumlah BGM / Stunting / Rujukan', counts.bgmRujukan],
  ];
  const wsRingkasan = XLSX.utils.aoa_to_sheet(ringkasanData);
  wsRingkasan['!cols'] = [{ wch: 34 }, { wch: 32 }];

  // Sheet 2: Data Pengukuran
  const pengukuranRows = rows.map((row, index) => ({
    No: index + 1,
    'Nama Balita': row.nama_balita || '-',
    'Jenis Kelamin': row.jenis_kelamin === 'L' ? 'Laki-laki (L)' : 'Perempuan (P)',
    'Tanggal Lahir': row.tanggal_lahir || '-',
    'Umur (Bln)': row.umur_bulan ?? '-',
    'Nama Orang Tua': row.nama_orang_tua || '-',
    'Tanggal Kunjungan': row.tanggal || row.tanggalDisplay || '-',
    'Berat Badan (kg)': row.hadir ? row.berat_badan : '-',
    'Tinggi Badan (cm)': row.hadir ? row.tinggi_badan : '-',
    'Lingkar Kepala/Lengan': row.hadir
      ? `${row.lingkar_kepala || '-'} / ${row.lingkar_lengan || '-'} cm`
      : '-',
    'Status Gizi': row.status_gizi || '-',
    'Vitamin A/PMT': formatVitAPmt(row.imunisasi_vitamin),
    Catatan: row.catatan || '-',
  }));
  const wsPengukuran = XLSX.utils.json_to_sheet(pengukuranRows);
  wsPengukuran['!cols'] = [
    { wch: 5 },
    { wch: 24 },
    { wch: 15 },
    { wch: 13 },
    { wch: 11 },
    { wch: 22 },
    { wch: 16 },
    { wch: 15 },
    { wch: 16 },
    { wch: 22 },
    { wch: 22 },
    { wch: 22 },
    { wch: 30 },
  ];

  // Sheet 3: Perlu Perhatian
  const attentionRows = rows
    .filter((row) => {
      if (!row.hadir) return false;
      const st = String(row.status_gizi || '').toLowerCase();
      return (
        row.perlu_perhatian ||
        st.includes('waspada') ||
        st.includes('bgm') ||
        st.includes('stunting') ||
        st.includes('kurang') ||
        st.includes('rujuk')
      );
    })
    .map((row, idx) => ({
      No: idx + 1,
      'Nama Balita': row.nama_balita || '-',
      'Posyandu Banjar': row.banjar || '-',
      'Umur (Bln)': row.umur_bulan ?? '-',
      'Berat Badan (kg)': row.berat_badan,
      'Tinggi Badan (cm)': row.tinggi_badan,
      'Status Gizi': row.status_gizi || '-',
      'Nama Orang Tua': row.nama_orang_tua || '-',
      'Tindak Lanjut / Catatan': row.catatan || 'Rujuk pemantauan Meja 5 Bidan Desa',
    }));

  const wsPerluPerhatian =
    attentionRows.length > 0
      ? XLSX.utils.json_to_sheet(attentionRows)
      : XLSX.utils.aoa_to_sheet([
          ['Daftar Balita Perlu Perhatian (Waspada / BGM / Rujukan)'],
          ['Tidak ada balita berstatus Waspada / BGM / Rujukan pada periode ini.'],
        ]);
  wsPerluPerhatian['!cols'] = [
    { wch: 5 },
    { wch: 24 },
    { wch: 22 },
    { wch: 11 },
    { wch: 15 },
    { wch: 16 },
    { wch: 24 },
    { wch: 22 },
    { wch: 32 },
  ];

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, wsRingkasan, 'Ringkasan');
  XLSX.utils.book_append_sheet(wb, wsPengukuran, 'Data Pengukuran');
  XLSX.utils.book_append_sheet(wb, wsPerluPerhatian, 'Perlu Perhatian');

  const bulanToken = sanitizeFileToken(
    bulan === 'ALL' ? 'SemuaBulan' : bulan,
    'Bulan'
  );
  const tahunToken = sanitizeFileToken(tahun, '2026');
  const fileName = `Rekap_Posyandu_${bulanToken}_${tahunToken}.xlsx`;

  return saveBase64WorkbookAndShare(
    wb,
    fileName,
    `Bagikan ${fileName}`
  );
}

/**
 * Fungsi 2: Ekspor Format Impor e-PPGBM (.xlsx) dengan 1 sheet bersih.
 */
export async function exportFormatEPPGBM({
  rows = [],
  bulan = 'Semua',
  tahun = '2026',
}) {
  const measuredRows = (rows || []).filter((r) => r.hadir);
  if (measuredRows.length === 0) {
    throw new Error(
      'Tidak ada data penimbangan pada periode ini untuk format e-PPGBM.'
    );
  }

  const headers = [
    'NO',
    'NAMA_ANAK',
    'JK',
    'TGL_LAHIR',
    'NAMA_ORTU',
    'POSYANDU',
    'TGL_UKUR',
    'UMUR_BLN',
    'BERAT_KG',
    'TINGGI_CM',
    'STATUS_GIZI',
    'VIT_A',
    'PMT',
  ];

  const aoa = [
    headers,
    ...measuredRows.map((row, index) => [
      index + 1,
      row.nama_balita || '',
      row.jenis_kelamin || '',
      row.tanggal_lahir || '',
      row.nama_orang_tua || '',
      row.banjar || '',
      row.tanggal || '',
      row.umur_bulan ?? '',
      row.berat_badan ?? '',
      row.tinggi_badan ?? '',
      row.status_gizi || '',
      extractVitA(row.imunisasi_vitamin),
      extractPMT(row.imunisasi_vitamin),
    ]),
  ];

  const ws = XLSX.utils.aoa_to_sheet(aoa);
  ws['!cols'] = [
    { wch: 5 },
    { wch: 24 },
    { wch: 5 },
    { wch: 13 },
    { wch: 22 },
    { wch: 22 },
    { wch: 13 },
    { wch: 10 },
    { wch: 10 },
    { wch: 11 },
    { wch: 22 },
    { wch: 8 },
    { wch: 8 },
  ];

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'e-PPGBM');

  const bulanToken = sanitizeFileToken(
    bulan === 'ALL' ? 'SemuaBulan' : bulan,
    'Bulan'
  );
  const tahunToken = sanitizeFileToken(tahun, '2026');
  const fileName = `Format_ePPGBM_${bulanToken}_${tahunToken}.xlsx`;

  return saveBase64WorkbookAndShare(wb, fileName, `Bagikan ${fileName}`);
}

/**
 * Fungsi 3: Ekspor Laporan Resmi PDF (.pdf) siap cetak dengan expo-print.
 */
export async function exportRekapPDF({
  rows = [],
  bulan = 'Semua',
  tahun = '2026',
  banjar = 'Semua Posyandu Banjar',
  totalTerdaftar = 0,
  statusLaporan = 'Draf',
  namaBidan = 'Bd. Ni Wayan Sariani, S.Tr.Keb',
  nipBidan = '19850312 201001 2 014',
}) {
  if (!rows || rows.length === 0) {
    throw new Error(
      'Tidak ada data pengukuran pada periode ini untuk dicetak ke PDF.'
    );
  }

  const isAvailable = await Sharing.isAvailableAsync();
  if (!isAvailable) {
    throw new Error('Fitur berbagi file PDF tidak tersedia pada perangkat ini.');
  }

  const hadirCount = rows.filter((r) => r.hadir).length;
  const counts = classifyGiziCounts(rows);
  const periodeLabel = `${bulan === 'ALL' ? 'Semua Bulan' : bulan} ${tahun}`;
  const wilayahLabel = banjar === 'ALL' ? 'Semua Posyandu Banjar' : banjar;
  const tanggalCetak = new Date().toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });

  const tableRowsHtml = rows
    .map((row, idx) => {
      const statusLower = String(row.status_gizi || '').toLowerCase();
      const badgeClass =
        statusLower.includes('bgm') ||
        statusLower.includes('stunting') ||
        statusLower.includes('rujuk')
          ? 'badge-danger'
          : row.perlu_perhatian || statusLower.includes('waspada')
          ? 'badge-warn'
          : 'badge-normal';
      return `
        <tr>
          <td class="center">${idx + 1}</td>
          <td><strong>${escapeHtml(row.nama_balita)}</strong><br/><span class="muted">${escapeHtml(row.nama_orang_tua || '-')}</span></td>
          <td class="center">${escapeHtml(row.jenis_kelamin || '-')}</td>
          <td class="center">${escapeHtml(row.umur_bulan)} bln</td>
          <td class="center">${row.hadir ? escapeHtml(row.berat_badan) : '-'}</td>
          <td class="center">${row.hadir ? escapeHtml(row.tinggi_badan) : '-'}</td>
          <td class="center">${row.hadir ? `${escapeHtml(row.lingkar_kepala || '-')} / ${escapeHtml(row.lingkar_lengan || '-')}` : '-'}</td>
          <td class="center"><span class="badge ${badgeClass}">${escapeHtml(row.status_gizi)}</span></td>
          <td>${escapeHtml(formatVitAPmt(row.imunisasi_vitamin))}</td>
        </tr>
      `;
    })
    .join('');

  const html = `
    <!DOCTYPE html>
    <html lang="id">
    <head>
      <meta charset="utf-8" />
      <style>
        @page { size: A4; margin: 18mm 14mm; }
        body { font-family: Helvetica, Arial, sans-serif; color: #121c2a; font-size: 11px; line-height: 1.45; }
        .kop { border-bottom: 3px double #006768; padding-bottom: 10px; margin-bottom: 14px; text-align: center; }
        .kop-org { font-size: 11px; letter-spacing: 1px; color: #3d4949; text-transform: uppercase; }
        .kop-title { font-size: 18px; font-weight: bold; color: #006768; margin: 2px 0; }
        .kop-addr { font-size: 10px; color: #525f5d; }
        .doc-title { text-align: center; font-size: 14px; font-weight: bold; margin: 10px 0 4px; text-transform: uppercase; }
        .doc-meta { text-align: center; font-size: 11px; color: #3d4949; margin-bottom: 14px; }
        .summary-grid { width: 100%; border-collapse: collapse; margin-bottom: 14px; }
        .summary-grid td { border: 1px solid #d5ede8; background: #f7f9fa; padding: 8px 10px; width: 20%; text-align: center; }
        .sum-label { font-size: 9px; color: #525f5d; text-transform: uppercase; }
        .sum-val { font-size: 15px; font-weight: bold; color: #006768; margin-top: 2px; }
        table.data { width: 100%; border-collapse: collapse; margin-top: 6px; }
        table.data th { background: #006768; color: #ffffff; padding: 7px 6px; font-size: 10px; text-align: left; border: 1px solid #006768; }
        table.data td { border: 1px solid #dce5e4; padding: 6px; font-size: 10px; vertical-align: top; }
        table.data tr:nth-child(even) td { background: #fafcfd; }
        .center { text-align: center; }
        .muted { font-size: 9px; color: #6d7979; }
        .badge { display: inline-block; padding: 2px 7px; border-radius: 10px; font-size: 9px; font-weight: bold; }
        .badge-normal { background: #ecfdf5; color: #059669; }
        .badge-warn { background: #fef3c7; color: #b45309; }
        .badge-danger { background: #fef2f2; color: #ba1a1a; }
        .sig-wrap { margin-top: 28px; width: 100%; }
        .sig-box { float: right; width: 240px; text-align: center; font-size: 11px; }
        .sig-space { height: 56px; }
        .sig-name { font-weight: bold; text-decoration: underline; }
      </style>
    </head>
    <body>
      <div class="kop">
        <div class="kop-org">Pemerintah Kabupaten Tabanan • Puskesmas Tabanan</div>
        <div class="kop-title">POSKESDES SESANDAN</div>
        <div class="kop-addr">Desa Sesandan, Kecamatan Tabanan, Kabupaten Tabanan, Bali • Sistem Informasi Pelayanan Posyandu (SIP)</div>
      </div>

      <div class="doc-title">Laporan Rekapitulasi Pelayanan &amp; Antropometri Balita</div>
      <div class="doc-meta">
        Wilayah: <strong>${escapeHtml(wilayahLabel)}</strong> &nbsp;|&nbsp;
        Periode: <strong>${escapeHtml(periodeLabel)}</strong> &nbsp;|&nbsp;
        Status: <strong>${escapeHtml(statusLaporan)}</strong>
      </div>

      <table class="summary-grid">
        <tr>
          <td><div class="sum-label">Terdaftar</div><div class="sum-val">${totalTerdaftar || rows.length}</div></td>
          <td><div class="sum-label">Hadir / Timbang</div><div class="sum-val">${hadirCount}</div></td>
          <td><div class="sum-label">Gizi Baik</div><div class="sum-val">${counts.giziBaik}</div></td>
          <td><div class="sum-label">Waspada</div><div class="sum-val">${counts.waspada}</div></td>
          <td><div class="sum-label">BGM / Rujukan</div><div class="sum-val">${counts.bgmRujukan}</div></td>
        </tr>
      </table>

      <table class="data">
        <thead>
          <tr>
            <th class="center" style="width:28px;">No</th>
            <th>Nama Balita &amp; Ortu</th>
            <th class="center" style="width:28px;">JK</th>
            <th class="center" style="width:48px;">Umur</th>
            <th class="center" style="width:48px;">BB (kg)</th>
            <th class="center" style="width:52px;">TB (cm)</th>
            <th class="center" style="width:74px;">LiK / LiLA</th>
            <th class="center" style="width:98px;">Status Gizi</th>
            <th style="width:90px;">Vit A / PMT</th>
          </tr>
        </thead>
        <tbody>
          ${tableRowsHtml}
        </tbody>
      </table>

      <div class="sig-wrap">
        <div class="sig-box">
          <div>Sesandan, ${escapeHtml(tanggalCetak)}</div>
          <div>Mengetahui,</div>
          <div><strong>Bidan Desa Poskesdes Sesandan</strong></div>
          <div class="sig-space"></div>
          <div class="sig-name">${escapeHtml(namaBidan)}</div>
          <div>NIP. ${escapeHtml(nipBidan)}</div>
        </div>
      </div>
    </body>
    </html>
  `;

  const { uri } = await Print.printToFileAsync({ html });

  const bulanToken = sanitizeFileToken(
    bulan === 'ALL' ? 'SemuaBulan' : bulan,
    'Bulan'
  );
  const tahunToken = sanitizeFileToken(tahun, '2026');
  const fileName = `Laporan_Posyandu_${bulanToken}_${tahunToken}.pdf`;

  // Salin ke nama file yang rapi di cache agar mudah dikenali saat dibagikan
  let shareUri = uri;
  try {
    const srcFile = new File(uri);
    const destFile = new File(Paths.cache, fileName);
    if (destFile.exists) {
      destFile.delete();
    }
    srcFile.copy(destFile);
    shareUri = destFile.uri;
  } catch {
    shareUri = uri;
  }

  await Sharing.shareAsync(shareUri, {
    mimeType: PDF_MIME,
    dialogTitle: `Bagikan ${fileName}`,
    UTI: PDF_UTI,
  });

  return shareUri;
}

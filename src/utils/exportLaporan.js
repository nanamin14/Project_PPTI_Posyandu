import { Platform } from 'react-native';
import XLSX from 'xlsx-js-style';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import * as Print from 'expo-print';

const XLSX_MIME =
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
const XLSX_UTI = 'org.openxmlformats.spreadsheetml.sheet';
const PDF_MIME = 'application/pdf';
const PDF_UTI = 'com.adobe.pdf';

// ---------- Helper Utilitas Umum ----------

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

function getStatusCategory(statusGizi = '', perluPerhatian = false) {
  const st = String(statusGizi || '').toLowerCase();
  if (
    st.includes('bgm') ||
    st.includes('rujuk') ||
    st.includes('stunting') ||
    st.includes('buruk')
  ) {
    return 'bgm';
  }
  if (
    st.includes('waspada') ||
    st.includes('pantau') ||
    st.includes('kurang') ||
    perluPerhatian
  ) {
    return 'waspada';
  }
  if (st.includes('belum')) {
    return 'muted';
  }
  return 'normal';
}

function classifyGiziCounts(rows = []) {
  let giziBaik = 0;
  let waspada = 0;
  let bgmRujukan = 0;

  rows.forEach((row) => {
    if (!row.hadir) return;
    const cat = getStatusCategory(row.status_gizi, row.perlu_perhatian);
    if (cat === 'bgm') {
      bgmRujukan += 1;
    } else if (cat === 'waspada') {
      waspada += 1;
    } else if (cat === 'normal') {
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
  const vit = list.find((item) =>
    String(item).toLowerCase().includes('vitamin a')
  );
  return vit ? 'Ya' : 'Tidak';
}

function extractPMT(imunisasiList = []) {
  const list = Array.isArray(imunisasiList) ? imunisasiList : [];
  const pmt = list.find((item) => String(item).toLowerCase().includes('pmt'));
  return pmt ? 'Ya' : 'Tidak';
}

// ---------- Styling Excel (xlsx-js-style — strictly 6-digit hex RGB tanpa '#') ----------

const CELL_BORDER = {
  top: { style: 'thin', color: { rgb: 'CBD5E1' } },
  bottom: { style: 'thin', color: { rgb: 'CBD5E1' } },
  left: { style: 'thin', color: { rgb: 'CBD5E1' } },
  right: { style: 'thin', color: { rgb: 'CBD5E1' } },
};

const HEADER_BORDER = {
  top: { style: 'thin', color: { rgb: '004F50' } },
  bottom: { style: 'medium', color: { rgb: '004F50' } },
  left: { style: 'thin', color: { rgb: '004F50' } },
  right: { style: 'thin', color: { rgb: '004F50' } },
};

const TITLE_STYLE = {
  font: { name: 'Calibri', sz: 14, bold: true, color: { rgb: 'FFFFFF' } },
  fill: { patternType: 'solid', fgColor: { rgb: '006768' } },
  alignment: { horizontal: 'center', vertical: 'center', wrapText: true },
  border: HEADER_BORDER,
};

const SUBTITLE_STYLE = {
  font: { name: 'Calibri', sz: 10, italic: true, color: { rgb: '006768' } },
  fill: { patternType: 'solid', fgColor: { rgb: 'E6F4F1' } },
  alignment: { horizontal: 'center', vertical: 'center', wrapText: true },
  border: {
    top: { style: 'thin', color: { rgb: 'A7D7D0' } },
    bottom: { style: 'thin', color: { rgb: 'A7D7D0' } },
    left: { style: 'thin', color: { rgb: 'A7D7D0' } },
    right: { style: 'thin', color: { rgb: 'A7D7D0' } },
  },
};

const HEADER_STYLE = {
  font: { name: 'Calibri', sz: 11, bold: true, color: { rgb: 'FFFFFF' } },
  fill: { patternType: 'solid', fgColor: { rgb: '006768' } },
  alignment: { horizontal: 'center', vertical: 'center', wrapText: true },
  border: HEADER_BORDER,
};

function buildDataCellStyle({
  align = 'left',
  zebra = false,
  bold = false,
  statusCategory = null,
}) {
  let fgColor = zebra ? 'F4FAF9' : 'FFFFFF';
  let fontColor = '121C2A';
  let isBold = bold;

  if (statusCategory === 'normal') {
    fgColor = 'DCFCE7';
    fontColor = '166534';
    isBold = true;
  } else if (statusCategory === 'waspada') {
    fgColor = 'FEF3C7';
    fontColor = '92400E';
    isBold = true;
  } else if (statusCategory === 'bgm') {
    fgColor = 'FEE2E2';
    fontColor = '991B1B';
    isBold = true;
  } else if (statusCategory === 'muted') {
    fgColor = 'F1F5F9';
    fontColor = '475569';
  }

  return {
    font: { name: 'Calibri', sz: 10, bold: isBold, color: { rgb: fontColor } },
    fill: { patternType: 'solid', fgColor: { rgb: fgColor } },
    alignment: { horizontal: align, vertical: 'center', wrapText: true },
    border: CELL_BORDER,
  };
}

function setCellStyle(ws, r, c, style) {
  const addr = XLSX.utils.encode_cell({ r, c });
  if (!ws[addr]) {
    ws[addr] = { t: 's', v: '' };
  }
  ws[addr].s = style;
}

function computeAutoCols(aoa, startRow = 0, minWch = 8, maxWch = 44) {
  const colCount = Math.max(
    ...aoa.slice(startRow).map((row) => (Array.isArray(row) ? row.length : 0)),
    1
  );
  const widths = new Array(colCount).fill(minWch);

  for (let r = startRow; r < aoa.length; r += 1) {
    const row = aoa[r];
    if (!Array.isArray(row)) continue;
    for (let c = 0; c < colCount; c += 1) {
      const val = row[c];
      if (val === null || val === undefined) continue;
      const lines = String(val).split('\n');
      const maxLine = Math.max(...lines.map((l) => l.length));
      // Tambah margin ekstra +4 karakter agar teks tidak terpotong di Microsoft Excel
      const needed = maxLine + 4;
      if (needed > widths[c]) {
        widths[c] = Math.min(needed, maxWch);
      }
    }
  }

  return widths.map((wch) => ({ wch }));
}

function applyStyledTableSheet(
  ws,
  aoa,
  {
    hasTitleBlock = true,
    headerRowIndex = 2,
    centerCols = [],
    statusColIndex = -1,
    rowMeta = [],
  } = {}
) {
  const colCount = (aoa[headerRowIndex] || []).length;
  const centerSet = new Set(centerCols);
  const merges = [];
  const rowsConfig = [];

  if (hasTitleBlock && colCount > 1) {
    // Baris 0: Judul utama (merged)
    merges.push({ s: { r: 0, c: 0 }, e: { r: 0, c: colCount - 1 } });
    for (let c = 0; c < colCount; c += 1) {
      setCellStyle(ws, 0, c, TITLE_STYLE);
    }
    rowsConfig[0] = { hpt: 30 };

    // Baris 1: Subjudul periode/wilayah (merged)
    if (headerRowIndex >= 2) {
      merges.push({ s: { r: 1, c: 0 }, e: { r: 1, c: colCount - 1 } });
      for (let c = 0; c < colCount; c += 1) {
        setCellStyle(ws, 1, c, SUBTITLE_STYLE);
      }
      rowsConfig[1] = { hpt: 22 };
    }
  }

  // Baris header tabel
  for (let c = 0; c < colCount; c += 1) {
    setCellStyle(ws, headerRowIndex, c, HEADER_STYLE);
  }
  rowsConfig[headerRowIndex] = { hpt: 28 };

  // Baris isi tabel
  for (let r = headerRowIndex + 1; r < aoa.length; r += 1) {
    const dataIdx = r - (headerRowIndex + 1);
    const zebra = dataIdx % 2 === 1;
    const meta = rowMeta[dataIdx];

    if (meta && meta.isEmptyBanner && colCount > 1) {
      merges.push({ s: { r, c: 0 }, e: { r, c: colCount - 1 } });
      for (let c = 0; c < colCount; c += 1) {
        setCellStyle(
          ws,
          r,
          c,
          buildDataCellStyle({ align: 'center', zebra: false, bold: false })
        );
      }
      rowsConfig[r] = { hpt: 26 };
      continue;
    }

    for (let c = 0; c < colCount; c += 1) {
      const statusCategory =
        c === statusColIndex && meta ? meta.statusCategory : null;
      setCellStyle(
        ws,
        r,
        c,
        buildDataCellStyle({
          align: centerSet.has(c) ? 'center' : 'left',
          zebra,
          statusCategory,
        })
      );
    }
    rowsConfig[r] = { hpt: 22 };
  }

  if (merges.length > 0) {
    ws['!merges'] = merges;
  }
  ws['!cols'] = computeAutoCols(aoa, headerRowIndex);
  ws['!rows'] = rowsConfig;
}

function downloadWorkbookOnWeb(workbook, fileName) {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    throw new Error('Lingkungan browser tidak tersedia untuk mengunduh file.');
  }
  const wbout = XLSX.write(workbook, { type: 'array', bookType: 'xlsx' });
  const blob = new Blob([wbout], { type: XLSX_MIME });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 1500);
  return fileName;
}

function printHtmlViaHiddenIframe(html) {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || typeof document === 'undefined') {
      reject(new Error('Lingkungan browser tidak tersedia untuk mencetak PDF.'));
      return;
    }

    const iframe = document.createElement('iframe');
    iframe.style.position = 'fixed';
    iframe.style.right = '0';
    iframe.style.bottom = '0';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = '0';
    iframe.style.visibility = 'hidden';
    document.body.appendChild(iframe);

    let cleaned = false;
    const cleanup = () => {
      if (cleaned) return;
      cleaned = true;
      setTimeout(() => {
        if (iframe.parentNode) {
          iframe.parentNode.removeChild(iframe);
        }
      }, 500);
    };

    try {
      const doc = iframe.contentDocument || iframe.contentWindow?.document;
      if (!doc || !iframe.contentWindow) {
        cleanup();
        reject(new Error('Gagal menyiapkan dokumen cetak PDF pada browser.'));
        return;
      }

      doc.open();
      doc.write(html);
      doc.close();

      setTimeout(() => {
        try {
          iframe.contentWindow.onafterprint = () => {
            cleanup();
          };
          iframe.contentWindow.focus();
          iframe.contentWindow.print();
          // Fallback cleanup jika browser tidak memicu onafterprint
          setTimeout(cleanup, 4000);
          resolve(true);
        } catch (err) {
          cleanup();
          reject(err);
        }
      }, 280);
    } catch (err) {
      cleanup();
      reject(err);
    }
  });
}

async function writeBase64ToCacheAndShare({
  base64,
  fileName,
  mimeType,
  UTI,
  dialogTitle,
}) {
  const isAvailable = await Sharing.isAvailableAsync();
  if (!isAvailable) {
    throw new Error('Fitur berbagi file tidak tersedia pada perangkat ini.');
  }

  const file = new File(Paths.cache, fileName);
  if (file.exists) {
    try {
      file.delete();
    } catch {
      // Lanjutkan overwrite jika file cache lama terkunci
    }
  }

  await file.write(base64, { encoding: 'base64' });

  if (!file.exists || (typeof file.size === 'number' && file.size <= 0)) {
    throw new Error(
      `File ${fileName} kosong atau gagal disimpan ke penyimpanan sementara.`
    );
  }

  await Sharing.shareAsync(file.uri, {
    mimeType,
    dialogTitle: dialogTitle || fileName,
    UTI,
  });

  return file.uri;
}

// ---------- Builder Workbook Excel (Pure Functions untuk Ekspor & Uji) ----------

export function buildRekapWorkbook({
  rows = [],
  bulan = 'Semua',
  tahun = '2026',
  banjar = 'Semua Posyandu Banjar',
  totalTerdaftar = 0,
  statusLaporan = 'Draf',
  namaPoskesdes = 'Poskesdes Sesandan, Tabanan, Bali',
}) {
  const hadirCount = rows.filter((r) => r.hadir).length;
  const counts = classifyGiziCounts(rows);
  const periodeLabel = `${bulan === 'ALL' ? 'Semua Bulan' : bulan} ${tahun}`;
  const wilayahLabel = banjar === 'ALL' ? 'Semua Posyandu Banjar' : banjar;

  // --- Sheet 1: Ringkasan ---
  const ringkasanAoa = [
    ['REKAPITULASI PELAYANAN POSYANDU — POSKESDES SESANDAN', ''],
    [`Periode: ${periodeLabel}  •  Wilayah: ${wilayahLabel}`, ''],
    ['', ''],
    ['INFORMASI LAPORAN', 'KETERANGAN'],
    ['Nama Poskesdes / Desa', namaPoskesdes],
    ['Wilayah / Posyandu', wilayahLabel],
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
  const wsRingkasan = XLSX.utils.aoa_to_sheet(ringkasanAoa);
  wsRingkasan['!merges'] = [
    { s: { r: 0, c: 0 }, e: { r: 0, c: 1 } },
    { s: { r: 1, c: 0 }, e: { r: 1, c: 1 } },
  ];
  setCellStyle(wsRingkasan, 0, 0, TITLE_STYLE);
  setCellStyle(wsRingkasan, 0, 1, TITLE_STYLE);
  setCellStyle(wsRingkasan, 1, 0, SUBTITLE_STYLE);
  setCellStyle(wsRingkasan, 1, 1, SUBTITLE_STYLE);

  [3, 9].forEach((hdrRow) => {
    setCellStyle(wsRingkasan, hdrRow, 0, HEADER_STYLE);
    setCellStyle(wsRingkasan, hdrRow, 1, HEADER_STYLE);
  });

  for (let r = 4; r <= 7; r += 1) {
    const zebra = (r - 4) % 2 === 1;
    setCellStyle(
      wsRingkasan,
      r,
      0,
      buildDataCellStyle({ align: 'left', zebra, bold: true })
    );
    setCellStyle(
      wsRingkasan,
      r,
      1,
      buildDataCellStyle({ align: 'left', zebra })
    );
  }

  const indicatorRowStatus = {
    12: 'normal',
    13: 'waspada',
    14: 'bgm',
  };
  for (let r = 10; r <= 14; r += 1) {
    const zebra = (r - 10) % 2 === 1;
    const statusCat = indicatorRowStatus[r] || null;
    setCellStyle(
      wsRingkasan,
      r,
      0,
      buildDataCellStyle({ align: 'left', zebra, bold: true })
    );
    setCellStyle(
      wsRingkasan,
      r,
      1,
      buildDataCellStyle({
        align: 'center',
        zebra,
        bold: true,
        statusCategory: statusCat,
      })
    );
  }

  wsRingkasan['!cols'] = computeAutoCols(ringkasanAoa, 3, 28, 46);
  wsRingkasan['!rows'] = [
    { hpt: 30 },
    { hpt: 22 },
    { hpt: 10 },
    { hpt: 26 },
    { hpt: 22 },
    { hpt: 22 },
    { hpt: 22 },
    { hpt: 22 },
    { hpt: 10 },
    { hpt: 26 },
    { hpt: 23 },
    { hpt: 23 },
    { hpt: 23 },
    { hpt: 23 },
    { hpt: 23 },
  ];

  // --- Sheet 2: Data Pengukuran ---
  const pengukuranHeader = [
    'No',
    'Nama Balita',
    'Jenis Kelamin',
    'Tanggal Lahir',
    'Umur (Bln)',
    'Nama Orang Tua',
    'Tanggal Kunjungan',
    'Berat Badan (kg)',
    'Tinggi Badan (cm)',
    'Lingkar Kepala/Lengan',
    'Status Gizi',
    'Vitamin A/PMT',
    'Catatan',
  ];
  const pengukuranMeta = [];
  const pengukuranBody = rows.map((row, index) => {
    pengukuranMeta.push({
      statusCategory: getStatusCategory(row.status_gizi, row.perlu_perhatian),
    });
    return [
      index + 1,
      row.nama_balita || '-',
      row.jenis_kelamin === 'L'
        ? 'Laki-laki (L)'
        : row.jenis_kelamin === 'P'
        ? 'Perempuan (P)'
        : row.jenis_kelamin || '-',
      row.tanggal_lahir || '-',
      row.umur_bulan ?? '-',
      row.nama_orang_tua || '-',
      row.tanggal || row.tanggalDisplay || '-',
      row.hadir ? row.berat_badan : '-',
      row.hadir ? row.tinggi_badan : '-',
      row.hadir
        ? `${row.lingkar_kepala || '-'} / ${row.lingkar_lengan || '-'} cm`
        : '-',
      row.status_gizi || '-',
      formatVitAPmt(row.imunisasi_vitamin),
      row.catatan || '-',
    ];
  });

  const pengukuranAoa = [
    ['DATA PENGUKURAN & ANTROPOMETRI BALITA — POSKESDES SESANDAN'],
    [`Periode: ${periodeLabel}  •  Wilayah: ${wilayahLabel}`],
    pengukuranHeader,
    ...pengukuranBody,
  ];
  const wsPengukuran = XLSX.utils.aoa_to_sheet(pengukuranAoa);
  applyStyledTableSheet(wsPengukuran, pengukuranAoa, {
    hasTitleBlock: true,
    headerRowIndex: 2,
    centerCols: [0, 2, 3, 4, 6, 7, 8, 9, 10],
    statusColIndex: 10,
    rowMeta: pengukuranMeta,
  });

  // --- Sheet 3: Perlu Perhatian ---
  const attentionHeader = [
    'No',
    'Nama Balita',
    'Posyandu Banjar',
    'Umur (Bln)',
    'Berat Badan (kg)',
    'Tinggi Badan (cm)',
    'Status Gizi',
    'Nama Orang Tua',
    'Tindak Lanjut / Catatan',
  ];
  const attentionList = rows.filter((row) => {
    if (!row.hadir) return false;
    const cat = getStatusCategory(row.status_gizi, row.perlu_perhatian);
    return cat === 'waspada' || cat === 'bgm';
  });

  const attentionMeta = [];
  const attentionBody =
    attentionList.length > 0
      ? attentionList.map((row, idx) => {
          attentionMeta.push({
            statusCategory: getStatusCategory(
              row.status_gizi,
              row.perlu_perhatian
            ),
          });
          return [
            idx + 1,
            row.nama_balita || '-',
            row.banjar || '-',
            row.umur_bulan ?? '-',
            row.berat_badan,
            row.tinggi_badan,
            row.status_gizi || '-',
            row.nama_orang_tua || '-',
            row.catatan || 'Rujuk pemantauan Meja 5 Bidan Desa',
          ];
        })
      : (() => {
          attentionMeta.push({ isEmptyBanner: true });
          return [
            [
              'Tidak ada balita berstatus Waspada / BGM / Rujukan pada periode ini.',
            ],
          ];
        })();

  const attentionAoa = [
    ['DAFTAR BALITA PERLU PERHATIAN (WASPADA / BGM / RUJUKAN)'],
    [`Periode: ${periodeLabel}  •  Wilayah: ${wilayahLabel}`],
    attentionHeader,
    ...attentionBody,
  ];
  const wsPerluPerhatian = XLSX.utils.aoa_to_sheet(attentionAoa);
  applyStyledTableSheet(wsPerluPerhatian, attentionAoa, {
    hasTitleBlock: true,
    headerRowIndex: 2,
    centerCols: [0, 3, 4, 5, 6],
    statusColIndex: 6,
    rowMeta: attentionMeta,
  });

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, wsRingkasan, 'Ringkasan');
  XLSX.utils.book_append_sheet(wb, wsPengukuran, 'Data Pengukuran');
  XLSX.utils.book_append_sheet(wb, wsPerluPerhatian, 'Perlu Perhatian');
  return wb;
}

export function buildEPPGBMWorkbook({ rows = [] }) {
  const measuredRows = (rows || []).filter((r) => r.hadir);

  // Baris 1 langsung nama kolom standar impor e-PPGBM tanpa judul tambahan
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

  const rowMeta = [];
  const body = measuredRows.map((row, index) => {
    rowMeta.push({
      statusCategory: getStatusCategory(row.status_gizi, row.perlu_perhatian),
    });
    return [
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
    ];
  });

  const aoa = [headers, ...body];
  const ws = XLSX.utils.aoa_to_sheet(aoa);
  applyStyledTableSheet(ws, aoa, {
    hasTitleBlock: false,
    headerRowIndex: 0,
    centerCols: [0, 2, 3, 6, 7, 8, 9, 10, 11, 12],
    statusColIndex: 10,
    rowMeta,
  });

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'e-PPGBM');
  return wb;
}

// ---------- Fungsi 1: Ekspor Rekap Lengkap (.xlsx) 3 Sheet ----------

export async function exportRekapExcel(params = {}) {
  const { rows = [], bulan = 'Semua', tahun = '2026' } = params;
  if (!rows || rows.length === 0) {
    throw new Error(
      'Tidak ada data pengukuran pada periode ini untuk diekspor.'
    );
  }

  const wb = buildRekapWorkbook(params);
  const bulanToken = sanitizeFileToken(
    bulan === 'ALL' ? 'SemuaBulan' : bulan,
    'Bulan'
  );
  const tahunToken = sanitizeFileToken(tahun, '2026');
  const fileName = `Rekap_Posyandu_${bulanToken}_${tahunToken}.xlsx`;

  if (Platform.OS === 'web') {
    return downloadWorkbookOnWeb(wb, fileName);
  }

  const base64 = XLSX.write(wb, { type: 'base64', bookType: 'xlsx' });

  return writeBase64ToCacheAndShare({
    base64,
    fileName,
    mimeType: XLSX_MIME,
    UTI: XLSX_UTI,
    dialogTitle: `Bagikan ${fileName}`,
  });
}

// ---------- Fungsi 2: Ekspor Format Impor e-PPGBM (.xlsx) ----------

export async function exportFormatEPPGBM(params = {}) {
  const { rows = [], bulan = 'Semua', tahun = '2026' } = params;
  const measuredRows = (rows || []).filter((r) => r.hadir);
  if (measuredRows.length === 0) {
    throw new Error(
      'Tidak ada data penimbangan pada periode ini untuk format e-PPGBM.'
    );
  }

  const wb = buildEPPGBMWorkbook(params);
  const bulanToken = sanitizeFileToken(
    bulan === 'ALL' ? 'SemuaBulan' : bulan,
    'Bulan'
  );
  const tahunToken = sanitizeFileToken(tahun, '2026');
  const fileName = `Format_ePPGBM_${bulanToken}_${tahunToken}.xlsx`;

  if (Platform.OS === 'web') {
    return downloadWorkbookOnWeb(wb, fileName);
  }

  const base64 = XLSX.write(wb, { type: 'base64', bookType: 'xlsx' });

  return writeBase64ToCacheAndShare({
    base64,
    fileName,
    mimeType: XLSX_MIME,
    UTI: XLSX_UTI,
    dialogTitle: `Bagikan ${fileName}`,
  });
}

// ---------- Builder HTML PDF A4 Landscape ----------

export function buildRekapPDFHtml({
  rows = [],
  bulan = 'Semua',
  tahun = '2026',
  banjar = 'Semua Posyandu Banjar',
  totalTerdaftar = 0,
  statusLaporan = 'Draf',
  namaBidan = 'Bd. Ni Wayan Sariani, S.Tr.Keb',
  nipBidan = '19850312 201001 2 014',
}) {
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
      const cat = getStatusCategory(row.status_gizi, row.perlu_perhatian);
      const badgeClass =
        cat === 'bgm'
          ? 'badge-danger'
          : cat === 'waspada'
          ? 'badge-warn'
          : cat === 'muted'
          ? 'badge-muted'
          : 'badge-normal';
      return `
        <tr>
          <td class="center">${idx + 1}</td>
          <td>
            <div class="balita-name">${escapeHtml(row.nama_balita)}</div>
            <div class="muted">Ortu: ${escapeHtml(row.nama_orang_tua || '-')} • ${escapeHtml(row.banjar || '-')}</div>
          </td>
          <td class="center">${escapeHtml(row.jenis_kelamin || '-')}</td>
          <td class="center">${escapeHtml(row.tanggal || row.tanggalDisplay || '-')}</td>
          <td class="center">${escapeHtml(row.umur_bulan)} bln</td>
          <td class="center num">${row.hadir ? escapeHtml(row.berat_badan) : '-'}</td>
          <td class="center num">${row.hadir ? escapeHtml(row.tinggi_badan) : '-'}</td>
          <td class="center">${row.hadir ? `${escapeHtml(row.lingkar_kepala || '-')} / ${escapeHtml(row.lingkar_lengan || '-')}` : '-'}</td>
          <td class="center"><span class="badge ${badgeClass}">${escapeHtml(row.status_gizi)}</span></td>
          <td>${escapeHtml(formatVitAPmt(row.imunisasi_vitamin))}</td>
          <td>${escapeHtml(row.catatan || '-')}</td>
        </tr>
      `;
    })
    .join('');

  return `
    <!DOCTYPE html>
    <html lang="id">
    <head>
      <meta charset="utf-8" />
      <style>
        @page {
          size: A4 landscape;
          margin: 14mm;
        }
        * {
          box-sizing: border-box;
        }
        body {
          font-family: Helvetica, Arial, sans-serif;
          color: #121c2a;
          font-size: 10.5px;
          line-height: 1.4;
          margin: 0;
          padding: 0;
        }
        .kop {
          border-bottom: 4px double #006768;
          padding-bottom: 8px;
          margin-bottom: 12px;
          text-align: center;
        }
        .kop-org {
          font-size: 10px;
          letter-spacing: 1px;
          color: #3d4949;
          text-transform: uppercase;
          font-weight: bold;
        }
        .kop-title {
          font-size: 19px;
          font-weight: bold;
          color: #006768;
          margin: 3px 0 2px;
          letter-spacing: 0.6px;
        }
        .kop-addr {
          font-size: 9.5px;
          color: #525f5d;
        }
        .doc-title {
          text-align: center;
          font-size: 13px;
          font-weight: bold;
          margin: 8px 0 3px;
          text-transform: uppercase;
          color: #121c2a;
        }
        .doc-meta {
          text-align: center;
          font-size: 10px;
          color: #3d4949;
          margin-bottom: 12px;
        }
        .summary-grid {
          width: 100%;
          border-collapse: collapse;
          margin-bottom: 12px;
        }
        .summary-grid td {
          border: 1px solid #cbd5e1;
          background: #f4faf9;
          padding: 7px 10px;
          width: 20%;
          text-align: center;
        }
        .sum-label {
          font-size: 8.5px;
          color: #475569;
          text-transform: uppercase;
          font-weight: bold;
          letter-spacing: 0.3px;
        }
        .sum-val {
          font-size: 15px;
          font-weight: bold;
          color: #006768;
          margin-top: 2px;
        }
        .sum-val.ok { color: #15803d; }
        .sum-val.warn { color: #b45309; }
        .sum-val.danger { color: #b91c1c; }
        table.data {
          width: 100%;
          border-collapse: collapse;
          margin-top: 4px;
        }
        table.data thead {
          display: table-header-group;
        }
        table.data tr {
          page-break-inside: avoid;
        }
        table.data th {
          background-color: #006768;
          color: #ffffff;
          padding: 7px 6px;
          font-size: 9.5px;
          font-weight: bold;
          text-align: left;
          border: 1px solid #004f50;
        }
        table.data th.center {
          text-align: center;
        }
        table.data td {
          border: 1px solid #cbd5e1;
          padding: 6px;
          font-size: 9.5px;
          vertical-align: middle;
        }
        table.data tbody tr:nth-child(even) td {
          background-color: #f4faf9;
        }
        .balita-name {
          font-weight: bold;
          color: #121c2a;
        }
        .center {
          text-align: center;
        }
        .num {
          font-weight: bold;
        }
        .muted {
          font-size: 8.5px;
          color: #64748b;
          margin-top: 1px;
        }
        .badge {
          display: inline-block;
          padding: 2px 7px;
          border-radius: 999px;
          font-size: 8.5px;
          font-weight: bold;
          white-space: nowrap;
        }
        .badge-normal {
          background-color: #dcfce7;
          color: #166534;
          border: 1px solid #bbf7d0;
        }
        .badge-warn {
          background-color: #fef3c7;
          color: #92400e;
          border: 1px solid #fde68a;
        }
        .badge-danger {
          background-color: #fee2e2;
          color: #991b1b;
          border: 1px solid #fecaca;
        }
        .badge-muted {
          background-color: #f1f5f9;
          color: #475569;
          border: 1px solid #e2e8f0;
        }
        .sig-wrap {
          margin-top: 22px;
          width: 100%;
          page-break-inside: avoid;
        }
        .sig-table {
          width: 100%;
          border-collapse: collapse;
        }
        .sig-note {
          width: 65%;
          vertical-align: bottom;
          font-size: 9px;
          color: #64748b;
        }
        .sig-box {
          width: 35%;
          text-align: center;
          font-size: 10px;
          vertical-align: top;
        }
        .sig-space {
          height: 52px;
        }
        .sig-name {
          font-weight: bold;
          text-decoration: underline;
          color: #121c2a;
        }
      </style>
    </head>
    <body>
      <div class="kop">
        <div class="kop-org">Pemerintah Kabupaten Tabanan • Dinas Kesehatan • Puskesmas Tabanan</div>
        <div class="kop-title">POSKESDES SESANDAN</div>
        <div class="kop-addr">Desa Sesandan, Kecamatan Tabanan, Kabupaten Tabanan, Bali • Sistem Informasi Pelayanan Posyandu (SIP)</div>
      </div>

      <div class="doc-title">Laporan Resmi Rekapitulasi Pelayanan &amp; Antropometri Balita</div>
      <div class="doc-meta">
        Wilayah: <strong>${escapeHtml(wilayahLabel)}</strong> &nbsp;|&nbsp;
        Periode: <strong>${escapeHtml(periodeLabel)}</strong> &nbsp;|&nbsp;
        Status Laporan: <strong>${escapeHtml(statusLaporan)}</strong> &nbsp;|&nbsp;
        Dicetak: <strong>${escapeHtml(tanggalCetak)}</strong>
      </div>

      <table class="summary-grid">
        <tr>
          <td>
            <div class="sum-label">Total Balita</div>
            <div class="sum-val">${totalTerdaftar || rows.length}</div>
          </td>
          <td>
            <div class="sum-label">Hadir / Ditimbang</div>
            <div class="sum-val">${hadirCount}</div>
          </td>
          <td>
            <div class="sum-label">Gizi Baik</div>
            <div class="sum-val ok">${counts.giziBaik}</div>
          </td>
          <td>
            <div class="sum-label">Waspada</div>
            <div class="sum-val warn">${counts.waspada}</div>
          </td>
          <td>
            <div class="sum-label">BGM / Rujukan</div>
            <div class="sum-val danger">${counts.bgmRujukan}</div>
          </td>
        </tr>
      </table>

      <table class="data">
        <thead>
          <tr>
            <th class="center" style="width:28px;">No</th>
            <th style="width:175px;">Nama Balita &amp; Orang Tua</th>
            <th class="center" style="width:28px;">JK</th>
            <th class="center" style="width:72px;">Tgl Ukur</th>
            <th class="center" style="width:48px;">Umur</th>
            <th class="center" style="width:52px;">BB (kg)</th>
            <th class="center" style="width:54px;">TB (cm)</th>
            <th class="center" style="width:74px;">LiK / LiLA</th>
            <th class="center" style="width:110px;">Status Gizi</th>
            <th style="width:92px;">Vit A / PMT</th>
            <th>Catatan</th>
          </tr>
        </thead>
        <tbody>
          ${tableRowsHtml}
        </tbody>
      </table>

      <div class="sig-wrap">
        <table class="sig-table">
          <tr>
            <td class="sig-note">
              Dicetak otomatis melalui Aplikasi Posyandu Poskesdes Sesandan pada ${escapeHtml(tanggalCetak)}.<br/>
              Standar penilaian status gizi mengacu pada kurva antropometri KMS Kemenkes RI / WHO.
            </td>
            <td class="sig-box">
              <div>Sesandan, ${escapeHtml(tanggalCetak)}</div>
              <div>Mengetahui,</div>
              <div><strong>Bidan Desa Poskesdes Sesandan</strong></div>
              <div class="sig-space"></div>
              <div class="sig-name">${escapeHtml(namaBidan)}</div>
              <div>NIP. ${escapeHtml(nipBidan)}</div>
            </td>
          </tr>
        </table>
      </div>
    </body>
    </html>
  `;
}

// ---------- Fungsi 3: Bagikan Laporan Resmi PDF (.pdf) via Base64 Cache / Web Iframe ----------

export async function exportRekapPDF(params = {}) {
  const { rows = [], bulan = 'Semua', tahun = '2026' } = params;
  if (!rows || rows.length === 0) {
    throw new Error(
      'Tidak ada data pengukuran pada periode ini untuk dicetak ke PDF.'
    );
  }

  const html = buildRekapPDFHtml(params);

  if (Platform.OS === 'web') {
    return printHtmlViaHiddenIframe(html);
  }

  const { base64 } = await Print.printToFileAsync({
    html,
    base64: true,
  });

  if (!base64) {
    throw new Error('Gagal menghasilkan data PDF (base64 kosong).');
  }

  const bulanToken = sanitizeFileToken(
    bulan === 'ALL' ? 'SemuaBulan' : bulan,
    'Bulan'
  );
  const tahunToken = sanitizeFileToken(tahun, '2026');
  const fileName = `Rekap_Posyandu_${bulanToken}_${tahunToken}.pdf`;

  return writeBase64ToCacheAndShare({
    base64,
    fileName,
    mimeType: PDF_MIME,
    UTI: PDF_UTI,
    dialogTitle: 'Bagikan Laporan Resmi PDF',
  });
}

// ---------- Fungsi 4: Pratinjau Cetak / Simpan PDF Langsung ke HP / Web ----------

export async function previewCetakPDF(params = {}) {
  const { rows = [] } = params;
  if (!rows || rows.length === 0) {
    throw new Error(
      'Tidak ada data pengukuran pada periode ini untuk dicetak.'
    );
  }

  const html = buildRekapPDFHtml(params);

  if (Platform.OS === 'web') {
    return printHtmlViaHiddenIframe(html);
  }

  await Print.printAsync({ html });
}

// ---------- Fungsi 5 & 6: Ekspor Data Pengguna (Excel & PDF Resmi — Web + Mobile) ----------

export function buildPenggunaWorkbook(users = [], filterInfo = {}) {
  const total = users.length;
  const kaderCount = users.filter((u) => u.role === 'kader').length;
  const bidanCount = users.filter((u) => u.role === 'bidan').length;
  const aktifCount = users.filter((u) => u.status === 'Aktif').length;
  const nonaktifCount = Math.max(0, total - aktifCount);

  const roleLabel =
    !filterInfo.role || filterInfo.role === 'ALL'
      ? 'Semua Peran'
      : filterInfo.role === 'bidan'
      ? 'Bidan Desa'
      : 'Kader Posyandu';
  const posyanduLabel =
    !filterInfo.posyandu || filterInfo.posyandu === 'ALL'
      ? 'Semua Posyandu'
      : filterInfo.posyandu;
  const tanggalCetak = new Date().toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });

  // Sheet 1: Data Pengguna
  const headers = [
    'No',
    'Nama Lengkap',
    'Username',
    'Email',
    'Peran',
    'Posyandu / Unit',
    'NIP',
    'Status',
  ];
  const rowMeta = [];
  const body = users.map((u, idx) => {
    const isAktif = u.status === 'Aktif';
    rowMeta.push({ statusCategory: isAktif ? 'normal' : 'bgm' });
    return [
      idx + 1,
      u.namaLengkap || '-',
      u.username ? `@${u.username}` : '-',
      u.email || '-',
      u.role === 'bidan' ? 'Bidan Desa' : 'Kader Posyandu',
      u.posyandu || '-',
      u.nip || '-',
      u.status || 'Aktif',
    ];
  });

  const dataAoa = [
    ['DATA PENGGUNA SISTEM POSKESDES SESANDAN'],
    [
      `Filter: ${roleLabel} • ${posyanduLabel}  |  Total: ${total} (Kader: ${kaderCount}, Bidan: ${bidanCount}, Aktif: ${aktifCount}, Nonaktif: ${nonaktifCount})  |  Dicetak: ${tanggalCetak}`,
    ],
    headers,
    ...body,
  ];
  const wsData = XLSX.utils.aoa_to_sheet(dataAoa);
  applyStyledTableSheet(wsData, dataAoa, {
    hasTitleBlock: true,
    headerRowIndex: 2,
    centerCols: [0, 4, 7],
    statusColIndex: 7,
    rowMeta,
  });

  // Sheet 2: Ringkasan Pengguna
  const ringkasanAoa = [
    ['RINGKASAN DATA PENGGUNA — POSKESDES SESANDAN', ''],
    [`Filter: ${roleLabel} • ${posyanduLabel} • ${tanggalCetak}`, ''],
    ['', ''],
    ['INDIKATOR PENGGUNA', 'JUMLAH'],
    ['Total Pengguna Terdaftar', total],
    ['Kader Posyandu', kaderCount],
    ['Bidan Desa', bidanCount],
    ['Akun Aktif', aktifCount],
    ['Akun Nonaktif', nonaktifCount],
  ];
  const wsRingkasan = XLSX.utils.aoa_to_sheet(ringkasanAoa);
  wsRingkasan['!merges'] = [
    { s: { r: 0, c: 0 }, e: { r: 0, c: 1 } },
    { s: { r: 1, c: 0 }, e: { r: 1, c: 1 } },
  ];
  setCellStyle(wsRingkasan, 0, 0, TITLE_STYLE);
  setCellStyle(wsRingkasan, 0, 1, TITLE_STYLE);
  setCellStyle(wsRingkasan, 1, 0, SUBTITLE_STYLE);
  setCellStyle(wsRingkasan, 1, 1, SUBTITLE_STYLE);
  setCellStyle(wsRingkasan, 3, 0, HEADER_STYLE);
  setCellStyle(wsRingkasan, 3, 1, HEADER_STYLE);

  const statusMapRow = { 7: 'normal', 8: 'bgm' };
  for (let r = 4; r <= 8; r += 1) {
    const zebra = (r - 4) % 2 === 1;
    setCellStyle(
      wsRingkasan,
      r,
      0,
      buildDataCellStyle({ align: 'left', zebra, bold: true })
    );
    setCellStyle(
      wsRingkasan,
      r,
      1,
      buildDataCellStyle({
        align: 'center',
        zebra,
        bold: true,
        statusCategory: statusMapRow[r] || null,
      })
    );
  }
  wsRingkasan['!cols'] = computeAutoCols(ringkasanAoa, 3, 28, 42);
  wsRingkasan['!rows'] = [
    { hpt: 30 },
    { hpt: 22 },
    { hpt: 10 },
    { hpt: 26 },
    { hpt: 22 },
    { hpt: 22 },
    { hpt: 22 },
    { hpt: 22 },
    { hpt: 22 },
  ];

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, wsData, 'Data Pengguna');
  XLSX.utils.book_append_sheet(wb, wsRingkasan, 'Ringkasan');
  return wb;
}

export async function exportPenggunaExcel(users = [], filterInfo = {}) {
  if (!users || users.length === 0) {
    throw new Error('Tidak ada data pengguna yang sesuai filter untuk diekspor.');
  }

  const wb = buildPenggunaWorkbook(users, filterInfo);
  const fileName = 'Data_Pengguna_Poskesdes_Sesandan.xlsx';

  if (Platform.OS === 'web') {
    return downloadWorkbookOnWeb(wb, fileName);
  }

  const base64 = XLSX.write(wb, { type: 'base64', bookType: 'xlsx' });
  return writeBase64ToCacheAndShare({
    base64,
    fileName,
    mimeType: XLSX_MIME,
    UTI: XLSX_UTI,
    dialogTitle: `Bagikan ${fileName}`,
  });
}

export function buildPenggunaPDFHtml(users = [], filterInfo = {}) {
  const total = users.length;
  const kaderCount = users.filter((u) => u.role === 'kader').length;
  const bidanCount = users.filter((u) => u.role === 'bidan').length;
  const aktifCount = users.filter((u) => u.status === 'Aktif').length;
  const nonaktifCount = Math.max(0, total - aktifCount);

  const roleLabel =
    !filterInfo.role || filterInfo.role === 'ALL'
      ? 'Semua Peran'
      : filterInfo.role === 'bidan'
      ? 'Bidan Desa'
      : 'Kader Posyandu';
  const posyanduLabel =
    !filterInfo.posyandu || filterInfo.posyandu === 'ALL'
      ? 'Semua Posyandu'
      : filterInfo.posyandu;
  const namaBidan = filterInfo.namaBidan || 'Bd. Ni Wayan Sariani, S.Tr.Keb';
  const nipBidan = filterInfo.nipBidan || '19850312 201001 2 014';
  const tanggalCetak = new Date().toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });

  const rowsHtml = users
    .map((u, idx) => {
      const isAktif = u.status === 'Aktif';
      return `
        <tr>
          <td class="center">${idx + 1}</td>
          <td><strong>${escapeHtml(u.namaLengkap)}</strong></td>
          <td>@${escapeHtml(u.username || '-')}</td>
          <td>${escapeHtml(u.email || '-')}</td>
          <td class="center">${u.role === 'bidan' ? 'Bidan Desa' : 'Kader Posyandu'}</td>
          <td>${escapeHtml(u.posyandu || '-')}</td>
          <td class="center">${escapeHtml(u.nip || '-')}</td>
          <td class="center">
            <span class="badge ${isAktif ? 'badge-normal' : 'badge-danger'}">
              ${escapeHtml(u.status || 'Aktif')}
            </span>
          </td>
        </tr>
      `;
    })
    .join('');

  return `
    <!DOCTYPE html>
    <html lang="id">
    <head>
      <meta charset="utf-8" />
      <style>
        @page { size: A4 landscape; margin: 14mm; }
        * { box-sizing: border-box; }
        body { font-family: Helvetica, Arial, sans-serif; color: #121c2a; font-size: 10.5px; line-height: 1.4; margin: 0; }
        .kop { border-bottom: 4px double #006768; padding-bottom: 8px; margin-bottom: 12px; text-align: center; }
        .kop-org { font-size: 10px; letter-spacing: 1px; color: #3d4949; text-transform: uppercase; font-weight: bold; }
        .kop-title { font-size: 19px; font-weight: bold; color: #006768; margin: 3px 0 2px; }
        .kop-addr { font-size: 9.5px; color: #525f5d; }
        .doc-title { text-align: center; font-size: 13px; font-weight: bold; margin: 8px 0 3px; text-transform: uppercase; }
        .doc-meta { text-align: center; font-size: 10px; color: #3d4949; margin-bottom: 12px; }
        .summary-grid { width: 100%; border-collapse: collapse; margin-bottom: 12px; }
        .summary-grid td { border: 1px solid #cbd5e1; background: #f4faf9; padding: 7px 10px; width: 20%; text-align: center; }
        .sum-label { font-size: 8.5px; color: #475569; text-transform: uppercase; font-weight: bold; }
        .sum-val { font-size: 15px; font-weight: bold; color: #006768; margin-top: 2px; }
        .sum-val.ok { color: #15803d; }
        .sum-val.danger { color: #b91c1c; }
        table.data { width: 100%; border-collapse: collapse; margin-top: 4px; }
        table.data thead { display: table-header-group; }
        table.data tr { page-break-inside: avoid; }
        table.data th { background-color: #006768; color: #ffffff; padding: 7px 6px; font-size: 9.5px; font-weight: bold; text-align: left; border: 1px solid #004f50; }
        table.data th.center { text-align: center; }
        table.data td { border: 1px solid #cbd5e1; padding: 6px; font-size: 9.5px; vertical-align: middle; }
        table.data tbody tr:nth-child(even) td { background-color: #f4faf9; }
        .center { text-align: center; }
        .badge { display: inline-block; padding: 2px 8px; border-radius: 999px; font-size: 8.5px; font-weight: bold; }
        .badge-normal { background-color: #dcfce7; color: #166534; border: 1px solid #bbf7d0; }
        .badge-danger { background-color: #fee2e2; color: #991b1b; border: 1px solid #fecaca; }
        .sig-wrap { margin-top: 22px; width: 100%; page-break-inside: avoid; }
        .sig-table { width: 100%; border-collapse: collapse; }
        .sig-note { width: 65%; vertical-align: bottom; font-size: 9px; color: #64748b; }
        .sig-box { width: 35%; text-align: center; font-size: 10px; vertical-align: top; }
        .sig-space { height: 52px; }
        .sig-name { font-weight: bold; text-decoration: underline; }
      </style>
    </head>
    <body>
      <div class="kop">
        <div class="kop-org">Pemerintah Kabupaten Tabanan • Dinas Kesehatan • Puskesmas Tabanan</div>
        <div class="kop-title">POSKESDES SESANDAN</div>
        <div class="kop-addr">Desa Sesandan, Kecamatan Tabanan, Kabupaten Tabanan, Bali • Sistem Informasi Pelayanan Posyandu (SIP)</div>
      </div>

      <div class="doc-title">Laporan Daftar Pengguna Sistem (Kader &amp; Bidan Desa)</div>
      <div class="doc-meta">
        Filter Peran: <strong>${escapeHtml(roleLabel)}</strong> &nbsp;|&nbsp;
        Posyandu: <strong>${escapeHtml(posyanduLabel)}</strong> &nbsp;|&nbsp;
        Dicetak: <strong>${escapeHtml(tanggalCetak)}</strong>
      </div>

      <table class="summary-grid">
        <tr>
          <td><div class="sum-label">Total Pengguna</div><div class="sum-val">${total}</div></td>
          <td><div class="sum-label">Kader Posyandu</div><div class="sum-val">${kaderCount}</div></td>
          <td><div class="sum-label">Bidan Desa</div><div class="sum-val">${bidanCount}</div></td>
          <td><div class="sum-label">Akun Aktif</div><div class="sum-val ok">${aktifCount}</div></td>
          <td><div class="sum-label">Akun Nonaktif</div><div class="sum-val danger">${nonaktifCount}</div></td>
        </tr>
      </table>

      <table class="data">
        <thead>
          <tr>
            <th class="center" style="width:28px;">No</th>
            <th>Nama Lengkap</th>
            <th>Username</th>
            <th>Email</th>
            <th class="center" style="width:105px;">Peran</th>
            <th>Posyandu / Unit</th>
            <th class="center" style="width:115px;">NIP</th>
            <th class="center" style="width:76px;">Status</th>
          </tr>
        </thead>
        <tbody>
          ${rowsHtml}
        </tbody>
      </table>

      <div class="sig-wrap">
        <table class="sig-table">
          <tr>
            <td class="sig-note">
              Dicetak otomatis melalui Aplikasi Posyandu Poskesdes Sesandan pada ${escapeHtml(tanggalCetak)}.
            </td>
            <td class="sig-box">
              <div>Sesandan, ${escapeHtml(tanggalCetak)}</div>
              <div>Mengetahui,</div>
              <div><strong>Bidan Desa Poskesdes Sesandan</strong></div>
              <div class="sig-space"></div>
              <div class="sig-name">${escapeHtml(namaBidan)}</div>
              <div>NIP. ${escapeHtml(nipBidan)}</div>
            </td>
          </tr>
        </table>
      </div>
    </body>
    </html>
  `;
}

export async function exportPenggunaPDF(users = [], filterInfo = {}) {
  if (!users || users.length === 0) {
    throw new Error('Tidak ada data pengguna yang sesuai filter untuk dicetak.');
  }

  const html = buildPenggunaPDFHtml(users, filterInfo);

  if (Platform.OS === 'web') {
    return printHtmlViaHiddenIframe(html);
  }

  const { base64 } = await Print.printToFileAsync({
    html,
    base64: true,
  });

  if (!base64) {
    throw new Error('Gagal menghasilkan data PDF pengguna.');
  }

  const fileName = 'Data_Pengguna_Poskesdes_Sesandan.pdf';
  return writeBase64ToCacheAndShare({
    base64,
    fileName,
    mimeType: PDF_MIME,
    UTI: PDF_UTI,
    dialogTitle: 'Bagikan Laporan Data Pengguna PDF',
  });
}

export async function previewCetakPenggunaPDF(users = [], filterInfo = {}) {
  if (!users || users.length === 0) {
    throw new Error('Tidak ada data pengguna yang sesuai filter untuk dicetak.');
  }

  const html = buildPenggunaPDFHtml(users, filterInfo);

  if (Platform.OS === 'web') {
    return printHtmlViaHiddenIframe(html);
  }

  await Print.printAsync({ html });
}

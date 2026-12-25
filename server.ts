import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import fs from 'fs';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

const SNP_LIST = [
  '01. Pengembangan Kompetensi Lulusan',
  '02. Pengembangan Standar Isi',
  '03. Pengembangan Standar Proses',
  '04. Pengembangan Pendidik dan Tenaga Kependidikan',
  '05. Pengembangan Sarana dan Prasarana Sekolah',
  '06. Pengembangan Standar Pengelolaan',
  '07. Pengembangan Standar Pembiayaan',
  '08. Pengembangan dan Implementasi Sistem Penilaian',
];

const KEGIATAN_LIST = [
  { kode: '02.02.01', nama: 'Pengembangan Perpustakaan dan Pojok Baca', snp: SNP_LIST[4] },
  { kode: '03.01.01', nama: 'Pelaksanaan Penerimaan Peserta Didik Baru (PPDB)', snp: SNP_LIST[2] },
  { kode: '03.03.06', nama: 'Pelaksanaan Kegiatan Pembelajaran dan Ekstrakurikuler', snp: SNP_LIST[2] },
  { kode: '04.06.01', nama: 'Pengembangan Profesi Pendidik dan Tenaga Kependidikan', snp: SNP_LIST[3] },
  { kode: '05.05.02', nama: 'Pemeliharaan Sarana dan Prasarana Sekolah', snp: SNP_LIST[4] },
  { kode: '05.08.04', nama: 'Penyediaan Alat Multimedia Pembelajaran', snp: SNP_LIST[4] },
  { kode: '06.05.08', nama: 'Penyediaan Bahan Habis Pakai / ATK Sekolah', snp: SNP_LIST[5] },
  { kode: '06.07.01', nama: 'Pembayaran Langganan Daya dan Jasa (Listrik & Internet)', snp: SNP_LIST[5] },
  { kode: '07.12.01', nama: 'Pembayaran Honor Guru dan Tenaga Kependidikan Non-ASN', snp: SNP_LIST[6] },
  { kode: '08.04.06', nama: 'Pelaksanaan Asesmen dan Evaluasi Pembelajaran', snp: SNP_LIST[7] },
];

const REKENING_LIST = [
  { kode: '5.1.02.01.01.0024', nama: 'Belanja Alat/Bahan untuk Kegiatan Kantor - ATK', kategori: 'OPERASI' },
  { kode: '5.1.02.01.01.0026', nama: 'Belanja Alat/Bahan untuk Kegiatan Kantor - Bahan Cetak', kategori: 'OPERASI' },
  { kode: '5.1.02.01.01.0052', nama: 'Belanja Makanan dan Minuman Rapat', kategori: 'OPERASI' },
  { kode: '5.1.02.02.01.0013', nama: 'Belanja Jasa Tenaga Pendidikan (Honorarium)', kategori: 'OPERASI' },
  { kode: '5.1.02.02.01.0061', nama: 'Belanja Tagihan Listrik', kategori: 'OPERASI' },
  { kode: '5.1.02.02.01.0063', nama: 'Belanja Kawat/Faksimili/Internet/TV Berlangganan', kategori: 'OPERASI' },
  { kode: '5.1.02.03.02.0117', nama: 'Belanja Pemeliharaan Gedung dan Bangunan', kategori: 'OPERASI' },
  { kode: '5.1.02.04.01.0003', nama: 'Belanja Perjalanan Dinas Dalam Kota', kategori: 'OPERASI' },
  { kode: '5.2.02.05.02.0001', nama: 'Belanja Modal Mebel / Meja Kursi Siswa', kategori: 'MODAL' },
  { kode: '5.2.02.10.01.0002', nama: 'Belanja Modal Personal Computer / Laptop', kategori: 'MODAL' },
  { kode: '5.2.05.01.01.0001', nama: 'Belanja Modal Buku Teks Pelajaran & Referensi', kategori: 'MODAL' },
];

const VALID_SOURCES = new Set(['BOS_REGULER', 'BOS_KINERJA', 'SILPA']);
const VALID_KATEGORI = new Set(['OPERASI', 'MODAL']);

function clampStr(val: unknown, maxLen: number, fallback = ''): string {
  if (typeof val !== 'string') return fallback;
  return val.trim().slice(0, maxLen) || fallback;
}

function toPosNumber(val: unknown, fallback = 0): number {
  const num = Number(val);
  if (!Number.isFinite(num) || num < 0) return fallback;
  return Math.min(num, 100_000_000_000);
}

function buildEvenMonthly(total: number): number[] {
  if (total <= 0) return Array(12).fill(0);
  const base = Math.floor(total / 12);
  const rem = total - base * 12;
  return Array.from({ length: 12 }, (_, idx) => (idx === 0 ? base + rem : base));
}

function sanitizeParsedItems(rawItems: unknown, tahun: number) {
  if (!Array.isArray(rawItems)) return [];

  return rawItems.slice(0, 60).map((raw) => {
    const rec = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;

    const matchedKeg =
      KEGIATAN_LIST.find((k) => k.kode === clampStr(rec.kodeKegiatan, 32)) ??
      KEGIATAN_LIST.find((k) =>
        k.nama.toLowerCase().includes(clampStr(rec.namaKegiatan, 180).toLowerCase().slice(0, 16)),
      ) ??
      KEGIATAN_LIST[6];

    const matchedRek =
      REKENING_LIST.find((r) => r.kode === clampStr(rec.kodeRekening, 40)) ?? REKENING_LIST[0];

    const rawSnp = clampStr(rec.snp, 120);
    const snp = SNP_LIST.includes(rawSnp) ? rawSnp : matchedKeg.snp;

    const rawKat = clampStr(rec.kategoriBelanja, 16).toUpperCase();
    const kategoriBelanja = VALID_KATEGORI.has(rawKat)
      ? (rawKat as 'OPERASI' | 'MODAL')
      : (matchedRek.kategori as 'OPERASI' | 'MODAL');

    const rawSource = clampStr(rec.sumberDana, 20).toUpperCase();
    const sumberDana = VALID_SOURCES.has(rawSource)
      ? (rawSource as 'BOS_REGULER' | 'BOS_KINERJA' | 'SILPA')
      : 'BOS_REGULER';

    const volume = Math.max(1, Math.min(1_000_000, toPosNumber(rec.volume, 1)));
    let hargaSatuan = Math.round(toPosNumber(rec.hargaSatuan, 0));
    let totalAnggaran = Math.round(toPosNumber(rec.totalAnggaran, 0));

    if (hargaSatuan <= 0 && totalAnggaran > 0) {
      hargaSatuan = Math.round(totalAnggaran / volume);
    }
    totalAnggaran = Math.round(volume * hargaSatuan);

    let alokasiBulan: number[];
    if (Array.isArray(rec.alokasiBulan) && rec.alokasiBulan.length === 12) {
      alokasiBulan = rec.alokasiBulan.map((v) => Math.round(toPosNumber(v, 0)));
      const sum = alokasiBulan.reduce((a, b) => a + b, 0);
      if (sum <= 0 && totalAnggaran > 0) {
        alokasiBulan = buildEvenMonthly(totalAnggaran);
      }
    } else {
      alokasiBulan = buildEvenMonthly(totalAnggaran);
    }

    return {
      tahunAnggaran: tahun,
      snp,
      kodeKegiatan: clampStr(rec.kodeKegiatan, 32, matchedKeg.kode),
      namaKegiatan: clampStr(rec.namaKegiatan, 180, matchedKeg.nama),
      kodeRekening: clampStr(rec.kodeRekening, 40, matchedRek.kode),
      kategoriBelanja,
      uraian: clampStr(rec.uraian, 220, 'Rincian Belanja dari PDF'),
      sumberDana,
      volume,
      satuan: clampStr(rec.satuan, 40, 'Paket'),
      hargaSatuan,
      totalAnggaran,
      alokasiBulan,
      status: 'DRAF' as const,
      catatan: clampStr(rec.catatan, 240, 'Diimpor dari dokumen PDF'),
    };
  });
}

const VALID_JENIS_BKU = new Set([
  'SALDO_AWAL',
  'TERIMA_DANA',
  'TARIK_TUNAI',
  'SETOR_TUNAI',
  'BELANJA',
  'BUNGA_BANK',
  'ADMIN_BANK',
  'SETOR_PAJAK',
  'PUNGUT_PAJAK',
]);
const VALID_METODE = new Set(['BANK', 'TUNAI']);
const VALID_KATEGORI_BKU = new Set(['OPERASI', 'MODAL', 'NON_BELANJA']);
const VALID_JENIS_PAJAK = new Set(['PPN', 'PPH21', 'PPH22', 'PPH23', 'PAJAK_DAERAH']);
const DEBIT_JENIS_BKU = new Set(['SALDO_AWAL', 'TERIMA_DANA', 'BUNGA_BANK', 'PUNGUT_PAJAK']);

function normalizeTanggal(val: unknown, fallbackTahun: number, fallbackBulan: number): { tanggal: string; bulan: number } {
  const mFallback = Math.min(12, Math.max(1, fallbackBulan));
  if (typeof val === 'string') {
    const trimmed = val.trim();
    const iso = trimmed.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
    if (iso) {
      const y = Number(iso[1]);
      const m = Math.min(12, Math.max(1, Number(iso[2])));
      const d = Math.min(28, Math.max(1, Number(iso[3])));
      if (y >= 2020 && y <= 2100) {
        return {
          tanggal: `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`,
          bulan: m,
        };
      }
    }
    const dmy = trimmed.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
    if (dmy) {
      const d = Math.min(28, Math.max(1, Number(dmy[1])));
      const m = Math.min(12, Math.max(1, Number(dmy[2])));
      const y = Number(dmy[3]);
      if (y >= 2020 && y <= 2100) {
        return {
          tanggal: `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`,
          bulan: m,
        };
      }
    }
  }
  return {
    tanggal: `${fallbackTahun}-${String(mFallback).padStart(2, '0')}-15`,
    bulan: mFallback,
  };
}

function normalizeJenisPajak(val: unknown): string {
  if (typeof val !== 'string') return '';
  const cleaned = val.trim().toUpperCase().replace(/[\s-]+/g, '');
  if (cleaned === 'PPN') return 'PPN';
  if (cleaned === 'PPH21') return 'PPH21';
  if (cleaned === 'PPH22') return 'PPH22';
  if (cleaned === 'PPH23') return 'PPH23';
  if (cleaned === 'PAJAKDAERAH' || cleaned === 'PAJAK_DAERAH' || cleaned.includes('DAERAH')) {
    return 'PAJAK_DAERAH';
  }
  return VALID_JENIS_PAJAK.has(val.trim().toUpperCase()) ? val.trim().toUpperCase() : '';
}

function sanitizeParsedBkuTransactions(rawItems: unknown, tahun: number, defaultBulan: number) {
  if (!Array.isArray(rawItems)) return [];

  return rawItems.slice(0, 60).map((raw, idx) => {
    const rec = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;

    const { tanggal, bulan } = normalizeTanggal(rec.tanggal, tahun, defaultBulan);

    const rawJenis = clampStr(rec.jenis, 24).toUpperCase();
    const jenis = VALID_JENIS_BKU.has(rawJenis)
      ? (rawJenis as
          | 'SALDO_AWAL'
          | 'TERIMA_DANA'
          | 'TARIK_TUNAI'
          | 'SETOR_TUNAI'
          | 'BELANJA'
          | 'BUNGA_BANK'
          | 'ADMIN_BANK'
          | 'SETOR_PAJAK'
          | 'PUNGUT_PAJAK')
      : toPosNumber(rec.debit, 0) > toPosNumber(rec.kredit, 0)
        ? 'TERIMA_DANA'
        : 'BELANJA';

    const rawSource = clampStr(rec.sumberDana, 20).toUpperCase();
    const sumberDana = VALID_SOURCES.has(rawSource)
      ? (rawSource as 'BOS_REGULER' | 'BOS_KINERJA' | 'SILPA')
      : 'BOS_REGULER';

    const isShift = jenis === 'TARIK_TUNAI' || jenis === 'SETOR_TUNAI';
    const isDebitType = DEBIT_JENIS_BKU.has(jenis);

    const rawMetode = clampStr(rec.metode, 12).toUpperCase();
    const metode: 'BANK' | 'TUNAI' = isShift
      ? jenis === 'TARIK_TUNAI'
        ? 'TUNAI'
        : 'BANK'
      : VALID_METODE.has(rawMetode)
        ? (rawMetode as 'BANK' | 'TUNAI')
        : jenis === 'TERIMA_DANA' || jenis === 'BUNGA_BANK' || jenis === 'ADMIN_BANK' || jenis === 'SALDO_AWAL'
          ? 'BANK'
          : 'TUNAI';

    const rawDebit = Math.round(toPosNumber(rec.debit, 0));
    const rawKredit = Math.round(toPosNumber(rec.kredit, 0));
    const amount = Math.max(rawDebit, rawKredit);

    const debit = isShift ? amount : isDebitType ? amount : 0;
    const kredit = isShift ? amount : isDebitType ? 0 : amount;

    const rawKat = clampStr(rec.kategoriBelanja, 16).toUpperCase();
    const kategoriBelanja =
      jenis === 'BELANJA'
        ? VALID_KATEGORI_BKU.has(rawKat) && rawKat !== 'NON_BELANJA'
          ? (rawKat as 'OPERASI' | 'MODAL')
          : 'OPERASI'
        : ('NON_BELANJA' as const);

    const rawTaxVal = Math.round(toPosNumber(rec.nilaiPajak, 0));
    const normJenisPajak = normalizeJenisPajak(rec.jenisPajak);
    const nilaiPajak = jenis === 'BELANJA' && rawTaxVal > 0 ? Math.min(rawTaxVal, kredit) : 0;
    const jenisPajak = nilaiPajak > 0 ? normJenisPajak || 'PPN' : '';

    const prefix = jenis === 'BELANJA' ? 'BPU' : 'BKU';
    const fallbackNoBukti = `${prefix}-${String(bulan).padStart(2, '0')}${String(idx + 1).padStart(3, '0')}`;

    return {
      tahunAnggaran: tahun,
      bulan,
      tanggal,
      noBukti: clampStr(rec.noBukti, 48, fallbackNoBukti),
      jenis,
      uraian: clampStr(rec.uraian, 240, 'Transaksi BKU dari PDF'),
      sumberDana,
      metode,
      rkasId: '',
      kodeKegiatan: clampStr(rec.kodeKegiatan, 32),
      kodeRekening: clampStr(rec.kodeRekening, 40),
      kategoriBelanja,
      penerima: clampStr(rec.penerima, 140),
      debit,
      kredit,
      nilaiPajak,
      jenisPajak,
    };
  });
}

function validatePdfPayload(req: Request, res: Response): {
  cleanBase64: string;
  fileName: string;
  tahun: number;
  defaultBulan: number;
} | null {
  const body = (req.body && typeof req.body === 'object' ? req.body : {}) as {
    fileBase64?: unknown;
    fileName?: unknown;
    tahunAnggaran?: unknown;
    bulanDefault?: unknown;
  };

  if (typeof body.fileBase64 !== 'string' || body.fileBase64.trim().length === 0) {
    res.status(400).json({ error: 'Berkas PDF tidak ditemukan dalam permintaan.' });
    return null;
  }

  const cleanBase64 = body.fileBase64.includes(',')
    ? body.fileBase64.split(',').pop()!.trim()
    : body.fileBase64.trim();

  if (!/^[A-Za-z0-9+/=\s]+$/.test(cleanBase64)) {
    res.status(400).json({ error: 'Format data berkas PDF tidak valid.' });
    return null;
  }

  const pdfBuffer = Buffer.from(cleanBase64, 'base64');
  if (pdfBuffer.length < 16 || pdfBuffer.length > MAX_PDF_BYTES) {
    res.status(400).json({ error: 'Ukuran berkas PDF harus antara 16 byte hingga 12 MB.' });
    return null;
  }

  if (!pdfBuffer.subarray(0, 5).equals(PDF_MAGIC)) {
    res.status(400).json({ error: 'Berkas yang diunggah bukan dokumen PDF yang valid.' });
    return null;
  }

  const tahun =
    Number.isInteger(Number(body.tahunAnggaran)) &&
    Number(body.tahunAnggaran) >= 2020 &&
    Number(body.tahunAnggaran) <= 2100
      ? Number(body.tahunAnggaran)
      : new Date().getFullYear();

  const rawBulan = Number(body.bulanDefault);
  const defaultBulan =
    Number.isInteger(rawBulan) && rawBulan >= 1 && rawBulan <= 12
      ? rawBulan
      : new Date().getMonth() + 1;

  const fileName = clampStr(body.fileName, 120, 'dokumen.pdf');

  return { cleanBase64, fileName, tahun, defaultBulan };
}

const PDF_PRIMARY_MODEL = 'gemini-3.5-flash-lite';
const PDF_FALLBACK_MODEL = 'gemini-helium';

function isTransientModelError(err: unknown): boolean {
  const status = (err as { status?: number })?.status;
  return status === 429 || status === 500 || status === 502 || status === 503 || status === 504;
}

async function createPdfInteractionWithFallback(
  ai: GoogleGenAI,
  params: {
    system_instruction: string;
    input: Parameters<GoogleGenAI['interactions']['create']>[0]['input'];
    response_format: Parameters<GoogleGenAI['interactions']['create']>[0]['response_format'];
  },
) {
  try {
    return await ai.interactions.create({
      model: PDF_PRIMARY_MODEL,
      store: false,
      ...params,
    });
  } catch (primaryErr) {
    if (!isTransientModelError(primaryErr)) {
      throw primaryErr;
    }
    console.warn(
      `PDF parse primary model (${PDF_PRIMARY_MODEL}) unavailable, retrying with ${PDF_FALLBACK_MODEL}:`,
      (primaryErr as { status?: number; message?: string })?.status,
    );
    return await ai.interactions.create({
      model: PDF_FALLBACK_MODEL,
      store: false,
      generation_config: { thinking_level: 'low' },
      ...params,
    });
  }
}

function handleGeminiPdfError(err: unknown, res: Response) {
  const errObj = err as { status?: number; message?: string };
  const status = typeof errObj?.status === 'number' ? errObj.status : 500;
  const message = errObj?.message || 'Gagal memproses dokumen PDF dengan layanan AI.';
  console.error('PDF parse error:', status, message);

  if (status === 401 || status === 403 || status === 400) {
    res.status(502).json({
      error: 'Layanan pembaca PDF mengalami kendala konfigurasi atau format berkas.',
    });
    return;
  }
  if (status === 429) {
    res.status(429).json({
      error: 'Batas permintaan pembaca PDF sedang penuh. Silakan coba lagi sebentar lagi.',
    });
    return;
  }
  if (status === 503 || status === 504) {
    res.status(503).json({
      error: 'Server pembaca PDF sedang padat. Silakan coba unggah ulang beberapa saat lagi.',
    });
    return;
  }
  res.status(500).json({ error: 'Terjadi gangguan saat membaca berkas PDF.' });
}

const MAX_PDF_BYTES = 12 * 1024 * 1024; // 12 MB
const PDF_MAGIC = Buffer.from('%PDF-');

const app = express();
app.use(express.json({ limit: '18mb' }));

// Health check
app.get('/api/health', (_req: Request, res: Response) => {
  res.json({ ok: true });
});

app.post('/api/rkas/parse-pdf', async (req: Request, res: Response) => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    res.status(503).json({
      error: 'Kunci layanan Gemini belum tersedia. Periksa pengaturan Secrets aplikasi.',
    });
    return;
  }

  const validated = validatePdfPayload(req, res);
  if (!validated) return;
  const { cleanBase64, fileName, tahun } = validated;

  try {
    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });

    const catalogGuide = [
      'Daftar SNP resmi:',
      ...SNP_LIST.map((s) => `- ${s}`),
      '',
      'Daftar Kegiatan BOSP (gunakan kode & nama terdekat):',
      ...KEGIATAN_LIST.map((k) => `- ${k.kode}: ${k.nama}`),
      '',
      'Daftar Kode Rekening (gunakan kode & kategori terdekat):',
      ...REKENING_LIST.map((r) => `- ${r.kode} (${r.kategori}): ${r.nama}`),
    ].join('\n');

    const interaction = await createPdfInteractionWithFallback(ai, {
      system_instruction:
        'Anda adalah asisten ekstraksi data anggaran sekolah (ARKAS 4.3.3 Indonesia). ' +
        'Tugas Anda membaca dokumen PDF (seperti Lembar Kertas Kerja RKAS, RAB, daftar belanja, atau penawaran barang) ' +
        'dan mengekstrak seluruh baris rincian belanja/kegiatan ke dalam format JSON terstruktur sesuai skema. ' +
        'Jangan mengarang item di luar dokumen. Pastikan seluruh nilai uang adalah angka bulat positif tanpa titik/koma ribuan.\n\n' +
        catalogGuide,
      input: [
        {
          type: 'document',
          mime_type: 'application/pdf',
          data: cleanBase64,
        },
        {
          type: 'text',
          text:
            `Ekstrak semua rincian kegiatan/anggaran belanja dari file "${fileName}" untuk Tahun Anggaran ${tahun}. ` +
            'Jika dokumen mencantumkan pembagian anggaran per bulan (Januari–Desember), isi array alokasiBulan sebanyak 12 angka. ' +
            'Jika tidak mencantumkan pembagian bulan, kosongkan alokasiBulan atau isi null. ' +
            'Untuk sumberDana pilih salah satu: BOS_REGULER, BOS_KINERJA, atau SILPA (default BOS_REGULER jika tidak tertulis).',
        },
      ],
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            summary: {
              type: 'string',
              description: 'Ringkasan singkat isi dokumen PDF dalam bahasa Indonesia (1 kalimat).',
            },
            items: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  snp: { type: 'string' },
                  kodeKegiatan: { type: 'string' },
                  namaKegiatan: { type: 'string' },
                  kodeRekening: { type: 'string' },
                  kategoriBelanja: { type: 'string', enum: ['OPERASI', 'MODAL'] },
                  uraian: { type: 'string' },
                  sumberDana: { type: 'string', enum: ['BOS_REGULER', 'BOS_KINERJA', 'SILPA'] },
                  volume: { type: 'number' },
                  satuan: { type: 'string' },
                  hargaSatuan: { type: 'number' },
                  totalAnggaran: { type: 'number' },
                  alokasiBulan: {
                    type: 'array',
                    items: { type: 'number' },
                  },
                  catatan: { type: 'string' },
                },
                required: ['uraian', 'volume', 'satuan', 'hargaSatuan'],
              },
            },
          },
          required: ['items'],
        },
      },
    });

    const rawText = interaction.output_text?.trim();
    if (!rawText) {
      res.status(502).json({
        error: 'Dokumen PDF berhasil diterima, namun tidak ada rincian yang dapat dibaca.',
      });
      return;
    }

    let parsed: { summary?: unknown; items?: unknown } = {};
    try {
      parsed = JSON.parse(rawText) as { summary?: unknown; items?: unknown };
    } catch {
      res.status(502).json({
        error: 'Format hasil pembacaan dokumen tidak dapat diproses. Silakan coba PDF yang lebih jelas.',
      });
      return;
    }

    const items = sanitizeParsedItems(parsed.items, tahun);
    res.json({
      summary: clampStr(
        parsed.summary,
        240,
        `${items.length} rincian berhasil diekstrak dari ${fileName}.`,
      ),
      items,
    });
  } catch (err) {
    handleGeminiPdfError(err, res);
  }
});

app.post('/api/bku/parse-pdf', async (req: Request, res: Response) => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    res.status(503).json({
      error: 'Kunci layanan Gemini belum tersedia. Periksa pengaturan Secrets aplikasi.',
    });
    return;
  }

  const validated = validatePdfPayload(req, res);
  if (!validated) return;
  const { cleanBase64, fileName, tahun, defaultBulan } = validated;

  try {
    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });

    const catalogGuide = [
      'Daftar Kode Kegiatan BOSP (isi jika tertulis / relevan):',
      ...KEGIATAN_LIST.map((k) => `- ${k.kode}: ${k.nama}`),
      '',
      'Daftar Kode Rekening (isi jika tertulis / relevan):',
      ...REKENING_LIST.map((r) => `- ${r.kode} (${r.kategori}): ${r.nama}`),
    ].join('\n');

    const interaction = await createPdfInteractionWithFallback(ai, {
      system_instruction:
        'Anda adalah asisten ekstraksi transaksi Buku Kas Umum (BKU) ARKAS 4.3.3 Indonesia. ' +
        'Tugas Anda membaca dokumen PDF (seperti cetakan BKU, buku kas pembantu, rekening koran/mutasi bank, nota/kwitansi belanja, atau laporan realisasi kas) ' +
        'dan mengekstrak seluruh baris transaksi kas ke dalam format JSON terstruktur sesuai skema. ' +
        'Jangan mengarang transaksi di luar dokumen. Pastikan seluruh nilai uang adalah angka bulat positif tanpa titik/koma ribuan.\n' +
        'Jenis transaksi yang sah:\n' +
        '- SALDO_AWAL (penerimaan / debit)\n' +
        '- TERIMA_DANA (penerimaan dana BOSP / debit)\n' +
        '- TARIK_TUNAI (pergeseran Bank ke Kas Tunai; isi nilai yang sama pada debit & kredit)\n' +
        '- SETOR_TUNAI (pergeseran Kas Tunai ke Bank; isi nilai yang sama pada debit & kredit)\n' +
        '- BELANJA (pengeluaran / kredit)\n' +
        '- BUNGA_BANK (penerimaan jasa giro / debit)\n' +
        '- ADMIN_BANK (biaya administrasi bank / kredit)\n' +
        '- PUNGUT_PAJAK (debit)\n' +
        '- SETOR_PAJAK (kredit)\n\n' +
        catalogGuide,
      input: [
        {
          type: 'document',
          mime_type: 'application/pdf',
          data: cleanBase64,
        },
        {
          type: 'text',
          text:
            `Ekstrak semua transaksi Buku Kas Umum dari file "${fileName}" untuk Tahun Anggaran ${tahun} (bulan bawaan: ${defaultBulan}). ` +
            'Gunakan format tanggal YYYY-MM-DD (jika tahun tidak tertulis gunakan ' +
            `${tahun}, jika bulan tidak tertulis gunakan ${String(defaultBulan).padStart(2, '0')}). ` +
            'Untuk metode pilih BANK atau TUNAI. Untuk sumberDana pilih BOS_REGULER, BOS_KINERJA, atau SILPA (default BOS_REGULER). ' +
            'Jika transaksi BELANJA mencantumkan potongan/pungutan pajak (PPN, PPH21, PPH22, PPH23, atau PAJAK_DAERAH), isi nilaiPajak dan jenisPajak.',
        },
      ],
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            summary: {
              type: 'string',
              description: 'Ringkasan singkat isi dokumen PDF BKU dalam bahasa Indonesia (1 kalimat).',
            },
            transactions: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  tanggal: { type: 'string', description: 'Format YYYY-MM-DD' },
                  noBukti: { type: 'string' },
                  jenis: {
                    type: 'string',
                    enum: [
                      'SALDO_AWAL',
                      'TERIMA_DANA',
                      'TARIK_TUNAI',
                      'SETOR_TUNAI',
                      'BELANJA',
                      'BUNGA_BANK',
                      'ADMIN_BANK',
                      'SETOR_PAJAK',
                      'PUNGUT_PAJAK',
                    ],
                  },
                  uraian: { type: 'string' },
                  sumberDana: { type: 'string', enum: ['BOS_REGULER', 'BOS_KINERJA', 'SILPA'] },
                  metode: { type: 'string', enum: ['BANK', 'TUNAI'] },
                  kodeKegiatan: { type: 'string' },
                  kodeRekening: { type: 'string' },
                  kategoriBelanja: { type: 'string', enum: ['OPERASI', 'MODAL', 'NON_BELANJA'] },
                  penerima: { type: 'string' },
                  debit: { type: 'number' },
                  kredit: { type: 'number' },
                  nilaiPajak: { type: 'number' },
                  jenisPajak: {
                    type: 'string',
                    enum: ['', 'PPN', 'PPH21', 'PPH22', 'PPH23', 'PAJAK_DAERAH'],
                  },
                },
                required: ['uraian', 'jenis'],
              },
            },
          },
          required: ['transactions'],
        },
      },
    });

    const rawText = interaction.output_text?.trim();
    if (!rawText) {
      res.status(502).json({
        error: 'Dokumen PDF berhasil diterima, namun tidak ada transaksi BKU yang dapat dibaca.',
      });
      return;
    }

    let parsed: { summary?: unknown; transactions?: unknown } = {};
    try {
      parsed = JSON.parse(rawText) as { summary?: unknown; transactions?: unknown };
    } catch {
      res.status(502).json({
        error: 'Format hasil pembacaan dokumen tidak dapat diproses. Silakan coba PDF yang lebih jelas.',
      });
      return;
    }

    const transactions = sanitizeParsedBkuTransactions(parsed.transactions, tahun, defaultBulan);
    res.json({
      summary: clampStr(
        parsed.summary,
        240,
        `${transactions.length} transaksi berhasil diekstrak dari ${fileName}.`,
      ),
      transactions,
    });
  } catch (err) {
    handleGeminiPdfError(err, res);
  }
});

async function startServer() {
  const httpServer = http.createServer(app);

  if (!IS_PROD) {
    // Keep HMR disabled to prevent reload flickering, while attaching Vite 8's ws handler
    // to our Express HTTP server so /@vite/client never fails against port 24678.
    if (process.env.DISABLE_HMR === undefined) {
      process.env.DISABLE_HMR = 'true';
    }
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        ws: { server: httpServer },
        allowedHosts: true,
      },
      appType: 'spa',
    });
    app.use((req, res, next) => {
      const reqPath = req.path;
      if (reqPath === '/' || reqPath === '/index.html' || reqPath.startsWith('/src/')) {
        res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
        res.setHeader('Pragma', 'no-cache');
        res.setHeader('Expires', '0');
      }
      next();
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(
        express.static(distDir, {
          setHeaders(res, filePath) {
            const base = path.basename(filePath);
            if (
              base === 'index.html' ||
              base === 'sw.js' ||
              base === 'manifest.webmanifest' ||
              base.startsWith('workbox-')
            ) {
              res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
              res.setHeader('Pragma', 'no-cache');
              res.setHeader('Expires', '0');
            }
          },
        }),
      );
      app.get('*', (_req: Request, res: Response) => {
        res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
        res.setHeader('Pragma', 'no-cache');
        res.setHeader('Expires', '0');
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`ARKAS 4.3.3 server running on http://localhost:${PORT}`);
  });
}

void startServer();

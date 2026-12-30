import type {
  JenisPajak,
  JenisTransaksiBku,
  JenjangSekolah,
  KategoriBelanja,
  RkasItem,
  SchoolProfile,
  StatusSekolah,
  SumberDana,
} from '../types/arkas';

export const NAMA_BULAN = [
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
] as const;

export const NAMA_BULAN_SINGKAT = [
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
] as const;

export const SUMBER_DANA_OPTIONS: { value: SumberDana; label: string; short: string }[] = [
  { value: 'BOS_REGULER', label: 'BOSP Reguler', short: 'Reguler' },
  { value: 'BOS_KINERJA', label: 'BOSP Kinerja', short: 'Kinerja' },
  { value: 'SILPA', label: 'SiLPA BOSP', short: 'SiLPA' },
];

export const SUMBER_DANA_LABEL: Record<SumberDana, string> = {
  BOS_REGULER: 'BOSP Reguler',
  BOS_KINERJA: 'BOSP Kinerja',
  SILPA: 'SiLPA BOSP',
};

export const KATEGORI_BELANJA_LABEL: Record<KategoriBelanja, string> = {
  OPERASI: 'Belanja Operasi',
  MODAL: 'Belanja Modal',
};

export const JENIS_BKU_LABEL: Record<JenisTransaksiBku, string> = {
  SALDO_AWAL: 'Saldo Awal',
  TERIMA_DANA: 'Penerimaan Dana BOSP',
  TARIK_TUNAI: 'Pergeseran Uang ke Kas Tunai',
  SETOR_TUNAI: 'Setor Tunai ke Bank',
  BELANJA: 'Belanja / Pembayaran',
  BUNGA_BANK: 'Bunga Bank / Jasa Giro',
  ADMIN_BANK: 'Biaya Administrasi Bank',
  SETOR_PAJAK: 'Penyetoran Pajak',
  PUNGUT_PAJAK: 'Pemungutan Pajak',
};

export const STATUS_RKAS_LABEL = {
  DRAF: 'Draf',
  DIAJUKAN: 'Diajukan',
  DISAHKAN: 'Disahkan',
} as const;

export const PAJAK_OPTIONS: { value: JenisPajak; label: string; tarifDefault: number }[] = [
  { value: 'PPN', label: 'PPN (11%)', tarifDefault: 11 },
  { value: 'PPH21', label: 'PPh Pasal 21 (5%)', tarifDefault: 5 },
  { value: 'PPH22', label: 'PPh Pasal 22 (1,5%)', tarifDefault: 1.5 },
  { value: 'PPH23', label: 'PPh Pasal 23 (2%)', tarifDefault: 2 },
  { value: 'PAJAK_DAERAH', label: 'Pajak Daerah / Restoran (10%)', tarifDefault: 10 },
];

export const SNP_OPTIONS = [
  '01. Pengembangan Kompetensi Lulusan',
  '02. Pengembangan Standar Isi',
  '03. Pengembangan Standar Proses',
  '04. Pengembangan Pendidik dan Tenaga Kependidikan',
  '05. Pengembangan Sarana dan Prasarana Sekolah',
  '06. Pengembangan Standar Pengelolaan',
  '07. Pengembangan Standar Pembiayaan',
  '08. Pengembangan dan Implementasi Sistem Penilaian',
] as const;

export const KEGIATAN_CATALOG = [
  {
    kode: '02.02.01',
    nama: 'Pengembangan Perpustakaan dan Pojok Baca',
    snp: '05. Pengembangan Sarana dan Prasarana Sekolah',
  },
  {
    kode: '02.03.01',
    nama: 'Penyusunan Kurikulum Satuan Pendidikan',
    snp: '02. Pengembangan Standar Isi',
  },
  {
    kode: '02.06.01',
    nama: 'Pengembangan Perangkat Ajar / Komunitas Belajar (KKG/MGMP)',
    snp: '02. Pengembangan Standar Isi',
  },
  {
    kode: '03.01.01',
    nama: 'Pelaksanaan Penerimaan Murid Baru (SPMB/PPDB)',
    snp: '03. Pengembangan Standar Proses',
  },
  {
    kode: '03.03.02',
    nama: 'Pengembangan Kegiatan Literasi dan Numerasi',
    snp: '03. Pengembangan Standar Proses',
  },
  {
    kode: '03.03.04',
    nama: 'Pelaksanaan Pembelajaran Berbasis Projek',
    snp: '03. Pengembangan Standar Proses',
  },
  {
    kode: '03.03.06',
    nama: 'Pelaksanaan Kegiatan Pembelajaran dan Ekstrakurikuler',
    snp: '03. Pengembangan Standar Proses',
  },
  {
    kode: '04.06.01',
    nama: 'Pengembangan Profesi Pendidik dan Tenaga Kependidikan',
    snp: '04. Pengembangan Pendidik dan Tenaga Kependidikan',
  },
  {
    kode: '05.02.01',
    nama: 'Pemeliharaan Buku / Koleksi Perpustakaan',
    snp: '05. Pengembangan Sarana dan Prasarana Sekolah',
  },
  {
    kode: '05.02.03',
    nama: 'Pengadaan Buku Teks Utama / Pendamping Peserta Didik',
    snp: '05. Pengembangan Sarana dan Prasarana Sekolah',
  },
  {
    kode: '05.02.04',
    nama: 'Pengadaan Buku Teks Utama / Pendamping Guru',
    snp: '05. Pengembangan Sarana dan Prasarana Sekolah',
  },
  {
    kode: '05.02.05',
    nama: 'Pengadaan Buku Pengayaan dan Referensi',
    snp: '05. Pengembangan Sarana dan Prasarana Sekolah',
  },
  {
    kode: '05.05.02',
    nama: 'Pemeliharaan Sarana dan Prasarana Sekolah',
    snp: '05. Pengembangan Sarana dan Prasarana Sekolah',
  },
  {
    kode: '05.08.04',
    nama: 'Penyediaan Alat Multimedia Pembelajaran',
    snp: '05. Pengembangan Sarana dan Prasarana Sekolah',
  },
  {
    kode: '06.05.08',
    nama: 'Penyediaan Bahan Habis Pakai / ATK Sekolah',
    snp: '06. Pengembangan Standar Pengelolaan',
  },
  {
    kode: '06.07.01',
    nama: 'Pembayaran Langganan Daya dan Jasa (Listrik & Internet)',
    snp: '06. Pengembangan Standar Pengelolaan',
  },
  {
    kode: '07.12.01',
    nama: 'Pembayaran Honor Guru / Pendidik Non-ASN',
    snp: '07. Pengembangan Standar Pembiayaan',
  },
  {
    kode: '07.12.03',
    nama: 'Pembayaran Honor Tenaga Kependidikan Non-ASN',
    snp: '07. Pengembangan Standar Pembiayaan',
  },
  {
    kode: '08.04.06',
    nama: 'Pelaksanaan Asesmen dan Evaluasi Pembelajaran',
    snp: '08. Pengembangan dan Implementasi Sistem Penilaian',
  },
] as const;

export const REKENING_CATALOG: { kode: string; nama: string; kategori: KategoriBelanja }[] = [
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

export function formatRupiah(value: number): string {
  const rounded = Math.round(Number.isFinite(value) ? value : 0);
  const absFormatted = new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(Math.abs(rounded));
  return rounded < 0 ? `-${absFormatted}` : absFormatted;
}

export function formatCompactRupiah(value: number): string {
  const num = Number.isFinite(value) ? value : 0;
  if (Math.abs(num) >= 1_000_000_000) {
    return `Rp ${(num / 1_000_000_000).toFixed(1).replace('.', ',')} M`;
  }
  if (Math.abs(num) >= 1_000_000) {
    return `Rp ${(num / 1_000_000).toFixed(1).replace('.', ',')} Jt`;
  }
  if (Math.abs(num) >= 1_000) {
    return `Rp ${Math.round(num / 1_000)} Rb`;
  }
  return formatRupiah(num);
}

export function formatTanggalId(dateStr: string): string {
  if (!dateStr || dateStr.length < 10) return dateStr || '-';
  const [y, m, d] = dateStr.split('-').map(Number);
  if (!y || !m || !d || m < 1 || m > 12) return dateStr;
  return `${d} ${NAMA_BULAN_SINGKAT[m - 1]} ${y}`;
}

export function monthKeyOf(tahun: number, bulan: number): string {
  return `${tahun}_${String(bulan).padStart(2, '0')}`;
}

export function downloadCsv(filename: string, headers: string[], rows: (string | number)[][]) {
  const escape = (val: string | number) => {
    const str = String(val ?? '');
    if (str.includes('"') || str.includes(',') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  const csvContent =
    '\uFEFF' +
    [headers.map(escape).join(','), ...rows.map((r) => r.map(escape).join(','))].join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function buildDemoRkas(tahun: number) {
  return [
    {
      id: 'rkas_demo_01',
      tahunAnggaran: tahun,
      snp: '06. Pengembangan Standar Pengelolaan',
      kodeKegiatan: '06.05.08',
      namaKegiatan: 'Penyediaan Bahan Habis Pakai / ATK Sekolah',
      kodeRekening: '5.1.02.01.01.0024',
      kategoriBelanja: 'OPERASI' as const,
      uraian: 'Kertas HVS A4 70gr, Tinta Printer & Spidol Whiteboard',
      sumberDana: 'BOS_REGULER' as const,
      volume: 12,
      satuan: 'Paket',
      hargaSatuan: 1250000,
      totalAnggaran: 15000000,
      alokasiBulan: [1250000, 1250000, 1250000, 1250000, 1250000, 1250000, 1250000, 1250000, 1250000, 1250000, 1250000, 1250000],
      status: 'DISAHKAN' as const,
      catatan: 'Kebutuhan operasional kelas dan tata usaha.',
    },
    {
      id: 'rkas_demo_02',
      tahunAnggaran: tahun,
      snp: '06. Pengembangan Standar Pengelolaan',
      kodeKegiatan: '06.07.01',
      namaKegiatan: 'Pembayaran Langganan Daya dan Jasa (Listrik & Internet)',
      kodeRekening: '5.1.02.02.01.0063',
      kategoriBelanja: 'OPERASI' as const,
      uraian: 'Langganan Internet Fiber & Daya Listrik PLN',
      sumberDana: 'BOS_REGULER' as const,
      volume: 12,
      satuan: 'Bulan',
      hargaSatuan: 1400000,
      totalAnggaran: 16800000,
      alokasiBulan: [1400000, 1400000, 1400000, 1400000, 1400000, 1400000, 1400000, 1400000, 1400000, 1400000, 1400000, 1400000],
      status: 'DISAHKAN' as const,
      catatan: 'Pembayaran rutin setiap awal bulan.',
    },
    {
      id: 'rkas_demo_03',
      tahunAnggaran: tahun,
      snp: '07. Pengembangan Standar Pembiayaan',
      kodeKegiatan: '07.12.01',
      namaKegiatan: 'Pembayaran Honor Guru dan Tenaga Kependidikan Non-ASN',
      kodeRekening: '5.1.02.02.01.0013',
      kategoriBelanja: 'OPERASI' as const,
      uraian: 'Honorarium Guru Honorer & Pustakawan (6 Orang)',
      sumberDana: 'BOS_REGULER' as const,
      volume: 12,
      satuan: 'Bulan',
      hargaSatuan: 7500000,
      totalAnggaran: 90000000,
      alokasiBulan: [7500000, 7500000, 7500000, 7500000, 7500000, 7500000, 7500000, 7500000, 7500000, 7500000, 7500000, 7500000],
      status: 'DISAHKAN' as const,
      catatan: 'Sesuai juknis BOSP: maks. 20% (Negeri) atau 40% (Swasta, PAUD & Kesetaraan).',
    },
    {
      id: 'rkas_demo_04',
      tahunAnggaran: tahun,
      snp: '05. Pengembangan Sarana dan Prasarana Sekolah',
      kodeKegiatan: '05.08.04',
      namaKegiatan: 'Penyediaan Alat Multimedia Pembelajaran',
      kodeRekening: '5.2.02.10.01.0002',
      kategoriBelanja: 'MODAL' as const,
      uraian: 'Pengadaan Laptop Chromebook untuk Asesmen & Lab',
      sumberDana: 'BOS_KINERJA' as const,
      volume: 4,
      satuan: 'Unit',
      hargaSatuan: 7500000,
      totalAnggaran: 30000000,
      alokasiBulan: [0, 0, 15000000, 0, 0, 0, 15000000, 0, 0, 0, 0, 0],
      status: 'DISAHKAN' as const,
      catatan: 'Pembelian melalui SIPLah resmi.',
    },
    {
      id: 'rkas_demo_05',
      tahunAnggaran: tahun,
      snp: '05. Pengembangan Sarana dan Prasarana Sekolah',
      kodeKegiatan: '02.02.01',
      namaKegiatan: 'Pengembangan Perpustakaan dan Pojok Baca',
      kodeRekening: '5.2.05.01.01.0001',
      kategoriBelanja: 'MODAL' as const,
      uraian: 'Buku Teks Utama Kurikulum Merdeka Kelas 1–6',
      sumberDana: 'BOS_REGULER' as const,
      volume: 200,
      satuan: 'Eksemplar',
      hargaSatuan: 95000,
      totalAnggaran: 19000000,
      alokasiBulan: [0, 9500000, 0, 0, 0, 0, 9500000, 0, 0, 0, 0, 0],
      status: 'DISAHKAN' as const,
      catatan: 'Pengadaan buku literasi dan numerasi.',
    },
    {
      id: 'rkas_demo_06',
      tahunAnggaran: tahun,
      snp: '05. Pengembangan Sarana dan Prasarana Sekolah',
      kodeKegiatan: '05.05.02',
      namaKegiatan: 'Pemeliharaan Sarana dan Prasarana Sekolah',
      kodeRekening: '5.1.02.03.02.0117',
      kategoriBelanja: 'OPERASI' as const,
      uraian: 'Pengecatan Ulang Ruang Kelas & Perbaikan Sanitasi',
      sumberDana: 'SILPA' as const,
      volume: 1,
      satuan: 'Paket',
      hargaSatuan: 12000000,
      totalAnggaran: 12000000,
      alokasiBulan: [0, 0, 0, 6000000, 0, 0, 0, 6000000, 0, 0, 0, 0],
      status: 'DIAJUKAN' as const,
      catatan: 'Pemeliharaan ringan semester genap dan ganjil.',
    },
    {
      id: 'rkas_demo_07',
      tahunAnggaran: tahun,
      snp: '08. Pengembangan dan Implementasi Sistem Penilaian',
      kodeKegiatan: '08.04.06',
      namaKegiatan: 'Pelaksanaan Asesmen dan Evaluasi Pembelajaran',
      kodeRekening: '5.1.02.01.01.0026',
      kategoriBelanja: 'OPERASI' as const,
      uraian: 'Penggandaan Soal Sumatif Tengah & Akhir Semester',
      sumberDana: 'BOS_REGULER' as const,
      volume: 4,
      satuan: 'Kegiatan',
      hargaSatuan: 3500000,
      totalAnggaran: 14000000,
      alokasiBulan: [0, 0, 3500000, 0, 0, 3500000, 0, 0, 3500000, 0, 0, 3500000],
      status: 'DISAHKAN' as const,
      catatan: 'Termasuk cetak rapor siswa.',
    },
  ];
}

export function buildDemoBku(tahun: number) {
  return [
    {
      id: 'bku_demo_01',
      tahunAnggaran: tahun,
      bulan: 1,
      tanggal: `${tahun}-01-05`,
      noBukti: 'BKU-001',
      jenis: 'SALDO_AWAL' as const,
      uraian: 'Saldo Awal Tahun Anggaran (SiLPA BOSP Tahun Sebelumnya)',
      sumberDana: 'SILPA' as const,
      metode: 'BANK' as const,
      kategoriBelanja: 'NON_BELANJA' as const,
      debit: 12000000,
      kredit: 0,
      nilaiPajak: 0,
    },
    {
      id: 'bku_demo_02',
      tahunAnggaran: tahun,
      bulan: 1,
      tanggal: `${tahun}-01-18`,
      noBukti: 'BKU-002',
      jenis: 'TERIMA_DANA' as const,
      uraian: 'Penyaluran Dana BOSP Reguler Tahap 1',
      sumberDana: 'BOS_REGULER' as const,
      metode: 'BANK' as const,
      kategoriBelanja: 'NON_BELANJA' as const,
      debit: 108000000,
      kredit: 0,
      nilaiPajak: 0,
    },
    {
      id: 'bku_demo_03',
      tahunAnggaran: tahun,
      bulan: 1,
      tanggal: `${tahun}-01-20`,
      noBukti: 'BKU-003',
      jenis: 'TARIK_TUNAI' as const,
      uraian: 'Tarik Tunai untuk Operasional Kas Bendahara Januari',
      sumberDana: 'BOS_REGULER' as const,
      metode: 'TUNAI' as const,
      kategoriBelanja: 'NON_BELANJA' as const,
      debit: 15000000,
      kredit: 15000000,
      nilaiPajak: 0,
    },
    {
      id: 'bku_demo_04',
      tahunAnggaran: tahun,
      bulan: 1,
      tanggal: `${tahun}-01-25`,
      noBukti: 'BNU-001',
      jenis: 'BELANJA' as const,
      uraian: 'Pembayaran Langganan Internet Fiber & Listrik PLN Januari',
      sumberDana: 'BOS_REGULER' as const,
      metode: 'BANK' as const,
      rkasId: 'rkas_demo_02',
      kodeKegiatan: '06.07.01',
      kodeRekening: '5.1.02.02.01.0063',
      kategoriBelanja: 'OPERASI' as const,
      penerima: 'PT PLN / Telkom Indonesia',
      debit: 0,
      kredit: 1400000,
      nilaiPajak: 0,
    },
    {
      id: 'bku_demo_05',
      tahunAnggaran: tahun,
      bulan: 1,
      tanggal: `${tahun}-01-28`,
      noBukti: 'BPU-001',
      jenis: 'BELANJA' as const,
      uraian: 'Pembelian Kertas HVS A4 & ATK Semester Genap',
      sumberDana: 'BOS_REGULER' as const,
      metode: 'TUNAI' as const,
      rkasId: 'rkas_demo_01',
      kodeKegiatan: '06.05.08',
      kodeRekening: '5.1.02.01.01.0024',
      kategoriBelanja: 'OPERASI' as const,
      penerima: 'CV Mitra Edukasi Nusantara',
      debit: 0,
      kredit: 2500000,
      nilaiPajak: 275000,
      jenisPajak: 'PPN',
    },
    {
      id: 'bku_demo_06',
      tahunAnggaran: tahun,
      bulan: 1,
      tanggal: `${tahun}-01-30`,
      noBukti: 'BPU-002',
      jenis: 'BELANJA' as const,
      uraian: 'Pembayaran Honorarium Guru & Tendik Non-ASN Januari',
      sumberDana: 'BOS_REGULER' as const,
      metode: 'BANK' as const,
      rkasId: 'rkas_demo_03',
      kodeKegiatan: '07.12.01',
      kodeRekening: '5.1.02.02.01.0013',
      kategoriBelanja: 'OPERASI' as const,
      penerima: 'Tim Guru Honorer SDN Nusantara 01',
      debit: 0,
      kredit: 7500000,
      nilaiPajak: 0,
    },
    {
      id: 'bku_demo_07',
      tahunAnggaran: tahun,
      bulan: 2,
      tanggal: `${tahun}-02-12`,
      noBukti: 'BNU-002',
      jenis: 'BELANJA' as const,
      uraian: 'Pengadaan Buku Teks Utama Kurikulum Merdeka Tahap 1',
      sumberDana: 'BOS_REGULER' as const,
      metode: 'BANK' as const,
      rkasId: 'rkas_demo_05',
      kodeKegiatan: '02.02.01',
      kodeRekening: '5.2.05.01.01.0001',
      kategoriBelanja: 'MODAL' as const,
      penerima: 'PT Pustaka Ilmu Mandiri',
      debit: 0,
      kredit: 9500000,
      nilaiPajak: 142500,
      jenisPajak: 'PPH22',
    },
    {
      id: 'bku_demo_08',
      tahunAnggaran: tahun,
      bulan: 2,
      tanggal: `${tahun}-02-27`,
      noBukti: 'BNU-003',
      jenis: 'BELANJA' as const,
      uraian: 'Pembayaran Honorarium Guru & Tendik Non-ASN Februari',
      sumberDana: 'BOS_REGULER' as const,
      metode: 'BANK' as const,
      rkasId: 'rkas_demo_03',
      kodeKegiatan: '07.12.01',
      kodeRekening: '5.1.02.02.01.0013',
      kategoriBelanja: 'OPERASI' as const,
      penerima: 'Tim Guru Honorer SDN Nusantara 01',
      debit: 0,
      kredit: 7500000,
      nilaiPajak: 0,
    },
  ];
}

// =========================================================================
// Acuan Pusat Kertas Kerja ARKAS 2027 (Permendikdasmen Nomor 8 Tahun 2026)
// =========================================================================

export const BOSP_2027_RULES = {
  regulasi: 'Permendikdasmen Nomor 8 Tahun 2026',
  minBukuTeksPct: 10,
  maxSarprasPct: 20,
  maxHonorNegeriPct: 20,
  maxHonorSwastaPaudKesetaraanPct: 40,
} as const;

export function getHonorCapPercent(
  jenjang?: JenjangSekolah | null,
  statusSekolah?: StatusSekolah | null,
): number {
  if (jenjang === 'PAUD' || jenjang === 'Kesetaraan' || statusSekolah === 'Swasta') {
    return BOSP_2027_RULES.maxHonorSwastaPaudKesetaraanPct;
  }
  return BOSP_2027_RULES.maxHonorNegeriPct;
}

export function isHonorRkasItem(item: Pick<RkasItem, 'kodeKegiatan' | 'kodeRekening'>): boolean {
  return (
    item.kodeKegiatan === '07.12.01' ||
    item.kodeKegiatan === '07.12.03' ||
    item.kodeRekening === '5.1.02.02.01.0013'
  );
}

export function isBukuTeksRkasItem(item: Pick<RkasItem, 'kodeKegiatan' | 'kodeRekening'>): boolean {
  return (
    item.kodeKegiatan === '05.02.03' ||
    item.kodeKegiatan === '05.02.04' ||
    item.kodeKegiatan === '05.02.05' ||
    item.kodeKegiatan === '02.02.01' ||
    item.kodeRekening === '5.2.05.01.01.0001'
  );
}

export function isSarprasRkasItem(item: Pick<RkasItem, 'kodeKegiatan' | 'kodeRekening'>): boolean {
  return item.kodeKegiatan === '05.05.02' || item.kodeRekening === '5.1.02.03.02.0117';
}

export interface Rkas2027Compliance {
  paguRegulerBase: number;
  honorTotal: number;
  honorPct: number;
  honorCapPct: number;
  honorOk: boolean;
  bukuTotal: number;
  bukuPct: number;
  bukuMinPct: number;
  bukuOk: boolean;
  sarprasTotal: number;
  sarprasPct: number;
  sarprasMaxPct: number;
  sarprasOk: boolean;
}

export function evaluateRkas2027Compliance(
  items: Pick<RkasItem, 'sumberDana' | 'kodeKegiatan' | 'kodeRekening' | 'totalAnggaran'>[],
  school: Pick<SchoolProfile, 'jenjang' | 'statusSekolah' | 'paguReguler'> | null,
  paguRegulerOverride?: number,
): Rkas2027Compliance {
  const regulerItems = items.filter((i) => i.sumberDana === 'BOS_REGULER');
  const regulerSum = regulerItems.reduce((s, i) => s + (Number(i.totalAnggaran) || 0), 0);
  const rawPagu = paguRegulerOverride ?? school?.paguReguler ?? 0;
  const base = rawPagu > 0 ? rawPagu : regulerSum;

  const honorTotal = regulerItems.filter(isHonorRkasItem).reduce((s, i) => s + i.totalAnggaran, 0);
  const bukuTotal = regulerItems.filter(isBukuTeksRkasItem).reduce((s, i) => s + i.totalAnggaran, 0);
  const sarprasTotal = regulerItems.filter(isSarprasRkasItem).reduce((s, i) => s + i.totalAnggaran, 0);

  const pct = (val: number) => (base > 0 ? Math.round((val / base) * 1000) / 10 : 0);
  const honorCapPct = getHonorCapPercent(school?.jenjang, school?.statusSekolah);
  const honorPct = pct(honorTotal);
  const bukuPct = pct(bukuTotal);
  const sarprasPct = pct(sarprasTotal);

  return {
    paguRegulerBase: base,
    honorTotal,
    honorPct,
    honorCapPct,
    honorOk: base === 0 || honorPct <= honorCapPct,
    bukuTotal,
    bukuPct,
    bukuMinPct: BOSP_2027_RULES.minBukuTeksPct,
    bukuOk: base === 0 || bukuPct >= BOSP_2027_RULES.minBukuTeksPct,
    sarprasTotal,
    sarprasPct,
    sarprasMaxPct: BOSP_2027_RULES.maxSarprasPct,
    sarprasOk: base === 0 || sarprasPct <= BOSP_2027_RULES.maxSarprasPct,
  };
}

function buildPatternDistribution(total: number, weights: number[]): number[] {
  if (total <= 0) return Array(12).fill(0);
  const wSum = weights.reduce((a, b) => a + b, 0) || 1;
  const raw = weights.map((w) => Math.floor((total * w) / wSum));
  const diff = total - raw.reduce((a, b) => a + b, 0);
  const firstActive = weights.findIndex((w) => w > 0);
  if (firstActive >= 0 && diff !== 0) {
    raw[firstActive] += diff;
  }
  return raw;
}

export interface Rkas2027TemplateItem
  extends Omit<RkasItem, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'> {
  komponenLabel: string;
  porsiPersen: number;
}

/**
 * Generates a balanced TA 2027 RKAS draft aligned with central BOSP guidance
 * (Permendikdasmen Nomor 8 Tahun 2026):
 * - Honor Non-ASN capped at 20% (Negeri formal) or 40% (Swasta, PAUD, Kesetaraan)
 * - Buku Teks / Perpustakaan >= 10% (allocated 12%)
 * - Pemeliharaan Sarpras <= 20% (allocated 12%)
 * - Remaining budget distributed across mandatory BOSP components totaling 100%.
 */
export function buildRkas2027Template(
  school: Pick<SchoolProfile, 'jenjang' | 'statusSekolah' | 'paguReguler'> | null,
  paguRegulerOverride?: number,
): Rkas2027TemplateItem[] {
  const pagu = Math.max(0, Math.round(paguRegulerOverride ?? (school?.paguReguler || 120_000_000)));
  const isHighHonorCap = getHonorCapPercent(school?.jenjang, school?.statusSekolah) === 40;
  const isKesetaraan = school?.jenjang === 'Kesetaraan';
  const isSmk = school?.jenjang === 'SMK';

  // Percentage shares summing strictly to 100%
  const specs: {
    komponenLabel: string;
    snp: string;
    kodeKegiatan: string;
    namaKegiatan: string;
    kodeRekening: string;
    kategoriBelanja: KategoriBelanja;
    uraian: string;
    share: number; // % of paguReguler
    volume: number;
    satuan: string;
    weights: number[];
    catatan: string;
  }[] = [
    {
      komponenLabel: '1. Penerimaan Murid Baru',
      snp: '03. Pengembangan Standar Proses',
      kodeKegiatan: '03.01.01',
      namaKegiatan: 'Pelaksanaan Penerimaan Murid Baru (SPMB/PPDB)',
      kodeRekening: '5.1.02.01.01.0026',
      kategoriBelanja: 'OPERASI',
      uraian: 'Cetak Formulir, Spanduk & Administrasi SPMB/PPDB TA 2027/2028',
      share: 4,
      volume: 1,
      satuan: 'Paket',
      weights: [0, 0, 0, 0, 0, 1, 1, 0, 0, 0, 0, 0],
      catatan: 'Acuan pusat: Komponen Penerimaan Murid Baru.',
    },
    {
      komponenLabel: '2. Pengembangan Perpustakaan',
      snp: '05. Pengembangan Sarana dan Prasarana Sekolah',
      kodeKegiatan: '05.02.03',
      namaKegiatan: 'Pengadaan Buku Teks Utama / Pendamping Peserta Didik',
      kodeRekening: '5.2.05.01.01.0001',
      kategoriBelanja: 'MODAL',
      uraian: isKesetaraan
        ? 'Pengadaan Modul Belajar Kesetaraan & Buku Referensi Paket A/B/C'
        : 'Pengadaan Buku Teks Utama & Pendamping Kurikulum (SIPLah)',
      share: 10,
      volume: 1,
      satuan: 'Paket',
      weights: [0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0],
      catatan: 'Acuan pusat: minimal 10% pagu BOSP Reguler untuk buku teks/modul.',
    },
    {
      komponenLabel: '2. Pengembangan Perpustakaan',
      snp: '05. Pengembangan Sarana dan Prasarana Sekolah',
      kodeKegiatan: '05.02.05',
      namaKegiatan: 'Pengadaan Buku Pengayaan dan Referensi',
      kodeRekening: '5.2.05.01.01.0001',
      kategoriBelanja: 'MODAL',
      uraian: 'Pengadaan Buku Pengayaan Literasi & Numerasi Perpustakaan',
      share: 2,
      volume: 1,
      satuan: 'Paket',
      weights: [0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0],
      catatan: 'Penguatan indikator Literasi & Numerasi Rapor Pendidikan (PBD).',
    },
    {
      komponenLabel: '3. Pembelajaran & Ekstrakurikuler',
      snp: '03. Pengembangan Standar Proses',
      kodeKegiatan: '03.03.06',
      namaKegiatan: 'Pelaksanaan Kegiatan Pembelajaran dan Ekstrakurikuler',
      kodeRekening: '5.1.02.01.01.0024',
      kategoriBelanja: 'OPERASI',
      uraian: isSmk
        ? 'Bahan Praktik Pembelajaran Kejuruan, PKL/UKK & Ekstrakurikuler'
        : 'Alat Peraga, Bahan Praktik & Kegiatan Ekstrakurikuler',
      share: isHighHonorCap ? 7 : 10,
      volume: 2,
      satuan: 'Semester',
      weights: [1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0],
      catatan: isSmk
        ? 'Dapat dirinci ke kegiatan PKL/UKK/LSP P1 khusus jenjang SMK.'
        : 'Acuan pusat: Pembelajaran, literasi, numerasi & ekstrakurikuler.',
    },
    {
      komponenLabel: '4. Asesmen & Evaluasi',
      snp: '08. Pengembangan dan Implementasi Sistem Penilaian',
      kodeKegiatan: '08.04.06',
      namaKegiatan: 'Pelaksanaan Asesmen dan Evaluasi Pembelajaran',
      kodeRekening: '5.1.02.01.01.0026',
      kategoriBelanja: 'OPERASI',
      uraian: isKesetaraan
        ? 'Asesmen Modul, Uji Kesetaraan & Pencetakan Rapor Warga Belajar'
        : 'Pelaksanaan Asesmen Sumatif, ANBK & Pencetakan Rapor',
      share: 7,
      volume: 4,
      satuan: 'Kegiatan',
      weights: [0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1],
      catatan: 'Acuan pusat: Komponen Asesmen & Evaluasi Pembelajaran.',
    },
    {
      komponenLabel: '5. Administrasi Kegiatan Sekolah',
      snp: '06. Pengembangan Standar Pengelolaan',
      kodeKegiatan: '06.05.08',
      namaKegiatan: 'Penyediaan Bahan Habis Pakai / ATK Sekolah',
      kodeRekening: '5.1.02.01.01.0024',
      kategoriBelanja: 'OPERASI',
      uraian: 'ATK, Kertas HVS, Tinta Printer & Perlengkapan Tata Usaha',
      share: isHighHonorCap ? 7 : 10,
      volume: 12,
      satuan: 'Bulan',
      weights: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
      catatan: 'Operasional administrasi & penyusunan laporan ARKAS 2027.',
    },
    {
      komponenLabel: '6. Pengembangan Profesi GTK',
      snp: '04. Pengembangan Pendidik dan Tenaga Kependidikan',
      kodeKegiatan: '04.06.01',
      namaKegiatan: 'Pengembangan Profesi Pendidik dan Tenaga Kependidikan',
      kodeRekening: '5.1.02.04.01.0003',
      kategoriBelanja: 'OPERASI',
      uraian: 'Komunitas Belajar, Pelatihan Kurikulum & KKG/MGMP/Forum Tutor',
      share: 4,
      volume: 2,
      satuan: 'Kegiatan',
      weights: [0, 0, 1, 0, 0, 0, 0, 0, 1, 0, 0, 0],
      catatan: 'Perencanaan Berbasis Data (PBD) untuk kualitas pembelajaran.',
    },
    {
      komponenLabel: '7. Langganan Daya dan Jasa',
      snp: '06. Pengembangan Standar Pengelolaan',
      kodeKegiatan: '06.07.01',
      namaKegiatan: 'Pembayaran Langganan Daya dan Jasa (Listrik & Internet)',
      kodeRekening: '5.1.02.02.01.0063',
      kategoriBelanja: 'OPERASI',
      uraian: 'Langganan Listrik PLN, Air Bersih & Internet Pembelajaran',
      share: isHighHonorCap ? 9 : 12,
      volume: 12,
      satuan: 'Bulan',
      weights: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
      catatan: 'Pembayaran rutin bulanan non-tunai/bank.',
    },
    {
      komponenLabel: '8. Pemeliharaan Sarpras',
      snp: '05. Pengembangan Sarana dan Prasarana Sekolah',
      kodeKegiatan: '05.05.02',
      namaKegiatan: 'Pemeliharaan Sarana dan Prasarana Sekolah',
      kodeRekening: '5.1.02.03.02.0117',
      kategoriBelanja: 'OPERASI',
      uraian: 'Perbaikan Ringan Ruang Belajar, Mebel & Fasilitas Sanitasi',
      share: isHighHonorCap ? 8 : 13,
      volume: 2,
      satuan: 'Tahap',
      weights: [0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0],
      catatan: 'Acuan pusat: maksimal 20% pagu BOSP Reguler.',
    },
    {
      komponenLabel: '9. Alat Multimedia Pembelajaran',
      snp: '05. Pengembangan Sarana dan Prasarana Sekolah',
      kodeKegiatan: '05.08.04',
      namaKegiatan: 'Penyediaan Alat Multimedia Pembelajaran',
      kodeRekening: '5.2.02.10.01.0002',
      kategoriBelanja: 'MODAL',
      uraian: 'Pengadaan / Pembaruan Perangkat Laptop, Proyektor & Audio Kelas',
      share: isHighHonorCap ? 4 : 8,
      volume: 1,
      satuan: 'Unit',
      weights: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0],
      catatan: 'Pengadaan belanja modal disarankan melalui SIPLah resmi.',
    },
    {
      komponenLabel: '10. Pembayaran Honor Non-ASN',
      snp: '07. Pengembangan Standar Pembiayaan',
      kodeKegiatan: '07.12.01',
      namaKegiatan: 'Pembayaran Honor Guru / Pendidik Non-ASN',
      kodeRekening: '5.1.02.02.01.0013',
      kategoriBelanja: 'OPERASI',
      uraian: isKesetaraan
        ? 'Honorarium Tutor & Tenaga Pendidik Non-ASN Kesetaraan'
        : 'Honorarium Guru / Pendidik Non-ASN',
      share: isHighHonorCap ? 26 : 15,
      volume: 12,
      satuan: 'Bulan',
      weights: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
      catatan: isHighHonorCap
        ? 'Acuan pusat: maks. 40% pagu untuk Swasta, PAUD & Kesetaraan.'
        : 'Acuan pusat: maks. 20% pagu untuk sekolah Negeri.',
    },
    {
      komponenLabel: '10. Pembayaran Honor Non-ASN',
      snp: '07. Pengembangan Standar Pembiayaan',
      kodeKegiatan: '07.12.03',
      namaKegiatan: 'Pembayaran Honor Tenaga Kependidikan Non-ASN',
      kodeRekening: '5.1.02.02.01.0013',
      kategoriBelanja: 'OPERASI',
      uraian: 'Honorarium Tenaga Administrasi / Operator / Pustakawan Non-ASN',
      share: isHighHonorCap ? 12 : 5,
      volume: 12,
      satuan: 'Bulan',
      weights: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
      catatan: isHighHonorCap
        ? 'Digabung dengan honor guru agar total tetap <= 40% pagu.'
        : 'Digabung dengan honor guru agar total tetap <= 20% pagu.',
    },
  ];

  // Calculate exact rounded amounts per item so total == pagu
  const totalShare = specs.reduce((s, sp) => s + sp.share, 0); // 100
  let running = 0;
  return specs.map((sp, idx) => {
    const isLast = idx === specs.length - 1;
    const rawTarget = isLast
      ? Math.max(0, pagu - running)
      : Math.round((pagu * sp.share) / totalShare);
    // Round unit price to whole rupiah, keep totalAnggaran === volume * hargaSatuan
    const hargaSatuan = Math.max(0, Math.round(rawTarget / sp.volume));
    const totalAnggaran = isLast
      ? Math.max(0, pagu - running)
      : Math.round(sp.volume * hargaSatuan);
    const finalHarga = isLast
      ? Math.max(0, Math.round(totalAnggaran / sp.volume))
      : hargaSatuan;
    const finalTotal = Math.round(sp.volume * finalHarga);
    running += finalTotal;

    return {
      tahunAnggaran: 2027,
      snp: sp.snp,
      kodeKegiatan: sp.kodeKegiatan,
      namaKegiatan: sp.namaKegiatan,
      kodeRekening: sp.kodeRekening,
      kategoriBelanja: sp.kategoriBelanja,
      uraian: sp.uraian,
      sumberDana: 'BOS_REGULER' as const,
      volume: sp.volume,
      satuan: sp.satuan,
      hargaSatuan: finalHarga,
      totalAnggaran: finalTotal,
      alokasiBulan: buildPatternDistribution(finalTotal, sp.weights),
      status: 'DRAF' as const,
      catatan: sp.catatan,
      komponenLabel: sp.komponenLabel,
      porsiPersen: sp.share,
    };
  });
}

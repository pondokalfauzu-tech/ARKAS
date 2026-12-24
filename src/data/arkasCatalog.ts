import type {
  JenisPajak,
  JenisTransaksiBku,
  KategoriBelanja,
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
    kode: '03.01.01',
    nama: 'Pelaksanaan Penerimaan Peserta Didik Baru (PPDB)',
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
    nama: 'Pembayaran Honor Guru dan Tenaga Kependidikan Non-ASN',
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
      catatan: 'Maksimal 50% pagu BOSP Reguler.',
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

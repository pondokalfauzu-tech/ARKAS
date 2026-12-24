export type JenjangSekolah = 'PAUD' | 'SD' | 'SMP' | 'SMA' | 'SMK' | 'SLB' | 'Kesetaraan';
export type StatusSekolah = 'Negeri' | 'Swasta';
export type KategoriBelanja = 'OPERASI' | 'MODAL';
export type KategoriBku = 'OPERASI' | 'MODAL' | 'NON_BELANJA';
export type SumberDana = 'BOS_REGULER' | 'BOS_KINERJA' | 'SILPA';
export type StatusRkas = 'DRAF' | 'DIAJUKAN' | 'DISAHKAN';
export type MetodePembayaran = 'BANK' | 'TUNAI';
export type JenisTransaksiBku =
  | 'SALDO_AWAL'
  | 'TERIMA_DANA'
  | 'TARIK_TUNAI'
  | 'SETOR_TUNAI'
  | 'BELANJA'
  | 'BUNGA_BANK'
  | 'ADMIN_BANK'
  | 'SETOR_PAJAK'
  | 'PUNGUT_PAJAK';
export type JenisPajak = 'PPN' | 'PPH21' | 'PPH22' | 'PPH23' | 'PAJAK_DAERAH';
export type StatusPajak = 'BELUM_SETOR' | 'SUDAH_SETOR';
export type StatusPeriode = 'BELUM_DIBUKA' | 'AKTIF' | 'TUTUP';

export type NavSection =
  | 'dashboard'
  | 'rkas'
  | 'bku'
  | 'kwitansi'
  | 'honor'
  | 'buku-pembantu'
  | 'laporan'
  | 'pengaturan';

export interface SchoolProfile {
  ownerId: string;
  namaSekolah: string;
  npsn: string;
  jenjang: JenjangSekolah;
  statusSekolah: StatusSekolah;
  alamat?: string;
  kecamatan?: string;
  kabupaten?: string;
  provinsi?: string;
  tahunAnggaran: number;
  jumlahSiswa?: number;
  paguReguler: number;
  paguKinerja: number;
  paguSilpa: number;
  kepalaSekolah?: string;
  nipKepalaSekolah?: string;
  bendahara?: string;
  nipBendahara?: string;
  komite?: string;
  seeded: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface RkasItem {
  id: string;
  ownerId: string;
  tahunAnggaran: number;
  snp: string;
  kodeKegiatan: string;
  namaKegiatan: string;
  kodeRekening: string;
  kategoriBelanja: KategoriBelanja;
  uraian: string;
  sumberDana: SumberDana;
  volume: number;
  satuan: string;
  hargaSatuan: number;
  totalAnggaran: number;
  alokasiBulan: number[];
  status: StatusRkas;
  catatan?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface BkuTransaction {
  id: string;
  ownerId: string;
  tahunAnggaran: number;
  bulan: number;
  tanggal: string;
  noBukti: string;
  jenis: JenisTransaksiBku;
  uraian: string;
  sumberDana: SumberDana;
  metode: MetodePembayaran;
  rkasId?: string;
  kodeKegiatan?: string;
  kodeRekening?: string;
  kategoriBelanja?: KategoriBku;
  penerima?: string;
  debit: number;
  kredit: number;
  nilaiPajak: number;
  jenisPajak?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface TaxEntry {
  id: string;
  ownerId: string;
  bkuId: string;
  tahunAnggaran: number;
  bulan: number;
  tanggal: string;
  noBukti: string;
  jenisPajak: JenisPajak;
  uraian: string;
  dpp: number;
  tarifPersen: number;
  nilaiPajak: number;
  status: StatusPajak;
  ntpn?: string;
  tanggalSetor?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface MonthlyPeriod {
  id: string;
  ownerId: string;
  tahunAnggaran: number;
  bulan: number;
  status: StatusPeriode;
  saldoAkhirBank: number;
  saldoAkhirTunai: number;
  kasOpnameFisik: number;
  selisih: number;
  catatan?: string;
  closedAt?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ArkasReferenceOption {
  kode: string;
  nama: string;
  snp?: string;
  kategori?: KategoriBelanja;
}

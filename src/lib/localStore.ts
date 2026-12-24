import { buildDemoBku, buildDemoRkas, monthKeyOf } from '../data/arkasCatalog';
import type {
  BkuTransaction,
  MonthlyPeriod,
  RkasItem,
  SchoolProfile,
  TaxEntry,
} from '../types/arkas';

export interface LocalWorkspaceData {
  school: SchoolProfile;
  rkas: RkasItem[];
  bku: BkuTransaction[];
  pajak: TaxEntry[];
  periods: MonthlyPeriod[];
}

const STORAGE_KEY = 'arkas_48_local_workspace_v1';
const MODE_KEY = 'arkas_48_mode_v1';

export function makeLocalId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return `${prefix}_${Date.now()}_${rand}`;
}

export function getSavedMode(): 'local' | null {
  try {
    return window.localStorage.getItem(MODE_KEY) === 'local' ? 'local' : null;
  } catch {
    return null;
  }
}

export function setSavedMode(mode: 'local' | null): void {
  try {
    if (mode === 'local') {
      window.localStorage.setItem(MODE_KEY, 'local');
    } else {
      window.localStorage.removeItem(MODE_KEY);
    }
  } catch {
    // ignore storage quota errors
  }
}

export function createEmptyLocalWorkspace(): LocalWorkspaceData {
  const tahun = new Date().getFullYear();
  return {
    school: {
      ownerId: 'local',
      namaSekolah: 'SD Negeri Nusantara 01',
      npsn: '20104821',
      jenjang: 'SD',
      statusSekolah: 'Negeri',
      alamat: 'Jl. Merdeka Pendidikan No. 14',
      kecamatan: 'Menteng',
      kabupaten: 'Jakarta Pusat',
      provinsi: 'DKI Jakarta',
      tahunAnggaran: tahun,
      jumlahSiswa: 240,
      paguReguler: 216000000,
      paguKinerja: 35000000,
      paguSilpa: 12000000,
      kepalaSekolah: 'Dra. Siti Rahmawati, M.Pd.',
      nipKepalaSekolah: '19720418 199802 2 001',
      bendahara: 'Budi Santoso, S.Pd.',
      nipBendahara: '19860912 201101 1 004',
      komite: 'H. Ahmad Wijaya',
      seeded: false,
    },
    rkas: [],
    bku: [],
    pajak: [],
    periods: [],
  };
}

export function loadLocalWorkspace(): LocalWorkspaceData {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createEmptyLocalWorkspace();
    const parsed = JSON.parse(raw) as Partial<LocalWorkspaceData>;
    const fallback = createEmptyLocalWorkspace();
    return {
      school: parsed.school ?? fallback.school,
      rkas: Array.isArray(parsed.rkas) ? parsed.rkas : [],
      bku: Array.isArray(parsed.bku) ? parsed.bku : [],
      pajak: Array.isArray(parsed.pajak) ? parsed.pajak : [],
      periods: Array.isArray(parsed.periods) ? parsed.periods : [],
    };
  } catch {
    return createEmptyLocalWorkspace();
  }
}

export function saveLocalWorkspace(data: LocalWorkspaceData): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // ignore storage errors
  }
}

export function createSeededLocalWorkspace(tahun: number): LocalWorkspaceData {
  const base = createEmptyLocalWorkspace();
  base.school.tahunAnggaran = tahun;
  base.school.seeded = true;

  const rkas: RkasItem[] = buildDemoRkas(tahun).map((i) => ({
    ...i,
    ownerId: 'local',
  }));
  const bku: BkuTransaction[] = buildDemoBku(tahun).map((t) => ({
    ...t,
    ownerId: 'local',
  }));
  const pajak: TaxEntry[] = [
    {
      id: 'tax_demo_01',
      ownerId: 'local',
      bkuId: 'bku_demo_05',
      tahunAnggaran: tahun,
      bulan: 1,
      tanggal: `${tahun}-01-28`,
      noBukti: 'BPU-001',
      jenisPajak: 'PPN',
      uraian: 'PPN Pembelian Kertas HVS A4 & ATK Semester Genap',
      dpp: 2500000,
      tarifPersen: 11,
      nilaiPajak: 275000,
      status: 'SUDAH_SETOR',
      ntpn: 'A4F92B8C1E03D712',
      tanggalSetor: `${tahun}-01-31`,
    },
    {
      id: 'tax_demo_02',
      ownerId: 'local',
      bkuId: 'bku_demo_07',
      tahunAnggaran: tahun,
      bulan: 2,
      tanggal: `${tahun}-02-12`,
      noBukti: 'BNU-002',
      jenisPajak: 'PPH22',
      uraian: 'PPh 22 Pengadaan Buku Teks Utama Kurikulum Merdeka',
      dpp: 9500000,
      tarifPersen: 1.5,
      nilaiPajak: 142500,
      status: 'BELUM_SETOR',
      ntpn: '',
      tanggalSetor: '',
    },
  ];
  const periods: MonthlyPeriod[] = [
    {
      id: monthKeyOf(tahun, 1),
      ownerId: 'local',
      tahunAnggaran: tahun,
      bulan: 1,
      status: 'TUTUP',
      saldoAkhirBank: 96100000,
      saldoAkhirTunai: 12500000,
      kasOpnameFisik: 12500000,
      selisih: 0,
      catatan: 'Saldo kas fisik sesuai dengan buku kas umum Januari.',
      closedAt: `${tahun}-01-31`,
    },
    {
      id: monthKeyOf(tahun, 2),
      ownerId: 'local',
      tahunAnggaran: tahun,
      bulan: 2,
      status: 'AKTIF',
      saldoAkhirBank: 79100000,
      saldoAkhirTunai: 12500000,
      kasOpnameFisik: 12500000,
      selisih: 0,
      catatan: '',
      closedAt: '',
    },
  ];

  const data = { school: base.school, rkas, bku, pajak, periods };
  saveLocalWorkspace(data);
  return data;
}

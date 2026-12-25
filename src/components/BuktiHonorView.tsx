import { useEffect, useMemo, useState } from 'react';
import { Download, Layers, Plus, Printer, Search, Trash2, Users, X } from 'lucide-react';
import {
  downloadCsv,
  formatRupiah,
  formatTanggalId,
  NAMA_BULAN,
  SUMBER_DANA_LABEL,
  SUMBER_DANA_OPTIONS,
} from '../data/arkasCatalog';
import { terbilangRupiah } from '../lib/terbilang';
import type {
  BkuTransaction,
  JenisPajak,
  MetodePembayaran,
  RkasItem,
  SchoolProfile,
  SumberDana,
} from '../types/arkas';

interface HonorRecipient {
  id: string;
  nama: string;
  nuptkNip: string;
  jabatan: string;
  volume: number;
  satuan: string;
  tarif: number;
  pph21: number;
  noRekening: string;
}

const HONOR_STORAGE_KEY = 'arkas_433_honor_details_v1';

type HonorStoreMap = Record<string, HonorRecipient[]>;

function loadHonorStore(): HonorStoreMap {
  try {
    const raw = window.localStorage.getItem(HONOR_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    return parsed && typeof parsed === 'object' ? (parsed as HonorStoreMap) : {};
  } catch {
    return {};
  }
}

function saveHonorStore(map: HonorStoreMap): void {
  try {
    window.localStorage.setItem(HONOR_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // ignore storage quota errors
  }
}

function makeRowId(): string {
  return `hnr_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

export function isHonorTransaction(tx: BkuTransaction): boolean {
  if (tx.jenis !== 'BELANJA') return false;
  if (tx.kodeKegiatan === '07.12.01') return true;
  if (tx.kodeRekening === '5.1.02.02.01.0013') return true;
  return /\bhonor(arium|er)?\b/i.test(tx.uraian);
}

function buildSampleRecipients(targetTotal: number): HonorRecipient[] {
  const baseRows = [
    { nama: 'Rina Marlina, S.Pd.', nuptkNip: '7841765666300012', jabatan: 'Guru Kelas I (Non-ASN)', volume: 1, satuan: 'OB', tarif: 1500000, pph21: 0, noRekening: '1120004821901' },
    { nama: 'Agus Setiawan, S.Pd.', nuptkNip: '4538767668130042', jabatan: 'Guru Kelas IV (Non-ASN)', volume: 1, satuan: 'OB', tarif: 1400000, pph21: 0, noRekening: '1120004821902' },
    { nama: 'Dewi Lestari, S.Pd.', nuptkNip: '9256769670230033', jabatan: 'Guru Bahasa Inggris', volume: 1, satuan: 'OB', tarif: 1250000, pph21: 0, noRekening: '1120004821903' },
    { nama: 'Fajar Hidayat, S.Kom.', nuptkNip: '3144771672130019', jabatan: 'Operator Dapodik / TU', volume: 1, satuan: 'OB', tarif: 1250000, pph21: 0, noRekening: '1120004821904' },
    { nama: 'Siti Aminah, S.Pust.', nuptkNip: '6652772673230028', jabatan: 'Tenaga Pustakawan', volume: 1, satuan: 'OB', tarif: 1100000, pph21: 0, noRekening: '1120004821905' },
    { nama: 'Dedi Kurniawan', nuptkNip: '-', jabatan: 'Petugas Kebersihan', volume: 1, satuan: 'OB', tarif: 1000000, pph21: 0, noRekening: '1120004821906' },
  ];
  const baseSum = baseRows.reduce((s, r) => s + r.tarif, 0);
  if (targetTotal <= 0 || targetTotal === baseSum) {
    return baseRows.map((r) => ({ id: makeRowId(), ...r }));
  }
  // Scale proportionally so demo sample matches the actual BKU transaction value
  const scaled = baseRows.map((r) => ({
    id: makeRowId(),
    ...r,
    tarif: Math.round((r.tarif / baseSum) * targetTotal),
  }));
  const diff = targetTotal - scaled.reduce((s, r) => s + r.tarif, 0);
  if (scaled.length > 0 && diff !== 0) {
    scaled[0].tarif = Math.max(0, scaled[0].tarif + diff);
  }
  return scaled;
}

function resolveRecipientsForTx(tx: BkuTransaction, store: HonorStoreMap): HonorRecipient[] {
  const saved = store[tx.id];
  if (saved && saved.length > 0) return saved;
  if (tx.id.startsWith('bku_demo_')) {
    return buildSampleRecipients(tx.kredit);
  }
  return [
    {
      id: `default_${tx.id}`,
      nama: tx.penerima || 'Penerima Honorarium',
      nuptkNip: '-',
      jabatan: 'Guru / Tendik Non-ASN',
      volume: 1,
      satuan: 'OB',
      tarif: tx.kredit,
      pph21: tx.jenisPajak === 'PPH21' ? tx.nilaiPajak : 0,
      noRekening: '-',
    },
  ];
}

interface HonorDaftarSheetProps {
  tx: BkuTransaction;
  recipients: HonorRecipient[];
  school: SchoolProfile | null;
  dasarSk: string;
  kotaCetak: string;
}

function HonorDaftarSheet({
  tx,
  recipients,
  school,
  dasarSk,
  kotaCetak,
}: HonorDaftarSheetProps) {
  const totalBruto = recipients.reduce(
    (s, r) => s + Math.round((Number(r.volume) || 0) * (Number(r.tarif) || 0)),
    0,
  );
  const totalPph21 = recipients.reduce((s, r) => s + Math.round(Number(r.pph21) || 0), 0);
  const totalBersih = Math.max(0, totalBruto - totalPph21);

  return (
    <div className="print-break-inside-avoid bg-white border border-slate-300 rounded-sm p-6 sm:p-8 text-slate-900">
      <div className="text-center border-b-2 border-slate-900 pb-4 mb-5">
        <h2 className="text-base font-bold uppercase tracking-wide">
          Daftar Tanda Terima Pembayaran Honorarium
        </h2>
        <p className="text-sm font-semibold mt-0.5">
          {school?.namaSekolah || 'Satuan Pendidikan'}
        </p>
        <p className="text-xs text-slate-700 mt-0.5">
          {[school?.alamat, school?.kecamatan, school?.kabupaten, school?.provinsi]
            .filter(Boolean)
            .join(', ')}
          {school?.npsn ? ` · NPSN: ${school.npsn}` : ''}
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-1 text-xs mb-5">
        <div className="flex justify-between gap-2 border-b border-dotted border-slate-300 pb-0.5">
          <span className="text-slate-600">Bulan / Tahun Anggaran</span>
          <span className="font-medium">
            {NAMA_BULAN[tx.bulan - 1]} {tx.tahunAnggaran}
          </span>
        </div>
        <div className="flex justify-between gap-2 border-b border-dotted border-slate-300 pb-0.5">
          <span className="text-slate-600">Nomor Bukti</span>
          <span className="font-mono font-semibold">{tx.noBukti}</span>
        </div>
        <div className="flex justify-between gap-2 border-b border-dotted border-slate-300 pb-0.5">
          <span className="text-slate-600">Kode Kegiatan / Rekening</span>
          <span className="font-mono">
            {tx.kodeKegiatan || '07.12.01'} / {tx.kodeRekening || '5.1.02.02.01.0013'}
          </span>
        </div>
        <div className="flex justify-between gap-2 border-b border-dotted border-slate-300 pb-0.5">
          <span className="text-slate-600">Sumber Dana / Metode</span>
          <span className="font-medium">
            {SUMBER_DANA_LABEL[tx.sumberDana]} · {tx.metode === 'BANK' ? 'Transfer Bank' : 'Kas Tunai'}
          </span>
        </div>
        <div className="sm:col-span-2 flex justify-between gap-2 border-b border-dotted border-slate-300 pb-0.5">
          <span className="text-slate-600">Dasar / Uraian</span>
          <span className="font-medium text-right">
            {dasarSk ? `${dasarSk} — ` : ''}
            {tx.uraian}
          </span>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-xs border-collapse border border-slate-900">
          <thead>
            <tr className="bg-slate-100 text-slate-900">
              <th className="border border-slate-900 py-2 px-2 w-8 text-center">No</th>
              <th className="border border-slate-900 py-2 px-2.5 text-left">
                Nama Penerima / NUPTK
              </th>
              <th className="border border-slate-900 py-2 px-2.5 text-left">
                Jabatan / Tugas
              </th>
              <th className="border border-slate-900 py-2 px-2 text-center whitespace-nowrap">
                Vol / Sat
              </th>
              <th className="border border-slate-900 py-2 px-2.5 text-right whitespace-nowrap">
                Tarif (Rp)
              </th>
              <th className="border border-slate-900 py-2 px-2.5 text-right whitespace-nowrap">
                Bruto (Rp)
              </th>
              <th className="border border-slate-900 py-2 px-2 text-right whitespace-nowrap">
                PPh 21
              </th>
              <th className="border border-slate-900 py-2 px-2.5 text-right whitespace-nowrap">
                Diterima Bersih
              </th>
              <th className="border border-slate-900 py-2 px-3 text-center w-36">
                Tanda Tangan
              </th>
            </tr>
          </thead>
          <tbody>
            {recipients.map((r, idx) => {
              const bruto = Math.round((Number(r.volume) || 0) * (Number(r.tarif) || 0));
              const pph = Math.round(Number(r.pph21) || 0);
              const bersih = Math.max(0, bruto - pph);
              const isEven = idx % 2 === 1;
              return (
                <tr key={r.id} className="print-break-inside-avoid">
                  <td className="border border-slate-900 py-3 px-2 text-center font-mono">
                    {idx + 1}
                  </td>
                  <td className="border border-slate-900 py-2.5 px-2.5">
                    <div className="font-medium text-slate-900">{r.nama || '________________'}</div>
                    {r.nuptkNip && r.nuptkNip !== '-' && (
                      <div className="text-[10px] font-mono text-slate-600 mt-0.5">
                        NUPTK/NIP: {r.nuptkNip}
                      </div>
                    )}
                  </td>
                  <td className="border border-slate-900 py-2.5 px-2.5">{r.jabatan || '-'}</td>
                  <td className="border border-slate-900 py-2.5 px-2 text-center font-mono whitespace-nowrap">
                    {r.volume} {r.satuan}
                  </td>
                  <td className="border border-slate-900 py-2.5 px-2.5 text-right font-mono tabular-nums whitespace-nowrap">
                    {new Intl.NumberFormat('id-ID').format(Math.round(r.tarif))}
                  </td>
                  <td className="border border-slate-900 py-2.5 px-2.5 text-right font-mono tabular-nums whitespace-nowrap">
                    {new Intl.NumberFormat('id-ID').format(bruto)}
                  </td>
                  <td className="border border-slate-900 py-2.5 px-2 text-right font-mono tabular-nums whitespace-nowrap">
                    {pph > 0 ? new Intl.NumberFormat('id-ID').format(pph) : '-'}
                  </td>
                  <td className="border border-slate-900 py-2.5 px-2.5 text-right font-mono tabular-nums font-semibold whitespace-nowrap">
                    {new Intl.NumberFormat('id-ID').format(bersih)}
                  </td>
                  <td className="border border-slate-900 py-2.5 px-2.5 align-bottom">
                    <div
                      className={`text-[10px] font-mono text-slate-700 ${
                        isEven ? 'text-right pr-1' : 'text-left pl-1'
                      }`}
                    >
                      {idx + 1}. ................
                    </div>
                  </td>
                </tr>
              );
            })}
            <tr className="bg-slate-50 font-semibold">
              <td
                colSpan={5}
                className="border border-slate-900 py-2.5 px-2.5 text-right uppercase tracking-wide"
              >
                Jumlah Total
              </td>
              <td className="border border-slate-900 py-2.5 px-2.5 text-right font-mono tabular-nums whitespace-nowrap">
                {new Intl.NumberFormat('id-ID').format(totalBruto)}
              </td>
              <td className="border border-slate-900 py-2.5 px-2 text-right font-mono tabular-nums whitespace-nowrap">
                {totalPph21 > 0 ? new Intl.NumberFormat('id-ID').format(totalPph21) : '-'}
              </td>
              <td className="border border-slate-900 py-2.5 px-2.5 text-right font-mono tabular-nums whitespace-nowrap">
                {new Intl.NumberFormat('id-ID').format(totalBersih)}
              </td>
              <td className="border border-slate-900" />
            </tr>
          </tbody>
        </table>
      </div>

      <div className="mt-4 text-xs bg-slate-50 border border-slate-400 px-3 py-2">
        <span className="font-semibold">Terbilang (Diterima Bersih): </span>
        <span className="italic">{terbilangRupiah(totalBersih)}</span>
      </div>

      <div className="print-break-inside-avoid grid grid-cols-2 gap-8 mt-8 text-xs text-center">
        <div>
          <p>
            Mengetahui / Setuju Dibayar,
            <br />
            Kepala Sekolah
          </p>
          <div className="mt-16">
            <p className="font-semibold underline">
              {school?.kepalaSekolah || '________________________'}
            </p>
            <p className="font-mono mt-0.5">NIP. {school?.nipKepalaSekolah || '-'}</p>
          </div>
        </div>
        <div>
          <p>
            {kotaCetak || 'Kota'}, {formatTanggalId(tx.tanggal)}
            <br />
            Lunas Dibayar, Bendahara BOSP
          </p>
          <div className="mt-16">
            <p className="font-semibold underline">
              {school?.bendahara || '________________________'}
            </p>
            <p className="font-mono mt-0.5">NIP. {school?.nipBendahara || '-'}</p>
          </div>
        </div>
      </div>
    </div>
  );
}

interface HonorSlipSheetProps {
  tx: BkuTransaction;
  recipient: HonorRecipient;
  indexInTx: number;
  school: SchoolProfile | null;
  kotaCetak: string;
  compact?: boolean;
}

function HonorSlipSheet({
  tx,
  recipient: r,
  indexInTx,
  school,
  kotaCetak,
  compact = false,
}: HonorSlipSheetProps) {
  const bruto = Math.round((Number(r.volume) || 0) * (Number(r.tarif) || 0));
  const pph = Math.round(Number(r.pph21) || 0);
  const bersih = Math.max(0, bruto - pph);

  return (
    <div
      className={`print-break-inside-avoid bg-white border-2 border-slate-900 rounded-sm text-slate-900 ${
        compact ? 'p-4' : 'p-6'
      }`}
    >
      <div
        className={`flex flex-col sm:flex-row sm:items-start justify-between gap-3 border-b-2 border-slate-900 ${
          compact ? 'pb-2 mb-3' : 'pb-3 mb-4'
        }`}
      >
        <div>
          <h3 className={`${compact ? 'text-xs' : 'text-sm'} font-bold uppercase tracking-wide`}>
            Bukti / Slip Pembayaran Honorarium
          </h3>
          <p className={`${compact ? 'text-[11px]' : 'text-xs'} font-medium mt-0.5`}>
            {school?.namaSekolah || 'Satuan Pendidikan'}
          </p>
          <p className="text-[10px] font-mono text-slate-600">
            NPSN: {school?.npsn || '-'}
          </p>
        </div>
        <div className={`${compact ? 'text-[10px]' : 'text-[11px]'} font-mono space-y-0.5 sm:text-right`}>
          <div>No. Bukti: {tx.noBukti}/{String(indexInTx + 1).padStart(2, '0')}</div>
          <div>
            Periode: {NAMA_BULAN[tx.bulan - 1]} {tx.tahunAnggaran}
          </div>
          <div>Sumber: {SUMBER_DANA_LABEL[tx.sumberDana]}</div>
        </div>
      </div>

      <div className={`grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-1.5 text-xs ${compact ? 'mb-2.5' : 'mb-4'}`}>
        <div className="space-y-1">
          <div className="flex justify-between gap-2 border-b border-dotted border-slate-300 pb-0.5">
            <span className="text-slate-600">Nama Penerima</span>
            <span className="font-semibold">{r.nama || '-'}</span>
          </div>
          <div className="flex justify-between gap-2 border-b border-dotted border-slate-300 pb-0.5">
            <span className="text-slate-600">NUPTK / NIP</span>
            <span className="font-mono">{r.nuptkNip || '-'}</span>
          </div>
          <div className="flex justify-between gap-2 border-b border-dotted border-slate-300 pb-0.5">
            <span className="text-slate-600">Jabatan / Tugas</span>
            <span>{r.jabatan || '-'}</span>
          </div>
        </div>
        <div className="space-y-1">
          <div className="flex justify-between gap-2 border-b border-dotted border-slate-300 pb-0.5">
            <span className="text-slate-600">Rincian</span>
            <span className="font-mono tabular-nums">
              {r.volume} {r.satuan} × {formatRupiah(r.tarif)}
            </span>
          </div>
          <div className="flex justify-between gap-2 border-b border-dotted border-slate-300 pb-0.5">
            <span className="text-slate-600">Potongan PPh 21</span>
            <span className="font-mono tabular-nums">{formatRupiah(pph)}</span>
          </div>
          <div className="flex justify-between gap-2 border-b border-slate-900 pb-0.5 font-semibold">
            <span>Diterima Bersih</span>
            <span className="font-mono tabular-nums">{formatRupiah(bersih)}</span>
          </div>
        </div>
      </div>

      <div className={`text-[11px] bg-slate-50 border border-slate-400 px-3 py-1 italic ${compact ? 'mb-3' : 'mb-5'}`}>
        Terbilang: {terbilangRupiah(bersih)}
      </div>

      <div className="grid grid-cols-2 gap-8 text-xs text-center">
        <div>
          <p>Bendahara BOSP,</p>
          <div className={compact ? 'mt-8' : 'mt-12'}>
            <p className="font-semibold underline">
              {school?.bendahara || '________________________'}
            </p>
            <p className="font-mono text-[10px]">NIP. {school?.nipBendahara || '-'}</p>
          </div>
        </div>
        <div>
          <p>
            {kotaCetak || 'Kota'}, {formatTanggalId(tx.tanggal)} · Yang Menerima,
          </p>
          <div className={compact ? 'mt-8' : 'mt-12'}>
            <p className="font-semibold underline">
              {r.nama || '________________________'}
            </p>
            <p className="text-[10px] text-slate-600">{r.jabatan || 'Penerima Honor'}</p>
          </div>
        </div>
      </div>
    </div>
  );
}

type HonorBatchContent = 'DAFTAR_DAN_SLIP' | 'DAFTAR_SAJA' | 'SLIP_SAJA';
type SlipDensity = 'PENUH' | 'RINGKAS';
interface BuktiHonorViewProps {
  school: SchoolProfile | null;
  bku: BkuTransaction[];
  rkasItems: RkasItem[];
  initialSelectedId?: string | null;
  onCreateTx: (
    tx: Omit<BkuTransaction, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>,
    taxPayload?: {
      jenisPajak: JenisPajak;
      tarifPersen: number;
      dpp: number;
      nilaiPajak: number;
    } | null,
  ) => Promise<BkuTransaction | undefined>;
}

export function BuktiHonorView({
  school,
  bku,
  rkasItems,
  initialSelectedId,
  onCreateTx,
}: BuktiHonorViewProps) {
  const tahun = school?.tahunAnggaran ?? 2026;
  const [store, setStore] = useState<HonorStoreMap>(() => loadHonorStore());
  const [showAllBelanja, setShowAllBelanja] = useState(false);
  const [search, setSearch] = useState('');
  const [monthFilter, setMonthFilter] = useState<number>(0);
  const [printMode, setPrintMode] = useState<'daftar' | 'slip' | 'semua'>('daftar');
  const [batchContent, setBatchContent] = useState<HonorBatchContent>('DAFTAR_DAN_SLIP');
  const [slipDensity, setSlipDensity] = useState<SlipDensity>('RINGKAS');
  const [excludedTxIds, setExcludedTxIds] = useState<Set<string>>(() => new Set());
  const [editingOpen, setEditingOpen] = useState(true);
  const [kotaCetak, setKotaCetak] = useState(school?.kabupaten || 'Jakarta');
  const [dasarSk, setDasarSk] = useState(`SK Kepala Sekolah TA ${tahun}`);

  const candidateList = useMemo(() => {
    const base = showAllBelanja
      ? bku.filter((tx) => tx.jenis === 'BELANJA')
      : bku.filter(isHonorTransaction);
    return base.sort((a, b) => b.tanggal.localeCompare(a.tanggal) || b.noBukti.localeCompare(a.noBukti));
  }, [bku, showAllBelanja]);

  const [selectedId, setSelectedId] = useState<string | null>(
    initialSelectedId ?? candidateList[0]?.id ?? null,
  );

  // Quick create honor payment modal
  const [modalOpen, setModalOpen] = useState(false);
  const [tanggal, setTanggal] = useState(new Date().toISOString().slice(0, 10));
  const [noBukti, setNoBukti] = useState('');
  const [rkasId, setRkasId] = useState('');
  const [uraian, setUraian] = useState('');
  const [sumberDana, setSumberDana] = useState<SumberDana>('BOS_REGULER');
  const [metode, setMetode] = useState<MetodePembayaran>('BANK');
  const [modalPenerima, setModalPenerima] = useState<HonorRecipient[]>([]);
  const [applyPph21Rate, setApplyPph21Rate] = useState<number>(0);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (initialSelectedId) {
      const target = bku.find((t) => t.id === initialSelectedId);
      if (target && !isHonorTransaction(target)) {
        setShowAllBelanja(true);
      }
      setSelectedId(initialSelectedId);
    }
  }, [initialSelectedId, bku]);

  useEffect(() => {
    if (school?.kabupaten) setKotaCetak(school.kabupaten);
  }, [school?.kabupaten]);

  useEffect(() => {
    saveHonorStore(store);
  }, [store]);

  useEffect(() => {
    if (!selectedId && candidateList.length > 0) {
      setSelectedId(candidateList[0].id);
    }
  }, [candidateList, selectedId]);

  const filteredList = useMemo(() => {
    const q = search.trim().toLowerCase();
    return candidateList.filter((tx) => {
      if (monthFilter > 0 && tx.bulan !== monthFilter) return false;
      if (!q) return true;
      return (
        tx.uraian.toLowerCase().includes(q) ||
        tx.noBukti.toLowerCase().includes(q) ||
        (tx.penerima ?? '').toLowerCase().includes(q)
      );
    });
  }, [candidateList, search, monthFilter]);

  const activeTx = candidateList.find((t) => t.id === selectedId) ?? filteredList[0] ?? null;

  const activeRecipients: HonorRecipient[] = useMemo(() => {
    if (!activeTx) return [];
    return resolveRecipientsForTx(activeTx, store);
  }, [activeTx, store]);

  const batchTransactions = useMemo(
    () =>
      [...filteredList]
        .filter((tx) => !excludedTxIds.has(tx.id))
        .sort((a, b) => a.tanggal.localeCompare(b.tanggal) || a.noBukti.localeCompare(b.noBukti)),
    [filteredList, excludedTxIds],
  );

  const batchEntries = useMemo(
    () =>
      batchTransactions.map((tx) => ({
        tx,
        recipients: resolveRecipientsForTx(tx, store),
      })),
    [batchTransactions, store],
  );

  const batchAllSlips = useMemo(
    () =>
      batchEntries.flatMap(({ tx, recipients }) =>
        recipients.map((recipient, indexInTx) => ({ tx, recipient, indexInTx })),
      ),
    [batchEntries],
  );

  const batchTotalBruto = useMemo(
    () =>
      batchEntries.reduce(
        (sum, e) =>
          sum +
          e.recipients.reduce(
            (s, r) => s + Math.round((Number(r.volume) || 0) * (Number(r.tarif) || 0)),
            0,
          ),
        0,
      ),
    [batchEntries],
  );

  const toggleBatchTx = (id: string) => {
    setExcludedTxIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleSelectAllBatch = () => {
    const allIncluded = filteredList.every((tx) => !excludedTxIds.has(tx.id));
    setExcludedTxIds((prev) => {
      const next = new Set(prev);
      if (allIncluded) {
        filteredList.forEach((tx) => next.add(tx.id));
      } else {
        filteredList.forEach((tx) => next.delete(tx.id));
      }
      return next;
    });
  };

  const updateActiveRecipients = (next: HonorRecipient[]) => {
    if (!activeTx) return;
    setStore((prev) => ({ ...prev, [activeTx.id]: next }));
  };

  const handleRowChange = (rowId: string, patch: Partial<HonorRecipient>) => {
    const next = activeRecipients.map((r) => (r.id === rowId ? { ...r, ...patch } : r));
    updateActiveRecipients(next);
  };

  const handleAddRow = () => {
    updateActiveRecipients([
      ...activeRecipients,
      {
        id: makeRowId(),
        nama: '',
        nuptkNip: '-',
        jabatan: 'Guru Honorer',
        volume: 1,
        satuan: 'OB',
        tarif: 0,
        pph21: 0,
        noRekening: '',
      },
    ]);
  };

  const handleRemoveRow = (rowId: string) => {
    if (activeRecipients.length <= 1) return;
    updateActiveRecipients(activeRecipients.filter((r) => r.id !== rowId));
  };

  const totalBruto = activeRecipients.reduce(
    (s, r) => s + Math.round((Number(r.volume) || 0) * (Number(r.tarif) || 0)),
    0,
  );
  const totalPph21 = activeRecipients.reduce((s, r) => s + Math.round(Number(r.pph21) || 0), 0);
  const totalBersih = Math.max(0, totalBruto - totalPph21);
  const selisihBku = activeTx ? totalBruto - activeTx.kredit : 0;

  const handleExportCsv = () => {
    if (printMode === 'semua') {
      if (batchEntries.length === 0) return;
      const rows: (string | number)[][] = [];
      let rowNo = 1;
      for (const { tx, recipients } of batchEntries) {
        for (const r of recipients) {
          const bruto = Math.round((Number(r.volume) || 0) * (Number(r.tarif) || 0));
          const pph = Math.round(Number(r.pph21) || 0);
          rows.push([
            rowNo++,
            tx.noBukti,
            `${NAMA_BULAN[tx.bulan - 1]} ${tx.tahunAnggaran}`,
            tx.tanggal,
            r.nama || '-',
            r.nuptkNip || '-',
            r.jabatan || '-',
            r.volume,
            r.satuan,
            r.tarif,
            bruto,
            pph,
            Math.max(0, bruto - pph),
            r.noRekening || '-',
          ]);
        }
      }
      downloadCsv(
        `Bukti_Honor_Semua_${tahun}.csv`,
        [
          'No',
          'No. Bukti',
          'Periode',
          'Tanggal',
          'Nama Penerima',
          'NUPTK / NIP',
          'Jabatan / Tugas',
          'Volume',
          'Satuan',
          'Tarif (Rp)',
          'Jumlah Bruto (Rp)',
          'PPh 21 (Rp)',
          'Diterima Bersih (Rp)',
          'No. Rekening',
        ],
        rows,
      );
      return;
    }

    if (!activeTx) return;
    downloadCsv(
      `Bukti_Honor_${activeTx.noBukti}_${activeTx.tahunAnggaran}_${String(activeTx.bulan).padStart(2, '0')}.csv`,
      [
        'No',
        'Nama Penerima',
        'NUPTK / NIP',
        'Jabatan / Tugas',
        'Volume',
        'Satuan',
        'Tarif (Rp)',
        'Jumlah Bruto (Rp)',
        'PPh 21 (Rp)',
        'Diterima Bersih (Rp)',
        'No. Rekening',
      ],
      activeRecipients.map((r, i) => {
        const bruto = Math.round((Number(r.volume) || 0) * (Number(r.tarif) || 0));
        const pph = Math.round(Number(r.pph21) || 0);
        return [
          i + 1,
          r.nama || '-',
          r.nuptkNip || '-',
          r.jabatan || '-',
          r.volume,
          r.satuan,
          r.tarif,
          bruto,
          pph,
          Math.max(0, bruto - pph),
          r.noRekening || '-',
        ];
      }),
    );
  };

  // Modal helpers
  const honorRkasOptions = useMemo(
    () =>
      rkasItems.filter(
        (i) =>
          i.kodeKegiatan === '07.12.01' ||
          i.kodeRekening === '5.1.02.02.01.0013' ||
          /\bhonor/i.test(i.uraian),
      ),
    [rkasItems],
  );

  const openCreateModal = () => {
    const today = new Date().toISOString().slice(0, 10);
    const mIdx = Math.min(11, Math.max(0, (Number(today.slice(5, 7)) || 1) - 1));
    const mStr = String(mIdx + 1).padStart(2, '0');
    const honorCount = bku.filter(isHonorTransaction).length;
    setTanggal(today);
    setNoBukti(`BNU-H${mStr}${String(honorCount + 1).padStart(2, '0')}`);
    setRkasId(honorRkasOptions[0]?.id ?? '');
    setUraian(`Pembayaran Honorarium Guru & Tendik Non-ASN ${NAMA_BULAN[mIdx]} ${tahun}`);
    setSumberDana(honorRkasOptions[0]?.sumberDana ?? 'BOS_REGULER');
    setMetode('BANK');
    setApplyPph21Rate(0);
    setModalPenerima([
      {
        id: makeRowId(),
        nama: '',
        nuptkNip: '-',
        jabatan: 'Guru Honorer',
        volume: 1,
        satuan: 'OB',
        tarif: 1250000,
        pph21: 0,
        noRekening: '',
      },
    ]);
    setFormError(null);
    setModalOpen(true);
  };

  const modalBruto = modalPenerima.reduce(
    (s, r) => s + Math.round((Number(r.volume) || 0) * (Number(r.tarif) || 0)),
    0,
  );
  const modalPph =
    applyPph21Rate > 0
      ? Math.round((modalBruto * applyPph21Rate) / 100)
      : modalPenerima.reduce((s, r) => s + Math.round(Number(r.pph21) || 0), 0);

  const handleSubmitHonor = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const validRows = modalPenerima.filter((r) => r.nama.trim().length > 0 && r.tarif > 0);
    if (!noBukti.trim() || uraian.trim().length < 2) {
      setFormError('Nomor bukti dan uraian pembayaran honor wajib diisi.');
      return;
    }
    if (validRows.length === 0 || modalBruto <= 0) {
      setFormError('Tambahkan minimal satu penerima honor dengan nama dan tarif lebih dari Rp 0.');
      return;
    }

    const finalRows: HonorRecipient[] = validRows.map((r) => {
      const rowBruto = Math.round((Number(r.volume) || 0) * (Number(r.tarif) || 0));
      return {
        ...r,
        nama: r.nama.trim(),
        pph21: applyPph21Rate > 0 ? Math.round((rowBruto * applyPph21Rate) / 100) : Math.round(r.pph21 || 0),
      };
    });
    const sumBruto = finalRows.reduce(
      (s, r) => s + Math.round((Number(r.volume) || 0) * (Number(r.tarif) || 0)),
      0,
    );
    const sumPph = finalRows.reduce((s, r) => s + Math.round(r.pph21 || 0), 0);

    const linkedRkas = rkasItems.find((i) => i.id === rkasId);
    const bulan = Math.min(12, Math.max(1, Number(tanggal.slice(5, 7)) || 1));
    const penerimaSummary =
      finalRows.length === 1
        ? finalRows[0].nama
        : `Tim Guru & Tendik Non-ASN (${finalRows.length} Orang)`;

    setSaving(true);
    try {
      const created = await onCreateTx(
        {
          tahunAnggaran: tahun,
          bulan,
          tanggal,
          noBukti: noBukti.trim(),
          jenis: 'BELANJA',
          uraian: uraian.trim(),
          sumberDana,
          metode,
          rkasId: linkedRkas?.id ?? '',
          kodeKegiatan: linkedRkas?.kodeKegiatan ?? '07.12.01',
          kodeRekening: linkedRkas?.kodeRekening ?? '5.1.02.02.01.0013',
          kategoriBelanja: 'OPERASI',
          penerima: penerimaSummary,
          debit: 0,
          kredit: sumBruto,
          nilaiPajak: sumPph,
          jenisPajak: sumPph > 0 ? 'PPH21' : '',
        },
        sumPph > 0
          ? {
              jenisPajak: 'PPH21',
              tarifPersen:
                applyPph21Rate > 0
                  ? applyPph21Rate
                  : sumBruto > 0
                    ? Math.round((sumPph / sumBruto) * 1000) / 10
                    : 0,
              dpp: sumBruto,
              nilaiPajak: sumPph,
            }
          : null,
      );

      if (created?.id) {
        setStore((prev) => ({ ...prev, [created.id]: finalRows }));
        setSelectedId(created.id);
      }
      setModalOpen(false);
    } catch {
      setFormError('Gagal menyimpan pembayaran honor ke BKU.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="no-print flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <p className="text-xs text-slate-500 mb-1">
            <span>Penatausahaan</span>
            <span className="mx-1.5" aria-hidden="true">·</span>
            <span>SPJ Honorarium Guru & Tendik Non-ASN</span>
            <span className="mx-1.5" aria-hidden="true">·</span>
            <span>{bku.filter(isHonorTransaction).length} pembayaran tercatat</span>
          </p>
          <h1 className="text-2xl font-semibold text-slate-900 tracking-tight">
            Bukti Pembayaran Honor
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-300 bg-white text-slate-800 text-sm font-medium hover:bg-slate-50 cursor-pointer whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Catat Honor</span>
          </button>
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={printMode === 'semua' ? batchEntries.length === 0 : !activeTx}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-slate-700 text-sm font-medium hover:bg-slate-50 disabled:opacity-50 cursor-pointer whitespace-nowrap shrink-0"
          >
            <Download className="w-4 h-4" />
            <span>CSV</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            disabled={printMode === 'semua' ? batchEntries.length === 0 : !activeTx}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#0F2942] text-white text-sm font-medium hover:bg-[#173B5E] disabled:opacity-50 cursor-pointer whitespace-nowrap shrink-0"
          >
            <Printer className="w-4 h-4" />
            <span>
              {printMode === 'daftar'
                ? 'Cetak Daftar'
                : printMode === 'slip'
                  ? `Cetak Slip (${activeRecipients.length})`
                  : `Cetak Semua (${batchEntries.length})`}
            </span>
          </button>
        </div>
      </div>

      {/* Main 2-column workspace */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left: Honor transaction list */}
        <div className="no-print xl:col-span-3 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="p-3.5 border-b border-slate-200 space-y-2.5">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari no. bukti, uraian..."
                className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:outline-none focus:border-[#0F2942]"
              />
            </div>
            <select
              value={monthFilter}
              onChange={(e) => setMonthFilter(Number(e.target.value))}
              aria-label="Filter bulan pembayaran honor"
              className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg text-slate-700"
            >
              <option value={0}>Semua Bulan</option>
              {NAMA_BULAN.map((nama, idx) => (
                <option key={nama} value={idx + 1}>
                  {nama}
                </option>
              ))}
            </select>
            <label className="inline-flex items-center gap-2 text-xs text-slate-600 cursor-pointer pt-0.5">
              <input
                type="checkbox"
                checked={showAllBelanja}
                onChange={(e) => setShowAllBelanja(e.target.checked)}
                className="rounded border-slate-300"
              />
              <span>Tampilkan semua belanja BKU</span>
            </label>
          </div>

          <div className="max-h-[540px] overflow-y-auto divide-y divide-slate-100">
            {filteredList.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-500">
                Belum ada transaksi honor tercatat. Klik <strong>Catat Honor</strong> untuk membuat daftar pembayaran baru.
              </div>
            ) : (
              filteredList.map((tx) => {
                const selected = activeTx?.id === tx.id;
                const savedCount = store[tx.id]?.length;
                return (
                  <button
                    key={tx.id}
                    type="button"
                    onClick={() => setSelectedId(tx.id)}
                    className={`w-full text-left px-4 py-3 transition-colors cursor-pointer ${
                      selected ? 'bg-slate-100' : 'bg-white hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-0.5">
                      <span className="text-xs font-mono font-medium text-[#0F2942]">
                        {tx.noBukti}
                      </span>
                      <span className="text-[11px] font-mono tabular-nums text-slate-500">
                        {formatTanggalId(tx.tanggal)}
                      </span>
                    </div>
                    <p className="text-xs font-medium text-slate-900 line-clamp-2">{tx.uraian}</p>
                    <div className="flex items-center justify-between gap-2 mt-1">
                      <span className="text-[11px] text-slate-500 truncate">
                        {savedCount ? `${savedCount} penerima` : tx.penerima || 'Honorarium'}
                      </span>
                      <span className="text-xs font-mono tabular-nums font-semibold text-slate-900 whitespace-nowrap">
                        {formatRupiah(tx.kredit)}
                      </span>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Right: Editor + Printable SPJ Honor Sheet */}
        <div className="xl:col-span-9 space-y-4">
          {!activeTx ? (
            <div className="bg-white border border-slate-200 rounded-xl p-12 text-center space-y-3">
              <div className="mx-auto w-10 h-10 rounded-lg bg-slate-100 flex items-center justify-center text-slate-600">
                <Users className="w-5 h-5" />
              </div>
              <p className="text-sm font-medium text-slate-900">
                Belum ada bukti pembayaran honor dipilih
              </p>
              <p className="text-xs text-slate-500">
                Tambahkan pembayaran honor baru agar otomatis masuk ke BKU sekaligus siap dicetak sebagai Daftar Tanda Terima & Slip Honor.
              </p>
              <button
                type="button"
                onClick={openCreateModal}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#0F2942] text-white text-xs font-medium hover:bg-[#173B5E] cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Catat Pembayaran Honor
              </button>
            </div>
          ) : (
            <>
              {/* Toolbar Controls */}
              <div className="no-print flex flex-wrap items-center justify-between gap-3 bg-white border border-slate-200 rounded-xl px-4 py-3 text-xs">
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setPrintMode('daftar')}
                    className={`px-3 py-1.5 rounded-lg font-medium transition-colors cursor-pointer whitespace-nowrap ${
                      printMode === 'daftar'
                        ? 'bg-[#0F2942] text-white'
                        : 'text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    Daftar Tanda Terima
                  </button>
                  <button
                    type="button"
                    onClick={() => setPrintMode('slip')}
                    className={`px-3 py-1.5 rounded-lg font-medium transition-colors cursor-pointer whitespace-nowrap ${
                      printMode === 'slip'
                        ? 'bg-[#0F2942] text-white'
                        : 'text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    Slip Perorangan
                  </button>
                  <button
                    type="button"
                    onClick={() => setPrintMode('semua')}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-medium transition-colors cursor-pointer whitespace-nowrap ${
                      printMode === 'semua'
                        ? 'bg-[#0F2942] text-white'
                        : 'text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    <Layers className="w-3.5 h-3.5" />
                    <span>Cetak Semua ({filteredList.length})</span>
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  {printMode === 'semua' && (
                    <select
                      value={batchContent}
                      onChange={(e) => setBatchContent(e.target.value as HonorBatchContent)}
                      aria-label="Isi cetakan semua honor"
                      className="px-2 py-1 border border-slate-200 rounded-md bg-white text-xs text-slate-800"
                    >
                      <option value="DAFTAR_DAN_SLIP">Daftar + Slip Semua</option>
                      <option value="DAFTAR_SAJA">Daftar Tanda Terima Saja</option>
                      <option value="SLIP_SAJA">Slip Perorangan Saja</option>
                    </select>
                  )}
                  {(printMode === 'slip' ||
                    (printMode === 'semua' && batchContent !== 'DAFTAR_SAJA')) && (
                    <select
                      value={slipDensity}
                      onChange={(e) => setSlipDensity(e.target.value as SlipDensity)}
                      aria-label="Tata letak slip honor"
                      className="px-2 py-1 border border-slate-200 rounded-md bg-white text-xs text-slate-800"
                    >
                      <option value="RINGKAS">2 slip / halaman</option>
                      <option value="PENUH">1 slip / halaman</option>
                    </select>
                  )}
                  <div className="flex items-center gap-1.5">
                    <span className="text-slate-500">Dasar SK:</span>
                    <input
                      type="text"
                      value={dasarSk}
                      onChange={(e) => setDasarSk(e.target.value)}
                      className="w-36 px-2 py-1 border border-slate-200 rounded-md text-xs text-slate-800"
                    />
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-slate-500">Kota cetak:</span>
                    <input
                      type="text"
                      value={kotaCetak}
                      onChange={(e) => setKotaCetak(e.target.value)}
                      className="w-28 px-2 py-1 border border-slate-200 rounded-md text-xs text-slate-800"
                    />
                  </div>
                  {printMode !== 'semua' && (
                    <button
                      type="button"
                      onClick={() => setEditingOpen((v) => !v)}
                      className="text-xs font-medium text-[#0F2942] hover:underline cursor-pointer whitespace-nowrap"
                    >
                      {editingOpen ? 'Sembunyikan Editor' : 'Ubah Penerima'}
                    </button>
                  )}
                </div>
              </div>

              {/* Editable Recipient Breakdown */}
              {editingOpen && printMode !== 'semua' && (
                <div className="no-print bg-white border border-slate-200 rounded-xl overflow-hidden">
                  <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-b border-slate-200 bg-slate-50/70">
                    <div className="text-xs">
                      <span className="font-semibold text-slate-900">Rincian Penerima Honor</span>
                      <span className="mx-1.5 text-slate-400">·</span>
                      <span className="font-mono tabular-nums text-slate-600">
                        Total BKU: {formatRupiah(activeTx.kredit)}
                      </span>
                      <span className="mx-1.5 text-slate-400">·</span>
                      <span
                        className={`font-mono tabular-nums font-medium ${
                          selisihBku === 0 ? 'text-emerald-700' : 'text-red-700'
                        }`}
                      >
                        {selisihBku === 0 ? 'Sesuai BKU' : `Selisih ${formatRupiah(selisihBku)}`}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => updateActiveRecipients(buildSampleRecipients(activeTx.kredit))}
                        className="px-2.5 py-1 rounded-md border border-slate-300 bg-white text-[11px] font-medium text-slate-700 hover:bg-slate-50 cursor-pointer whitespace-nowrap"
                      >
                        Muat Contoh 6 Penerima
                      </button>
                      <button
                        type="button"
                        onClick={handleAddRow}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#0F2942] text-white text-[11px] font-medium hover:bg-[#173B5E] cursor-pointer whitespace-nowrap"
                      >
                        <Plus className="w-3 h-3" />
                        <span>Tambah Baris</span>
                      </button>
                    </div>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-xs">
                      <thead>
                        <tr className="border-b border-slate-200 text-left text-slate-500 font-medium bg-slate-50/40">
                          <th className="py-2 px-3 min-w-[160px]">Nama Penerima</th>
                          <th className="py-2 px-3 min-w-[120px]">NUPTK / NIP</th>
                          <th className="py-2 px-3 min-w-[140px]">Jabatan / Tugas</th>
                          <th className="py-2 px-2 w-16 text-right">Vol</th>
                          <th className="py-2 px-2 w-16">Sat</th>
                          <th className="py-2 px-2 w-28 text-right">Tarif (Rp)</th>
                          <th className="py-2 px-2 w-24 text-right">PPh 21</th>
                          <th className="py-2 px-2 w-10 text-center">Hapus</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {activeRecipients.map((row) => (
                          <tr key={row.id}>
                            <td className="py-1.5 px-3">
                              <input
                                type="text"
                                value={row.nama}
                                onChange={(e) => handleRowChange(row.id, { nama: e.target.value })}
                                placeholder="Nama lengkap"
                                className="w-full px-2 py-1 border border-slate-200 rounded-md focus:outline-none focus:border-[#0F2942]"
                              />
                            </td>
                            <td className="py-1.5 px-3">
                              <input
                                type="text"
                                value={row.nuptkNip}
                                onChange={(e) => handleRowChange(row.id, { nuptkNip: e.target.value })}
                                placeholder="-"
                                className="w-full px-2 py-1 font-mono border border-slate-200 rounded-md focus:outline-none focus:border-[#0F2942]"
                              />
                            </td>
                            <td className="py-1.5 px-3">
                              <input
                                type="text"
                                value={row.jabatan}
                                onChange={(e) => handleRowChange(row.id, { jabatan: e.target.value })}
                                placeholder="Guru Honorer"
                                className="w-full px-2 py-1 border border-slate-200 rounded-md focus:outline-none focus:border-[#0F2942]"
                              />
                            </td>
                            <td className="py-1.5 px-2">
                              <input
                                type="number"
                                min={1}
                                value={row.volume}
                                onChange={(e) =>
                                  handleRowChange(row.id, {
                                    volume: Math.max(1, Number(e.target.value) || 1),
                                  })
                                }
                                className="w-14 text-right font-mono tabular-nums px-1.5 py-1 border border-slate-200 rounded-md"
                              />
                            </td>
                            <td className="py-1.5 px-2">
                              <input
                                type="text"
                                value={row.satuan}
                                onChange={(e) => handleRowChange(row.id, { satuan: e.target.value })}
                                className="w-14 px-1.5 py-1 border border-slate-200 rounded-md"
                              />
                            </td>
                            <td className="py-1.5 px-2">
                              <input
                                type="number"
                                min={0}
                                value={row.tarif}
                                onChange={(e) =>
                                  handleRowChange(row.id, {
                                    tarif: Math.max(0, Number(e.target.value) || 0),
                                  })
                                }
                                className="w-24 text-right font-mono tabular-nums px-1.5 py-1 border border-slate-200 rounded-md"
                              />
                            </td>
                            <td className="py-1.5 px-2">
                              <input
                                type="number"
                                min={0}
                                value={row.pph21}
                                onChange={(e) =>
                                  handleRowChange(row.id, {
                                    pph21: Math.max(0, Number(e.target.value) || 0),
                                  })
                                }
                                className="w-20 text-right font-mono tabular-nums px-1.5 py-1 border border-slate-200 rounded-md"
                              />
                            </td>
                            <td className="py-1.5 px-2 text-center">
                              <button
                                type="button"
                                onClick={() => handleRemoveRow(row.id)}
                                disabled={activeRecipients.length <= 1}
                                title="Hapus penerima"
                                className="p-1 text-slate-400 hover:text-red-600 disabled:opacity-30 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* Printable Area */}
              {printMode === 'daftar' ? (
                <div className="print-area">
                  <HonorDaftarSheet
                    tx={activeTx}
                    recipients={activeRecipients}
                    school={school}
                    dasarSk={dasarSk}
                    kotaCetak={kotaCetak}
                  />
                </div>
              ) : printMode === 'slip' ? (
                <div className="print-area space-y-5">
                  {activeRecipients.map((r, idx) => {
                    const shouldBreak =
                      slipDensity === 'PENUH' ? true : (idx + 1) % 2 === 0;
                    return (
                      <div
                        key={r.id}
                        className={
                          shouldBreak && idx < activeRecipients.length - 1
                            ? 'print-page-break'
                            : ''
                        }
                      >
                        <HonorSlipSheet
                          tx={activeTx}
                          recipient={r}
                          indexInTx={idx}
                          school={school}
                          kotaCetak={kotaCetak}
                          compact={slipDensity === 'RINGKAS'}
                        />
                      </div>
                    );
                  })}
                </div>
              ) : (
                /* Mode 3: Cetak Semua Transaksi Honor sekaligus */
                <div className="space-y-4">
                  <div className="no-print bg-white border border-slate-200 rounded-xl p-4 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
                      <div className="text-slate-600">
                        <span className="font-semibold text-slate-900">
                          {batchEntries.length} dari {filteredList.length} pembayaran honor dipilih
                        </span>
                        <span className="mx-1.5" aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">
                          {batchAllSlips.length} penerima
                        </span>
                        <span className="mx-1.5" aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums font-medium text-slate-900">
                          Total: {formatRupiah(batchTotalBruto)}
                        </span>
                      </div>
                      {filteredList.length > 0 && (
                        <button
                          type="button"
                          onClick={toggleSelectAllBatch}
                          className="text-xs font-medium text-[#0F2942] hover:underline cursor-pointer whitespace-nowrap"
                        >
                          {filteredList.every((tx) => !excludedTxIds.has(tx.id))
                            ? 'Kosongkan Pilihan'
                            : 'Pilih Semua'}
                        </button>
                      )}
                    </div>

                    {filteredList.length > 0 && (
                      <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-100 max-h-32 overflow-y-auto">
                        {filteredList.map((tx) => {
                          const included = !excludedTxIds.has(tx.id);
                          const count = resolveRecipientsForTx(tx, store).length;
                          return (
                            <label
                              key={tx.id}
                              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-[11px] cursor-pointer transition-colors ${
                                included
                                  ? 'bg-slate-50 border-slate-300 text-slate-900'
                                  : 'bg-white border-slate-200 text-slate-400'
                              }`}
                            >
                              <input
                                type="checkbox"
                                checked={included}
                                onChange={() => toggleBatchTx(tx.id)}
                                className="rounded border-slate-300"
                              />
                              <span className="font-mono font-medium">{tx.noBukti}</span>
                              <span>
                                {NAMA_BULAN[tx.bulan - 1]} ({count} org)
                              </span>
                            </label>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {batchEntries.length === 0 ? (
                    <div className="no-print bg-white border border-slate-200 rounded-xl p-12 text-center text-xs text-slate-500">
                      Centang minimal satu pembayaran honor di atas untuk mencetak.
                    </div>
                  ) : (
                    <div className="print-area space-y-6">
                      {batchContent === 'SLIP_SAJA' ? (
                        batchAllSlips.map(({ tx, recipient, indexInTx }, idx) => {
                          const shouldBreak =
                            slipDensity === 'PENUH' ? true : (idx + 1) % 2 === 0;
                          return (
                            <div
                              key={`${tx.id}_${recipient.id}`}
                              className={
                                shouldBreak && idx < batchAllSlips.length - 1
                                  ? 'print-page-break'
                                  : ''
                              }
                            >
                              <HonorSlipSheet
                                tx={tx}
                                recipient={recipient}
                                indexInTx={indexInTx}
                                school={school}
                                kotaCetak={kotaCetak}
                                compact={slipDensity === 'RINGKAS'}
                              />
                            </div>
                          );
                        })
                      ) : (
                        batchEntries.map(({ tx, recipients }, eIdx) => {
                          const isLastEntry = eIdx === batchEntries.length - 1;
                          return (
                            <div
                              key={tx.id}
                              className={`space-y-6 ${!isLastEntry ? 'print-page-break' : ''}`}
                            >
                              <div
                                className={
                                  batchContent === 'DAFTAR_DAN_SLIP' ? 'print-page-break' : ''
                                }
                              >
                                <HonorDaftarSheet
                                  tx={tx}
                                  recipients={recipients}
                                  school={school}
                                  dasarSk={dasarSk}
                                  kotaCetak={kotaCetak}
                                />
                              </div>

                              {batchContent === 'DAFTAR_DAN_SLIP' && (
                                <div className="space-y-5">
                                  {recipients.map((r, rIdx) => {
                                    const shouldBreak =
                                      slipDensity === 'PENUH'
                                        ? true
                                        : (rIdx + 1) % 2 === 0;
                                    return (
                                      <div
                                        key={r.id}
                                        className={
                                          shouldBreak && rIdx < recipients.length - 1
                                            ? 'print-page-break'
                                            : ''
                                        }
                                      >
                                        <HonorSlipSheet
                                          tx={tx}
                                          recipient={r}
                                          indexInTx={rIdx}
                                          school={school}
                                          kotaCetak={kotaCetak}
                                          compact={slipDensity === 'RINGKAS'}
                                        />
                                      </div>
                                    );
                                  })}
                                </div>
                              )}
                            </div>
                          );
                        })
                      )}
                    </div>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Quick Create Honor Payment Modal */}
      {modalOpen && (
        <div className="no-print fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-[1px] flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white border border-slate-200 rounded-xl w-full max-w-3xl max-h-[92vh] flex flex-col">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
              <div>
                <h2 className="text-lg font-semibold text-slate-900">
                  Catat Pembayaran Honor Baru
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Otomatis tercatat di BKU (Kode Kegiatan 07.12.01 / Rekening 5.1.02.02.01.0013) dan siap dicetak sebagai SPJ honor.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-md text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitHonor} className="overflow-y-auto p-6 space-y-4">
              {formError && (
                <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
                  {formError}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    Tanggal Pembayaran
                  </label>
                  <input
                    type="date"
                    required
                    value={tanggal}
                    onChange={(e) => setTanggal(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    Nomor Bukti
                  </label>
                  <input
                    type="text"
                    required
                    value={noBukti}
                    onChange={(e) => setNoBukti(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Uraian Pembayaran
                </label>
                <input
                  type="text"
                  required
                  value={uraian}
                  onChange={(e) => setUraian(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    Sumber Dana
                  </label>
                  <select
                    value={sumberDana}
                    onChange={(e) => setSumberDana(e.target.value as SumberDana)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                  >
                    {SUMBER_DANA_OPTIONS.map((o) => (
                      <option key={o.value} value={o.value}>
                        {o.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    Metode Pembayaran
                  </label>
                  <select
                    value={metode}
                    onChange={(e) => setMetode(e.target.value as MetodePembayaran)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="BANK">Non-Tunai (Transfer Bank)</option>
                    <option value="TUNAI">Tunai (Kas Bendahara)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    Potongan PPh 21 (%)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={30}
                    step="0.5"
                    value={applyPph21Rate}
                    onChange={(e) => setApplyPph21Rate(Math.max(0, Number(e.target.value) || 0))}
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg"
                  />
                </div>
              </div>

              {honorRkasOptions.length > 0 && (
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    Tautkan ke Rincian RKAS Honor
                  </label>
                  <select
                    value={rkasId}
                    onChange={(e) => setRkasId(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="">-- Tanpa tautan RKAS --</option>
                    {honorRkasOptions.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.kodeKegiatan} · {item.uraian} ({formatRupiah(item.totalAnggaran)})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* Recipients list inside modal */}
              <div className="border border-slate-200 rounded-lg overflow-hidden">
                <div className="flex items-center justify-between px-3.5 py-2.5 bg-slate-50 border-b border-slate-200">
                  <span className="text-xs font-semibold text-slate-800">
                    Daftar Penerima Honor
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setModalPenerima(buildSampleRecipients(7500000))}
                      className="text-[11px] font-medium text-slate-600 hover:text-[#0F2942] cursor-pointer"
                    >
                      Isi contoh 6 orang
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setModalPenerima((prev) => [
                          ...prev,
                          {
                            id: makeRowId(),
                            nama: '',
                            nuptkNip: '-',
                            jabatan: 'Guru Honorer',
                            volume: 1,
                            satuan: 'OB',
                            tarif: 0,
                            pph21: 0,
                            noRekening: '',
                          },
                        ])
                      }
                      className="inline-flex items-center gap-1 px-2 py-1 rounded bg-[#0F2942] text-white text-[11px] font-medium cursor-pointer"
                    >
                      <Plus className="w-3 h-3" />
                      Tambah
                    </button>
                  </div>
                </div>
                <div className="divide-y divide-slate-100 max-h-56 overflow-y-auto">
                  {modalPenerima.map((row) => (
                    <div key={row.id} className="grid grid-cols-12 gap-2 p-2.5 items-center text-xs">
                      <input
                        type="text"
                        placeholder="Nama lengkap"
                        value={row.nama}
                        onChange={(e) =>
                          setModalPenerima((prev) =>
                            prev.map((r) => (r.id === row.id ? { ...r, nama: e.target.value } : r)),
                          )
                        }
                        className="col-span-4 px-2 py-1 border border-slate-200 rounded-md"
                      />
                      <input
                        type="text"
                        placeholder="Jabatan"
                        value={row.jabatan}
                        onChange={(e) =>
                          setModalPenerima((prev) =>
                            prev.map((r) => (r.id === row.id ? { ...r, jabatan: e.target.value } : r)),
                          )
                        }
                        className="col-span-3 px-2 py-1 border border-slate-200 rounded-md"
                      />
                      <input
                        type="number"
                        min={1}
                        value={row.volume}
                        onChange={(e) =>
                          setModalPenerima((prev) =>
                            prev.map((r) =>
                              r.id === row.id
                                ? { ...r, volume: Math.max(1, Number(e.target.value) || 1) }
                                : r,
                            ),
                          )
                        }
                        className="col-span-1 text-right font-mono px-1 py-1 border border-slate-200 rounded-md"
                      />
                      <input
                        type="number"
                        min={0}
                        placeholder="Tarif"
                        value={row.tarif}
                        onChange={(e) =>
                          setModalPenerima((prev) =>
                            prev.map((r) =>
                              r.id === row.id
                                ? { ...r, tarif: Math.max(0, Number(e.target.value) || 0) }
                                : r,
                            ),
                          )
                        }
                        className="col-span-3 text-right font-mono tabular-nums px-2 py-1 border border-slate-200 rounded-md"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setModalPenerima((prev) =>
                            prev.length > 1 ? prev.filter((r) => r.id !== row.id) : prev,
                          )
                        }
                        className="col-span-1 flex justify-center text-slate-400 hover:text-red-600 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
                <div className="px-3.5 py-2 bg-slate-50 border-t border-slate-200 flex flex-wrap justify-between gap-2 text-xs font-mono tabular-nums">
                  <span className="text-slate-600">Total Bruto: {formatRupiah(modalBruto)}</span>
                  <span className="text-slate-600">PPh 21: {formatRupiah(modalPph)}</span>
                  <span className="font-semibold text-slate-900">
                    Bersih: {formatRupiah(Math.max(0, modalBruto - modalPph))}
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 text-sm font-medium text-slate-700 border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 text-sm font-medium text-white bg-[#0F2942] rounded-lg hover:bg-[#173B5E] disabled:opacity-60 cursor-pointer"
                >
                  {saving ? 'Menyimpan...' : 'Simpan & Lihat Bukti Honor'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

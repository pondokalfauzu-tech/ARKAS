import { useEffect, useMemo, useState } from 'react';
import { Layers, Plus, Printer, Search, X } from 'lucide-react';
import {
  formatRupiah,
  formatTanggalId,
  JENIS_BKU_LABEL,
  NAMA_BULAN,
  PAJAK_OPTIONS,
  SUMBER_DANA_LABEL,
  SUMBER_DANA_OPTIONS,
} from '../data/arkasCatalog';
import { terbilangRupiah } from '../lib/terbilang';
import type {
  BkuTransaction,
  JenisPajak,
  JenisTransaksiBku,
  MetodePembayaran,
  RkasItem,
  SchoolProfile,
  SumberDana,
} from '../types/arkas';

interface KwitansiViewProps {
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

type ScopeFilter = 'SEMUA' | 'BELANJA' | 'KAS' | 'PAJAK_BANK';
type ViewMode = 'SATUAN' | 'SEMUA';
type PrintDensity = 'PENUH' | 'RINGKAS';

interface ReceiptCopy {
  title: string;
  subtitle: string;
  fromLabel: string;
  fromValue: string;
  forLabel: string;
  midSignLabel: string;
  rightSignLabel: string;
  rightSignName: string;
  rightSignSub: string;
}

function getReceiptAmount(tx: BkuTransaction): number {
  if (tx.jenis === 'TARIK_TUNAI' || tx.jenis === 'SETOR_TUNAI') {
    return Math.max(tx.debit, tx.kredit);
  }
  return tx.kredit > 0 ? tx.kredit : tx.debit;
}

function buildReceiptCopy(tx: BkuTransaction, school: SchoolProfile | null): ReceiptCopy {
  const schoolName = school?.namaSekolah || 'Satuan Pendidikan';
  const bendaharaName = school?.bendahara || '________________________';
  const methodText =
    tx.metode === 'BANK' ? 'Non-Tunai / Transfer Bank' : 'Kas Tunai';

  switch (tx.jenis) {
    case 'BELANJA':
      return {
        title: 'KWITANSI',
        subtitle: `Bukti Pembayaran Dana BOSP · ${methodText}`,
        fromLabel: 'Sudah Terima Dari',
        fromValue: `Bendahara BOSP ${schoolName}`,
        forLabel: 'Untuk Pembayaran',
        midSignLabel: `Lunas Dibayar Tanggal ${formatTanggalId(tx.tanggal)},`,
        rightSignLabel: 'Yang Menerima,',
        rightSignName: tx.penerima || '________________________',
        rightSignSub: 'Penyedia / Penerima',
      };
    case 'TERIMA_DANA':
      return {
        title: 'BUKTI PENERIMAAN',
        subtitle: `Penerimaan Dana BOSP · ${methodText}`,
        fromLabel: 'Sudah Terima Dari',
        fromValue: tx.penerima || 'Penyalur Dana BOSP / RKUN',
        forLabel: 'Untuk Penerimaan',
        midSignLabel: `Diterima Tanggal ${formatTanggalId(tx.tanggal)},`,
        rightSignLabel: 'Yang Menyerahkan / Sumber,',
        rightSignName: tx.penerima || 'Bank Penyalur',
        rightSignSub: 'Penyalur / Kas Negara',
      };
    case 'TARIK_TUNAI':
      return {
        title: 'BUKTI PENARIKAN TUNAI',
        subtitle: 'Pergeseran Kas Bank ke Kas Tunai Bendahara',
        fromLabel: 'Ditarik Dari',
        fromValue: `Rekening Bank BOSP ${schoolName}`,
        forLabel: 'Keperluan',
        midSignLabel: `Dicatat Tanggal ${formatTanggalId(tx.tanggal)},`,
        rightSignLabel: 'Yang Menerima Tunai,',
        rightSignName: bendaharaName,
        rightSignSub: 'Bendahara BOSP',
      };
    case 'SETOR_TUNAI':
      return {
        title: 'BUKTI SETOR TUNAI',
        subtitle: 'Pergeseran Kas Tunai ke Rekening Bank Sekolah',
        fromLabel: 'Disetor Oleh',
        fromValue: `Bendahara BOSP ${schoolName}`,
        forLabel: 'Keperluan',
        midSignLabel: `Disetor Tanggal ${formatTanggalId(tx.tanggal)},`,
        rightSignLabel: 'Tujuan Setoran,',
        rightSignName: tx.penerima || 'Bank Penyalur',
        rightSignSub: 'Teller / Rekening Sekolah',
      };
    case 'SETOR_PAJAK':
      return {
        title: 'BUKTI SETOR PAJAK',
        subtitle: `Penyetoran Pajak ke Kas Negara · ${methodText}`,
        fromLabel: 'Disetor Oleh',
        fromValue: `Bendahara BOSP ${schoolName}`,
        forLabel: 'Untuk Pembayaran',
        midSignLabel: `Disetor Tanggal ${formatTanggalId(tx.tanggal)},`,
        rightSignLabel: 'Penerima Setoran,',
        rightSignName: tx.penerima || 'Kas Negara / Bank Persepsi',
        rightSignSub: 'NTPN / Bukti Setor',
      };
    case 'PUNGUT_PAJAK':
      return {
        title: 'BUKTI PUNGUT PAJAK',
        subtitle: 'Pemungutan Pajak atas Transaksi BOSP',
        fromLabel: 'Dipungut Dari',
        fromValue: tx.penerima || 'Wajib Pajak / Penyedia',
        forLabel: 'Untuk Pungutan',
        midSignLabel: `Dipungut Tanggal ${formatTanggalId(tx.tanggal)},`,
        rightSignLabel: 'Pihak Dipungut,',
        rightSignName: tx.penerima || '________________________',
        rightSignSub: 'Penyedia / Wajib Pajak',
      };
    case 'BUNGA_BANK':
      return {
        title: 'BUKTI BUNGA / JASA GIRO',
        subtitle: 'Penerimaan Jasa Giro Rekening Bank Sekolah',
        fromLabel: 'Sudah Terima Dari',
        fromValue: tx.penerima || 'Bank Penyalur',
        forLabel: 'Untuk Penerimaan',
        midSignLabel: `Dibukukan Tanggal ${formatTanggalId(tx.tanggal)},`,
        rightSignLabel: 'Sumber Bank,',
        rightSignName: tx.penerima || 'Bank Penyalur',
        rightSignSub: 'Rekening Koran Bank',
      };
    case 'ADMIN_BANK':
      return {
        title: 'BUKTI BIAYA ADMIN BANK',
        subtitle: 'Potongan Biaya Administrasi Rekening Bank',
        fromLabel: 'Dibebankan Kepada',
        fromValue: `Rekening BOSP ${schoolName}`,
        forLabel: 'Untuk Pembayaran',
        midSignLabel: `Dibukukan Tanggal ${formatTanggalId(tx.tanggal)},`,
        rightSignLabel: 'Penerima Biaya,',
        rightSignName: tx.penerima || 'Bank Penyalur',
        rightSignSub: 'Rekening Koran Bank',
      };
    case 'SALDO_AWAL':
    default:
      return {
        title: 'BUKTI SALDO AWAL',
        subtitle: `Pencatatan Saldo Awal Kas · ${methodText}`,
        fromLabel: 'Sumber Saldo',
        fromValue: `Pembukuan Tahun Sebelumnya ${schoolName}`,
        forLabel: 'Keterangan',
        midSignLabel: `Ditetapkan Tanggal ${formatTanggalId(tx.tanggal)},`,
        rightSignLabel: 'Mengetahui,',
        rightSignName: school?.komite || '________________________',
        rightSignSub: 'Ketua Komite Sekolah',
      };
  }
}

interface KwitansiSheetProps {
  tx: BkuTransaction;
  school: SchoolProfile | null;
  kotaCetak: string;
  potongPajak: boolean;
  tampilkanMaterai: boolean;
  compact?: boolean;
  sequenceNumber?: number;
}

function KwitansiSheet({
  tx,
  school,
  kotaCetak,
  potongPajak,
  tampilkanMaterai,
  compact = false,
  sequenceNumber,
}: KwitansiSheetProps) {
  const copy = buildReceiptCopy(tx, school);
  const nilaiBruto = getReceiptAmount(tx);
  const nilaiPajak = tx.jenis === 'BELANJA' ? tx.nilaiPajak ?? 0 : 0;
  const nilaiCetak =
    potongPajak && nilaiPajak > 0 ? Math.max(0, nilaiBruto - nilaiPajak) : nilaiBruto;
  const butuhMaterai =
    tampilkanMaterai && tx.jenis === 'BELANJA' && nilaiCetak >= 5_000_000;

  return (
    <div
      className={`print-break-inside-avoid bg-white border-2 border-slate-900 rounded-sm text-slate-900 ${
        compact ? 'p-4 sm:p-5' : 'p-6 sm:p-8'
      }`}
    >
      {/* School Letterhead & Voucher Meta */}
      <div
        className={`flex flex-col sm:flex-row sm:items-start justify-between gap-3 border-b-2 border-slate-900 ${
          compact ? 'pb-2.5 mb-3' : 'pb-4 mb-5'
        }`}
      >
        <div>
          <h2 className={`${compact ? 'text-sm' : 'text-base'} font-bold tracking-tight uppercase`}>
            {school?.namaSekolah || 'Satuan Pendidikan'}
          </h2>
          <p className={`${compact ? 'text-[10px]' : 'text-xs'} text-slate-700 mt-0.5`}>
            {[school?.alamat, school?.kecamatan, school?.kabupaten, school?.provinsi]
              .filter(Boolean)
              .join(', ') || 'Alamat sekolah belum diatur'}
          </p>
          <p className={`${compact ? 'text-[10px]' : 'text-xs'} font-mono text-slate-600 mt-0.5`}>
            NPSN: {school?.npsn || '-'}
            {sequenceNumber ? ` · Kwitansi #${String(sequenceNumber).padStart(3, '0')}` : ''}
          </p>
        </div>

        <div
          className={`${compact ? 'text-[10px] p-2 sm:min-w-[205px]' : 'text-xs p-2.5 sm:min-w-[235px]'} space-y-0.5 border border-slate-400`}
        >
          <div className="flex justify-between gap-3">
            <span className="text-slate-600">Tahun Anggaran</span>
            <span className="font-mono font-semibold">{tx.tahunAnggaran}</span>
          </div>
          <div className="flex justify-between gap-3">
            <span className="text-slate-600">Nomor Bukti</span>
            <span className="font-mono font-semibold">{tx.noBukti}</span>
          </div>
          <div className="flex justify-between gap-3">
            <span className="text-slate-600">Jenis Transaksi</span>
            <span className="font-medium">{JENIS_BKU_LABEL[tx.jenis]}</span>
          </div>
          <div className="flex justify-between gap-3">
            <span className="text-slate-600">Kode Kegiatan</span>
            <span className="font-mono">{tx.kodeKegiatan || '-'}</span>
          </div>
          <div className="flex justify-between gap-3">
            <span className="text-slate-600">Kode Rekening</span>
            <span className="font-mono">{tx.kodeRekening || '-'}</span>
          </div>
          <div className="flex justify-between gap-3">
            <span className="text-slate-600">Sumber Dana</span>
            <span className="font-medium">{SUMBER_DANA_LABEL[tx.sumberDana]}</span>
          </div>
        </div>
      </div>

      {/* Title */}
      <div className={`text-center ${compact ? 'mb-3' : 'mb-6'}`}>
        <h3
          className={`${
            compact ? 'text-base tracking-wider' : 'text-xl tracking-widest'
          } font-bold uppercase underline underline-offset-4`}
        >
          {copy.title}
        </h3>
        <p className={`${compact ? 'text-[10px]' : 'text-xs'} text-slate-600 mt-0.5`}>
          {copy.subtitle}
        </p>
      </div>

      {/* Body Rows */}
      <div className={`${compact ? 'space-y-2 text-xs' : 'space-y-3.5 text-sm'}`}>
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-1 sm:gap-3 items-baseline">
          <span className="sm:col-span-3 text-slate-700 font-medium">{copy.fromLabel}</span>
          <span className="sm:col-span-9 border-b border-dotted border-slate-500 pb-0.5">
            : {copy.fromValue}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-12 gap-1 sm:gap-3 items-start">
          <span className="sm:col-span-3 text-slate-700 font-medium pt-1">Banyaknya Uang</span>
          <div
            className={`sm:col-span-9 bg-slate-50 border border-slate-400 italic font-medium text-slate-900 ${
              compact ? 'px-2.5 py-1.5' : 'px-3 py-2'
            }`}
          >
            {terbilangRupiah(nilaiCetak)}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-12 gap-1 sm:gap-3 items-baseline">
          <span className="sm:col-span-3 text-slate-700 font-medium">{copy.forLabel}</span>
          <span className="sm:col-span-9 border-b border-dotted border-slate-500 pb-0.5 leading-relaxed">
            : {tx.uraian}
            {tx.jenis === 'BELANJA' && tx.penerima ? ` — kepada ${tx.penerima}` : ''}
          </span>
        </div>
      </div>

      {/* Amount Box + Tax Note */}
      <div
        className={`${
          compact ? 'mt-4' : 'mt-7'
        } flex flex-col sm:flex-row sm:items-center justify-between gap-3`}
      >
        <div
          className={`border-2 border-slate-900 bg-slate-50 inline-flex items-baseline gap-2 w-fit ${
            compact ? 'px-3.5 py-1.5' : 'px-5 py-2.5'
          }`}
        >
          <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-600">
            Jumlah Rp
          </span>
          <span
            className={`${compact ? 'text-base' : 'text-xl'} font-bold font-mono tabular-nums text-slate-900`}
          >
            {new Intl.NumberFormat('id-ID').format(Math.round(nilaiCetak))},-
          </span>
        </div>

        {nilaiPajak > 0 && (
          <div
            className={`${compact ? 'text-[10px]' : 'text-xs'} font-mono tabular-nums text-slate-700 space-y-0.5 sm:text-right`}
          >
            <div>Nilai Bruto: {formatRupiah(nilaiBruto)}</div>
            <div>
              Potongan {tx.jenisPajak || 'Pajak'}: {formatRupiah(nilaiPajak)}
            </div>
            <div className="font-semibold text-slate-900">
              Diterima Bersih: {formatRupiah(Math.max(0, nilaiBruto - nilaiPajak))}
            </div>
          </div>
        )}
      </div>

      {/* 3-Column Signatures */}
      <div
        className={`grid grid-cols-1 sm:grid-cols-3 gap-4 ${
          compact ? 'mt-5 pt-2.5 text-[10px]' : 'mt-10 pt-4 text-xs'
        } text-center border-t border-slate-300`}
      >
        <div className={`flex flex-col justify-between ${compact ? 'min-h-[82px]' : 'min-h-[120px]'}`}>
          <p>
            Mengetahui / Setuju Dibayar,
            <br />
            Kepala Sekolah
          </p>
          <div className={compact ? 'pt-7' : 'pt-12'}>
            <p className="font-semibold underline">
              {school?.kepalaSekolah || '________________________'}
            </p>
            <p className="font-mono mt-0.5">NIP. {school?.nipKepalaSekolah || '-'}</p>
          </div>
        </div>

        <div className={`flex flex-col justify-between ${compact ? 'min-h-[82px]' : 'min-h-[120px]'}`}>
          <p>
            {copy.midSignLabel}
            <br />
            Bendahara BOSP
          </p>
          <div className={compact ? 'pt-7' : 'pt-12'}>
            <p className="font-semibold underline">
              {school?.bendahara || '________________________'}
            </p>
            <p className="font-mono mt-0.5">NIP. {school?.nipBendahara || '-'}</p>
          </div>
        </div>

        <div className={`flex flex-col justify-between ${compact ? 'min-h-[82px]' : 'min-h-[120px]'}`}>
          <p>
            {kotaCetak || 'Kota'}, {formatTanggalId(tx.tanggal)}
            <br />
            {copy.rightSignLabel}
          </p>
          <div className={`${compact ? 'pt-2' : 'pt-3'} flex flex-col items-center`}>
            {butuhMaterai ? (
              <div
                className={`border border-dashed border-slate-400 px-2.5 py-1 text-[9px] text-slate-500 ${
                  compact ? 'mb-1.5' : 'mb-3'
                }`}
              >
                Materai Rp 10.000
              </div>
            ) : (
              <div className={compact ? 'h-5' : 'h-9'} />
            )}
            <p className="font-semibold underline">{copy.rightSignName}</p>
            <p className="text-slate-500 mt-0.5">{copy.rightSignSub}</p>
          </div>
        </div>
      </div>
    </div>
  );
}

function matchesScope(jenis: JenisTransaksiBku, scope: ScopeFilter): boolean {
  if (scope === 'SEMUA') return true;
  if (scope === 'BELANJA') return jenis === 'BELANJA';
  if (scope === 'KAS') {
    return (
      jenis === 'SALDO_AWAL' ||
      jenis === 'TERIMA_DANA' ||
      jenis === 'TARIK_TUNAI' ||
      jenis === 'SETOR_TUNAI'
    );
  }
  return (
    jenis === 'PUNGUT_PAJAK' ||
    jenis === 'SETOR_PAJAK' ||
    jenis === 'BUNGA_BANK' ||
    jenis === 'ADMIN_BANK'
  );
}

export function KwitansiView({
  school,
  bku,
  rkasItems,
  initialSelectedId,
  onCreateTx,
}: KwitansiViewProps) {
  const tahun = school?.tahunAnggaran ?? 2026;

  // All BKU transactions sorted chronologically desc (single view) or asc (batch print)
  const allTransactions = useMemo(
    () =>
      [...bku].sort(
        (a, b) => b.tanggal.localeCompare(a.tanggal) || b.noBukti.localeCompare(a.noBukti),
      ),
    [bku],
  );

  const [viewMode, setViewMode] = useState<ViewMode>('SATUAN');
  const [scopeFilter, setScopeFilter] = useState<ScopeFilter>('SEMUA');
  const [search, setSearch] = useState('');
  const [monthFilter, setMonthFilter] = useState<number>(0); // 0 = semua
  const [selectedId, setSelectedId] = useState<string | null>(
    initialSelectedId ?? allTransactions[0]?.id ?? null,
  );
  const [excludedIds, setExcludedIds] = useState<Set<string>>(() => new Set());
  const [printDensity, setPrintDensity] = useState<PrintDensity>('PENUH');

  // Print customization options (non-destructive)
  const [potongPajak, setPotongPajak] = useState(false);
  const [kotaCetak, setKotaCetak] = useState(school?.kabupaten || 'Jakarta');
  const [tampilkanMaterai, setTampilkanMaterai] = useState(true);

  // Quick create kwitansi modal
  const [modalOpen, setModalOpen] = useState(false);
  const [tanggal, setTanggal] = useState(new Date().toISOString().slice(0, 10));
  const [noBukti, setNoBukti] = useState('');
  const [rkasId, setRkasId] = useState('');
  const [uraian, setUraian] = useState('');
  const [penerima, setPenerima] = useState('');
  const [sumberDana, setSumberDana] = useState<SumberDana>('BOS_REGULER');
  const [metode, setMetode] = useState<MetodePembayaran>('TUNAI');
  const [nominal, setNominal] = useState<number>(0);
  const [withTax, setWithTax] = useState(false);
  const [jenisPajak, setJenisPajak] = useState<JenisPajak>('PPN');
  const [tarifPajak, setTarifPajak] = useState<number>(11);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (initialSelectedId) {
      setSelectedId(initialSelectedId);
      setViewMode('SATUAN');
    }
  }, [initialSelectedId]);

  useEffect(() => {
    if (!selectedId && allTransactions.length > 0) {
      setSelectedId(allTransactions[0].id);
    }
  }, [allTransactions, selectedId]);

  useEffect(() => {
    if (school?.kabupaten) setKotaCetak(school.kabupaten);
  }, [school?.kabupaten]);

  const filteredList = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allTransactions.filter((tx) => {
      if (!matchesScope(tx.jenis, scopeFilter)) return false;
      if (monthFilter > 0 && tx.bulan !== monthFilter) return false;
      if (!q) return true;
      return (
        tx.uraian.toLowerCase().includes(q) ||
        tx.noBukti.toLowerCase().includes(q) ||
        (tx.penerima ?? '').toLowerCase().includes(q) ||
        (tx.kodeRekening ?? '').toLowerCase().includes(q) ||
        JENIS_BKU_LABEL[tx.jenis].toLowerCase().includes(q)
      );
    });
  }, [allTransactions, scopeFilter, search, monthFilter]);

  // Batch print list sorted chronologically ascending so printed bundle follows BKU order
  const batchList = useMemo(
    () =>
      [...filteredList]
        .filter((tx) => !excludedIds.has(tx.id))
        .sort((a, b) => a.tanggal.localeCompare(b.tanggal) || a.noBukti.localeCompare(b.noBukti)),
    [filteredList, excludedIds],
  );

  const batchTotal = useMemo(
    () => batchList.reduce((acc, tx) => acc + getReceiptAmount(tx), 0),
    [batchList],
  );

  const activeTx = filteredList.find((tx) => tx.id === selectedId) ?? filteredList[0] ?? null;
  const computedTax = withTax ? Math.round((nominal * tarifPajak) / 100) : 0;

  const toggleBatchItem = (id: string) => {
    setExcludedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleSelectAllBatch = () => {
    const allIncluded = filteredList.every((tx) => !excludedIds.has(tx.id));
    setExcludedIds((prev) => {
      const next = new Set(prev);
      if (allIncluded) {
        filteredList.forEach((tx) => next.add(tx.id));
      } else {
        filteredList.forEach((tx) => next.delete(tx.id));
      }
      return next;
    });
  };

  const openCreateModal = () => {
    const today = new Date().toISOString().slice(0, 10);
    const mStr = today.slice(5, 7);
    const belanjaCount = allTransactions.filter((t) => t.jenis === 'BELANJA').length;
    setTanggal(today);
    setNoBukti(`BPU-${mStr}${String(belanjaCount + 1).padStart(3, '0')}`);
    setRkasId('');
    setUraian('');
    setPenerima('');
    setSumberDana('BOS_REGULER');
    setMetode('TUNAI');
    setNominal(0);
    setWithTax(false);
    setJenisPajak('PPN');
    setTarifPajak(11);
    setFormError(null);
    setModalOpen(true);
  };

  const handleRkasPick = (id: string) => {
    setRkasId(id);
    const found = rkasItems.find((i) => i.id === id);
    if (found) {
      setUraian(found.uraian);
      setSumberDana(found.sumberDana);
      if (nominal === 0 && found.hargaSatuan > 0) setNominal(found.hargaSatuan);
    }
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!noBukti.trim() || uraian.trim().length < 2 || !penerima.trim()) {
      setFormError('Nomor bukti, uraian pembayaran, dan nama penerima wajib diisi.');
      return;
    }
    if (nominal <= 0) {
      setFormError('Nominal kwitansi harus lebih dari Rp 0.');
      return;
    }
    const bulan = Math.min(12, Math.max(1, Number(tanggal.slice(5, 7)) || 1));
    const linked = rkasItems.find((i) => i.id === rkasId);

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
          rkasId: linked?.id ?? '',
          kodeKegiatan: linked?.kodeKegiatan ?? '',
          kodeRekening: linked?.kodeRekening ?? '',
          kategoriBelanja: linked?.kategoriBelanja ?? 'OPERASI',
          penerima: penerima.trim(),
          debit: 0,
          kredit: Math.round(nominal),
          nilaiPajak: computedTax,
          jenisPajak: computedTax > 0 ? jenisPajak : '',
        },
        computedTax > 0
          ? { jenisPajak, tarifPersen: tarifPajak, dpp: nominal, nilaiPajak: computedTax }
          : null,
      );
      if (created?.id) {
        setSelectedId(created.id);
        setScopeFilter('SEMUA');
      }
      setModalOpen(false);
    } catch {
      setFormError('Gagal membuat kwitansi dan mencatat ke BKU.');
    } finally {
      setSaving(false);
    }
  };

  const canPrint = viewMode === 'SEMUA' ? batchList.length > 0 : Boolean(activeTx);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="no-print flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <p className="text-xs text-slate-500 mb-1">
            <span>Penatausahaan</span>
            <span className="mx-1.5" aria-hidden="true">·</span>
            <span>Bukti Pembayaran & Penerimaan Otomatis</span>
            <span className="mx-1.5" aria-hidden="true">·</span>
            <span>{allTransactions.length} transaksi tercatat</span>
          </p>
          <h1 className="text-2xl font-semibold text-slate-900 tracking-tight">
            Kwitansi Otomatis Seluruh Transaksi
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-300 bg-white text-slate-800 text-sm font-medium hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Buat Kwitansi</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            disabled={!canPrint}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#0F2942] text-white text-sm font-medium hover:bg-[#173B5E] disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Printer className="w-4 h-4" />
            <span>
              {viewMode === 'SEMUA'
                ? `Cetak Semua (${batchList.length})`
                : 'Cetak Kwitansi'}
            </span>
          </button>
        </div>
      </div>

      {/* Mode Switch + Shared Print & Filter Toolbar */}
      <div className="no-print bg-white border border-slate-200 rounded-xl p-4 space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          {/* Segmented Mode */}
          <div className="inline-flex rounded-lg border border-slate-200 p-0.5 bg-slate-50 w-fit">
            <button
              type="button"
              onClick={() => setViewMode('SATUAN')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                viewMode === 'SATUAN'
                  ? 'bg-white text-[#0F2942] border border-slate-200'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <span>Satuan</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('SEMUA')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                viewMode === 'SEMUA'
                  ? 'bg-white text-[#0F2942] border border-slate-200'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>Semua Otomatis ({filteredList.length})</span>
            </button>
          </div>

          {/* Filters */}
          <div className="flex flex-wrap items-center gap-2.5 text-xs">
            <select
              value={scopeFilter}
              onChange={(e) => setScopeFilter(e.target.value as ScopeFilter)}
              aria-label="Filter jenis transaksi kwitansi"
              className="px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-slate-700"
            >
              <option value="SEMUA">Semua Transaksi</option>
              <option value="BELANJA">Khusus Belanja</option>
              <option value="KAS">Penerimaan & Pergeseran Kas</option>
              <option value="PAJAK_BANK">Pajak & Bank</option>
            </select>
            <select
              value={monthFilter}
              onChange={(e) => setMonthFilter(Number(e.target.value))}
              aria-label="Filter bulan kwitansi"
              className="px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-slate-700"
            >
              <option value={0}>Semua Bulan</option>
              {NAMA_BULAN.map((nama, idx) => (
                <option key={nama} value={idx + 1}>
                  {nama}
                </option>
              ))}
            </select>
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari no. bukti, uraian..."
                className="w-48 pl-8 pr-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:outline-none focus:border-[#0F2942]"
              />
            </div>
          </div>
        </div>

        {/* Print Customization Row */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-100 text-xs">
          <div className="flex flex-wrap items-center gap-4">
            <label className="inline-flex items-center gap-2 text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={tampilkanMaterai}
                onChange={(e) => setTampilkanMaterai(e.target.checked)}
                className="rounded border-slate-300"
              />
              <span>Ruang materai belanja (≥ Rp 5 Jt)</span>
            </label>
            <label className="inline-flex items-center gap-2 text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={potongPajak}
                onChange={(e) => setPotongPajak(e.target.checked)}
                className="rounded border-slate-300"
              />
              <span>Tampilkan nilai bersih setelah pajak</span>
            </label>
            {viewMode === 'SEMUA' && (
              <div className="inline-flex items-center gap-2">
                <span className="text-slate-500">Tata letak cetak:</span>
                <select
                  value={printDensity}
                  onChange={(e) => setPrintDensity(e.target.value as PrintDensity)}
                  className="px-2 py-1 border border-slate-200 rounded-md bg-white text-slate-800"
                >
                  <option value="PENUH">1 kwitansi / halaman</option>
                  <option value="RINGKAS">2 kwitansi / halaman (hemat kertas)</option>
                </select>
              </div>
            )}
          </div>
          <div className="flex items-center gap-2">
            <span className="text-slate-500">Kota cetak:</span>
            <input
              type="text"
              value={kotaCetak}
              onChange={(e) => setKotaCetak(e.target.value)}
              className="w-32 px-2 py-1 border border-slate-200 rounded-md text-xs text-slate-800"
            />
          </div>
        </div>
      </div>

      {/* Mode 1: Single receipt workspace */}
      {viewMode === 'SATUAN' ? (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          {/* Left: Transaction selector list */}
          <div className="no-print xl:col-span-4 bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-4 py-2.5 border-b border-slate-200 bg-slate-50/70 flex items-center justify-between text-xs text-slate-600">
              <span className="font-medium text-slate-800">Daftar Transaksi BKU</span>
              <span className="font-mono tabular-nums">{filteredList.length} item</span>
            </div>

            <div className="max-h-[580px] overflow-y-auto divide-y divide-slate-100">
              {filteredList.length === 0 ? (
                <div className="p-6 text-center text-xs text-slate-500">
                  Belum ada transaksi yang cocok. Klik <strong>Buat Kwitansi</strong> atau catat transaksi melalui menu BKU.
                </div>
              ) : (
                filteredList.map((tx) => {
                  const selected = activeTx?.id === tx.id;
                  const amount = getReceiptAmount(tx);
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
                          {JENIS_BKU_LABEL[tx.jenis]}
                          {tx.penerima ? ` · ${tx.penerima}` : ''}
                        </span>
                        <span className="text-xs font-mono tabular-nums font-semibold text-slate-900 whitespace-nowrap">
                          {formatRupiah(amount)}
                        </span>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          {/* Right: Single Printable Kwitansi */}
          <div className="xl:col-span-8">
            {!activeTx ? (
              <div className="bg-white border border-slate-200 rounded-xl p-12 text-center space-y-3">
                <p className="text-sm font-medium text-slate-900">Belum ada transaksi dipilih</p>
                <p className="text-xs text-slate-500">
                  Catat transaksi melalui menu BKU atau klik Buat Kwitansi untuk menampilkan bukti pembayaran otomatis.
                </p>
                <button
                  type="button"
                  onClick={openCreateModal}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#0F2942] text-white text-xs font-medium hover:bg-[#173B5E] cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Buat Kwitansi Pertama
                </button>
              </div>
            ) : (
              <div className="print-area">
                <KwitansiSheet
                  tx={activeTx}
                  school={school}
                  kotaCetak={kotaCetak}
                  potongPajak={potongPajak}
                  tampilkanMaterai={tampilkanMaterai}
                />
              </div>
            )}
          </div>
        </div>
      ) : (
        /* Mode 2: Automatic batch of ALL transactions ready to print/save PDF */
        <div className="space-y-4">
          {/* Batch selection summary bar */}
          <div className="no-print bg-white border border-slate-200 rounded-xl p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="text-xs text-slate-600">
                <span className="font-semibold text-slate-900">
                  {batchList.length} dari {filteredList.length} kwitansi dipilih
                </span>
                <span className="mx-1.5" aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">
                  Total nilai: {formatRupiah(batchTotal)}
                </span>
                <span className="mx-1.5" aria-hidden="true">·</span>
                <span>Klik <strong>Cetak Semua</strong> lalu pilih Save as PDF untuk menyimpan seluruh kwitansi.</span>
              </div>
              {filteredList.length > 0 && (
                <button
                  type="button"
                  onClick={toggleSelectAllBatch}
                  className="text-xs font-medium text-[#0F2942] hover:underline cursor-pointer whitespace-nowrap shrink-0"
                >
                  {filteredList.every((tx) => !excludedIds.has(tx.id))
                    ? 'Kosongkan Pilihan'
                    : 'Pilih Semua'}
                </button>
              )}
            </div>

            {filteredList.length > 0 && (
              <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-100 max-h-36 overflow-y-auto">
                {filteredList.map((tx) => {
                  const included = !excludedIds.has(tx.id);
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
                        onChange={() => toggleBatchItem(tx.id)}
                        className="rounded border-slate-300"
                      />
                      <span className="font-mono font-medium">{tx.noBukti}</span>
                      <span className="truncate max-w-[140px]">{JENIS_BKU_LABEL[tx.jenis]}</span>
                    </label>
                  );
                })}
              </div>
            )}
          </div>

          {/* Printable Batch Area */}
          {batchList.length === 0 ? (
            <div className="no-print bg-white border border-slate-200 rounded-xl p-12 text-center space-y-2">
              <p className="text-sm font-medium text-slate-900">Tidak ada kwitansi untuk dicetak</p>
              <p className="text-xs text-slate-500">
                Ubah filter bulan/jenis transaksi di atas atau centang kembali transaksi yang ingin dicetak.
              </p>
            </div>
          ) : (
            <div className="print-area space-y-6">
              {batchList.map((tx, idx) => {
                const shouldBreak =
                  printDensity === 'PENUH' ? true : (idx + 1) % 2 === 0;
                return (
                  <div
                    key={tx.id}
                    className={
                      shouldBreak && idx < batchList.length - 1 ? 'print-page-break' : ''
                    }
                  >
                    <KwitansiSheet
                      tx={tx}
                      school={school}
                      kotaCetak={kotaCetak}
                      potongPajak={potongPajak}
                      tampilkanMaterai={tampilkanMaterai}
                      compact={printDensity === 'RINGKAS'}
                      sequenceNumber={idx + 1}
                    />
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Quick Create Kwitansi Modal (records directly to BKU Belanja) */}
      {modalOpen && (
        <div className="no-print fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-[1px] flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white border border-slate-200 rounded-xl w-full max-w-2xl max-h-[92vh] flex flex-col">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
              <div>
                <h2 className="text-lg font-semibold text-slate-900">Buat Kwitansi Pembayaran Baru</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Transaksi otomatis tercatat pada Buku Kas Umum (BKU) sebagai Belanja.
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

            <form onSubmit={handleCreateSubmit} className="overflow-y-auto p-6 space-y-4">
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
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:border-[#0F2942]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    Nomor Bukti Kwitansi
                  </label>
                  <input
                    type="text"
                    required
                    value={noBukti}
                    onChange={(e) => setNoBukti(e.target.value)}
                    placeholder="BPU-001"
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:border-[#0F2942]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Tautkan ke Rincian RKAS (Opsional)
                </label>
                <select
                  value={rkasId}
                  onChange={(e) => handleRkasPick(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-[#0F2942]"
                >
                  <option value="">-- Pilih rincian kegiatan RKAS --</option>
                  {rkasItems.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.kodeKegiatan} · {item.uraian} ({formatRupiah(item.totalAnggaran)})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Untuk Pembayaran (Uraian)
                </label>
                <input
                  type="text"
                  required
                  value={uraian}
                  onChange={(e) => setUraian(e.target.value)}
                  placeholder="Contoh: Pembelian kertas HVS A4 dan perlengkapan ATK"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0F2942]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    Dibayarkan Kepada (Penerima / Toko)
                  </label>
                  <input
                    type="text"
                    required
                    value={penerima}
                    onChange={(e) => setPenerima(e.target.value)}
                    placeholder="Contoh: CV Mitra Edukasi Nusantara"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0F2942]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    Nominal (Rp)
                  </label>
                  <input
                    type="number"
                    min={0}
                    required
                    value={nominal}
                    onChange={(e) => setNominal(Number(e.target.value))}
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg focus:outline-none focus:border-[#0F2942]"
                  />
                  {nominal > 0 && (
                    <p className="text-[11px] text-slate-500 mt-1 italic">
                      {terbilangRupiah(nominal)}
                    </p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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
                    <option value="TUNAI">Tunai (Kas Bendahara)</option>
                    <option value="BANK">Non-Tunai (Bank / Transfer)</option>
                  </select>
                </div>
              </div>

              <div className="border-t border-slate-200 pt-3 space-y-3">
                <label className="inline-flex items-center gap-2 text-sm font-medium text-slate-800 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={withTax}
                    onChange={(e) => setWithTax(e.target.checked)}
                    className="rounded border-slate-300"
                  />
                  <span>Sertakan rincian pajak (PPN / PPh)</span>
                </label>

                {withTax && (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-slate-50 border border-slate-200 rounded-lg p-3">
                    <div>
                      <label className="block text-xs text-slate-600 mb-1">Jenis Pajak</label>
                      <select
                        value={jenisPajak}
                        onChange={(e) => {
                          const jp = e.target.value as JenisPajak;
                          setJenisPajak(jp);
                          const opt = PAJAK_OPTIONS.find((p) => p.value === jp);
                          if (opt) setTarifPajak(opt.tarifDefault);
                        }}
                        className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md"
                      >
                        {PAJAK_OPTIONS.map((p) => (
                          <option key={p.value} value={p.value}>
                            {p.label}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs text-slate-600 mb-1">Tarif (%)</label>
                      <input
                        type="number"
                        min={0}
                        max={100}
                        step="0.1"
                        value={tarifPajak}
                        onChange={(e) => setTarifPajak(Number(e.target.value))}
                        className="w-full px-2.5 py-1.5 text-xs font-mono tabular-nums bg-white border border-slate-300 rounded-md"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-slate-600 mb-1">Nilai Pajak</label>
                      <div className="px-2.5 py-1.5 text-xs font-mono tabular-nums font-semibold text-slate-900">
                        {formatRupiah(computedTax)}
                      </div>
                    </div>
                  </div>
                )}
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
                  {saving ? 'Menyimpan...' : 'Simpan & Lihat Kwitansi'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

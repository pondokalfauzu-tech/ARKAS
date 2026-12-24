import { useMemo, useState } from 'react';
import { FileUp, Lock, LockOpen, Plus, Printer, Trash2, Users, X } from 'lucide-react';
import { BkuPdfImportModal } from './BkuPdfImportModal';
import { isHonorTransaction } from './BuktiHonorView';
import {
  formatRupiah,
  formatTanggalId,
  JENIS_BKU_LABEL,
  NAMA_BULAN,
  NAMA_BULAN_SINGKAT,
  PAJAK_OPTIONS,
  SUMBER_DANA_LABEL,
  SUMBER_DANA_OPTIONS,
} from '../data/arkasCatalog';
import type { BkuRowWithBalance } from '../lib/ledger';
import type {
  BkuTransaction,
  JenisPajak,
  JenisTransaksiBku,
  MetodePembayaran,
  MonthlyPeriod,
  RkasItem,
  SchoolProfile,
  SumberDana,
  TaxEntry,
} from '../types/arkas';

interface BkuViewProps {
  school: SchoolProfile | null;
  rkasItems: RkasItem[];
  rowsWithBalance: BkuRowWithBalance[];
  pajakEntries: TaxEntry[];
  periods: MonthlyPeriod[];
  onCreateTx: (
    tx: Omit<BkuTransaction, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>,
    taxPayload?: {
      jenisPajak: JenisPajak;
      tarifPersen: number;
      dpp: number;
      nilaiPajak: number;
    } | null,
  ) => Promise<void>;
  onDeleteTx: (txId: string, linkedTaxIds: string[]) => Promise<void>;
  onClosePeriod: (
    period: Omit<MonthlyPeriod, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>,
    existsAlready: boolean,
  ) => Promise<void>;
  onReopenPeriod: (period: MonthlyPeriod, catatan: string) => Promise<void>;
  onOpenKwitansi?: (txId: string) => void;
  onOpenHonor?: (txId: string) => void;
  onImportBatch?: (
    txs: Omit<BkuTransaction, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>[],
  ) => Promise<void>;
}

const TX_TYPES: { value: JenisTransaksiBku; label: string }[] = [
  { value: 'BELANJA', label: 'Belanja / Pembayaran' },
  { value: 'TERIMA_DANA', label: 'Penerimaan Dana BOSP' },
  { value: 'TARIK_TUNAI', label: 'Tarik Tunai (Bank ke Kas)' },
  { value: 'SETOR_TUNAI', label: 'Setor Tunai (Kas ke Bank)' },
  { value: 'SALDO_AWAL', label: 'Saldo Awal Tahun' },
  { value: 'BUNGA_BANK', label: 'Bunga Bank / Jasa Giro' },
  { value: 'ADMIN_BANK', label: 'Biaya Administrasi Bank' },
];

export function BkuView({
  school,
  rkasItems,
  rowsWithBalance,
  pajakEntries,
  periods,
  onCreateTx,
  onDeleteTx,
  onClosePeriod,
  onReopenPeriod,
  onOpenKwitansi,
  onOpenHonor,
  onImportBatch,
}: BkuViewProps) {
  const tahun = school?.tahunAnggaran ?? 2026;
  const [selectedMonth, setSelectedMonth] = useState<number>(() => {
    const active = periods.find((p) => p.status === 'AKTIF');
    if (active) return active.bulan;
    const closed = periods.filter((p) => p.status === 'TUTUP').map((p) => p.bulan);
    return closed.length > 0 ? Math.min(12, Math.max(...closed) + 1) : 1;
  });

  const [txModalOpen, setTxModalOpen] = useState(false);
  const [closeModalOpen, setCloseModalOpen] = useState(false);
  const [pdfImportOpen, setPdfImportOpen] = useState(false);

  // Transaction form state
  const [jenis, setJenis] = useState<JenisTransaksiBku>('BELANJA');
  const [tanggal, setTanggal] = useState(`${tahun}-01-15`);
  const [noBukti, setNoBukti] = useState('');
  const [uraian, setUraian] = useState('');
  const [sumberDana, setSumberDana] = useState<SumberDana>('BOS_REGULER');
  const [metode, setMetode] = useState<MetodePembayaran>('BANK');
  const [rkasId, setRkasId] = useState('');
  const [penerima, setPenerima] = useState('');
  const [nominal, setNominal] = useState<number>(0);
  const [withTax, setWithTax] = useState(false);
  const [jenisPajak, setJenisPajak] = useState<JenisPajak>('PPN');
  const [tarifPajak, setTarifPajak] = useState<number>(11);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Close BKU modal state
  const [kasFisik, setKasFisik] = useState<number>(0);
  const [catatanTutup, setCatatanTutup] = useState('');

  const periodMap = useMemo(() => new Map(periods.map((p) => [p.bulan, p])), [periods]);
  const currentPeriod = periodMap.get(selectedMonth);
  const isClosed = currentPeriod?.status === 'TUTUP';

  const monthRows = useMemo(
    () => rowsWithBalance.filter((r) => r.bulan === selectedMonth),
    [rowsWithBalance, selectedMonth],
  );

  const endOfMonthBalances = useMemo(() => {
    const upToMonth = rowsWithBalance.filter((r) => r.bulan <= selectedMonth);
    if (upToMonth.length === 0) return { bank: 0, tunai: 0, total: 0 };
    const last = upToMonth[upToMonth.length - 1];
    return { bank: last.saldoBank, tunai: last.saldoTunai, total: last.saldoTotal };
  }, [rowsWithBalance, selectedMonth]);

  const monthDebit = monthRows.reduce(
    (s, r) => s + (r.jenis === 'TARIK_TUNAI' || r.jenis === 'SETOR_TUNAI' ? 0 : r.debit),
    0,
  );
  const monthKredit = monthRows.reduce(
    (s, r) => s + (r.jenis === 'TARIK_TUNAI' || r.jenis === 'SETOR_TUNAI' ? 0 : r.kredit),
    0,
  );

  const computedTax = withTax && jenis === 'BELANJA' ? Math.round((nominal * tarifPajak) / 100) : 0;

  const openTxModal = (presetJenis: JenisTransaksiBku = 'BELANJA') => {
    const mStr = String(selectedMonth).padStart(2, '0');
    const prefix = presetJenis === 'BELANJA' ? 'BPU' : 'BKU';
    const nextNum = String(monthRows.length + 1).padStart(3, '0');
    setJenis(presetJenis);
    setTanggal(`${tahun}-${mStr}-15`);
    setNoBukti(`${prefix}-${mStr}${nextNum}`);
    setUraian('');
    setSumberDana('BOS_REGULER');
    setMetode(presetJenis === 'TERIMA_DANA' || presetJenis === 'BUNGA_BANK' || presetJenis === 'ADMIN_BANK' ? 'BANK' : 'TUNAI');
    setRkasId('');
    setPenerima('');
    setNominal(0);
    setWithTax(false);
    setJenisPajak('PPN');
    setTarifPajak(11);
    setFormError(null);
    setTxModalOpen(true);
  };

  const handleRkasSelect = (id: string) => {
    setRkasId(id);
    const found = rkasItems.find((i) => i.id === id);
    if (found) {
      setUraian(found.uraian);
      setSumberDana(found.sumberDana);
      const plannedThisMonth = found.alokasiBulan?.[selectedMonth - 1] ?? 0;
      if (plannedThisMonth > 0) setNominal(plannedThisMonth);
    }
  };

  const handleSubmitTx = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!noBukti.trim() || uraian.trim().length < 2) {
      setFormError('Nomor bukti dan uraian wajib diisi.');
      return;
    }
    if (nominal <= 0) {
      setFormError('Nominal transaksi harus lebih dari Rp 0.');
      return;
    }

    const linkedRkas = rkasItems.find((i) => i.id === rkasId);
    const isDebitType =
      jenis === 'SALDO_AWAL' ||
      jenis === 'TERIMA_DANA' ||
      jenis === 'BUNGA_BANK' ||
      jenis === 'PUNGUT_PAJAK';
    const isShift = jenis === 'TARIK_TUNAI' || jenis === 'SETOR_TUNAI';

    setSaving(true);
    try {
      await onCreateTx(
        {
          tahunAnggaran: tahun,
          bulan: selectedMonth,
          tanggal,
          noBukti: noBukti.trim(),
          jenis,
          uraian: uraian.trim(),
          sumberDana,
          metode: isShift ? (jenis === 'TARIK_TUNAI' ? 'TUNAI' : 'BANK') : metode,
          rkasId: linkedRkas?.id ?? '',
          kodeKegiatan: linkedRkas?.kodeKegiatan ?? '',
          kodeRekening: linkedRkas?.kodeRekening ?? '',
          kategoriBelanja:
            jenis === 'BELANJA' ? linkedRkas?.kategoriBelanja ?? 'OPERASI' : 'NON_BELANJA',
          penerima: penerima.trim(),
          debit: isShift ? nominal : isDebitType ? nominal : 0,
          kredit: isShift ? nominal : isDebitType ? 0 : nominal,
          nilaiPajak: computedTax,
          jenisPajak: computedTax > 0 ? jenisPajak : '',
        },
        computedTax > 0
          ? {
              jenisPajak,
              tarifPersen: tarifPajak,
              dpp: nominal,
              nilaiPajak: computedTax,
            }
          : null,
      );
      setTxModalOpen(false);
    } catch {
      setFormError('Gagal menyimpan transaksi BKU.');
    } finally {
      setSaving(false);
    }
  };

  const openCloseModal = () => {
    setKasFisik(Math.max(0, endOfMonthBalances.tunai));
    setCatatanTutup(currentPeriod?.catatan ?? '');
    setCloseModalOpen(true);
  };

  const handleConfirmClose = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const selisih = kasFisik - endOfMonthBalances.tunai;
      await onClosePeriod(
        {
          tahunAnggaran: tahun,
          bulan: selectedMonth,
          status: 'TUTUP',
          saldoAkhirBank: endOfMonthBalances.bank,
          saldoAkhirTunai: endOfMonthBalances.tunai,
          kasOpnameFisik: kasFisik,
          selisih,
          catatan: catatanTutup.trim() || `Penutupan BKU ${NAMA_BULAN[selectedMonth - 1]} ${tahun}`,
          closedAt: new Date().toISOString().slice(0, 10),
        },
        Boolean(currentPeriod),
      );
      setCloseModalOpen(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <p className="text-xs text-slate-500 mb-1">
            <span>Penatausahaan</span>
            <span className="mx-1.5" aria-hidden="true">·</span>
            <span>Buku Kas Umum {NAMA_BULAN[selectedMonth - 1]} {tahun}</span>
            <span className="mx-1.5" aria-hidden="true">·</span>
            <span className={isClosed ? 'text-slate-700 font-medium' : 'text-emerald-700 font-medium'}>
              {isClosed ? 'BKU Ditutup' : 'BKU Aktif'}
            </span>
          </p>
          <h1 className="text-2xl font-semibold text-slate-900 tracking-tight">
            Buku Kas Umum (BKU)
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {isClosed && currentPeriod ? (
            <button
              type="button"
              onClick={() => onReopenPeriod(currentPeriod, 'Dibuka kembali untuk perbaikan pencatatan')}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-300 bg-white text-slate-700 text-sm font-medium hover:bg-slate-50 cursor-pointer whitespace-nowrap shrink-0"
            >
              <LockOpen className="w-4 h-4" />
              <span>Buka Kembali Bulan</span>
            </button>
          ) : (
            <>
              {onImportBatch && (
                <button
                  type="button"
                  onClick={() => setPdfImportOpen(true)}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-300 bg-white text-slate-700 text-sm font-medium hover:bg-slate-50 cursor-pointer whitespace-nowrap shrink-0"
                >
                  <FileUp className="w-4 h-4" />
                  <span>Impor PDF</span>
                </button>
              )}
              <button
                type="button"
                onClick={openCloseModal}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-300 bg-white text-slate-700 text-sm font-medium hover:bg-slate-50 cursor-pointer whitespace-nowrap shrink-0"
              >
                <Lock className="w-4 h-4" />
                <span>Tutup BKU</span>
              </button>
              <button
                type="button"
                onClick={() => openTxModal('BELANJA')}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#0F2942] text-white text-sm font-medium hover:bg-[#173B5E] cursor-pointer whitespace-nowrap shrink-0"
              >
                <Plus className="w-4 h-4" />
                <span>Catat Transaksi</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* 12-month selector strip */}
      <div className="grid grid-cols-4 sm:grid-cols-6 lg:grid-cols-12 gap-1.5">
        {NAMA_BULAN_SINGKAT.map((label, idx) => {
          const m = idx + 1;
          const p = periodMap.get(m);
          const count = rowsWithBalance.filter((r) => r.bulan === m).length;
          const active = selectedMonth === m;
          const closed = p?.status === 'TUTUP';
          return (
            <button
              key={label}
              type="button"
              onClick={() => setSelectedMonth(m)}
              className={`px-2 py-2.5 rounded-lg border text-center transition-colors cursor-pointer ${
                active
                  ? 'bg-[#0F2942] border-[#0F2942] text-white'
                  : closed
                  ? 'bg-slate-100 border-slate-200 text-slate-700 hover:bg-slate-200/70'
                  : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              <div className="text-xs font-semibold">{label}</div>
              <div
                className={`text-[10px] mt-0.5 ${
                  active ? 'text-slate-200' : closed ? 'text-slate-500' : 'text-slate-400'
                }`}
              >
                {closed ? 'Tutup' : count > 0 ? `${count} tx` : 'Kosong'}
              </div>
            </button>
          );
        })}
      </div>

      {/* Balances strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 bg-white border border-slate-200 rounded-xl p-4">
        <div>
          <p className="text-xs text-slate-500">Penerimaan Bulan Ini</p>
          <p className="text-base font-semibold font-mono tabular-nums text-emerald-700 mt-0.5">
            {formatRupiah(monthDebit)}
          </p>
        </div>
        <div>
          <p className="text-xs text-slate-500">Pengeluaran Bulan Ini</p>
          <p className="text-base font-semibold font-mono tabular-nums text-slate-900 mt-0.5">
            {formatRupiah(monthKredit)}
          </p>
        </div>
        <div>
          <p className="text-xs text-slate-500">Saldo Akhir Bank</p>
          <p className="text-base font-semibold font-mono tabular-nums text-slate-900 mt-0.5">
            {formatRupiah(endOfMonthBalances.bank)}
          </p>
        </div>
        <div>
          <p className="text-xs text-slate-500">Saldo Akhir Kas Tunai</p>
          <p className="text-base font-semibold font-mono tabular-nums text-slate-900 mt-0.5">
            {formatRupiah(endOfMonthBalances.tunai)}
          </p>
        </div>
      </div>

      {/* Ledger Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {monthRows.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <p className="text-sm font-medium text-slate-800 mb-1">
              Belum ada transaksi pada {NAMA_BULAN[selectedMonth - 1]} {tahun}
            </p>
            <p className="text-xs text-slate-500 mb-4">
              Catat penerimaan dana, tarik tunai, atau realisasi pembelanjaan untuk bulan ini.
            </p>
            {!isClosed && (
              <div className="flex flex-wrap items-center justify-center gap-2">
                {onImportBatch && (
                  <button
                    type="button"
                    onClick={() => setPdfImportOpen(true)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-slate-300 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    <FileUp className="w-3.5 h-3.5" />
                    <span>Impor dari PDF</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => openTxModal('TERIMA_DANA')}
                  className="px-4 py-2 rounded-lg border border-slate-300 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Catat Penerimaan Dana
                </button>
                <button
                  type="button"
                  onClick={() => openTxModal('BELANJA')}
                  className="px-4 py-2 rounded-lg bg-[#0F2942] text-white text-xs font-medium hover:bg-[#173B5E] cursor-pointer"
                >
                  Catat Belanja
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-left text-xs font-medium text-slate-500">
                  <th className="py-3 px-4 whitespace-nowrap">Tanggal</th>
                  <th className="py-3 px-4 whitespace-nowrap">No. Bukti</th>
                  <th className="py-3 px-4">Uraian & Keterangan</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">Penerimaan</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">Pengeluaran</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">Saldo</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {monthRows.map((tx) => {
                  const linkedTaxes = pajakEntries.filter((p) => p.bkuId === tx.id).map((p) => p.id);
                  return (
                    <tr key={tx.id} className="hover:bg-slate-50/70 align-top">
                      <td className="py-3 px-4 text-xs font-mono tabular-nums text-slate-600 whitespace-nowrap">
                        {formatTanggalId(tx.tanggal)}
                      </td>
                      <td className="py-3 px-4 text-xs font-mono text-slate-700 whitespace-nowrap">
                        {tx.noBukti}
                      </td>
                      <td className="py-3 px-4 min-w-[240px]">
                        <div className="text-slate-900 font-medium">{tx.uraian}</div>
                        <div className="text-xs text-slate-500 mt-0.5">
                          {JENIS_BKU_LABEL[tx.jenis]} · {SUMBER_DANA_LABEL[tx.sumberDana]} ·{' '}
                          {tx.metode === 'BANK' ? 'Bank' : 'Tunai'}
                          {tx.penerima ? ` · ${tx.penerima}` : ''}
                          {tx.nilaiPajak > 0
                            ? ` · Pajak ${tx.jenisPajak || ''} ${formatRupiah(tx.nilaiPajak)}`
                            : ''}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-emerald-700 whitespace-nowrap">
                        {tx.debit > 0 ? formatRupiah(tx.debit) : '-'}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-900 whitespace-nowrap">
                        {tx.kredit > 0 ? formatRupiah(tx.kredit) : '-'}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums font-medium text-slate-900 whitespace-nowrap">
                        {formatRupiah(tx.saldoTotal)}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          {isHonorTransaction(tx) && onOpenHonor && (
                            <button
                              type="button"
                              onClick={() => onOpenHonor(tx.id)}
                              title="Lihat / cetak daftar pembayaran honor"
                              className="p-1.5 rounded-md text-slate-500 hover:text-[#0F2942] hover:bg-slate-100 cursor-pointer"
                            >
                              <Users className="w-4 h-4" />
                            </button>
                          )}
                          {tx.jenis === 'BELANJA' && onOpenKwitansi && (
                            <button
                              type="button"
                              onClick={() => onOpenKwitansi(tx.id)}
                              title="Lihat / cetak kwitansi"
                              className="p-1.5 rounded-md text-slate-500 hover:text-[#0F2942] hover:bg-slate-100 cursor-pointer"
                            >
                              <Printer className="w-4 h-4" />
                            </button>
                          )}
                          {!isClosed && (
                            <button
                              type="button"
                              onClick={() => onDeleteTx(tx.id, linkedTaxes)}
                              title="Hapus transaksi"
                              className="p-1.5 rounded-md text-slate-400 hover:text-red-600 hover:bg-red-50 cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add Transaction Modal */}
      {txModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-[1px] flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white border border-slate-200 rounded-xl w-full max-w-2xl max-h-[92vh] flex flex-col">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
              <h2 className="text-lg font-semibold text-slate-900">
                Catat Transaksi BKU — {NAMA_BULAN[selectedMonth - 1]} {tahun}
              </h2>
              <button
                type="button"
                onClick={() => setTxModalOpen(false)}
                className="p-1.5 rounded-md text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitTx} className="overflow-y-auto p-6 space-y-4">
              {formError && (
                <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
                  {formError}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    Jenis Transaksi
                  </label>
                  <select
                    value={jenis}
                    onChange={(e) => setJenis(e.target.value as JenisTransaksiBku)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-[#0F2942]"
                  >
                    {TX_TYPES.map((t) => (
                      <option key={t.value} value={t.value}>
                        {t.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    Tanggal Transaksi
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
                    Nomor Bukti
                  </label>
                  <input
                    type="text"
                    required
                    value={noBukti}
                    onChange={(e) => setNoBukti(e.target.value)}
                    placeholder="BPU-001 / BNU-001"
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:border-[#0F2942]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    Sumber Dana
                  </label>
                  <select
                    value={sumberDana}
                    onChange={(e) => setSumberDana(e.target.value as SumberDana)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-[#0F2942]"
                  >
                    {SUMBER_DANA_OPTIONS.map((o) => (
                      <option key={o.value} value={o.value}>
                        {o.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {jenis === 'BELANJA' && (
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    Tautkan ke Rincian RKAS (Disarankan)
                  </label>
                  <select
                    value={rkasId}
                    onChange={(e) => handleRkasSelect(e.target.value)}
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
              )}

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Uraian Transaksi
                </label>
                <input
                  type="text"
                  required
                  value={uraian}
                  onChange={(e) => setUraian(e.target.value)}
                  placeholder="Contoh: Pembelian alat tulis kantor semester genap"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0F2942]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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
                </div>

                {jenis !== 'TARIK_TUNAI' && jenis !== 'SETOR_TUNAI' && (
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1.5">
                      Metode Pembayaran
                    </label>
                    <select
                      value={metode}
                      onChange={(e) => setMetode(e.target.value as MetodePembayaran)}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-[#0F2942]"
                    >
                      <option value="BANK">Non-Tunai (Bank / Transfer)</option>
                      <option value="TUNAI">Tunai (Kas Bendahara)</option>
                    </select>
                  </div>
                )}
              </div>

              {jenis === 'BELANJA' && (
                <>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1.5">
                      Nama Penyedia / Toko / Penerima
                    </label>
                    <input
                      type="text"
                      value={penerima}
                      onChange={(e) => setPenerima(e.target.value)}
                      placeholder="Contoh: CV Mitra Edukasi Nusantara"
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0F2942]"
                    />
                  </div>

                  <div className="border-t border-slate-200 pt-4 space-y-3">
                    <label className="inline-flex items-center gap-2 text-sm font-medium text-slate-800 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={withTax}
                        onChange={(e) => setWithTax(e.target.checked)}
                        className="rounded border-slate-300"
                      />
                      <span>Catat kewajiban pajak pada Buku Pembantu Pajak</span>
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
                </>
              )}

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setTxModalOpen(false)}
                  className="px-4 py-2 text-sm font-medium text-slate-700 border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 text-sm font-medium text-white bg-[#0F2942] rounded-lg hover:bg-[#173B5E] disabled:opacity-60 cursor-pointer"
                >
                  {saving ? 'Menyimpan...' : 'Simpan Transaksi'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Close Period Modal (Kas Opname) */}
      {closeModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-[1px] flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-xl w-full max-w-md">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
              <h2 className="text-base font-semibold text-slate-900">
                Tutup BKU {NAMA_BULAN[selectedMonth - 1]} {tahun}
              </h2>
              <button
                type="button"
                onClick={() => setCloseModalOpen(false)}
                className="p-1.5 rounded-md text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleConfirmClose} className="p-6 space-y-4">
              <div className="space-y-2 text-sm border-b border-slate-200 pb-4">
                <div className="flex justify-between">
                  <span className="text-slate-600">Saldo Akhir Bank (Sistem)</span>
                  <span className="font-mono tabular-nums font-medium">
                    {formatRupiah(endOfMonthBalances.bank)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">Saldo Akhir Kas Tunai (Sistem)</span>
                  <span className="font-mono tabular-nums font-medium">
                    {formatRupiah(endOfMonthBalances.tunai)}
                  </span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Hasil Pemeriksaan Kas Tunai Fisik (Rp)
                </label>
                <input
                  type="number"
                  min={0}
                  required
                  value={kasFisik}
                  onChange={(e) => setKasFisik(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg focus:outline-none focus:border-[#0F2942]"
                />
                <p
                  className={`text-xs mt-1.5 font-mono tabular-nums ${
                    kasFisik - endOfMonthBalances.tunai === 0 ? 'text-emerald-700' : 'text-red-700'
                  }`}
                >
                  Selisih kas: {formatRupiah(kasFisik - endOfMonthBalances.tunai)}
                </p>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Catatan Penutupan Kas
                </label>
                <input
                  type="text"
                  value={catatanTutup}
                  onChange={(e) => setCatatanTutup(e.target.value)}
                  placeholder="Catatan berita acara kas opname"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0F2942]"
                />
              </div>

              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setCloseModalOpen(false)}
                  className="px-4 py-2 text-sm font-medium border border-slate-300 rounded-lg text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 text-sm font-medium bg-[#0F2942] text-white rounded-lg hover:bg-[#173B5E] disabled:opacity-60 cursor-pointer"
                >
                  {saving ? 'Menutup...' : 'Konfirmasi Tutup BKU'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {pdfImportOpen && onImportBatch && (
        <BkuPdfImportModal
          tahunAnggaran={tahun}
          selectedMonth={selectedMonth}
          rkasItems={rkasItems}
          onClose={() => setPdfImportOpen(false)}
          onImport={async (txs) => {
            await onImportBatch(txs);
            if (txs.length > 0 && !txs.some((t) => t.bulan === selectedMonth)) {
              setSelectedMonth(txs[0].bulan);
            }
          }}
        />
      )}
    </div>
  );
}

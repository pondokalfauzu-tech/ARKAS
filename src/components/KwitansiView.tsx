import { useEffect, useMemo, useState } from 'react';
import { Plus, Printer, Search, X } from 'lucide-react';
import {
  formatRupiah,
  formatTanggalId,
  NAMA_BULAN,
  PAJAK_OPTIONS,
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

export function KwitansiView({
  school,
  bku,
  rkasItems,
  initialSelectedId,
  onCreateTx,
}: KwitansiViewProps) {
  const tahun = school?.tahunAnggaran ?? 2026;
  const belanjaList = useMemo(
    () =>
      bku
        .filter((tx) => tx.jenis === 'BELANJA')
        .sort((a, b) => b.tanggal.localeCompare(a.tanggal) || b.noBukti.localeCompare(a.noBukti)),
    [bku],
  );

  const [search, setSearch] = useState('');
  const [monthFilter, setMonthFilter] = useState<number>(0); // 0 = semua
  const [selectedId, setSelectedId] = useState<string | null>(
    initialSelectedId ?? belanjaList[0]?.id ?? null,
  );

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
    }
  }, [initialSelectedId]);

  useEffect(() => {
    if (!selectedId && belanjaList.length > 0) {
      setSelectedId(belanjaList[0].id);
    }
  }, [belanjaList, selectedId]);

  useEffect(() => {
    if (school?.kabupaten) setKotaCetak(school.kabupaten);
  }, [school?.kabupaten]);

  const filteredList = useMemo(() => {
    const q = search.trim().toLowerCase();
    return belanjaList.filter((tx) => {
      if (monthFilter > 0 && tx.bulan !== monthFilter) return false;
      if (!q) return true;
      return (
        tx.uraian.toLowerCase().includes(q) ||
        tx.noBukti.toLowerCase().includes(q) ||
        (tx.penerima ?? '').toLowerCase().includes(q) ||
        (tx.kodeRekening ?? '').toLowerCase().includes(q)
      );
    });
  }, [belanjaList, search, monthFilter]);

  const activeTx = belanjaList.find((tx) => tx.id === selectedId) ?? filteredList[0] ?? null;
  const nilaiBruto = activeTx?.kredit ?? 0;
  const nilaiPajak = activeTx?.nilaiPajak ?? 0;
  const nilaiCetak = potongPajak && nilaiPajak > 0 ? Math.max(0, nilaiBruto - nilaiPajak) : nilaiBruto;
  const butuhMaterai = tampilkanMaterai && nilaiCetak >= 5_000_000;

  const computedTax = withTax ? Math.round((nominal * tarifPajak) / 100) : 0;

  const openCreateModal = () => {
    const today = new Date().toISOString().slice(0, 10);
    const mStr = today.slice(5, 7);
    setTanggal(today);
    setNoBukti(`BPU-${mStr}${String(belanjaList.length + 1).padStart(3, '0')}`);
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
      if (created?.id) setSelectedId(created.id);
      setModalOpen(false);
    } catch {
      setFormError('Gagal membuat kwitansi dan mencatat ke BKU.');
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
            <span>Bukti Pembayaran Resmi</span>
            <span className="mx-1.5" aria-hidden="true">·</span>
            <span>{belanjaList.length} kwitansi tercatat</span>
          </p>
          <h1 className="text-2xl font-semibold text-slate-900 tracking-tight">
            Kwitansi Pembayaran BOSP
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
            disabled={!activeTx}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#0F2942] text-white text-sm font-medium hover:bg-[#173B5E] disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Printer className="w-4 h-4" />
            <span>Cetak Kwitansi</span>
          </button>
        </div>
      </div>

      {/* Main 2-column workspace */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left: Transaction selector list */}
        <div className="no-print xl:col-span-4 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="p-3.5 border-b border-slate-200 space-y-2.5">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari no. bukti, uraian, penerima..."
                className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:outline-none focus:border-[#0F2942]"
              />
            </div>
            <select
              value={monthFilter}
              onChange={(e) => setMonthFilter(Number(e.target.value))}
              aria-label="Filter bulan kwitansi"
              className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg text-slate-700"
            >
              <option value={0}>Semua Bulan</option>
              {NAMA_BULAN.map((nama, idx) => (
                <option key={nama} value={idx + 1}>
                  {nama}
                </option>
              ))}
            </select>
          </div>

          <div className="max-h-[540px] overflow-y-auto divide-y divide-slate-100">
            {filteredList.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-500">
                Belum ada transaksi belanja yang cocok. Klik <strong>Buat Kwitansi</strong> atau catat belanja melalui menu BKU.
              </div>
            ) : (
              filteredList.map((tx) => {
                const selected = activeTx?.id === tx.id;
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
                        {tx.penerima || (tx.metode === 'BANK' ? 'Non-Tunai / Bank' : 'Kas Tunai')}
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

        {/* Right: Printable Official Kwitansi */}
        <div className="xl:col-span-8 space-y-4">
          {!activeTx ? (
            <div className="bg-white border border-slate-200 rounded-xl p-12 text-center space-y-3">
              <p className="text-sm font-medium text-slate-900">Belum ada kwitansi dipilih</p>
              <p className="text-xs text-slate-500">
                Catat pembayaran belanja baru atau pilih transaksi belanja di sebelah kiri untuk menampilkan kwitansi resmi.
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
            <>
              {/* Quick Print Controls */}
              <div className="no-print flex flex-wrap items-center justify-between gap-3 bg-white border border-slate-200 rounded-xl px-4 py-3 text-xs">
                <div className="flex flex-wrap items-center gap-4">
                  <label className="inline-flex items-center gap-2 text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={tampilkanMaterai}
                      onChange={(e) => setTampilkanMaterai(e.target.checked)}
                      className="rounded border-slate-300"
                    />
                    <span>Ruang materai (≥ Rp 5 Jt)</span>
                  </label>
                  {nilaiPajak > 0 && (
                    <label className="inline-flex items-center gap-2 text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={potongPajak}
                        onChange={(e) => setPotongPajak(e.target.checked)}
                        className="rounded border-slate-300"
                      />
                      <span>Tampilkan jumlah bersih setelah pajak</span>
                    </label>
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

              {/* Official Printable Receipt Sheet */}
              <div className="print-area bg-white border-2 border-slate-900 rounded-sm p-6 sm:p-8 text-slate-900">
                {/* School Letterhead & Voucher Meta */}
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b-2 border-slate-900 pb-4 mb-5">
                  <div>
                    <h2 className="text-base font-bold tracking-tight uppercase">
                      {school?.namaSekolah || 'Satuan Pendidikan'}
                    </h2>
                    <p className="text-xs text-slate-700 mt-0.5">
                      {[school?.alamat, school?.kecamatan, school?.kabupaten, school?.provinsi]
                        .filter(Boolean)
                        .join(', ') || 'Alamat sekolah belum diatur'}
                    </p>
                    <p className="text-xs font-mono text-slate-600 mt-0.5">
                      NPSN: {school?.npsn || '-'}
                    </p>
                  </div>

                  <div className="text-xs space-y-1 sm:min-w-[230px] border border-slate-400 p-2.5">
                    <div className="flex justify-between gap-3">
                      <span className="text-slate-600">Tahun Anggaran</span>
                      <span className="font-mono font-semibold">{activeTx.tahunAnggaran}</span>
                    </div>
                    <div className="flex justify-between gap-3">
                      <span className="text-slate-600">Nomor Bukti</span>
                      <span className="font-mono font-semibold">{activeTx.noBukti}</span>
                    </div>
                    <div className="flex justify-between gap-3">
                      <span className="text-slate-600">Kode Kegiatan</span>
                      <span className="font-mono">{activeTx.kodeKegiatan || '-'}</span>
                    </div>
                    <div className="flex justify-between gap-3">
                      <span className="text-slate-600">Kode Rekening</span>
                      <span className="font-mono">{activeTx.kodeRekening || '-'}</span>
                    </div>
                    <div className="flex justify-between gap-3">
                      <span className="text-slate-600">Sumber Dana</span>
                      <span className="font-medium">{SUMBER_DANA_LABEL[activeTx.sumberDana]}</span>
                    </div>
                  </div>
                </div>

                {/* Title */}
                <div className="text-center mb-6">
                  <h3 className="text-xl font-bold tracking-widest uppercase underline underline-offset-4">
                    KWITANSI
                  </h3>
                  <p className="text-xs text-slate-600 mt-1">
                    Bukti Pembayaran Dana BOSP · {activeTx.metode === 'BANK' ? 'Non-Tunai / Transfer Bank' : 'Kas Tunai'}
                  </p>
                </div>

                {/* Body Rows */}
                <div className="space-y-3.5 text-sm">
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-1 sm:gap-3 items-baseline">
                    <span className="sm:col-span-3 text-slate-700 font-medium">Sudah Terima Dari</span>
                    <span className="sm:col-span-9 border-b border-dotted border-slate-500 pb-1">
                      : Bendahara BOSP {school?.namaSekolah || 'Satuan Pendidikan'}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-1 sm:gap-3 items-start">
                    <span className="sm:col-span-3 text-slate-700 font-medium pt-1.5">Banyaknya Uang</span>
                    <div className="sm:col-span-9 bg-slate-50 border border-slate-400 px-3 py-2 italic font-medium text-slate-900">
                      {terbilangRupiah(nilaiCetak)}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-1 sm:gap-3 items-baseline">
                    <span className="sm:col-span-3 text-slate-700 font-medium">Untuk Pembayaran</span>
                    <span className="sm:col-span-9 border-b border-dotted border-slate-500 pb-1 leading-relaxed">
                      : {activeTx.uraian}
                      {activeTx.penerima ? ` — kepada ${activeTx.penerima}` : ''}
                    </span>
                  </div>
                </div>

                {/* Amount Box + Tax Note */}
                <div className="mt-7 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="border-2 border-slate-900 bg-slate-50 px-5 py-2.5 inline-flex items-baseline gap-2 w-fit">
                    <span className="text-xs font-semibold uppercase tracking-wide text-slate-600">
                      Jumlah Rp
                    </span>
                    <span className="text-xl font-bold font-mono tabular-nums text-slate-900">
                      {new Intl.NumberFormat('id-ID').format(Math.round(nilaiCetak))},-
                    </span>
                  </div>

                  {nilaiPajak > 0 && (
                    <div className="text-xs font-mono tabular-nums text-slate-700 space-y-0.5 sm:text-right">
                      <div>Nilai Bruto: {formatRupiah(nilaiBruto)}</div>
                      <div>
                        Potongan {activeTx.jenisPajak || 'Pajak'}: {formatRupiah(nilaiPajak)}
                      </div>
                      <div className="font-semibold text-slate-900">
                        Diterima Bersih: {formatRupiah(Math.max(0, nilaiBruto - nilaiPajak))}
                      </div>
                    </div>
                  )}
                </div>

                {/* 3-Column Signatures */}
                <div className="print-break-inside-avoid grid grid-cols-1 sm:grid-cols-3 gap-6 mt-10 pt-4 text-xs text-center border-t border-slate-300">
                  <div className="flex flex-col justify-between min-h-[120px]">
                    <p>
                      Mengetahui / Setuju Dibayar,
                      <br />
                      Kepala Sekolah
                    </p>
                    <div className="pt-12">
                      <p className="font-semibold underline">
                        {school?.kepalaSekolah || '________________________'}
                      </p>
                      <p className="font-mono mt-0.5">NIP. {school?.nipKepalaSekolah || '-'}</p>
                    </div>
                  </div>

                  <div className="flex flex-col justify-between min-h-[120px]">
                    <p>
                      Lunas Dibayar Tanggal {formatTanggalId(activeTx.tanggal)},
                      <br />
                      Bendahara BOSP
                    </p>
                    <div className="pt-12">
                      <p className="font-semibold underline">
                        {school?.bendahara || '________________________'}
                      </p>
                      <p className="font-mono mt-0.5">NIP. {school?.nipBendahara || '-'}</p>
                    </div>
                  </div>

                  <div className="flex flex-col justify-between min-h-[120px]">
                    <p>
                      {kotaCetak || 'Kota'}, {formatTanggalId(activeTx.tanggal)}
                      <br />
                      Yang Menerima,
                    </p>
                    <div className="pt-3 flex flex-col items-center">
                      {butuhMaterai ? (
                        <div className="border border-dashed border-slate-400 px-3 py-1.5 text-[10px] text-slate-500 mb-3">
                          Materai Rp 10.000
                        </div>
                      ) : (
                        <div className="h-9" />
                      )}
                      <p className="font-semibold underline">
                        {activeTx.penerima || '________________________'}
                      </p>
                      <p className="text-slate-500 mt-0.5">Penyedia / Penerima</p>
                    </div>
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      </div>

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

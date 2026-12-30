import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Check,
  CheckCircle2,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { PdfImportModal } from './PdfImportModal';
import { Rkas2027TemplateModal } from './Rkas2027TemplateModal';
import {
  BOSP_2027_RULES,
  evaluateRkas2027Compliance,
  formatRupiah,
  KEGIATAN_CATALOG,
  NAMA_BULAN_SINGKAT,
  REKENING_CATALOG,
  SNP_OPTIONS,
  STATUS_RKAS_LABEL,
  SUMBER_DANA_LABEL,
  SUMBER_DANA_OPTIONS,
} from '../data/arkasCatalog';
import type {
  KategoriBelanja,
  RkasItem,
  SchoolProfile,
  StatusRkas,
  SumberDana,
} from '../types/arkas';

interface RkasViewProps {
  school: SchoolProfile | null;
  items: RkasItem[];
  totalPagu: number;
  onCreate: (item: Omit<RkasItem, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  onUpdate: (
    id: string,
    item: Partial<Omit<RkasItem, 'id' | 'ownerId' | 'tahunAnggaran' | 'createdAt' | 'updatedAt'>>,
  ) => Promise<void>;
  onUpdateStatus: (id: string, status: StatusRkas) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  onDeleteBatch?: (ids: string[]) => Promise<void>;
  onRefreshStatus?: () => Promise<void>;
  onImportBatch?: (
    items: Omit<RkasItem, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>[],
  ) => Promise<void>;
  onApplyTemplate2027?: (
    items: Omit<RkasItem, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>[],
    options: { setTahun2027: boolean; paguReguler: number },
  ) => Promise<void>;
}

interface FormState {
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
  alokasiBulan: number[];
  status: StatusRkas;
  catatan: string;
}

function emptyForm(): FormState {
  const keg = KEGIATAN_CATALOG[0];
  const rek = REKENING_CATALOG[0];
  return {
    snp: keg.snp,
    kodeKegiatan: keg.kode,
    namaKegiatan: keg.nama,
    kodeRekening: rek.kode,
    kategoriBelanja: rek.kategori,
    uraian: '',
    sumberDana: 'BOS_REGULER',
    volume: 1,
    satuan: 'Paket',
    hargaSatuan: 0,
    alokasiBulan: Array(12).fill(0) as number[],
    status: 'DRAF',
    catatan: '',
  };
}

export function RkasView({
  school,
  items,
  totalPagu,
  onCreate,
  onUpdate,
  onUpdateStatus,
  onDelete,
  onDeleteBatch,
  onRefreshStatus,
  onImportBatch,
  onApplyTemplate2027,
}: RkasViewProps) {
  const [search, setSearch] = useState('');
  const [sourceFilter, setSourceFilter] = useState<'ALL' | SumberDana>('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | StatusRkas>('ALL');
  const [modalOpen, setModalOpen] = useState(false);
  const [pdfModalOpen, setPdfModalOpen] = useState(false);
  const [template2027Open, setTemplate2027Open] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm());
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(() => new Set());
  const [deleteModalMode, setDeleteModalMode] = useState<'selected' | 'all' | null>(null);
  const [deletingBatch, setDeletingBatch] = useState(false);
  const [deleteBatchError, setDeleteBatchError] = useState<string | null>(null);
  const [checkingStatus, setCheckingStatus] = useState(false);
  const [lastCheckedAt, setLastCheckedAt] = useState<string | null>(null);
  const [rekQuery, setRekQuery] = useState('');

  const filteredRekening = useMemo(() => {
    const q = rekQuery.trim().toLowerCase();
    if (!q) return REKENING_CATALOG;
    const matches = REKENING_CATALOG.filter(
      (r) =>
        r.kode.toLowerCase().includes(q) ||
        r.nama.toLowerCase().includes(q) ||
        r.kategori.toLowerCase().includes(q),
    );
    return matches.length > 0 ? matches : REKENING_CATALOG;
  }, [rekQuery]);

  const statusCounts = useMemo(
    () => ({
      draf: items.filter((i) => i.status === 'DRAF').length,
      diajukan: items.filter((i) => i.status === 'DIAJUKAN').length,
      disahkan: items.filter((i) => i.status === 'DISAHKAN').length,
    }),
    [items],
  );

  const handleCheckStatus = async () => {
    setCheckingStatus(true);
    try {
      if (onRefreshStatus) {
        await onRefreshStatus();
      }
      setLastCheckedAt(
        new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }),
      );
    } finally {
      setCheckingStatus(false);
    }
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      if (sourceFilter !== 'ALL' && item.sumberDana !== sourceFilter) return false;
      if (statusFilter !== 'ALL' && item.status !== statusFilter) return false;
      if (!q) return true;
      return (
        item.uraian.toLowerCase().includes(q) ||
        item.namaKegiatan.toLowerCase().includes(q) ||
        item.kodeKegiatan.toLowerCase().includes(q) ||
        item.kodeRekening.toLowerCase().includes(q)
      );
    });
  }, [items, search, sourceFilter, statusFilter]);

  const totalAll = items.reduce((s, i) => s + i.totalAnggaran, 0);
  const totalFiltered = filtered.reduce((s, i) => s + i.totalAnggaran, 0);
  const sisaPagu = totalPagu - totalAll;
  const compliance2027 = useMemo(
    () => evaluateRkas2027Compliance(items, school),
    [items, school],
  );
  const hasItems = items.length > 0;

  const validSelectedIds = useMemo(() => {
    const existing = new Set(items.map((i) => i.id));
    return Array.from(selectedIds).filter((id) => existing.has(id));
  }, [items, selectedIds]);
  const selectedIdSet = useMemo(() => new Set(validSelectedIds), [validSelectedIds]);
  const allFilteredSelected =
    filtered.length > 0 && filtered.every((item) => selectedIdSet.has(item.id));
  const deleteTargets = useMemo(() => {
    if (deleteModalMode === 'all') return items;
    if (deleteModalMode === 'selected') return items.filter((i) => selectedIdSet.has(i.id));
    return [];
  }, [deleteModalMode, items, selectedIdSet]);
  const deleteTargetTotal = deleteTargets.reduce((s, i) => s + i.totalAnggaran, 0);

  const toggleSelectRow = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleSelectAllFiltered = () => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (allFilteredSelected) {
        for (const item of filtered) next.delete(item.id);
      } else {
        for (const item of filtered) next.add(item.id);
      }
      return next;
    });
  };

  const handleConfirmBatchDelete = async () => {
    if (!onDeleteBatch || deleteTargets.length === 0) return;
    setDeleteBatchError(null);
    setDeletingBatch(true);
    try {
      const idsToRemove = deleteTargets.map((i) => i.id);
      await onDeleteBatch(idsToRemove);
      setSelectedIds((prev) => {
        const next = new Set(prev);
        for (const id of idsToRemove) next.delete(id);
        return next;
      });
      setDeleteModalMode(null);
    } catch {
      setDeleteBatchError('Gagal menghapus kertas kerja. Silakan coba lagi.');
    } finally {
      setDeletingBatch(false);
    }
  };

  const computedTotal = Math.round((Number(form.volume) || 0) * (Number(form.hargaSatuan) || 0));
  const alokasiSum = form.alokasiBulan.reduce((a, b) => a + (Number(b) || 0), 0);

  const openCreate = () => {
    setEditingId(null);
    setForm(emptyForm());
    setFormError(null);
    setModalOpen(true);
  };

  const openEdit = (item: RkasItem) => {
    setEditingId(item.id);
    setForm({
      snp: item.snp,
      kodeKegiatan: item.kodeKegiatan,
      namaKegiatan: item.namaKegiatan,
      kodeRekening: item.kodeRekening,
      kategoriBelanja: item.kategoriBelanja,
      uraian: item.uraian,
      sumberDana: item.sumberDana,
      volume: item.volume,
      satuan: item.satuan,
      hargaSatuan: item.hargaSatuan,
      alokasiBulan: [...(item.alokasiBulan ?? Array(12).fill(0))],
      status: item.status,
      catatan: item.catatan ?? '',
    });
    setFormError(null);
    setModalOpen(true);
  };

  const distributeEvenly = () => {
    if (computedTotal <= 0) return;
    const perMonth = Math.floor(computedTotal / 12);
    const remainder = computedTotal - perMonth * 12;
    const arr = Array.from({ length: 12 }, (_, idx) => (idx === 0 ? perMonth + remainder : perMonth));
    setForm((prev) => ({ ...prev, alokasiBulan: arr }));
  };

  const handleKegiatanChange = (kode: string) => {
    const found = KEGIATAN_CATALOG.find((k) => k.kode === kode);
    if (found) {
      setForm((prev) => ({
        ...prev,
        kodeKegiatan: found.kode,
        namaKegiatan: found.nama,
        snp: found.snp,
      }));
    }
  };

  const handleRekeningChange = (kode: string) => {
    const found = REKENING_CATALOG.find((r) => r.kode === kode);
    if (found) {
      setForm((prev) => ({
        ...prev,
        kodeRekening: found.kode,
        kategoriBelanja: found.kategori,
      }));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (form.uraian.trim().length < 2) {
      setFormError('Uraian belanja minimal 2 karakter.');
      return;
    }
    if (form.volume <= 0 || form.hargaSatuan <= 0) {
      setFormError('Volume dan harga satuan harus lebih besar dari 0.');
      return;
    }
    const nextAlokasi =
      alokasiSum === 0
        ? Array.from({ length: 12 }, (_, i) => (i === 0 ? computedTotal : 0))
        : form.alokasiBulan;

    setSaving(true);
    try {
      if (editingId) {
        await onUpdate(editingId, {
          snp: form.snp,
          kodeKegiatan: form.kodeKegiatan,
          namaKegiatan: form.namaKegiatan,
          kodeRekening: form.kodeRekening,
          kategoriBelanja: form.kategoriBelanja,
          uraian: form.uraian.trim(),
          sumberDana: form.sumberDana,
          volume: form.volume,
          satuan: form.satuan.trim() || 'Paket',
          hargaSatuan: form.hargaSatuan,
          totalAnggaran: computedTotal,
          alokasiBulan: nextAlokasi,
          catatan: form.catatan.trim(),
        });
      } else {
        await onCreate({
          tahunAnggaran: school?.tahunAnggaran ?? 2026,
          snp: form.snp,
          kodeKegiatan: form.kodeKegiatan,
          namaKegiatan: form.namaKegiatan,
          kodeRekening: form.kodeRekening,
          kategoriBelanja: form.kategoriBelanja,
          uraian: form.uraian.trim(),
          sumberDana: form.sumberDana,
          volume: form.volume,
          satuan: form.satuan.trim() || 'Paket',
          hargaSatuan: form.hargaSatuan,
          totalAnggaran: computedTotal,
          alokasiBulan: nextAlokasi,
          status: form.status,
          catatan: form.catatan.trim(),
        });
      }
      setModalOpen(false);
    } catch {
      setFormError('Gagal menyimpan rincian RKAS. Periksa kembali isian Anda.');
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
            <span>Kertas Kerja RKAS</span>
            <span className="mx-1.5" aria-hidden="true">·</span>
            <span>Tahun Anggaran {school?.tahunAnggaran ?? 2026}</span>
            <span className="mx-1.5" aria-hidden="true">·</span>
            <span>{items.length} rincian kegiatan</span>
          </p>
          <h1 className="text-2xl font-semibold text-slate-900 tracking-tight">
            Rencana Kegiatan dan Anggaran
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {onApplyTemplate2027 && (
            <button
              type="button"
              onClick={() => setTemplate2027Open(true)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-300 bg-white text-slate-800 text-sm font-medium hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <BookOpen className="w-4 h-4 text-[#0F2942]" />
              <span>Template 2027</span>
            </button>
          )}
          {onImportBatch && (
            <button
              type="button"
              onClick={() => setPdfModalOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-300 bg-white text-slate-800 text-sm font-medium hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Upload className="w-4 h-4 text-slate-600" />
              <span>Impor PDF</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleCheckStatus}
            disabled={checkingStatus}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-300 bg-white text-slate-700 text-sm font-medium hover:bg-slate-50 disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <RefreshCw className={`w-4 h-4 ${checkingStatus ? 'animate-spin' : ''}`} />
            <span>Cek Status Terbaru</span>
          </button>
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#0F2942] text-white text-sm font-medium hover:bg-[#173B5E] transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Tambah Kegiatan</span>
          </button>
        </div>
      </div>

      {lastCheckedAt && (
        <div className="flex flex-wrap items-center justify-between gap-2 bg-white border border-slate-200 rounded-lg px-4 py-2.5 text-xs text-slate-600">
          <div>
            <span className="font-medium text-slate-900">Status Pengesahan Terkini:</span>{' '}
            <span>{statusCounts.disahkan} Disahkan</span>
            <span className="mx-1.5" aria-hidden="true">·</span>
            <span>{statusCounts.diajukan} Diajukan</span>
            <span className="mx-1.5" aria-hidden="true">·</span>
            <span>{statusCounts.draf} Draf</span>
          </div>
          <div className="flex items-center gap-3">
            <span className="font-mono tabular-nums text-slate-500">Diperbarui {lastCheckedAt}</span>
            <button
              type="button"
              onClick={() => setLastCheckedAt(null)}
              aria-label="Tutup ringkasan status"
              className="text-slate-400 hover:text-slate-700 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Summary bar */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 bg-white border border-slate-200 rounded-xl p-4">
        <div>
          <p className="text-xs text-slate-500">Total Pagu Tersedia</p>
          <p className="text-lg font-semibold font-mono tabular-nums text-slate-900 mt-0.5">
            {formatRupiah(totalPagu)}
          </p>
        </div>
        <div>
          <p className="text-xs text-slate-500">Total Dianggarkan (RKAS)</p>
          <p className="text-lg font-semibold font-mono tabular-nums text-slate-900 mt-0.5">
            {formatRupiah(totalAll)}
          </p>
        </div>
        <div>
          <p className="text-xs text-slate-500">
            {sisaPagu < 0 ? 'Melebihi Pagu' : 'Sisa Pagu Belum Dianggarkan'}
          </p>
          <p
            className={`text-lg font-semibold font-mono tabular-nums mt-0.5 ${
              sisaPagu < 0 ? 'text-red-700' : 'text-emerald-700'
            }`}
          >
            {formatRupiah(sisaPagu)}
          </p>
        </div>
      </div>

      {/* Central compliance strip (Permendikdasmen Nomor 8 Tahun 2026) */}
      <div className="bg-white border border-slate-200 rounded-xl p-4">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3 pb-2.5 border-b border-slate-100">
          <div>
            <p className="text-xs font-semibold text-slate-900">
              Kepatuhan Juknis BOSP Pusat · {BOSP_2027_RULES.regulasi}
            </p>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Dihitung dari pagu BOSP Reguler{' '}
              <span className="font-mono tabular-nums text-slate-700">
                {formatRupiah(compliance2027.paguRegulerBase)}
              </span>{' '}
              · {school?.jenjang ?? 'SD'} ({school?.statusSekolah ?? 'Negeri'})
            </p>
          </div>
          {onApplyTemplate2027 && (
            <button
              type="button"
              onClick={() => setTemplate2027Open(true)}
              className="text-xs font-medium text-[#0F2942] hover:underline cursor-pointer whitespace-nowrap shrink-0"
            >
              Muat Template ARKAS 2027
            </button>
          )}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="flex items-start gap-2.5">
            {!hasItems ? (
              <BookOpen className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
            ) : compliance2027.honorOk ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 mt-0.5 shrink-0" />
            ) : (
              <AlertTriangle className="w-4 h-4 text-red-600 mt-0.5 shrink-0" />
            )}
            <div className="min-w-0">
              <p className="text-xs text-slate-500">
                Honor Non-ASN (maks. {compliance2027.honorCapPct}%)
              </p>
              <p
                className={`text-sm font-semibold font-mono tabular-nums mt-0.5 ${
                  !hasItems
                    ? 'text-slate-700'
                    : compliance2027.honorOk
                      ? 'text-slate-900'
                      : 'text-red-700'
                }`}
              >
                {compliance2027.honorPct.toFixed(1)}%{' '}
                <span className="text-xs font-normal text-slate-500">
                  ({formatRupiah(compliance2027.honorTotal)})
                </span>
              </p>
            </div>
          </div>

          <div className="flex items-start gap-2.5">
            {!hasItems ? (
              <BookOpen className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
            ) : compliance2027.bukuOk ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 mt-0.5 shrink-0" />
            ) : (
              <AlertTriangle className="w-4 h-4 text-amber-600 mt-0.5 shrink-0" />
            )}
            <div className="min-w-0">
              <p className="text-xs text-slate-500">
                Buku Teks / Perpustakaan (min. {compliance2027.bukuMinPct}%)
              </p>
              <p
                className={`text-sm font-semibold font-mono tabular-nums mt-0.5 ${
                  !hasItems
                    ? 'text-slate-700'
                    : compliance2027.bukuOk
                      ? 'text-slate-900'
                      : 'text-amber-700'
                }`}
              >
                {compliance2027.bukuPct.toFixed(1)}%{' '}
                <span className="text-xs font-normal text-slate-500">
                  ({formatRupiah(compliance2027.bukuTotal)})
                </span>
              </p>
            </div>
          </div>

          <div className="flex items-start gap-2.5">
            {!hasItems ? (
              <BookOpen className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
            ) : compliance2027.sarprasOk ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 mt-0.5 shrink-0" />
            ) : (
              <AlertTriangle className="w-4 h-4 text-red-600 mt-0.5 shrink-0" />
            )}
            <div className="min-w-0">
              <p className="text-xs text-slate-500">
                Pemeliharaan Sarpras (maks. {compliance2027.sarprasMaxPct}%)
              </p>
              <p
                className={`text-sm font-semibold font-mono tabular-nums mt-0.5 ${
                  !hasItems
                    ? 'text-slate-700'
                    : compliance2027.sarprasOk
                      ? 'text-slate-900'
                      : 'text-red-700'
                }`}
              >
                {compliance2027.sarprasPct.toFixed(1)}%{' '}
                <span className="text-xs font-normal text-slate-500">
                  ({formatRupiah(compliance2027.sarprasTotal)})
                </span>
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Toolbar filters */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="relative w-full lg:max-w-sm">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari uraian, kegiatan, atau kode rekening..."
            className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0F2942]/20 focus:border-[#0F2942]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
            {(['ALL', 'BOS_REGULER', 'BOS_KINERJA', 'SILPA'] as const).map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setSourceFilter(s)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  sourceFilter === s
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {s === 'ALL' ? 'Semua Dana' : SUMBER_DANA_LABEL[s].replace('BOSP ', '')}
              </button>
            ))}
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'ALL' | StatusRkas)}
            aria-label="Filter status RKAS"
            className="px-3 py-2 text-xs font-medium bg-white border border-slate-200 rounded-lg text-slate-700 focus:outline-none focus:border-[#0F2942]"
          >
            <option value="ALL">Semua Status</option>
            <option value="DRAF">Draf</option>
            <option value="DIAJUKAN">Diajukan</option>
            <option value="DISAHKAN">Disahkan</option>
          </select>

          {onDeleteBatch && items.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setDeleteBatchError(null);
                setDeleteModalMode('all');
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium bg-white border border-red-200 text-red-700 rounded-lg hover:bg-red-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Hapus Kertas Kerja</span>
            </button>
          )}
        </div>
      </div>

      {/* Selected rows batch bar */}
      {onDeleteBatch && validSelectedIds.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 bg-red-50/70 border border-red-200 rounded-lg px-4 py-2.5 text-xs">
          <span className="font-medium text-red-900 tabular-nums">
            {validSelectedIds.length} rincian dipilih
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setSelectedIds(new Set())}
              className="px-3 py-1.5 font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 cursor-pointer whitespace-nowrap shrink-0"
            >
              Batal Pilih
            </button>
            <button
              type="button"
              onClick={() => {
                setDeleteBatchError(null);
                setDeleteModalMode('selected');
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 font-medium text-white bg-red-600 rounded-md hover:bg-red-700 cursor-pointer whitespace-nowrap shrink-0"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Hapus Terpilih</span>
            </button>
          </div>
        </div>
      )}

      {/* Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {filtered.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <p className="text-sm font-medium text-slate-800 mb-1">
              Belum ada rincian kegiatan yang cocok
            </p>
            <p className="text-xs text-slate-500 mb-4">
              Tambahkan kegiatan baru atau sesuaikan kata kunci pencarian Anda.
            </p>
            <button
              type="button"
              onClick={openCreate}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#0F2942] text-white text-xs font-medium hover:bg-[#173B5E] transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Tambah Kegiatan Pertama
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-left text-xs font-medium text-slate-500">
                  {onDeleteBatch && (
                    <th className="py-3 pl-4 pr-2 w-10">
                      <input
                        type="checkbox"
                        checked={allFilteredSelected}
                        onChange={toggleSelectAllFiltered}
                        aria-label="Pilih semua rincian yang ditampilkan"
                        className="w-4 h-4 rounded border-slate-300 text-[#0F2942] focus:ring-[#0F2942] cursor-pointer"
                      />
                    </th>
                  )}
                  <th className="py-3 px-4 whitespace-nowrap">Kode & Kegiatan</th>
                  <th className="py-3 px-4">Uraian Belanja</th>
                  <th className="py-3 px-4 whitespace-nowrap">Sumber Dana</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">Volume</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">Harga Satuan</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">Total Anggaran</th>
                  <th className="py-3 px-4 whitespace-nowrap">Status</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((item) => (
                  <tr
                    key={item.id}
                    className={`hover:bg-slate-50/70 align-top ${
                      selectedIdSet.has(item.id) ? 'bg-slate-50' : ''
                    }`}
                  >
                    {onDeleteBatch && (
                      <td className="py-3 pl-4 pr-2 w-10">
                        <input
                          type="checkbox"
                          checked={selectedIdSet.has(item.id)}
                          onChange={() => toggleSelectRow(item.id)}
                          aria-label={`Pilih ${item.uraian}`}
                          className="w-4 h-4 mt-0.5 rounded border-slate-300 text-[#0F2942] focus:ring-[#0F2942] cursor-pointer"
                        />
                      </td>
                    )}
                    <td className="py-3 px-4 whitespace-nowrap">
                      <div className="text-xs font-mono text-slate-600">{item.kodeKegiatan}</div>
                      <div className="text-xs text-slate-500 max-w-[180px] truncate" title={item.namaKegiatan}>
                        {item.namaKegiatan}
                      </div>
                    </td>
                    <td className="py-3 px-4 min-w-[220px]">
                      <div className="font-medium text-slate-900">{item.uraian}</div>
                      <div className="text-xs text-slate-500 font-mono mt-0.5">
                        {item.kodeRekening} · {item.kategoriBelanja === 'MODAL' ? 'Modal' : 'Operasi'}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-700 whitespace-nowrap">
                      {SUMBER_DANA_LABEL[item.sumberDana]}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-xs text-slate-700 whitespace-nowrap">
                      {item.volume} {item.satuan}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-xs text-slate-700 whitespace-nowrap">
                      {formatRupiah(item.hargaSatuan)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums font-medium text-slate-900 whitespace-nowrap">
                      {formatRupiah(item.totalAnggaran)}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <select
                        value={item.status}
                        onChange={(e) => onUpdateStatus(item.id, e.target.value as StatusRkas)}
                        aria-label={`Ubah status ${item.uraian}`}
                        className={`text-xs font-medium bg-transparent border border-slate-200 rounded-md px-2 py-1 cursor-pointer focus:outline-none ${
                          item.status === 'DISAHKAN'
                            ? 'text-emerald-700'
                            : item.status === 'DIAJUKAN'
                            ? 'text-amber-700'
                            : 'text-slate-600'
                        }`}
                      >
                        <option value="DRAF">{STATUS_RKAS_LABEL.DRAF}</option>
                        <option value="DIAJUKAN">{STATUS_RKAS_LABEL.DIAJUKAN}</option>
                        <option value="DISAHKAN">{STATUS_RKAS_LABEL.DISAHKAN}</option>
                      </select>
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEdit(item)}
                          title="Ubah rincian"
                          className="p-1.5 rounded-md text-slate-500 hover:text-slate-900 hover:bg-slate-100 cursor-pointer"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        {confirmDeleteId === item.id ? (
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={async () => {
                                await onDelete(item.id);
                                setConfirmDeleteId(null);
                              }}
                              title="Konfirmasi hapus"
                              className="p-1.5 rounded-md text-red-600 hover:bg-red-50 cursor-pointer"
                            >
                              <Check className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              title="Batal"
                              className="p-1.5 rounded-md text-slate-500 hover:bg-slate-100 cursor-pointer"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(item.id)}
                            title="Hapus rincian"
                            className="p-1.5 rounded-md text-slate-500 hover:text-red-600 hover:bg-red-50 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="border-t border-slate-200 bg-slate-50/70">
                  <td
                    colSpan={onDeleteBatch ? 6 : 5}
                    className="py-3 px-4 text-xs font-medium text-slate-600 text-right"
                  >
                    Total ({filtered.length} rincian ditampilkan)
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-slate-900 whitespace-nowrap">
                    {formatRupiah(totalFiltered)}
                  </td>
                  <td colSpan={2} />
                </tr>
              </tfoot>
            </table>
          </div>
        )}
      </div>

      {/* Create / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-[1px] flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white border border-slate-200 rounded-xl w-full max-w-3xl max-h-[92vh] flex flex-col">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
              <h2 className="text-lg font-semibold text-slate-900">
                {editingId ? 'Ubah Rincian Kegiatan RKAS' : 'Tambah Rincian Kegiatan RKAS'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-md text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="overflow-y-auto p-6 space-y-5">
              {formError && (
                <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
                  {formError}
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    Kegiatan BOSP
                  </label>
                  <select
                    value={form.kodeKegiatan}
                    onChange={(e) => handleKegiatanChange(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-[#0F2942]"
                  >
                    {KEGIATAN_CATALOG.map((k) => (
                      <option key={k.kode} value={k.kode}>
                        {k.kode} — {k.nama}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    Standar Nasional Pendidikan (SNP)
                  </label>
                  <select
                    value={form.snp}
                    onChange={(e) => setForm((p) => ({ ...p, snp: e.target.value }))}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-[#0F2942]"
                  >
                    {SNP_OPTIONS.map((snp) => (
                      <option key={snp} value={snp}>
                        {snp}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    Kode Rekening / Referensi Barang
                  </label>
                  <input
                    type="text"
                    value={rekQuery}
                    onChange={(e) => setRekQuery(e.target.value)}
                    placeholder="Cari cepat kode atau nama rekening..."
                    className="w-full mb-1.5 px-3 py-1.5 text-xs border border-slate-200 rounded-lg bg-slate-50 focus:bg-white focus:outline-none focus:border-[#0F2942]"
                  />
                  <select
                    value={form.kodeRekening}
                    onChange={(e) => handleRekeningChange(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-[#0F2942]"
                  >
                    {filteredRekening.map((r) => (
                      <option key={r.kode} value={r.kode}>
                        {r.kode} — {r.nama}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    Sumber Dana
                  </label>
                  <select
                    value={form.sumberDana}
                    onChange={(e) => setForm((p) => ({ ...p, sumberDana: e.target.value as SumberDana }))}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-[#0F2942]"
                  >
                    {SUMBER_DANA_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Uraian Barang / Jasa
                </label>
                <input
                  type="text"
                  required
                  value={form.uraian}
                  onChange={(e) => setForm((p) => ({ ...p, uraian: e.target.value }))}
                  placeholder="Contoh: Kertas HVS A4 70gr, Tinta Printer & Spidol"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0F2942]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">Volume</label>
                  <input
                    type="number"
                    min={1}
                    step="any"
                    required
                    value={form.volume}
                    onChange={(e) => setForm((p) => ({ ...p, volume: Number(e.target.value) }))}
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg focus:outline-none focus:border-[#0F2942]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">Satuan</label>
                  <input
                    type="text"
                    required
                    value={form.satuan}
                    onChange={(e) => setForm((p) => ({ ...p, satuan: e.target.value }))}
                    placeholder="Paket / Unit / Bulan"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0F2942]"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    Harga Satuan (Rp)
                  </label>
                  <input
                    type="number"
                    min={0}
                    step={500}
                    required
                    value={form.hargaSatuan}
                    onChange={(e) => setForm((p) => ({ ...p, hargaSatuan: Number(e.target.value) }))}
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg focus:outline-none focus:border-[#0F2942]"
                  />
                </div>
              </div>

              {/* Monthly Distribution */}
              <div className="border-t border-slate-200 pt-4">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                  <div>
                    <p className="text-sm font-medium text-slate-900">
                      Distribusi Anggaran Bulanan
                    </p>
                    <p className="text-xs text-slate-500 font-mono tabular-nums">
                      Total kegiatan: {formatRupiah(computedTotal)} · Teralokasi:{' '}
                      <span
                        className={
                          alokasiSum === computedTotal ? 'text-emerald-700 font-medium' : 'text-amber-700'
                        }
                      >
                        {formatRupiah(alokasiSum)}
                      </span>
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={distributeEvenly}
                    className="px-3 py-1.5 text-xs font-medium border border-slate-300 rounded-lg text-slate-700 hover:bg-slate-50 cursor-pointer whitespace-nowrap shrink-0"
                  >
                    Bagi Rata 12 Bulan
                  </button>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-2.5">
                  {NAMA_BULAN_SINGKAT.map((label, idx) => (
                    <div key={label}>
                      <label className="block text-[11px] font-medium text-slate-500 mb-1">
                        {label}
                      </label>
                      <input
                        type="number"
                        min={0}
                        value={form.alokasiBulan[idx] ?? 0}
                        onChange={(e) => {
                          const val = Math.max(0, Number(e.target.value) || 0);
                          setForm((prev) => {
                            const copy = [...prev.alokasiBulan];
                            copy[idx] = val;
                            return { ...prev, alokasiBulan: copy };
                          });
                        }}
                        className="w-full px-2 py-1.5 text-xs font-mono tabular-nums border border-slate-200 rounded-md focus:outline-none focus:border-[#0F2942]"
                      />
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Catatan (Opsional)
                </label>
                <input
                  type="text"
                  value={form.catatan}
                  onChange={(e) => setForm((p) => ({ ...p, catatan: e.target.value }))}
                  placeholder="Keterangan tambahan atau referensi SIPLah"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0F2942]"
                />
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
                  {saving ? 'Menyimpan...' : editingId ? 'Simpan Perubahan' : 'Simpan Rincian'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* PDF Import Modal */}
      {pdfModalOpen && onImportBatch && (
        <PdfImportModal
          tahunAnggaran={school?.tahunAnggaran ?? 2026}
          onClose={() => setPdfModalOpen(false)}
          onImport={onImportBatch}
        />
      )}

      {/* Template Kertas Kerja ARKAS 2027 Modal */}
      {template2027Open && onApplyTemplate2027 && (
        <Rkas2027TemplateModal
          school={school}
          onClose={() => setTemplate2027Open(false)}
          onApply={onApplyTemplate2027}
        />
      )}

      {/* Batch / Full Kertas Kerja Delete Confirmation Modal */}
      {deleteModalMode && onDeleteBatch && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-[1px] flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-xl w-full max-w-md p-6 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <div className="p-2 rounded-lg bg-red-50 text-red-600 shrink-0">
                  <Trash2 className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-base font-semibold text-slate-900">
                    {deleteModalMode === 'all'
                      ? 'Hapus Seluruh Kertas Kerja?'
                      : `Hapus ${deleteTargets.length} Rincian Terpilih?`}
                  </h2>
                  <p className="text-xs text-slate-500 mt-1">
                    {deleteModalMode === 'all'
                      ? `Seluruh ${deleteTargets.length} rincian kegiatan RKAS Tahun Anggaran ${school?.tahunAnggaran ?? 2026} akan dihapus.`
                      : `${deleteTargets.length} rincian kegiatan yang dipilih akan dihapus dari Kertas Kerja.`}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setDeleteModalMode(null)}
                disabled={deletingBatch}
                aria-label="Tutup konfirmasi hapus"
                className="p-1 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer disabled:opacity-50"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="bg-slate-50 border border-slate-200 rounded-lg px-4 py-3 text-xs space-y-1">
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-500">Jumlah rincian</span>
                <span className="font-mono tabular-nums font-medium text-slate-900">
                  {deleteTargets.length} kegiatan
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-500">Total nilai anggaran</span>
                <span className="font-mono tabular-nums font-semibold text-red-700">
                  {formatRupiah(deleteTargetTotal)}
                </span>
              </div>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">
              Tindakan ini tidak dapat dibatalkan. Data transaksi Buku Kas Umum (BKU), pajak, dan
              kwitansi yang sudah tercatat tetap aman dan tidak ikut terhapus.
            </p>

            {deleteBatchError && (
              <div className="px-3 py-2 rounded-lg border border-red-200 bg-red-50 text-xs text-red-700">
                {deleteBatchError}
              </div>
            )}

            <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setDeleteModalMode(null)}
                disabled={deletingBatch}
                className="px-4 py-2 text-sm font-medium text-slate-700 border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer disabled:opacity-50"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleConfirmBatchDelete}
                disabled={deletingBatch || deleteTargets.length === 0}
                className="px-4 py-2 text-sm font-medium text-white bg-red-600 rounded-lg hover:bg-red-700 cursor-pointer disabled:opacity-60"
              >
                {deletingBatch
                  ? 'Menghapus...'
                  : deleteModalMode === 'all'
                    ? 'Ya, Hapus Semua'
                    : 'Ya, Hapus Terpilih'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

import { useRef, useState } from 'react';
import { Check, Download, FileText, Loader2, Upload, X } from 'lucide-react';
import {
  formatRupiah,
  JENIS_BKU_LABEL,
  NAMA_BULAN,
  SUMBER_DANA_OPTIONS,
} from '../data/arkasCatalog';
import { downloadSampleBkuPdf } from '../lib/sampleBkuPdf';
import type {
  BkuTransaction,
  JenisTransaksiBku,
  MetodePembayaran,
  RkasItem,
  SumberDana,
} from '../types/arkas';

type ParsedBkuDraft = Omit<BkuTransaction, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'> & {
  selected: boolean;
  localKey: string;
};

const JENIS_OPTIONS: JenisTransaksiBku[] = [
  'BELANJA',
  'TERIMA_DANA',
  'TARIK_TUNAI',
  'SETOR_TUNAI',
  'SALDO_AWAL',
  'BUNGA_BANK',
  'ADMIN_BANK',
  'PUNGUT_PAJAK',
  'SETOR_PAJAK',
];

const DEBIT_TYPES = new Set<JenisTransaksiBku>([
  'SALDO_AWAL',
  'TERIMA_DANA',
  'BUNGA_BANK',
  'PUNGUT_PAJAK',
]);

interface BkuPdfImportModalProps {
  tahunAnggaran: number;
  selectedMonth: number;
  rkasItems: RkasItem[];
  onClose: () => void;
  onImport: (
    txs: Omit<BkuTransaction, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>[],
  ) => Promise<void>;
}

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const base64 = result.includes(',') ? result.split(',').pop() ?? '' : result;
      resolve(base64);
    };
    reader.onerror = () => reject(new Error('Gagal membaca berkas PDF dari perangkat.'));
    reader.readAsDataURL(file);
  });
}

function applyJenisAndAmount(
  draft: ParsedBkuDraft,
  nextJenis: JenisTransaksiBku,
  nextAmount: number,
): ParsedBkuDraft {
  const cleanAmount = Math.max(0, Math.round(nextAmount));
  const isShift = nextJenis === 'TARIK_TUNAI' || nextJenis === 'SETOR_TUNAI';
  const isDebit = DEBIT_TYPES.has(nextJenis);
  const nextMetode: MetodePembayaran = isShift
    ? nextJenis === 'TARIK_TUNAI'
      ? 'TUNAI'
      : 'BANK'
    : draft.metode;

  return {
    ...draft,
    jenis: nextJenis,
    metode: nextMetode,
    debit: isShift ? cleanAmount : isDebit ? cleanAmount : 0,
    kredit: isShift ? cleanAmount : isDebit ? 0 : cleanAmount,
    kategoriBelanja:
      nextJenis === 'BELANJA'
        ? draft.kategoriBelanja === 'MODAL'
          ? 'MODAL'
          : 'OPERASI'
        : 'NON_BELANJA',
    nilaiPajak: nextJenis === 'BELANJA' ? Math.min(draft.nilaiPajak, cleanAmount) : 0,
    jenisPajak: nextJenis === 'BELANJA' && draft.nilaiPajak > 0 ? draft.jenisPajak || 'PPN' : '',
  };
}

function getTxAmount(row: ParsedBkuDraft): number {
  return Math.max(row.debit, row.kredit);
}

export function BkuPdfImportModal({
  tahunAnggaran,
  selectedMonth,
  rkasItems,
  onClose,
  onImport,
}: BkuPdfImportModalProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [dragging, setDragging] = useState(false);
  const [fileName, setFileName] = useState<string | null>(null);
  const [parsing, setParsing] = useState(false);
  const [importing, setImporting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [summary, setSummary] = useState<string | null>(null);
  const [forceMonth, setForceMonth] = useState(false);
  const [drafts, setDrafts] = useState<ParsedBkuDraft[]>([]);

  const processFile = async (file: File) => {
    setError(null);
    setSummary(null);
    setDrafts([]);

    if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      setError('Mohon pilih berkas berformat PDF (.pdf).');
      return;
    }
    if (file.size > 12 * 1024 * 1024) {
      setError('Ukuran berkas melebihi batas maksimal 12 MB.');
      return;
    }

    setFileName(file.name);
    setParsing(true);
    try {
      const fileBase64 = await fileToBase64(file);
      const response = await fetch('/api/bku/parse-pdf', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fileBase64,
          fileName: file.name,
          tahunAnggaran,
          bulanDefault: selectedMonth,
        }),
      });

      const data = (await response.json().catch(() => ({}))) as {
        error?: string;
        summary?: string;
        transactions?: Omit<BkuTransaction, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>[];
      };

      if (!response.ok) {
        setError(data.error || 'Gagal membaca dokumen PDF. Silakan coba lagi.');
        return;
      }

      const txs = Array.isArray(data.transactions) ? data.transactions : [];
      if (txs.length === 0) {
        setError('Tidak ditemukan transaksi kas yang dapat diimpor dari PDF ini.');
        return;
      }

      setSummary(data.summary ?? `${txs.length} transaksi berhasil dibaca dari ${file.name}.`);
      setDrafts(
        txs.map((tx, idx) => {
          // Try linking automatically to an existing RKAS item by kodeKegiatan / kodeRekening
          const matchedRkas =
            tx.jenis === 'BELANJA' && tx.kodeKegiatan
              ? rkasItems.find(
                  (r) =>
                    r.kodeKegiatan === tx.kodeKegiatan &&
                    (!tx.kodeRekening || r.kodeRekening === tx.kodeRekening),
                ) ?? rkasItems.find((r) => r.kodeKegiatan === tx.kodeKegiatan)
              : undefined;

          return {
            ...tx,
            rkasId: matchedRkas?.id ?? tx.rkasId ?? '',
            kodeKegiatan: tx.kodeKegiatan || matchedRkas?.kodeKegiatan || '',
            kodeRekening: tx.kodeRekening || matchedRkas?.kodeRekening || '',
            selected: true,
            localKey: `${Date.now()}_${idx}`,
          };
        }),
      );
    } catch {
      setError('Tidak dapat terhubung ke layanan pembaca PDF. Periksa koneksi lalu coba lagi.');
    } finally {
      setParsing(false);
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) void processFile(file);
  };

  const updateDraft = (key: string, patch: Partial<ParsedBkuDraft>) => {
    setDrafts((prev) =>
      prev.map((d) => {
        if (d.localKey !== key) return d;
        const next = { ...d, ...patch };
        if (patch.tanggal && /^\d{4}-\d{2}-\d{2}$/.test(patch.tanggal)) {
          next.bulan = Math.min(12, Math.max(1, Number(patch.tanggal.slice(5, 7)) || d.bulan));
        }
        return next;
      }),
    );
  };

  const updateDraftJenis = (key: string, nextJenis: JenisTransaksiBku) => {
    setDrafts((prev) =>
      prev.map((d) => (d.localKey === key ? applyJenisAndAmount(d, nextJenis, getTxAmount(d)) : d)),
    );
  };

  const updateDraftAmount = (key: string, nextAmount: number) => {
    setDrafts((prev) =>
      prev.map((d) => (d.localKey === key ? applyJenisAndAmount(d, d.jenis, nextAmount) : d)),
    );
  };

  const selectedDrafts = drafts.filter((d) => d.selected);
  const totalPenerimaan = selectedDrafts.reduce(
    (acc, d) => acc + (d.jenis === 'TARIK_TUNAI' || d.jenis === 'SETOR_TUNAI' ? 0 : d.debit),
    0,
  );
  const totalPengeluaran = selectedDrafts.reduce(
    (acc, d) => acc + (d.jenis === 'TARIK_TUNAI' || d.jenis === 'SETOR_TUNAI' ? 0 : d.kredit),
    0,
  );

  const handleConfirmImport = async () => {
    if (selectedDrafts.length === 0) return;
    setImporting(true);
    try {
      const mStr = String(selectedMonth).padStart(2, '0');
      const cleanTxs = selectedDrafts.map(({ selected: _s, localKey: _k, ...rest }) => {
        if (forceMonth) {
          const dayPart = /^\d{4}-\d{2}-\d{2}$/.test(rest.tanggal) ? rest.tanggal.slice(8, 10) : '15';
          const safeDay = String(Math.min(28, Math.max(1, Number(dayPart) || 15))).padStart(2, '0');
          return {
            ...rest,
            tahunAnggaran,
            bulan: selectedMonth,
            tanggal: `${tahunAnggaran}-${mStr}-${safeDay}`,
          };
        }
        return {
          ...rest,
          tahunAnggaran,
        };
      });
      await onImport(cleanTxs);
      onClose();
    } catch {
      setError('Gagal menyimpan transaksi hasil impor ke BKU.');
    } finally {
      setImporting(false);
    }
  };

  const resetPicker = () => {
    setDrafts([]);
    setSummary(null);
    setError(null);
    setFileName(null);
    if (inputRef.current) inputRef.current.value = '';
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-[1px] flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white border border-slate-200 rounded-xl w-full max-w-6xl max-h-[92vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              Impor Transaksi PDF ke BKU
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Unggah file PDF (cetakan BKU, rekening koran/mutasi bank, nota belanja, atau kwitansi) untuk mengisi Buku Kas Umum otomatis.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup jendela impor PDF BKU"
            className="p-1.5 rounded-md text-slate-500 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="overflow-y-auto p-6 space-y-5 flex-1">
          {error && (
            <div className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 leading-relaxed">
              {error}
            </div>
          )}

          {/* Upload state */}
          {drafts.length === 0 && !parsing && (
            <div className="space-y-4">
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragging(true);
                }}
                onDragLeave={() => setDragging(false)}
                onDrop={handleDrop}
                onClick={() => inputRef.current?.click()}
                className={`border-2 border-dashed rounded-xl px-6 py-12 text-center transition-colors cursor-pointer ${
                  dragging
                    ? 'border-[#0F2942] bg-slate-50'
                    : 'border-slate-300 hover:border-slate-400 bg-slate-50/50'
                }`}
              >
                <div className="mx-auto w-11 h-11 rounded-lg bg-white border border-slate-200 flex items-center justify-center text-[#0F2942] mb-3">
                  <Upload className="w-5 h-5" />
                </div>
                <p className="text-sm font-medium text-slate-900 mb-1">
                  Tarik & lepas file PDF di sini, atau klik untuk memilih
                </p>
                <p className="text-xs text-slate-500">
                  Format .pdf maksimal 12 MB · Mendukung dokumen BKU, mutasi bank, nota belanja, maupun kwitansi
                </p>
                <input
                  ref={inputRef}
                  type="file"
                  accept="application/pdf,.pdf"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) void processFile(file);
                  }}
                />
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50 border border-slate-200 rounded-lg px-4 py-3">
                <div className="flex items-start gap-2.5">
                  <FileText className="w-4 h-4 text-slate-500 mt-0.5 shrink-0" />
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Belum punya file PDF? Unduh contoh Buku Kas Umum ({NAMA_BULAN[selectedMonth - 1]} {tahunAnggaran}) berformat PDF lalu unggah kembali untuk mencoba pengisian otomatis ke BKU.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => downloadSampleBkuPdf(tahunAnggaran, selectedMonth)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-medium text-slate-800 hover:bg-slate-50 cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Unduh Contoh PDF</span>
                </button>
              </div>
            </div>
          )}

          {/* Parsing state */}
          {parsing && (
            <div className="py-16 text-center space-y-3">
              <Loader2 className="w-7 h-7 text-[#0F2942] animate-spin mx-auto" />
              <p className="text-sm font-medium text-slate-900">
                Membaca dokumen {fileName || 'PDF'}...
              </p>
              <p className="text-xs text-slate-500">
                Mengekstrak tanggal, nomor bukti, jenis transaksi, nominal debit/kredit, serta potongan pajak.
              </p>
            </div>
          )}

          {/* Editable Preview Table */}
          {drafts.length > 0 && !parsing && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="text-xs text-slate-600">
                  <span className="font-medium text-slate-900">{fileName}</span>
                  {summary && (
                    <>
                      <span className="mx-1.5" aria-hidden="true">·</span>
                      <span>{summary}</span>
                    </>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-4">
                  <label className="inline-flex items-center gap-1.5 text-xs text-slate-700 cursor-pointer whitespace-nowrap">
                    <input
                      type="checkbox"
                      checked={forceMonth}
                      onChange={(e) => setForceMonth(e.target.checked)}
                      className="rounded border-slate-300"
                    />
                    <span>Catat semua di {NAMA_BULAN[selectedMonth - 1]}</span>
                  </label>
                  <button
                    type="button"
                    onClick={resetPicker}
                    className="text-xs font-medium text-[#0F2942] hover:underline cursor-pointer whitespace-nowrap shrink-0"
                  >
                    Pilih PDF lain
                  </button>
                </div>
              </div>

              <div className="border border-slate-200 rounded-xl overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-left font-medium text-slate-600">
                        <th className="py-2.5 px-3 w-10 text-center">
                          <input
                            type="checkbox"
                            aria-label="Pilih semua baris"
                            checked={selectedDrafts.length === drafts.length}
                            onChange={(e) => {
                              const checked = e.target.checked;
                              setDrafts((prev) => prev.map((d) => ({ ...d, selected: checked })));
                            }}
                            className="rounded border-slate-300"
                          />
                        </th>
                        <th className="py-2.5 px-3 whitespace-nowrap">Tanggal</th>
                        <th className="py-2.5 px-3 whitespace-nowrap">No. Bukti</th>
                        <th className="py-2.5 px-3 whitespace-nowrap">Jenis</th>
                        <th className="py-2.5 px-3 min-w-[200px]">Uraian Transaksi</th>
                        <th className="py-2.5 px-3 whitespace-nowrap">Sumber</th>
                        <th className="py-2.5 px-3 whitespace-nowrap">Metode</th>
                        <th className="py-2.5 px-3 text-right whitespace-nowrap">Nominal (Rp)</th>
                        <th className="py-2.5 px-3 text-right whitespace-nowrap">Pajak</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {drafts.map((row) => (
                        <tr
                          key={row.localKey}
                          className={row.selected ? 'bg-white' : 'bg-slate-50/60 opacity-60'}
                        >
                          <td className="py-2.5 px-3 text-center align-top">
                            <input
                              type="checkbox"
                              checked={row.selected}
                              onChange={(e) =>
                                updateDraft(row.localKey, { selected: e.target.checked })
                              }
                              aria-label={`Pilih ${row.uraian}`}
                              className="rounded border-slate-300 mt-1"
                            />
                          </td>
                          <td className="py-2.5 px-3 align-top">
                            <input
                              type="date"
                              value={row.tanggal}
                              onChange={(e) =>
                                updateDraft(row.localKey, { tanggal: e.target.value })
                              }
                              className="px-2 py-1 font-mono border border-slate-200 rounded-md focus:outline-none focus:border-[#0F2942]"
                            />
                          </td>
                          <td className="py-2.5 px-3 align-top">
                            <input
                              type="text"
                              value={row.noBukti}
                              onChange={(e) =>
                                updateDraft(row.localKey, { noBukti: e.target.value })
                              }
                              className="w-24 px-2 py-1 font-mono border border-slate-200 rounded-md focus:outline-none focus:border-[#0F2942]"
                            />
                          </td>
                          <td className="py-2.5 px-3 align-top">
                            <select
                              value={row.jenis}
                              onChange={(e) =>
                                updateDraftJenis(row.localKey, e.target.value as JenisTransaksiBku)
                              }
                              className="px-2 py-1 border border-slate-200 rounded-md bg-white focus:outline-none focus:border-[#0F2942]"
                            >
                              {JENIS_OPTIONS.map((j) => (
                                <option key={j} value={j}>
                                  {JENIS_BKU_LABEL[j]}
                                </option>
                              ))}
                            </select>
                          </td>
                          <td className="py-2.5 px-3 align-top">
                            <input
                              type="text"
                              value={row.uraian}
                              onChange={(e) =>
                                updateDraft(row.localKey, { uraian: e.target.value })
                              }
                              className="w-full px-2 py-1 border border-slate-200 rounded-md focus:outline-none focus:border-[#0F2942]"
                            />
                            {row.penerima && (
                              <div className="text-[11px] text-slate-500 mt-0.5 truncate">
                                Penerima: {row.penerima}
                              </div>
                            )}
                          </td>
                          <td className="py-2.5 px-3 align-top">
                            <select
                              value={row.sumberDana}
                              onChange={(e) =>
                                updateDraft(row.localKey, {
                                  sumberDana: e.target.value as SumberDana,
                                })
                              }
                              className="px-2 py-1 border border-slate-200 rounded-md bg-white focus:outline-none focus:border-[#0F2942]"
                            >
                              {SUMBER_DANA_OPTIONS.map((o) => (
                                <option key={o.value} value={o.value}>
                                  {o.short}
                                </option>
                              ))}
                            </select>
                          </td>
                          <td className="py-2.5 px-3 align-top">
                            <select
                              value={row.metode}
                              onChange={(e) =>
                                updateDraft(row.localKey, {
                                  metode: e.target.value as MetodePembayaran,
                                })
                              }
                              disabled={row.jenis === 'TARIK_TUNAI' || row.jenis === 'SETOR_TUNAI'}
                              className="px-2 py-1 border border-slate-200 rounded-md bg-white disabled:opacity-60 focus:outline-none focus:border-[#0F2942]"
                            >
                              <option value="BANK">Bank</option>
                              <option value="TUNAI">Tunai</option>
                            </select>
                          </td>
                          <td className="py-2.5 px-3 align-top">
                            <input
                              type="number"
                              min={0}
                              value={getTxAmount(row)}
                              onChange={(e) =>
                                updateDraftAmount(row.localKey, Number(e.target.value) || 0)
                              }
                              className="w-28 text-right font-mono tabular-nums px-2 py-1 border border-slate-200 rounded-md focus:outline-none focus:border-[#0F2942]"
                            />
                          </td>
                          <td className="py-2.5 px-3 align-top text-right font-mono tabular-nums text-slate-700 whitespace-nowrap pt-3">
                            {row.nilaiPajak > 0
                              ? `${row.jenisPajak || 'PPN'} ${formatRupiah(row.nilaiPajak)}`
                              : '-'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600">
                <span>
                  {selectedDrafts.length} dari {drafts.length} transaksi dipilih untuk dimasukkan ke BKU.
                  Pajak belanja otomatis tercatat di Buku Pembantu Pajak.
                </span>
                <div className="flex flex-wrap items-center gap-4 font-mono tabular-nums">
                  <span className="text-emerald-700 font-medium">
                    Penerimaan: {formatRupiah(totalPenerimaan)}
                  </span>
                  <span className="text-slate-900 font-semibold">
                    Pengeluaran: {formatRupiah(totalPengeluaran)}
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-slate-200 bg-slate-50/50 rounded-b-xl">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-slate-700 border border-slate-300 rounded-lg bg-white hover:bg-slate-50 cursor-pointer"
          >
            Batal
          </button>
          {drafts.length > 0 && (
            <button
              type="button"
              onClick={handleConfirmImport}
              disabled={importing || selectedDrafts.length === 0}
              className="inline-flex items-center gap-2 px-5 py-2 text-sm font-medium text-white bg-[#0F2942] rounded-lg hover:bg-[#173B5E] disabled:opacity-60 cursor-pointer whitespace-nowrap"
            >
              <Check className="w-4 h-4" />
              <span>
                {importing ? 'Memasukkan...' : `Masukkan ke BKU (${selectedDrafts.length})`}
              </span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

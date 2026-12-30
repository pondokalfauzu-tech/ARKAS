import { useMemo, useState } from 'react';
import { Check, CheckCircle2, AlertTriangle, X } from 'lucide-react';
import {
  BOSP_2027_RULES,
  buildRkas2027Template,
  evaluateRkas2027Compliance,
  formatRupiah,
  getHonorCapPercent,
} from '../data/arkasCatalog';
import type { RkasItem, SchoolProfile } from '../types/arkas';

interface Rkas2027TemplateModalProps {
  school: SchoolProfile | null;
  onClose: () => void;
  onApply: (
    items: Omit<RkasItem, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>[],
    options: { setTahun2027: boolean; paguReguler: number },
  ) => Promise<void>;
}

export function Rkas2027TemplateModal({
  school,
  onClose,
  onApply,
}: Rkas2027TemplateModalProps) {
  const initialPagu = school?.paguReguler && school.paguReguler > 0 ? school.paguReguler : 120_000_000;
  const [paguInput, setPaguInput] = useState<number>(initialPagu);
  const [excludedIdx, setExcludedIdx] = useState<Set<number>>(() => new Set());
  const [setTahun2027, setSetTahun2027] = useState<boolean>(
    (school?.tahunAnggaran ?? 2026) !== 2027,
  );
  const [applying, setApplying] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const templateRows = useMemo(
    () => buildRkas2027Template(school, paguInput > 0 ? paguInput : 0),
    [school, paguInput],
  );

  const selectedRows = useMemo(
    () => templateRows.filter((_, idx) => !excludedIdx.has(idx)),
    [templateRows, excludedIdx],
  );

  const compliance = useMemo(
    () => evaluateRkas2027Compliance(selectedRows, school, paguInput > 0 ? paguInput : 0),
    [selectedRows, school, paguInput],
  );

  const totalSelected = selectedRows.reduce((s, r) => s + r.totalAnggaran, 0);
  const honorCap = getHonorCapPercent(school?.jenjang, school?.statusSekolah);

  const toggleRow = (idx: number) => {
    setExcludedIdx((prev) => {
      const next = new Set(prev);
      if (next.has(idx)) next.delete(idx);
      else next.add(idx);
      return next;
    });
  };

  const handleConfirm = async () => {
    if (selectedRows.length === 0) return;
    setError(null);
    setApplying(true);
    try {
      const cleanItems: Omit<RkasItem, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>[] =
        selectedRows.map(({ komponenLabel: _k, porsiPersen: _p, ...rest }) => rest);
      await onApply(cleanItems, {
        setTahun2027,
        paguReguler: Math.max(0, Math.round(paguInput)),
      });
      onClose();
    } catch {
      setError('Gagal menerapkan template Kertas Kerja 2027. Silakan coba lagi.');
    } finally {
      setApplying(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-[1px] flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white border border-slate-200 rounded-xl w-full max-w-6xl max-h-[92vh] flex flex-col">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 px-6 py-4 border-b border-slate-200">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              Template Kertas Kerja ARKAS 2027 (Sesuai Pusat)
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Acuan {BOSP_2027_RULES.regulasi} · Jenjang {school?.jenjang ?? 'SD'} ({school?.statusSekolah ?? 'Negeri'}) · Batas honor maks. {honorCap}%
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup template ARKAS 2027"
            className="p-1.5 rounded-md text-slate-500 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="overflow-y-auto p-6 space-y-5 flex-1">
          {error && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
              {error}
            </div>
          )}

          {/* Pagu Input & Compliance Strip */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 bg-slate-50 border border-slate-200 rounded-xl p-4">
            <div className="lg:col-span-4">
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Pagu BOSP Reguler TA 2027 (Rp)
              </label>
              <input
                type="number"
                min={0}
                step={100000}
                value={paguInput}
                onChange={(e) => setPaguInput(Math.max(0, Number(e.target.value) || 0))}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-[#0F2942]"
              />
              <p className="text-[11px] text-slate-500 mt-1">
                Proporsi tiap komponen dihitung otomatis dari pagu di atas.
              </p>
            </div>

            <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="bg-white border border-slate-200 rounded-lg p-3">
                <div className="flex items-center justify-between gap-1 text-[11px] text-slate-500">
                  <span>Honor Non-ASN</span>
                  {compliance.honorOk ? (
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  ) : (
                    <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                  )}
                </div>
                <p
                  className={`text-sm font-semibold font-mono tabular-nums mt-1 ${
                    compliance.honorOk ? 'text-emerald-700' : 'text-amber-700'
                  }`}
                >
                  {compliance.honorPct.toFixed(1).replace('.', ',')}% / maks. {compliance.honorCapPct}%
                </p>
                <p className="text-[11px] font-mono tabular-nums text-slate-500 mt-0.5">
                  {formatRupiah(compliance.honorTotal)}
                </p>
              </div>

              <div className="bg-white border border-slate-200 rounded-lg p-3">
                <div className="flex items-center justify-between gap-1 text-[11px] text-slate-500">
                  <span>Buku Teks / Modul</span>
                  {compliance.bukuOk ? (
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  ) : (
                    <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                  )}
                </div>
                <p
                  className={`text-sm font-semibold font-mono tabular-nums mt-1 ${
                    compliance.bukuOk ? 'text-emerald-700' : 'text-amber-700'
                  }`}
                >
                  {compliance.bukuPct.toFixed(1).replace('.', ',')}% / min. {compliance.bukuMinPct}%
                </p>
                <p className="text-[11px] font-mono tabular-nums text-slate-500 mt-0.5">
                  {formatRupiah(compliance.bukuTotal)}
                </p>
              </div>

              <div className="bg-white border border-slate-200 rounded-lg p-3">
                <div className="flex items-center justify-between gap-1 text-[11px] text-slate-500">
                  <span>Pemeliharaan Sarpras</span>
                  {compliance.sarprasOk ? (
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  ) : (
                    <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                  )}
                </div>
                <p
                  className={`text-sm font-semibold font-mono tabular-nums mt-1 ${
                    compliance.sarprasOk ? 'text-emerald-700' : 'text-amber-700'
                  }`}
                >
                  {compliance.sarprasPct.toFixed(1).replace('.', ',')}% / maks. {compliance.sarprasMaxPct}%
                </p>
                <p className="text-[11px] font-mono tabular-nums text-slate-500 mt-0.5">
                  {formatRupiah(compliance.sarprasTotal)}
                </p>
              </div>
            </div>
          </div>

          {/* Preview Table */}
          <div className="border border-slate-200 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-left font-medium text-slate-600">
                    <th className="py-2.5 px-3 w-10 text-center">
                      <input
                        type="checkbox"
                        aria-label="Pilih semua komponen 2027"
                        checked={excludedIdx.size === 0}
                        onChange={(e) => {
                          if (e.target.checked) setExcludedIdx(new Set());
                          else setExcludedIdx(new Set(templateRows.map((_, i) => i)));
                        }}
                        className="rounded border-slate-300"
                      />
                    </th>
                    <th className="py-2.5 px-3 whitespace-nowrap">Komponen BOSP</th>
                    <th className="py-2.5 px-3 whitespace-nowrap">Kode Kegiatan</th>
                    <th className="py-2.5 px-3 min-w-[230px]">Uraian & Kode Rekening</th>
                    <th className="py-2.5 px-3 text-right whitespace-nowrap">Porsi</th>
                    <th className="py-2.5 px-3 text-right whitespace-nowrap">Vol / Sat</th>
                    <th className="py-2.5 px-3 text-right whitespace-nowrap">Total (Rp)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {templateRows.map((row, idx) => {
                    const included = !excludedIdx.has(idx);
                    return (
                      <tr
                        key={`${row.kodeKegiatan}_${idx}`}
                        className={included ? 'bg-white hover:bg-slate-50/60' : 'bg-slate-50/60 opacity-50'}
                      >
                        <td className="py-2.5 px-3 text-center align-top">
                          <input
                            type="checkbox"
                            checked={included}
                            onChange={() => toggleRow(idx)}
                            aria-label={`Pilih ${row.uraian}`}
                            className="rounded border-slate-300 mt-0.5"
                          />
                        </td>
                        <td className="py-2.5 px-3 align-top text-slate-700 whitespace-nowrap">
                          {row.komponenLabel}
                        </td>
                        <td className="py-2.5 px-3 align-top font-mono text-slate-700 whitespace-nowrap">
                          {row.kodeKegiatan}
                        </td>
                        <td className="py-2.5 px-3 align-top">
                          <div className="font-medium text-slate-900">{row.uraian}</div>
                          <div className="text-[11px] font-mono text-slate-500 mt-0.5">
                            {row.kodeRekening} · {row.kategoriBelanja === 'MODAL' ? 'Modal' : 'Operasi'}
                          </div>
                        </td>
                        <td className="py-2.5 px-3 align-top text-right font-mono tabular-nums text-slate-700 whitespace-nowrap">
                          {row.porsiPersen}%
                        </td>
                        <td className="py-2.5 px-3 align-top text-right font-mono tabular-nums text-slate-600 whitespace-nowrap">
                          {row.volume} {row.satuan}
                        </td>
                        <td className="py-2.5 px-3 align-top text-right font-mono tabular-nums font-semibold text-slate-900 whitespace-nowrap">
                          {formatRupiah(row.totalAnggaran)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
                <tfoot>
                  <tr className="bg-slate-50 border-t border-slate-200 font-semibold">
                    <td colSpan={6} className="py-2.5 px-3 text-right text-slate-700">
                      Total Template Terpilih ({selectedRows.length} rincian)
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-900 whitespace-nowrap">
                      {formatRupiah(totalSelected)}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>

          <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={setTahun2027}
              onChange={(e) => setSetTahun2027(e.target.checked)}
              className="rounded border-slate-300"
            />
            <span>
              Sekaligus atur <strong>Tahun Anggaran</strong> sekolah menjadi <strong>2027</strong> dan simpan Pagu Reguler di atas
            </span>
          </label>
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4 border-t border-slate-200 bg-slate-50/50 rounded-b-xl">
          <p className="text-[11px] text-slate-500">
            Seluruh rincian masuk sebagai <strong>Draf</strong> dan bisa diubah/disesuaikan sesuai Rapor Pendidikan sekolah.
          </p>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-700 border border-slate-300 rounded-lg bg-white hover:bg-slate-50 cursor-pointer"
            >
              Batal
            </button>
            <button
              type="button"
              onClick={handleConfirm}
              disabled={applying || selectedRows.length === 0}
              className="inline-flex items-center gap-2 px-5 py-2 text-sm font-medium text-white bg-[#0F2942] rounded-lg hover:bg-[#173B5E] disabled:opacity-60 cursor-pointer whitespace-nowrap"
            >
              <Check className="w-4 h-4" />
              <span>
                {applying
                  ? 'Menerapkan...'
                  : `Terapkan ke Kertas Kerja (${selectedRows.length})`}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

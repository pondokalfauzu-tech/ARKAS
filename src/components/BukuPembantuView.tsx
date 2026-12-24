import { useState } from 'react';
import { Check, X } from 'lucide-react';
import { formatRupiah, formatTanggalId, JENIS_BKU_LABEL, NAMA_BULAN } from '../data/arkasCatalog';
import type { BkuRowWithBalance } from '../lib/ledger';
import type { MonthlyPeriod, TaxEntry } from '../types/arkas';

type SubTab = 'tunai' | 'bank' | 'pajak' | 'penutupan';

interface BukuPembantuViewProps {
  rowsWithBalance: BkuRowWithBalance[];
  pajakEntries: TaxEntry[];
  periods: MonthlyPeriod[];
  onSettleTax: (tax: TaxEntry, ntpn: string, tanggalSetor: string) => Promise<void>;
}

export function BukuPembantuView({
  rowsWithBalance,
  pajakEntries,
  periods,
  onSettleTax,
}: BukuPembantuViewProps) {
  const [tab, setTab] = useState<SubTab>('tunai');
  const [settlingTax, setSettlingTax] = useState<TaxEntry | null>(null);
  const [ntpn, setNtpn] = useState('');
  const [tanggalSetor, setTanggalSetor] = useState(new Date().toISOString().slice(0, 10));
  const [saving, setSaving] = useState(false);

  const tunaiRows = rowsWithBalance.filter((r) => r.tunaiDelta !== 0);
  const bankRows = rowsWithBalance.filter((r) => r.bankDelta !== 0);

  const pajakTotal = pajakEntries.reduce((s, p) => s + p.nilaiPajak, 0);
  const pajakLunas = pajakEntries
    .filter((p) => p.status === 'SUDAH_SETOR')
    .reduce((s, p) => s + p.nilaiPajak, 0);

  const handleSettle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settlingTax) return;
    setSaving(true);
    try {
      await onSettleTax(settlingTax, ntpn.trim() || 'NTPN-TERCATAT', tanggalSetor);
      setSettlingTax(null);
      setNtpn('');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <p className="text-xs text-slate-500 mb-1">
            <span>Penatausahaan</span>
            <span className="mx-1.5" aria-hidden="true">·</span>
            <span>Buku Pembantu Otomatis</span>
          </p>
          <h1 className="text-2xl font-semibold text-slate-900 tracking-tight">
            Buku Pembantu Kas, Bank & Pajak
          </h1>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg overflow-x-auto shrink-0">
          {(
            [
              { id: 'tunai', label: 'Kas Tunai' },
              { id: 'bank', label: 'Bank' },
              { id: 'pajak', label: 'Pajak' },
              { id: 'penutupan', label: 'Penutupan Kas' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                tab === item.id
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {tab === 'tunai' && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          {tunaiRows.length === 0 ? (
            <div className="px-6 py-12 text-center text-sm text-slate-500">
              Belum ada mutasi kas tunai tercatat.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/70 text-left text-xs font-medium text-slate-500">
                    <th className="py-3 px-4">Tanggal</th>
                    <th className="py-3 px-4">No. Bukti</th>
                    <th className="py-3 px-4">Uraian</th>
                    <th className="py-3 px-4 text-right">Masuk</th>
                    <th className="py-3 px-4 text-right">Keluar</th>
                    <th className="py-3 px-4 text-right">Saldo Tunai</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {tunaiRows.map((row) => (
                    <tr key={row.id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-4 text-xs font-mono tabular-nums text-slate-600 whitespace-nowrap">
                        {formatTanggalId(row.tanggal)}
                      </td>
                      <td className="py-3 px-4 text-xs font-mono text-slate-700 whitespace-nowrap">
                        {row.noBukti}
                      </td>
                      <td className="py-3 px-4">
                        <div className="text-slate-900">{row.uraian}</div>
                        <div className="text-xs text-slate-500">{JENIS_BKU_LABEL[row.jenis]}</div>
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-emerald-700 whitespace-nowrap">
                        {row.tunaiDelta > 0 ? formatRupiah(row.tunaiDelta) : '-'}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-900 whitespace-nowrap">
                        {row.tunaiDelta < 0 ? formatRupiah(Math.abs(row.tunaiDelta)) : '-'}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums font-medium text-slate-900 whitespace-nowrap">
                        {formatRupiah(row.saldoTunai)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {tab === 'bank' && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          {bankRows.length === 0 ? (
            <div className="px-6 py-12 text-center text-sm text-slate-500">
              Belum ada mutasi rekening bank tercatat.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/70 text-left text-xs font-medium text-slate-500">
                    <th className="py-3 px-4">Tanggal</th>
                    <th className="py-3 px-4">No. Bukti</th>
                    <th className="py-3 px-4">Uraian</th>
                    <th className="py-3 px-4 text-right">Masuk</th>
                    <th className="py-3 px-4 text-right">Keluar</th>
                    <th className="py-3 px-4 text-right">Saldo Bank</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {bankRows.map((row) => (
                    <tr key={row.id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-4 text-xs font-mono tabular-nums text-slate-600 whitespace-nowrap">
                        {formatTanggalId(row.tanggal)}
                      </td>
                      <td className="py-3 px-4 text-xs font-mono text-slate-700 whitespace-nowrap">
                        {row.noBukti}
                      </td>
                      <td className="py-3 px-4">
                        <div className="text-slate-900">{row.uraian}</div>
                        <div className="text-xs text-slate-500">{JENIS_BKU_LABEL[row.jenis]}</div>
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-emerald-700 whitespace-nowrap">
                        {row.bankDelta > 0 ? formatRupiah(row.bankDelta) : '-'}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-900 whitespace-nowrap">
                        {row.bankDelta < 0 ? formatRupiah(Math.abs(row.bankDelta)) : '-'}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums font-medium text-slate-900 whitespace-nowrap">
                        {formatRupiah(row.saldoBank)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {tab === 'pajak' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 bg-white border border-slate-200 rounded-xl p-4">
            <div>
              <p className="text-xs text-slate-500">Total Pajak Dipungut</p>
              <p className="text-lg font-semibold font-mono tabular-nums text-slate-900 mt-0.5">
                {formatRupiah(pajakTotal)}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Sudah Disetor</p>
              <p className="text-lg font-semibold font-mono tabular-nums text-emerald-700 mt-0.5">
                {formatRupiah(pajakLunas)}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Belum Disetor</p>
              <p
                className={`text-lg font-semibold font-mono tabular-nums mt-0.5 ${
                  pajakTotal - pajakLunas > 0 ? 'text-amber-700' : 'text-emerald-700'
                }`}
              >
                {formatRupiah(Math.max(0, pajakTotal - pajakLunas))}
              </p>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            {pajakEntries.length === 0 ? (
              <div className="px-6 py-12 text-center text-sm text-slate-500">
                Belum ada catatan pungutan pajak. Centang opsi pajak saat mencatat belanja di BKU.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50/70 text-left text-xs font-medium text-slate-500">
                      <th className="py-3 px-4">Tanggal</th>
                      <th className="py-3 px-4">No. Bukti</th>
                      <th className="py-3 px-4">Uraian & Jenis</th>
                      <th className="py-3 px-4 text-right">DPP</th>
                      <th className="py-3 px-4 text-right">Nilai Pajak</th>
                      <th className="py-3 px-4">Status / NTPN</th>
                      <th className="py-3 px-4 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {pajakEntries.map((p) => (
                      <tr key={p.id} className="hover:bg-slate-50/70">
                        <td className="py-3 px-4 text-xs font-mono tabular-nums text-slate-600 whitespace-nowrap">
                          {formatTanggalId(p.tanggal)}
                        </td>
                        <td className="py-3 px-4 text-xs font-mono text-slate-700 whitespace-nowrap">
                          {p.noBukti}
                        </td>
                        <td className="py-3 px-4">
                          <div className="text-slate-900">{p.uraian}</div>
                          <div className="text-xs text-slate-500">
                            {p.jenisPajak} · Tarif {p.tarifPersen}%
                          </div>
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums text-xs text-slate-600 whitespace-nowrap">
                          {formatRupiah(p.dpp)}
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums font-medium text-slate-900 whitespace-nowrap">
                          {formatRupiah(p.nilaiPajak)}
                        </td>
                        <td className="py-3 px-4 text-xs whitespace-nowrap">
                          {p.status === 'SUDAH_SETOR' ? (
                            <div>
                              <span className="text-emerald-700 font-medium">Sudah Setor</span>
                              <div className="text-slate-500 font-mono">{p.ntpn}</div>
                            </div>
                          ) : (
                            <span className="text-amber-700 font-medium">Belum Setor</span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          {p.status === 'BELUM_SETOR' && (
                            <button
                              type="button"
                              onClick={() => {
                                setSettlingTax(p);
                                setNtpn('');
                                setTanggalSetor(new Date().toISOString().slice(0, 10));
                              }}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#0F2942] border border-slate-300 rounded-md hover:bg-slate-50 cursor-pointer"
                            >
                              <Check className="w-3.5 h-3.5" />
                              Catat Setor
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {tab === 'penutupan' && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          {periods.length === 0 ? (
            <div className="px-6 py-12 text-center text-sm text-slate-500">
              Belum ada riwayat penutupan kas bulanan.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/70 text-left text-xs font-medium text-slate-500">
                    <th className="py-3 px-4">Periode</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Saldo Bank</th>
                    <th className="py-3 px-4 text-right">Saldo Tunai</th>
                    <th className="py-3 px-4 text-right">Kas Fisik</th>
                    <th className="py-3 px-4 text-right">Selisih</th>
                    <th className="py-3 px-4">Catatan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {periods.map((per) => (
                    <tr key={per.id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-4 font-medium text-slate-900 whitespace-nowrap">
                        {NAMA_BULAN[per.bulan - 1]} {per.tahunAnggaran}
                      </td>
                      <td className="py-3 px-4 text-xs whitespace-nowrap">
                        <span
                          className={
                            per.status === 'TUTUP'
                              ? 'text-emerald-700 font-medium'
                              : 'text-slate-600'
                          }
                        >
                          {per.status === 'TUTUP' ? 'Ditutup' : 'Aktif'}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums whitespace-nowrap">
                        {formatRupiah(per.saldoAkhirBank)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums whitespace-nowrap">
                        {formatRupiah(per.saldoAkhirTunai)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums whitespace-nowrap">
                        {formatRupiah(per.kasOpnameFisik)}
                      </td>
                      <td
                        className={`py-3 px-4 text-right font-mono tabular-nums whitespace-nowrap ${
                          per.selisih === 0 ? 'text-emerald-700' : 'text-red-700'
                        }`}
                      >
                        {formatRupiah(per.selisih)}
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-600 max-w-xs truncate">
                        {per.catatan || '-'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Settle Tax Modal */}
      {settlingTax && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-[1px] flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-xl w-full max-w-md">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
              <h2 className="text-base font-semibold text-slate-900">Catat Setoran Pajak</h2>
              <button
                type="button"
                onClick={() => setSettlingTax(null)}
                className="p-1.5 rounded-md text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSettle} className="p-6 space-y-4">
              <div className="text-xs text-slate-600 border-b border-slate-200 pb-3">
                <p className="font-medium text-slate-900 text-sm mb-1">{settlingTax.uraian}</p>
                <p className="font-mono tabular-nums">
                  {settlingTax.jenisPajak} · Nilai setor: {formatRupiah(settlingTax.nilaiPajak)}
                </p>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Nomor NTPN / Kode Billing
                </label>
                <input
                  type="text"
                  required
                  value={ntpn}
                  onChange={(e) => setNtpn(e.target.value)}
                  placeholder="Contoh: A4F92B8C1E03D712"
                  className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:border-[#0F2942]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Tanggal Setor
                </label>
                <input
                  type="date"
                  required
                  value={tanggalSetor}
                  onChange={(e) => setTanggalSetor(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:border-[#0F2942]"
                />
              </div>
              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setSettlingTax(null)}
                  className="px-4 py-2 text-sm font-medium border border-slate-300 rounded-lg text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 text-sm font-medium bg-[#0F2942] text-white rounded-lg hover:bg-[#173B5E] disabled:opacity-60 cursor-pointer"
                >
                  {saving ? 'Menyimpan...' : 'Simpan Bukti Setor'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

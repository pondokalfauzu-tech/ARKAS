import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowRight, Database } from 'lucide-react';
import {
  formatCompactRupiah,
  formatRupiah,
  formatTanggalId,
  JENIS_BKU_LABEL,
  NAMA_BULAN,
  SUMBER_DANA_LABEL,
} from '../data/arkasCatalog';
import type { LedgerSummary } from '../lib/ledger';
import type { MonthlyPeriod, NavSection, SchoolProfile } from '../types/arkas';

interface DashboardViewProps {
  school: SchoolProfile | null;
  ledger: LedgerSummary;
  periods: MonthlyPeriod[];
  onNavigate: (section: NavSection) => void;
  onSeedDemo: () => Promise<void>;
  seeding: boolean;
}

export function DashboardView({
  school,
  ledger,
  periods,
  onNavigate,
  onSeedDemo,
  seeding,
}: DashboardViewProps) {
  const hasAnyData = ledger.totalRkas > 0 || ledger.rowsWithBalance.length > 0;
  const closedMonths = periods.filter((p) => p.status === 'TUTUP').map((p) => p.bulan);
  const activeMonth =
    periods.find((p) => p.status === 'AKTIF')?.bulan ??
    (closedMonths.length > 0 ? Math.min(12, Math.max(...closedMonths) + 1) : 1);

  const pieData = [
    { name: 'Belanja Operasi', value: ledger.belanjaOperasi || ledger.rkasOperasi, color: '#0F2942' },
    { name: 'Belanja Modal', value: ledger.belanjaModal || ledger.rkasModal, color: '#475569' },
  ].filter((d) => d.value > 0);

  const isRealizedPie = ledger.totalBelanja > 0;

  const recentTx = [...ledger.rowsWithBalance].reverse().slice(0, 6);
  const sisaPagu = Math.max(0, ledger.totalPagu - ledger.totalRkas);

  const sourceBreakdown = [
    {
      key: 'BOS_REGULER' as const,
      pagu: ledger.paguBySource.BOS_REGULER,
      rkas: ledger.rkasBySource.BOS_REGULER,
      realisasi: ledger.belanjaBySource.BOS_REGULER,
    },
    {
      key: 'BOS_KINERJA' as const,
      pagu: ledger.paguBySource.BOS_KINERJA,
      rkas: ledger.rkasBySource.BOS_KINERJA,
      realisasi: ledger.belanjaBySource.BOS_KINERJA,
    },
    {
      key: 'SILPA' as const,
      pagu: ledger.paguBySource.SILPA,
      rkas: ledger.rkasBySource.SILPA,
      realisasi: ledger.belanjaBySource.SILPA,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header summary strip */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <p className="text-xs text-slate-500 mb-1">
            <span>{school?.jenjang ?? 'Satuan Pendidikan'}</span>
            <span className="mx-1.5" aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">NPSN {school?.npsn ?? '-'}</span>
            <span className="mx-1.5" aria-hidden="true">·</span>
            <span>TA {school?.tahunAnggaran ?? 2026}</span>
            <span className="mx-1.5" aria-hidden="true">·</span>
            <span>Periode Aktif {NAMA_BULAN[activeMonth - 1]}</span>
          </p>
          <h1 className="text-2xl font-semibold text-slate-900 tracking-tight">
            {school?.namaSekolah ?? 'Profil Sekolah Belum Lengkap'}
          </h1>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          {!hasAnyData && (
            <button
              type="button"
              onClick={onSeedDemo}
              disabled={seeding}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-300 bg-white text-slate-800 text-sm font-medium hover:bg-slate-50 disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Database className="w-4 h-4 text-slate-500" />
              <span>{seeding ? 'Memuat...' : 'Muat Data Contoh'}</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => onNavigate('rkas')}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#0F2942] text-white text-sm font-medium hover:bg-[#173B5E] transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <span>Buka Kertas Kerja</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Onboarding hint if completely empty */}
      {!hasAnyData && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="max-w-2xl">
            <h2 className="text-base font-semibold text-slate-900 mb-1">
              Siap memulai Tahun Anggaran {school?.tahunAnggaran ?? 2026}
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              Belum ada kegiatan RKAS atau transaksi BKU yang tercatat. Anda dapat mengisi data sekolah sendiri melalui menu Kertas Kerja, atau memuat data contoh SD Negeri Nusantara 01 untuk meninjau alur ARKAS 4.3.3.
            </p>
          </div>
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('pengaturan')}
              className="px-4 py-2 rounded-lg border border-slate-200 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              Atur Pagu
            </button>
            <button
              type="button"
              onClick={onSeedDemo}
              disabled={seeding}
              className="px-4 py-2 rounded-lg bg-slate-900 text-white text-sm font-medium hover:bg-slate-800 disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              {seeding ? 'Menyiapkan Data...' : 'Gunakan Data Contoh'}
            </button>
          </div>
        </div>
      )}

      {/* 4-column primary KPI row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500 mb-2">Total Pagu BOSP</p>
          <p className="text-xl font-semibold text-slate-900 font-mono tabular-nums">
            {formatRupiah(ledger.totalPagu)}
          </p>
          <p className="text-xs text-slate-500 mt-2">
            Sisa belum direncanakan:{' '}
            <span className="font-mono tabular-nums text-slate-700">
              {formatCompactRupiah(sisaPagu)}
            </span>
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500 mb-2">Total Rencana (RKAS)</p>
          <p className="text-xl font-semibold text-slate-900 font-mono tabular-nums">
            {formatRupiah(ledger.totalRkas)}
          </p>
          <p className="text-xs text-slate-500 mt-2">
            Alokasi dari pagu:{' '}
            <span className="font-mono tabular-nums text-slate-700">
              {ledger.rencanaPersen.toFixed(1)}%
            </span>
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500 mb-2">Realisasi Belanja (BKU)</p>
          <p className="text-xl font-semibold text-slate-900 font-mono tabular-nums">
            {formatRupiah(ledger.totalBelanja)}
          </p>
          <p className="text-xs text-slate-500 mt-2">
            Tingkat serapan:{' '}
            <span className="font-mono tabular-nums text-emerald-700 font-medium">
              {ledger.serapanPersen.toFixed(1)}%
            </span>
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500 mb-2">Saldo Kas Saat Ini</p>
          <p className="text-xl font-semibold text-slate-900 font-mono tabular-nums">
            {formatRupiah(ledger.saldoTotal)}
          </p>
          <p className="text-xs text-slate-500 mt-2 font-mono tabular-nums">
            Bank {formatCompactRupiah(ledger.saldoBank)} · Tunai {formatCompactRupiah(ledger.saldoTunai)}
          </p>
        </div>
      </div>

      {/* Main charts row */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="xl:col-span-2 bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-5">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Rencana vs Realisasi Bulanan
              </h2>
              <p className="text-xs text-slate-500">
                Perbandingan distribusi anggaran RKAS terhadap belanja BKU Januari–Desember
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs text-slate-600">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-slate-300" />
                Rencana
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-[#0F2942]" />
                Realisasi
              </span>
            </div>
          </div>

          <div className="h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={ledger.monthlyStats}
                margin={{ top: 8, right: 8, left: 0, bottom: 0 }}
                barGap={2}
              >
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis
                  dataKey="label"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#64748b', fontSize: 12 }}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#64748b', fontSize: 11 }}
                  tickFormatter={(v) => (v >= 1_000_000 ? `${Math.round(v / 1_000_000)}Jt` : `${Math.round(v / 1_000)}Rb`)}
                  width={48}
                />
                <Tooltip
                  cursor={{ fill: '#f1f5f9' }}
                  formatter={(value) => formatRupiah(Number(value))}
                  contentStyle={{
                    borderRadius: '8px',
                    border: '1px solid #e2e8f0',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="rencana" name="Rencana RKAS" fill="#cbd5e1" radius={[3, 3, 0, 0]} maxBarSize={18} />
                <Bar dataKey="realisasi" name="Realisasi BKU" fill="#0F2942" radius={[3, 3, 0, 0]} maxBarSize={18} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Composition Donut */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col">
          <div className="mb-4">
            <h2 className="text-base font-semibold text-slate-900">Komposisi Belanja</h2>
            <p className="text-xs text-slate-500">
              {isRealizedPie ? 'Berdasarkan realisasi BKU berjalan' : 'Berdasarkan rencana RKAS'}
            </p>
          </div>

          {pieData.length === 0 ? (
            <div className="flex-1 flex items-center justify-center text-xs text-slate-500 min-h-[180px]">
              Belum ada rincian belanja.
            </div>
          ) : (
            <div className="h-[180px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={52}
                    outerRadius={76}
                    paddingAngle={2}
                  >
                    {pieData.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(value) => formatRupiah(Number(value))} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}

          <div className="space-y-3 mt-auto pt-4 border-t border-slate-100">
            <div className="flex items-center justify-between text-sm">
              <span className="flex items-center gap-2 text-slate-600">
                <span className="w-2.5 h-2.5 rounded-xs bg-[#0F2942]" />
                Belanja Operasi
              </span>
              <span className="font-mono tabular-nums font-medium text-slate-900">
                {formatCompactRupiah(isRealizedPie ? ledger.belanjaOperasi : ledger.rkasOperasi)}
              </span>
            </div>
            <div className="flex items-center justify-between text-sm">
              <span className="flex items-center gap-2 text-slate-600">
                <span className="w-2.5 h-2.5 rounded-xs bg-slate-600" />
                Belanja Modal
              </span>
              <span className="font-mono tabular-nums font-medium text-slate-900">
                {formatCompactRupiah(isRealizedPie ? ledger.belanjaModal : ledger.rkasModal)}
              </span>
            </div>
            <div className="flex items-center justify-between text-xs pt-2 border-t border-slate-100 text-slate-500">
              <span>Pajak belum disetor</span>
              <span
                className={`font-mono tabular-nums font-medium ${
                  ledger.pajakBelumSetor > 0 ? 'text-amber-700' : 'text-emerald-700'
                }`}
              >
                {formatRupiah(ledger.pajakBelumSetor)}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom 2-column: Source Fund Breakdown + Recent BKU */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold text-slate-900">Realisasi per Sumber Dana</h2>
          </div>
          <div className="divide-y divide-slate-100">
            {sourceBreakdown.map((src) => {
              const pct = src.pagu > 0 ? Math.min(100, (src.realisasi / src.pagu) * 100) : 0;
              return (
                <div key={src.key} className="py-3.5 first:pt-0 last:pb-0">
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-sm font-medium text-slate-800">
                      {SUMBER_DANA_LABEL[src.key]}
                    </span>
                    <span className="text-xs font-mono tabular-nums text-slate-600">
                      {pct.toFixed(1)}%
                    </span>
                  </div>
                  <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden mb-2">
                    <div
                      className="h-full bg-[#0F2942] rounded-full transition-transform duration-300 origin-left"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-xs text-slate-500 font-mono tabular-nums">
                    <span>Realisasi {formatCompactRupiah(src.realisasi)}</span>
                    <span>Pagu {formatCompactRupiah(src.pagu)}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="xl:col-span-2 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200">
            <div>
              <h2 className="text-base font-semibold text-slate-900">Transaksi BKU Terbaru</h2>
              <p className="text-xs text-slate-500">Ringkasan mutasi kas dan belanja terakhir</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('bku')}
              className="text-xs font-medium text-[#0F2942] hover:underline cursor-pointer whitespace-nowrap shrink-0"
            >
              Lihat semua
            </button>
          </div>

          {recentTx.length === 0 ? (
            <div className="px-5 py-12 text-center text-sm text-slate-500">
              Belum ada transaksi pada Buku Kas Umum.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/70 text-left text-xs font-medium text-slate-500">
                    <th className="py-2.5 px-4 whitespace-nowrap">Tanggal</th>
                    <th className="py-2.5 px-4 whitespace-nowrap">No. Bukti</th>
                    <th className="py-2.5 px-4">Uraian</th>
                    <th className="py-2.5 px-4 text-right whitespace-nowrap">Mutasi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {recentTx.map((tx) => {
                    const isIn = tx.debit > 0 && tx.jenis !== 'TARIK_TUNAI' && tx.jenis !== 'SETOR_TUNAI';
                    const isTransfer = tx.jenis === 'TARIK_TUNAI' || tx.jenis === 'SETOR_TUNAI';
                    const amount = isTransfer ? Math.max(tx.debit, tx.kredit) : isIn ? tx.debit : tx.kredit;
                    return (
                      <tr key={tx.id} className="hover:bg-slate-50/70">
                        <td className="py-2.5 px-4 text-xs text-slate-600 whitespace-nowrap font-mono tabular-nums">
                          {formatTanggalId(tx.tanggal)}
                        </td>
                        <td className="py-2.5 px-4 text-xs font-mono text-slate-700 whitespace-nowrap">
                          {tx.noBukti}
                        </td>
                        <td className="py-2.5 px-4 text-slate-800 max-w-xs truncate">
                          <div className="truncate">{tx.uraian}</div>
                          <div className="text-xs text-slate-500">
                            {JENIS_BKU_LABEL[tx.jenis]} · {tx.metode === 'BANK' ? 'Non-Tunai' : 'Tunai'}
                          </div>
                        </td>
                        <td
                          className={`py-2.5 px-4 text-right font-mono tabular-nums font-medium whitespace-nowrap ${
                            isTransfer
                              ? 'text-slate-600'
                              : isIn
                              ? 'text-emerald-700'
                              : 'text-slate-900'
                          }`}
                        >
                          {isTransfer ? '' : isIn ? '+' : '-'}
                          {formatRupiah(amount)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

import { useState } from 'react';
import { Download, Printer } from 'lucide-react';
import {
  downloadCsv,
  formatRupiah,
  formatTanggalId,
  JENIS_BKU_LABEL,
  NAMA_BULAN,
  SUMBER_DANA_LABEL,
} from '../data/arkasCatalog';
import type { LedgerSummary } from '../lib/ledger';
import type { RkasItem, SchoolProfile, TaxEntry } from '../types/arkas';

type ReportType = 'rkas' | 'bku' | 'realisasi' | 'pajak';

interface LaporanViewProps {
  school: SchoolProfile | null;
  rkasItems: RkasItem[];
  ledger: LedgerSummary;
  pajakEntries: TaxEntry[];
}

export function LaporanView({ school, rkasItems, ledger, pajakEntries }: LaporanViewProps) {
  const [reportType, setReportType] = useState<ReportType>('rkas');
  const tahun = school?.tahunAnggaran ?? 2026;

  const handleExportCsv = () => {
    if (reportType === 'rkas') {
      downloadCsv(
        `RKAS_${school?.npsn ?? 'sekolah'}_${tahun}.csv`,
        ['Kode Kegiatan', 'Kegiatan', 'Kode Rekening', 'Kategori', 'Uraian', 'Sumber Dana', 'Volume', 'Satuan', 'Harga Satuan', 'Total Anggaran', 'Status'],
        rkasItems.map((i) => [
          i.kodeKegiatan,
          i.namaKegiatan,
          i.kodeRekening,
          i.kategoriBelanja,
          i.uraian,
          SUMBER_DANA_LABEL[i.sumberDana],
          i.volume,
          i.satuan,
          i.hargaSatuan,
          i.totalAnggaran,
          i.status,
        ]),
      );
    } else if (reportType === 'bku') {
      downloadCsv(
        `BKU_${school?.npsn ?? 'sekolah'}_${tahun}.csv`,
        ['Tanggal', 'Bulan', 'No Bukti', 'Jenis', 'Uraian', 'Sumber Dana', 'Metode', 'Penerimaan', 'Pengeluaran', 'Saldo Total'],
        ledger.rowsWithBalance.map((r) => [
          r.tanggal,
          NAMA_BULAN[r.bulan - 1],
          r.noBukti,
          JENIS_BKU_LABEL[r.jenis],
          r.uraian,
          SUMBER_DANA_LABEL[r.sumberDana],
          r.metode,
          r.debit,
          r.kredit,
          r.saldoTotal,
        ]),
      );
    } else if (reportType === 'pajak') {
      downloadCsv(
        `PAJAK_${school?.npsn ?? 'sekolah'}_${tahun}.csv`,
        ['Tanggal', 'No Bukti', 'Jenis Pajak', 'Uraian', 'DPP', 'Tarif (%)', 'Nilai Pajak', 'Status', 'NTPN', 'Tanggal Setor'],
        pajakEntries.map((p) => [
          p.tanggal,
          p.noBukti,
          p.jenisPajak,
          p.uraian,
          p.dpp,
          p.tarifPersen,
          p.nilaiPajak,
          p.status,
          p.ntpn ?? '',
          p.tanggalSetor ?? '',
        ]),
      );
    } else {
      downloadCsv(
        `REALISASI_SNP_${school?.npsn ?? 'sekolah'}_${tahun}.csv`,
        ['Standar Nasional Pendidikan', 'Anggaran RKAS', 'Realisasi BKU', 'Sisa Anggaran'],
        ledger.snpStats.map((s) => [s.snp, s.rencana, s.realisasi, Math.max(0, s.rencana - s.realisasi)]),
      );
    }
  };

  const reportTitle: Record<ReportType, string> = {
    rkas: 'LEMBAR KERTAS KERJA RKAS',
    bku: 'BUKU KAS UMUM (BKU)',
    realisasi: 'REKAPITULASI REALISASI PENGGUNAAN DANA BOSP PER SNP',
    pajak: 'BUKU PEMBANTU PAJAK',
  };

  return (
    <div className="space-y-6">
      <div className="no-print flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <p className="text-xs text-slate-500 mb-1">
            <span>Pelaporan</span>
            <span className="mx-1.5" aria-hidden="true">·</span>
            <span>Format Resmi Standar ARKAS 4.3.3</span>
          </p>
          <h1 className="text-2xl font-semibold text-slate-900 tracking-tight">
            Laporan & Cetak Dokumen
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-300 bg-white text-slate-700 text-sm font-medium hover:bg-slate-50 cursor-pointer whitespace-nowrap shrink-0"
          >
            <Download className="w-4 h-4" />
            <span>Unduh CSV</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#0F2942] text-white text-sm font-medium hover:bg-[#173B5E] cursor-pointer whitespace-nowrap shrink-0"
          >
            <Printer className="w-4 h-4" />
            <span>Cetak Dokumen</span>
          </button>
        </div>
      </div>

      {/* Report selector tabs */}
      <div className="no-print flex items-center gap-1 p-1 bg-slate-100 rounded-lg w-fit overflow-x-auto max-w-full">
        {(
          [
            { id: 'rkas', label: 'Kertas Kerja RKAS' },
            { id: 'bku', label: 'Buku Kas Umum' },
            { id: 'realisasi', label: 'Realisasi per SNP' },
            { id: 'pajak', label: 'Rekap Pajak' },
          ] as const
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setReportType(item.id)}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              reportType === item.id
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* Printable Official Document Sheet */}
      <div className="print-area bg-white border border-slate-200 rounded-xl p-8 lg:p-10 space-y-6">
        {/* Letterhead */}
        <div className="text-center border-b-2 border-slate-900 pb-4">
          <h2 className="text-lg font-bold tracking-tight text-slate-900 uppercase">
            {reportTitle[reportType]}
          </h2>
          <p className="text-sm font-semibold text-slate-800 mt-1">
            {school?.namaSekolah ?? 'Satuan Pendidikan'}
          </p>
          <p className="text-xs text-slate-600 mt-0.5 font-mono tabular-nums">
            NPSN: {school?.npsn ?? '-'} · Tahun Anggaran {tahun}
          </p>
          <p className="text-xs text-slate-500 mt-0.5">
            {[school?.alamat, school?.kecamatan, school?.kabupaten, school?.provinsi]
              .filter(Boolean)
              .join(', ') || 'Alamat sekolah belum diatur'}
          </p>
        </div>

        {/* Report Body */}
        {reportType === 'rkas' && (
          <div className="overflow-x-auto">
            <table className="w-full text-xs border-collapse">
              <thead>
                <tr className="border-y border-slate-400 bg-slate-50 text-left">
                  <th className="py-2 px-2">Kode Keg.</th>
                  <th className="py-2 px-2">Kode Rekening</th>
                  <th className="py-2 px-2">Uraian Belanja</th>
                  <th className="py-2 px-2">Sumber Dana</th>
                  <th className="py-2 px-2 text-right">Volume</th>
                  <th className="py-2 px-2 text-right">Harga Satuan</th>
                  <th className="py-2 px-2 text-right">Jumlah</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {rkasItems.map((i) => (
                  <tr key={i.id}>
                    <td className="py-2 px-2 font-mono">{i.kodeKegiatan}</td>
                    <td className="py-2 px-2 font-mono">{i.kodeRekening}</td>
                    <td className="py-2 px-2">{i.uraian}</td>
                    <td className="py-2 px-2">{SUMBER_DANA_LABEL[i.sumberDana]}</td>
                    <td className="py-2 px-2 text-right font-mono tabular-nums">
                      {i.volume} {i.satuan}
                    </td>
                    <td className="py-2 px-2 text-right font-mono tabular-nums">
                      {formatRupiah(i.hargaSatuan)}
                    </td>
                    <td className="py-2 px-2 text-right font-mono tabular-nums font-medium">
                      {formatRupiah(i.totalAnggaran)}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="border-y-2 border-slate-900 font-semibold bg-slate-50">
                  <td colSpan={6} className="py-2.5 px-2 text-right">
                    TOTAL ANGGARAN RKAS
                  </td>
                  <td className="py-2.5 px-2 text-right font-mono tabular-nums">
                    {formatRupiah(ledger.totalRkas)}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        )}

        {reportType === 'bku' && (
          <div className="overflow-x-auto">
            <table className="w-full text-xs border-collapse">
              <thead>
                <tr className="border-y border-slate-400 bg-slate-50 text-left">
                  <th className="py-2 px-2">Tanggal</th>
                  <th className="py-2 px-2">No. Bukti</th>
                  <th className="py-2 px-2">Uraian</th>
                  <th className="py-2 px-2 text-right">Penerimaan</th>
                  <th className="py-2 px-2 text-right">Pengeluaran</th>
                  <th className="py-2 px-2 text-right">Saldo</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {ledger.rowsWithBalance.map((r) => (
                  <tr key={r.id}>
                    <td className="py-2 px-2 font-mono tabular-nums whitespace-nowrap">
                      {formatTanggalId(r.tanggal)}
                    </td>
                    <td className="py-2 px-2 font-mono whitespace-nowrap">{r.noBukti}</td>
                    <td className="py-2 px-2">{r.uraian}</td>
                    <td className="py-2 px-2 text-right font-mono tabular-nums">
                      {r.debit > 0 ? formatRupiah(r.debit) : '-'}
                    </td>
                    <td className="py-2 px-2 text-right font-mono tabular-nums">
                      {r.kredit > 0 ? formatRupiah(r.kredit) : '-'}
                    </td>
                    <td className="py-2 px-2 text-right font-mono tabular-nums font-medium">
                      {formatRupiah(r.saldoTotal)}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="border-y-2 border-slate-900 font-semibold bg-slate-50">
                  <td colSpan={3} className="py-2.5 px-2 text-right">
                    SALDO AKHIR KAS (BANK + TUNAI)
                  </td>
                  <td className="py-2.5 px-2 text-right font-mono tabular-nums">
                    {formatRupiah(ledger.totalPenerimaan)}
                  </td>
                  <td className="py-2.5 px-2 text-right font-mono tabular-nums">
                    {formatRupiah(ledger.totalBelanja)}
                  </td>
                  <td className="py-2.5 px-2 text-right font-mono tabular-nums">
                    {formatRupiah(ledger.saldoTotal)}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        )}

        {reportType === 'realisasi' && (
          <div className="overflow-x-auto">
            <table className="w-full text-xs border-collapse">
              <thead>
                <tr className="border-y border-slate-400 bg-slate-50 text-left">
                  <th className="py-2 px-2">Standar Nasional Pendidikan (SNP)</th>
                  <th className="py-2 px-2 text-right">Anggaran (RKAS)</th>
                  <th className="py-2 px-2 text-right">Realisasi (BKU)</th>
                  <th className="py-2 px-2 text-right">Sisa Anggaran</th>
                  <th className="py-2 px-2 text-right">Serapan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {ledger.snpStats.map((s) => {
                  const pct = s.rencana > 0 ? (s.realisasi / s.rencana) * 100 : 0;
                  return (
                    <tr key={s.snp}>
                      <td className="py-2 px-2">{s.snp}</td>
                      <td className="py-2 px-2 text-right font-mono tabular-nums">
                        {formatRupiah(s.rencana)}
                      </td>
                      <td className="py-2 px-2 text-right font-mono tabular-nums">
                        {formatRupiah(s.realisasi)}
                      </td>
                      <td className="py-2 px-2 text-right font-mono tabular-nums">
                        {formatRupiah(Math.max(0, s.rencana - s.realisasi))}
                      </td>
                      <td className="py-2 px-2 text-right font-mono tabular-nums">
                        {pct.toFixed(1)}%
                      </td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot>
                <tr className="border-y-2 border-slate-900 font-semibold bg-slate-50">
                  <td className="py-2.5 px-2">TOTAL</td>
                  <td className="py-2.5 px-2 text-right font-mono tabular-nums">
                    {formatRupiah(ledger.totalRkas)}
                  </td>
                  <td className="py-2.5 px-2 text-right font-mono tabular-nums">
                    {formatRupiah(ledger.totalBelanja)}
                  </td>
                  <td className="py-2.5 px-2 text-right font-mono tabular-nums">
                    {formatRupiah(Math.max(0, ledger.totalRkas - ledger.totalBelanja))}
                  </td>
                  <td className="py-2.5 px-2 text-right font-mono tabular-nums">
                    {ledger.totalRkas > 0
                      ? ((ledger.totalBelanja / ledger.totalRkas) * 100).toFixed(1)
                      : '0.0'}
                    %
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        )}

        {reportType === 'pajak' && (
          <div className="overflow-x-auto">
            <table className="w-full text-xs border-collapse">
              <thead>
                <tr className="border-y border-slate-400 bg-slate-50 text-left">
                  <th className="py-2 px-2">Tanggal</th>
                  <th className="py-2 px-2">No. Bukti</th>
                  <th className="py-2 px-2">Uraian</th>
                  <th className="py-2 px-2">Jenis</th>
                  <th className="py-2 px-2 text-right">Nilai Pajak</th>
                  <th className="py-2 px-2">Status / NTPN</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {pajakEntries.map((p) => (
                  <tr key={p.id}>
                    <td className="py-2 px-2 font-mono tabular-nums whitespace-nowrap">
                      {formatTanggalId(p.tanggal)}
                    </td>
                    <td className="py-2 px-2 font-mono">{p.noBukti}</td>
                    <td className="py-2 px-2">{p.uraian}</td>
                    <td className="py-2 px-2">{p.jenisPajak}</td>
                    <td className="py-2 px-2 text-right font-mono tabular-nums">
                      {formatRupiah(p.nilaiPajak)}
                    </td>
                    <td className="py-2 px-2 font-mono">
                      {p.status === 'SUDAH_SETOR' ? `Lunas (${p.ntpn})` : 'Belum Setor'}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="border-y-2 border-slate-900 font-semibold bg-slate-50">
                  <td colSpan={4} className="py-2.5 px-2 text-right">
                    TOTAL PAJAK DIPUNGUT
                  </td>
                  <td className="py-2.5 px-2 text-right font-mono tabular-nums">
                    {formatRupiah(ledger.pajakTerpungut)}
                  </td>
                  <td className="py-2.5 px-2 text-xs font-normal">
                    Sisa setor: {formatRupiah(ledger.pajakBelumSetor)}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        )}

        {/* Signature Block */}
        <div className="print-break-inside-avoid grid grid-cols-1 sm:grid-cols-2 gap-10 pt-10 text-xs text-slate-800">
          <div className="text-center">
            <p className="mb-16">
              Mengetahui,
              <br />
              Kepala Sekolah
            </p>
            <p className="font-semibold underline">
              {school?.kepalaSekolah || '________________________'}
            </p>
            <p className="font-mono mt-0.5">NIP. {school?.nipKepalaSekolah || '-'}</p>
          </div>
          <div className="text-center">
            <p className="mb-16">
              {school?.kabupaten || 'Kota'}, {formatTanggalId(new Date().toISOString().slice(0, 10))}
              <br />
              Bendahara BOSP
            </p>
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

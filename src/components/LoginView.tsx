import { useState } from 'react';
import { ArrowRight, BookOpen, Calculator, FileCheck2, Landmark, ShieldCheck } from 'lucide-react';
import { PWAInstallButton } from './PWAInstallButton';

interface LoginViewProps {
  onSignIn: () => Promise<void>;
  onUseLocal: () => void;
  error: string | null;
}

export function LoginView({ onSignIn, onUseLocal, error }: LoginViewProps) {
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    setLoading(true);
    try {
      await onSignIn();
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col lg:flex-row">
      {/* Left: Editorial School Architecture Image */}
      <div className="relative lg:w-1/2 min-h-[300px] lg:min-h-screen overflow-hidden bg-[#0F2942] flex flex-col justify-between">
        <img
          src="/src/assets/images/login_school_campus_1797941350815.jpg"
          alt="Halaman gedung sekolah modern di pagi hari"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover opacity-80"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0B1E30]/92 via-[#0F2942]/45 to-[#0B1E30]/40" />

        <div className="relative z-10 p-8 lg:p-12">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-white/15 border border-white/25 backdrop-blur-sm flex items-center justify-center text-white">
              <Landmark className="w-5 h-5" />
            </div>
            <span className="font-semibold text-white tracking-tight text-lg whitespace-nowrap">
              ARKAS 4.3.3
            </span>
          </div>
        </div>

        <div className="relative z-10 p-8 lg:p-12 max-w-xl">
          <p className="text-xs font-medium tracking-wide text-slate-200 mb-3">
            Pengelolaan Dana BOSP Satuan Pendidikan
          </p>
          <h1 className="text-3xl lg:text-4xl font-semibold text-white leading-tight mb-4 [text-wrap:balance]">
            Perencanaan RKAS dan penatausahaan BKU dalam satu ruang kerja.
          </h1>
          <p className="text-sm lg:text-base text-slate-200 leading-relaxed mb-8">
            Catat kertas kerja tahunan, realisasi belanja tunai dan non-tunai, pemungutan serta penyetoran pajak, hingga cetak laporan resmi siap arsip.
          </p>
          <div className="grid grid-cols-3 gap-4 border-t border-white/20 pt-5 text-white">
            <div>
              <p className="text-xs text-slate-300">Kertas Kerja</p>
              <p className="text-sm font-medium mt-0.5">8 SNP & Rekening</p>
            </div>
            <div>
              <p className="text-xs text-slate-300">Penatausahaan</p>
              <p className="text-sm font-medium mt-0.5">BKU & Kas Opname</p>
            </div>
            <div>
              <p className="text-xs text-slate-300">Pelaporan</p>
              <p className="text-sm font-medium mt-0.5">Siap Cetak & CSV</p>
            </div>
          </div>
        </div>
      </div>

      {/* Right: Clean Sign-In Panel */}
      <div className="lg:w-1/2 flex items-center justify-center p-8 lg:p-16 bg-white">
        <div className="w-full max-w-md">
          <div className="mb-8">
            <h2 className="text-2xl font-semibold text-slate-900 tracking-tight mb-2">
              Masuk ke Ruang Kerja Sekolah
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              Gunakan akun Google resmi sekolah atau bendahara untuk sinkronisasi cloud, atau lanjutkan secara lokal di perangkat ini.
            </p>
          </div>

          <div className="space-y-3 mb-8 border-y border-slate-200 py-5">
            <div className="flex items-start gap-3">
              <Calculator className="w-4 h-4 text-[#0F2942] mt-0.5 shrink-0" />
              <div>
                <p className="text-sm font-medium text-slate-900">Penganggaran Terstruktur</p>
                <p className="text-xs text-slate-600">
                  Distribusi anggaran 12 bulan untuk BOSP Reguler, Kinerja, dan SiLPA.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <BookOpen className="w-4 h-4 text-[#0F2942] mt-0.5 shrink-0" />
              <div>
                <p className="text-sm font-medium text-slate-900">Buku Kas Umum & Pembantu</p>
                <p className="text-xs text-slate-600">
                  Saldo bank, kas tunai, dan kewajiban pajak dihitung otomatis per transaksi.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <FileCheck2 className="w-4 h-4 text-[#0F2942] mt-0.5 shrink-0" />
              <div>
                <p className="text-sm font-medium text-slate-900">Tutup Buku & Laporan Resmi</p>
                <p className="text-xs text-slate-600">
                  Rekonsiliasi kas opname bulanan beserta pratinjau cetak bertanda tangan.
                </p>
              </div>
            </div>
          </div>

          {error && (
            <div className="mb-5 p-3.5 rounded-lg border border-amber-200 bg-amber-50 text-xs text-amber-800 leading-relaxed">
              {error}
            </div>
          )}

          <div className="space-y-3">
            <button
              type="button"
              onClick={handleLogin}
              disabled={loading}
              className="w-full flex items-center justify-center gap-3 px-5 py-3 rounded-lg bg-[#0F2942] text-white text-sm font-medium hover:bg-[#173B5E] disabled:opacity-60 transition-colors cursor-pointer"
            >
              {loading ? (
                <span>Menghubungkan akun...</span>
              ) : (
                <>
                  <span>Masuk dengan Google</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>

            <button
              type="button"
              onClick={onUseLocal}
              disabled={loading}
              className="w-full flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg border border-slate-300 bg-white text-slate-800 text-sm font-medium hover:bg-slate-50 disabled:opacity-60 transition-colors cursor-pointer"
            >
              <span>Lanjutkan Mode Lokal (Tanpa Login)</span>
            </button>

            <PWAInstallButton variant="subtle" />
          </div>

          <p className="mt-5 flex items-center justify-center gap-1.5 text-xs text-slate-500 text-center">
            <ShieldCheck className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <span>
              Mode Google menyimpan data ke cloud; mode lokal menyimpan data di browser perangkat ini.
            </span>
          </p>
        </div>
      </div>
    </div>
  );
}

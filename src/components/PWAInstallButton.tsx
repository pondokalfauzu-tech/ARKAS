import { useState } from 'react';
import { MonitorDown, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'header' | 'subtle';
}

export function PWAInstallButton({ variant = 'header' }: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      const accepted = await install();
      if (accepted) return;
      return;
    }
    setShowGuide(true);
  };

  const isInIframe = typeof window !== 'undefined' && window.self !== window.top;

  return (
    <>
      <button
        type="button"
        onClick={() => void handleClick()}
        className={
          variant === 'header'
            ? 'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap shrink-0'
            : 'w-full inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg border border-slate-200 bg-slate-50 text-xs font-medium text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer'
        }
      >
        <MonitorDown className="w-3.5 h-3.5 shrink-0" />
        <span>Pasang di Laptop</span>
      </button>

      {showGuide && (
        <div className="no-print fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-[1px] flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-xl w-full max-w-md overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200">
              <h2 className="text-base font-semibold text-slate-900">
                Pasang ARKAS 4.3.3 di Laptop / Perangkat
              </h2>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label="Tutup panduan instalasi"
                className="p-1 rounded-md text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs text-slate-700 leading-relaxed">
              {isInIframe && (
                <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-slate-700">
                  Buka alamat aplikasi ini di tab browser baru terlebih dahulu (Chrome atau Edge) agar tombol pemasangan desktop aktif.
                </div>
              )}

              {!isIOS ? (
                <>
                  <div className="space-y-1">
                    <p className="font-semibold text-slate-900">
                      Windows / Mac (Google Chrome atau Microsoft Edge)
                    </p>
                    <p>
                      1. Buka aplikasi di Chrome atau Edge.<br />
                      2. Klik ikon <strong>Instal / Pasang aplikasi</strong> di sisi kanan bilah alamat (atau buka menu <strong>⋮ → Simpan dan bagikan → Instal halaman sebagai aplikasi</strong>).<br />
                      3. Klik <strong>Instal</strong>. Ikon ARKAS 4.3.3 akan muncul di Desktop dan Start Menu / Dock.
                    </p>
                  </div>

                  <div className="space-y-1 border-t border-slate-100 pt-3">
                    <p className="font-semibold text-slate-900">macOS (Safari)</p>
                    <p>
                      Klik menu <strong>File → Tambah ke Dock (Add to Dock)</strong> untuk menjalankan aplikasi di jendela tersendiri.
                    </p>
                  </div>
                </>
              ) : (
                <div className="space-y-1">
                  <p className="font-semibold text-slate-900">iPhone / iPad (Safari)</p>
                  <p>
                    1. Ketuk tombol <strong>Bagikan (Share)</strong> pada bilah Safari.<br />
                    2. Gulir ke bawah lalu pilih <strong>Tambahkan ke Layar Utama (Add to Home Screen)</strong>.
                  </p>
                </div>
              )}

              <p className="text-[11px] text-slate-500 border-t border-slate-100 pt-3">
                Setelah terpasang, tampilan aplikasi tersimpan di perangkat agar tetap cepat dibuka dan mendukung pencatatan <strong>Mode Lokal</strong> saat koneksi sedang terbatas.
              </p>
            </div>

            <div className="px-5 py-3 border-t border-slate-200 bg-slate-50/50 flex justify-end">
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="px-4 py-1.5 rounded-lg bg-[#0F2942] text-white text-xs font-medium hover:bg-[#173B5E] cursor-pointer"
              >
                Mengerti
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

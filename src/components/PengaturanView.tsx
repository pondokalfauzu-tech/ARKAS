import { useEffect, useState } from 'react';
import { Check, Download, Save } from 'lucide-react';
import { formatRupiah } from '../data/arkasCatalog';
import type { JenjangSekolah, SchoolProfile, StatusSekolah } from '../types/arkas';

interface PengaturanViewProps {
  school: SchoolProfile | null;
  onSave: (payload: Omit<SchoolProfile, 'ownerId' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  onExportBackup?: () => void;
}

export function PengaturanView({ school, onSave, onExportBackup }: PengaturanViewProps) {
  const [namaSekolah, setNamaSekolah] = useState(school?.namaSekolah ?? '');
  const [npsn, setNpsn] = useState(school?.npsn ?? '');
  const [jenjang, setJenjang] = useState<JenjangSekolah>(school?.jenjang ?? 'SD');
  const [statusSekolah, setStatusSekolah] = useState<StatusSekolah>(school?.statusSekolah ?? 'Negeri');
  const [alamat, setAlamat] = useState(school?.alamat ?? '');
  const [kecamatan, setKecamatan] = useState(school?.kecamatan ?? '');
  const [kabupaten, setKabupaten] = useState(school?.kabupaten ?? '');
  const [provinsi, setProvinsi] = useState(school?.provinsi ?? '');
  const [tahunAnggaran, setTahunAnggaran] = useState(school?.tahunAnggaran ?? 2026);
  const [jumlahSiswa, setJumlahSiswa] = useState(school?.jumlahSiswa ?? 0);
  const [paguReguler, setPaguReguler] = useState(school?.paguReguler ?? 0);
  const [paguKinerja, setPaguKinerja] = useState(school?.paguKinerja ?? 0);
  const [paguSilpa, setPaguSilpa] = useState(school?.paguSilpa ?? 0);
  const [kepalaSekolah, setKepalaSekolah] = useState(school?.kepalaSekolah ?? '');
  const [nipKepalaSekolah, setNipKepalaSekolah] = useState(school?.nipKepalaSekolah ?? '');
  const [bendahara, setBendahara] = useState(school?.bendahara ?? '');
  const [nipBendahara, setNipBendahara] = useState(school?.nipBendahara ?? '');
  const [komite, setKomite] = useState(school?.komite ?? '');
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  useEffect(() => {
    if (!school) return;
    setNamaSekolah(school.namaSekolah);
    setNpsn(school.npsn);
    setJenjang(school.jenjang);
    setStatusSekolah(school.statusSekolah);
    setAlamat(school.alamat ?? '');
    setKecamatan(school.kecamatan ?? '');
    setKabupaten(school.kabupaten ?? '');
    setProvinsi(school.provinsi ?? '');
    setTahunAnggaran(school.tahunAnggaran);
    setJumlahSiswa(school.jumlahSiswa ?? 0);
    setPaguReguler(school.paguReguler);
    setPaguKinerja(school.paguKinerja);
    setPaguSilpa(school.paguSilpa);
    setKepalaSekolah(school.kepalaSekolah ?? '');
    setNipKepalaSekolah(school.nipKepalaSekolah ?? '');
    setBendahara(school.bendahara ?? '');
    setNipBendahara(school.nipBendahara ?? '');
    setKomite(school.komite ?? '');
  }, [school]);

  const totalPagu = (Number(paguReguler) || 0) + (Number(paguKinerja) || 0) + (Number(paguSilpa) || 0);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSavedNotice(false);
    setSaveError(null);
    try {
      await onSave({
        namaSekolah,
        npsn,
        jenjang,
        statusSekolah,
        alamat,
        kecamatan,
        kabupaten,
        provinsi,
        tahunAnggaran,
        jumlahSiswa,
        paguReguler,
        paguKinerja,
        paguSilpa,
        kepalaSekolah,
        nipKepalaSekolah,
        bendahara,
        nipBendahara,
        komite,
        seeded: school?.seeded ?? false,
      });
      setSavedNotice(true);
      setTimeout(() => setSavedNotice(false), 3000);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal menyimpan profil sekolah.';
      setSaveError(msg);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="border-b border-slate-200 pb-5">
        <p className="text-xs text-slate-500 mb-1">
          <span>Pengaturan</span>
          <span className="mx-1.5" aria-hidden="true">·</span>
          <span>Identitas & Pagu Anggaran</span>
        </p>
        <h1 className="text-2xl font-semibold text-slate-900 tracking-tight">
          Profil Satuan Pendidikan
        </h1>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Identitas Sekolah */}
        <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <h2 className="text-base font-semibold text-slate-900">Identitas Sekolah</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="md:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Nama Satuan Pendidikan
              </label>
              <input
                type="text"
                required
                value={namaSekolah}
                onChange={(e) => setNamaSekolah(e.target.value)}
                placeholder="Contoh: SD Negeri Nusantara 01"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0F2942]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                NPSN (8 karakter huruf/angka)
              </label>
              <input
                type="text"
                required
                maxLength={16}
                pattern="[A-Za-z0-9]{8,16}"
                value={npsn}
                onChange={(e) =>
                  setNpsn(
                    e.target.value
                      .toUpperCase()
                      .replace(/[^A-Z0-9]/g, '')
                      .slice(0, 16),
                  )
                }
                placeholder={jenjang === 'Kesetaraan' ? 'P9984512' : '20104821 / P9984512'}
                className="w-full px-3 py-2 text-sm font-mono uppercase border border-slate-300 rounded-lg focus:outline-none focus:border-[#0F2942]"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">Jenjang</label>
                <select
                  value={jenjang}
                  onChange={(e) => setJenjang(e.target.value as JenjangSekolah)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                >
                  {(['PAUD', 'SD', 'SMP', 'SMA', 'SMK', 'SLB', 'Kesetaraan'] as const).map((j) => (
                    <option key={j} value={j}>{j}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">Status</label>
                <select
                  value={statusSekolah}
                  onChange={(e) => setStatusSekolah(e.target.value as StatusSekolah)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                >
                  <option value="Negeri">Negeri</option>
                  <option value="Swasta">Swasta</option>
                </select>
              </div>
            </div>

            <div className="md:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1.5">Alamat Lengkap</label>
              <input
                type="text"
                value={alamat}
                onChange={(e) => setAlamat(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">Kecamatan</label>
              <input
                type="text"
                value={kecamatan}
                onChange={(e) => setKecamatan(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">Kabupaten / Kota</label>
              <input
                type="text"
                value={kabupaten}
                onChange={(e) => setKabupaten(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">Provinsi</label>
              <input
                type="text"
                value={provinsi}
                onChange={(e) => setProvinsi(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">Tahun Anggaran</label>
                <input
                  type="number"
                  min={2020}
                  max={2100}
                  value={tahunAnggaran}
                  onChange={(e) => setTahunAnggaran(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">Jumlah Siswa</label>
                <input
                  type="number"
                  min={0}
                  value={jumlahSiswa}
                  onChange={(e) => setJumlahSiswa(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg"
                />
              </div>
            </div>
          </div>
        </section>

        {/* Pagu BOSP */}
        <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-semibold text-slate-900">Pagu Dana BOSP Tahunan</h2>
            <span className="text-sm font-mono tabular-nums font-semibold text-[#0F2942]">
              Total: {formatRupiah(totalPagu)}
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                BOSP Reguler (Rp)
              </label>
              <input
                type="number"
                min={0}
                value={paguReguler}
                onChange={(e) => setPaguReguler(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                BOSP Kinerja (Rp)
              </label>
              <input
                type="number"
                min={0}
                value={paguKinerja}
                onChange={(e) => setPaguKinerja(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                SiLPA Tahun Lalu (Rp)
              </label>
              <input
                type="number"
                min={0}
                value={paguSilpa}
                onChange={(e) => setPaguSilpa(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg"
              />
            </div>
          </div>
        </section>

        {/* Pejabat Penandatangan */}
        <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <h2 className="text-base font-semibold text-slate-900">Pejabat Penandatangan Laporan</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">Kepala Sekolah</label>
              <input
                type="text"
                value={kepalaSekolah}
                onChange={(e) => setKepalaSekolah(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">NIP Kepala Sekolah</label>
              <input
                type="text"
                value={nipKepalaSekolah}
                onChange={(e) => setNipKepalaSekolah(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">Bendahara BOSP</label>
              <input
                type="text"
                value={bendahara}
                onChange={(e) => setBendahara(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">NIP Bendahara</label>
              <input
                type="text"
                value={nipBendahara}
                onChange={(e) => setNipBendahara(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1.5">Ketua Komite Sekolah</label>
              <input
                type="text"
                value={komite}
                onChange={(e) => setKomite(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
          </div>
        </section>

        <div className="flex flex-wrap items-center justify-end gap-3">
          {saveError && (
            <span className="text-xs font-medium text-red-700">{saveError}</span>
          )}
          {savedNotice && (
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700">
              <Check className="w-4 h-4" />
              Perubahan profil sekolah tersimpan
            </span>
          )}
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#0F2942] text-white text-sm font-medium hover:bg-[#173B5E] disabled:opacity-60 cursor-pointer"
          >
            <Save className="w-4 h-4" />
            <span>{saving ? 'Menyimpan...' : 'Simpan Pengaturan'}</span>
          </button>
        </div>
      </form>

      {onExportBackup && (
        <section className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Cadangan Data Sekolah</h2>
            <p className="text-xs text-slate-600 mt-1">
              Unduh salinan lengkap profil sekolah, RKAS, BKU, pajak, dan status tutup buku dalam format JSON sebagai arsip cadangan ARKAS 4.3.3.
            </p>
          </div>
          <button
            type="button"
            onClick={onExportBackup}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-300 bg-white text-slate-800 text-sm font-medium hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Download className="w-4 h-4" />
            <span>Unduh Cadangan</span>
          </button>
        </section>
      )}
    </div>
  );
}

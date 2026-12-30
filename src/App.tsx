import { useCallback, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import {
  BookOpen,
  ClipboardList,
  FileText,
  Landmark,
  LayoutDashboard,
  LogOut,
  Menu,
  Receipt,
  RefreshCw,
  Settings,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { BkuView } from './components/BkuView';
import { BuktiHonorView } from './components/BuktiHonorView';
import { BukuPembantuView } from './components/BukuPembantuView';
import { DashboardView } from './components/DashboardView';
import { KwitansiView } from './components/KwitansiView';
import { LaporanView } from './components/LaporanView';
import { LoginView } from './components/LoginView';
import { OfflineIndicator } from './components/OfflineIndicator';
import { PengaturanView } from './components/PengaturanView';
import { RkasView } from './components/RkasView';
import {
  createBkuTransaction,
  createBkuTransactionsBatch,
  createRkasItem,
  createRkasItemsBatch,
  deleteBkuTransaction,
  deleteRkasItem,
  deleteRkasItemsBatch,
  fetchAllSchoolData,
  fetchSchoolProfile,
  reopenMonthlyPeriod,
  saveSchoolProfile,
  seedDemoSchoolData,
  settleTaxEntry,
  updateRkasItem,
  updateRkasStatus,
  upsertMonthlyPeriod,
} from './lib/arkasService';
import { monthKeyOf } from './data/arkasCatalog';
import { auth, googleProvider } from './lib/firebase';
import { computeLedger } from './lib/ledger';
import {
  createSeededLocalWorkspace,
  getSavedMode,
  loadLocalWorkspace,
  makeLocalId,
  saveLocalWorkspace,
  setSavedMode,
} from './lib/localStore';
import type {
  BkuTransaction,
  JenisPajak,
  MonthlyPeriod,
  NavSection,
  RkasItem,
  SchoolProfile,
  StatusRkas,
  TaxEntry,
} from './types/arkas';

const NAV_ITEMS: { id: NavSection; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'dashboard', label: 'Beranda', icon: LayoutDashboard },
  { id: 'rkas', label: 'Kertas Kerja', icon: ClipboardList },
  { id: 'bku', label: 'Buku Kas Umum', icon: Wallet },
  { id: 'kwitansi', label: 'Kwitansi', icon: Receipt },
  { id: 'honor', label: 'Bukti Honor', icon: Users },
  { id: 'buku-pembantu', label: 'Buku Pembantu', icon: BookOpen },
  { id: 'laporan', label: 'Laporan', icon: FileText },
  { id: 'pengaturan', label: 'Pengaturan', icon: Settings },
];

const NAV_TITLES: Record<NavSection, string> = {
  dashboard: 'Beranda',
  rkas: 'Kertas Kerja (RKAS)',
  bku: 'Penatausahaan (BKU)',
  kwitansi: 'Kwitansi Pembayaran',
  honor: 'Bukti Pembayaran Honor',
  'buku-pembantu': 'Buku Pembantu',
  laporan: 'Laporan & Cetak',
  pengaturan: 'Pengaturan Sekolah',
};

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [localMode, setLocalMode] = useState<boolean>(() => getSavedMode() === 'local');

  const [activeNav, setActiveNav] = useState<NavSection>('dashboard');
  const [selectedKwitansiId, setSelectedKwitansiId] = useState<string | null>(null);
  const [selectedHonorId, setSelectedHonorId] = useState<string | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [loadingData, setLoadingData] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const [school, setSchool] = useState<SchoolProfile | null>(null);
  const [rkas, setRkas] = useState<RkasItem[]>([]);
  const [bku, setBku] = useState<BkuTransaction[]>([]);
  const [pajak, setPajak] = useState<TaxEntry[]>([]);
  const [periods, setPeriods] = useState<MonthlyPeriod[]>([]);

  const showToast = useCallback((type: 'success' | 'error', text: string) => {
    setToast({ type, text });
    window.setTimeout(() => {
      setToast((prev) => (prev?.text === text ? null : prev));
    }, 3200);
  }, []);

  const loadWorkspace = useCallback(async (uid: string) => {
    setLoadingData(true);
    try {
      const existingSchool = await fetchSchoolProfile(uid);
      if (existingSchool) {
        setSchool(existingSchool);
        const data = await fetchAllSchoolData(uid);
        setRkas(data.rkas);
        setBku(data.bku);
        setPajak(data.pajak);
        setPeriods(data.periods);
      } else {
        // Initialize an empty school profile doc on first login so subcollections have a valid parent
        const initial = await saveSchoolProfile(
          uid,
          {
            namaSekolah: 'Satuan Pendidikan Baru',
            npsn: '00000000',
            jenjang: 'SD',
            statusSekolah: 'Negeri',
            alamat: '',
            kecamatan: '',
            kabupaten: '',
            provinsi: '',
            tahunAnggaran: new Date().getFullYear(),
            jumlahSiswa: 0,
            paguReguler: 0,
            paguKinerja: 0,
            paguSilpa: 0,
            kepalaSekolah: '',
            nipKepalaSekolah: '',
            bendahara: '',
            nipBendahara: '',
            komite: '',
            seeded: false,
          },
          true,
        );
        setSchool(initial);
        setRkas([]);
        setBku([]);
        setPajak([]);
        setPeriods([]);
      }
    } catch (error) {
      console.error(error);
      showToast('error', 'Gagal memuat data sekolah dari server.');
    } finally {
      setLoadingData(false);
    }
  }, [showToast]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (nextUser) {
        setLocalMode(false);
        setSavedMode(null);
        void loadWorkspace(nextUser.uid);
      } else if (getSavedMode() === 'local') {
        const local = loadLocalWorkspace();
        setSchool(local.school);
        setRkas(local.rkas);
        setBku(local.bku);
        setPajak(local.pajak);
        setPeriods(local.periods);
      } else {
        setSchool(null);
        setRkas([]);
        setBku([]);
        setPajak([]);
        setPeriods([]);
      }
    });
    return unsubscribe;
  }, [loadWorkspace]);

  // Persist local mode changes automatically
  useEffect(() => {
    if (!localMode || user || !school) return;
    saveLocalWorkspace({ school, rkas, bku, pajak, periods });
  }, [localMode, user, school, rkas, bku, pajak, periods]);

  const handleUseLocalMode = () => {
    setAuthError(null);
    setSavedMode('local');
    setLocalMode(true);
    const local = loadLocalWorkspace();
    setSchool(local.school);
    setRkas(local.rkas);
    setBku(local.bku);
    setPajak(local.pajak);
    setPeriods(local.periods);
    showToast('success', 'Mode lokal aktif. Data tersimpan di browser perangkat ini.');
  };

  const handleSignIn = async () => {
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      const code = (error as { code?: string } | null)?.code;
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        setAuthError(
          'Jendela masuk Google ditutup sebelum proses selesai. Coba lagi atau gunakan Mode Lokal di bawah untuk langsung mengakses aplikasi.',
        );
        return;
      }
      if (code === 'auth/popup-blocked') {
        setAuthError(
          'Jendela pop-up diblokir oleh browser. Izinkan pop-up untuk situs ini atau gunakan Mode Lokal di bawah.',
        );
        return;
      }
      if (code === 'auth/network-request-failed') {
        setAuthError('Koneksi jaringan terputus. Periksa koneksi internet Anda lalu coba lagi.');
        return;
      }
      if (code === 'auth/unauthorized-domain') {
        setAuthError('Domain aplikasi belum diizinkan pada pengaturan Firebase Authentication.');
        return;
      }
      console.error('Google Sign-In error:', code ?? error);
      setAuthError('Tidak dapat menyelesaikan masuk Google. Anda tetap dapat menggunakan Mode Lokal.');
    }
  };

  const handleSignOut = async () => {
    if (user) {
      await signOut(auth);
    }
    setLocalMode(false);
    setSavedMode(null);
    setSchool(null);
    setRkas([]);
    setBku([]);
    setPajak([]);
    setPeriods([]);
  };

  const ledger = useMemo(
    () => computeLedger(school, rkas, bku, pajak),
    [school, rkas, bku, pajak],
  );

  // CRUD handlers
  const handleSaveSchool = async (
    payload: Omit<SchoolProfile, 'ownerId' | 'createdAt' | 'updatedAt'>,
  ) => {
    if (user) {
      const saved = await saveSchoolProfile(user.uid, payload, !school);
      setSchool(saved);
    } else if (localMode) {
      setSchool({ ...payload, ownerId: 'local' });
    } else {
      return;
    }
    showToast('success', 'Profil sekolah berhasil disimpan.');
  };

  const handleSeedDemo = async () => {
    setSeeding(true);
    try {
      if (user) {
        await seedDemoSchoolData(user.uid, school?.tahunAnggaran ?? 2026, Boolean(school));
        await loadWorkspace(user.uid);
      } else if (localMode) {
        const seeded = createSeededLocalWorkspace(school?.tahunAnggaran ?? 2026);
        setSchool(seeded.school);
        setRkas(seeded.rkas);
        setBku(seeded.bku);
        setPajak(seeded.pajak);
        setPeriods(seeded.periods);
      } else {
        return;
      }
      showToast('success', 'Data contoh SD Negeri Nusantara 01 berhasil dimuat.');
    } catch {
      showToast('error', 'Gagal memuat data contoh.');
    } finally {
      setSeeding(false);
    }
  };

  const handleCreateRkas = async (
    item: Omit<RkasItem, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>,
  ) => {
    if (user) {
      const created = await createRkasItem(user.uid, item);
      setRkas((prev) => [...prev, created]);
    } else if (localMode) {
      const created: RkasItem = {
        ...item,
        id: makeLocalId('rkas'),
        ownerId: 'local',
        totalAnggaran: Math.round(item.volume * item.hargaSatuan),
      };
      setRkas((prev) => [...prev, created]);
    } else {
      return;
    }
    showToast('success', 'Rincian kegiatan RKAS ditambahkan.');
  };

  const handleCreateRkasBatch = async (
    items: Omit<RkasItem, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>[],
  ) => {
    if (items.length === 0) return;
    if (user) {
      const created = await createRkasItemsBatch(user.uid, items);
      setRkas((prev) => [...prev, ...created]);
    } else if (localMode) {
      const created: RkasItem[] = items.map((item) => ({
        ...item,
        id: makeLocalId('rkas'),
        ownerId: 'local',
        totalAnggaran: Math.round(item.volume * item.hargaSatuan),
      }));
      setRkas((prev) => [...prev, ...created]);
    } else {
      return;
    }
    showToast('success', `${items.length} rincian dari PDF berhasil dimasukkan ke Kertas Kerja.`);
  };

  const handleApplyTemplate2027 = async (
    items: Omit<RkasItem, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>[],
    options: { setTahun2027: boolean; paguReguler: number },
  ) => {
    if (items.length === 0) return;
    if (user) {
      const created = await createRkasItemsBatch(user.uid, items);
      setRkas((prev) => [...prev, ...created]);
      if (options.setTahun2027 && school) {
        const { ownerId: _o, createdAt: _c, updatedAt: _u, ...base } = school;
        const nextSchool = await saveSchoolProfile(
          user.uid,
          {
            ...base,
            tahunAnggaran: 2027,
            paguReguler: options.paguReguler > 0 ? options.paguReguler : base.paguReguler,
          },
          false,
        );
        setSchool(nextSchool);
      }
    } else if (localMode) {
      const created: RkasItem[] = items.map((item) => ({
        ...item,
        id: makeLocalId('rkas'),
        ownerId: 'local',
        totalAnggaran: Math.round(item.volume * item.hargaSatuan),
      }));
      setRkas((prev) => [...prev, ...created]);
      if (options.setTahun2027 && school) {
        setSchool({
          ...school,
          tahunAnggaran: 2027,
          paguReguler: options.paguReguler > 0 ? options.paguReguler : school.paguReguler,
        });
      }
    } else {
      return;
    }
    showToast(
      'success',
      options.setTahun2027
        ? `${items.length} rincian Template ARKAS 2027 dimuat & Tahun Anggaran diatur ke 2027.`
        : `${items.length} rincian Template ARKAS 2027 berhasil ditambahkan.`,
    );
  };

  const handleUpdateRkas = async (
    id: string,
    updates: Partial<Omit<RkasItem, 'id' | 'ownerId' | 'tahunAnggaran' | 'createdAt' | 'updatedAt'>>,
  ) => {
    if (user) {
      await updateRkasItem(user.uid, id, updates);
    } else if (!localMode) {
      return;
    }
    setRkas((prev) => prev.map((i) => (i.id === id ? { ...i, ...updates } : i)));
    showToast('success', 'Rincian kegiatan RKAS diperbarui.');
  };

  const handleUpdateRkasStatus = async (id: string, status: StatusRkas) => {
    if (user) {
      await updateRkasStatus(user.uid, id, status);
    } else if (!localMode) {
      return;
    }
    setRkas((prev) => prev.map((i) => (i.id === id ? { ...i, status } : i)));
    showToast('success', 'Status rincian RKAS diperbarui.');
  };

  const handleDeleteRkas = async (id: string) => {
    if (user) {
      await deleteRkasItem(user.uid, id);
    } else if (!localMode) {
      return;
    }
    setRkas((prev) => prev.filter((i) => i.id !== id));
    showToast('success', 'Rincian kegiatan dihapus.');
  };

  const handleDeleteRkasBatch = async (ids: string[]) => {
    const uniqueIds = Array.from(new Set(ids.filter(Boolean)));
    if (uniqueIds.length === 0) return;
    if (user) {
      await deleteRkasItemsBatch(user.uid, uniqueIds);
    } else if (!localMode) {
      return;
    }
    const idSet = new Set(uniqueIds);
    setRkas((prev) => prev.filter((i) => !idSet.has(i.id)));
    showToast('success', `${uniqueIds.length} rincian Kertas Kerja berhasil dihapus.`);
  };

  const handleCreateBkuTx = async (
    tx: Omit<BkuTransaction, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>,
    taxPayload?: {
      jenisPajak: JenisPajak;
      tarifPersen: number;
      dpp: number;
      nilaiPajak: number;
    } | null,
  ): Promise<BkuTransaction | undefined> => {
    let createdResult: BkuTransaction | undefined;
    if (user) {
      const res = await createBkuTransaction(user.uid, tx, taxPayload);
      createdResult = res.tx;
      setBku((prev) =>
        [...prev, res.tx].sort((a, b) => a.tanggal.localeCompare(b.tanggal) || a.noBukti.localeCompare(b.noBukti)),
      );
      if (res.tax) {
        setPajak((prev) => [...prev, res.tax!].sort((a, b) => a.tanggal.localeCompare(b.tanggal)));
      }
    } else if (localMode) {
      const txId = makeLocalId('bku');
      const createdTx: BkuTransaction = { ...tx, id: txId, ownerId: 'local' };
      createdResult = createdTx;
      setBku((prev) =>
        [...prev, createdTx].sort((a, b) => a.tanggal.localeCompare(b.tanggal) || a.noBukti.localeCompare(b.noBukti)),
      );
      if (taxPayload && taxPayload.nilaiPajak > 0) {
        const createdTax: TaxEntry = {
          id: makeLocalId('tax'),
          ownerId: 'local',
          bkuId: txId,
          tahunAnggaran: tx.tahunAnggaran,
          bulan: tx.bulan,
          tanggal: tx.tanggal,
          noBukti: tx.noBukti,
          jenisPajak: taxPayload.jenisPajak,
          uraian: tx.uraian,
          dpp: taxPayload.dpp,
          tarifPersen: taxPayload.tarifPersen,
          nilaiPajak: taxPayload.nilaiPajak,
          status: 'BELUM_SETOR',
          ntpn: '',
          tanggalSetor: '',
        };
        setPajak((prev) => [...prev, createdTax].sort((a, b) => a.tanggal.localeCompare(b.tanggal)));
      }
    } else {
      return undefined;
    }
    showToast('success', 'Transaksi BKU berhasil dicatat.');
    return createdResult;
  };

  const handleCreateBkuBatch = async (
    txs: Omit<BkuTransaction, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>[],
  ) => {
    if (txs.length === 0) return;
    const validTaxTypes = new Set<JenisPajak>([
      'PPN',
      'PPH21',
      'PPH22',
      'PPH23',
      'PAJAK_DAERAH',
    ]);

    if (user) {
      const res = await createBkuTransactionsBatch(user.uid, txs);
      setBku((prev) =>
        [...prev, ...res.txs].sort(
          (a, b) => a.tanggal.localeCompare(b.tanggal) || a.noBukti.localeCompare(b.noBukti),
        ),
      );
      if (res.taxes.length > 0) {
        setPajak((prev) =>
          [...prev, ...res.taxes].sort((a, b) => a.tanggal.localeCompare(b.tanggal)),
        );
      }
    } else if (localMode) {
      const createdTxs: BkuTransaction[] = [];
      const createdTaxes: TaxEntry[] = [];
      for (const tx of txs) {
        const txId = makeLocalId('bku');
        const safeBulan = Math.min(12, Math.max(1, Math.round(tx.bulan)));
        createdTxs.push({ ...tx, id: txId, ownerId: 'local', bulan: safeBulan });
        if (tx.jenis === 'BELANJA' && tx.nilaiPajak > 0) {
          const jp = (tx.jenisPajak ?? '').trim().toUpperCase() as JenisPajak;
          const jenisPajak: JenisPajak = validTaxTypes.has(jp) ? jp : 'PPN';
          const dpp = Math.max(0, tx.kredit);
          const tarifPersen =
            dpp > 0 ? Math.min(100, Math.round((tx.nilaiPajak / dpp) * 1000) / 10) : 0;
          createdTaxes.push({
            id: makeLocalId('tax'),
            ownerId: 'local',
            bkuId: txId,
            tahunAnggaran: tx.tahunAnggaran,
            bulan: safeBulan,
            tanggal: tx.tanggal,
            noBukti: tx.noBukti,
            jenisPajak,
            uraian: tx.uraian,
            dpp,
            tarifPersen,
            nilaiPajak: tx.nilaiPajak,
            status: 'BELUM_SETOR',
            ntpn: '',
            tanggalSetor: '',
          });
        }
      }
      setBku((prev) =>
        [...prev, ...createdTxs].sort(
          (a, b) => a.tanggal.localeCompare(b.tanggal) || a.noBukti.localeCompare(b.noBukti),
        ),
      );
      if (createdTaxes.length > 0) {
        setPajak((prev) =>
          [...prev, ...createdTaxes].sort((a, b) => a.tanggal.localeCompare(b.tanggal)),
        );
      }
    } else {
      return;
    }
    showToast('success', `${txs.length} transaksi dari PDF berhasil dimasukkan ke BKU.`);
  };

  const handleDeleteBkuTx = async (txId: string, linkedTaxIds: string[]) => {
    if (user) {
      await deleteBkuTransaction(user.uid, txId, linkedTaxIds);
    } else if (!localMode) {
      return;
    }
    setBku((prev) => prev.filter((t) => t.id !== txId));
    if (linkedTaxIds.length > 0) {
      setPajak((prev) => prev.filter((p) => !linkedTaxIds.includes(p.id)));
    }
    showToast('success', 'Transaksi BKU dihapus.');
  };

  const handleSettleTax = async (tax: TaxEntry, ntpn: string, tanggalSetor: string) => {
    if (user) {
      await settleTaxEntry(user.uid, tax, ntpn, tanggalSetor);
    } else if (!localMode) {
      return;
    }
    setPajak((prev) =>
      prev.map((p) =>
        p.id === tax.id ? { ...p, status: 'SUDAH_SETOR', ntpn, tanggalSetor } : p,
      ),
    );
    showToast('success', 'Bukti setoran pajak (NTPN) tersimpan.');
  };

  const handleClosePeriod = async (
    period: Omit<MonthlyPeriod, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>,
    existsAlready: boolean,
  ) => {
    let saved: MonthlyPeriod;
    if (user) {
      saved = await upsertMonthlyPeriod(user.uid, period, existsAlready);
    } else if (localMode) {
      saved = {
        ...period,
        id: monthKeyOf(period.tahunAnggaran, period.bulan),
        ownerId: 'local',
      };
    } else {
      return;
    }
    setPeriods((prev) => {
      const rest = prev.filter((p) => p.bulan !== saved.bulan);
      return [...rest, saved].sort((a, b) => a.bulan - b.bulan);
    });
    showToast('success', 'BKU bulan berhasil ditutup.');
  };

  const handleReopenPeriod = async (period: MonthlyPeriod, catatan: string) => {
    if (user) {
      await reopenMonthlyPeriod(user.uid, period, catatan);
    } else if (!localMode) {
      return;
    }
    setPeriods((prev) =>
      prev.map((p) => (p.id === period.id ? { ...p, status: 'AKTIF', catatan } : p)),
    );
    showToast('success', 'BKU bulan dibuka kembali.');
  };

  if (!authReady) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="text-sm text-slate-600">Memeriksa sesi akun...</div>
      </div>
    );
  }

  if (!user && !localMode) {
    return (
      <LoginView
        onSignIn={handleSignIn}
        onUseLocal={handleUseLocalMode}
        error={authError}
      />
    );
  }

  const navigate = (section: NavSection) => {
    setActiveNav(section);
    setMobileMenuOpen(false);
  };

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Desktop Sidebar */}
      <aside className="no-print hidden lg:flex lg:flex-col w-64 bg-white border-r border-slate-200 fixed inset-y-0 left-0 z-30">
        <div className="h-16 px-5 flex items-center gap-3 border-b border-slate-200">
          <div className="w-8 h-8 rounded-lg bg-[#0F2942] text-white flex items-center justify-center shrink-0">
            <Landmark className="w-4 h-4" />
          </div>
          <span className="font-semibold text-slate-900 tracking-tight text-base whitespace-nowrap">
            ARKAS 4.3.3
          </span>
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeNav === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navigate(item.id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-[#0F2942] text-white'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-200 space-y-2.5">
          <div className="min-w-0">
            <p className="text-xs font-medium text-slate-900 truncate">
              {user ? user.displayName || 'Operator Sekolah' : 'Mode Lokal'}
            </p>
            <p className="text-xs text-slate-500 truncate">
              {user ? user.email : 'Tersimpan di browser ini'}
            </p>
          </div>
          {!user && (
            <button
              type="button"
              onClick={handleSignIn}
              className="w-full flex items-center justify-center px-3 py-2 rounded-lg bg-[#0F2942] text-xs font-medium text-white hover:bg-[#173B5E] transition-colors cursor-pointer"
            >
              Masuk Google (Cloud)
            </button>
          )}
          <button
            type="button"
            onClick={handleSignOut}
            className="w-full flex items-center gap-2 px-3 py-2 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>{user ? 'Keluar' : 'Kembali ke Halaman Masuk'}</span>
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="no-print fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative w-64 bg-white h-full flex flex-col border-r border-slate-200">
            <div className="h-16 px-5 flex items-center justify-between border-b border-slate-200">
              <span className="font-semibold text-slate-900">ARKAS 4.3.3</span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="p-1.5 rounded-md text-slate-500 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 p-3 space-y-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activeNav === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => navigate(item.id)}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium ${
                      active ? 'bg-[#0F2942] text-white' : 'text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
            <div className="p-4 border-t border-slate-200">
              <button
                type="button"
                onClick={handleSignOut}
                className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg border border-slate-200 text-xs font-medium text-slate-700"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Keluar</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        {/* Top Header */}
        <header className="no-print h-16 bg-white border-b border-slate-200 px-4 lg:px-8 flex items-center justify-between gap-4 sticky top-0 z-20">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Buka menu navigasi"
              className="lg:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="text-slate-500 hidden sm:inline whitespace-nowrap">
                ARKAS 4.3.3
              </span>
              <span className="text-slate-300 hidden sm:inline">/</span>
              <span className="font-medium text-slate-900 truncate">
                {NAV_TITLES[activeNav]}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {user && (
              <button
                type="button"
                onClick={() => void loadWorkspace(user.uid)}
                disabled={loadingData}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loadingData ? 'animate-spin' : ''}`} />
                <span>Sinkronkan</span>
              </button>
            )}
          </div>
        </header>

        {/* Page Viewport */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          {loadingData && !school ? (
            <div className="space-y-4">
              <div className="h-10 w-72 bg-slate-200/70 rounded-lg animate-pulse" />
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                {[1, 2, 3, 4].map((i) => (
                  <div key={i} className="h-28 bg-white border border-slate-200 rounded-xl animate-pulse" />
                ))}
              </div>
              <div className="h-72 bg-white border border-slate-200 rounded-xl animate-pulse" />
            </div>
          ) : (
            <>
              {activeNav === 'dashboard' && (
                <DashboardView
                  school={school}
                  ledger={ledger}
                  periods={periods}
                  onNavigate={navigate}
                  onSeedDemo={handleSeedDemo}
                  seeding={seeding}
                />
              )}
              {activeNav === 'rkas' && (
                <RkasView
                  school={school}
                  items={rkas}
                  totalPagu={ledger.totalPagu}
                  onCreate={handleCreateRkas}
                  onUpdate={handleUpdateRkas}
                  onUpdateStatus={handleUpdateRkasStatus}
                  onDelete={handleDeleteRkas}
                  onRefreshStatus={async () => {
                    if (user) {
                      await loadWorkspace(user.uid);
                    }
                    showToast('success', 'Status pengesahan RKAS telah diperbarui.');
                  }}
                  onImportBatch={handleCreateRkasBatch}
                  onApplyTemplate2027={handleApplyTemplate2027}
                  onDeleteBatch={handleDeleteRkasBatch}
                />
              )}
              {activeNav === 'bku' && (
                <BkuView
                  school={school}
                  rkasItems={rkas}
                  rowsWithBalance={ledger.rowsWithBalance}
                  pajakEntries={pajak}
                  periods={periods}
                  onCreateTx={async (tx, tax) => {
                    await handleCreateBkuTx(tx, tax);
                  }}
                  onDeleteTx={handleDeleteBkuTx}
                  onClosePeriod={handleClosePeriod}
                  onReopenPeriod={handleReopenPeriod}
                  onOpenKwitansi={(txId) => {
                    setSelectedKwitansiId(txId);
                    navigate('kwitansi');
                  }}
                  onOpenHonor={(txId) => {
                    setSelectedHonorId(txId);
                    navigate('honor');
                  }}
                  onImportBatch={handleCreateBkuBatch}
                />
              )}
              {activeNav === 'kwitansi' && (
                <KwitansiView
                  school={school}
                  bku={bku}
                  rkasItems={rkas}
                  initialSelectedId={selectedKwitansiId}
                  onCreateTx={handleCreateBkuTx}
                />
              )}
              {activeNav === 'honor' && (
                <BuktiHonorView
                  school={school}
                  bku={bku}
                  rkasItems={rkas}
                  initialSelectedId={selectedHonorId}
                  onCreateTx={handleCreateBkuTx}
                />
              )}
              {activeNav === 'buku-pembantu' && (
                <BukuPembantuView
                  rowsWithBalance={ledger.rowsWithBalance}
                  pajakEntries={pajak}
                  periods={periods}
                  onSettleTax={handleSettleTax}
                />
              )}
              {activeNav === 'laporan' && (
                <LaporanView
                  school={school}
                  rkasItems={rkas}
                  ledger={ledger}
                  pajakEntries={pajak}
                />
              )}
              {activeNav === 'pengaturan' && (
                <PengaturanView
                  school={school}
                  onSave={handleSaveSchool}
                  onExportBackup={() => {
                    const payload = {
                      versiAplikasi: 'ARKAS 4.3.3',
                      tanggalCadangan: new Date().toISOString(),
                      school,
                      rkas,
                      bku,
                      pajak,
                      periods,
                    };
                    const blob = new Blob([JSON.stringify(payload, null, 2)], {
                      type: 'application/json;charset=utf-8;',
                    });
                    const url = URL.createObjectURL(blob);
                    const link = document.createElement('a');
                    link.href = url;
                    link.download = `Cadangan_ARKAS_4.3.3_${school?.npsn ?? 'sekolah'}_${school?.tahunAnggaran ?? 2026}.json`;
                    document.body.appendChild(link);
                    link.click();
                    document.body.removeChild(link);
                    URL.revokeObjectURL(url);
                    showToast('success', 'Berkas cadangan data berhasil diunduh.');
                  }}
                />
              )}
            </>
          )}
        </main>
      </div>

      <OfflineIndicator />

      {/* Transient Toast */}
      {toast && (
        <div
          className={`no-print fixed bottom-5 right-5 z-50 px-4 py-2.5 rounded-lg border text-xs font-medium shadow-sm ${
            toast.type === 'success'
              ? 'bg-slate-900 border-slate-900 text-white'
              : 'bg-red-600 border-red-700 text-white'
          }`}
        >
          {toast.text}
        </div>
      )}
    </div>
  );
}

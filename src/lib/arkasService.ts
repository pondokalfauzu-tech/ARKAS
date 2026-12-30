import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  buildDemoBku,
  buildDemoRkas,
  monthKeyOf,
} from '../data/arkasCatalog';
import type {
  BkuTransaction,
  MonthlyPeriod,
  RkasItem,
  SchoolProfile,
  StatusRkas,
  TaxEntry,
} from '../types/arkas';
import { db, handleFirestoreError, OperationType } from './firebase';

function makeSafeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return `${prefix}_${Date.now()}_${rand}`.replace(/[^a-zA-Z0-9_-]/g, '');
}

function clampStr(value: string | undefined, maxLen: number): string {
  return (value ?? '').trim().slice(0, maxLen);
}

function ensureNonNeg(value: number): number {
  const num = Number(value);
  if (!Number.isFinite(num) || num < 0) return 0;
  return Math.min(num, 100_000_000_000);
}

function ensureMonthArray(arr: number[]): number[] {
  const out = Array.from({ length: 12 }, (_, idx) => ensureNonNeg(arr[idx] ?? 0));
  return out;
}

export async function fetchSchoolProfile(uid: string): Promise<SchoolProfile | null> {
  const path = `schools/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'schools', uid));
    if (!snap.exists()) return null;
    return snap.data() as SchoolProfile;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveSchoolProfile(
  uid: string,
  payload: Omit<SchoolProfile, 'ownerId' | 'createdAt' | 'updatedAt'>,
  isNew: boolean,
): Promise<SchoolProfile> {
  const path = `schools/${uid}`;
  const cleanNpsn = clampStr(payload.npsn, 16).toUpperCase().replace(/[^A-Z0-9]/g, '') || '00000000';
  const baseData: Record<string, unknown> = {
    ownerId: uid,
    namaSekolah: clampStr(payload.namaSekolah, 160) || 'SD Negeri Nusantara',
    npsn: cleanNpsn.length >= 8 ? cleanNpsn : cleanNpsn.padEnd(8, '0'),
    jenjang: payload.jenjang,
    statusSekolah: payload.statusSekolah,
    alamat: clampStr(payload.alamat, 240),
    kecamatan: clampStr(payload.kecamatan, 100),
    kabupaten: clampStr(payload.kabupaten, 100),
    provinsi: clampStr(payload.provinsi, 100),
    tahunAnggaran: Math.min(2100, Math.max(2020, Math.round(payload.tahunAnggaran || 2026))),
    jumlahSiswa: Math.min(50000, Math.max(0, Math.round(payload.jumlahSiswa || 0))),
    paguReguler: ensureNonNeg(payload.paguReguler),
    paguKinerja: ensureNonNeg(payload.paguKinerja),
    paguSilpa: ensureNonNeg(payload.paguSilpa),
    kepalaSekolah: clampStr(payload.kepalaSekolah, 120),
    nipKepalaSekolah: clampStr(payload.nipKepalaSekolah, 40),
    bendahara: clampStr(payload.bendahara, 120),
    nipBendahara: clampStr(payload.nipBendahara, 40),
    komite: clampStr(payload.komite, 120),
    seeded: Boolean(payload.seeded),
    updatedAt: serverTimestamp(),
  };

  try {
    if (isNew) {
      await setDoc(doc(db, 'schools', uid), {
        ...baseData,
        createdAt: serverTimestamp(),
      });
    } else {
      await updateDoc(doc(db, 'schools', uid), baseData);
    }
    return { ...(baseData as unknown as SchoolProfile), ownerId: uid };
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function fetchAllSchoolData(uid: string) {
  const rkasPath = `schools/${uid}/rkas`;
  const bkuPath = `schools/${uid}/bku`;
  const pajakPath = `schools/${uid}/pajak`;
  const periodsPath = `schools/${uid}/periods`;

  const [rkasRes, bkuRes, pajakRes, periodsRes] = await Promise.all([
    getDocs(query(collection(db, rkasPath), where('ownerId', '==', uid), limit(150))).catch((e) =>
      handleFirestoreError(e, OperationType.LIST, rkasPath),
    ),
    getDocs(query(collection(db, bkuPath), where('ownerId', '==', uid), limit(250))).catch((e) =>
      handleFirestoreError(e, OperationType.LIST, bkuPath),
    ),
    getDocs(query(collection(db, pajakPath), where('ownerId', '==', uid), limit(150))).catch((e) =>
      handleFirestoreError(e, OperationType.LIST, pajakPath),
    ),
    getDocs(query(collection(db, periodsPath), where('ownerId', '==', uid), limit(24))).catch((e) =>
      handleFirestoreError(e, OperationType.LIST, periodsPath),
    ),
  ]);

  const rkas: RkasItem[] = rkasRes.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<RkasItem, 'id'>) }));
  const bku: BkuTransaction[] = bkuRes.docs
    .map((d) => ({ id: d.id, ...(d.data() as Omit<BkuTransaction, 'id'>) }))
    .sort((a, b) => a.tanggal.localeCompare(b.tanggal) || a.noBukti.localeCompare(b.noBukti));
  const pajak: TaxEntry[] = pajakRes.docs
    .map((d) => ({ id: d.id, ...(d.data() as Omit<TaxEntry, 'id'>) }))
    .sort((a, b) => a.tanggal.localeCompare(b.tanggal));
  const periods: MonthlyPeriod[] = periodsRes.docs
    .map((d) => ({ id: d.id, ...(d.data() as Omit<MonthlyPeriod, 'id'>) }))
    .sort((a, b) => a.bulan - b.bulan);

  return { rkas, bku, pajak, periods };
}

export async function createRkasItem(
  uid: string,
  item: Omit<RkasItem, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>,
): Promise<RkasItem> {
  const id = makeSafeId('rkas');
  const path = `schools/${uid}/rkas/${id}`;
  const vol = Math.max(0.01, Math.min(1_000_000, Number(item.volume) || 1));
  const harga = ensureNonNeg(item.hargaSatuan);
  const total = Math.round(vol * harga);
  const data = {
    ownerId: uid,
    tahunAnggaran: Math.round(item.tahunAnggaran),
    snp: clampStr(item.snp, 120),
    kodeKegiatan: clampStr(item.kodeKegiatan, 32),
    namaKegiatan: clampStr(item.namaKegiatan, 180),
    kodeRekening: clampStr(item.kodeRekening, 40),
    kategoriBelanja: item.kategoriBelanja,
    uraian: clampStr(item.uraian, 220),
    sumberDana: item.sumberDana,
    volume: vol,
    satuan: clampStr(item.satuan, 40) || 'Paket',
    hargaSatuan: harga,
    totalAnggaran: total,
    alokasiBulan: ensureMonthArray(item.alokasiBulan),
    status: item.status,
    catatan: clampStr(item.catatan, 240),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'schools', uid, 'rkas', id), data);
    return { id, ...(data as unknown as Omit<RkasItem, 'id'>) };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function createRkasItemsBatch(
  uid: string,
  items: Omit<RkasItem, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>[],
): Promise<RkasItem[]> {
  const path = `schools/${uid}/rkas`;
  const created: RkasItem[] = [];
  try {
    const batch = writeBatch(db);
    for (const item of items) {
      const id = makeSafeId('rkas');
      const vol = Math.max(0.01, Math.min(1_000_000, Number(item.volume) || 1));
      const harga = ensureNonNeg(item.hargaSatuan);
      const total = Math.round(vol * harga);
      const data = {
        ownerId: uid,
        tahunAnggaran: Math.round(item.tahunAnggaran),
        snp: clampStr(item.snp, 120),
        kodeKegiatan: clampStr(item.kodeKegiatan, 32),
        namaKegiatan: clampStr(item.namaKegiatan, 180),
        kodeRekening: clampStr(item.kodeRekening, 40),
        kategoriBelanja: item.kategoriBelanja,
        uraian: clampStr(item.uraian, 220),
        sumberDana: item.sumberDana,
        volume: vol,
        satuan: clampStr(item.satuan, 40) || 'Paket',
        hargaSatuan: harga,
        totalAnggaran: total,
        alokasiBulan: ensureMonthArray(item.alokasiBulan),
        status: item.status,
        catatan: clampStr(item.catatan, 240),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      batch.set(doc(db, 'schools', uid, 'rkas', id), data);
      created.push({ id, ...(data as unknown as Omit<RkasItem, 'id'>) });
    }
    await batch.commit();
    return created;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateRkasItem(
  uid: string,
  id: string,
  item: Partial<Omit<RkasItem, 'id' | 'ownerId' | 'tahunAnggaran' | 'createdAt' | 'updatedAt'>>,
): Promise<void> {
  const path = `schools/${uid}/rkas/${id}`;
  const updates: Record<string, unknown> = { updatedAt: serverTimestamp() };
  if (item.snp !== undefined) updates.snp = clampStr(item.snp, 120);
  if (item.kodeKegiatan !== undefined) updates.kodeKegiatan = clampStr(item.kodeKegiatan, 32);
  if (item.namaKegiatan !== undefined) updates.namaKegiatan = clampStr(item.namaKegiatan, 180);
  if (item.kodeRekening !== undefined) updates.kodeRekening = clampStr(item.kodeRekening, 40);
  if (item.kategoriBelanja !== undefined) updates.kategoriBelanja = item.kategoriBelanja;
  if (item.uraian !== undefined) updates.uraian = clampStr(item.uraian, 220);
  if (item.sumberDana !== undefined) updates.sumberDana = item.sumberDana;
  if (item.volume !== undefined) updates.volume = Math.max(0.01, Math.min(1_000_000, Number(item.volume) || 1));
  if (item.satuan !== undefined) updates.satuan = clampStr(item.satuan, 40) || 'Paket';
  if (item.hargaSatuan !== undefined) updates.hargaSatuan = ensureNonNeg(item.hargaSatuan);
  if (item.totalAnggaran !== undefined) updates.totalAnggaran = ensureNonNeg(item.totalAnggaran);
  if (item.alokasiBulan !== undefined) updates.alokasiBulan = ensureMonthArray(item.alokasiBulan);
  if (item.catatan !== undefined) updates.catatan = clampStr(item.catatan, 240);

  try {
    await updateDoc(doc(db, 'schools', uid, 'rkas', id), updates);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateRkasStatus(
  uid: string,
  id: string,
  status: StatusRkas,
): Promise<void> {
  const path = `schools/${uid}/rkas/${id}`;
  try {
    await updateDoc(doc(db, 'schools', uid, 'rkas', id), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteRkasItem(uid: string, id: string): Promise<void> {
  const path = `schools/${uid}/rkas/${id}`;
  try {
    await deleteDoc(doc(db, 'schools', uid, 'rkas', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function deleteRkasItemsBatch(uid: string, ids: string[]): Promise<void> {
  const uniqueIds = Array.from(new Set(ids.filter(Boolean)));
  if (uniqueIds.length === 0) return;
  const path = `schools/${uid}/rkas`;
  const CHUNK_SIZE = 450;
  try {
    for (let i = 0; i < uniqueIds.length; i += CHUNK_SIZE) {
      const batch = writeBatch(db);
      for (const id of uniqueIds.slice(i, i + CHUNK_SIZE)) {
        batch.delete(doc(db, 'schools', uid, 'rkas', id));
      }
      await batch.commit();
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function createBkuTransaction(
  uid: string,
  tx: Omit<BkuTransaction, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>,
  taxPayload?: {
    jenisPajak: TaxEntry['jenisPajak'];
    tarifPersen: number;
    dpp: number;
    nilaiPajak: number;
  } | null,
): Promise<{ tx: BkuTransaction; tax?: TaxEntry }> {
  const txId = makeSafeId('bku');
  const txPath = `schools/${uid}/bku/${txId}`;
  const cleanTx: Record<string, unknown> = {
    ownerId: uid,
    tahunAnggaran: Math.round(tx.tahunAnggaran),
    bulan: Math.min(12, Math.max(1, Math.round(tx.bulan))),
    tanggal: tx.tanggal,
    noBukti: clampStr(tx.noBukti, 48),
    jenis: tx.jenis,
    uraian: clampStr(tx.uraian, 240),
    sumberDana: tx.sumberDana,
    metode: tx.metode,
    rkasId: clampStr(tx.rkasId, 128),
    kodeKegiatan: clampStr(tx.kodeKegiatan, 32),
    kodeRekening: clampStr(tx.kodeRekening, 40),
    kategoriBelanja: tx.kategoriBelanja ?? 'NON_BELANJA',
    penerima: clampStr(tx.penerima, 140),
    debit: ensureNonNeg(tx.debit),
    kredit: ensureNonNeg(tx.kredit),
    nilaiPajak: ensureNonNeg(tx.nilaiPajak),
    jenisPajak: clampStr(tx.jenisPajak, 32),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'schools', uid, 'bku', txId), cleanTx);

    let createdTax: TaxEntry | undefined;
    if (taxPayload && taxPayload.nilaiPajak > 0) {
      const taxId = makeSafeId('tax');
      const cleanTax = {
        ownerId: uid,
        bkuId: txId,
        tahunAnggaran: cleanTx.tahunAnggaran as number,
        bulan: cleanTx.bulan as number,
        tanggal: cleanTx.tanggal as string,
        noBukti: cleanTx.noBukti as string,
        jenisPajak: taxPayload.jenisPajak,
        uraian: cleanTx.uraian as string,
        dpp: ensureNonNeg(taxPayload.dpp),
        tarifPersen: Math.min(100, Math.max(0, Number(taxPayload.tarifPersen) || 0)),
        nilaiPajak: ensureNonNeg(taxPayload.nilaiPajak),
        status: 'BELUM_SETOR' as const,
        ntpn: '',
        tanggalSetor: '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      batch.set(doc(db, 'schools', uid, 'pajak', taxId), cleanTax);
      createdTax = { id: taxId, ...(cleanTax as unknown as Omit<TaxEntry, 'id'>) };
    }

    await batch.commit();
    return {
      tx: { id: txId, ...(cleanTx as unknown as Omit<BkuTransaction, 'id'>) },
      tax: createdTax,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, txPath);
  }
}

const VALID_PAJAK_TYPES = new Set<TaxEntry['jenisPajak']>([
  'PPN',
  'PPH21',
  'PPH22',
  'PPH23',
  'PAJAK_DAERAH',
]);

export async function createBkuTransactionsBatch(
  uid: string,
  txList: Omit<BkuTransaction, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>[],
): Promise<{ txs: BkuTransaction[]; taxes: TaxEntry[] }> {
  const path = `schools/${uid}/bku`;
  const createdTxs: BkuTransaction[] = [];
  const createdTaxes: TaxEntry[] = [];

  try {
    // Keep batches comfortably below Firestore's 500-op limit (each tx may create 2 docs)
    const CHUNK_SIZE = 150;
    for (let i = 0; i < txList.length; i += CHUNK_SIZE) {
      const chunk = txList.slice(i, i + CHUNK_SIZE);
      const batch = writeBatch(db);

      for (const tx of chunk) {
        const txId = makeSafeId('bku');
        const safeBulan = Math.min(12, Math.max(1, Math.round(tx.bulan)));
        const safeDate =
          /^\d{4}-\d{2}-\d{2}$/.test(tx.tanggal)
            ? tx.tanggal
            : `${Math.round(tx.tahunAnggaran)}-${String(safeBulan).padStart(2, '0')}-15`;

        const cleanTx: Record<string, unknown> = {
          ownerId: uid,
          tahunAnggaran: Math.round(tx.tahunAnggaran),
          bulan: safeBulan,
          tanggal: safeDate,
          noBukti: clampStr(tx.noBukti, 48) || `BKU-${String(safeBulan).padStart(2, '0')}001`,
          jenis: tx.jenis,
          uraian: clampStr(tx.uraian, 240) || 'Transaksi BKU',
          sumberDana: tx.sumberDana,
          metode: tx.metode,
          rkasId: clampStr(tx.rkasId, 128),
          kodeKegiatan: clampStr(tx.kodeKegiatan, 32),
          kodeRekening: clampStr(tx.kodeRekening, 40),
          kategoriBelanja: tx.kategoriBelanja ?? 'NON_BELANJA',
          penerima: clampStr(tx.penerima, 140),
          debit: ensureNonNeg(tx.debit),
          kredit: ensureNonNeg(tx.kredit),
          nilaiPajak: ensureNonNeg(tx.nilaiPajak),
          jenisPajak: clampStr(tx.jenisPajak, 32),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };

        batch.set(doc(db, 'schools', uid, 'bku', txId), cleanTx);
        createdTxs.push({ id: txId, ...(cleanTx as unknown as Omit<BkuTransaction, 'id'>) });

        const taxVal = ensureNonNeg(tx.nilaiPajak);
        const jpCandidate = (tx.jenisPajak ?? '').trim().toUpperCase() as TaxEntry['jenisPajak'];
        if (tx.jenis === 'BELANJA' && taxVal > 0) {
          const jenisPajak: TaxEntry['jenisPajak'] = VALID_PAJAK_TYPES.has(jpCandidate)
            ? jpCandidate
            : 'PPN';
          const dpp = ensureNonNeg(tx.kredit);
          const tarifPersen = dpp > 0 ? Math.min(100, Math.round((taxVal / dpp) * 1000) / 10) : 0;
          const taxId = makeSafeId('tax');
          const cleanTax = {
            ownerId: uid,
            bkuId: txId,
            tahunAnggaran: cleanTx.tahunAnggaran as number,
            bulan: safeBulan,
            tanggal: safeDate,
            noBukti: cleanTx.noBukti as string,
            jenisPajak,
            uraian: cleanTx.uraian as string,
            dpp,
            tarifPersen,
            nilaiPajak: taxVal,
            status: 'BELUM_SETOR' as const,
            ntpn: '',
            tanggalSetor: '',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          };
          batch.set(doc(db, 'schools', uid, 'pajak', taxId), cleanTax);
          createdTaxes.push({ id: taxId, ...(cleanTax as unknown as Omit<TaxEntry, 'id'>) });
        }
      }

      await batch.commit();
    }

    return { txs: createdTxs, taxes: createdTaxes };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteBkuTransaction(uid: string, txId: string, linkedTaxIds: string[]): Promise<void> {
  const path = `schools/${uid}/bku/${txId}`;
  try {
    const batch = writeBatch(db);
    batch.delete(doc(db, 'schools', uid, 'bku', txId));
    for (const taxId of linkedTaxIds) {
      batch.delete(doc(db, 'schools', uid, 'pajak', taxId));
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function settleTaxEntry(
  uid: string,
  tax: TaxEntry,
  ntpn: string,
  tanggalSetor: string,
): Promise<void> {
  const path = `schools/${uid}/pajak/${tax.id}`;
  try {
    await updateDoc(doc(db, 'schools', uid, 'pajak', tax.id), {
      status: 'SUDAH_SETOR',
      ntpn: clampStr(ntpn, 48),
      tanggalSetor,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function upsertMonthlyPeriod(
  uid: string,
  period: Omit<MonthlyPeriod, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>,
  existsAlready: boolean,
): Promise<MonthlyPeriod> {
  const id = monthKeyOf(period.tahunAnggaran, period.bulan);
  const path = `schools/${uid}/periods/${id}`;
  const common = {
    status: period.status,
    saldoAkhirBank: Math.round(period.saldoAkhirBank),
    saldoAkhirTunai: Math.round(period.saldoAkhirTunai),
    kasOpnameFisik: ensureNonNeg(period.kasOpnameFisik),
    selisih: Math.round(period.selisih),
    catatan: clampStr(period.catatan, 240),
    closedAt: clampStr(period.closedAt, 40),
    updatedAt: serverTimestamp(),
  };

  try {
    if (existsAlready) {
      await updateDoc(doc(db, 'schools', uid, 'periods', id), common);
    } else {
      await setDoc(doc(db, 'schools', uid, 'periods', id), {
        ownerId: uid,
        tahunAnggaran: Math.round(period.tahunAnggaran),
        bulan: Math.round(period.bulan),
        ...common,
        createdAt: serverTimestamp(),
      });
    }
    return {
      id,
      ownerId: uid,
      tahunAnggaran: period.tahunAnggaran,
      bulan: period.bulan,
      ...common,
    };
  } catch (error) {
    handleFirestoreError(error, existsAlready ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function reopenMonthlyPeriod(
  uid: string,
  period: MonthlyPeriod,
  catatan: string,
): Promise<void> {
  const path = `schools/${uid}/periods/${period.id}`;
  try {
    await updateDoc(doc(db, 'schools', uid, 'periods', period.id), {
      status: 'AKTIF',
      catatan: clampStr(catatan, 240),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function seedDemoSchoolData(uid: string, tahun: number, schoolExists: boolean): Promise<void> {
  const path = `schools/${uid}`;
  try {
    const batch = writeBatch(db);
    const schoolRef = doc(db, 'schools', uid);
    if (!schoolExists) {
      batch.set(schoolRef, {
        ownerId: uid,
        namaSekolah: 'SD Negeri Nusantara 01',
        npsn: '20104821',
        jenjang: 'SD',
        statusSekolah: 'Negeri',
        alamat: 'Jl. Merdeka Pendidikan No. 14',
        kecamatan: 'Menteng',
        kabupaten: 'Jakarta Pusat',
        provinsi: 'DKI Jakarta',
        tahunAnggaran: tahun,
        jumlahSiswa: 240,
        paguReguler: 216000000,
        paguKinerja: 35000000,
        paguSilpa: 12000000,
        kepalaSekolah: 'Dra. Siti Rahmawati, M.Pd.',
        nipKepalaSekolah: '19720418 199802 2 001',
        bendahara: 'Budi Santoso, S.Pd.',
        nipBendahara: '19860912 201101 1 004',
        komite: 'H. Ahmad Wijaya',
        seeded: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      batch.update(schoolRef, {
        paguReguler: 216000000,
        paguKinerja: 35000000,
        paguSilpa: 12000000,
        seeded: true,
        updatedAt: serverTimestamp(),
      });
    }

    for (const item of buildDemoRkas(tahun)) {
      const { id, ...rest } = item;
      batch.set(doc(db, 'schools', uid, 'rkas', id), {
        ...rest,
        ownerId: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    for (const tx of buildDemoBku(tahun)) {
      const { id, ...rest } = tx;
      batch.set(doc(db, 'schools', uid, 'bku', id), {
        ...rest,
        ownerId: uid,
        rkasId: (rest as { rkasId?: string }).rkasId ?? '',
        kodeKegiatan: (rest as { kodeKegiatan?: string }).kodeKegiatan ?? '',
        kodeRekening: (rest as { kodeRekening?: string }).kodeRekening ?? '',
        penerima: (rest as { penerima?: string }).penerima ?? '',
        jenisPajak: (rest as { jenisPajak?: string }).jenisPajak ?? '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    // Two sample tax entries linked to demo BKU transactions
    batch.set(doc(db, 'schools', uid, 'pajak', 'tax_demo_01'), {
      ownerId: uid,
      bkuId: 'bku_demo_05',
      tahunAnggaran: tahun,
      bulan: 1,
      tanggal: `${tahun}-01-28`,
      noBukti: 'BPU-001',
      jenisPajak: 'PPN',
      uraian: 'PPN Pembelian Kertas HVS A4 & ATK Semester Genap',
      dpp: 2500000,
      tarifPersen: 11,
      nilaiPajak: 275000,
      status: 'SUDAH_SETOR',
      ntpn: 'A4F92B8C1E03D712',
      tanggalSetor: `${tahun}-01-31`,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'schools', uid, 'pajak', 'tax_demo_02'), {
      ownerId: uid,
      bkuId: 'bku_demo_07',
      tahunAnggaran: tahun,
      bulan: 2,
      tanggal: `${tahun}-02-12`,
      noBukti: 'BNU-002',
      jenisPajak: 'PPH22',
      uraian: 'PPh 22 Pengadaan Buku Teks Utama Kurikulum Merdeka',
      dpp: 9500000,
      tarifPersen: 1.5,
      nilaiPajak: 142500,
      status: 'BELUM_SETOR',
      ntpn: '',
      tanggalSetor: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    // Period 1 closed, Period 2 active
    batch.set(doc(db, 'schools', uid, 'periods', monthKeyOf(tahun, 1)), {
      ownerId: uid,
      tahunAnggaran: tahun,
      bulan: 1,
      status: 'TUTUP',
      saldoAkhirBank: 96100000,
      saldoAkhirTunai: 12500000,
      kasOpnameFisik: 12500000,
      selisih: 0,
      catatan: 'Saldo kas fisik sesuai dengan buku kas umum Januari.',
      closedAt: `${tahun}-01-31`,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'schools', uid, 'periods', monthKeyOf(tahun, 2)), {
      ownerId: uid,
      tahunAnggaran: tahun,
      bulan: 2,
      status: 'AKTIF',
      saldoAkhirBank: 79100000,
      saldoAkhirTunai: 12500000,
      kasOpnameFisik: 12500000,
      selisih: 0,
      catatan: '',
      closedAt: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

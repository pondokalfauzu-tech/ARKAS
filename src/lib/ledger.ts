import type { BkuTransaction, RkasItem, SchoolProfile, SumberDana, TaxEntry } from '../types/arkas';

export interface BkuRowWithBalance extends BkuTransaction {
  bankDelta: number;
  tunaiDelta: number;
  saldoBank: number;
  saldoTunai: number;
  saldoTotal: number;
}

export interface LedgerSummary {
  totalPagu: number;
  paguBySource: Record<SumberDana, number>;
  totalRkas: number;
  rkasBySource: Record<SumberDana, number>;
  rkasOperasi: number;
  rkasModal: number;
  totalPenerimaan: number;
  totalBelanja: number;
  belanjaOperasi: number;
  belanjaModal: number;
  belanjaBySource: Record<SumberDana, number>;
  saldoBank: number;
  saldoTunai: number;
  saldoTotal: number;
  serapanPersen: number;
  rencanaPersen: number;
  pajakTerpungut: number;
  pajakSudahSetor: number;
  pajakBelumSetor: number;
  monthlyStats: {
    bulan: number;
    label: string;
    rencana: number;
    realisasi: number;
    penerimaan: number;
  }[];
  snpStats: { snp: string; short: string; rencana: number; realisasi: number }[];
  rowsWithBalance: BkuRowWithBalance[];
}

const SHORT_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

export function computeTxDeltas(tx: BkuTransaction): { bankDelta: number; tunaiDelta: number } {
  switch (tx.jenis) {
    case 'SALDO_AWAL':
    case 'TERIMA_DANA':
    case 'BUNGA_BANK':
      return tx.metode === 'TUNAI'
        ? { bankDelta: 0, tunaiDelta: tx.debit }
        : { bankDelta: tx.debit, tunaiDelta: 0 };
    case 'TARIK_TUNAI': {
      const amt = Math.max(tx.debit, tx.kredit);
      return { bankDelta: -amt, tunaiDelta: amt };
    }
    case 'SETOR_TUNAI': {
      const amt = Math.max(tx.debit, tx.kredit);
      return { bankDelta: amt, tunaiDelta: -amt };
    }
    case 'BELANJA':
    case 'ADMIN_BANK':
    case 'SETOR_PAJAK':
      return tx.metode === 'TUNAI'
        ? { bankDelta: 0, tunaiDelta: -tx.kredit }
        : { bankDelta: -tx.kredit, tunaiDelta: 0 };
    case 'PUNGUT_PAJAK':
      return tx.metode === 'TUNAI'
        ? { bankDelta: 0, tunaiDelta: tx.debit }
        : { bankDelta: tx.debit, tunaiDelta: 0 };
    default:
      return tx.metode === 'TUNAI'
        ? { bankDelta: 0, tunaiDelta: tx.debit - tx.kredit }
        : { bankDelta: tx.debit - tx.kredit, tunaiDelta: 0 };
  }
}

export function computeLedger(
  school: SchoolProfile | null,
  rkas: RkasItem[],
  bku: BkuTransaction[],
  pajak: TaxEntry[],
): LedgerSummary {
  const paguBySource: Record<SumberDana, number> = {
    BOS_REGULER: school?.paguReguler ?? 0,
    BOS_KINERJA: school?.paguKinerja ?? 0,
    SILPA: school?.paguSilpa ?? 0,
  };
  const totalPagu = paguBySource.BOS_REGULER + paguBySource.BOS_KINERJA + paguBySource.SILPA;

  const rkasBySource: Record<SumberDana, number> = { BOS_REGULER: 0, BOS_KINERJA: 0, SILPA: 0 };
  let totalRkas = 0;
  let rkasOperasi = 0;
  let rkasModal = 0;
  const rencanaBulan = Array(12).fill(0) as number[];
  const snpMap = new Map<string, { rencana: number; realisasi: number }>();

  for (const item of rkas) {
    totalRkas += item.totalAnggaran;
    rkasBySource[item.sumberDana] += item.totalAnggaran;
    if (item.kategoriBelanja === 'MODAL') {
      rkasModal += item.totalAnggaran;
    } else {
      rkasOperasi += item.totalAnggaran;
    }
    for (let i = 0; i < 12; i++) {
      rencanaBulan[i] += item.alokasiBulan?.[i] ?? 0;
    }
    const existing = snpMap.get(item.snp) ?? { rencana: 0, realisasi: 0 };
    existing.rencana += item.totalAnggaran;
    snpMap.set(item.snp, existing);
  }

  const rkasLookup = new Map(rkas.map((i) => [i.id, i]));
  const sortedBku = [...bku].sort(
    (a, b) => a.tanggal.localeCompare(b.tanggal) || a.noBukti.localeCompare(b.noBukti),
  );

  let saldoBank = 0;
  let saldoTunai = 0;
  let totalPenerimaan = 0;
  let totalBelanja = 0;
  let belanjaOperasi = 0;
  let belanjaModal = 0;
  const belanjaBySource: Record<SumberDana, number> = { BOS_REGULER: 0, BOS_KINERJA: 0, SILPA: 0 };
  const realisasiBulan = Array(12).fill(0) as number[];
  const penerimaanBulan = Array(12).fill(0) as number[];

  const rowsWithBalance: BkuRowWithBalance[] = sortedBku.map((tx) => {
    const { bankDelta, tunaiDelta } = computeTxDeltas(tx);
    saldoBank += bankDelta;
    saldoTunai += tunaiDelta;

    const mIdx = Math.min(11, Math.max(0, tx.bulan - 1));
    if (tx.jenis === 'SALDO_AWAL' || tx.jenis === 'TERIMA_DANA' || tx.jenis === 'BUNGA_BANK') {
      totalPenerimaan += tx.debit;
      penerimaanBulan[mIdx] += tx.debit;
    }
    if (tx.jenis === 'BELANJA') {
      totalBelanja += tx.kredit;
      realisasiBulan[mIdx] += tx.kredit;
      belanjaBySource[tx.sumberDana] += tx.kredit;
      if (tx.kategoriBelanja === 'MODAL') {
        belanjaModal += tx.kredit;
      } else {
        belanjaOperasi += tx.kredit;
      }
      const linkedRkas = tx.rkasId ? rkasLookup.get(tx.rkasId) : undefined;
      if (linkedRkas) {
        const entry = snpMap.get(linkedRkas.snp) ?? { rencana: 0, realisasi: 0 };
        entry.realisasi += tx.kredit;
        snpMap.set(linkedRkas.snp, entry);
      }
    }

    return {
      ...tx,
      bankDelta,
      tunaiDelta,
      saldoBank,
      saldoTunai,
      saldoTotal: saldoBank + saldoTunai,
    };
  });

  const pajakTerpungut = pajak.reduce((acc, t) => acc + t.nilaiPajak, 0);
  const pajakSudahSetor = pajak
    .filter((t) => t.status === 'SUDAH_SETOR')
    .reduce((acc, t) => acc + t.nilaiPajak, 0);
  const pajakBelumSetor = Math.max(0, pajakTerpungut - pajakSudahSetor);

  const monthlyStats = SHORT_MONTHS.map((label, i) => ({
    bulan: i + 1,
    label,
    rencana: rencanaBulan[i],
    realisasi: realisasiBulan[i],
    penerimaan: penerimaanBulan[i],
  }));

  const snpStats = Array.from(snpMap.entries())
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([snp, vals]) => ({
      snp,
      short: snp.split('.')[0] ? `SNP ${snp.split('.')[0]}` : snp.slice(0, 12),
      rencana: vals.rencana,
      realisasi: vals.realisasi,
    }));

  const denom = totalPagu > 0 ? totalPagu : totalRkas;

  return {
    totalPagu,
    paguBySource,
    totalRkas,
    rkasBySource,
    rkasOperasi,
    rkasModal,
    totalPenerimaan,
    totalBelanja,
    belanjaOperasi,
    belanjaModal,
    belanjaBySource,
    saldoBank,
    saldoTunai,
    saldoTotal: saldoBank + saldoTunai,
    serapanPersen: denom > 0 ? (totalBelanja / denom) * 100 : 0,
    rencanaPersen: totalPagu > 0 ? (totalRkas / totalPagu) * 100 : 0,
    pajakTerpungut,
    pajakSudahSetor,
    pajakBelumSetor,
    monthlyStats,
    snpStats,
    rowsWithBalance,
  };
}

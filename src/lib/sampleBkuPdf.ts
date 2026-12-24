function escapePdfText(text: string): string {
  return text.replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');
}

/**
 * Generates a valid PDF-1.4 sample BKU document in pure TypeScript
 * so users can download and test the PDF-to-BKU importer immediately.
 */
export function buildSampleBkuPdfBlob(tahun: number, bulan: number): Blob {
  const mStr = String(Math.min(12, Math.max(1, bulan))).padStart(2, '0');
  const namaBulan = [
    'JANUARI',
    'FEBRUARI',
    'MARET',
    'APRIL',
    'MEI',
    'JUNI',
    'JULI',
    'AGUSTUS',
    'SEPTEMBER',
    'OKTOBER',
    'NOVEMBER',
    'DESEMBER',
  ][Math.min(11, Math.max(0, bulan - 1))];

  const lines = [
    `BUKU KAS UMUM (BKU) - CONTOH IMPOR PDF ARKAS 4.3.3`,
    `Satuan Pendidikan: SD Negeri Nusantara 01 | NPSN: 20104821 | Bulan: ${namaBulan} ${tahun}`,
    `------------------------------------------------------------------------------------------`,
    `1. Tanggal: ${tahun}-${mStr}-02 | No Bukti: BKU-${mStr}01 | Jenis: TERIMA_DANA | Metode: BANK`,
    `   Uraian: Penerimaan Dana BOSP Reguler Tahap I | Sumber Dana: BOS_REGULER`,
    `   Debit: 54000000 | Kredit: 0`,
    ``,
    `2. Tanggal: ${tahun}-${mStr}-05 | No Bukti: BKU-${mStr}02 | Jenis: TARIK_TUNAI | Metode: TUNAI`,
    `   Uraian: Penarikan Tunai dari Rekening Bank ke Kas Bendahara | Sumber Dana: BOS_REGULER`,
    `   Debit: 12000000 | Kredit: 12000000`,
    ``,
    `3. Tanggal: ${tahun}-${mStr}-09 | No Bukti: BPU-${mStr}01 | Jenis: BELANJA | Metode: TUNAI`,
    `   Kode Keg: 06.05.08 | Kode Rek: 5.1.02.01.01.0024 | Kategori: OPERASI`,
    `   Uraian: Pembelian Kertas HVS A4 70gr, Tinta Printer & ATK Sekolah | Penerima: Toko Sinar Jaya`,
    `   Sumber Dana: BOS_REGULER | Debit: 0 | Kredit: 2450000 | Pajak: PPN 269500`,
    ``,
    `4. Tanggal: ${tahun}-${mStr}-14 | No Bukti: BNU-${mStr}02 | Jenis: BELANJA | Metode: BANK`,
    `   Kode Keg: 06.07.01 | Kode Rek: 5.1.02.02.01.0063 | Kategori: OPERASI`,
    `   Uraian: Pembayaran Langganan Internet Fiber Optik & Listrik | Penerima: PT Telkom / PLN`,
    `   Sumber Dana: BOS_REGULER | Debit: 0 | Kredit: 1150000 | Pajak: 0`,
    ``,
    `5. Tanggal: ${tahun}-${mStr}-20 | No Bukti: BNU-${mStr}03 | Jenis: BELANJA | Metode: BANK`,
    `   Kode Keg: 02.02.01 | Kode Rek: 5.2.05.01.01.0001 | Kategori: MODAL`,
    `   Uraian: Pengadaan Buku Referensi Literasi & Numerasi (SIPLah) | Penerima: CV Pustaka Edukasi`,
    `   Sumber Dana: BOS_REGULER | Debit: 0 | Kredit: 6800000 | Pajak: PPH22 102000`,
    ``,
    `6. Tanggal: ${tahun}-${mStr}-25 | No Bukti: BPU-${mStr}04 | Jenis: BELANJA | Metode: TUNAI`,
    `   Kode Keg: 07.12.01 | Kode Rek: 5.1.02.02.01.0013 | Kategori: OPERASI`,
    `   Uraian: Pembayaran Honor Tenaga Administrasi & Kebersihan | Penerima: Tenaga Honorer Sekolah`,
    `   Sumber Dana: BOS_REGULER | Debit: 0 | Kredit: 3000000 | Pajak: 0`,
    ``,
    `7. Tanggal: ${tahun}-${mStr}-28 | No Bukti: BKU-${mStr}03 | Jenis: ADMIN_BANK | Metode: BANK`,
    `   Uraian: Biaya Administrasi Bank Bulanan | Sumber Dana: BOS_REGULER`,
    `   Debit: 0 | Kredit: 15000`,
    `------------------------------------------------------------------------------------------`,
    `Catatan: Unggah kembali file ini pada menu Impor PDF BKU untuk uji pengisian otomatis.`,
  ];

  const streamOps = ['BT', '/F1 10 Tf', '36 792 Td', '13.5 TL'];
  for (let i = 0; i < lines.length; i++) {
    const safe = escapePdfText(lines[i]);
    if (i === 0) {
      streamOps.push('/F2 12 Tf', `(${safe}) Tj`, 'T*', '/F1 8.5 Tf');
    } else {
      streamOps.push(`(${safe}) Tj`, 'T*');
    }
  }
  streamOps.push('ET');
  const streamContent = streamOps.join('\n');

  const objects: string[] = [
    '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n',
    '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n',
    '3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >>\nendobj\n',
    '4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n',
    '5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>\nendobj\n',
    `6 0 obj\n<< /Length ${streamContent.length} >>\nstream\n${streamContent}\nendstream\nendobj\n`,
  ];

  let pdf = '%PDF-1.4\n';
  const offsets: number[] = [0];
  for (const obj of objects) {
    offsets.push(pdf.length);
    pdf += obj;
  }

  const xrefOffset = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n`;
  pdf += '0000000000 65535 f \n';
  for (let i = 1; i < offsets.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;

  return new Blob([pdf], { type: 'application/pdf' });
}

export function downloadSampleBkuPdf(tahun: number, bulan: number): void {
  const mStr = String(Math.min(12, Math.max(1, bulan))).padStart(2, '0');
  const blob = buildSampleBkuPdfBlob(tahun, bulan);
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `Contoh_BKU_ARKAS_4.3.3_${tahun}_${mStr}.pdf`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

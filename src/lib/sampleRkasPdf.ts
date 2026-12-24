function escapePdfText(text: string): string {
  return text.replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');
}

/**
 * Generates a valid PDF-1.4 sample RKAS document in pure TypeScript
 * so users can download and test the PDF-to-Kertas-Kerja importer immediately.
 */
export function buildSampleRkasPdfBlob(tahun: number): Blob {
  const lines = [
    `LEMBAR KERTAS KERJA RKAS - CONTOH IMPOR ARKAS 4.3.3`,
    `Satuan Pendidikan: SD Negeri Nusantara 01 | NPSN: 20104821 | TA: ${tahun}`,
    `------------------------------------------------------------------------------`,
    `1. Kode Keg: 06.05.08 | Penyediaan Bahan Habis Pakai / ATK Sekolah`,
    `   Kode Rek: 5.1.02.01.01.0024 | Belanja Alat/Bahan Kantor - ATK (OPERASI)`,
    `   Uraian: Kertas HVS A4 70gr, Map & Spidol Whiteboard`,
    `   Sumber Dana: BOS_REGULER | Volume: 6 | Satuan: Paket | Harga: 950000 | Total: 5700000`,
    ``,
    `2. Kode Keg: 06.07.01 | Pembayaran Langganan Daya dan Jasa`,
    `   Kode Rek: 5.1.02.02.01.0063 | Belanja Internet & Listrik (OPERASI)`,
    `   Uraian: Langganan Internet Fiber Optik Sekolah`,
    `   Sumber Dana: BOS_REGULER | Volume: 12 | Satuan: Bulan | Harga: 650000 | Total: 7800000`,
    ``,
    `3. Kode Keg: 02.02.01 | Pengembangan Perpustakaan dan Pojok Baca`,
    `   Kode Rek: 5.2.05.01.01.0001 | Belanja Modal Buku Teks Pelajaran (MODAL)`,
    `   Uraian: Buku Referensi Literasi & Numerasi Kelas 1-6`,
    `   Sumber Dana: BOS_REGULER | Volume: 80 | Satuan: Eksemplar | Harga: 85000 | Total: 6800000`,
    ``,
    `4. Kode Keg: 05.08.04 | Penyediaan Alat Multimedia Pembelajaran`,
    `   Kode Rek: 5.2.02.10.01.0002 | Belanja Modal Personal Computer / Laptop (MODAL)`,
    `   Uraian: Pengadaan Laptop Asesmen Siswa (SIPLah)`,
    `   Sumber Dana: BOS_KINERJA | Volume: 2 | Satuan: Unit | Harga: 6500000 | Total: 13000000`,
    ``,
    `5. Kode Keg: 05.05.02 | Pemeliharaan Sarana dan Prasarana Sekolah`,
    `   Kode Rek: 5.1.02.03.02.0117 | Belanja Pemeliharaan Gedung (OPERASI)`,
    `   Uraian: Perbaikan Pintu Kelas & Pengecatan Ringan Ruang Guru`,
    `   Sumber Dana: SILPA | Volume: 1 | Satuan: Paket | Harga: 4500000 | Total: 4500000`,
    `------------------------------------------------------------------------------`,
    `Total Keseluruhan Anggaran: Rp 37.800.000`,
  ];

  const streamOps = ['BT', '/F1 10 Tf', '40 790 Td', '14 TL'];
  for (let i = 0; i < lines.length; i++) {
    const safe = escapePdfText(lines[i]);
    if (i === 0) {
      streamOps.push('/F2 13 Tf', `(${safe}) Tj`, 'T*', '/F1 9 Tf');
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

export function downloadSampleRkasPdf(tahun: number): void {
  const blob = buildSampleRkasPdfBlob(tahun);
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `Contoh_RKAS_ARKAS_4.3.3_${tahun}.pdf`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

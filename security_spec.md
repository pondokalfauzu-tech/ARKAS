# Spesifikasi Keamanan Firestore — ARKAS 4.3.3

## 1. Data Invariants
1. Setiap sekolah diidentifikasi oleh `/schools/{schoolId}` dengan `schoolId == request.auth.uid` dan `ownerId == request.auth.uid`.
2. Seluruh subkoleksi (`rkas`, `bku`, `pajak`, `periods`) wajib merujuk pada dokumen induk `/schools/{schoolId}` yang benar-benar ada (`exists(...)`).
3. Seluruh operasi tulis mewajibkan pengguna terautentikasi dengan email terverifikasi (`request.auth.token.email_verified == true`).
4. Tidak ada field bayangan (shadow fields) yang diperbolehkan — seluruh `create` diperiksa dengan `hasAll` dan `hasOnly`, seluruh `update` diperiksa dengan `affectedKeys().hasOnly(...)` dan dibungkus helper `isValid[Entity](incoming())`.
5. Field imutabel (`ownerId`, `createdAt`, `tahunAnggaran` pada beberapa entitas) tidak dapat diubah setelah dibuat.
6. Seluruh timestamp `createdAt` dan `updatedAt` divalidasi dengan `request.time` (server timestamp).
7. Periode BKU yang sudah berstatus `TUTUP` terkunci dari perubahan biasa (terminal state lock kecuali pembukaan kembali eksplisit tidak diizinkan pada level baris transaksi).
8. `allow list` selalu memvalidasi `schoolId == request.auth.uid && resource.data.ownerId == request.auth.uid`.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Cross-Tenant Read**: User B mencoba membaca `/schools/{uidA}/rkas/{itemId}` → `PERMISSION_DENIED`.
2. **Owner Spoofing**: User A membuat `rkas` dengan `ownerId: uidB` → `PERMISSION_DENIED`.
3. **Unverified Email Write**: Token dengan `email_verified: false` mencoba menulis `/schools/{uidA}` → `PERMISSION_DENIED`.
4. **Shadow Field Injection**: Create `rkas` dengan field tambahan `isApprovedByDinas: true` → `PERMISSION_DENIED`.
5. **ID Poisoning**: Create dokumen dengan ID sepanjang 500 karakter atau mengandung spasi/`$` → `PERMISSION_DENIED`.
6. **Negative Budget Injection**: Create `rkas` dengan `hargaSatuan: -1000` atau `totalAnggaran: -5000` → `PERMISSION_DENIED`.
7. **Unbounded Array Attack**: Create `rkas` dengan `alokasiBulan` berisi 500 elemen → `PERMISSION_DENIED`.
8. **Type Poisoning on Update**: Update `rkas.status` menjadi `12345` atau `"INVALID"` → `PERMISSION_DENIED`.
9. **Immutable Field Mutation**: Update `bku` untuk mengubah `ownerId` atau `createdAt` → `PERMISSION_DENIED`.
10. **Client Timestamp Forgery**: Create `bku` dengan `createdAt` dipalsukan ke tahun 2020 bukan `request.time` → `PERMISSION_DENIED`.
11. **Terminal State Bypass**: Update `periods/2026_01` yang sudah berstatus `TUTUP` untuk mengubah `saldoAkhirTunai` → `PERMISSION_DENIED`.
12. **Blanket List Scraping**: Query `collection(db, 'schools/' + uidA + '/bku')` oleh User B tanpa kecocokan UID → `PERMISSION_DENIED`.

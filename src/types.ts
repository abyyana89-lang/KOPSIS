export interface StudentRecord {
  id: number; // Row index
  kelas: string;
  nama: string;
  nisn: string;
  ukuranKaos: string;
  ukuranJas: string;
  jumlahHarusDibayar: number;
  jumlahSudahMasuk: number;
  sisaTunggakan: number;
  statusPelunasan: string;
  payments: PaymentEntry[];
}

export interface PaymentEntry {
  tanggal: string;
  pembayaran: number;
  buktiBayar: string;
}

export const EXPECTED_HEADERS = [
  'KELAS',
  'NAMA',
  'NISN',
  'UKURAN KAOS OLAHRAGA',
  'UKURAN JAS ALMAMATER',
  'JUMLAH HARUS DI BAYAR',
  'JUMLAH SUDAH MASUK',
  'SISA TUNGGAKAN',
  'STATUS PELUNASAN',
  // up to 11 payments (3 cols each: Tanggal, Pembayaran, Bukti Bayar)
  ...Array.from({ length: 11 }).flatMap((_, i) => [
    `Tanggal ${i + 1}`,
    `Pembayaran ${i + 1}`,
    `Bukti Bayar ${i + 1}`
  ]),
  'Atribut Sekolah',
  'Kartu Pelajar',
  'Name Tag',
  'Topi dan Sabuk',
  'Pakaian Olahraga',
  'Jas Almamater',
  'Asal Sekolah'
];

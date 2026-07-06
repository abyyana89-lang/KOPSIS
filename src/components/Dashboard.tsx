import { useState, useEffect } from 'react';
import { EXPECTED_HEADERS } from '../types';
import { SheetData, getSheetData, updateHeaders, updateAllSheetRows } from '../lib/sheets';
import { Users, DollarSign, Wallet, FileText, CheckCircle, Save } from 'lucide-react';

interface DashboardProps {
  sheetTitle: string;
}

export default function Dashboard({ sheetTitle }: DashboardProps) {
  const [data, setData] = useState<SheetData | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [globalNominal, setGlobalNominal] = useState(() => localStorage.getItem('global_nominal') || '700000');
  const [isUpdatingAll, setIsUpdatingAll] = useState(false);
  const [updateNotification, setUpdateNotification] = useState('');

  useEffect(() => {
    loadData();
  }, [sheetTitle]);

  const loadData = async () => {
    try {
      setLoading(true);
      let sheetData = await getSheetData(sheetTitle);
      
      // Auto setup headers if empty
      if (sheetData.headers.length === 0) {
        await updateHeaders(sheetTitle, EXPECTED_HEADERS);
        sheetData = await getSheetData(sheetTitle);
      }
      
      setData(sheetData);
    } catch (error: any) {
      console.error(error);
      if (error.message?.includes('Office') || error.message?.includes('not supported for this document')) {
        setErrorMsg('File Spreadsheet Anda masih dalam format Microsoft Excel (.xlsx). Google Sheets API hanya dapat mengubah dokumen berformat asli Google Sheets. Silakan buka file Anda di Google Drive, klik "File" -> "Simpan sebagai Google Spreadsheet", lalu ubah SPREADSHEET_ID di kode (atau hubungi admin) dengan ID file yang baru.');
      } else {
        setErrorMsg(`Gagal memuat data dari Spreadsheet: ${error.message || 'Pastikan ID Spreadsheet benar dan Anda memiliki akses.'}`);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateAllNominal = async () => {
    if (!data) return;
    const cleanNominalStr = globalNominal.replace(/[^0-9]/g, '');
    const cleanNominal = parseInt(cleanNominalStr) || 0;
    
    if (cleanNominal <= 0) {
      alert('Masukkan nominal yang valid!');
      return;
    }

    const confirmMsg = `Apakah Anda yakin ingin mengubah nominal "Jumlah Harus Di Bayar" menjadi Rp ${cleanNominal.toLocaleString('id-ID')} untuk SEMUA (${data.rows.length}) siswa?\n\nSisa tunggakan dan status pelunasan setiap siswa akan otomatis dihitung ulang.`;
    if (!window.confirm(confirmMsg)) {
      return;
    }

    setIsUpdatingAll(true);
    setUpdateNotification('');
    try {
      // 1. Fetch latest data to ensure we are not working on stale rows
      const latestData = await getSheetData(sheetTitle);
      const latestHeaders = latestData.headers;
      const latestRows = latestData.rows;

      const getColIdx = (name: string) => latestHeaders.findIndex(h => h.toUpperCase() === name.toUpperCase());
      const nIdx = getColIdx('JUMLAH HARUS DI BAYAR');
      const mIdx = getColIdx('JUMLAH SUDAH MASUK');
      const sIdx = getColIdx('SISA TUNGGAKAN');
      const stIdx = getColIdx('STATUS PELUNASAN');

      if (nIdx === -1) {
        throw new Error('Kolom "JUMLAH HARUS DI BAYAR" tidak ditemukan di Spreadsheet.');
      }

      // 2. Map through all rows and update the nominal, sisa, and status
      const updatedRows = latestRows.map(row => {
        const newRow = [...row];
        
        // Ensure row has enough columns
        while (newRow.length < latestHeaders.length) {
          newRow.push('');
        }

        // Set the new nominal value
        newRow[nIdx] = cleanNominalStr;

        // Calculate current total paid
        let totalMasuk = 0;
        for (let i = 0; i < 11; i++) {
          const pIdx = latestHeaders.findIndex(h => {
            const text = h.trim();
            const regex = new RegExp(`^PEMBAYARAN\\s*${i + 1}(?:\\b|\\D)`, 'i');
            return regex.test(text);
          });
          if (pIdx !== -1) {
            const val = parseInt((newRow[pIdx] || '').toString().replace(/[^0-9]/g, ''));
            if (!isNaN(val)) totalMasuk += val;
          }
        }

        // Calculate sisa
        const sisa = cleanNominal - totalMasuk;
        const status = sisa <= 0 ? 'LUNAS' : 'BELUM LUNAS';

        if (mIdx !== -1 && mIdx < newRow.length) newRow[mIdx] = totalMasuk.toString();
        if (sIdx !== -1 && sIdx < newRow.length) newRow[sIdx] = sisa.toString();
        if (stIdx !== -1 && stIdx < newRow.length) newRow[stIdx] = status;

        return newRow;
      });

      // 3. Perform bulk update
      await updateAllSheetRows(sheetTitle, updatedRows);

      // Save to localStorage so that the StudentManager forms also get this default value
      localStorage.setItem('global_nominal', cleanNominalStr);

      // 4. Update local state
      setData({ headers: latestHeaders, rows: updatedRows });
      setUpdateNotification(`Berhasil memperbarui ${updatedRows.length} siswa!`);
      setTimeout(() => setUpdateNotification(''), 4000);
    } catch (err: any) {
      console.error(err);
      alert('Gagal memperbarui nominal siswa: ' + (err.message || 'Error'));
    } finally {
      setIsUpdatingAll(false);
    }
  };

  if (loading) {
    return <div className="flex h-64 items-center justify-center"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div></div>;
  }


  if (errorMsg) {
    return (
      <div className="bg-red-500/10 border border-red-500/20 text-red-400 p-6 rounded-xl text-center">
        <p>{errorMsg}</p>
      </div>
    );
  }

  if (!data) return <div>Failed to load data</div>;

  // Process data for dashboard
  const headers = data.headers;
  
  const getIndex = (name: string) => headers.findIndex(h => h.toUpperCase() === name.toUpperCase());
  const kelasIdx = getIndex('KELAS');
  const nominalIdx = getIndex('JUMLAH HARUS DI BAYAR');
  const masukIdx = getIndex('JUMLAH SUDAH MASUK');
  const sisaIdx = getIndex('SISA TUNGGAKAN');

  const rows = data.rows;
  
  let totalSiswa = rows.length;
  let totalUangHarusMasuk = 0;
  let totalUangMasuk = 0;
  
  const classStats: Record<string, any> = {};

  rows.forEach(row => {
    const kelas = row[kelasIdx] || 'Belum Ada Kelas';
    const nominal = parseInt(row[nominalIdx]?.replace(/[^0-9]/g, '') || '0');
    
    let masuk = 0;
    for (let i = 0; i < 11; i++) {
      const pIdx = headers.findIndex(h => {
        const text = h.trim();
        const regex = new RegExp(`^PEMBAYARAN\\s*${i + 1}(?:\\b|\\D)`, 'i');
        return regex.test(text);
      });
      if (pIdx !== -1) {
        const val = parseInt((row[pIdx] || '').replace(/[^0-9]/g, ''));
        if (!isNaN(val)) masuk += val;
      }
    }
    
    const sisa = nominal - masuk;

    totalUangHarusMasuk += nominal;
    totalUangMasuk += masuk;

    if (!classStats[kelas]) {
      classStats[kelas] = { siswa: 0, harusMasuk: 0, masuk: 0, sisa: 0 };
    }
    classStats[kelas].siswa += 1;
    classStats[kelas].harusMasuk += nominal;
    classStats[kelas].masuk += masuk;
    classStats[kelas].sisa += sisa;
  });

  const totalSisa = totalUangHarusMasuk - totalUangMasuk;

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(val);
  };

  return (
    <div className="space-y-6">
      {/* Global Nominal Settings Card */}
      <div className="bg-[#1B1E29] p-6 rounded-2xl border border-[#2A2E3D] shadow-md flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-1 flex-1">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 bg-blue-500 rounded-full animate-pulse"></span>
            <h4 className="text-xs font-bold text-white uppercase tracking-wider">PENGATURAN TAGIHAN GLOBAL</h4>
          </div>
          <p className="text-xs text-slate-300 font-medium">
            Gunakan input di bawah untuk menyamakan nominal <strong>"Jumlah Harus Di Bayar"</strong> untuk seluruh siswa sekaligus, serta mengunci nilai default siswa baru.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 min-w-full md:min-w-[420px] lg:min-w-[450px]">
          <div className="relative flex-1">
            <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400 font-serif text-sm">
              Rp
            </div>
            <input
              type="text"
              placeholder="Contoh: 700.000"
              className="w-full bg-[#12141C] text-white border border-[#2A2E3D] focus:border-blue-500 focus:ring-1 focus:ring-blue-500 rounded-xl p-3 pl-10 outline-none font-mono font-bold text-sm"
              value={globalNominal ? parseInt(globalNominal.replace(/[^0-9]/g, '') || '0').toLocaleString('id-ID') : ''}
              onChange={(e) => {
                const raw = e.target.value.replace(/[^0-9]/g, '');
                setGlobalNominal(raw);
                localStorage.setItem('global_nominal', raw);
              }}
            />
          </div>

          <button
            type="button"
            disabled={isUpdatingAll}
            onClick={handleUpdateAllNominal}
            className="flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-5 py-3 rounded-xl text-xs font-bold transition-all shadow-md shadow-blue-600/15 disabled:opacity-50 whitespace-nowrap"
          >
            <Save className="w-4 h-4" />
            {isUpdatingAll ? 'Memproses...' : 'Terapkan Ke Semua Siswa'}
          </button>
        </div>

        {updateNotification && (
          <div className="fixed bottom-4 right-4 bg-emerald-600 text-white font-bold text-xs py-3 px-5 rounded-xl shadow-2xl flex items-center gap-2 animate-bounce z-50">
            <CheckCircle className="w-4 h-4" />
            {updateNotification}
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-[#1B1E29] p-6 rounded-2xl border border-[#2A2E3D] flex items-start gap-4 transition-all duration-300 hover:border-blue-500/30">
          <div className="p-3 bg-blue-500/10 text-blue-400 rounded-xl shadow-sm shadow-blue-500/5"><Users size={24} /></div>
          <div>
            <p className="text-slate-200 text-[11px] uppercase tracking-wider mb-1.5 font-extrabold">Total Siswa</p>
            <h3 className="text-2xl font-bold font-mono text-white">{totalSiswa}</h3>
          </div>
        </div>
        <div className="bg-[#1B1E29] p-6 rounded-2xl border-[6px] border-[#2A2E3D] flex items-start gap-4 transition-all duration-300 hover:border-slate-500/30">
          <div className="p-3 bg-slate-100/10 text-slate-100 rounded-xl shadow-sm shadow-slate-100/5"><FileText size={24} /></div>
          <div>
            <p className="text-slate-200 text-[11px] uppercase tracking-wider mb-1.5 font-extrabold">Target Pemasukan</p>
            <h3 className="text-2xl font-bold font-mono text-white">{formatCurrency(totalUangHarusMasuk)}</h3>
          </div>
        </div>
        <div className="bg-[#1B1E29] p-6 rounded-2xl border border-[#2A2E3D] flex items-start gap-4 transition-all duration-300 hover:border-emerald-500/30">
          <div className="p-3 bg-emerald-500/10 text-emerald-400 rounded-xl shadow-sm shadow-emerald-500/5"><Wallet size={24} /></div>
          <div>
            <p className="text-slate-200 text-[11px] uppercase tracking-wider mb-1.5 font-extrabold">Uang Masuk</p>
            <h3 className="text-2xl font-bold font-mono text-emerald-400">{formatCurrency(totalUangMasuk)}</h3>
          </div>
        </div>
        <div className="bg-[#1B1E29] p-6 rounded-2xl border border-[#2A2E3D] flex items-start gap-4 transition-all duration-300 hover:border-rose-500/30">
          <div className="p-3 bg-rose-500/10 text-rose-400 rounded-xl shadow-sm shadow-rose-500/5"><DollarSign size={24} /></div>
          <div>
            <p className="text-rose-300 text-[11px] uppercase tracking-wider mb-1.5 font-extrabold">Belum Masuk</p>
            <h3 className="text-2xl font-bold font-mono text-rose-400">{formatCurrency(totalSisa)}</h3>
          </div>
        </div>
      </div>

      <div className="bg-[#1B1E29] rounded-2xl border border-[#2A2E3D] overflow-hidden shadow-lg shadow-[#0E1118]/20">
        <div className="p-6 border-b border-[#2A2E3D] bg-[#141620]">
          <h2 className="font-bold text-white tracking-wider text-sm uppercase">REKAP PEMBAYARAN</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-white">
            <thead className="bg-[#141620] text-slate-100 font-bold border-b border-[#2A2E3D] sticky top-0 text-[11px] tracking-wider uppercase">
              <tr>
                <th className="px-6 py-4">NO</th>
                <th className="px-6 py-4">KELAS</th>
                <th className="px-6 py-4 text-center">JUMLAH SISWA</th>
                <th className="px-6 py-4 text-right">UANG HARUS MASUK</th>
                <th className="px-6 py-4 text-right">UANG MASUK</th>
                <th className="px-6 py-4 text-right">SISA BELUM MASUK</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#2A2E3D]">
              {Object.entries(classStats).map(([kelas, stats], i) => (
                <tr key={kelas} className="hover:bg-[#212635] transition-colors duration-150">
                  <td className="px-6 py-4 text-slate-200 font-semibold">{i + 1}</td>
                  <td className="px-6 py-4 font-bold text-white whitespace-nowrap">{kelas}</td>
                  <td className="px-6 py-4 text-center text-white font-bold">{stats.siswa}</td>
                  <td className="px-6 py-4 text-right font-mono text-white font-bold whitespace-nowrap">{formatCurrency(stats.harusMasuk)}</td>
                  <td className="px-6 py-4 text-right font-mono text-emerald-300 font-bold whitespace-nowrap">{formatCurrency(stats.masuk)}</td>
                  <td className="px-6 py-4 text-right font-mono text-rose-300 font-bold whitespace-nowrap">{formatCurrency(stats.harusMasuk - stats.masuk)}</td>
                </tr>
              ))}
              {Object.keys(classStats).length === 0 && (
                <tr>
                  <td colSpan={6} className="px-6 py-8 text-center text-slate-200 font-bold">Belum ada data siswa.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

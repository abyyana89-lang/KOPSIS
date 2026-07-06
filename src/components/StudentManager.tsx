import React, { useState, useEffect } from 'react';
import { EXPECTED_HEADERS } from '../types';
import { SheetData, getSheetData, updateSheetRow, updateHeaders, appendSheetRow } from '../lib/sheets';
import { Search, Save, CheckCircle, UserPlus, Printer, X } from 'lucide-react';

interface StudentManagerProps {
  sheetTitle: string;
}

export default function StudentManager({ sheetTitle }: StudentManagerProps) {
  const [data, setData] = useState<SheetData | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [searchKelas, setSearchKelas] = useState('');
  const [searchNama, setSearchNama] = useState('');
  
  const [selectedStudentIdx, setSelectedStudentIdx] = useState<number | null>(null);
  const [editData, setEditData] = useState<any[]>([]);
  const [saving, setSaving] = useState(false);
  const [notification, setNotification] = useState('');

  const [showAddModal, setShowAddModal] = useState(false);
  const [newSiswa, setNewSiswa] = useState({
    nama: '',
    nisn: '',
    asalSekolah: '',
    kelas: '',
    jumlahHarusDibayar: localStorage.getItem('global_nominal') || '700000'
  });
  const [addingSiswa, setAddingSiswa] = useState(false);
  const [showPrintModal, setShowPrintModal] = useState(false);
  const [selectedPrintPayment, setSelectedPrintPayment] = useState<string>('total');
  const [printDate, setPrintDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [paperType, setPaperType] = useState<'slip' | 'a4'>('a4');
  const [printOrientation, setPrintOrientation] = useState<'landscape' | 'portrait'>('landscape');
  const [receiptPosition, setReceiptPosition] = useState<'top' | 'center' | 'bottom'>('top');

  useEffect(() => {
    loadData();
  }, [sheetTitle]);

  const loadData = async () => {
    try {
      setLoading(true);
      const sheetData = await getSheetData(sheetTitle);
      
      const requiredCols = [
        'Atribut Sekolah',
        'Kartu Pelajar',
        'Name Tag',
        'Topi dan Sabuk',
        'Pakaian Olahraga',
        'Jas Almamater',
        'Asal Sekolah'
      ];
      
      let updatedHeaders = [...sheetData.headers];
      let headersChanged = false;
      
      requiredCols.forEach(col => {
        const found = updatedHeaders.some(h => h.trim().toUpperCase() === col.toUpperCase());
        if (!found) {
          updatedHeaders.push(col);
          headersChanged = true;
        }
      });
      
      let finalRows = sheetData.rows.map(row => {
        const newRow = [...row];
        while (newRow.length < updatedHeaders.length) {
          const colName = updatedHeaders[newRow.length];
          const isCheckbox = [
            'Atribut Sekolah',
            'Kartu Pelajar',
            'Name Tag',
            'Topi dan Sabuk',
            'Pakaian Olahraga',
            'Jas Almamater'
          ].some(cb => cb.toUpperCase() === colName.trim().toUpperCase());
          newRow.push(isCheckbox ? 'X' : '');
        }
        return newRow;
      });

      if (headersChanged) {
        await updateHeaders(sheetTitle, updatedHeaders);
      }
      
      setData({ headers: updatedHeaders, rows: finalRows });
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

  if (loading || (!data && !errorMsg)) {
    return <div className="flex h-64 items-center justify-center"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div></div>;
  }

  if (errorMsg) {
    return (
      <div className="bg-red-500/10 border border-red-500/20 text-red-400 p-6 rounded-xl text-center">
        <p>{errorMsg}</p>
      </div>
    );
  }

  const headers = data!.headers;
  const rows = data!.rows;

  // Get index helpers
  const getIndex = (name: string) => {
    // 1. Try exact match (case insensitive)
    let idx = headers.findIndex(h => h.trim().toUpperCase() === name.trim().toUpperCase());
    if (idx !== -1) return idx;

    // 2. Specific case: "Jas Almamater" checklist vs "UKURAN JAS ALMAMATER"
    if (name.toUpperCase() === 'JAS ALMAMATER') {
      idx = headers.findIndex(h => {
        const text = h.trim().toUpperCase();
        return text.includes('JAS ALMAMATER') && !text.includes('UKURAN');
      });
      if (idx !== -1) return idx;
    }

    // 3. Specific case: "UKURAN JAS" size vs "Jas Almamater" checklist
    if (name.toUpperCase() === 'UKURAN JAS') {
      idx = headers.findIndex(h => {
        const text = h.trim().toUpperCase();
        return text.includes('UKURAN JAS');
      });
      if (idx !== -1) return idx;
    }

    // 4. Default case-insensitive partial match
    idx = headers.findIndex(h => h.toUpperCase().includes(name.toUpperCase()));
    return idx === -1 ? headers.length : idx; // Fallback if not found
  };
  
  const klsIdx = getIndex('KELAS');
  const namaIdx = getIndex('NAMA');
  const nisnIdx = getIndex('NISN');
  const kaosIdx = getIndex('UKURAN KAOS');
  const jasIdx = getIndex('UKURAN JAS');
  const nominalIdx = getIndex('JUMLAH HARUS DI BAYAR');
  const masukIdx = getIndex('JUMLAH SUDAH MASUK');
  const sisaIdx = getIndex('SISA TUNGGAKAN');
  const statusIdx = getIndex('STATUS PELUNASAN');
  
  const atributSekolahIdx = getIndex('Atribut Sekolah');
  const kartuPelajarIdx = getIndex('Kartu Pelajar');
  const nameTagIdx = getIndex('Name Tag');
  const topiSabukIdx = getIndex('Topi dan Sabuk');
  const pakaianOlahragaIdx = getIndex('Pakaian Olahraga');
  const jasAlmamaterIdx = getIndex('Jas Almamater');
  const asalSekolahIdx = getIndex('Asal Sekolah');

  // Filter students based on search
  const uniqueKelas = Array.from(new Set(rows.map(r => r[klsIdx]).filter(Boolean))).sort();
  
  const filteredRows = rows.map((row, idx) => ({ row, idx })).filter(item => {
    if (searchKelas && item.row[klsIdx] !== searchKelas) return false;
    if (searchNama && !(item.row[namaIdx] || '').toLowerCase().includes(searchNama.toLowerCase())) return false;
    return true;
  });

  const handleSelectStudent = (idx: number) => {
    setSelectedStudentIdx(idx);
    setEditData([...rows[idx]]);
    setNotification('');
  };

  const handleEditChange = (colIdx: number, val: string) => {
    const newEdit = [...editData];
    newEdit[colIdx] = val;
    setEditData(newEdit);
  };

  const handleSave = async (customData?: any[]) => {
    if (selectedStudentIdx === null) return;
    const activeData = customData || editData;
    setSaving(true);
    setNotification('');
    try {
      // Auto calculate masuk and sisa
      let totalMasuk = 0;
      for (let i = 0; i < 11; i++) {
        // Find Pembayaran n index
        const pIdx = headers.findIndex(h => {
          const text = h.trim();
          const regex = new RegExp(`^PEMBAYARAN\\s*${i + 1}(?:\\b|\\D)`, 'i');
          return regex.test(text);
        });
        if (pIdx !== -1) {
          const val = parseInt((activeData[pIdx] || '').replace(/[^0-9]/g, ''));
          if (!isNaN(val)) totalMasuk += val;
        }
      }
      
      const nominal = parseInt((activeData[nominalIdx] || '').replace(/[^0-9]/g, '')) || 0;
      const sisa = nominal - totalMasuk;
      
      const rowToSave = [...activeData];
      if (masukIdx < headers.length) rowToSave[masukIdx] = totalMasuk.toString();
      if (sisaIdx < headers.length) rowToSave[sisaIdx] = sisa.toString();
      if (statusIdx < headers.length) rowToSave[statusIdx] = sisa <= 0 ? 'LUNAS' : 'BELUM LUNAS';

      await updateSheetRow(sheetTitle, selectedStudentIdx, rowToSave);
      
      // Update local data
      const newData = { ...data };
      newData.rows[selectedStudentIdx] = rowToSave;
      setData(newData);
      setEditData(rowToSave);
      
      setNotification('Data otomatis tersimpan!');
      setTimeout(() => setNotification(''), 3000);
    } catch (error) {
      console.error(error);
    } finally {
      setSaving(false);
    }
  };

  const renderItemCheckbox = (label: string, colIdx: number) => {
    if (colIdx >= headers.length) return null;
    const isChecked = editData[colIdx] === '✓';
    
    return (
      <div 
        key={colIdx} 
        onClick={() => {
          const newEdit = [...editData];
          newEdit[colIdx] = isChecked ? 'X' : '✓';
          setEditData(newEdit);
          handleSave(newEdit);
        }}
        className={`flex items-center justify-between p-3 rounded-xl border cursor-pointer select-none transition-all duration-200 ${
          isChecked 
            ? 'bg-emerald-500/10 border-emerald-500/30 hover:bg-emerald-500/20 shadow-md shadow-emerald-500/5' 
            : 'bg-[#12141C] border-[#2A2E3D] hover:border-[#3A3F50] hover:bg-[#141620]'
        }`}
      >
        <span className={`text-xs font-semibold ${isChecked ? 'text-emerald-300' : 'text-slate-300'}`}>
          {label}
        </span>
        <div 
          className={`w-6 h-6 rounded-lg flex items-center justify-center border font-bold text-xs transition-all duration-200 ${
            isChecked 
              ? 'bg-emerald-600 border-emerald-500 text-white shadow-lg shadow-emerald-600/20' 
              : 'bg-[#141620] border-rose-500/40 text-rose-400 hover:border-rose-500 shadow-sm'
          }`}
        >
          {isChecked ? '✓' : 'X'}
        </div>
      </div>
    );
  };

  // Find all active payments for selected student
  const activePayments: { name: string; amount: number; date: string; value: string }[] = [];
  if (selectedStudentIdx !== null) {
    for (let i = 0; i < 11; i++) {
      const pIdx = headers.findIndex(h => {
        const text = h.trim();
        const regex = new RegExp(`^PEMBAYARAN\\s*${i + 1}(?:\\b|\\D)`, 'i');
        return regex.test(text);
      });
      if (pIdx !== -1) {
        const amountStr = (editData[pIdx] || '').toString();
        const amount = parseInt(amountStr.replace(/[^0-9]/g, '')) || 0;
        if (amount > 0) {
          const tglIdx = pIdx > 0 && headers[pIdx - 1].toUpperCase().includes('TANGGAL') ? pIdx - 1 : -1;
          const date = tglIdx !== -1 ? (editData[tglIdx] || '').toString() : '';
          let displayName = headers[pIdx];
          if (/^pembayaran\s*\d+$/i.test(displayName.trim())) {
            displayName = displayName.trim().toLowerCase().replace(/\b\w/g, c => c.toUpperCase());
          }
          activePayments.push({
            name: displayName,
            amount,
            date,
            value: (i + 1).toString()
          });
        }
      }
    }
  }

  let currentPrintAmount = 0;
  if (selectedPrintPayment === 'total') {
    currentPrintAmount = parseInt(((editData[masukIdx] || '').toString()).replace(/[^0-9]/g, '')) || 0;
  } else {
    const matchedPay = activePayments.find(p => p.value === selectedPrintPayment);
    if (matchedPay) {
      currentPrintAmount = matchedPay.amount;
    }
  }

  const getPrintPaymentLabel = () => {
    if (selectedPrintPayment === 'total') {
      if (activePayments.length > 0) {
        const names = activePayments.map(p => p.name).join(', ');
        return `Semua Pembayaran (${names})`;
      }
      return 'Semua Pembayaran';
    }
    const matched = activePayments.find(p => p.value === selectedPrintPayment);
    return matched ? matched.name : 'Pakaian dan Atribut Sekolah';
  };

  const handleAddSiswa = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSiswa.nama || !newSiswa.nisn || !newSiswa.kelas) {
      alert('Nama, NISN, dan Kelas wajib diisi!');
      return;
    }
    setAddingSiswa(true);
    try {
      const newRow = Array.from({ length: headers.length }).map(() => '');
      if (klsIdx < headers.length) newRow[klsIdx] = newSiswa.kelas.trim();
      if (namaIdx < headers.length) newRow[namaIdx] = newSiswa.nama.trim();
      if (nisnIdx < headers.length) newRow[nisnIdx] = newSiswa.nisn.trim();
      if (nominalIdx < headers.length) newRow[nominalIdx] = newSiswa.jumlahHarusDibayar.trim();
      if (masukIdx < headers.length) newRow[masukIdx] = '0';
      if (sisaIdx < headers.length) newRow[sisaIdx] = newSiswa.jumlahHarusDibayar.trim();
      if (statusIdx < headers.length) newRow[statusIdx] = 'BELUM LUNAS';
      
      // Initialize checkboxes
      if (atributSekolahIdx < headers.length) newRow[atributSekolahIdx] = 'X';
      if (kartuPelajarIdx < headers.length) newRow[kartuPelajarIdx] = 'X';
      if (nameTagIdx < headers.length) newRow[nameTagIdx] = 'X';
      if (topiSabukIdx < headers.length) newRow[topiSabukIdx] = 'X';
      if (pakaianOlahragaIdx < headers.length) newRow[pakaianOlahragaIdx] = 'X';
      if (jasAlmamaterIdx < headers.length) newRow[jasAlmamaterIdx] = 'X';
      
      if (asalSekolahIdx < headers.length) {
        newRow[asalSekolahIdx] = newSiswa.asalSekolah.trim();
      }

      await appendSheetRow(sheetTitle, newRow);

      const updatedRows = [...rows, newRow];
      setData({ headers, rows: updatedRows });

      // select it
      const newIndex = updatedRows.length - 1;
      setSelectedStudentIdx(newIndex);
      setEditData([...newRow]);

      setNewSiswa({
        nama: '',
        nisn: '',
        asalSekolah: '',
        kelas: '',
        jumlahHarusDibayar: localStorage.getItem('global_nominal') || '700000'
      });
      setShowAddModal(false);
      setNotification('Siswa baru berhasil disimpan ke Spreadsheet!');
      setTimeout(() => setNotification(''), 5000);
    } catch (err: any) {
      console.error(err);
      alert('Gagal menyimpan siswa baru: ' + (err.message || 'Error'));
    } finally {
      setAddingSiswa(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Search Section */}
      <div className="bg-[#1B1E29] p-6 rounded-2xl border border-[#2A2E3D] shadow-md">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-4">
          <h2 className="text-lg font-bold text-white uppercase tracking-wider text-xs">PENCARIAN DATA SISWA</h2>
          <button
            type="button"
            onClick={() => {
              setNewSiswa({
                nama: '',
                nisn: '',
                asalSekolah: '',
                kelas: searchKelas || '',
                jumlahHarusDibayar: localStorage.getItem('global_nominal') || '700000'
              });
              setShowAddModal(true);
            }}
            className="flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2.5 rounded-xl text-xs font-bold transition-all shadow-md shadow-blue-600/15"
          >
            <UserPlus className="w-3.5 h-3.5" />
            Tambah Siswa Baru
          </button>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-slate-100 mb-1.5">Pilih Kelas</label>
            <select
              className="w-full bg-[#12141C] text-white border-[#2A2E3D] rounded-lg shadow-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500 border p-2.5 outline-none font-bold"
              value={searchKelas}
              onChange={(e) => setSearchKelas(e.target.value)}
            >
              <option value="" className="text-slate-300">-- Semua Kelas --</option>
              {uniqueKelas.map(k => <option key={k as string} value={k as string} className="text-slate-100">{k as string}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-100 mb-1.5">Cari Nama Siswa</label>
            <div className="relative">
              <input
                type="text"
                placeholder="Masukkan nama..."
                className="w-full bg-[#12141C] text-white border-[#2A2E3D] rounded-lg shadow-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500 border p-2.5 pl-10 placeholder-slate-400 outline-none font-medium"
                value={searchNama}
                onChange={(e) => setSearchNama(e.target.value)}
              />
              <Search className="w-5 h-5 text-slate-200 absolute left-3 top-3" />
            </div>
          </div>
        </div>

        {searchNama || searchKelas ? (
          <div className="mt-4 border border-[#2A2E3D] rounded-xl overflow-hidden max-h-[132px] overflow-y-auto">
            <table className="w-full text-sm text-left text-white">
              <thead className="bg-[#141620] text-slate-100 font-bold sticky top-0 border-b border-[#2A2E3D] text-[11px] tracking-wider uppercase">
                <tr>
                  <th className="px-4 py-2.5">Kelas</th>
                  <th className="px-4 py-2.5">Nama</th>
                  <th className="px-4 py-2.5">NISN</th>
                  <th className="px-4 py-2.5 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#2A2E3D]">
                {filteredRows.map((item) => (
                  <tr key={item.idx} className="hover:bg-[#212635] transition-colors">
                    <td className="px-4 py-2.5 font-bold text-white whitespace-nowrap">{item.row[klsIdx]}</td>
                    <td className="px-4 py-2.5 font-bold text-white whitespace-nowrap">{item.row[namaIdx]}</td>
                    <td className="px-4 py-2.5 text-slate-200 font-semibold whitespace-nowrap">{item.row[nisnIdx]}</td>
                    <td className="px-4 py-2.5 text-right whitespace-nowrap">
                      <button 
                        onClick={() => handleSelectStudent(item.idx)}
                        className="text-white hover:text-white font-bold px-3 py-1.5 rounded-lg border border-blue-500/40 bg-blue-600 hover:bg-blue-700 transition-all text-xs shadow-md shadow-blue-600/10"
                      >
                        Pilih
                      </button>
                    </td>
                  </tr>
                ))}
                {filteredRows.length === 0 && (
                  <tr>
                    <td colSpan={4} className="px-4 py-6 text-center text-slate-200 font-bold">Tidak ada data ditemukan</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        ) : null}
      </div>

      {/* Editor Section */}
      {selectedStudentIdx !== null && (
        <div className="bg-[#1B1E29] rounded-2xl border border-[#2A2E3D] shadow-md overflow-hidden">
          <div className="bg-[#141620] px-6 py-4 flex justify-between items-center border-b border-[#2A2E3D]">
            <div>
              <h2 className="text-xl font-bold text-white">{editData[namaIdx] || 'Tanpa Nama'}</h2>
              <p className="text-slate-200 text-sm font-semibold font-sans">NISN: {editData[nisnIdx]} | Kelas: {editData[klsIdx]}</p>
            </div>
            {notification && (
              <div className="flex items-center gap-2 bg-emerald-500/10 text-emerald-300 border border-emerald-500/25 px-4 py-2 rounded-xl font-bold shadow-sm animate-pulse text-sm">
                <CheckCircle className="w-4 h-4" />
                <span>{notification}</span>
              </div>
            )}
          </div>
          
          <div className="p-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              {/* Detail Siswa */}
              <div className="space-y-5">
                <h3 className="font-bold text-white border-b border-[#2A2E3D] pb-2 uppercase text-[10px] tracking-wider">Detail Pesanan & Tagihan</h3>
                
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[10px] uppercase text-slate-200 font-bold mb-1.5">Ukuran Kaos Olahraga</label>
                    <input 
                      type="text" 
                      className="w-full bg-[#12141C] border border-[#2A2E3D] text-white rounded-lg p-2.5 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 uppercase outline-none text-sm font-semibold"
                      value={editData[kaosIdx] || ''}
                      onChange={(e) => handleEditChange(kaosIdx, e.target.value)}
                      onBlur={() => handleSave()}
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] uppercase text-slate-200 font-bold mb-1.5">Ukuran Jas Almamater</label>
                    <input 
                      type="text" 
                      className="w-full bg-[#12141C] border border-[#2A2E3D] text-white rounded-lg p-2.5 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 uppercase outline-none text-sm font-semibold"
                      value={editData[jasIdx] || ''}
                      onChange={(e) => handleEditChange(jasIdx, e.target.value)}
                      onBlur={() => handleSave()}
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] uppercase text-slate-200 font-bold mb-1.5">
                    {nominalIdx !== -1 && nominalIdx < headers.length && headers[nominalIdx] ? headers[nominalIdx] : 'Jumlah Harus Dibayar'}
                  </label>
                  <input 
                    type="text" 
                    className="w-full bg-[#12141C]/50 border border-[#2A2E3D] text-white rounded-lg p-2.5 font-mono text-lg font-bold outline-none cursor-not-allowed"
                    value={editData[nominalIdx] ? parseInt(editData[nominalIdx].toString().replace(/[^0-9]/g, '') || '0').toLocaleString('id-ID') : ''}
                    readOnly
                    disabled
                  />
                </div>
                
                <div className="grid grid-cols-2 gap-4 p-4 bg-[#12141C] rounded-xl border border-[#2A2E3D]">
                  {(() => {
                    let calcMasuk = 0;
                    for (let i = 0; i < 11; i++) {
                      const pIdx = headers.findIndex(h => {
                        const text = h.trim();
                        const regex = new RegExp(`^PEMBAYARAN\\s*${i + 1}(?:\\b|\\D)`, 'i');
                        return regex.test(text);
                      });
                      if (pIdx !== -1) {
                        const val = parseInt((editData[pIdx] || '').toString().replace(/[^0-9]/g, ''));
                        if (!isNaN(val)) calcMasuk += val;
                      }
                    }
                    const calcNominal = parseInt((editData[nominalIdx] || '').toString().replace(/[^0-9]/g, '')) || 0;
                    const calcSisa = calcNominal - calcMasuk;
                    const calcStatus = calcSisa <= 0 ? 'LUNAS' : 'BELUM LUNAS';
                    
                    return (
                      <>
                        <div>
                          <p className="text-[10px] uppercase text-slate-200 font-bold mb-1.5">
                            {masukIdx !== -1 && masukIdx < headers.length && headers[masukIdx] ? headers[masukIdx] : 'Sudah Bayar'}
                          </p>
                          <p className="font-mono text-lg font-bold text-emerald-300">Rp {calcMasuk.toLocaleString('id-ID')}</p>
                        </div>
                        <div>
                          <p className="text-[10px] uppercase text-slate-200 font-bold mb-1.5">
                            {sisaIdx !== -1 && sisaIdx < headers.length && headers[sisaIdx] ? headers[sisaIdx] : 'Belum Bayar'}
                          </p>
                          <p className="font-mono text-lg font-bold text-rose-300">Rp {calcSisa.toLocaleString('id-ID')}</p>
                        </div>
                      </>
                    );
                  })()}
                </div>
                <div>
                  {(() => {
                    let calcMasuk = 0;
                    for (let i = 0; i < 11; i++) {
                      const pIdx = headers.findIndex(h => {
                        const text = h.trim();
                        const regex = new RegExp(`^PEMBAYARAN\\s*${i + 1}(?:\\b|\\D)`, 'i');
                        return regex.test(text);
                      });
                      if (pIdx !== -1) {
                        const val = parseInt((editData[pIdx] || '').toString().replace(/[^0-9]/g, ''));
                        if (!isNaN(val)) calcMasuk += val;
                      }
                    }
                    const calcNominal = parseInt((editData[nominalIdx] || '').toString().replace(/[^0-9]/g, '')) || 0;
                    const calcSisa = calcNominal - calcMasuk;
                    const calcStatus = calcSisa <= 0 ? 'LUNAS' : 'BELUM LUNAS';

                    return (
                      <span className={`inline-flex items-center px-3 py-1 rounded-lg text-[10px] uppercase font-bold border ${calcStatus === 'LUNAS' ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/25' : 'bg-[#1B1E29] text-rose-400 border-rose-500/25'}`}>
                        Status: {calcStatus}
                      </span>
                    );
                  })()}
                </div>

                {/* Status Pengambilan Atribut */}
                <div className="pt-5 border-t border-[#2A2E3D] space-y-4">
                  <h3 className="font-bold text-white uppercase text-[10px] tracking-wider">Status Pengambilan Atribut</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {renderItemCheckbox('Atribut Sekolah', atributSekolahIdx)}
                    {renderItemCheckbox('Kartu Pelajar', kartuPelajarIdx)}
                    {renderItemCheckbox('Name Tag', nameTagIdx)}
                    {renderItemCheckbox('Topi & Sabuk', topiSabukIdx)}
                    {renderItemCheckbox('Pakaian Olahraga', pakaianOlahragaIdx)}
                    {renderItemCheckbox('Jas Almamater', jasAlmamaterIdx)}
                  </div>
                </div>
              </div>

              {/* Form Pembayaran */}
              <div className="space-y-4">
                <h3 className="font-bold text-white border-b border-[#2A2E3D] pb-2 uppercase text-[10px] tracking-wider">Input Pembayaran</h3>
                <div className="max-h-96 overflow-y-auto pr-2 space-y-4 custom-scrollbar">
                  {Array.from({ length: 11 }).map((_, i) => {
                    const pIdx = headers.findIndex(h => {
                      const text = h.trim();
                      // Match "Pembayaran 1" ignoring case and extra spaces, but ensuring it's not "Pembayaran 10"
                      const regex = new RegExp(`^PEMBAYARAN\\s*${i + 1}(?:\\b|\\D)`, 'i');
                      return regex.test(text);
                    });
                    
                    if (pIdx === -1) return null;
                    
                    const tglIdx = pIdx > 0 && headers[pIdx - 1].toUpperCase().includes('TANGGAL') ? pIdx - 1 : -1;
                    const bIdx = pIdx < headers.length - 1 && (headers[pIdx + 1].toUpperCase().includes('BUKTI') || headers[pIdx + 1].toUpperCase().includes('KET')) ? pIdx + 1 : -1;
                    
                    const tglLabel = tglIdx !== -1 ? headers[tglIdx] : 'Tanggal';
                    const pLabel = headers[pIdx];
                    const bLabel = bIdx !== -1 ? headers[bIdx] : 'Bukti Bayar';

                    // Cek apakah data sudah ada di sheet (original data)
                    const isSaved = !!data.rows[selectedStudentIdx]?.[pIdx];
                    // hasValue untuk styling UI jika ada isinya
                    const hasValue = !!editData[pIdx] || isSaved;

                    return (
                      <div key={i} className={`p-4 rounded-xl border ${hasValue ? 'bg-[#12141C] border-emerald-500/30' : 'bg-[#141620] border-[#2A2E3D]'} transition-colors`}>
                        <div className="flex justify-between items-center mb-3">
                          <h4 className={`font-bold text-sm ${hasValue ? 'text-emerald-300' : 'text-white'}`}>{pLabel}</h4>
                          {isSaved && <CheckCircle className="w-4 h-4 text-emerald-300" />}
                        </div>
                        <div className="grid grid-cols-2 gap-3 mb-3">
                          {tglIdx !== -1 && (
                            <div>
                              <label className="block text-[10px] uppercase text-slate-200 font-semibold mb-1 line-clamp-1 font-sans" title={tglLabel}>{tglLabel}</label>
                              <input 
                                type="date" 
                                className={`w-full bg-[#12141C] border border-[#2A2E3D] text-white rounded p-2 text-sm focus:border-blue-500 outline-none ${isSaved ? 'opacity-50 cursor-not-allowed font-medium' : 'font-medium'}`}
                                value={editData[tglIdx] || ''}
                                onChange={(e) => handleEditChange(tglIdx, e.target.value)}
                                onBlur={() => handleSave()}
                                readOnly={isSaved}
                                disabled={isSaved}
                              />
                            </div>
                          )}
                          <div>
                            <label className="block text-[10px] uppercase text-slate-200 font-semibold mb-1 line-clamp-1 font-sans" title={pLabel}>{pLabel}</label>
                            <input 
                              type="text" 
                              placeholder="Contoh: 100.000"
                              className={`w-full bg-[#12141C] border border-[#2A2E3D] text-white rounded p-2 text-sm focus:border-blue-500 outline-none placeholder-slate-400 ${isSaved ? 'opacity-50 cursor-not-allowed text-emerald-300 font-bold' : 'font-bold'}`}
                              value={editData[pIdx] ? parseInt(editData[pIdx].toString().replace(/[^0-9]/g, '') || '0').toLocaleString('id-ID') : ''}
                              onChange={(e) => {
                                const raw = e.target.value.replace(/[^0-9]/g, '');
                                handleEditChange(pIdx, raw);
                              }}
                              onBlur={() => handleSave()}
                              readOnly={isSaved}
                              disabled={isSaved}
                            />
                          </div>
                        </div>
                        {bIdx !== -1 && (
                          <div>
                            <label className="block text-[10px] uppercase text-slate-200 font-semibold mb-1 line-clamp-1 font-sans" title={bLabel}>{bLabel}</label>
                            <input 
                              type="text" 
                              className={`w-full bg-[#12141C] border border-[#2A2E3D] text-white rounded p-2 text-sm focus:border-blue-500 outline-none placeholder-slate-400 ${isSaved ? 'opacity-50 cursor-not-allowed' : 'font-medium'}`}
                              value={editData[bIdx] || ''}
                              onChange={(e) => handleEditChange(bIdx, e.target.value)}
                              onBlur={() => handleSave()}
                              readOnly={isSaved}
                              disabled={isSaved}
                            />
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
                
                <div className="pt-4 border-t border-[#2A2E3D] flex flex-col sm:flex-row justify-between items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setShowPrintModal(true)}
                    className="w-full sm:w-auto flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white px-6 py-3 rounded-xl text-sm font-bold transition-all shadow-lg shadow-emerald-600/15"
                  >
                    <Printer className="w-4 h-4" />
                    Print Bukti Bayar
                  </button>
                  
                  <button
                    onClick={() => handleSave()}
                    disabled={saving}
                    className="w-full sm:w-auto flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-xl text-sm font-bold transition-all disabled:opacity-70 shadow-lg shadow-blue-600/15"
                  >
                    <Save className="w-4 h-4" />
                    {saving ? 'Menyimpan...' : 'Update & Sync'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL TAMBAH SISWA BARU */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50 overflow-y-auto">
          <div className="bg-[#1B1E29] border border-[#2A2E3D] rounded-2xl w-full max-w-lg overflow-hidden shadow-2xl animate-in fade-in zoom-in duration-200">
            <div className="bg-[#141620] px-6 py-4 border-b border-[#2A2E3D] flex justify-between items-center">
              <div className="flex items-center gap-2">
                <UserPlus className="w-5 h-5 text-blue-400" />
                <h3 className="text-base font-bold text-white">Tambah Siswa Baru</h3>
              </div>
              <button 
                type="button" 
                onClick={() => setShowAddModal(false)}
                className="p-1.5 hover:bg-[#212635] rounded-lg text-slate-400 hover:text-white transition-all outline-none"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddSiswa} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-200 mb-1.5">Nama Lengkap Siswa</label>
                <input 
                  type="text" 
                  required
                  placeholder="Contoh: Aby Yana"
                  className="w-full bg-[#12141C] text-white border-[#2A2E3D] focus:border-blue-500 focus:ring-1 focus:ring-blue-500 rounded-lg p-2.5 outline-none font-medium border text-sm"
                  value={newSiswa.nama}
                  onChange={(e) => setNewSiswa({ ...newSiswa, nama: e.target.value })}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-200 mb-1.5">NISN</label>
                  <input 
                    type="text" 
                    required
                    placeholder="Contoh: 1234567890"
                    className="w-full bg-[#12141C] text-white border-[#2A2E3D] focus:border-blue-500 focus:ring-1 focus:ring-blue-500 rounded-lg p-2.5 outline-none font-medium border text-sm"
                    value={newSiswa.nisn}
                    onChange={(e) => setNewSiswa({ ...newSiswa, nisn: e.target.value.replace(/[^0-9]/g, '') })}
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-200 mb-1.5">Kelas</label>
                  <input 
                    type="text" 
                    required
                    placeholder="Contoh: X APHP"
                    className="w-full bg-[#12141C] text-white border-[#2A2E3D] focus:border-blue-500 focus:ring-1 focus:ring-blue-500 rounded-lg p-2.5 outline-none font-bold border text-sm"
                    value={newSiswa.kelas}
                    onChange={(e) => setNewSiswa({ ...newSiswa, kelas: e.target.value.toUpperCase() })}
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-200 mb-1.5">Asal Sekolah</label>
                <input 
                  type="text" 
                  placeholder="Contoh: SMP Negeri 1 Cirebon"
                  className="w-full bg-[#12141C] text-white border-[#2A2E3D] focus:border-blue-500 focus:ring-1 focus:ring-blue-500 rounded-lg p-2.5 outline-none font-medium border text-sm"
                  value={newSiswa.asalSekolah}
                  onChange={(e) => setNewSiswa({ ...newSiswa, asalSekolah: e.target.value })}
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-400 mb-1.5">Jumlah Harus Dibayar (Tagihan)</label>
                <input 
                  type="text" 
                  placeholder="Contoh: 700.000"
                  className="w-full bg-[#12141C]/50 text-slate-400 border-[#2A2E3D] rounded-lg p-2.5 outline-none font-mono font-bold border text-sm cursor-not-allowed"
                  value={newSiswa.jumlahHarusDibayar ? parseInt(newSiswa.jumlahHarusDibayar.replace(/[^0-9]/g, '') || '0').toLocaleString('id-ID') : ''}
                  disabled
                  readOnly
                />
                <p className="text-[10px] text-slate-400 mt-1">Sesuai pengaturan tagihan global di Dashboard Keuangan.</p>
              </div>

              <div className="pt-4 border-t border-[#2A2E3D] flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 text-xs font-semibold rounded-lg bg-[#212635] text-slate-300 hover:text-white transition-all"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={addingSiswa}
                  className="px-5 py-2 text-xs font-bold rounded-lg bg-blue-600 hover:bg-blue-700 text-white transition-all shadow-md shadow-blue-600/15 disabled:opacity-75"
                >
                  {addingSiswa ? 'Menyimpan...' : 'Simpan Siswa'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL PRINT BUKTI BAYAR */}
      {showPrintModal && selectedStudentIdx !== null && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 z-50 overflow-y-auto">
          <div className="bg-[#1B1E29] border border-[#2A2E3D] rounded-2xl w-full max-w-6xl p-6 shadow-2xl animate-in fade-in zoom-in duration-200">
            
            <div className="flex justify-between items-center pb-4 border-b border-[#2A2E3D] mb-6">
              <div className="flex items-center gap-2">
                <Printer className="w-5 h-5 text-emerald-400" />
                <h3 className="text-base font-bold text-white">Print Bukti Kwitansi</h3>
              </div>
              <button 
                type="button" 
                onClick={() => setShowPrintModal(false)}
                className="p-1.5 hover:bg-[#212635] rounded-lg text-slate-400 hover:text-white transition-all outline-none"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Controls Column */}
              <div className="space-y-4 lg:col-span-1 border-r border-transparent lg:border-[#2A2E3D] lg:pr-6">
                <h4 className="text-xs font-bold text-slate-100 uppercase tracking-wider">Pengaturan Kwitansi</h4>
                
                <div>
                  <label className="block text-[11px] font-bold text-slate-200 mb-1">Pilih Item Pembayaran</label>
                  <select
                    className="w-full bg-[#12141C] text-white border-[#2A2E3D] rounded-lg p-2.5 outline-none font-bold text-xs border"
                    value={selectedPrintPayment}
                    onChange={(e) => {
                      const val = e.target.value;
                      setSelectedPrintPayment(val);
                      if (val !== 'total') {
                        const pay = activePayments.find(p => p.value === val);
                        if (pay && pay.date) {
                          setPrintDate(pay.date);
                        }
                      }
                    }}
                  >
                    <option value="total">Semua Pembayaran (Rp {parseInt((editData[masukIdx] || '').replace(/[^0-9]/g, '') || '0').toLocaleString('id-ID')})</option>
                    {activePayments.map(p => (
                      <option key={p.value} value={p.value}>{p.name} (Rp {p.amount.toLocaleString('id-ID')})</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-200 mb-1">Tanggal Kwitansi</label>
                  <input
                    type="date"
                    className="w-full bg-[#12141C] text-white border-[#2A2E3D] rounded-lg p-2.5 outline-none font-medium text-xs border"
                    value={printDate}
                    onChange={(e) => setPrintDate(e.target.value)}
                  />
                </div>

                <div className="border-t border-[#2A2E3D] my-4 pt-4 space-y-4">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-200 mb-2">Ukuran Kertas</label>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setPaperType('a4');
                        }}
                        className={`flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg text-xs font-bold border transition-all ${
                          paperType === 'a4' 
                            ? 'bg-blue-600/25 border-blue-500 text-blue-400 font-extrabold' 
                            : 'bg-[#12141C] border-[#2A2E3D] text-slate-400 hover:text-white'
                        }`}
                      >
                        Kertas A4
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setPaperType('slip');
                          setPrintOrientation('landscape');
                        }}
                        className={`flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg text-xs font-bold border transition-all ${
                          paperType === 'slip' 
                            ? 'bg-blue-600/25 border-blue-500 text-blue-400 font-extrabold' 
                            : 'bg-[#12141C] border-[#2A2E3D] text-slate-400 hover:text-white'
                        }`}
                      >
                        Slip (21x10cm)
                      </button>
                    </div>
                  </div>

                  {paperType === 'a4' && (
                    <div>
                      <label className="block text-[11px] font-bold text-slate-200 mb-2">Orientasi Cetak</label>
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => setPrintOrientation('landscape')}
                          className={`flex items-center justify-center gap-2 py-2 px-3 rounded-lg text-xs font-bold border transition-all ${
                            printOrientation === 'landscape' 
                              ? 'bg-blue-600/25 border-blue-500 text-blue-400 font-extrabold' 
                              : 'bg-[#12141C] border-[#2A2E3D] text-slate-400 hover:text-white'
                          }`}
                        >
                          <span className="w-3 h-2 border border-current rounded-sm inline-block"></span>
                          Lanskap
                        </button>
                        <button
                          type="button"
                          onClick={() => setPrintOrientation('portrait')}
                          className={`flex items-center justify-center gap-2 py-2 px-3 rounded-lg text-xs font-bold border transition-all ${
                            printOrientation === 'portrait' 
                              ? 'bg-blue-600/25 border-blue-500 text-blue-400 font-extrabold' 
                              : 'bg-[#12141C] border-[#2A2E3D] text-slate-400 hover:text-white'
                          }`}
                        >
                          <span className="w-2 h-3 border border-current rounded-sm inline-block"></span>
                          Potret
                        </button>
                      </div>
                    </div>
                  )}

                  {paperType === 'a4' && printOrientation === 'portrait' && (
                    <div>
                      <label className="block text-[11px] font-bold text-slate-200 mb-2">Posisi Kuitansi di Kertas</label>
                      <div className="grid grid-cols-3 gap-1.5">
                        <button
                          type="button"
                          onClick={() => setReceiptPosition('top')}
                          className={`py-1.5 px-2 rounded-lg text-[10px] font-bold border transition-all text-center ${
                            receiptPosition === 'top' 
                              ? 'bg-blue-600/25 border-blue-500 text-blue-400 font-extrabold' 
                              : 'bg-[#12141C] border-[#2A2E3D] text-slate-400 hover:text-white'
                          }`}
                        >
                          Atas
                        </button>
                        <button
                          type="button"
                          onClick={() => setReceiptPosition('center')}
                          className={`py-1.5 px-2 rounded-lg text-[10px] font-bold border transition-all text-center ${
                            receiptPosition === 'center' 
                              ? 'bg-blue-600/25 border-blue-500 text-blue-400 font-extrabold' 
                              : 'bg-[#12141C] border-[#2A2E3D] text-slate-400 hover:text-white'
                          }`}
                        >
                          Tengah
                        </button>
                        <button
                          type="button"
                          onClick={() => setReceiptPosition('bottom')}
                          className={`py-1.5 px-2 rounded-lg text-[10px] font-bold border transition-all text-center ${
                            receiptPosition === 'bottom' 
                              ? 'bg-blue-600/25 border-blue-500 text-blue-400 font-extrabold' 
                              : 'bg-[#12141C] border-[#2A2E3D] text-slate-400 hover:text-white'
                          }`}
                        >
                          Bawah
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                <div className="pt-4 flex flex-col gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      // Trigger browser printing with proper focus for iframe compatibility
                      window.focus();
                      window.print();
                    }}
                    className="w-full flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white py-3 rounded-xl text-xs font-bold transition-all shadow-md shadow-emerald-600/10"
                  >
                    <Printer className="w-4 h-4" />
                    Cetak / Print Kwitansi
                  </button>
                  
                  {/* Backup button specifically for iframe sandboxing and preview limitations */}
                  <a
                    href={window.location.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full text-center flex items-center justify-center gap-2 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 hover:text-white py-2.5 rounded-xl text-[10px] font-bold transition-all"
                  >
                    Buka Standalone di Tab Baru (Jika Print Terhalang)
                  </a>

                  <button
                    type="button"
                    onClick={() => setShowPrintModal(false)}
                    className="w-full bg-[#212635] text-slate-300 hover:text-white py-2.5 rounded-xl text-xs font-bold transition-all"
                  >
                    Tutup
                  </button>
                </div>
              </div>

              {/* High Fidelity Preview Column - hidden overflow to prevent scrollbars */}
              <div className="lg:col-span-2 overflow-hidden p-4 bg-[#12141C] border border-[#2A2E3D] rounded-xl flex items-center justify-center min-h-[140mm]">
                <div className="py-4 flex flex-col items-center justify-center w-full">
                  <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3 text-center">
                    {paperType === 'slip' 
                      ? 'Live Preview (Kertas Slip 21 cm x 10 cm)' 
                      : `Live Preview (Kertas A4 - ${printOrientation === 'landscape' ? 'Lanskap' : 'Potret'})`}
                  </h4>
                  
                  {/* Virtual Paper Preview Wrapper */}
                  <div 
                    id="print-paper-preview"
                    className="bg-[#f8fafc] text-black shadow-2xl relative select-none border border-slate-300 transition-all duration-300 flex flex-col"
                    style={{ 
                      width: paperType === 'slip' ? '210mm' : (printOrientation === 'landscape' ? '297mm' : '210mm'),
                      height: paperType === 'slip' ? '100mm' : (printOrientation === 'landscape' ? '210mm' : '297mm'),
                      minWidth: paperType === 'slip' ? '210mm' : (printOrientation === 'landscape' ? '297mm' : '210mm'),
                      minHeight: paperType === 'slip' ? '100mm' : (printOrientation === 'landscape' ? '210mm' : '297mm'),
                      padding: paperType === 'slip' ? '0' : '10mm',
                      boxSizing: 'border-box',
                      overflow: 'hidden',
                      justifyContent: paperType === 'slip' 
                        ? 'stretch' 
                        : (printOrientation === 'portrait' 
                            ? (receiptPosition === 'top' ? 'flex-start' : (receiptPosition === 'center' ? 'center' : 'flex-end'))
                            : 'center'),
                      alignItems: 'center'
                    }}
                  >
                    <style>{`
                      @media screen {
                        #print-paper-preview {
                          zoom: ${
                            paperType === 'slip' 
                              ? '0.95' 
                              : (printOrientation === 'landscape' ? '0.5' : '0.45')
                          };
                        }
                      }
                      @media screen and (max-width: 1280px) {
                        #print-paper-preview {
                          zoom: ${
                            paperType === 'slip' 
                              ? '0.8' 
                              : (printOrientation === 'landscape' ? '0.4' : '0.35')
                          };
                        }
                      }
                      @media screen and (max-width: 1024px) {
                        #print-paper-preview {
                          zoom: ${
                            paperType === 'slip' 
                              ? '0.7' 
                              : (printOrientation === 'landscape' ? '0.35' : '0.3')
                          };
                        }
                      }
                      @media screen and (max-width: 768px) {
                        #print-paper-preview {
                          zoom: ${
                            paperType === 'slip' 
                              ? '0.52' 
                              : (printOrientation === 'landscape' ? '0.26' : '0.22')
                          };
                        }
                      }
                      @media screen and (max-width: 480px) {
                        #print-paper-preview {
                          zoom: ${
                            paperType === 'slip' 
                              ? '0.35' 
                              : (printOrientation === 'landscape' ? '0.18' : '0.15')
                          };
                        }
                      }
                      @media print {
                        body * {
                          visibility: hidden !important;
                        }
                        #print-paper-preview, #print-paper-preview * {
                          visibility: visible !important;
                        }
                        #print-paper-preview {
                          position: absolute !important;
                          left: 0 !important;
                          top: 0 !important;
                          width: ${
                            paperType === 'slip' ? '210mm' : (printOrientation === 'landscape' ? '297mm' : '210mm')
                          } !important;
                          height: ${
                            paperType === 'slip' ? '100mm' : (printOrientation === 'landscape' ? '210mm' : '297mm')
                          } !important;
                          background: white !important;
                          color: black !important;
                          padding: ${paperType === 'slip' ? '0' : '10mm'} !important;
                          margin: 0 !important;
                          box-sizing: border-box !important;
                          box-shadow: none !important;
                          transform: none !important;
                          zoom: 1 !important;
                          overflow: hidden !important;
                          display: flex !important;
                          flex-direction: column !important;
                          justify-content: ${
                            paperType === 'slip' 
                              ? 'stretch' 
                              : (printOrientation === 'portrait' 
                                  ? (receiptPosition === 'top' ? 'flex-start' : (receiptPosition === 'center' ? 'center' : 'flex-end'))
                                  : 'center')
                          } !important;
                          align-items: center !important;
                        }
                        #print-receipt-container {
                          width: 210mm !important;
                          height: 100mm !important;
                          background: white !important;
                          border: none !important;
                          box-shadow: none !important;
                          box-sizing: border-box !important;
                        }
                        /* Target all outer ancestors to prevent transforms and overflows from clipping the printed container */
                        html, body {
                          width: ${
                            paperType === 'slip' ? '210mm' : (printOrientation === 'landscape' ? '297mm' : '210mm')
                          } !important;
                          height: ${
                            paperType === 'slip' ? '100mm' : (printOrientation === 'landscape' ? '210mm' : '297mm')
                          } !important;
                          overflow: hidden !important;
                          margin: 0 !important;
                          padding: 0 !important;
                        }
                        div, main, section {
                          transform: none !important;
                          filter: none !important;
                          perspective: none !important;
                        }
                        @page {
                          size: ${
                            paperType === 'slip' 
                              ? '210mm 100mm landscape' 
                              : (printOrientation === 'landscape' ? 'A4 landscape' : 'A4 portrait')
                          };
                          margin: 0;
                        }
                      }
                    `}</style>

                    <div 
                      id="print-receipt-container" 
                      className="bg-white text-black relative"
                      style={{ 
                        width: '210mm', 
                        height: '100mm', 
                        minWidth: '210mm', 
                        minHeight: '100mm', 
                        padding: '4mm', 
                        boxSizing: 'border-box',
                        overflow: 'hidden'
                      }}
                    >
                      <div 
                        className="flex border border-solid border-black relative box-border flex-row justify-between w-full h-full"
                      >
                      {/* Left Column (Sub-kwitansi / Counterfoil) */}
                      <div className="w-[30%] border-r border-solid border-black p-3 pr-4 flex flex-col justify-between font-serif text-[9.5px] leading-snug h-full box-border">
                        <div>
                          <div className="font-extrabold border-b border-black pb-0.5 mb-2 text-center tracking-wider text-[10px]">SUB-KWITANSI</div>
                          <div className="space-y-1.5">
                            <div>
                              <span className="font-bold">No:</span> 
                              <span className="border-b border-dotted border-black font-bold px-1 ml-1">{editData[nisnIdx] || '..........'}</span>
                            </div>
                            <div>
                              <span className="font-bold">Tanggal:</span> 
                              <span className="border-b border-dotted border-black font-semibold px-1 ml-1">{formatIndonesianDate(printDate)}</span>
                            </div>
                            <div className="leading-snug">
                              <span className="font-bold">Terima Dari:</span> 
                              <span className="border-b border-dotted border-black font-bold px-1 ml-1">{editData[namaIdx] || '..........'} ({editData[klsIdx] || '...'})</span>
                            </div>
                            <div>
                              <span className="font-bold">Jumlah:</span> 
                              <span className="border-b border-dotted border-black font-mono font-bold px-1 ml-1">Rp {currentPrintAmount.toLocaleString('id-ID')}</span>
                            </div>
                            <div className="flex items-baseline">
                              <span className="font-bold shrink-0">Untuk:</span> 
                              <span className="border-b border-dotted border-black font-semibold pl-1 flex-1 truncate text-[9px]" title="Pakaian dan Atribut Sekolah">
                                Pakaian dan Atribut Sekolah
                              </span>
                            </div>
                          </div>

                          {/* Sub-kwitansi Item Checklist */}
                          <div className="mt-2.5 pt-2 border-t border-dashed border-black">
                            <div className="font-bold text-[7.5px] uppercase tracking-wider mb-1 text-slate-800">Barang Diambil:</div>
                            <div className="grid grid-cols-2 gap-x-1 gap-y-0.5 text-[7.5px] leading-none">
                              {[
                                { label: 'Atribut Sek.', idx: atributSekolahIdx },
                                { label: 'K. Pelajar', idx: kartuPelajarIdx },
                                { label: 'Name Tag', idx: nameTagIdx },
                                { label: 'Topi & Sabuk', idx: topiSabukIdx },
                                { label: 'Pakaian Olahraga', idx: pakaianOlahragaIdx },
                                { label: 'Jas Almamater', idx: jasAlmamaterIdx },
                              ].map((item, i) => {
                                if (item.idx >= headers.length) return null;
                                const checked = editData[item.idx] === '✓';
                                return (
                                  <div key={i} className="flex items-center gap-0.5">
                                    <span className="font-mono text-[8px] font-bold shrink-0">{checked ? '[✓]' : '[ ]'}</span>
                                    <span className="truncate">{item.label}</span>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Right Column (Main Kwitansi) */}
                      <div className="w-[70%] p-3 pl-4 flex flex-col justify-between font-serif h-full box-border">
                        <div>
                          <div className="text-center relative">
                            <h2 className="text-sm font-extrabold tracking-widest uppercase mb-0.5">KWITANSI PEMBAYARAN</h2>
                            <div className="w-48 h-[1px] bg-black mx-auto"></div>
                          </div>

                          <div className="flex justify-between text-[9.5px] font-bold px-1 mt-2 mb-1.5">
                            <div>No: <span className="border-b border-dotted border-black font-bold px-2">{editData[nisnIdx] || '................................'}</span></div>
                            <div>Tanggal: <span className="border-b border-dotted border-black font-semibold px-2">{formatIndonesianDate(printDate)}</span></div>
                          </div>

                          {/* Detail fields with extra space-y and aligned labels to prevent text wrapping */}
                          <div className="space-y-2.5 text-[10.5px]">
                            <div className="flex items-baseline">
                              <span className="w-32 font-extrabold shrink-0 text-left">Telah Terima Dari</span>
                              <span className="px-1">:</span>
                              <span className="flex-1 border-b border-dotted border-black font-bold pl-2 pb-0.5">{editData[namaIdx] || '....................................................................'} ({editData[klsIdx] || '...........'})</span>
                            </div>
                            
                            <div className="flex items-baseline">
                              <span className="w-32 font-extrabold shrink-0 text-left">Terbilang</span>
                              <span className="px-1">:</span>
                              <span className="flex-1 border-b border-dotted border-black italic font-bold pl-2 pb-0.5 bg-slate-50/50 py-0.5">{getTerbilang(currentPrintAmount)}</span>
                            </div>

                            <div className="flex items-baseline">
                              <span className="w-32 font-extrabold shrink-0 text-left">Untuk Pembayaran</span>
                              <span className="px-1">:</span>
                              <span className="flex-1 border-b border-dotted border-black pl-2 pb-0.5 font-bold">Pakaian dan Atribut Sekolah</span>
                            </div>
                          </div>

                          {/* Main Kwitansi Item Checklist */}
                          <div className="mt-3 p-1.5 border border-black rounded">
                            <div className="font-extrabold text-[8px] uppercase tracking-wider mb-1 text-black">Status Pengambilan Atribut / Barang:</div>
                            <div className="grid grid-cols-3 gap-x-2 gap-y-0.5 text-[8.5px]">
                              {[
                                { label: 'Atribut Sek.', idx: atributSekolahIdx },
                                { label: 'K. Pelajar', idx: kartuPelajarIdx },
                                { label: 'Name Tag', idx: nameTagIdx },
                                { label: 'Topi & Sabuk', idx: topiSabukIdx },
                                { label: 'Pakaian Olahraga', idx: pakaianOlahragaIdx },
                                { label: 'Jas Almamater', idx: jasAlmamaterIdx },
                              ].map((item, i) => {
                                if (item.idx >= headers.length) return null;
                                const checked = editData[item.idx] === '✓';
                                return (
                                  <div key={i} className="flex items-center gap-1">
                                    <span className="font-mono text-[9px] font-black shrink-0">{checked ? '[✓]' : '[  ]'}</span>
                                    <span className="font-medium text-black truncate">{item.label === 'Atribut Sek.' ? 'Atribut Sekolah' : item.label}</span>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        </div>

                        {/* Footer Section */}
                        <div className="flex justify-between items-end mt-2 pb-0.5">
                          {/* RP. Amount Box with thin borders and mono lettering to save ink */}
                          <div className="border border-black px-4 py-1 bg-slate-50 font-black text-xs tracking-widest shrink-0">
                            <span className="font-serif italic text-[10px] mr-2">RP.</span>
                            <span className="font-mono text-xs">{currentPrintAmount.toLocaleString('id-ID')},-</span>
                          </div>

                          {/* Only Receiver Signature Column */}
                          <div className="w-40 flex flex-col justify-end items-center h-14 text-center mr-2">
                            <div className="flex-1"></div> {/* Blank space for manual writing and signing */}
                            <div className="border-b border-black w-full"></div>
                            <span className="font-bold text-[9px] uppercase tracking-wider mt-1">Penerima</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                  </div> {/* Closes print-paper-preview */}
                </div>
              </div>
            </div>

          </div>
        </div>
      )}
    </div>
  );
}

// SPELLED-OUT NUMBERS UTILITY FOR INDONESIAN WORDS (TERBILANG)
const terbilang = (num: number): string => {
  const words = ["", "Satu", "Dua", "Tiga", "Empat", "Lima", "Enam", "Tujuh", "Delapan", "Sembilan", "Sepuluh", "Sebelas"];
  if (num === 0) return "";
  if (num < 12) return words[num];
  if (num < 20) return words[num - 10] + " Belas";
  if (num < 100) return words[Math.floor(num / 10)] + " Puluh " + terbilang(num % 10);
  if (num < 200) return "Seratus " + terbilang(num - 100);
  if (num < 1000) return terbilang(Math.floor(num / 100)) + " Ratus " + terbilang(num % 100);
  if (num < 2000) return "Seribu " + terbilang(num - 1000);
  if (num < 1000000) return terbilang(Math.floor(num / 1000)) + " Ribu " + terbilang(num % 1000);
  if (num < 1000000000) return terbilang(Math.floor(num / 1000000)) + " Juta " + terbilang(num % 1000000);
  return "";
};

const getTerbilang = (num: number): string => {
  if (num === 0) return "Nol Rupiah";
  return (terbilang(num) + " Rupiah").replace(/\s+/g, ' ').trim();
};

const formatIndonesianDate = (dateStr: string) => {
  if (!dateStr) return '...................';
  try {
    const parts = dateStr.split('-');
    if (parts.length === 3) {
      const months = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
      const day = parseInt(parts[2]);
      const monthIndex = parseInt(parts[1]) - 1;
      const year = parts[0];
      if (monthIndex >= 0 && monthIndex < 12) {
        return `${day} ${months[monthIndex]} ${year}`;
      }
    }
    return dateStr;
  } catch (e) {
    return dateStr;
  }
};

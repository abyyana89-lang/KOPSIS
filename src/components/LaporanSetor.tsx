import React, { useState, useEffect } from 'react';
import { getSheetData, appendSheetRow, ensureLaporanSheet } from '../lib/sheets';
import { Save, Calendar, User, DollarSign, Search, ShieldCheck, Lock, FileText, ArrowRight, RefreshCw } from 'lucide-react';

export default function LaporanSetor() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Laporan list state
  const [reports, setReports] = useState<any[][]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [laporanSheetName, setLaporanSheetName] = useState('Laporan');

  // Form states
  const [autoNomor, setAutoNomor] = useState('');
  const [tanggal, setTanggal] = useState(new Date().toISOString().split('T')[0]);
  const [jumlahSetor, setJumlahSetor] = useState('');
  const [namaPenyetor, setNamaPenyetor] = useState('');
  const [namaPenerima, setNamaPenerima] = useState('');

  useEffect(() => {
    initLaporan();
  }, []);

  const initLaporan = async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      // Ensure the 'Laporan' sheet exists with headers and get its exact case-sensitive title
      const actualTitle = await ensureLaporanSheet();
      setLaporanSheetName(actualTitle);
      
      // Load existing records
      await loadReports(actualTitle);
    } catch (err: any) {
      console.error(err);
      setErrorMsg('Gagal memuat sistem Laporan Setor: ' + (err.message || 'Error'));
    } finally {
      setLoading(false);
    }
  };

  const loadReports = async (sheetName = laporanSheetName) => {
    try {
      const data = await getSheetData(sheetName);
      setReports(data.rows || []);
      
      // Generate automatic next number based on row count
      const nextNum = `LPR-${String((data.rows || []).length + 1).padStart(4, '0')}`;
      setAutoNomor(nextNum);
    } catch (err: any) {
      console.error('Error loading reports:', err);
      // Fallback number
      setAutoNomor(`LPR-${String(reports.length + 1).padStart(4, '0')}`);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!jumlahSetor || !namaPenyetor || !namaPenerima) {
      alert('Harap isi semua kolom formulir!');
      return;
    }

    const cleanAmountStr = jumlahSetor.replace(/[^0-9]/g, '');
    const cleanAmount = parseInt(cleanAmountStr) || 0;
    if (cleanAmount <= 0) {
      alert('Jumlah setor harus lebih besar dari 0!');
      return;
    }

    setSaving(true);
    setSuccessMsg(null);
    setErrorMsg(null);

    try {
      // Ensure latest auto number is synchronized right before save
      const latestData = await getSheetData(laporanSheetName);
      const latestRows = latestData.rows || [];
      const confirmedNumber = `LPR-${String(latestRows.length + 1).padStart(4, '0')}`;

      const newRow = [
        confirmedNumber,
        tanggal,
        cleanAmountStr,
        namaPenyetor.toUpperCase().trim(),
        namaPenerima.toUpperCase().trim()
      ];

      // Save to Google Sheets
      await appendSheetRow(laporanSheetName, newRow);

      // Lock status & show success
      setSuccessMsg(`Laporan ${confirmedNumber} berhasil disimpan dan dikunci!`);
      
      // Reset form fields
      setJumlahSetor('');
      setNamaPenyetor('');
      setNamaPenerima('');
      setTanggal(new Date().toISOString().split('T')[0]);

      // Reload list
      await loadReports(laporanSheetName);
      
      // Clear message after 4s
      setTimeout(() => setSuccessMsg(null), 5000);
    } catch (err: any) {
      console.error('Save error:', err);
      setErrorMsg('Gagal menyimpan laporan: ' + (err.message || 'Error'));
    } finally {
      setSaving(false);
    }
  };

  // Format currency display while typing
  const handleAmountChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const rawValue = e.target.value.replace(/[^0-9]/g, '');
    setJumlahSetor(rawValue);
  };

  const getFormattedValue = () => {
    if (!jumlahSetor) return '';
    const num = parseInt(jumlahSetor);
    return isNaN(num) ? '' : num.toLocaleString('id-ID');
  };

  // Filter reports
  const filteredReports = reports.filter(row => {
    if (!row || row.length < 5) return false;
    const nomor = (row[0] || '').toString().toLowerCase();
    const tanggalVal = (row[1] || '').toString().toLowerCase();
    const penyetor = (row[3] || '').toString().toLowerCase();
    const penerima = (row[4] || '').toString().toLowerCase();
    const query = searchQuery.toLowerCase();
    return nomor.includes(query) || tanggalVal.includes(query) || penyetor.includes(query) || penerima.includes(query);
  });

  // Calculate total deposited amount
  const totalDepositAmount = reports.reduce((acc, row) => {
    if (!row || row.length < 3) return acc;
    const amountVal = parseInt(row[2]?.toString().replace(/[^0-9]/g, '') || '0');
    return acc + (isNaN(amountVal) ? 0 : amountVal);
  }, 0);

  if (loading) {
    return (
      <div className="flex h-96 items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-blue-500"></div>
          <span className="text-xs font-bold text-slate-400 tracking-wider">Menghubungkan ke Google Sheets...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Top Banner / Notification */}
      {successMsg && (
        <div className="bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 p-4 rounded-xl flex items-center gap-3 animate-fade-in">
          <ShieldCheck className="w-5 h-5 text-emerald-400 shrink-0" />
          <div className="text-xs font-bold">{successMsg}</div>
        </div>
      )}

      {errorMsg && (
        <div className="bg-red-500/10 border border-red-500/20 text-red-400 p-4 rounded-xl flex items-center gap-3">
          <FileText className="w-5 h-5 text-red-400 shrink-0" />
          <div className="text-xs font-bold">{errorMsg}</div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Form Input (Locked after Save) */}
        <div className="bg-[#1B1E29] p-6 rounded-2xl border border-[#2A2E3D] shadow-md h-fit">
          <div className="flex items-center gap-2 mb-4">
            <Lock className="w-4 h-4 text-amber-500" />
            <h4 className="text-xs font-black text-slate-300 uppercase tracking-widest">INPUT LAPORAN SETOR</h4>
          </div>

          <form onSubmit={handleSave} className="space-y-4">
            {/* Automatic Number */}
            <div>
              <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">Nomor Laporan (Otomatis)</label>
              <div className="relative">
                <input
                  type="text"
                  value={autoNomor}
                  readOnly
                  disabled
                  className="w-full bg-[#12141C] text-amber-400 border border-[#2A2E3D] rounded-xl p-3 pl-4 font-mono font-bold text-sm cursor-not-allowed select-none"
                />
                <div className="absolute right-3 top-3 text-[9px] bg-amber-500/10 border border-amber-500/20 text-amber-400 font-extrabold px-1.5 py-0.5 rounded uppercase">
                  Locked
                </div>
              </div>
            </div>

            {/* Tanggal */}
            <div>
              <label className="block text-[11px] font-bold text-slate-300 uppercase tracking-wider mb-1.5">Tanggal Setor</label>
              <div className="relative">
                <Calendar className="absolute left-3.5 top-3 w-4 h-4 text-slate-400" />
                <input
                  type="date"
                  required
                  className="w-full bg-[#12141C] text-white border border-[#2A2E3D] focus:border-blue-500 focus:ring-1 focus:ring-blue-500 rounded-xl p-3 pl-10 outline-none font-medium text-xs transition-all"
                  value={tanggal}
                  onChange={(e) => setTanggal(e.target.value)}
                />
              </div>
            </div>

            {/* Jumlah Setor */}
            <div>
              <label className="block text-[11px] font-bold text-slate-300 uppercase tracking-wider mb-1.5">Jumlah Setor (Nominal)</label>
              <div className="relative">
                <span className="absolute left-3.5 top-3 text-slate-400 font-serif text-xs font-bold">Rp</span>
                <input
                  type="text"
                  required
                  placeholder="Contoh: 1.500.000"
                  className="w-full bg-[#12141C] text-white border border-[#2A2E3D] focus:border-blue-500 focus:ring-1 focus:ring-blue-500 rounded-xl p-3 pl-10 outline-none font-mono font-bold text-sm transition-all"
                  value={getFormattedValue()}
                  onChange={handleAmountChange}
                />
              </div>
            </div>

            {/* Nama Penyetor */}
            <div>
              <label className="block text-[11px] font-bold text-slate-300 uppercase tracking-wider mb-1.5">Nama Penyetor</label>
              <div className="relative">
                <User className="absolute left-3.5 top-3.5 w-4 h-4 text-slate-400" />
                <input
                  type="text"
                  required
                  placeholder="Nama Siswa / Guru Penyetor"
                  className="w-full bg-[#12141C] text-white border border-[#2A2E3D] focus:border-blue-500 focus:ring-1 focus:ring-blue-500 rounded-xl p-3 pl-10 outline-none font-bold text-xs transition-all placeholder:text-slate-500 placeholder:font-medium uppercase"
                  value={namaPenyetor}
                  onChange={(e) => setNamaPenyetor(e.target.value)}
                />
              </div>
            </div>

            {/* Nama Penerima */}
            <div>
              <label className="block text-[11px] font-bold text-slate-300 uppercase tracking-wider mb-1.5">Nama Penerima</label>
              <div className="relative">
                <User className="absolute left-3.5 top-3.5 w-4 h-4 text-slate-400" />
                <input
                  type="text"
                  required
                  placeholder="Staf Koperasi Penerima"
                  className="w-full bg-[#12141C] text-white border border-[#2A2E3D] focus:border-blue-500 focus:ring-1 focus:ring-blue-500 rounded-xl p-3 pl-10 outline-none font-bold text-xs transition-all placeholder:text-slate-500 placeholder:font-medium uppercase"
                  value={namaPenerima}
                  onChange={(e) => setNamaPenerima(e.target.value)}
                />
              </div>
            </div>

            {/* Submit Button */}
            <div className="pt-2">
              <button
                type="submit"
                disabled={saving}
                className="w-full flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white p-3 rounded-xl text-xs font-black transition-all shadow-md shadow-emerald-600/10 disabled:opacity-50 uppercase tracking-wider"
              >
                <Save className="w-4 h-4" />
                {saving ? 'Menyimpan...' : 'Simpan & Kunci Laporan'}
              </button>
            </div>
          </form>
        </div>

        {/* Right Columns: Table & Statistics */}
        <div className="lg:col-span-2 space-y-6 flex flex-col h-full">
          {/* Summary Box */}
          <div className="bg-[#1B1E29] p-5 rounded-2xl border border-[#2A2E3D] flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="p-3 bg-emerald-500/10 text-emerald-400 rounded-xl">
                <DollarSign size={22} />
              </div>
              <div>
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">TOTAL SETORAN KOPERASI</p>
                <h4 className="text-xl font-mono font-black text-emerald-400 mt-0.5">
                  Rp {totalDepositAmount.toLocaleString('id-ID')}
                </h4>
              </div>
            </div>

            <button
              onClick={() => {
                initLaporan();
              }}
              className="p-2 bg-[#12141C] border border-[#2A2E3D] hover:bg-[#212635] text-slate-400 hover:text-white rounded-lg transition-all"
              title="Refresh Data"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
          </div>

          {/* List Section */}
          <div className="bg-[#1B1E29] rounded-2xl border border-[#2A2E3D] p-5 flex-1 flex flex-col min-h-[300px]">
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 mb-4">
              <h4 className="text-xs font-black text-slate-300 uppercase tracking-widest">DAFTAR LAPORAN SETORAN</h4>
              
              <div className="relative min-w-[200px]">
                <Search className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
                <input
                  type="text"
                  placeholder="Cari nomor, tanggal, penyetor..."
                  className="w-full bg-[#12141C] text-slate-200 border border-[#2A2E3D] focus:border-blue-500 focus:ring-1 focus:ring-blue-500 rounded-lg py-2 pl-9 pr-4 text-xs font-medium outline-none"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>
            </div>

            <div className="overflow-x-auto flex-1 rounded-xl border border-[#2A2E3D] bg-[#12141C]">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#161922] border-b border-[#2A2E3D] text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                    <th className="py-3 px-4 font-black">No Laporan</th>
                    <th className="py-3 px-4">Tanggal</th>
                    <th className="py-3 px-4 text-right">Jumlah Setor</th>
                    <th className="py-3 px-4">Penyetor</th>
                    <th className="py-3 px-4">Penerima</th>
                    <th className="py-3 px-4 text-center">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#2A2E3D]/50 text-xs text-slate-200 font-medium">
                  {filteredReports.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-12 text-center text-slate-400 font-bold uppercase tracking-wider text-[10px]">
                        Tidak ada data laporan setoran
                      </td>
                    </tr>
                  ) : (
                    filteredReports.map((row, idx) => {
                      if (!row || row.length < 5) return null;
                      const nomStr = parseInt(row[2]?.toString().replace(/[^0-9]/g, '') || '0').toLocaleString('id-ID');
                      return (
                        <tr key={idx} className="hover:bg-[#1E2330]/30 transition-all">
                          <td className="py-3.5 px-4 font-mono font-bold text-amber-400">{row[0]}</td>
                          <td className="py-3.5 px-4 text-slate-300 font-mono text-[11px]">{row[1]}</td>
                          <td className="py-3.5 px-4 text-right font-mono font-extrabold text-emerald-400">Rp {nomStr}</td>
                          <td className="py-3.5 px-4 text-slate-100 font-bold uppercase text-[11px] truncate max-w-[120px]">{row[3]}</td>
                          <td className="py-3.5 px-4 text-slate-300 uppercase text-[11px] truncate max-w-[120px]">{row[4]}</td>
                          <td className="py-3.5 px-4 text-center">
                            <span className="inline-flex items-center gap-1 bg-emerald-950/40 border border-emerald-800/30 text-emerald-400 text-[9px] font-black uppercase px-2 py-0.5 rounded-full">
                              <Lock className="w-2.5 h-2.5 shrink-0" />
                              Kunci
                            </span>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            <div className="mt-3 text-right text-[10px] text-slate-400 font-semibold uppercase tracking-wider flex items-center justify-end gap-1.5">
              <span>Menampilkan {filteredReports.length} dari {reports.length} Laporan Resmi</span>
              <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse"></div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect } from 'react';
import { User } from 'firebase/auth';
import { initAuth, logout } from './lib/firebase';
import Login from './components/Login';
import Dashboard from './components/Dashboard';
import StudentManager from './components/StudentManager';
import LaporanSetor from './components/LaporanSetor';
import { LayoutDashboard, Users, ClipboardList, LogOut, Menu, X } from 'lucide-react';

export default function App() {
  const [needsAuth, setNeedsAuth] = useState(true);
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'dashboard' | 'siswa' | 'laporan'>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [sheetTitle, setSheetTitle] = useState('PEMBAYARAN');

  useEffect(() => {
    const unsubscribe = initAuth(
      async (u, token) => {
        setUser(u);
        setNeedsAuth(false);
        setLoading(false);
      },
      () => {
        setUser(null);
        setNeedsAuth(true);
        setLoading(false);
      }
    );
    return () => unsubscribe();
  }, []);

  const handleLogout = async () => {
    await logout();
    setNeedsAuth(true);
    setUser(null);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#12141C]">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  if (needsAuth) {
    return <Login onLogin={(u) => {
      setUser(u);
      setNeedsAuth(false);
    }} />;
  }

  return (
    <div className="min-h-screen bg-[#12141C] text-white font-sans flex flex-col md:flex-row">
      {/* Sidebar Desktop */}
      <aside className="hidden md:flex flex-col w-64 bg-[#161922] border-r border-[#2A2E3D] h-screen sticky top-0">
        <div className="p-6 border-b border-[#2A2E3D] flex items-center gap-3">
          <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center font-extrabold text-sm shadow-md shadow-blue-500/20 text-white">KS</div>
          <span className="font-bold tracking-wider text-base text-white">KOPERASI SISWA</span>
        </div>
        <nav className="flex-1 p-4 space-y-2">
          <button
            onClick={() => setActiveTab('dashboard')}
            className={`w-full flex items-center gap-3 px-4 py-2.5 text-[13px] font-bold rounded-lg transition-all duration-200 ${
              activeTab === 'dashboard' 
                ? 'bg-blue-500/15 text-blue-400 border border-blue-500/30 shadow-sm shadow-blue-500/5' 
                : 'text-slate-100 hover:bg-[#212635] hover:text-white border border-transparent'
            }`}
          >
            <LayoutDashboard size={18} />
            DASHBOARD KEUANGAN
          </button>
          <button
            onClick={() => setActiveTab('siswa')}
            className={`w-full flex items-center gap-3 px-4 py-2.5 text-[12px] font-bold rounded-lg transition-all duration-200 ${
              activeTab === 'siswa' 
                ? 'bg-blue-500/15 text-blue-400 border border-blue-500/30 shadow-sm shadow-blue-500/5' 
                : 'text-slate-100 hover:bg-[#212635] hover:text-white border border-transparent'
            }`}
          >
            <Users size={18} />
            MANAJEMEN DATA SISWA
          </button>
          <button
            onClick={() => setActiveTab('laporan')}
            className={`w-full flex items-center gap-3 px-4 py-2.5 text-[12px] font-bold rounded-lg transition-all duration-200 ${
              activeTab === 'laporan' 
                ? 'bg-blue-500/15 text-blue-400 border border-blue-500/30 shadow-sm shadow-blue-500/5' 
                : 'text-slate-100 hover:bg-[#212635] hover:text-white border border-transparent'
            }`}
          >
            <ClipboardList size={18} />
            LAPORAN SETOR KEUANGAN
          </button>
        </nav>
        <div className="p-4 border-t border-[#2A2E3D] bg-[#141620]">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 rounded-full border border-[#2A2E3D] bg-[#12141C] flex items-center justify-center text-sm font-bold text-white overflow-hidden p-0.5">
              {user?.photoURL ? <img src={user.photoURL} alt="Avatar" className="w-full h-full rounded-full opacity-90" /> : user?.displayName?.charAt(0) || 'U'}
            </div>
            <div className="flex-1 overflow-hidden">
              <p className="text-sm font-semibold text-white truncate">{user?.displayName}</p>
              <p className="text-xs text-slate-200 font-medium truncate">{user?.email}</p>
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="w-full py-1.5 border border-rose-500/20 rounded-md text-xs text-rose-400 bg-rose-500/5 hover:bg-rose-500/10 hover:text-rose-300 hover:border-rose-500/30 transition-all font-semibold"
          >
            Sign Out
          </button>
        </div>
      </aside>

      {/* Header Mobile */}
      <div className="md:hidden bg-[#161922] border-b border-[#2A2E3D] p-4 flex justify-between items-center sticky top-0 z-20">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center font-bold text-sm text-white">KS</div>
          <h1 className="text-lg font-bold text-white tracking-tight">KOPERASI SISWA</h1>
        </div>
        <button onClick={() => setMobileMenuOpen(!mobileMenuOpen)} className="p-2 text-white">
          {mobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
        </button>
      </div>

      {/* Mobile Menu */}
      {mobileMenuOpen && (
        <div className="md:hidden fixed inset-0 z-10 bg-[#12141C] pt-16">
          <nav className="p-4 space-y-2">
            <button
              onClick={() => { setActiveTab('dashboard'); setMobileMenuOpen(false); }}
              className={`w-full flex items-center gap-3 px-4 py-3 text-sm rounded-lg border transition-all ${
                activeTab === 'dashboard' 
                  ? 'bg-blue-500/15 text-blue-400 border-blue-500/30' 
                  : 'text-slate-100 hover:bg-[#212635] hover:text-white border-transparent'
              }`}
            >
              <LayoutDashboard size={20} /> DASHBOARD KEUANGAN
            </button>
            <button
              onClick={() => { setActiveTab('siswa'); setMobileMenuOpen(false); }}
              className={`w-full flex items-center gap-3 px-4 py-3 text-sm rounded-lg border transition-all ${
                activeTab === 'siswa' 
                  ? 'bg-blue-500/15 text-blue-400 border-blue-500/30' 
                  : 'text-slate-100 hover:bg-[#212635] hover:text-white border-transparent'
              }`}
            >
              <Users size={20} /> MANAJEMEN DATA SISWA
            </button>
            <button
              onClick={() => { setActiveTab('laporan'); setMobileMenuOpen(false); }}
              className={`w-full flex items-center gap-3 px-4 py-3 text-sm rounded-lg border transition-all ${
                activeTab === 'laporan' 
                  ? 'bg-blue-500/15 text-blue-400 border-blue-500/30' 
                  : 'text-slate-100 hover:bg-[#212635] hover:text-white border-transparent'
              }`}
            >
              <ClipboardList size={20} /> LAPORAN SETOR KEUANGAN
            </button>
            <div className="pt-4 border-t border-[#2A2E3D] mt-4">
               <button
                onClick={handleLogout}
                className="w-full flex items-center gap-3 px-4 py-3 text-sm rounded-lg text-rose-400 hover:bg-rose-500/10 border border-rose-500/20 transition-all font-semibold"
              >
                <LogOut size={20} /> Sign Out
              </button>
            </div>
          </nav>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1 flex flex-col h-screen overflow-hidden">
        <header className="h-16 border-b border-[#2A2E3D] flex items-center justify-between px-4 md:px-8 bg-[#161922] shrink-0">
          <div className="flex items-center gap-4 text-sm">
            <span className="flex items-center gap-2 text-emerald-400 font-semibold">
              <span className="w-2.5 h-2.5 bg-emerald-400 rounded-full animate-pulse shadow-sm shadow-emerald-400/50"></span> Connected
            </span>
            <span className="text-white font-medium hidden sm:inline">Spreadsheet Synced</span>
          </div>
          <div className="flex items-center gap-4">
            <div className="bg-emerald-500/10 text-emerald-400 border border-emerald-500/25 px-3 py-1 rounded text-xs flex items-center gap-2 font-bold">
              <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 20 20"><path d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"></path></svg>
              Auto-sync Active
            </div>
          </div>
        </header>
        <div className="flex-1 overflow-y-auto p-4 md:p-8">
          <div className="mb-6">
            <h2 className="text-2xl md:text-3xl font-bold text-white tracking-tight">
              {activeTab === 'dashboard' ? 'DASHBOARD KEUANGAN' : (activeTab === 'siswa' ? 'MANAJEMEN DATA SISWA' : 'LAPORAN SETOR KEUANGAN')}
            </h2>
            <p className="text-slate-100 mt-1.5 text-sm font-medium">
              {activeTab === 'dashboard' 
                ? 'Rekap Keuangan.' 
                : (activeTab === 'siswa' ? 'Cari dan input pembayaran siswa.' : 'Laporan setor dana koperasi sekolah.')}
            </p>
          </div>

          {activeTab === 'dashboard' ? (
            <Dashboard sheetTitle={sheetTitle} />
          ) : activeTab === 'siswa' ? (
            <StudentManager sheetTitle={sheetTitle} />
          ) : (
            <LaporanSetor />
          )}
        </div>
      </main>
    </div>
  );
}

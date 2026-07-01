import { googleSignIn } from '../lib/firebase';
import { LogIn } from 'lucide-react';
import { useState, FormEvent } from 'react';

export default function Login({ onLogin }: { onLogin: (user: any) => void }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    
    if (username !== 'admin' || password !== 'admin1@') {
      setError('Username atau password salah.');
      return;
    }

    setLoading(true);
    try {
      const result = await googleSignIn();
      if (result) {
        onLogin(result.user);
      }
    } catch (err: any) {
      setError(err.message || 'Gagal menyambungkan ke Google Workspace');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#12141C] text-slate-100 px-4 font-sans">
      <div className="max-w-md w-full bg-[#1B1E29] p-8 rounded-2xl shadow-xl border border-[#2A2E3D] text-center">
        <div className="mx-auto w-16 h-16 bg-blue-500/10 border border-blue-500/25 rounded-full flex items-center justify-center mb-6 shadow-sm shadow-blue-500/10">
          <LogIn className="w-8 h-8 text-blue-400" />
        </div>
        <h1 className="text-2xl font-bold tracking-tight text-white mb-2">KOPSIS</h1>
        <p className="text-slate-200 mb-8 text-sm font-medium">Silakan Masuk Untuk Mengelola Data</p>
        
        {error && (
          <div className="bg-rose-500/10 text-rose-400 p-3 rounded-xl mb-6 text-sm border border-rose-500/25 font-semibold text-center">
            {error}
          </div>
        )}

        <form onSubmit={handleLogin} className="space-y-4 text-left">
          <div>
            <label className="block text-[10px] uppercase text-slate-200 font-extrabold tracking-wider mb-1.5">Username</label>
            <input 
              type="text" 
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full bg-[#12141C] border border-[#2A2E3D] text-white rounded-lg p-3 text-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none transition-all placeholder-slate-400"
              placeholder="Masukkan username"
            />
          </div>
          <div>
            <label className="block text-[10px] uppercase text-slate-200 font-extrabold tracking-wider mb-1.5">Password</label>
            <input 
              type="password" 
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full bg-[#12141C] border border-[#2A2E3D] text-white rounded-lg p-3 text-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none transition-all placeholder-slate-400"
              placeholder="Masukkan password"
            />
          </div>
          <div className="pt-4">
            <button
              type="submit"
              disabled={loading}
              className="w-full flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 px-4 rounded-xl transition-all shadow-lg shadow-blue-600/15 focus:outline-none disabled:opacity-50"
            >
              {loading ? 'Mengautentikasi...' : 'Login Koperasi'}
            </button>
          </div>
        </form>
        
        <p className="text-xs text-slate-300 font-medium mt-6">
          Sistem akan meminta izin akses setelah login.
        </p>
      </div>
    </div>
  );
}

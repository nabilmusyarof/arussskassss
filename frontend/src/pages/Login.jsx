import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';
import { User, Shield, Briefcase, TrendingUp, Moon, Sun } from 'lucide-react';
import { clsx } from 'clsx';

export default function Login() {
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const login = useAuthStore(state => state.login);
  const navigate = useNavigate();
  const [isDark, setIsDark] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    try {
      await login(name, password);
      navigate('/');
    } catch (err) {
      setError(err.response?.data?.error || 'Login gagal. Periksa kembali nama dan password Anda.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className={clsx("min-h-screen flex items-center justify-center p-4 transition-colors duration-500 relative", isDark ? "bg-black" : "bg-[#f8fafc]")}>
      <button 
        onClick={() => setIsDark(!isDark)}
        className={clsx(
          "absolute top-6 right-6 p-3 rounded-full transition-all duration-300 backdrop-blur-md shadow-sm",
          isDark ? "bg-gray-900 text-yellow-400 hover:bg-gray-800 border border-gray-800" : "bg-white text-slate-700 hover:bg-slate-50 border border-gray-100"
        )}
        title="Toggle Theme"
      >
        {isDark ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
      </button>

      <div className="max-w-md w-full">
        <div className="text-center mb-10 transition-colors duration-500">
          <h1 className={clsx("text-4xl font-bold mb-2 tracking-tight transition-colors duration-500", isDark ? "text-primary-400" : "text-primary-900")}>ArusKass</h1>
          <p className={clsx("transition-colors duration-500", isDark ? "text-slate-400" : "text-gray-500")}>Sistem Keuangan Toko Modern</p>
        </div>

        <div className={clsx("rounded-2xl p-8 sm:p-10 transition-colors duration-500", isDark ? "bg-[#0a0a0a] border border-gray-800 shadow-2xl shadow-black" : "glass")}>
          <h2 className={clsx("text-2xl font-semibold mb-6 text-center transition-colors duration-500", isDark ? "text-white" : "text-gray-900")}>Masuk ke Akun</h2>
          
          {error && (
            <div className="bg-red-50 text-red-600 p-4 rounded-xl text-sm mb-6 border border-red-100">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="mb-6">
              <p className={clsx("text-xs font-semibold uppercase tracking-wider mb-3 text-center transition-colors duration-500", isDark ? "text-slate-400" : "text-gray-500")}>Sistem ini mendukung:</p>
              <div className="grid grid-cols-2 gap-3">
                {[
                  { label: 'Owner', icon: Briefcase, color: isDark ? 'text-purple-400' : 'text-purple-600', bg: isDark ? 'bg-purple-900/30' : 'bg-purple-50', border: isDark ? 'border-purple-800/50' : 'border-purple-200' },
                  { label: 'Admin', icon: Shield, color: isDark ? 'text-blue-400' : 'text-blue-600', bg: isDark ? 'bg-blue-900/30' : 'bg-blue-50', border: isDark ? 'border-blue-800/50' : 'border-blue-200' },
                  { label: 'Kasir', icon: User, color: isDark ? 'text-green-400' : 'text-green-600', bg: isDark ? 'bg-green-900/30' : 'bg-green-50', border: isDark ? 'border-green-800/50' : 'border-green-200' },
                  { label: 'Investor', icon: TrendingUp, color: isDark ? 'text-orange-400' : 'text-orange-600', bg: isDark ? 'bg-orange-900/30' : 'bg-orange-50', border: isDark ? 'border-orange-800/50' : 'border-orange-200' },
                ].map((role) => {
                  const Icon = role.icon;
                  return (
                    <div
                      key={role.label}
                      className={`flex flex-col items-center justify-center p-3 rounded-xl border transition-colors duration-500 ${role.bg} ${role.border}`}
                    >
                      <Icon className={clsx('w-6 h-6 mb-2', role.color)} />
                      <span className={clsx("text-xs font-semibold transition-colors duration-500", isDark ? "text-slate-200" : "text-gray-700")}>{role.label}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div>
              <label className={clsx("block text-sm font-medium mb-1.5 transition-colors duration-500", isDark ? "text-slate-300" : "text-gray-700")}>Nama Pengguna</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className={clsx(
                  "w-full px-4 py-3 rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none transition-all font-medium",
                  isDark ? "bg-black border-gray-800 text-white placeholder-gray-600" : "bg-white border-gray-200 text-gray-900 placeholder-gray-400"
                )}
                placeholder="Masukkan nama pengguna"
                required
              />
            </div>
            
            <div>
              <label className={clsx("block text-sm font-medium mb-1.5 transition-colors duration-500", isDark ? "text-slate-300" : "text-gray-700")}>Kata Sandi</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className={clsx(
                  "w-full px-4 py-3 rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none transition-all",
                  isDark ? "bg-black border-gray-800 text-white placeholder-gray-600" : "bg-white border-gray-200 text-gray-900 placeholder-gray-400"
                )}
                placeholder="••••••••"
                required
              />
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full bg-primary-600 hover:bg-primary-700 text-white font-medium py-3 rounded-xl transition-colors mt-2 shadow-lg shadow-primary-600/20 disabled:opacity-70 flex justify-center items-center"
            >
              {isLoading ? (
                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
              ) : (
                'Masuk'
              )}
            </button>
          </form>
        </div>
        
        <p className={clsx("text-center text-xs mt-8 pb-4 transition-colors duration-500", isDark ? "text-slate-500" : "text-gray-400")}>
          Copyright Muhammad Nabil Musyrof x Antigravity 2026 Special Management
        </p>
      </div>
    </div>
  );
}

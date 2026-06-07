import { useState, useEffect } from 'react';
import { useTransactionStore } from '../store/transactionStore';
import { Wallet, CheckCircle, AlertCircle, ShieldAlert } from 'lucide-react';
import { useAuthStore } from '../store/authStore';

export default function Reconciliation() {
  const [physicalBalance, setPhysicalBalance] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');

  const { fetchDailySummary, dailySummary, reconcile } = useTransactionStore();
  const { user } = useAuthStore();

  useEffect(() => {
    fetchDailySummary();
  }, []);

  const handleReconcile = async (e) => {
    e.preventDefault();
    if (physicalBalance === '') return;
    
    setIsLoading(true);
    setErrorMsg('');
    try {
      const data = await reconcile(physicalBalance);
      setResult(data);
      fetchDailySummary();
    } catch (err) {
      setErrorMsg(err.response?.data?.error || 'Terjadi kesalahan');
    } finally {
      setIsLoading(false);
    }
  };

  if (dailySummary?.status === 'CLOSED' && !result) {
    return (
      <div className="max-w-2xl mx-auto mt-8">
        <div className="bg-green-50 border border-green-200 p-8 rounded-3xl text-center">
          <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <CheckCircle className="w-8 h-8 text-green-600" />
          </div>
          <h2 className="text-2xl font-bold text-green-800 mb-2">Buku Kas Ditutup</h2>
          <p className="text-green-700">Rekonsiliasi hari ini sudah dilakukan.</p>
        </div>
      </div>
    );
  }

  if (user?.role === 'INVESTOR') {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] space-y-6">
        <div className="relative w-32 h-32 flex items-center justify-center">
          <div className="absolute inset-0 border-4 border-t-primary-500 border-r-primary-500 border-b-transparent border-l-transparent rounded-full animate-[spin_3s_linear_infinite]"></div>
          <div className="absolute inset-2 border-4 border-l-primary-400 border-b-primary-400 border-t-transparent border-r-transparent rounded-full animate-[spin_2s_linear_infinite_reverse]"></div>
          <div className="absolute inset-4 border-4 border-primary-600/20 rounded-full animate-pulse"></div>
          <ShieldAlert className="w-10 h-10 text-primary-600 animate-bounce" />
        </div>
        <div className="text-center space-y-2">
          <h2 className="text-3xl font-black bg-gradient-to-r from-primary-600 to-purple-600 bg-clip-text text-transparent uppercase tracking-widest animate-pulse text-center">
            Berkah Makmur Wicaksana
          </h2>
          <p className="text-gray-500 font-mono text-sm tracking-widest text-center mt-2">
            &gt;_ OWNED_BY_IT_KEREN: VIEW_ONLY_MODE
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900">Rekonsiliasi Kas (Tutup Buku)</h2>
        <p className="text-gray-500 mt-1">Cocokkan saldo fisik laci kas dengan saldo sistem.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
          <h3 className="text-lg font-bold text-gray-900 mb-6 flex items-center">
            <Wallet className="w-5 h-5 mr-2 text-primary-600" />
            Ringkasan Sistem
          </h3>
          
          <div className="space-y-4">
            <div className="flex justify-between items-center py-2 border-b border-gray-50">
              <span className="text-gray-500">Saldo Awal</span>
              <span className="font-medium text-gray-900">Rp {dailySummary?.openingBalance?.toLocaleString() || 0}</span>
            </div>
            <div className="flex justify-between items-center py-2 border-b border-gray-50">
              <span className="text-gray-500">Pemasukan</span>
              <span className="font-medium text-green-600">+ Rp {dailySummary?.totalIncome?.toLocaleString() || 0}</span>
            </div>
            <div className="flex justify-between items-center py-2 border-b border-gray-50">
              <span className="text-gray-500">Pengeluaran</span>
              <span className="font-medium text-red-600">- Rp {dailySummary?.totalExpense?.toLocaleString() || 0}</span>
            </div>
            <div className="flex justify-between items-center py-3 mt-4 bg-gray-50 px-4 rounded-xl">
              <span className="font-bold text-gray-900">Saldo Akhir Sistem</span>
              <span className="font-bold text-primary-700 text-lg">Rp {dailySummary?.currentSystemBalance?.toLocaleString() || 0}</span>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
          {!result ? (
            <form onSubmit={handleReconcile} className="space-y-6 flex flex-col h-full">
              <div>
                <h3 className="text-lg font-bold text-gray-900 mb-4">Input Uang Fisik</h3>
                {errorMsg && (
                  <div className="bg-red-50 text-red-600 p-3 rounded-lg text-sm mb-4">
                    {errorMsg}
                  </div>
                )}
                <label className="block text-sm font-medium text-gray-700 mb-1.5">Total Uang di Laci Kas (Rp)</label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                    <span className="text-gray-500 font-medium">Rp</span>
                  </div>
                  <input
                    type="number"
                    value={physicalBalance}
                    onChange={(e) => setPhysicalBalance(e.target.value)}
                    className="w-full pl-12 pr-4 py-4 rounded-xl border-2 border-gray-200 focus:border-primary-500 focus:ring-0 outline-none transition-all text-xl font-bold text-gray-900"
                    placeholder="0"
                    required
                  />
                </div>
                <p className="text-xs text-gray-500 mt-2">
                  Hitung dan masukkan semua uang tunai yang ada di laci kas saat ini.
                </p>
              </div>

              <div className="mt-auto pt-6">
                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full bg-primary-600 hover:bg-primary-700 text-white font-bold py-4 rounded-xl transition-colors shadow-lg shadow-primary-600/20 disabled:opacity-70"
                >
                  {isLoading ? 'Memproses...' : 'Tutup Buku & Cocokkan'}
                </button>
              </div>
            </form>
          ) : (
            <div className="h-full flex flex-col justify-center items-center text-center space-y-4">
              <div className={result.data.isMatched ? "w-16 h-16 bg-green-100 text-green-600 rounded-full flex items-center justify-center" : "w-16 h-16 bg-orange-100 text-orange-600 rounded-full flex items-center justify-center"}>
                {result.data.isMatched ? <CheckCircle className="w-8 h-8" /> : <AlertCircle className="w-8 h-8" />}
              </div>
              
              <div>
                <h3 className="text-xl font-bold text-gray-900">
                  {result.data.isMatched ? 'Saldo Cocok!' : 'Ada Selisih Saldo'}
                </h3>
                <p className="text-gray-500 mt-1">Buku kas hari ini telah berhasil ditutup.</p>
              </div>

              {!result.data.isMatched && (
                <div className="bg-orange-50 p-4 rounded-xl w-full text-left border border-orange-100">
                  <p className="text-sm text-orange-800">
                    Sistem: Rp {result.systemBalance.toLocaleString()}<br/>
                    Fisik: Rp {result.data.closingBalance.toLocaleString()}
                  </p>
                  <p className="font-bold text-orange-900 mt-2 text-lg">
                    Selisih: Rp {Math.abs(result.data.difference).toLocaleString()} ({result.data.difference > 0 ? 'Lebih' : 'Kurang'})
                  </p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

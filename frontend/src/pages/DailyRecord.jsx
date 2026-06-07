import { useState, useEffect } from 'react';
import { useTransactionStore } from '../store/transactionStore';
import { TrendingUp, TrendingDown, ShieldAlert } from 'lucide-react';
import { clsx } from 'clsx';
import { useAuthStore } from '../store/authStore';

export default function DailyRecord() {
  const [activeTab, setActiveTab] = useState('INCOME');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('');
  const [note, setNote] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const { addTransaction, fetchRecent, fetchDailySummary, dailySummary } = useTransactionStore();
  const { user } = useAuthStore();

  useEffect(() => {
    fetchDailySummary();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    setSuccessMsg('');
    setErrorMsg('');

    try {
      await addTransaction(activeTab, { amount, category, note });
      setSuccessMsg(`${activeTab === 'INCOME' ? 'Pemasukan' : 'Pengeluaran'} berhasil dicatat!`);
      setAmount('');
      setCategory('');
      setNote('');
      fetchRecent();
      fetchDailySummary();
      setTimeout(() => setSuccessMsg(''), 3000);
    } catch (err) {
      setErrorMsg(err.response?.data?.error || 'Terjadi kesalahan');
    } finally {
      setIsLoading(false);
    }
  };

  const expenseCategories = ['Stok', 'Listrik', 'Gaji', 'Transport', 'Petty Cash', 'Lainnya'];

  if (dailySummary?.status === 'CLOSED') {
    return (
      <div className="bg-yellow-50 border border-yellow-200 text-yellow-800 p-6 rounded-2xl">
        <h3 className="text-lg font-bold mb-2">Buku Kas Hari Ini Ditutup</h3>
        <p>Anda sudah melakukan rekonsiliasi akhir hari. Transaksi baru tidak dapat ditambahkan hari ini.</p>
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
    <div className="max-w-2xl mx-auto space-y-6 print:hidden">
      <div>
        <h2 className="text-2xl font-bold text-gray-900">Catatan Harian</h2>
        <p className="text-gray-500 mt-1">Input pemasukan (Lainnya) dan pengeluaran operasional</p>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="flex border-b border-gray-100">
          <button
            onClick={() => setActiveTab('INCOME')}
            className={clsx(
              'flex-1 py-4 flex items-center justify-center font-medium transition-colors',
              activeTab === 'INCOME' 
                ? 'bg-green-50 text-green-700 border-b-2 border-green-500' 
                : 'text-gray-500 hover:bg-gray-50'
            )}
          >
            <TrendingUp className="w-5 h-5 mr-2" />
            Pemasukan Lainnya
          </button>
          <button
            onClick={() => setActiveTab('EXPENSE')}
            className={clsx(
              'flex-1 py-4 flex items-center justify-center font-medium transition-colors',
              activeTab === 'EXPENSE' 
                ? 'bg-red-50 text-red-700 border-b-2 border-red-500' 
                : 'text-gray-500 hover:bg-gray-50'
            )}
          >
            <TrendingDown className="w-5 h-5 mr-2" />
            Pengeluaran
          </button>
        </div>

        <div className="p-6 md:p-8">
          {successMsg && (
            <div className="bg-green-50 text-green-700 p-4 rounded-xl text-sm mb-6 border border-green-100">
              {successMsg}
            </div>
          )}
          {errorMsg && (
            <div className="bg-red-50 text-red-600 p-4 rounded-xl text-sm mb-6 border border-red-100">
              {errorMsg}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Jumlah (Rp)</label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                  <span className="text-gray-500">Rp</span>
                </div>
                <input
                  type="number"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="w-full pl-12 pr-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none transition-all"
                  placeholder="0"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">
                {activeTab === 'INCOME' ? 'Sumber Pemasukan' : 'Kategori Pengeluaran'}
              </label>
              {activeTab === 'EXPENSE' ? (
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none bg-white transition-all"
                  required
                >
                  <option value="">Pilih Kategori Pengeluaran</option>
                  {expenseCategories.map(c => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              ) : (
                <input
                  type="text"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none transition-all"
                  placeholder="Contoh: Tambahan Modal"
                  required
                />
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Keterangan (Opsional)</label>
              <textarea
                value={note}
                onChange={(e) => setNote(e.target.value)}
                className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none transition-all resize-none h-24"
                placeholder="Catatan tambahan..."
              />
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className={clsx(
                "w-full font-medium py-3 rounded-xl transition-colors mt-2 shadow-lg flex justify-center items-center text-white disabled:opacity-70",
                activeTab === 'INCOME' 
                  ? "bg-green-600 hover:bg-green-700 shadow-green-600/20" 
                  : "bg-red-600 hover:bg-red-700 shadow-red-600/20"
              )}
            >
              {isLoading ? (
                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
              ) : (
                `Simpan ${activeTab === 'INCOME' ? 'Pemasukan' : 'Pengeluaran'}`
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

import { useEffect, useState } from 'react';
import { useTransactionStore } from '../store/transactionStore';
import { useStockStore } from '../store/stockStore';
import { useAuthStore } from '../store/authStore';
import { TrendingUp, TrendingDown, Wallet, AlertCircle, BarChart3, Activity } from 'lucide-react';
import dayjs from 'dayjs';
import api from '../services/api';

export default function Dashboard() {
  const { recentTransactions, dailySummary, fetchRecent, fetchDailySummary } = useTransactionStore();
  const { products, fetchProducts } = useStockStore();
  const { user } = useAuthStore();
  const [metrics, setMetrics] = useState(null);

  useEffect(() => {
    fetchRecent();
    fetchDailySummary();
    fetchProducts();
    
    if (['OWNER', 'ADMIN', 'INVESTOR'].includes(user?.role)) {
      api.get('/report/dashboard').then(res => setMetrics(res.data)).catch(console.error);
    }
  }, [user]);

  const lowStockProducts = products.filter(p => p.stock <= p.minStockAlert);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900">Dashboard</h2>
        <p className="text-gray-500 mt-1">Ringkasan aktivitas hari ini ({dayjs().format('DD MMM YYYY')})</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 rounded-full bg-green-50 flex items-center justify-center text-green-600">
              <TrendingUp className="w-6 h-6" />
            </div>
          </div>
          <p className="text-sm font-medium text-gray-500">Pemasukan Hari Ini</p>
          <p className="text-2xl font-bold text-gray-900 mt-1">Rp {dailySummary?.totalIncome?.toLocaleString() || 0}</p>
        </div>

        <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 rounded-full bg-red-50 flex items-center justify-center text-red-600">
              <TrendingDown className="w-6 h-6" />
            </div>
          </div>
          <p className="text-sm font-medium text-gray-500">Pengeluaran Hari Ini</p>
          <p className="text-2xl font-bold text-gray-900 mt-1">Rp {dailySummary?.totalExpense?.toLocaleString() || 0}</p>
        </div>

        <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 rounded-full bg-primary-50 flex items-center justify-center text-primary-600">
              <Wallet className="w-6 h-6" />
            </div>
            {dailySummary?.status === 'CLOSED' && (
              <span className="px-2 py-1 bg-green-100 text-green-700 text-xs font-semibold rounded-md">Ditutup</span>
            )}
          </div>
          <p className="text-sm font-medium text-gray-500">Saldo Kas (Sistem)</p>
          <p className="text-2xl font-bold text-gray-900 mt-1">Rp {dailySummary?.currentSystemBalance?.toLocaleString() || 0}</p>
        </div>
      </div>

      {/* Advanced Omset Metrics for Roles with access */}
      {metrics && (
        <>
          <h3 className="text-lg font-bold text-gray-900 mt-8 mb-4 flex items-center">
            <BarChart3 className="w-5 h-5 mr-2 text-primary-600" />
            Laporan Omset & Pertumbuhan
          </h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[
              { label: 'Harian', data: metrics.daily },
              { label: 'Mingguan', data: metrics.weekly },
              { label: 'Bulanan', data: metrics.monthly },
              { label: 'Tahunan', data: metrics.yearly },
            ].map((m, idx) => {
              const isPositive = m.data.growth >= 0;
              return (
                <div key={idx} className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100 relative overflow-hidden group hover:border-primary-200 transition-colors">
                  <div className="absolute -right-4 -top-4 opacity-5 group-hover:opacity-10 transition-opacity">
                    <Activity className="w-24 h-24 text-primary-600" />
                  </div>
                  <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">Omset {m.label}</p>
                  <p className="text-xl font-bold text-gray-900 mb-2">Rp {m.data.omset.toLocaleString()}</p>
                  <div className={`inline-flex items-center text-xs font-bold px-2 py-1 rounded-full ${isPositive ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                    {isPositive ? <TrendingUp className="w-3 h-3 mr-1" /> : <TrendingDown className="w-3 h-3 mr-1" />}
                    {isPositive ? '+' : ''}{m.data.growth.toFixed(1)}%
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-8">
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
          <h3 className="text-lg font-bold text-gray-900 mb-4">Transaksi Terakhir</h3>
          {recentTransactions.length === 0 ? (
            <p className="text-gray-500 text-sm text-center py-4">Belum ada transaksi</p>
          ) : (
            <div className="space-y-4">
              {recentTransactions.map(tx => (
                <div key={tx.id} className="flex items-center justify-between p-3 hover:bg-gray-50 rounded-xl transition-colors border border-transparent hover:border-gray-100">
                  <div className="flex items-center gap-4">
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center ${tx.type === 'INCOME' ? 'bg-green-50 text-green-600' : 'bg-red-50 text-red-600'}`}>
                      {tx.type === 'INCOME' ? <TrendingUp className="w-5 h-5" /> : <TrendingDown className="w-5 h-5" />}
                    </div>
                    <div>
                      <p className="font-medium text-gray-900">{tx.category}</p>
                      <p className="text-xs text-gray-500">{dayjs(tx.date).format('HH:mm')} • {tx.user?.name} {tx.source === 'WHATSAPP' && '• WA'}</p>
                    </div>
                  </div>
                  <p className={`font-bold ${tx.type === 'INCOME' ? 'text-green-600' : 'text-red-600'}`}>
                    {tx.type === 'INCOME' ? '+' : '-'} Rp {tx.amount.toLocaleString()}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-bold text-gray-900">Peringatan Stok</h3>
            <div className="bg-orange-50 text-orange-600 px-3 py-1 rounded-full text-xs font-semibold flex items-center">
              <AlertCircle className="w-3 h-3 mr-1" />
              {lowStockProducts.length} Produk
            </div>
          </div>
          
          {lowStockProducts.length === 0 ? (
            <p className="text-gray-500 text-sm text-center py-4">Semua stok aman</p>
          ) : (
            <div className="space-y-3">
              {lowStockProducts.map(product => (
                <div key={product.id} className="flex items-center justify-between p-3 border border-orange-100 bg-orange-50/50 rounded-xl">
                  <div>
                    <p className="font-medium text-gray-900">{product.name}</p>
                    <p className="text-xs text-gray-500">Min. Alert: {product.minStockAlert}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-orange-600 font-bold text-lg">{product.stock}</p>
                    <p className="text-xs text-orange-600/70 uppercase tracking-wider font-semibold">Tersisa</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

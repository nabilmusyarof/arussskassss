import { useState, useEffect } from 'react';
import { useStockStore } from '../store/stockStore';
import { useAuthStore } from '../store/authStore';
import { Plus, Edit2, Trash2, Package } from 'lucide-react';

export default function Stock() {
  const { products, fetchProducts, createProduct, updateProduct, deleteProduct } = useStockStore();
  const { user } = useAuthStore();
  const canManage = ['OWNER', 'ADMIN'].includes(user?.role);

  const [showModal, setShowModal] = useState(false);
  const [formData, setFormData] = useState({ id: null, name: '', hpp: 0, price: 0, stock: 0, minStockAlert: 0 });

  useEffect(() => {
    fetchProducts();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (formData.id) {
      await updateProduct(formData.id, formData);
    } else {
      await createProduct(formData);
    }
    setShowModal(false);
    fetchProducts();
  };

  const handleEdit = (p) => {
    setFormData(p);
    setShowModal(true);
  };

  const handleDelete = async (id) => {
    if(confirm('Hapus produk ini?')) {
      await deleteProduct(id);
      fetchProducts();
    }
  };

  const openNew = () => {
    setFormData({ id: null, name: '', hpp: 0, price: 0, stock: 0, minStockAlert: 0 });
    setShowModal(true);
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Stok Barang</h2>
          <p className="text-gray-500 mt-1">Manajemen inventory produk</p>
        </div>
        {canManage && (
          <button onClick={openNew} className="bg-primary-600 hover:bg-primary-700 text-white px-4 py-2 rounded-xl text-sm font-medium transition-colors flex items-center shadow-sm">
            <Plus className="w-4 h-4 mr-2" />
            Tambah Produk
          </button>
        )}
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-100 text-gray-500 text-sm">
                <th className="p-4 font-medium">Nama Produk</th>
                <th className="p-4 font-medium text-right">Harga Modal (HPP)</th>
                <th className="p-4 font-medium text-right">Harga Jual</th>
                <th className="p-4 font-medium text-right">Stok Saat Ini</th>
                <th className="p-4 font-medium text-right">Min. Alert</th>
                {canManage && <th className="p-4 font-medium text-center">Aksi</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {products.length === 0 ? (
                <tr>
                  <td colSpan="6" className="p-8 text-center text-gray-500">
                    <Package className="w-12 h-12 mx-auto text-gray-300 mb-3" />
                    Belum ada produk. Tambahkan produk baru.
                  </td>
                </tr>
              ) : products.map(p => (
                <tr key={p.id} className="hover:bg-gray-50/50 transition-colors">
                  <td className="p-4">
                    <div className="font-medium text-gray-900">{p.name}</div>
                  </td>
                  <td className="p-4 text-right text-gray-500">
                    Rp {p.hpp?.toLocaleString() || 0}
                  </td>
                  <td className="p-4 text-right font-medium text-green-600">
                    Rp {p.price?.toLocaleString() || 0}
                  </td>
                  <td className="p-4 text-right">
                    <span className={`font-bold ${p.stock <= p.minStockAlert ? 'text-red-600' : 'text-gray-900'}`}>
                      {p.stock}
                    </span>
                  </td>
                  <td className="p-4 text-right text-gray-500">{p.minStockAlert}</td>
                  {canManage && (
                    <td className="p-4 text-center">
                      <button onClick={() => handleEdit(p)} className="p-2 text-gray-400 hover:text-primary-600 transition-colors">
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button onClick={() => handleDelete(p.id)} className="p-2 text-gray-400 hover:text-red-600 transition-colors">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl">
            <h3 className="text-xl font-bold text-gray-900 mb-6">{formData.id ? 'Edit Produk' : 'Tambah Produk'}</h3>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Nama Produk</label>
                <input type="text" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} className="w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:ring-2 focus:ring-primary-500 outline-none" required />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Harga Modal (HPP)</label>
                  <input type="number" value={formData.hpp} onChange={e => setFormData({...formData, hpp: e.target.value})} className="w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:ring-2 focus:ring-primary-500 outline-none" required />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Harga Jual</label>
                  <input type="number" value={formData.price} onChange={e => setFormData({...formData, price: e.target.value})} className="w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:ring-2 focus:ring-primary-500 outline-none" required />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Stok Saat Ini</label>
                  <input type="number" value={formData.stock} onChange={e => setFormData({...formData, stock: e.target.value})} className="w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:ring-2 focus:ring-primary-500 outline-none" required />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Minimal Alert</label>
                  <input type="number" value={formData.minStockAlert} onChange={e => setFormData({...formData, minStockAlert: e.target.value})} className="w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:ring-2 focus:ring-primary-500 outline-none" required />
                </div>
              </div>
              <div className="flex gap-3 mt-8">
                <button type="button" onClick={() => setShowModal(false)} className="flex-1 py-3 text-gray-600 font-medium bg-gray-100 hover:bg-gray-200 rounded-xl transition-colors">Batal</button>
                <button type="submit" className="flex-1 py-3 text-white font-medium bg-primary-600 hover:bg-primary-700 rounded-xl transition-colors shadow-lg shadow-primary-600/20">Simpan</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

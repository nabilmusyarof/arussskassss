import { create } from 'zustand';
import api from '../services/api';

export const useStockStore = create((set) => ({
  products: [],
  
  fetchProducts: async () => {
    try {
      const res = await api.get('/stock');
      set({ products: res.data.products });
    } catch (e) {
      console.error('Error fetching products');
    }
  },

  createProduct: async (data) => {
    await api.post('/stock', data);
  },

  updateProduct: async (id, data) => {
    await api.put(`/stock/${id}`, data);
  },

  deleteProduct: async (id) => {
    await api.delete(`/stock/${id}`);
  }
}));

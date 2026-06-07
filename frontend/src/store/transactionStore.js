import { create } from 'zustand';
import api from '../services/api';

export const useTransactionStore = create((set) => ({
  recentTransactions: [],
  dailySummary: {
    openingBalance: 0,
    totalIncome: 0,
    totalExpense: 0,
    currentSystemBalance: 0,
    status: 'OPEN'
  },
  
  fetchRecent: async () => {
    try {
      const res = await api.get('/transaction/recent');
      set({ recentTransactions: res.data.transactions });
    } catch (e) {
      console.error('Error fetching recent transactions');
    }
  },

  fetchDailySummary: async () => {
    try {
      const res = await api.get('/transaction/daily-summary');
      set({ dailySummary: res.data });
    } catch (e) {
      console.error('Error fetching daily summary');
    }
  },

  addTransaction: async (type, payload) => {
    const endpoint = type === 'INCOME' ? '/transaction/income' : '/transaction/expense';
    const res = await api.post(endpoint, payload);
    return res.data;
  },

  addBulkTransaction: async (payload) => {
    const res = await api.post('/transaction/income/bulk', payload);
    return res.data;
  },

  reconcile: async (physicalBalance) => {
    const res = await api.post('/transaction/reconcile', { physicalBalance });
    return res.data;
  },

  sendReceiptWa: async (phone, image, caption) => {
    const res = await api.post('/transaction/send-receipt-wa', { phone, image, caption });
    return res.data;
  }
}));

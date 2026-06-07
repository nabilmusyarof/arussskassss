import { useState, useEffect } from 'react';
import api from '../services/api';
import dayjs from 'dayjs';
import { FileText, TrendingUp, TrendingDown, DollarSign, Printer, Download, FileSpreadsheet } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import * as XLSX from 'xlsx';

export default function Report() {
  const [month, setMonth] = useState(dayjs().format('YYYY-MM'));
  const [data, setData] = useState(null);
  const [isLoading, setIsLoading] = useState(false);

  const fetchReport = async () => {
    setIsLoading(true);
    try {
      const res = await api.get(`/report/monthly?month=${month}`);
      setData(res.data);
    } catch (e) {
      console.error(e);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchReport();
  }, [month]);

  if (isLoading && !data) {
    return <div className="p-8 text-center text-gray-500">Memuat laporan...</div>;
  }

  // Prepare chart data
  const chartData = [];
  if (data) {
    // Group by day for daily trend
    const dailyData = {};
    data.transactions.forEach(t => {
      const day = dayjs(t.date).format('DD MMM');
      if (!dailyData[day]) dailyData[day] = { name: day, Pemasukan: 0, Pengeluaran: 0 };
      if (t.type === 'INCOME') dailyData[day].Pemasukan += t.amount;
      else dailyData[day].Pengeluaran += t.amount;
    });
    Object.values(dailyData).forEach(d => chartData.push(d));
  }

  const handlePrint = () => {
    window.print();
  };

  const exportPDF = () => {
    if (!data) return;
    const doc = new jsPDF();
    
    doc.setFontSize(16);
    doc.text('Laporan Arus Kas', 14, 20);
    doc.setFontSize(10);
    doc.text(`Periode: ${dayjs(month + '-01').format('MMMM YYYY')}`, 14, 26);
    
    // Summary
    doc.text(`Total Pemasukan: Rp ${data.totalIncome.toLocaleString()}`, 14, 34);
    doc.text(`Total Pengeluaran: Rp ${data.totalExpense.toLocaleString()}`, 14, 40);
    doc.text(`Laba Bersih: Rp ${data.netProfit.toLocaleString()}`, 14, 46);

    const tableColumn = ["Tanggal", "No. Ref", "Kategori", "Tipe", "Nominal (Rp)"];
    const tableRows = [];

    data.transactions.forEach(t => {
      const rowData = [
        dayjs(t.date).format('DD/MM/YYYY HH:mm'),
        t.receiptNumber || `TRX-${t.id}`,
        t.category,
        t.type,
        t.amount.toLocaleString()
      ];
      tableRows.push(rowData);
    });

    doc.autoTable({
      head: [tableColumn],
      body: tableRows,
      startY: 52,
      styles: { fontSize: 8 }
    });

    doc.save(`Laporan_ArusKass_${month}.pdf`);
  };

  const exportExcel = () => {
    if (!data) return;
    const exportData = data.transactions.map(t => ({
      'Tanggal': dayjs(t.date).format('DD/MM/YYYY HH:mm'),
      'No Referensi': t.receiptNumber || `TRX-${t.id}`,
      'Kategori': t.category,
      'Tipe Transaksi': t.type,
      'Nominal (Rp)': t.amount,
      'Catatan': t.note || ''
    }));

    const worksheet = XLSX.utils.json_to_sheet(exportData);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Transaksi");
    XLSX.utils.sheet_add_aoa(worksheet, [["Laporan Arus Kas " + month]], { origin: "A1" });
    
    XLSX.writeFile(workbook, `Laporan_ArusKass_${month}.xlsx`);
  };

  return (
    <div className="space-y-6 print:space-y-4">
      <div className="flex flex-col md:flex-row md:justify-between md:items-center gap-4 print:mb-8">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Laporan Arus Kas</h2>
          <p className="text-gray-500 mt-1">Periode: {dayjs(month + '-01').format('MMMM YYYY')}</p>
        </div>
        <div className="flex items-center gap-3 print:hidden">
          <div className="bg-white p-2 rounded-xl shadow-sm border border-gray-100 inline-flex items-center">
            <input
              type="month"
              value={month}
              onChange={e => setMonth(e.target.value)}
              className="px-4 py-2 bg-transparent outline-none font-medium text-gray-700"
            />
          </div>
          <div className="flex bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
            <button 
              onClick={exportExcel}
              className="px-4 py-2 hover:bg-gray-50 text-green-700 font-medium text-sm border-r border-gray-100 flex items-center transition-colors"
              title="Export ke Excel"
            >
              <FileSpreadsheet className="w-4 h-4 mr-2" /> Excel
            </button>
            <button 
              onClick={exportPDF}
              className="px-4 py-2 hover:bg-gray-50 text-red-600 font-medium text-sm border-r border-gray-100 flex items-center transition-colors"
              title="Export ke PDF"
            >
              <Download className="w-4 h-4 mr-2" /> PDF
            </button>
            <button 
              onClick={handlePrint}
              className="px-4 py-2 bg-primary-50 hover:bg-primary-100 text-primary-700 font-medium text-sm transition-colors flex items-center"
              title="Cetak Laporan"
            >
              <Printer className="w-4 h-4 mr-2" /> Cetak
            </button>
          </div>
        </div>
      </div>

      {data && (
        <>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6 print:grid-cols-4 print:gap-4">
            <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 print:shadow-none print:border-gray-300">
              <div className="flex items-center justify-between mb-4 print:mb-2">
                <div className="w-12 h-12 rounded-full bg-green-50 flex items-center justify-center text-green-600 print:w-8 print:h-8">
                  <TrendingUp className="w-6 h-6 print:w-4 print:h-4" />
                </div>
              </div>
              <p className="text-sm font-medium text-gray-500">Total Penjualan</p>
              <p className="text-2xl font-bold text-green-600 mt-1 print:text-xl">Rp {data.totalIncome.toLocaleString()}</p>
            </div>

            <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 print:shadow-none print:border-gray-300">
              <div className="flex items-center justify-between mb-4 print:mb-2">
                <div className="w-12 h-12 rounded-full bg-orange-50 flex items-center justify-center text-orange-600 print:w-8 print:h-8">
                  <FileText className="w-6 h-6 print:w-4 print:h-4" />
                </div>
              </div>
              <p className="text-sm font-medium text-gray-500">Total HPP (Modal)</p>
              <p className="text-2xl font-bold text-orange-600 mt-1 print:text-xl">Rp {data.totalHpp?.toLocaleString() || 0}</p>
            </div>

            <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 print:shadow-none print:border-gray-300">
              <div className="flex items-center justify-between mb-4 print:mb-2">
                <div className={`w-12 h-12 rounded-full flex items-center justify-center print:w-8 print:h-8 ${(data.grossProfit || 0) >= 0 ? 'bg-primary-50 text-primary-600' : 'bg-red-50 text-red-600'}`}>
                  <DollarSign className="w-6 h-6 print:w-4 print:h-4" />
                </div>
              </div>
              <p className="text-sm font-medium text-gray-500">Laba Kotor (Penjualan)</p>
              <p className={`text-2xl font-bold mt-1 print:text-xl ${(data.grossProfit || 0) >= 0 ? 'text-primary-700' : 'text-red-600'}`}>
                Rp {(data.grossProfit || 0).toLocaleString()}
              </p>
            </div>

            <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 print:shadow-none print:border-gray-300">
              <div className="flex items-center justify-between mb-4 print:mb-2">
                <div className="w-12 h-12 rounded-full bg-red-50 flex items-center justify-center text-red-600 print:w-8 print:h-8">
                  <TrendingDown className="w-6 h-6 print:w-4 print:h-4" />
                </div>
              </div>
              <p className="text-sm font-medium text-gray-500">Pengeluaran Kas</p>
              <p className="text-2xl font-bold text-red-600 mt-1 print:text-xl">Rp {data.totalExpense.toLocaleString()}</p>
            </div>
          </div>

          <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 mt-6 print:shadow-none print:border-gray-300 print:break-inside-avoid">
            <h3 className="text-lg font-bold text-gray-900 mb-6">Grafik Arus Kas Harian</h3>
            <div className="h-72 w-full">
              {chartData.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                    <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#64748b' }} />
                    <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#64748b' }} tickFormatter={(val) => `Rp ${val/1000}k`} />
                    <Tooltip cursor={{fill: '#f8fafc'}} formatter={(value) => `Rp ${value.toLocaleString()}`} />
                    <Legend iconType="circle" />
                    <Bar dataKey="Pemasukan" fill="#10b981" radius={[4, 4, 0, 0]} maxBarSize={40} />
                    <Bar dataKey="Pengeluaran" fill="#ef4444" radius={[4, 4, 0, 0]} maxBarSize={40} />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-full flex items-center justify-center text-gray-400 text-sm">
                  Belum ada data transaksi bulan ini
                </div>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-6 print:break-inside-avoid">
            <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 print:shadow-none print:border-gray-300">
              <h3 className="text-lg font-bold text-gray-900 mb-6 flex items-center border-b border-gray-50 pb-4">
                <TrendingUp className="w-5 h-5 mr-2 text-green-500" /> Rincian Pemasukan
              </h3>
              {Object.keys(data.incomeByCategory).length === 0 ? (
                <p className="text-gray-400 text-sm italic">Belum ada data</p>
              ) : (
                <div className="space-y-4">
                  {Object.entries(data.incomeByCategory).map(([cat, amount]) => (
                    <div key={cat} className="flex justify-between items-center">
                      <span className="text-gray-600 font-medium">{cat}</span>
                      <span className="text-green-600 font-bold">Rp {amount.toLocaleString()}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 print:shadow-none print:border-gray-300">
              <h3 className="text-lg font-bold text-gray-900 mb-6 flex items-center border-b border-gray-50 pb-4">
                <TrendingDown className="w-5 h-5 mr-2 text-red-500" /> Rincian Pengeluaran
              </h3>
              {Object.keys(data.expenseByCategory).length === 0 ? (
                <p className="text-gray-400 text-sm italic">Belum ada data</p>
              ) : (
                <div className="space-y-4">
                  {Object.entries(data.expenseByCategory).map(([cat, amount]) => (
                    <div key={cat} className="flex justify-between items-center">
                      <span className="text-gray-600 font-medium">{cat}</span>
                      <span className="text-red-600 font-bold">Rp {amount.toLocaleString()}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}

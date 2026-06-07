import { useState, useEffect } from 'react';
import { useTransactionStore } from '../store/transactionStore';
import { useStockStore } from '../store/stockStore';
import { useAuthStore } from '../store/authStore';
import { ShoppingBag, Printer, X, Trash2, Plus } from 'lucide-react';
import { clsx } from 'clsx';
import dayjs from 'dayjs';
import { toPng } from 'html-to-image';

export default function Kasir() {
  const [cart, setCart] = useState([]);
  const [note, setNote] = useState('');
  const [productId, setProductId] = useState('');
  const [qty, setQty] = useState(1);
  const [memberId, setMemberId] = useState('');
  const [members, setMembers] = useState([]);

  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  
  const [receiptData, setReceiptData] = useState(null);
  const [customerWa, setCustomerWa] = useState('');
  const { addBulkTransaction, fetchRecent, fetchDailySummary, dailySummary, sendReceiptWa } = useTransactionStore();

  const [isSendingWA, setIsSendingWA] = useState(false);

  const sendToWA = async () => {
    const phoneToUse = receiptData?.memberName ? receiptData.memberPhone : customerWa;
    if (!phoneToUse || !receiptData) return;
    setIsSendingWA(true);
    
    try {
      const receiptElement = document.getElementById('receipt-content');
      if (!receiptElement) throw new Error('Receipt element not found');

      // 1. Generate PNG of the receipt
      const imgData = await toPng(receiptElement, { pixelRatio: 2 });

      // 2. Format Caption
      const memberName = receiptData.memberName ? ` Kak ${receiptData.memberName}` : ' Kak';
      const text = `*BERKAH MAKMUR WICAKSANA*\nCreative Printing Art\nJl Piere Tendean 12 Purwodadi Grobogan Jawa Tengah\n\nHalo${memberName}! Semoga harimu menyenangkan ✨\nBerikut adalah lampiran nota pembelian kamu. Terima kasih banyak sudah berbelanja di toko kami!\n\nJangan lupa kunjungi dan ikuti kami di:\n🌐 Web: https://esprint.store\n📸 IG Toko: https://www.instagram.com/eligible_store/\n🎵 TikTok: https://www.tiktok.com/@pwd_creative_bussiness\n💐 Buket: https://www.instagram.com/gift.florist4/\n💌 Katalog Undangan: https://www.instagram.com/undangan_pwdd/\n\nDitunggu kedatangannya kembali! 🥰`;

      // 3. Send via Backend Bot
      const waNumber = phoneToUse.startsWith('0') ? `62${phoneToUse.substring(1)}` : `62${phoneToUse}`;
      await sendReceiptWa(waNumber, imgData, text);

      alert('✅ Nota berhasil dikirim ke WhatsApp pelanggan melalui Bot!');
      setCustomerWa('');
    } catch (err) {
      console.error('Failed to send receipt:', err);
      const serverError = err.response?.data?.error || err.response?.data || '';
      alert(`Gagal mengirim nota via WA.\nError: ${err.message}\nDetail: ${typeof serverError === 'object' ? JSON.stringify(serverError) : serverError}\n\nPastikan Bot WA sudah terkoneksi di menu WhatsApp.`);
    } finally {
      setIsSendingWA(false);
    }
  };

  const { products, fetchProducts } = useStockStore();
  const { user } = useAuthStore();

  useEffect(() => {
    fetchDailySummary();
    fetchProducts();
    
    const fetchMembers = async () => {
      try {
        const { default: api } = await import('../services/api');
        const res = await api.get('/members');
        setMembers(res.data);
      } catch (err) {
        console.error('Failed to fetch members', err);
      }
    };
    fetchMembers();
  }, []);

  useEffect(() => {
    if (memberId) {
      const member = members.find(m => m.id === parseInt(memberId));
      if (member && member.phone) {
        let phoneStr = member.phone.replace(/\D/g, '');
        if (phoneStr.startsWith('62')) phoneStr = phoneStr.substring(2);
        if (phoneStr.startsWith('0')) phoneStr = phoneStr.substring(1);
        setCustomerWa(phoneStr);
      } else {
        setCustomerWa('');
      }
    } else {
      setCustomerWa('');
    }
  }, [memberId, members]);

  const addToCart = () => {
    if (!productId || qty < 1) return;
    
    const product = products.find(p => p.id === parseInt(productId));
    if (!product) return;

    // Check if enough stock
    const currentInCart = cart.find(item => item.productId === product.id)?.qty || 0;
    if (product.stock < currentInCart + parseInt(qty)) {
      setErrorMsg(`Stok ${product.name} tidak mencukupi. Sisa stok: ${product.stock}`);
      return;
    }

    const existingItemIndex = cart.findIndex(item => item.productId === product.id);
    const newCart = [...cart];

    if (existingItemIndex > -1) {
      newCart[existingItemIndex].qty += parseInt(qty);
      newCart[existingItemIndex].amount = newCart[existingItemIndex].qty * product.price;
    } else {
      newCart.push({
        id: new Date().getTime(),
        productId: product.id,
        name: product.name,
        price: product.price || 0,
        qty: parseInt(qty),
        amount: (product.price || 0) * parseInt(qty)
      });
    }

    setCart(newCart);
    setProductId('');
    setQty(1);
    setErrorMsg('');
  };

  const removeFromCart = (index) => {
    const newCart = [...cart];
    newCart.splice(index, 1);
    setCart(newCart);
  };

  const subtotal = cart.reduce((sum, item) => sum + item.amount, 0);
  
  let discountPercent = 0;
  if (memberId) {
    const member = members.find(m => m.id === parseInt(memberId));
    if (member) discountPercent = member.discount || 0;
  }
  
  const discountAmount = subtotal * discountPercent / 100;
  const finalAmount = subtotal - discountAmount;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (cart.length === 0) {
      setErrorMsg('Keranjang kosong. Tambahkan produk terlebih dahulu.');
      return;
    }

    setIsLoading(true);
    setErrorMsg('');

    try {
      const payload = {
        memberId: memberId ? parseInt(memberId) : undefined,
        discount: discountPercent,
        note,
        items: cart.map(item => ({
          productId: item.productId,
          qty: item.qty,
          amount: item.amount - (item.amount * discountPercent / 100),
          category: `Penjualan: ${item.name}`
        }))
      };

      const res = await addBulkTransaction(payload);
      
      setReceiptData({
        receiptNumber: res.receiptNumber,
        date: new Date(),
        cashierName: user?.name || 'Kasir',
        isSales: true,
        discountApplied: discountPercent,
        discountAmount: discountAmount,
        subtotal: subtotal,
        finalAmount: finalAmount,
        items: cart.map(item => ({ ...item })),
        memberName: memberId ? members.find(m => m.id === parseInt(memberId))?.name : null,
        memberPhone: customerWa
      });

      // Reset Form
      setCart([]);
      setNote('');
      setProductId('');
      setQty(1);
      setMemberId('');
      setCustomerWa('');
      
      fetchRecent();
      fetchDailySummary();
      fetchProducts();
    } catch (err) {
      setErrorMsg(err.response?.data?.error || err.message || 'Terjadi kesalahan');
    } finally {
      setIsLoading(false);
    }
  };

  const printReceipt = () => {
    window.print();
  };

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
          <div className="text-primary-600 font-bold text-xl tracking-widest animate-bounce">IT</div>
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
    <>
      <div className="max-w-4xl mx-auto space-y-6 print:hidden">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Menu Kasir (POS)</h2>
          <p className="text-gray-500 mt-1">Sistem Point of Sale untuk mencatat penjualan produk</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
              <div className="bg-primary-50 text-primary-700 py-4 px-6 font-semibold flex items-center border-b border-primary-100">
                <ShoppingBag className="w-5 h-5 mr-2" />
                Pilih Produk
              </div>
              <div className="p-6">
                {errorMsg && (
                  <div className="bg-red-50 text-red-600 p-4 rounded-xl text-sm mb-6 border border-red-100">
                    {errorMsg}
                  </div>
                )}
                <div className="flex flex-col md:flex-row gap-4 items-end">
                  <div className="flex-1 w-full">
                    <label className="block text-sm font-medium text-gray-700 mb-1.5">Produk</label>
                    <select
                      value={productId}
                      onChange={(e) => setProductId(e.target.value)}
                      className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-primary-500 outline-none bg-white transition-all"
                    >
                      <option value="">-- Pilih Produk --</option>
                      {products.map(p => (
                        <option key={p.id} value={p.id} disabled={p.stock <= 0}>
                          {p.name} - Rp {(p.price || 0).toLocaleString()} (Stok: {p.stock}) {p.stock <= 0 && '- HABIS'}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="w-full md:w-32">
                    <label className="block text-sm font-medium text-gray-700 mb-1.5">Qty</label>
                    <input
                      type="number"
                      min="1"
                      value={qty}
                      onChange={(e) => setQty(e.target.value)}
                      className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-primary-500 outline-none transition-all"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={addToCart}
                    disabled={!productId}
                    className="w-full md:w-auto bg-gray-900 hover:bg-gray-800 text-white font-medium py-3 px-6 rounded-xl transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
                  >
                    <Plus className="w-5 h-5" />
                    Tambah
                  </button>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
              <div className="py-4 px-6 font-semibold border-b border-gray-100">
                Keranjang Belanja
              </div>
              <div className="p-0">
                {cart.length === 0 ? (
                  <div className="p-8 text-center text-gray-500">
                    Keranjang masih kosong
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="bg-gray-50 text-gray-500 text-sm">
                          <th className="px-6 py-3 font-medium">Produk</th>
                          <th className="px-6 py-3 font-medium">Harga</th>
                          <th className="px-6 py-3 font-medium">Qty</th>
                          <th className="px-6 py-3 font-medium">Subtotal</th>
                          <th className="px-6 py-3 font-medium w-16">Aksi</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100">
                        {cart.map((item, idx) => (
                          <tr key={idx} className="hover:bg-gray-50/50 transition-colors">
                            <td className="px-6 py-4 font-medium">{item.name}</td>
                            <td className="px-6 py-4">Rp {item.price.toLocaleString()}</td>
                            <td className="px-6 py-4">{item.qty}</td>
                            <td className="px-6 py-4 font-medium text-gray-900">Rp {item.amount.toLocaleString()}</td>
                            <td className="px-6 py-4">
                              <button onClick={() => removeFromCart(idx)} className="p-2 text-red-500 hover:bg-red-50 rounded-lg transition-colors">
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="lg:col-span-1">
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden sticky top-6">
              <div className="py-4 px-6 font-semibold border-b border-gray-100">
                Ringkasan Penjualan
              </div>
              <form onSubmit={handleSubmit} className="p-6 space-y-5">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">Pelanggan Member</label>
                  <select
                    value={memberId}
                    onChange={(e) => setMemberId(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-primary-500 outline-none bg-white transition-all"
                  >
                    <option value="">-- Umum (Tanpa Diskon) --</option>
                    {members.map(m => (
                      <option key={m.id} value={m.id}>
                        {m.name} (Diskon {m.discount}%)
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">Keterangan (Opsional)</label>
                  <textarea
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-primary-500 outline-none transition-all resize-none h-20"
                    placeholder="Catatan..."
                  />
                </div>

                <div className="border-t border-gray-100 pt-4 space-y-3">
                  <div className="flex justify-between text-gray-600">
                    <span>Subtotal</span>
                    <span>Rp {subtotal.toLocaleString()}</span>
                  </div>
                  {discountPercent > 0 && (
                    <div className="flex justify-between text-green-600 font-medium">
                      <span>Diskon ({discountPercent}%)</span>
                      <span>- Rp {discountAmount.toLocaleString()}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-xl font-bold text-gray-900 pt-2 border-t border-gray-100">
                    <span>Total Bayar</span>
                    <span>Rp {finalAmount.toLocaleString()}</span>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isLoading || cart.length === 0}
                  className="w-full bg-primary-600 hover:bg-primary-700 text-white font-medium py-4 rounded-xl transition-colors mt-4 shadow-lg shadow-primary-600/20 disabled:opacity-70 flex justify-center items-center text-lg"
                >
                  {isLoading ? (
                    <div className="w-6 h-6 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  ) : (
                    'Selesaikan Penjualan'
                  )}
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>

      {/* RECEIPT MODAL */}
      {receiptData && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 print:hidden">
          <div className="bg-white rounded-2xl w-full max-w-sm overflow-hidden shadow-2xl animate-in fade-in zoom-in duration-200">
            <div className="bg-green-50 text-green-700 p-4 text-center font-bold border-b border-green-100 flex items-center justify-between">
              <span>Transaksi Berhasil!</span>
              <button onClick={() => setReceiptData(null)} className="text-green-600 hover:text-green-800">
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <div id="receipt-content" className="p-6 bg-gray-50 border-b border-gray-100 font-mono text-sm">
              <div className="text-center mb-4">
                <h3 className="font-bold text-lg text-gray-900">BERKAH MAKMUR WICAKSANA</h3>
                <p className="text-gray-700 text-xs font-semibold italic mb-1">Creative Printing Art</p>
                <p className="text-gray-500 text-xs">Jl Piere Tendean 12 Purwodadi Grobogan Jawa Tengah</p>
              </div>
              <div className="border-t border-b border-dashed border-gray-300 py-3 mb-3 space-y-1">
                <div className="flex justify-between"><span>No:</span> <span>{receiptData.receiptNumber}</span></div>
                <div className="flex justify-between"><span>Tgl:</span> <span>{dayjs(receiptData.date).format('DD/MM/YYYY HH:mm')}</span></div>
                <div className="flex justify-between"><span>Kasir:</span> <span>{receiptData.cashierName}</span></div>
              </div>
              
              <div className="mb-3 space-y-3">
                {receiptData.items.map((item, idx) => (
                  <div key={idx} className="space-y-1">
                    <div className="flex justify-between font-bold">
                      <span>{item.name}</span>
                      <span>Rp {item.amount.toLocaleString()}</span>
                    </div>
                    <div className="text-gray-500 text-xs">
                      {item.qty}x @ Rp {item.price.toLocaleString()}
                    </div>
                  </div>
                ))}
                
                {receiptData.discountApplied > 0 && (
                  <div className="flex justify-between text-green-600 text-sm pt-2 border-t border-dashed border-gray-200 mt-2">
                    <span>Diskon Member ({receiptData.discountApplied}%)</span>
                    <span>- Rp {receiptData.discountAmount.toLocaleString()}</span>
                  </div>
                )}
              </div>
              
              <div className="border-t border-dashed border-gray-300 pt-3">
                <div className="flex justify-between text-base font-bold">
                  <span>TOTAL</span>
                  <span>Rp {receiptData.finalAmount.toLocaleString()}</span>
                </div>
              </div>
              
              <div className="text-center mt-6 text-xs text-gray-500">
                Terima Kasih Atas Kunjungan Anda!
              </div>
            </div>

            {/* WA SECTION */}
            <div className="px-6 py-4 bg-white border-b border-gray-100 space-y-3">
              <label className="block text-xs font-bold text-gray-700 uppercase tracking-wide">Kirim e-Nota ke WA</label>
              <div className="flex gap-2">
                {receiptData.memberName ? (
                  <div className="flex-1 bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-sm text-gray-600 flex items-center">
                    Kirim ke nomor member ({receiptData.memberPhone ? `0${receiptData.memberPhone}` : 'Tidak ada nomor'})
                  </div>
                ) : (
                  <div className="relative flex-1">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                      <span className="text-gray-500 font-medium">+62</span>
                    </div>
                    <input
                      type="text"
                      value={customerWa}
                      onChange={(e) => {
                        let val = e.target.value.replace(/\D/g, '');
                        if (val.startsWith('62')) val = val.substring(2);
                        if (val.startsWith('0')) val = val.substring(1);
                        setCustomerWa(val);
                      }}
                      className="w-full pl-10 pr-3 py-2.5 rounded-xl border border-gray-200 focus:ring-2 focus:ring-green-500 outline-none text-sm font-medium"
                      placeholder="8123456..."
                    />
                  </div>
                )}
                <button 
                  onClick={sendToWA}
                  disabled={!(receiptData.memberName ? receiptData.memberPhone : customerWa) || isSendingWA}
                  className="bg-[#25D366] hover:bg-[#20bd5a] disabled:bg-gray-300 text-white px-4 py-2.5 rounded-xl font-medium transition-colors text-sm flex items-center"
                >
                  {isSendingWA ? (
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  ) : (
                    'Kirim'
                  )}
                </button>
              </div>
            </div>

            <div className="p-4 grid grid-cols-2 gap-3 bg-gray-50">
              <button onClick={() => setReceiptData(null)} className="py-2.5 bg-white border border-gray-200 hover:bg-gray-50 text-gray-700 font-medium rounded-xl transition-colors">
                Tutup
              </button>
              <button onClick={printReceipt} className="py-2.5 bg-primary-600 hover:bg-primary-700 text-white font-medium rounded-xl flex items-center justify-center transition-colors">
                <Printer className="w-4 h-4 mr-2" /> Cetak PDF
              </button>
            </div>
          </div>
        </div>
      )}

      {/* PRINT ONLY RECEIPT */}
      {receiptData && (
        <div className="hidden print:block w-[80mm] mx-auto bg-white text-black font-mono text-xs">
          <div className="text-center mb-4">
            <h1 className="font-bold text-lg mb-0">BERKAH MAKMUR WICAKSANA</h1>
            <p className="font-semibold italic mb-1">Creative Printing Art</p>
            <p>Jl Piere Tendean 12 Purwodadi Grobogan Jawa Tengah</p>
            <p>Telp: 08123456789</p>
          </div>
          
          <div className="border-t border-b border-dashed border-black py-2 mb-2">
            <div>No   : {receiptData.receiptNumber}</div>
            <div>Tgl  : {dayjs(receiptData.date).format('DD/MM/YYYY HH:mm')}</div>
            <div>Kasir: {receiptData.cashierName}</div>
          </div>
          
          <table className="w-full mb-2">
            <tbody>
              {receiptData.items.map((item, idx) => (
                <tr key={idx}>
                  <td colSpan="3" className="pb-1">
                    <div className="font-bold">{item.name}</div>
                    <div className="flex justify-between">
                      <span>{item.qty} x {item.price.toLocaleString()}</span>
                      <span>{item.amount.toLocaleString()}</span>
                    </div>
                  </td>
                </tr>
              ))}
              {receiptData.discountApplied > 0 && (
                <tr>
                  <td colSpan="2" className="pt-1 border-t border-dashed border-black">Diskon Member ({receiptData.discountApplied}%)</td>
                  <td className="text-right pt-1 border-t border-dashed border-black">- {receiptData.discountAmount.toLocaleString()}</td>
                </tr>
              )}
            </tbody>
          </table>
          
          <div className="border-t border-dashed border-black pt-2 flex justify-between font-bold text-sm">
            <span>TOTAL</span>
            <span>Rp {receiptData.finalAmount.toLocaleString()}</span>
          </div>
          
          <div className="text-center mt-8 pt-4">
            <p>Terima Kasih</p>
            <p>Barang yang sudah dibeli</p>
            <p>tidak dapat ditukar/dikembalikan</p>
          </div>
        </div>
      )}
    </>
  );
}

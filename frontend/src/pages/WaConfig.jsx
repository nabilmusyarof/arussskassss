import { useState, useEffect } from 'react';
import api from '../services/api';
import { Smartphone, CheckCircle, RefreshCw } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';

export default function WaConfig() {
  const [status, setStatus] = useState({ isConnected: false, qrCode: null });
  const [isLoading, setIsLoading] = useState(true);

  const fetchStatus = async () => {
    try {
      const res = await api.get('/wa/status');
      setStatus(res.data);
    } catch (e) {
      console.error(e);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchStatus();
    const interval = setInterval(fetchStatus, 5000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900">WhatsApp Bot</h2>
        <p className="text-gray-500 mt-1">Konfigurasi dan koneksi WhatsApp</p>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-8 text-center">
        <div className="w-16 h-16 bg-primary-50 text-primary-600 rounded-full flex items-center justify-center mx-auto mb-6">
          <Smartphone className="w-8 h-8" />
        </div>

        {isLoading ? (
          <p className="text-gray-500">Memeriksa status...</p>
        ) : status.isConnected ? (
          <div className="space-y-4">
            <div className="inline-flex items-center justify-center bg-green-50 text-green-700 px-6 py-3 rounded-full font-semibold border border-green-200">
              <CheckCircle className="w-5 h-5 mr-2" />
              WhatsApp Terhubung
            </div>
            <p className="text-gray-500 max-w-md mx-auto mt-4">
              Bot WhatsApp sudah aktif. Anda dapat mengirimkan perintah seperti <code className="bg-gray-100 px-2 py-1 rounded">#in</code>, <code className="bg-gray-100 px-2 py-1 rounded">#out</code>, <code className="bg-gray-100 px-2 py-1 rounded">#stok</code>, atau <code className="bg-gray-100 px-2 py-1 rounded">#laporan</code> langsung ke nomor ini.
            </p>
          </div>
        ) : status.qrCode ? (
          <div className="space-y-6">
            <div className="bg-orange-50 text-orange-700 p-4 rounded-xl inline-block mb-4 border border-orange-100">
              <p className="font-medium">WhatsApp Belum Terhubung</p>
              <p className="text-sm mt-1">Scan QR Code di bawah menggunakan aplikasi WhatsApp Anda (Linked Devices).</p>
            </div>
            <div className="bg-white p-4 rounded-xl inline-block shadow-sm border border-gray-100">
              <QRCodeSVG value={status.qrCode} size={256} />
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <p className="text-gray-500">Menyiapkan QR Code, harap tunggu...</p>
            <div className="flex justify-center">
              <RefreshCw className="w-6 h-6 animate-spin text-primary-600" />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

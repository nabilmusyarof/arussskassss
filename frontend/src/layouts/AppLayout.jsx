import { Outlet, Navigate, Link, useLocation } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';
import { LayoutDashboard, Receipt, Package, FileText, Smartphone, LogOut, Wallet, ShoppingBag, Users, UserCog } from 'lucide-react';
import { clsx } from 'clsx';

export default function AppLayout() {
  const { isAuthenticated, user, logout } = useAuthStore();
  const location = useLocation();

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  const navItems = [
    { name: 'Dashboard', path: '/', icon: LayoutDashboard, roles: ['OWNER', 'ADMIN', 'CASHIER', 'INVESTOR'] },
    { name: 'Kasir', path: '/kasir', icon: ShoppingBag, roles: ['OWNER', 'ADMIN', 'CASHIER'] },
    { name: 'Catatan Harian', path: '/daily', icon: Receipt, roles: ['OWNER', 'ADMIN', 'CASHIER'] },
    { name: 'Tutup Buku', path: '/reconcile', icon: Wallet, roles: ['OWNER', 'ADMIN', 'CASHIER'] },
    { name: 'Stok Barang', path: '/stock', icon: Package, roles: ['OWNER', 'ADMIN', 'CASHIER'] },
    { name: 'Pelanggan', path: '/members', icon: Users, roles: ['OWNER', 'ADMIN', 'CASHIER', 'INVESTOR'] },
    { name: 'Pengguna', path: '/users', icon: UserCog, roles: ['OWNER', 'ADMIN'] },
    { name: 'Laporan', path: '/report', icon: FileText, roles: ['OWNER', 'ADMIN', 'INVESTOR'] },
    { name: 'WhatsApp', path: '/wa-config', icon: Smartphone, roles: ['OWNER', 'ADMIN'] },
  ];

  const allowedNavs = navItems.filter(item => item.roles.includes(user?.role));

  return (
    <div className="min-h-screen bg-[#f8fafc] flex">
      {/* Sidebar */}
      <aside className="w-64 bg-white border-r border-gray-100 flex flex-col shadow-sm z-10 hidden md:flex">
        <div className="h-16 flex items-center px-6 border-b border-gray-50">
          <h1 className="text-xl font-bold tracking-tight text-primary-900">ArusKass</h1>
        </div>
        
        <nav className="flex-1 px-4 py-6 space-y-1 overflow-y-auto">
          {allowedNavs.map((item) => {
            const Icon = item.icon;
            const isActive = location.pathname === item.path;
            
            return (
              <Link
                key={item.name}
                to={item.path}
                className={clsx(
                  'flex items-center px-3 py-2.5 text-sm font-medium rounded-lg transition-all duration-200 group',
                  isActive 
                    ? 'bg-primary-50 text-primary-700' 
                    : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                )}
              >
                <Icon className={clsx(
                  'mr-3 h-5 w-5 transition-colors',
                  isActive ? 'text-primary-600' : 'text-gray-400 group-hover:text-gray-500'
                )} />
                {item.name}
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-gray-50">
          <div className="flex items-center px-3 mb-4">
            <div className="w-8 h-8 rounded-full bg-primary-100 flex items-center justify-center text-primary-700 font-bold mr-3">
              {user?.name?.charAt(0).toUpperCase()}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-gray-900 truncate">{user?.name}</p>
              <p className="text-xs text-gray-500 truncate">{user?.role}</p>
            </div>
          </div>
          <button
            onClick={logout}
            className="flex items-center w-full px-3 py-2 text-sm font-medium text-red-600 rounded-lg hover:bg-red-50 transition-colors"
          >
            <LogOut className="mr-3 h-5 w-5" />
            Keluar
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-w-0 overflow-hidden pb-20 md:pb-0">
        <header className="h-16 bg-white/80 backdrop-blur-md border-b border-gray-100 flex items-center justify-between px-6 md:hidden sticky top-0 z-20">
          <h1 className="text-xl font-bold text-primary-900">ArusKass</h1>
          <button onClick={logout} className="p-2 text-gray-500 hover:text-red-600 transition-colors">
            <LogOut className="w-5 h-5" />
          </button>
        </header>
        
        <div className="flex-1 overflow-auto p-4 md:p-8">
          <div className="max-w-6xl mx-auto">
            <Outlet />
          </div>
        </div>
      </main>

      {/* Mobile Bottom Navigation */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 flex justify-around items-center h-16 z-30 pb-safe">
        {allowedNavs.map((item) => {
          const Icon = item.icon;
          const isActive = location.pathname === item.path;
          
          return (
            <Link
              key={item.name}
              to={item.path}
              className={clsx(
                'flex flex-col items-center justify-center w-full h-full space-y-1 transition-colors',
                isActive ? 'text-primary-600' : 'text-gray-500 hover:text-gray-900'
              )}
            >
              <Icon className="w-5 h-5" />
              <span className="text-[10px] font-medium leading-none">{item.name.split(' ')[0]}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}

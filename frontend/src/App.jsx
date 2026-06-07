import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { useEffect } from 'react';
import { useAuthStore } from './store/authStore';

// Layouts & Pages
import AppLayout from './layouts/AppLayout';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import DailyRecord from './pages/DailyRecord';
import Kasir from './pages/Kasir';
import Stock from './pages/Stock';
import Reconciliation from './pages/Reconciliation';
import Report from './pages/Report';
import WaConfig from './pages/WaConfig';
import Members from './pages/Members';
import Users from './pages/Users';

function App() {
  const { fetchProfile, isAuthenticated } = useAuthStore();

  useEffect(() => {
    if (isAuthenticated) {
      fetchProfile();
    }
  }, [isAuthenticated]);

  return (
    <Router>
      <Routes>
        <Route path="/login" element={<Login />} />
        
        <Route element={<AppLayout />}>
          <Route path="/" element={<Dashboard />} />
          <Route path="/daily" element={<DailyRecord />} />
          <Route path="/kasir" element={<Kasir />} />
          <Route path="/reconcile" element={<Reconciliation />} />
          <Route path="/stock" element={<Stock />} />
          <Route path="/report" element={<Report />} />
          <Route path="/wa-config" element={<WaConfig />} />
          <Route path="/members" element={<Members />} />
          <Route path="/users" element={<Users />} />
        </Route>
      </Routes>
    </Router>
  );
}

export default App;

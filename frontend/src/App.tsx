import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { ThemeProvider, createTheme } from '@mui/material/styles';
import CssBaseline from '@mui/material/CssBaseline';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

import { AuthProvider } from './contexts/AuthContext';
import ProtectedRoute from './components/common/ProtectedRoute';

// Pages
import HomePage from './pages/HomePage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';

// Customer Pages
import CustomerDashboard from './pages/customer/Dashboard';
import CreateShipment from './pages/customer/CreateShipment';
import TrackShipment from './pages/customer/TrackShipment';
import MyShipments from './pages/customer/MyShipments';

// Admin Pages
import AdminDashboard from './pages/admin/Dashboard';
import ShipmentsManagement from './pages/admin/ShipmentsManagement';
import ContainersManagement from './pages/admin/ContainersManagement';
import FleetManagement from './pages/admin/FleetManagement';
import FinancialDashboard from './pages/admin/FinancialDashboard';
import InventoryManagement from './pages/admin/InventoryManagement';
import ReportsPage from './pages/admin/ReportsPage';

const theme = createTheme({
  palette: {
    primary: {
      main: '#1976d2',
      light: '#42a5f5',
      dark: '#1565c0',
    },
    secondary: {
      main: '#dc004e',
      light: '#f50057',
      dark: '#c51162',
    },
    success: {
      main: '#4caf50',
    },
    warning: {
      main: '#ff9800',
    },
    error: {
      main: '#f44336',
    },
  },
  typography: {
    fontFamily: '"Roboto", "Helvetica", "Arial", sans-serif',
    h1: {
      fontSize: '2.5rem',
      fontWeight: 500,
    },
    h2: {
      fontSize: '2rem',
      fontWeight: 500,
    },
    h3: {
      fontSize: '1.75rem',
      fontWeight: 500,
    },
  },
  shape: {
    borderRadius: 8,
  },
});

function App() {
  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <Router>
        <AuthProvider>
          <Routes>
            {/* Public Routes */}
            <Route path="/" element={<HomePage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/track/:orderId?" element={<TrackShipment />} />
            
            {/* Customer Routes */}
            <Route element={<ProtectedRoute allowedRoles={['Customer', 'Admin']} />}>
              <Route path="/customer" element={<CustomerDashboard />} />
              <Route path="/customer/create-shipment" element={<CreateShipment />} />
              <Route path="/customer/my-shipments" element={<MyShipments />} />
            </Route>
            
            {/* Admin Routes */}
            <Route element={<ProtectedRoute allowedRoles={['Admin']} />}>
              <Route path="/admin" element={<AdminDashboard />} />
              <Route path="/admin/shipments" element={<ShipmentsManagement />} />
              <Route path="/admin/containers" element={<ContainersManagement />} />
              <Route path="/admin/fleet" element={<FleetManagement />} />
              <Route path="/admin/financial" element={<FinancialDashboard />} />
              <Route path="/admin/inventory" element={<InventoryManagement />} />
              <Route path="/admin/reports" element={<ReportsPage />} />
            </Route>
            
            {/* Redirect unknown routes */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
          
          <ToastContainer
            position="bottom-right"
            autoClose={3000}
            hideProgressBar={false}
            newestOnTop
            closeOnClick
            rtl={false}
            pauseOnFocusLoss
            draggable
            pauseOnHover
            theme="light"
          />
        </AuthProvider>
      </Router>
    </ThemeProvider>
  );
}

export default App;

import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import Layout from './components/Layout';

// Pages
import Login from './pages/Login';
import ChangePassword from './pages/ChangePassword';
import MyTickets from './pages/MyTickets';
import NewTickets from './pages/NewTickets';
import TicketCreate from './pages/TicketCreate';
import TicketDetail from './pages/TicketDetail';
import Reports from './pages/Reports';
import UsersManagement from './pages/UsersManagement';

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* Public Route */}
          <Route path="/login" element={<Login />} />

          {/* Mandatory First-Access Password Change (No sidebar layout) */}
          <Route path="/change-password" element={<ChangePassword />} />

          {/* Protected Routes with Sidebar & Topbar Layout */}
          <Route element={<ProtectedRoute />}>
            <Route element={<Layout />}>
              <Route path="/" element={<Navigate to="/tickets" replace />} />
              <Route path="/tickets" element={<MyTickets />} />
              <Route path="/tickets/create" element={<TicketCreate />} />
              <Route path="/tickets/:id" element={<TicketDetail />} />

              {/* Technician and Admin Only */}
              <Route element={<ProtectedRoute allowedRoles={['admin', 'tecnico']} />}>
                <Route path="/tickets/new-queue" element={<NewTickets />} />
              </Route>

              {/* Admin Only */}
              <Route element={<ProtectedRoute allowedRoles={['admin']} />}>
                <Route path="/reports" element={<Reports />} />
                <Route path="/users" element={<UsersManagement />} />
              </Route>
            </Route>
          </Route>

          {/* Fallback */}
          <Route path="*" element={<Navigate to="/tickets" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import Navbar from './components/Navbar';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import EventsPage from './pages/EventsPage';
import MyBookingsPage from './pages/MyBookingsPage';

function ProtectedRoute({ children }) {
  const { isAuthenticated } = useAuth();
  return isAuthenticated ? children : <Navigate to="/login" replace />;
}

function AdminRoute({ children }) {
  const { isAuthenticated, isAdmin } = useAuth();
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  return isAdmin ? children : <Navigate to="/" replace />;
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <div className="min-h-screen bg-slate-50 text-slate-900">
          <Navbar />
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route
              path="/"
              element={
                <ProtectedRoute>
                  <div className="max-w-6xl mx-auto p-6">Events Dashboard (Next)</div>
                </ProtectedRoute>
              }
            />
            <Route
              path="/bookings"
              element={
                <ProtectedRoute>
                  <div className="max-w-6xl mx-auto p-6">My Bookings (Next)</div>
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin"
              element={
                <AdminRoute>
                  <div className="max-w-6xl mx-auto p-6">Admin Panel (Next)</div>
                </AdminRoute>
              }
            />
                         <Route
  path="/"
  element={
    <ProtectedRoute>
      <EventsPage />
    </ProtectedRoute>
  }
/>
<Route
  path="/bookings"
  element={
    <ProtectedRoute>
      <MyBookingsPage />
    </ProtectedRoute>
  }
/>
          </Routes>
        </div>
      </BrowserRouter>
    </AuthProvider>
  );
}
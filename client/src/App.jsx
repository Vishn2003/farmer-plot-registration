import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Navbar } from './components/Navbar';
import { ProtectedRoute } from './components/ProtectedRoute';
import { AuthProvider, useAuth } from './context/AuthContext';
import { AdminDashboard } from './pages/admin/AdminDashboard';
import { OfficerFarmers } from './pages/admin/OfficerFarmers';
import { Login } from './pages/Login';
import { OfficerDashboard } from './pages/officer/OfficerDashboard';
import { PlotDetails } from './pages/officer/PlotDetails';
import { PlotForm } from './pages/officer/PlotForm';

function AuthenticatedLayout({ children }) {
  return (
    <div className="app-shell">
      <Navbar />
      {children}
    </div>
  );
}

function HomeRedirect() {
  const { user, loading } = useAuth();
  if (loading) return null;
  if (!user) return <Navigate to="/login" replace />;
  return <Navigate to={user.role === 'admin' ? '/admin' : '/officer'} replace />;
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />

          <Route
            path="/officer"
            element={
              <ProtectedRoute allowedRole="field_officer">
                <AuthenticatedLayout>
                  <OfficerDashboard />
                </AuthenticatedLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/officer/register"
            element={
              <ProtectedRoute allowedRole="field_officer">
                <AuthenticatedLayout>
                  <PlotForm />
                </AuthenticatedLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/officer/plots/:id"
            element={
              <ProtectedRoute allowedRole="field_officer">
                <AuthenticatedLayout>
                  <PlotDetails />
                </AuthenticatedLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/officer/plots/:id/edit"
            element={
              <ProtectedRoute allowedRole="field_officer">
                <AuthenticatedLayout>
                  <PlotForm />
                </AuthenticatedLayout>
              </ProtectedRoute>
            }
          />

          <Route
            path="/admin"
            element={
              <ProtectedRoute allowedRole="admin">
                <AuthenticatedLayout>
                  <AdminDashboard />
                </AuthenticatedLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/officers/:id"
            element={
              <ProtectedRoute allowedRole="admin">
                <AuthenticatedLayout>
                  <OfficerFarmers />
                </AuthenticatedLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/plots/:id"
            element={
              <ProtectedRoute allowedRole="admin">
                <AuthenticatedLayout>
                  <PlotDetails isAdmin />
                </AuthenticatedLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/plots/:id/edit"
            element={
              <ProtectedRoute allowedRole="admin">
                <AuthenticatedLayout>
                  <PlotForm isAdmin />
                </AuthenticatedLayout>
              </ProtectedRoute>
            }
          />

          <Route path="*" element={<HomeRedirect />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

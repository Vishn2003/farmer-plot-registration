import { LogOut, MapPin, PlusCircle, Shield, Sprout } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate('/login');
  }

  const homePath = user?.role === 'admin' ? '/admin' : '/officer';

  return (
    <header className="navbar">
      <Link to={homePath} className="brand" style={{ textDecoration: 'none' }}>
        <span className="brand-icon">
          <Sprout size={18} />
        </span>
        <span>AgriPlot Registry</span>
      </Link>

      <nav className="nav-links">
        {user?.role === 'field_officer' && (
          <>
            <Link to="/officer" className="btn btn-secondary btn-sm">
              <MapPin size={15} /> My Plots
            </Link>
            <Link to="/officer/register" className="btn btn-primary btn-sm">
              <PlusCircle size={15} /> Register Plot
            </Link>
          </>
        )}

        {user?.role === 'admin' && (
          <Link to="/admin" className="btn btn-secondary btn-sm">
            <Shield size={15} /> Admin Console
          </Link>
        )}

        <div className="nav-user">
          <span className="badge badge-green">
            {user?.role === 'admin' ? 'Admin' : 'Field Officer'}
          </span>
          <strong>{user?.name}</strong>
          <button type="button" onClick={handleLogout} className="btn btn-secondary btn-sm">
            <LogOut size={14} /> Logout
          </button>
        </div>
      </nav>
    </header>
  );
}

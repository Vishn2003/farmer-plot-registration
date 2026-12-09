import { Lock, Mail, Sprout } from 'lucide-react';
import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { getApiError } from '../api/client';
import { useAuth } from '../context/AuthContext';

export function Login() {
  const { user, login } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (user) {
    return <Navigate to={user.role === 'admin' ? '/admin' : '/officer'} replace />;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const loggedIn = await login(email, password);
      navigate(loggedIn.role === 'admin' ? '/admin' : '/officer');
    } catch (err) {
      setError(getApiError(err, 'Login failed'));
    } finally {
      setSubmitting(false);
    }
  }

  function fillDemo(role) {
    if (role === 'admin') {
      setEmail('admin@farmerplot.local');
      setPassword('Admin@123');
    } else {
      setEmail('officer@farmerplot.local');
      setPassword('Officer@123');
    }
  }

  return (
    <div className="login-wrapper">
      <div className="card login-card">
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', marginBottom: '0.75rem' }}>
          <span className="brand-icon">
            <Sprout size={18} />
          </span>
          <div>
            <h1 style={{ margin: 0, fontSize: '1.25rem' }}>AgriPlot Registry</h1>
            <p className="page-subtitle" style={{ margin: 0 }}>
              Admin & Field Officer Portal
            </p>
          </div>
        </div>

        {error && <div className="alert alert-error">{error}</div>}

        <form onSubmit={handleSubmit} style={{ display: 'grid', gap: '0.9rem' }}>
          <div className="field">
            <label htmlFor="email">
              <Mail size={14} style={{ verticalAlign: 'text-bottom', marginRight: 4 }} />
              Email Address
            </label>
            <input
              id="email"
              type="email"
              className="input"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@farmerplot.local"
              required
            />
          </div>

          <div className="field">
            <label htmlFor="password">
              <Lock size={14} style={{ verticalAlign: 'text-bottom', marginRight: 4 }} />
              Password
            </label>
            <input
              id="password"
              type="password"
              className="input"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter password"
              required
            />
          </div>

          <button type="submit" className="btn btn-primary" disabled={submitting}>
            {submitting ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        <div
          style={{
            marginTop: '1.25rem',
            paddingTop: '1rem',
            borderTop: '1px solid var(--border)',
          }}
        >
          <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '0.5rem' }}>
            Quick fill seeded demo accounts:
          </div>
          <div className="actions-row">
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => fillDemo('officer')}
            >
              Field Officer Demo
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => fillDemo('admin')}
            >
              Admin Demo
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

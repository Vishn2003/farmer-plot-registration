import {
  Eye,
  Pencil,
  PlusCircle,
  Search,
  Trash2,
  UserCheck,
  UserPlus,
  Users,
  UserX,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, getApiError } from '../../api/client';

const EMPTY_OFFICER_FORM = {
  name: '',
  email: '',
  phone: '',
  password: '',
};

export function AdminDashboard() {
  const [tab, setTab] = useState('officers');
  const [officers, setOfficers] = useState([]);
  const [plots, setPlots] = useState([]);
  const [search, setSearch] = useState('');
  const [selectedOfficerFilter, setSelectedOfficerFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingOfficer, setEditingOfficer] = useState(null);
  const [officerForm, setOfficerForm] = useState(EMPTY_OFFICER_FORM);
  const [savingOfficer, setSavingOfficer] = useState(false);

  async function loadData(officerFilter = selectedOfficerFilter, searchQuery = search) {
    setLoading(true);
    setError('');
    try {
      const [officersRes, plotsRes] = await Promise.all([
        api.get('/admin/officers'),
        api.get('/admin/plots', {
          params: {
            ...(officerFilter ? { officer_id: officerFilter } : {}),
            ...(searchQuery ? { search: searchQuery } : {}),
          },
        }),
      ]);
      setOfficers(officersRes.data.officers);
      setPlots(plotsRes.data.plots);
    } catch (err) {
      setError(getApiError(err, 'Failed to load admin data'));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  function openCreateModal() {
    setEditingOfficer(null);
    setOfficerForm(EMPTY_OFFICER_FORM);
    setModalOpen(true);
  }

  function openEditModal(officer) {
    setEditingOfficer(officer);
    setOfficerForm({
      name: officer.name,
      email: officer.email,
      phone: officer.phone || '',
      password: '',
    });
    setModalOpen(true);
  }

  async function handleSaveOfficer(e) {
    e.preventDefault();
    setSavingOfficer(true);
    setError('');

    try {
      if (editingOfficer) {
        const payload = {
          name: officerForm.name.trim(),
          email: officerForm.email.trim(),
          phone: officerForm.phone.trim(),
        };
        if (officerForm.password.trim()) {
          payload.password = officerForm.password;
        }
        await api.put(`/admin/officers/${editingOfficer.id}`, payload);
      } else {
        await api.post('/admin/officers', {
          name: officerForm.name.trim(),
          email: officerForm.email.trim(),
          phone: officerForm.phone.trim(),
          password: officerForm.password,
        });
      }
      setModalOpen(false);
      await loadData();
    } catch (err) {
      setError(getApiError(err, 'Failed to save field officer'));
    } finally {
      setSavingOfficer(false);
    }
  }

  async function handleToggleActive(officer) {
    try {
      await api.put(`/admin/officers/${officer.id}`, {
        is_active: !officer.is_active,
      });
      await loadData();
    } catch (err) {
      setError(getApiError(err, 'Failed to update officer status'));
    }
  }

  async function handleDeleteOfficer(officer) {
    const ok = window.confirm(`Delete field officer "${officer.name}"?`);
    if (!ok) return;
    try {
      await api.delete(`/admin/officers/${officer.id}`);
      await loadData();
    } catch (err) {
      setError(getApiError(err, 'Failed to delete field officer'));
    }
  }

  async function handleDeletePlot(plot) {
    const ok = window.confirm(`Delete plot "${plot.plot_title}" (${plot.survey_no})?`);
    if (!ok) return;
    try {
      await api.delete(`/admin/plots/${plot.id}`);
      await loadData();
    } catch (err) {
      setError(getApiError(err, 'Failed to delete plot'));
    }
  }

  const totalFarmers = officers.reduce((sum, o) => sum + o.farmer_count, 0);
  const totalPlots = officers.reduce((sum, o) => sum + o.plot_count, 0);

  return (
    <div className="container">
      <div className="page-header">
        <div>
          <h1 className="page-title">Admin Dashboard</h1>
          <p className="page-subtitle">
            Manage Field Officers, their assigned farmers, and all registered land plots.
          </p>
        </div>
        <button type="button" className="btn btn-primary" onClick={openCreateModal}>
          <UserPlus size={17} /> Add Field Officer
        </button>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-label">Field Officers</div>
          <div className="stat-value">{officers.length}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Assigned Farmers</div>
          <div className="stat-value">{totalFarmers}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Total Registered Plots</div>
          <div className="stat-value">{totalPlots}</div>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <div className="tabs">
        <button
          type="button"
          className={`tab-btn ${tab === 'officers' ? 'active' : ''}`}
          onClick={() => setTab('officers')}
        >
          Field Officers ({officers.length})
        </button>
        <button
          type="button"
          className={`tab-btn ${tab === 'plots' ? 'active' : ''}`}
          onClick={() => setTab('plots')}
        >
          All Registered Plots ({plots.length})
        </button>
      </div>

      {tab === 'officers' && (
        <div className="card">
          {loading ? (
            <p>Loading field officers...</p>
          ) : officers.length === 0 ? (
            <p style={{ color: 'var(--text-muted)' }}>No field officers created yet.</p>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Officer Name</th>
                    <th>Email</th>
                    <th>Phone</th>
                    <th>Status</th>
                    <th>Assigned Farmers</th>
                    <th>Plots</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {officers.map((officer) => (
                    <tr key={officer.id}>
                      <td>
                        <strong>{officer.name}</strong>
                      </td>
                      <td>{officer.email}</td>
                      <td>{officer.phone || '—'}</td>
                      <td>
                        <span className={`badge ${officer.is_active ? 'badge-green' : 'badge-red'}`}>
                          {officer.is_active ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td>{officer.farmer_count}</td>
                      <td>{officer.plot_count}</td>
                      <td>
                        <div className="actions-row">
                          <Link
                            to={`/admin/officers/${officer.id}`}
                            className="btn btn-primary btn-sm"
                          >
                            <Users size={14} /> Assigned Farmers
                          </Link>
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => openEditModal(officer)}
                          >
                            <Pencil size={14} /> Edit
                          </button>
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => handleToggleActive(officer)}
                          >
                            {officer.is_active ? <UserX size={14} /> : <UserCheck size={14} />}
                            {officer.is_active ? 'Deactivate' : 'Activate'}
                          </button>
                          <button
                            type="button"
                            className="btn btn-danger btn-sm"
                            onClick={() => handleDeleteOfficer(officer)}
                          >
                            <Trash2 size={14} /> Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {tab === 'plots' && (
        <div className="card">
          <form
            className="toolbar"
            onSubmit={(e) => {
              e.preventDefault();
              loadData(selectedOfficerFilter, search);
            }}
          >
            <div className="search-box">
              <Search size={16} className="search-icon" />
              <input
                type="text"
                className="input"
                placeholder="Search plot title, survey no, farmer name..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            <div className="actions-row">
              <select
                className="select"
                style={{ width: 'auto', minWidth: '200px' }}
                value={selectedOfficerFilter}
                onChange={(e) => {
                  const val = e.target.value;
                  setSelectedOfficerFilter(val);
                  loadData(val, search);
                }}
              >
                <option value="">All Field Officers</option>
                {officers.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.name}
                  </option>
                ))}
              </select>

              <button type="submit" className="btn btn-secondary btn-sm">
                Filter
              </button>
            </div>
          </form>

          {loading ? (
            <p>Loading plots...</p>
          ) : plots.length === 0 ? (
            <p style={{ color: 'var(--text-muted)' }}>No plots match the selected filter.</p>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Plot Title</th>
                    <th>Survey No.</th>
                    <th>Farmer</th>
                    <th>Field Officer</th>
                    <th>Area</th>
                    <th>Aadhaar</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {plots.map((plot) => (
                    <tr key={plot.id}>
                      <td>
                        <strong>{plot.plot_title}</strong>
                      </td>
                      <td>
                        <span className="badge badge-green">{plot.survey_no}</span>
                      </td>
                      <td>
                        {plot.farmer.name} ({plot.farmer.phone})
                      </td>
                      <td>{plot.field_officer.name}</td>
                      <td>{Number(plot.area_acres || 0).toFixed(3)} ac</td>
                      <td>{plot.farmer.aadhaar_masked}</td>
                      <td>
                        <div className="actions-row">
                          <Link
                            to={`/admin/plots/${plot.id}`}
                            className="btn btn-secondary btn-sm"
                          >
                            <Eye size={14} /> View Land
                          </Link>
                          <Link
                            to={`/admin/plots/${plot.id}/edit`}
                            className="btn btn-secondary btn-sm"
                          >
                            <Pencil size={14} /> Edit
                          </Link>
                          <button
                            type="button"
                            className="btn btn-danger btn-sm"
                            onClick={() => handleDeletePlot(plot)}
                          >
                            <Trash2 size={14} /> Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {modalOpen && (
        <div className="modal-backdrop" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h2 style={{ marginTop: 0 }}>
              {editingOfficer ? 'Edit Field Officer' : 'Create Field Officer'}
            </h2>

            <form onSubmit={handleSaveOfficer} style={{ display: 'grid', gap: '0.9rem' }}>
              <div className="field">
                <label htmlFor="officer_name">Full Name</label>
                <input
                  id="officer_name"
                  className="input"
                  value={officerForm.name}
                  onChange={(e) =>
                    setOfficerForm((p) => ({ ...p, name: e.target.value }))
                  }
                  required
                />
              </div>

              <div className="field">
                <label htmlFor="officer_email">Email</label>
                <input
                  id="officer_email"
                  type="email"
                  className="input"
                  value={officerForm.email}
                  onChange={(e) =>
                    setOfficerForm((p) => ({ ...p, email: e.target.value }))
                  }
                  required
                />
              </div>

              <div className="field">
                <label htmlFor="officer_phone">Phone (10 digits)</label>
                <input
                  id="officer_phone"
                  className="input"
                  value={officerForm.phone}
                  onChange={(e) =>
                    setOfficerForm((p) => ({ ...p, phone: e.target.value }))
                  }
                  pattern="[6-9][0-9]{9}"
                  maxLength={10}
                  required
                />
              </div>

              <div className="field">
                <label htmlFor="officer_password">
                  Password {editingOfficer ? '(leave blank to keep current)' : ''}
                </label>
                <input
                  id="officer_password"
                  type="password"
                  className="input"
                  value={officerForm.password}
                  onChange={(e) =>
                    setOfficerForm((p) => ({ ...p, password: e.target.value }))
                  }
                  minLength={6}
                  required={!editingOfficer}
                />
              </div>

              <div className="actions-row" style={{ justifyContent: 'flex-end', marginTop: '0.5rem' }}>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setModalOpen(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={savingOfficer}>
                  <PlusCircle size={15} /> {savingOfficer ? 'Saving...' : 'Save Officer'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

import { Eye, MapPin, Pencil, PlusCircle, Search, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, getApiError } from '../../api/client';

export function OfficerDashboard() {
  const [plots, setPlots] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  async function fetchPlots(query = '') {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/officer/plots', {
        params: query ? { search: query } : {},
      });
      setPlots(res.data.plots);
    } catch (err) {
      setError(getApiError(err, 'Failed to load registered plots'));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchPlots();
  }, []);

  async function handleDelete(plot) {
    const ok = window.confirm(
      `Delete plot "${plot.plot_title}" (Survey No: ${plot.survey_no}) for farmer ${plot.farmer.name}?`
    );
    if (!ok) return;

    try {
      await api.delete(`/officer/plots/${plot.id}`);
      setPlots((prev) => prev.filter((p) => p.id !== plot.id));
    } catch (err) {
      setError(getApiError(err, 'Failed to delete plot'));
    }
  }

  function handleSearchSubmit(e) {
    e.preventDefault();
    fetchPlots(search);
  }

  const uniqueFarmers = new Set(plots.map((p) => p.farmer.id)).size;

  return (
    <div className="container">
      <div className="page-header">
        <div>
          <h1 className="page-title">Field Officer Dashboard</h1>
          <p className="page-subtitle">
            Manage farmers and land plots you have registered.
          </p>
        </div>
        <Link to="/officer/register" className="btn btn-primary">
          <PlusCircle size={17} /> Register Farmer &amp; Plot
        </Link>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-label">Registered Plots</div>
          <div className="stat-value">{plots.length}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Registered Farmers</div>
          <div className="stat-value">{uniqueFarmers}</div>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <div className="card">
        <form className="toolbar" onSubmit={handleSearchSubmit}>
          <div className="search-box">
            <Search size={16} className="search-icon" />
            <input
              type="text"
              className="input"
              placeholder="Search plot title, survey no, farmer name, or phone..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div className="actions-row">
            <button type="submit" className="btn btn-secondary btn-sm">
              Search
            </button>
            {search && (
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => {
                  setSearch('');
                  fetchPlots('');
                }}
              >
                Reset
              </button>
            )}
          </div>
        </form>

        {loading ? (
          <p>Loading registered farmer plots...</p>
        ) : plots.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '2rem 1rem', color: 'var(--text-muted)' }}>
            <p>No farmer plots found yet.</p>
            <Link to="/officer/register" className="btn btn-primary btn-sm">
              <PlusCircle size={15} /> Register First Farmer Plot
            </Link>
          </div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Plot Title</th>
                  <th>Survey No.</th>
                  <th>Farmer Name</th>
                  <th>Phone</th>
                  <th>Aadhaar</th>
                  <th>Area &amp; Boundary</th>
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
                    <td>{plot.farmer.name}</td>
                    <td>{plot.farmer.phone}</td>
                    <td>{plot.farmer.aadhaar_masked}</td>
                    <td>
                      <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                        <MapPin size={13} style={{ verticalAlign: 'text-bottom', marginRight: 3 }} />
                        {Number(plot.area_acres || 0).toFixed(3)} ac ({plot.boundary_coords?.length || 0} pts)
                      </span>
                    </td>
                    <td>
                      <div className="actions-row">
                        <Link
                          to={`/officer/register?farmerId=${plot.farmer.id}`}
                          className="btn btn-primary btn-sm"
                          title={`Add another plot for ${plot.farmer.name}`}
                        >
                          <PlusCircle size={14} /> Add Plot
                        </Link>
                        <Link
                          to={`/officer/plots/${plot.id}`}
                          className="btn btn-secondary btn-sm"
                        >
                          <Eye size={14} /> View Land
                        </Link>
                        <Link
                          to={`/officer/plots/${plot.id}/edit`}
                          className="btn btn-secondary btn-sm"
                        >
                          <Pencil size={14} /> Edit
                        </Link>
                        <button
                          type="button"
                          onClick={() => handleDelete(plot)}
                          className="btn btn-danger btn-sm"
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
    </div>
  );
}

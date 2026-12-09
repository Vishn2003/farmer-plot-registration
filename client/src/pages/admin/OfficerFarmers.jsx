import { ArrowLeft, ArrowRightLeft, Eye, Pencil, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api, getApiError, resolveMediaUrl } from '../../api/client';

export function OfficerFarmers() {
  const { id } = useParams();
  const [officer, setOfficer] = useState(null);
  const [farmers, setFarmers] = useState([]);
  const [allOfficers, setAllOfficers] = useState([]);
  const [reassignTargets, setReassignTargets] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusMsg, setStatusMsg] = useState('');

  async function loadDetails() {
    setLoading(true);
    setError('');
    try {
      const [detailRes, officersRes] = await Promise.all([
        api.get(`/admin/officers/${id}/farmers`),
        api.get('/admin/officers'),
      ]);
      setOfficer(detailRes.data.officer);
      setFarmers(detailRes.data.farmers);
      setAllOfficers(
        officersRes.data.officers.filter((o) => o.id !== id && o.is_active)
      );
    } catch (err) {
      setError(getApiError(err, 'Failed to load assigned farmers'));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadDetails();
  }, [id]);

  async function handleReassign(farmerId) {
    const targetOfficerId = reassignTargets[farmerId];
    if (!targetOfficerId) return;

    setError('');
    setStatusMsg('');
    try {
      const res = await api.patch(`/admin/farmers/${farmerId}/reassign`, {
        field_officer_id: targetOfficerId,
      });
      setStatusMsg(res.data.message);
      await loadDetails();
    } catch (err) {
      setError(getApiError(err, 'Failed to reassign farmer'));
    }
  }

  async function handleDeletePlot(plotId, title) {
    if (!window.confirm(`Delete plot "${title}"?`)) return;
    try {
      await api.delete(`/admin/plots/${plotId}`);
      await loadDetails();
    } catch (err) {
      setError(getApiError(err, 'Failed to delete plot'));
    }
  }

  if (loading) {
    return (
      <div className="container">
        <div className="card">Loading assigned farmer details...</div>
      </div>
    );
  }

  return (
    <div className="container">
      <div className="page-header">
        <div>
          <h1 className="page-title">
            {officer ? `${officer.name} — Assigned Farmers` : 'Assigned Farmers'}
          </h1>
          {officer && (
            <p className="page-subtitle">
              {officer.email} • {officer.phone || 'No phone'} •{' '}
              <span className={`badge ${officer.is_active ? 'badge-green' : 'badge-red'}`}>
                {officer.is_active ? 'Active' : 'Inactive'}
              </span>
            </p>
          )}
        </div>
        <Link to="/admin" className="btn btn-secondary">
          <ArrowLeft size={16} /> Back to Admin Console
        </Link>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {statusMsg && <div className="alert alert-success">{statusMsg}</div>}

      {farmers.length === 0 ? (
        <div className="card" style={{ color: 'var(--text-muted)' }}>
          No farmers are currently assigned to this Field Officer.
        </div>
      ) : (
        <div style={{ display: 'grid', gap: '1rem' }}>
          {farmers.map((farmer) => (
            <div key={farmer.id} className="card">
              <div className="toolbar">
                <div>
                  <h2 style={{ margin: 0, fontSize: '1.1rem' }}>{farmer.name}</h2>
                  <div style={{ fontSize: '0.88rem', color: 'var(--text-muted)' }}>
                    Phone: {farmer.phone} • Aadhaar: {farmer.aadhaar_masked}
                  </div>
                </div>

                <div className="actions-row">
                  <img
                    src={resolveMediaUrl(farmer.signature_url)}
                    alt={`${farmer.name} signature`}
                    className="sig-preview"
                    style={{ maxHeight: '54px', maxWidth: '140px' }}
                  />

                  {allOfficers.length > 0 && (
                    <div className="actions-row">
                      <select
                        className="select"
                        style={{ width: 'auto', minWidth: '180px' }}
                        value={reassignTargets[farmer.id] || ''}
                        onChange={(e) =>
                          setReassignTargets((prev) => ({
                            ...prev,
                            [farmer.id]: e.target.value,
                          }))
                        }
                      >
                        <option value="">Reassign to officer...</option>
                        {allOfficers.map((o) => (
                          <option key={o.id} value={o.id}>
                            {o.name}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        disabled={!reassignTargets[farmer.id]}
                        onClick={() => handleReassign(farmer.id)}
                      >
                        <ArrowRightLeft size={14} /> Reassign
                      </button>
                    </div>
                  )}
                </div>
              </div>

              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Plot Title</th>
                      <th>Survey No.</th>
                      <th>Area &amp; Boundary</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {farmer.plots.map((plot) => (
                      <tr key={plot.id}>
                        <td><strong>{plot.plot_title}</strong></td>
                        <td>
                          <span className="badge badge-green">{plot.survey_no}</span>
                        </td>
                        <td>
                          {Number(plot.area_acres || 0).toFixed(3)} ac ({plot.boundary_coords?.length || 0} pts)
                        </td>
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
                              onClick={() => handleDeletePlot(plot.id, plot.plot_title)}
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
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

import { ArrowLeft, Pencil, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api, getApiError, resolveMediaUrl } from '../../api/client';
import { PlotMap } from '../../components/PlotMap';

export function PlotDetails({ isAdmin = false }) {
  const { id } = useParams();
  const navigate = useNavigate();

  const [plot, setPlot] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const backPath = isAdmin ? '/admin' : '/officer';
  const editPath = isAdmin ? `/admin/plots/${id}/edit` : `/officer/plots/${id}/edit`;

  useEffect(() => {
    setLoading(true);
    const url = isAdmin ? `/admin/plots/${id}` : `/officer/plots/${id}`;
    api
      .get(url)
      .then((res) => setPlot(res.data.plot))
      .catch((err) => setError(getApiError(err, 'Failed to load plot details')))
      .finally(() => setLoading(false));
  }, [id, isAdmin]);

  async function handleDelete() {
    if (!plot) return;
    const ok = window.confirm(
      `Delete plot "${plot.plot_title}" (Survey No: ${plot.survey_no})?`
    );
    if (!ok) return;

    try {
      const delUrl = isAdmin ? `/admin/plots/${id}` : `/officer/plots/${id}`;
      await api.delete(delUrl);
      navigate(backPath);
    } catch (err) {
      setError(getApiError(err, 'Failed to delete plot'));
    }
  }

  if (loading) {
    return (
      <div className="container">
        <div className="card">Loading land registration details...</div>
      </div>
    );
  }

  if (error || !plot) {
    return (
      <div className="container">
        <div className="alert alert-error">{error || 'Plot not found'}</div>
        <Link to={backPath} className="btn btn-secondary">
          <ArrowLeft size={16} /> Back
        </Link>
      </div>
    );
  }

  return (
    <div className="container">
      <div className="page-header">
        <div>
          <h1 className="page-title">{plot.plot_title}</h1>
          <p className="page-subtitle">
            Survey No: <strong>{plot.survey_no}</strong> • Registered by{' '}
            <strong>{plot.field_officer.name}</strong>
          </p>
        </div>
        <div className="actions-row">
          <Link to={backPath} className="btn btn-secondary">
            <ArrowLeft size={16} /> Back
          </Link>
          <Link to={editPath} className="btn btn-secondary">
            <Pencil size={15} /> Edit
          </Link>
          <button type="button" onClick={handleDelete} className="btn btn-danger">
            <Trash2 size={15} /> Delete
          </button>
        </div>
      </div>

      <div className="two-col" style={{ marginBottom: '1.25rem' }}>
        <div className="card">
          <h2 style={{ marginTop: 0, fontSize: '1.05rem' }}>Farmer Information</h2>
          <table>
            <tbody>
              <tr>
                <th>Farmer Name</th>
                <td><strong>{plot.farmer.name}</strong></td>
              </tr>
              <tr>
                <th>Phone Number</th>
                <td>{plot.farmer.phone}</td>
              </tr>
              <tr>
                <th>Aadhaar Card</th>
                <td>{plot.farmer.aadhaar_masked}</td>
              </tr>
              <tr>
                <th>Land Area</th>
                <td>
                  <strong>{Number(plot.area_acres || 0).toFixed(3)} acres</strong>{' '}
                  ({plot.boundary_coords?.length || 0} boundary corners)
                </td>
              </tr>
              <tr>
                <th>Center Coordinates</th>
                <td>
                  {plot.latitude.toFixed(6)}, {plot.longitude.toFixed(6)}
                </td>
              </tr>
              <tr>
                <th>Field Officer</th>
                <td>{plot.field_officer.name} ({plot.field_officer.email})</td>
              </tr>
            </tbody>
          </table>

          <div style={{ marginTop: '1rem' }}>
            <div style={{ fontSize: '0.85rem', fontWeight: 600, marginBottom: '0.35rem' }}>
              Farmer Digital Signature
            </div>
            <img
              src={resolveMediaUrl(plot.farmer.signature_url)}
              alt="Farmer digital signature"
              className="sig-preview"
            />
          </div>
        </div>

        <div className="card">
          <h2 style={{ marginTop: 0, fontSize: '1.05rem' }}>Plot Photo</h2>
          <img
            src={resolveMediaUrl(plot.plot_photo_url)}
            alt={plot.plot_title}
            className="preview-img"
            style={{ maxHeight: '340px' }}
          />
        </div>
      </div>

      <div className="card">
        <h2 style={{ marginTop: 0, fontSize: '1.05rem' }}>Plot Boundary on Map</h2>
        <PlotMap boundaryCoords={plot.boundary_coords} editable={false} />
      </div>
    </div>
  );
}

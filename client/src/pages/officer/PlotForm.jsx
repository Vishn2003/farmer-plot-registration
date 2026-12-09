import { ArrowLeft, PlusCircle, Save, Upload, UserCheck, UserPlus } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { api, getApiError, resolveMediaUrl } from '../../api/client';
import { PlotMap } from '../../components/PlotMap';
import { SignaturePad } from '../../components/SignaturePad';

export function PlotForm({ isAdmin = false }) {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const preselectedFarmerId = searchParams.get('farmerId') || '';
  const isEdit = Boolean(id);
  const navigate = useNavigate();

  const baseApi = isAdmin ? '/admin/plots' : '/officer';
  const backPath = isAdmin ? '/admin' : '/officer';

  const [mode, setMode] = useState(preselectedFarmerId ? 'existing' : 'new');
  const [existingFarmers, setExistingFarmers] = useState([]);
  const [farmerSearch, setFarmerSearch] = useState('');
  const [selectedFarmerId, setSelectedFarmerId] = useState(preselectedFarmerId);

  const [form, setForm] = useState({
    farmer_name: '',
    phone: '',
    aadhaar: '',
    plot_title: '',
    survey_no: '',
    boundary_coords: [],
  });
  const [plotPhotoFile, setPlotPhotoFile] = useState(null);
  const [plotPhotoPreview, setPlotPhotoPreview] = useState('');
  const [photoInputKey, setPhotoInputKey] = useState(0);
  const [signatureBlob, setSignatureBlob] = useState(null);
  const [existingSignatureUrl, setExistingSignatureUrl] = useState('');
  const [loading, setLoading] = useState(isEdit);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  async function loadExistingFarmers() {
    if (isEdit || isAdmin) return;
    try {
      const res = await api.get('/officer/farmers');
      setExistingFarmers(res.data.farmers);
    } catch {
      // Non-fatal if empty; user can still register a new farmer
    }
  }

  useEffect(() => {
    loadExistingFarmers();
  }, [isEdit, isAdmin]);

  useEffect(() => {
    if (!isEdit) return;
    setLoading(true);
    const url = isAdmin ? `/admin/plots/${id}` : `/officer/plots/${id}`;
    api
      .get(url)
      .then((res) => {
        const p = res.data.plot;
        setForm({
          farmer_name: p.farmer.name,
          phone: p.farmer.phone,
          aadhaar: '',
          plot_title: p.plot_title,
          survey_no: p.survey_no,
          boundary_coords: Array.isArray(p.boundary_coords) ? p.boundary_coords : [],
        });
        setPlotPhotoPreview(resolveMediaUrl(p.plot_photo_url));
        setExistingSignatureUrl(resolveMediaUrl(p.farmer.signature_url));
      })
      .catch((err) => setError(getApiError(err, 'Failed to load plot details')))
      .finally(() => setLoading(false));
  }, [id, isEdit, isAdmin]);

  function handleField(name, value) {
    setForm((prev) => ({ ...prev, [name]: value }));
  }

  function handlePhotoChange(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setPlotPhotoFile(file);
    setPlotPhotoPreview(URL.createObjectURL(file));
  }

  const selectedFarmer = existingFarmers.find((f) => f.id === selectedFarmerId) || null;
  const filteredFarmers = existingFarmers.filter((f) => {
    const q = farmerSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      f.name.toLowerCase().includes(q) ||
      f.phone.includes(q) ||
      f.aadhaar_masked.toLowerCase().includes(q)
    );
  });

  async function submitPlot({ addAnother = false } = {}) {
    setError('');
    setSuccessMsg('');

    const isExistingFlow = !isEdit && mode === 'existing';

    if (isExistingFlow && !selectedFarmerId) {
      setError('Please select an existing farmer first.');
      return;
    }
    if (!isEdit && !plotPhotoFile) {
      setError('Please upload a plot photo.');
      return;
    }
    if (!isEdit && !isExistingFlow && !signatureBlob) {
      setError('Please capture the farmer digital signature.');
      return;
    }
    if (!Array.isArray(form.boundary_coords) || form.boundary_coords.length < 3) {
      setError('Please draw the plot polygon boundary with at least 3 corners on the map.');
      return;
    }

    const payload = new FormData();
    if (!isExistingFlow) {
      payload.append('farmer_name', form.farmer_name.trim());
      payload.append('phone', form.phone.trim());
      if (form.aadhaar.trim()) {
        payload.append('aadhaar', form.aadhaar.trim());
      }
      if (signatureBlob) {
        payload.append('signature', signatureBlob, 'signature.png');
      }
    }

    payload.append('plot_title', form.plot_title.trim());
    payload.append('survey_no', form.survey_no.trim());
    payload.append('boundary_coords', JSON.stringify(form.boundary_coords));
    if (plotPhotoFile) {
      payload.append('plot_photo', plotPhotoFile);
    }

    setSubmitting(true);
    try {
      if (isEdit) {
        const putUrl = isAdmin ? `${baseApi}/${id}` : `/officer/plots/${id}`;
        await api.put(putUrl, payload);
        navigate(isAdmin ? `/admin/plots/${id}` : `/officer/plots/${id}`);
        return;
      }

      const postUrl = isExistingFlow
        ? `/officer/farmers/${selectedFarmerId}/plots`
        : '/officer/registrations';
      const res = await api.post(postUrl, payload);
      const savedPlot = res.data.plot;

      if (addAnother) {
        await loadExistingFarmers();
        setMode('existing');
        setSelectedFarmerId(savedPlot.farmer.id);
        setForm((prev) => ({
          ...prev,
          plot_title: '',
          survey_no: '',
          boundary_coords: [],
        }));
        setPlotPhotoFile(null);
        setPlotPhotoPreview('');
        setPhotoInputKey((k) => k + 1);
        setSignatureBlob(null);
        setSuccessMsg(
          `Saved "${savedPlot.plot_title}" for ${savedPlot.farmer.name}. Enter details for the next plot below.`
        );
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } else {
        navigate(`/officer/plots/${savedPlot.id}`);
      }
    } catch (err) {
      setError(getApiError(err, 'Failed to save registration'));
    } finally {
      setSubmitting(false);
    }
  }

  function handleFormSubmit(e) {
    e.preventDefault();
    submitPlot({ addAnother: false });
  }

  if (loading) {
    return (
      <div className="container">
        <div className="card">Loading plot registration...</div>
      </div>
    );
  }

  const showExistingMode = !isEdit && mode === 'existing';

  return (
    <div className="container">
      <div className="page-header">
        <div>
          <h1 className="page-title">
            {isEdit ? 'Edit Farmer & Plot Registration' : 'Register Farmer Land Plot'}
          </h1>
          <p className="page-subtitle">
            {showExistingMode
              ? 'Select an already-registered farmer and add a new land plot without re-entering Aadhaar or signature.'
              : 'Capture farmer details, Aadhaar, digital signature, plot survey number, photo, and polygon land boundary.'}
          </p>
        </div>
        <Link to={backPath} className="btn btn-secondary">
          <ArrowLeft size={16} /> Back to Dashboard
        </Link>
      </div>

      {!isEdit && (
        <div className="tabs">
          <button
            type="button"
            className={`tab-btn ${mode === 'new' ? 'active' : ''}`}
            onClick={() => {
              setMode('new');
              setError('');
            }}
          >
            <UserPlus size={15} style={{ verticalAlign: 'text-bottom', marginRight: 5 }} />
            New Farmer
          </button>
          <button
            type="button"
            className={`tab-btn ${mode === 'existing' ? 'active' : ''}`}
            onClick={() => {
              setMode('existing');
              setError('');
            }}
          >
            <UserCheck size={15} style={{ verticalAlign: 'text-bottom', marginRight: 5 }} />
            Existing Farmer ({existingFarmers.length})
          </button>
        </div>
      )}

      {error && <div className="alert alert-error">{error}</div>}
      {successMsg && <div className="alert alert-success">{successMsg}</div>}

      <form onSubmit={handleFormSubmit} style={{ display: 'grid', gap: '1.25rem' }}>
        {showExistingMode ? (
          <div className="card">
            <h2 style={{ marginTop: 0, fontSize: '1.1rem' }}>1. Select Registered Farmer</h2>
            {existingFarmers.length === 0 ? (
              <div className="alert alert-info" style={{ marginBottom: 0 }}>
                No existing farmers found yet. Switch to <strong>New Farmer</strong> to register your first farmer.
              </div>
            ) : (
              <>
                <div className="form-grid">
                  <div className="field">
                    <label htmlFor="farmer_search">Search Farmer</label>
                    <input
                      id="farmer_search"
                      className="input"
                      placeholder="Filter by name, phone, or last 4 Aadhaar..."
                      value={farmerSearch}
                      onChange={(e) => setFarmerSearch(e.target.value)}
                    />
                  </div>

                  <div className="field">
                    <label htmlFor="existing_farmer">Choose Farmer</label>
                    <select
                      id="existing_farmer"
                      className="select"
                      value={selectedFarmerId}
                      onChange={(e) => setSelectedFarmerId(e.target.value)}
                      required
                    >
                      <option value="">-- Select a farmer --</option>
                      {filteredFarmers.map((f) => (
                        <option key={f.id} value={f.id}>
                          {f.name} — {f.phone} ({f.aadhaar_masked}) [{f.plot_count} plot{f.plot_count === 1 ? '' : 's'}]
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {selectedFarmer && (
                  <div
                    style={{
                      marginTop: '1rem',
                      padding: '0.85rem 1rem',
                      background: 'var(--surface-muted)',
                      border: '1px solid var(--border)',
                      borderRadius: '8px',
                      display: 'flex',
                      flexWrap: 'wrap',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '1rem',
                    }}
                  >
                    <div>
                      <strong>{selectedFarmer.name}</strong>
                      <div style={{ fontSize: '0.86rem', color: 'var(--text-muted)' }}>
                        Phone: {selectedFarmer.phone} • Aadhaar: {selectedFarmer.aadhaar_masked} •{' '}
                        Existing Plots: {selectedFarmer.plot_count}
                      </div>
                    </div>
                    <img
                      src={resolveMediaUrl(selectedFarmer.signature_url)}
                      alt={`${selectedFarmer.name} signature`}
                      className="sig-preview"
                      style={{ maxHeight: '56px', maxWidth: '150px' }}
                    />
                  </div>
                )}
              </>
            )}
          </div>
        ) : (
          <div className="card">
            <h2 style={{ marginTop: 0, fontSize: '1.1rem' }}>1. Farmer Details &amp; Digital Signature</h2>
            <div className="form-grid">
              <div className="field">
                <label htmlFor="farmer_name">Farmer Full Name</label>
                <input
                  id="farmer_name"
                  className="input"
                  value={form.farmer_name}
                  onChange={(e) => handleField('farmer_name', e.target.value)}
                  placeholder="e.g. Suresh Reddy"
                  required
                />
              </div>

              <div className="field">
                <label htmlFor="phone">Phone Number (10 digits)</label>
                <input
                  id="phone"
                  className="input"
                  value={form.phone}
                  onChange={(e) => handleField('phone', e.target.value)}
                  placeholder="9876543210"
                  pattern="[6-9][0-9]{9}"
                  maxLength={10}
                  required
                />
              </div>

              <div className="field">
                <label htmlFor="aadhaar">
                  Aadhaar Card Number {isEdit ? '(leave blank to keep existing)' : '(12 digits)'}
                </label>
                <input
                  id="aadhaar"
                  className="input"
                  value={form.aadhaar}
                  onChange={(e) => handleField('aadhaar', e.target.value.replace(/\D/g, ''))}
                  placeholder="123456789012"
                  pattern="\d{12}"
                  maxLength={12}
                  required={!isEdit}
                />
              </div>
            </div>

            <div className="field" style={{ marginTop: '1rem' }}>
              <label>Digital Signature</label>
              <SignaturePad
                onChange={setSignatureBlob}
                existingUrl={existingSignatureUrl}
              />
            </div>
          </div>
        )}

        <div className="card">
          <h2 style={{ marginTop: 0, fontSize: '1.1rem' }}>2. Plot / Land Information &amp; Photo</h2>
          <div className="form-grid">
            <div className="field">
              <label htmlFor="plot_title">Plot Title</label>
              <input
                id="plot_title"
                className="input"
                value={form.plot_title}
                onChange={(e) => handleField('plot_title', e.target.value)}
                placeholder="e.g. North Paddy Plot"
                required
              />
            </div>

            <div className="field">
              <label htmlFor="survey_no">Plot Survey No.</label>
              <input
                id="survey_no"
                className="input"
                value={form.survey_no}
                onChange={(e) => handleField('survey_no', e.target.value)}
                placeholder="e.g. SY-104/2B"
                required
              />
            </div>

            <div className="field">
              <label htmlFor="plot_photo">
                Plot Photo {isEdit ? '(optional replacement)' : '(JPEG/PNG/WebP)'}
              </label>
              <label className="btn btn-secondary" style={{ cursor: 'pointer', width: 'fit-content' }}>
                <Upload size={15} /> {plotPhotoFile ? plotPhotoFile.name : 'Choose Plot Photo'}
                <input
                  key={photoInputKey}
                  id="plot_photo"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handlePhotoChange}
                  style={{ display: 'none' }}
                />
              </label>
            </div>
          </div>

          {plotPhotoPreview && (
            <div style={{ marginTop: '1rem', maxWidth: '380px' }}>
              <img src={plotPhotoPreview} alt="Plot preview" className="preview-img" />
            </div>
          )}
        </div>

        <div className="card">
          <h2 style={{ marginTop: 0, fontSize: '1.1rem' }}>
            3. Draw Farmer Land Boundary Polygon on Map
          </h2>
          <p className="page-subtitle" style={{ marginBottom: '0.85rem' }}>
            Click corners on the map, drag corner numbers to adjust, or walk the field and tap{' '}
            <strong>Add GPS Corner</strong> (minimum 3 corners).
          </p>
          <PlotMap
            boundaryCoords={form.boundary_coords}
            editable
            onChange={(nextCoords) =>
              setForm((prev) => ({ ...prev, boundary_coords: nextCoords }))
            }
          />
        </div>

        <div className="actions-row" style={{ justifyContent: 'flex-end' }}>
          <Link to={backPath} className="btn btn-secondary">
            Cancel
          </Link>
          {!isEdit && (
            <button
              type="button"
              className="btn btn-secondary"
              disabled={submitting}
              onClick={() => submitPlot({ addAnother: true })}
            >
              <PlusCircle size={16} /> Save &amp; Add Another Plot
            </button>
          )}
          <button type="submit" className="btn btn-primary" disabled={submitting}>
            <Save size={16} />
            {submitting
              ? 'Saving...'
              : isEdit
                ? 'Save Changes'
                : 'Submit Plot Registration'}
          </button>
        </div>
      </form>
    </div>
  );
}

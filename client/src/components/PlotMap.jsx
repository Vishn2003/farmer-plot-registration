import {
  GoogleMap,
  MarkerF,
  PolygonF,
  PolylineF,
  useJsApiLoader,
} from '@react-google-maps/api';
import L from 'leaflet';
import {
  Crosshair,
  ExternalLink,
  Layers,
  MapPin,
  Plus,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  computePolygonAreaSqMeters,
  computePolygonCentroid,
  sqMetersToAcres,
} from '../utils/geo';

const GOOGLE_MAPS_KEY = (import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '').trim();
const DEFAULT_CENTER = { lat: 20.5937, lng: 78.9629 };

function createVertexIcon(index) {
  return L.divIcon({
    className: 'custom-pin-icon',
    html: `
      <div style="
        width: 24px;
        height: 24px;
        border-radius: 999px;
        background: #15803d;
        color: #ffffff;
        border: 2px solid #ffffff;
        box-shadow: 0 1px 4px rgba(0,0,0,0.4);
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 11px;
        font-weight: 700;
      ">${index + 1}</div>
    `,
    iconSize: [24, 24],
    iconAnchor: [12, 12],
  });
}

const gpsPulseIcon = L.divIcon({
  className: 'custom-pin-icon',
  html: `
    <div style="
      width: 16px;
      height: 16px;
      border-radius: 999px;
      background: #2563eb;
      border: 3px solid #ffffff;
      box-shadow: 0 0 0 4px rgba(37,99,235,0.28);
    "></div>
  `,
  iconSize: [16, 16],
  iconAnchor: [8, 8],
});

function GooglePolygonMap({
  points,
  editable,
  onChange,
  satellite,
  focusPosition,
  gpsPosition,
}) {
  const { isLoaded, loadError } = useJsApiLoader({
    id: 'google-map-script',
    googleMapsApiKey: GOOGLE_MAPS_KEY,
  });

  const mapRef = useRef(null);
  const polygonRef = useRef(null);

  useEffect(() => {
    if (!mapRef.current || !focusPosition) return;
    mapRef.current.panTo(focusPosition);
    mapRef.current.setZoom(17);
  }, [focusPosition]);

  useEffect(() => {
    if (!mapRef.current || editable || points.length === 0 || !window.google) return;
    const bounds = new window.google.maps.LatLngBounds();
    points.forEach((p) => bounds.extend(p));
    mapRef.current.fitBounds(bounds, 40);
  }, [points, editable]);

  if (loadError) {
    return (
      <div className="alert alert-error">
        Failed to load Google Maps. Check your <code>VITE_GOOGLE_MAPS_API_KEY</code>.
      </div>
    );
  }

  if (!isLoaded) {
    return <div className="card">Loading Google Maps...</div>;
  }

  const initialCenter =
    points.length > 0 ? computePolygonCentroid(points) : DEFAULT_CENTER;

  function syncPolygonEdits() {
    if (!polygonRef.current) return;
    const path = polygonRef.current.getPath();
    const updated = [];
    for (let i = 0; i < path.getLength(); i++) {
      const pt = path.getAt(i);
      updated.push({
        lat: Number(pt.lat().toFixed(6)),
        lng: Number(pt.lng().toFixed(6)),
      });
    }
    onChange(updated);
  }

  return (
    <div className="map-container">
      <GoogleMap
        mapContainerStyle={{ width: '100%', height: '100%' }}
        center={initialCenter}
        zoom={points.length > 0 ? 16 : 5}
        mapTypeId={satellite ? 'hybrid' : 'roadmap'}
        onLoad={(map) => {
          mapRef.current = map;
          if (!editable && points.length > 0 && window.google) {
            const bounds = new window.google.maps.LatLngBounds();
            points.forEach((p) => bounds.extend(p));
            map.fitBounds(bounds, 40);
          }
        }}
        onClick={(e) => {
          if (!editable || !e.latLng) return;
          onChange([
            ...points,
            {
              lat: Number(e.latLng.lat().toFixed(6)),
              lng: Number(e.latLng.lng().toFixed(6)),
            },
          ]);
        }}
      >
        {gpsPosition && <MarkerF position={gpsPosition} title="Your GPS Location" />}

        {points.length > 0 && points.length < 3 && (
          <>
            <PolylineF
              path={points}
              options={{ strokeColor: '#15803d', strokeWeight: 3 }}
            />
            {editable &&
              points.map((pt, idx) => (
                <MarkerF
                  key={`${idx}-${pt.lat}-${pt.lng}`}
                  position={pt}
                  label={String(idx + 1)}
                  draggable
                  onDragEnd={(e) => {
                    if (!e.latLng) return;
                    const next = [...points];
                    next[idx] = {
                      lat: Number(e.latLng.lat().toFixed(6)),
                      lng: Number(e.latLng.lng().toFixed(6)),
                    };
                    onChange(next);
                  }}
                />
              ))}
          </>
        )}

        {points.length >= 3 && (
          <PolygonF
            paths={points}
            onLoad={(poly) => {
              polygonRef.current = poly;
            }}
            onUnmount={() => {
              polygonRef.current = null;
            }}
            onMouseUp={editable ? syncPolygonEdits : undefined}
            options={{
              editable,
              draggable: false,
              fillColor: '#22c55e',
              fillOpacity: 0.28,
              strokeColor: '#15803d',
              strokeWeight: 3,
            }}
          />
        )}
      </GoogleMap>
    </div>
  );
}

function LeafletPolygonMap({
  points,
  editable,
  onChange,
  satellite,
  focusPosition,
  gpsPosition,
}) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const tileLayerRef = useRef(null);
  const shapeLayerRef = useRef(null);
  const gpsMarkerRef = useRef(null);
  const pointsRef = useRef(points);
  const onChangeRef = useRef(onChange);
  const didFitInitialRef = useRef(false);

  pointsRef.current = points;
  onChangeRef.current = onChange;

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const initialCenter =
      pointsRef.current.length > 0
        ? computePolygonCentroid(pointsRef.current)
        : DEFAULT_CENTER;

    const map = L.map(containerRef.current).setView(
      [initialCenter.lat, initialCenter.lng],
      pointsRef.current.length > 0 ? 16 : 5
    );
    mapRef.current = map;
    shapeLayerRef.current = L.layerGroup().addTo(map);

    if (editable) {
      map.on('click', (e) => {
        onChangeRef.current([
          ...pointsRef.current,
          {
            lat: Number(e.latlng.lat.toFixed(6)),
            lng: Number(e.latlng.lng.toFixed(6)),
          },
        ]);
      });
    }

    return () => {
      map.remove();
      mapRef.current = null;
      tileLayerRef.current = null;
      shapeLayerRef.current = null;
      gpsMarkerRef.current = null;
      didFitInitialRef.current = false;
    };
  }, [editable]);

  useEffect(() => {
    if (!mapRef.current) return;
    if (tileLayerRef.current) {
      tileLayerRef.current.remove();
    }

    const url = satellite
      ? 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}'
      : 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';
    const attribution = satellite
      ? 'Tiles &copy; Esri'
      : '&copy; OpenStreetMap contributors';

    tileLayerRef.current = L.tileLayer(url, { attribution, maxZoom: 19 }).addTo(
      mapRef.current
    );
  }, [satellite]);

  useEffect(() => {
    if (!mapRef.current || !focusPosition) return;
    mapRef.current.setView([focusPosition.lat, focusPosition.lng], 17);
  }, [focusPosition]);

  useEffect(() => {
    if (!mapRef.current) return;
    if (gpsMarkerRef.current) {
      gpsMarkerRef.current.remove();
      gpsMarkerRef.current = null;
    }
    if (gpsPosition) {
      gpsMarkerRef.current = L.marker([gpsPosition.lat, gpsPosition.lng], {
        icon: gpsPulseIcon,
        interactive: false,
      }).addTo(mapRef.current);
    }
  }, [gpsPosition]);

  useEffect(() => {
    if (!mapRef.current || !shapeLayerRef.current) return;
    const layer = shapeLayerRef.current;
    layer.clearLayers();

    const latLngs = points.map((p) => [p.lat, p.lng]);

    if (points.length >= 3) {
      L.polygon(latLngs, {
        color: '#15803d',
        fillColor: '#22c55e',
        fillOpacity: 0.28,
        weight: 3,
      }).addTo(layer);
    } else if (points.length === 2) {
      L.polyline(latLngs, {
        color: '#15803d',
        weight: 3,
        dashArray: '6 4',
      }).addTo(layer);
    }

    if (editable) {
      points.forEach((pt, idx) => {
        const marker = L.marker([pt.lat, pt.lng], {
          icon: createVertexIcon(idx),
          draggable: true,
        }).addTo(layer);

        marker.on('dragend', () => {
          const pos = marker.getLatLng();
          const next = [...pointsRef.current];
          next[idx] = {
            lat: Number(pos.lat.toFixed(6)),
            lng: Number(pos.lng.toFixed(6)),
          };
          onChangeRef.current(next);
        });
      });
    }

    if (!didFitInitialRef.current && points.length >= 1) {
      const bounds = L.latLngBounds(latLngs);
      mapRef.current.fitBounds(bounds, { padding: [36, 36], maxZoom: 17 });
      didFitInitialRef.current = true;
    } else if (!editable && points.length >= 1) {
      const bounds = L.latLngBounds(latLngs);
      mapRef.current.fitBounds(bounds, { padding: [36, 36], maxZoom: 17 });
    }
  }, [points, editable]);

  return <div ref={containerRef} className="map-container" />;
}

export function PlotMap({
  boundaryCoords = [],
  onChange = () => {},
  editable = false,
}) {
  const [satellite, setSatellite] = useState(true);
  const [locating, setLocating] = useState(false);
  const [geoError, setGeoError] = useState('');
  const [gpsPosition, setGpsPosition] = useState(null);
  const [focusPosition, setFocusPosition] = useState(null);

  const points = useMemo(
    () =>
      Array.isArray(boundaryCoords)
        ? boundaryCoords.map((p) => ({ lat: Number(p.lat), lng: Number(p.lng) }))
        : [],
    [boundaryCoords]
  );

  const centroid = useMemo(() => computePolygonCentroid(points), [points]);
  const areaSqMeters = useMemo(() => computePolygonAreaSqMeters(points), [points]);
  const areaAcres = useMemo(() => sqMetersToAcres(areaSqMeters), [areaSqMeters]);

  function fetchGps({ addCorner = false } = {}) {
    if (!navigator.geolocation) {
      setGeoError('Geolocation is not supported by your browser.');
      return;
    }
    setLocating(true);
    setGeoError('');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords = {
          lat: Number(pos.coords.latitude.toFixed(6)),
          lng: Number(pos.coords.longitude.toFixed(6)),
        };
        setGpsPosition(coords);
        setFocusPosition({ ...coords, _ts: Date.now() });
        if (addCorner) {
          onChange([...points, coords]);
        }
        setLocating(false);
      },
      (err) => {
        setGeoError(err.message || 'Could not detect current GPS position.');
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  }

  return (
    <div>
      <div className="toolbar" style={{ marginBottom: '0.65rem' }}>
        <div className="actions-row">
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => setSatellite((s) => !s)}
          >
            <Layers size={14} /> {satellite ? 'Street View' : 'Satellite View'}
          </button>

          {editable && (
            <>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => fetchGps({ addCorner: false })}
                disabled={locating}
              >
                <Crosshair size={14} /> {locating ? 'Locating...' : 'Locate Me (GPS)'}
              </button>

              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => fetchGps({ addCorner: true })}
                disabled={locating}
              >
                <Plus size={14} /> Add GPS Corner
              </button>

              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => onChange(points.slice(0, -1))}
                disabled={points.length === 0}
              >
                <RotateCcw size={14} /> Undo Corner
              </button>

              <button
                type="button"
                className="btn btn-danger btn-sm"
                onClick={() => onChange([])}
                disabled={points.length === 0}
              >
                <Trash2 size={14} /> Clear Boundary
              </button>
            </>
          )}
        </div>

        {points.length > 0 && (
          <a
            href={`https://www.google.com/maps?q=${centroid.lat},${centroid.lng}`}
            target="_blank"
            rel="noreferrer"
            className="btn btn-secondary btn-sm"
          >
            <ExternalLink size={14} /> Open in Google Maps
          </a>
        )}
      </div>

      {!GOOGLE_MAPS_KEY && (
        <div className="alert alert-info" style={{ padding: '0.5rem 0.75rem', fontSize: '0.82rem' }}>
          <MapPin size={14} style={{ verticalAlign: 'text-bottom', marginRight: 4 }} />
          Interactive OpenStreetMap satellite boundary preview active. Add{' '}
          <code>VITE_GOOGLE_MAPS_API_KEY</code> in <code>client/.env</code> later to switch to Google Maps.
        </div>
      )}

      {geoError && <div className="alert alert-error">{geoError}</div>}

      {GOOGLE_MAPS_KEY ? (
        <GooglePolygonMap
          points={points}
          editable={editable}
          onChange={onChange}
          satellite={satellite}
          focusPosition={focusPosition}
          gpsPosition={gpsPosition}
        />
      ) : (
        <LeafletPolygonMap
          points={points}
          editable={editable}
          onChange={onChange}
          satellite={satellite}
          focusPosition={focusPosition}
          gpsPosition={gpsPosition}
        />
      )}

      <div
        className="actions-row"
        style={{
          marginTop: '0.75rem',
          justifyContent: 'space-between',
          fontSize: '0.86rem',
          color: 'var(--text-muted)',
        }}
      >
        <div>
          <strong>Boundary Corners:</strong> {points.length}{' '}
          {editable && points.length < 3 && (
            <span className="badge badge-amber" style={{ marginLeft: 6 }}>
              Add at least {3 - points.length} more corner{3 - points.length > 1 ? 's' : ''}
            </span>
          )}
        </div>
        <div>
          <strong>Estimated Area:</strong>{' '}
          {points.length >= 3
            ? `${areaAcres.toFixed(3)} acres (${Math.round(areaSqMeters).toLocaleString()} m²)`
            : 'Draw 3+ corners to calculate'}
        </div>
      </div>
    </div>
  );
}

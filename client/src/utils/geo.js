const EARTH_RADIUS_METERS = 6378137;
const SQ_METERS_PER_ACRE = 4046.8564224;

function toRadians(deg) {
  return (deg * Math.PI) / 180;
}

export function computePolygonCentroid(points) {
  if (!Array.isArray(points) || points.length === 0) {
    return { lat: 20.5937, lng: 78.9629 };
  }
  const sum = points.reduce(
    (acc, p) => ({ lat: acc.lat + Number(p.lat), lng: acc.lng + Number(p.lng) }),
    { lat: 0, lng: 0 }
  );
  return {
    lat: Number((sum.lat / points.length).toFixed(6)),
    lng: Number((sum.lng / points.length).toFixed(6)),
  };
}

export function computePolygonAreaSqMeters(points) {
  if (!Array.isArray(points) || points.length < 3) return 0;

  let total = 0;
  for (let i = 0; i < points.length; i++) {
    const p1 = points[i];
    const p2 = points[(i + 1) % points.length];
    const lat1 = toRadians(Number(p1.lat));
    const lat2 = toRadians(Number(p2.lat));
    const dLng = toRadians(Number(p2.lng) - Number(p1.lng));
    total += dLng * (2 + Math.sin(lat1) + Math.sin(lat2));
  }

  return Math.abs((total * EARTH_RADIUS_METERS * EARTH_RADIUS_METERS) / 2);
}

export function sqMetersToAcres(sqMeters) {
  return Number((sqMeters / SQ_METERS_PER_ACRE).toFixed(3));
}

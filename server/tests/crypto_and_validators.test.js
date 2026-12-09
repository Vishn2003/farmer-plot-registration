import assert from 'node:assert/strict';
import test from 'node:test';
import {
  decryptAadhaar,
  encryptAadhaar,
  hashAadhaar,
  maskAadhaar,
} from '../src/utils/crypto.js';
import {
  computePolygonAreaSqMeters,
  computePolygonCentroid,
  sqMetersToAcres,
} from '../src/utils/geo.js';
import {
  addPlotForFarmerSchema,
  createOfficerSchema,
  registrationSchema,
} from '../src/utils/validators.js';

const SAMPLE_POLYGON = [
  { lat: 17.385, lng: 78.486 },
  { lat: 17.386, lng: 78.486 },
  { lat: 17.386, lng: 78.487 },
  { lat: 17.385, lng: 78.487 },
];

test('Aadhaar encryption, decryption, hashing, and masking roundtrip', () => {
  const raw = '123456789012';
  const encrypted = encryptAadhaar(raw);
  assert.notEqual(encrypted, raw);
  assert.equal(decryptAadhaar(encrypted), raw);
  assert.equal(hashAadhaar(raw), hashAadhaar(raw));
  assert.equal(hashAadhaar(raw).length, 64);
  assert.equal(maskAadhaar(raw.slice(-4)), 'XXXX-XXXX-9012');
});

test('Polygon centroid and geodesic area calculations', () => {
  const centroid = computePolygonCentroid(SAMPLE_POLYGON);
  assert.equal(centroid.latitude, 17.3855);
  assert.equal(centroid.longitude, 78.4865);

  const sqMeters = computePolygonAreaSqMeters(SAMPLE_POLYGON);
  assert.ok(sqMeters > 10000 && sqMeters < 15000);
  const acres = sqMetersToAcres(sqMeters);
  assert.ok(acres > 2.5 && acres < 3.5);
});

test('registrationSchema accepts valid farmer & polygon JSON string payload', () => {
  const parsed = registrationSchema.parse({
    farmer_name: 'Suresh Reddy',
    phone: '9876543210',
    aadhaar: '123456789012',
    plot_title: 'North Paddy Field',
    survey_no: 'SY-104/2B',
    boundary_coords: JSON.stringify(SAMPLE_POLYGON),
  });
  assert.equal(parsed.boundary_coords.length, 4);
  assert.equal(parsed.boundary_coords[0].lat, 17.385);
});

test('registrationSchema rejects fewer than 3 boundary points and invalid Aadhaar', () => {
  assert.throws(() =>
    registrationSchema.parse({
      farmer_name: 'Suresh',
      phone: '9876543210',
      aadhaar: '123456789012',
      plot_title: 'Plot A',
      survey_no: 'S1',
      boundary_coords: [
        { lat: 17.385, lng: 78.486 },
        { lat: 17.386, lng: 78.487 },
      ],
    })
  );

  assert.throws(() =>
    registrationSchema.parse({
      farmer_name: 'Suresh',
      phone: '12345',
      aadhaar: '1234',
      plot_title: 'Plot A',
      survey_no: 'S1',
      boundary_coords: SAMPLE_POLYGON,
    })
  );
});

test('addPlotForFarmerSchema accepts plot-only payload without farmer details', () => {
  const parsed = addPlotForFarmerSchema.parse({
    plot_title: 'South Orchard',
    survey_no: 'SY-209/A',
    boundary_coords: JSON.stringify(SAMPLE_POLYGON),
  });
  assert.equal(parsed.plot_title, 'South Orchard');
  assert.equal(parsed.boundary_coords.length, 4);
});

test('createOfficerSchema validates officer input', () => {
  const officer = createOfficerSchema.parse({
    name: 'Anita Sharma',
    email: 'Anita@FarmerPlot.Local',
    phone: '9876501234',
    password: 'Password123',
  });
  assert.equal(officer.email, 'anita@farmerplot.local');
});

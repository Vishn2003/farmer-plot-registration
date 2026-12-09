import { query, withTransaction } from '../config/db.js';
import { removeUploadedFile, toUploadUrl } from '../middleware/upload.js';
import { encryptAadhaar, hashAadhaar, maskAadhaar } from '../utils/crypto.js';
import {
  computePolygonAreaSqMeters,
  computePolygonCentroid,
  sqMetersToAcres,
} from '../utils/geo.js';

function createHttpError(status, message) {
  const err = new Error(message);
  err.status = status;
  return err;
}

export function formatPlotRow(row) {
  return {
    id: row.id,
    plot_title: row.plot_title,
    survey_no: row.survey_no,
    latitude: Number(row.latitude),
    longitude: Number(row.longitude),
    boundary_coords: Array.isArray(row.boundary_coords) ? row.boundary_coords : [],
    area_acres: Number(row.area_acres || 0),
    plot_photo_url: row.plot_photo_url,
    created_at: row.created_at,
    updated_at: row.updated_at,
    farmer: {
      id: row.farmer_id,
      name: row.farmer_name,
      phone: row.farmer_phone,
      aadhaar_masked: maskAadhaar(row.aadhaar_last4),
      signature_url: row.signature_url,
    },
    field_officer: {
      id: row.field_officer_id,
      name: row.field_officer_name,
      email: row.field_officer_email,
    },
  };
}

const BASE_PLOT_SELECT = `
  SELECT
    p.id,
    p.plot_title,
    p.survey_no,
    p.latitude,
    p.longitude,
    p.boundary_coords,
    p.area_acres,
    p.plot_photo_url,
    p.created_at,
    p.updated_at,
    p.farmer_id,
    f.name AS farmer_name,
    f.phone AS farmer_phone,
    f.aadhaar_last4,
    f.signature_url,
    p.field_officer_id,
    u.name AS field_officer_name,
    u.email AS field_officer_email
  FROM plots p
  JOIN farmers f ON f.id = p.farmer_id
  JOIN users u ON u.id = p.field_officer_id
`;

export async function listPlots({ officerId = null, search = '' } = {}) {
  const conditions = [];
  const params = [];

  if (officerId) {
    params.push(officerId);
    conditions.push(`p.field_officer_id = $${params.length}`);
  }

  const trimmed = search.trim();
  if (trimmed) {
    params.push(`%${trimmed}%`);
    const idx = params.length;
    conditions.push(
      `(p.plot_title ILIKE $${idx} OR p.survey_no ILIKE $${idx} OR f.name ILIKE $${idx} OR f.phone ILIKE $${idx})`
    );
  }

  const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  const { rows } = await query(
    `${BASE_PLOT_SELECT} ${whereClause} ORDER BY p.created_at DESC`,
    params
  );

  return rows.map(formatPlotRow);
}

export async function getPlotById(plotId, officerId = null) {
  const params = [plotId];
  let where = 'WHERE p.id = $1';
  if (officerId) {
    params.push(officerId);
    where += ' AND p.field_officer_id = $2';
  }

  const { rows } = await query(`${BASE_PLOT_SELECT} ${where}`, params);
  if (!rows[0]) {
    throw createHttpError(404, 'Plot registration not found');
  }
  return formatPlotRow(rows[0]);
}

export async function listOfficerFarmers(officerId, search = '') {
  const params = [officerId];
  let where = 'WHERE f.field_officer_id = $1';

  const trimmed = search.trim();
  if (trimmed) {
    params.push(`%${trimmed}%`);
    const idx = params.length;
    where += ` AND (f.name ILIKE $${idx} OR f.phone ILIKE $${idx} OR f.aadhaar_last4 ILIKE $${idx})`;
  }

  const { rows } = await query(
    `SELECT
       f.id,
       f.name,
       f.phone,
       f.aadhaar_last4,
       f.signature_url,
       f.created_at,
       COUNT(p.id)::int AS plot_count
     FROM farmers f
     LEFT JOIN plots p ON p.farmer_id = f.id
     ${where}
     GROUP BY f.id
     ORDER BY f.name ASC, f.created_at DESC`,
    params
  );

  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    phone: row.phone,
    aadhaar_masked: maskAadhaar(row.aadhaar_last4),
    signature_url: row.signature_url,
    plot_count: row.plot_count,
    created_at: row.created_at,
  }));
}

export async function createRegistration({
  officerId,
  data,
  plotPhotoFile,
  signatureFile,
}) {
  const plotPhotoUrl = plotPhotoFile ? toUploadUrl(plotPhotoFile) : null;
  const signatureUrl = signatureFile ? toUploadUrl(signatureFile) : null;

  if (!plotPhotoUrl || !signatureUrl) {
    await Promise.all([
      removeUploadedFile(plotPhotoUrl),
      removeUploadedFile(signatureUrl),
    ]);
    throw createHttpError(400, 'Both plot photo and digital signature are required');
  }

  const aadhaarHash = hashAadhaar(data.aadhaar);
  const aadhaarEncrypted = encryptAadhaar(data.aadhaar);
  const aadhaarLast4 = data.aadhaar.slice(-4);

  try {
    const createdPlotId = await withTransaction(async (client) => {
      const existingFarmerRes = await client.query(
        'SELECT id, field_officer_id FROM farmers WHERE aadhaar_hash = $1',
        [aadhaarHash]
      );

      if (existingFarmerRes.rows[0]) {
        const existing = existingFarmerRes.rows[0];
        if (existing.field_officer_id !== officerId) {
          throw createHttpError(
            409,
            'A farmer with this Aadhaar number is already registered under another field officer'
          );
        }
        throw createHttpError(
          409,
          'Farmer with this Aadhaar is already registered. Select "Existing Farmer" to add another plot.'
        );
      }

      const farmerRes = await client.query(
        `INSERT INTO farmers
           (field_officer_id, name, phone, aadhaar_encrypted, aadhaar_last4, aadhaar_hash, signature_url)
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         RETURNING id`,
        [
          officerId,
          data.farmer_name,
          data.phone,
          aadhaarEncrypted,
          aadhaarLast4,
          aadhaarHash,
          signatureUrl,
        ]
      );
      const farmerId = farmerRes.rows[0].id;

      const { latitude, longitude } = computePolygonCentroid(data.boundary_coords);
      const areaAcres = sqMetersToAcres(
        computePolygonAreaSqMeters(data.boundary_coords)
      );

      const plotRes = await client.query(
        `INSERT INTO plots
           (farmer_id, field_officer_id, plot_title, survey_no, latitude, longitude, boundary_coords, area_acres, plot_photo_url)
         VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb, $8, $9)
         RETURNING id`,
        [
          farmerId,
          officerId,
          data.plot_title,
          data.survey_no,
          latitude,
          longitude,
          JSON.stringify(data.boundary_coords),
          areaAcres,
          plotPhotoUrl,
        ]
      );

      return plotRes.rows[0].id;
    });

    return await getPlotById(createdPlotId);
  } catch (err) {
    await Promise.all([
      removeUploadedFile(plotPhotoUrl),
      removeUploadedFile(signatureUrl),
    ]);
    throw err;
  }
}

export async function addPlotToExistingFarmer({
  officerId,
  farmerId,
  data,
  plotPhotoFile,
}) {
  const plotPhotoUrl = plotPhotoFile ? toUploadUrl(plotPhotoFile) : null;
  if (!plotPhotoUrl) {
    throw createHttpError(400, 'Plot photo is required');
  }

  try {
    const farmerRes = await query(
      'SELECT id, field_officer_id FROM farmers WHERE id = $1',
      [farmerId]
    );

    const farmer = farmerRes.rows[0];
    if (!farmer) {
      throw createHttpError(404, 'Farmer not found');
    }
    if (farmer.field_officer_id !== officerId) {
      throw createHttpError(403, 'Forbidden: you can only add plots to your registered farmers');
    }

    const { latitude, longitude } = computePolygonCentroid(data.boundary_coords);
    const areaAcres = sqMetersToAcres(
      computePolygonAreaSqMeters(data.boundary_coords)
    );

    const plotRes = await query(
      `INSERT INTO plots
         (farmer_id, field_officer_id, plot_title, survey_no, latitude, longitude, boundary_coords, area_acres, plot_photo_url)
       VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb, $8, $9)
       RETURNING id`,
      [
        farmer.id,
        officerId,
        data.plot_title,
        data.survey_no,
        latitude,
        longitude,
        JSON.stringify(data.boundary_coords),
        areaAcres,
        plotPhotoUrl,
      ]
    );

    return await getPlotById(plotRes.rows[0].id);
  } catch (err) {
    await removeUploadedFile(plotPhotoUrl);
    throw err;
  }
}

export async function updatePlot({
  plotId,
  officerId = null,
  data,
  plotPhotoFile,
  signatureFile,
}) {
  const newPlotPhotoUrl = plotPhotoFile ? toUploadUrl(plotPhotoFile) : null;
  const newSignatureUrl = signatureFile ? toUploadUrl(signatureFile) : null;

  try {
    const existingRes = await query(
      `SELECT p.id, p.farmer_id, p.field_officer_id, p.plot_photo_url, f.signature_url
       FROM plots p
       JOIN farmers f ON f.id = p.farmer_id
       WHERE p.id = $1`,
      [plotId]
    );

    const existing = existingRes.rows[0];
    if (!existing) {
      throw createHttpError(404, 'Plot registration not found');
    }
    if (officerId && existing.field_officer_id !== officerId) {
      throw createHttpError(403, 'Forbidden: you can only edit plots you registered');
    }

    await withTransaction(async (client) => {
      const plotUpdates = [];
      const plotParams = [];
      const addPlotField = (col, val) => {
        if (val !== undefined) {
          plotParams.push(val);
          plotUpdates.push(`${col} = $${plotParams.length}`);
        }
      };

      addPlotField('plot_title', data.plot_title);
      addPlotField('survey_no', data.survey_no);
      if (data.boundary_coords) {
        const { latitude, longitude } = computePolygonCentroid(data.boundary_coords);
        const areaAcres = sqMetersToAcres(
          computePolygonAreaSqMeters(data.boundary_coords)
        );
        addPlotField('latitude', latitude);
        addPlotField('longitude', longitude);
        addPlotField('area_acres', areaAcres);
        plotParams.push(JSON.stringify(data.boundary_coords));
        plotUpdates.push(`boundary_coords = $${plotParams.length}::jsonb`);
      }
      if (newPlotPhotoUrl) addPlotField('plot_photo_url', newPlotPhotoUrl);

      if (plotUpdates.length > 0) {
        plotParams.push(plotId);
        await client.query(
          `UPDATE plots SET ${plotUpdates.join(', ')}, updated_at = NOW() WHERE id = $${plotParams.length}`,
          plotParams
        );
      }

      const farmerUpdates = [];
      const farmerParams = [];
      const addFarmerField = (col, val) => {
        if (val !== undefined) {
          farmerParams.push(val);
          farmerUpdates.push(`${col} = $${farmerParams.length}`);
        }
      };

      addFarmerField('name', data.farmer_name);
      addFarmerField('phone', data.phone);
      if (data.aadhaar) {
        addFarmerField('aadhaar_encrypted', encryptAadhaar(data.aadhaar));
        addFarmerField('aadhaar_last4', data.aadhaar.slice(-4));
        addFarmerField('aadhaar_hash', hashAadhaar(data.aadhaar));
      }
      if (newSignatureUrl) addFarmerField('signature_url', newSignatureUrl);

      if (farmerUpdates.length > 0) {
        farmerParams.push(existing.farmer_id);
        await client.query(
          `UPDATE farmers SET ${farmerUpdates.join(', ')}, updated_at = NOW() WHERE id = $${farmerParams.length}`,
          farmerParams
        );
      }
    });

    if (newPlotPhotoUrl) await removeUploadedFile(existing.plot_photo_url);
    if (newSignatureUrl) await removeUploadedFile(existing.signature_url);

    return await getPlotById(plotId);
  } catch (err) {
    await Promise.all([
      removeUploadedFile(newPlotPhotoUrl),
      removeUploadedFile(newSignatureUrl),
    ]);
    throw err;
  }
}

export async function deletePlot(plotId, officerId = null) {
  const existingRes = await query(
    `SELECT p.id, p.farmer_id, p.field_officer_id, p.plot_photo_url, f.signature_url
     FROM plots p
     JOIN farmers f ON f.id = p.farmer_id
     WHERE p.id = $1`,
    [plotId]
  );

  const existing = existingRes.rows[0];
  if (!existing) {
    throw createHttpError(404, 'Plot registration not found');
  }
  if (officerId && existing.field_officer_id !== officerId) {
    throw createHttpError(403, 'Forbidden: you can only delete plots you registered');
  }

  let deletedFarmerSignature = null;

  await withTransaction(async (client) => {
    await client.query('DELETE FROM plots WHERE id = $1', [plotId]);

    const remainingRes = await client.query(
      'SELECT COUNT(*)::int AS count FROM plots WHERE farmer_id = $1',
      [existing.farmer_id]
    );

    if (remainingRes.rows[0].count === 0) {
      await client.query('DELETE FROM farmers WHERE id = $1', [existing.farmer_id]);
      deletedFarmerSignature = existing.signature_url;
    }
  });

  await Promise.all([
    removeUploadedFile(existing.plot_photo_url),
    removeUploadedFile(deletedFarmerSignature),
  ]);
}

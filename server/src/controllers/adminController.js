import bcrypt from 'bcryptjs';
import { query, withTransaction } from '../config/db.js';
import {
  deletePlot,
  getPlotById,
  listPlots,
  updatePlot,
} from '../services/plotService.js';
import { maskAadhaar } from '../utils/crypto.js';
import {
  createOfficerSchema,
  reassignFarmerSchema,
  updateOfficerSchema,
  updatePlotSchema,
} from '../utils/validators.js';

export async function listOfficers(req, res, next) {
  try {
    const { rows } = await query(
      `SELECT
         u.id,
         u.name,
         u.email,
         u.phone,
         u.is_active,
         u.created_at,
         COUNT(DISTINCT f.id)::int AS farmer_count,
         COUNT(DISTINCT p.id)::int AS plot_count
       FROM users u
       LEFT JOIN farmers f ON f.field_officer_id = u.id
       LEFT JOIN plots p ON p.field_officer_id = u.id
       WHERE u.role = 'field_officer'
       GROUP BY u.id
       ORDER BY u.created_at DESC`
    );
    res.json({ officers: rows });
  } catch (err) {
    next(err);
  }
}

export async function createOfficer(req, res, next) {
  try {
    const data = createOfficerSchema.parse(req.body);
    const passwordHash = await bcrypt.hash(data.password, 10);

    const { rows } = await query(
      `INSERT INTO users (name, email, phone, password_hash, role)
       VALUES ($1, $2, $3, $4, 'field_officer')
       RETURNING id, name, email, phone, role, is_active, created_at`,
      [data.name, data.email, data.phone, passwordHash]
    );

    res.status(201).json({ officer: { ...rows[0], farmer_count: 0, plot_count: 0 } });
  } catch (err) {
    next(err);
  }
}

export async function updateOfficer(req, res, next) {
  try {
    const data = updateOfficerSchema.parse(req.body);
    const updates = [];
    const params = [];

    const addField = (col, val) => {
      if (val !== undefined) {
        params.push(val);
        updates.push(`${col} = $${params.length}`);
      }
    };

    addField('name', data.name);
    addField('email', data.email);
    addField('phone', data.phone);
    addField('is_active', data.is_active);

    if (data.password) {
      addField('password_hash', await bcrypt.hash(data.password, 10));
    }

    if (updates.length === 0) {
      return res.status(400).json({ error: 'No fields provided to update' });
    }

    params.push(req.params.id);
    const { rows } = await query(
      `UPDATE users
       SET ${updates.join(', ')}, updated_at = NOW()
       WHERE id = $${params.length} AND role = 'field_officer'
       RETURNING id, name, email, phone, role, is_active, created_at`,
      params
    );

    if (!rows[0]) {
      return res.status(404).json({ error: 'Field officer not found' });
    }

    res.json({ officer: rows[0] });
  } catch (err) {
    next(err);
  }
}

export async function deleteOfficer(req, res, next) {
  try {
    const countRes = await query(
      'SELECT COUNT(*)::int AS count FROM farmers WHERE field_officer_id = $1',
      [req.params.id]
    );

    if (countRes.rows[0].count > 0) {
      return res.status(400).json({
        error:
          'Cannot delete officer with assigned farmers. Reassign their farmers first or deactivate the officer.',
      });
    }

    const { rowCount } = await query(
      "DELETE FROM users WHERE id = $1 AND role = 'field_officer'",
      [req.params.id]
    );

    if (rowCount === 0) {
      return res.status(404).json({ error: 'Field officer not found' });
    }

    res.json({ message: 'Field officer deleted successfully' });
  } catch (err) {
    next(err);
  }
}

export async function getOfficerFarmers(req, res, next) {
  try {
    const officerRes = await query(
      "SELECT id, name, email, phone, is_active, created_at FROM users WHERE id = $1 AND role = 'field_officer'",
      [req.params.id]
    );

    if (!officerRes.rows[0]) {
      return res.status(404).json({ error: 'Field officer not found' });
    }

    const farmersRes = await query(
      `SELECT id, name, phone, aadhaar_last4, signature_url, created_at
       FROM farmers
       WHERE field_officer_id = $1
       ORDER BY created_at DESC`,
      [req.params.id]
    );

    const plots = await listPlots({ officerId: req.params.id });

    const farmers = farmersRes.rows.map((f) => ({
      id: f.id,
      name: f.name,
      phone: f.phone,
      aadhaar_masked: maskAadhaar(f.aadhaar_last4),
      signature_url: f.signature_url,
      created_at: f.created_at,
      plots: plots.filter((p) => p.farmer.id === f.id),
    }));

    res.json({
      officer: officerRes.rows[0],
      farmers,
      plots,
    });
  } catch (err) {
    next(err);
  }
}

export async function reassignFarmer(req, res, next) {
  try {
    const { field_officer_id: newOfficerId } = reassignFarmerSchema.parse(req.body);

    const targetRes = await query(
      "SELECT id, name FROM users WHERE id = $1 AND role = 'field_officer' AND is_active = TRUE",
      [newOfficerId]
    );
    if (!targetRes.rows[0]) {
      return res.status(400).json({ error: 'Target field officer not found or inactive' });
    }

    const updated = await withTransaction(async (client) => {
      const farmerRes = await client.query(
        'UPDATE farmers SET field_officer_id = $1, updated_at = NOW() WHERE id = $2 RETURNING id, name',
        [newOfficerId, req.params.id]
      );
      if (!farmerRes.rows[0]) {
        return null;
      }
      await client.query(
        'UPDATE plots SET field_officer_id = $1, updated_at = NOW() WHERE farmer_id = $2',
        [newOfficerId, req.params.id]
      );
      return farmerRes.rows[0];
    });

    if (!updated) {
      return res.status(404).json({ error: 'Farmer not found' });
    }

    res.json({
      message: `Reassigned ${updated.name} to ${targetRes.rows[0].name}`,
    });
  } catch (err) {
    next(err);
  }
}

export async function listAllPlots(req, res, next) {
  try {
    const plots = await listPlots({
      officerId: req.query.officer_id || null,
      search: req.query.search || '',
    });
    res.json({ plots });
  } catch (err) {
    next(err);
  }
}

export async function getAnyPlotDetail(req, res, next) {
  try {
    const plot = await getPlotById(req.params.id);
    res.json({ plot });
  } catch (err) {
    next(err);
  }
}

export async function adminUpdatePlot(req, res, next) {
  try {
    const data = updatePlotSchema.parse(req.body);
    const plot = await updatePlot({
      plotId: req.params.id,
      officerId: null,
      data,
      plotPhotoFile: req.files?.plot_photo?.[0],
      signatureFile: req.files?.signature?.[0],
    });
    res.json({ plot });
  } catch (err) {
    next(err);
  }
}

export async function adminDeletePlot(req, res, next) {
  try {
    await deletePlot(req.params.id, null);
    res.json({ message: 'Plot deleted successfully' });
  } catch (err) {
    next(err);
  }
}

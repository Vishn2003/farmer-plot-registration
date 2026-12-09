import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import bcrypt from 'bcryptjs';
import { pool, query } from '../config/db.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

/**
 * Apply schema.sql and seed default admin & field officer accounts if none exist.
 */
export async function initDatabase() {
  const schemaPath = path.join(__dirname, 'schema.sql');
  const schemaSql = await fs.readFile(schemaPath, 'utf8');
  await pool.query(schemaSql);

  const { rows } = await query('SELECT COUNT(*)::int AS count FROM users');
  if (rows[0].count === 0) {
    const adminHash = await bcrypt.hash('Admin@123', 10);
    const officerHash = await bcrypt.hash('Officer@123', 10);

    await query(
      `INSERT INTO users (name, email, phone, password_hash, role)
       VALUES
         ($1, $2, $3, $4, 'admin'),
         ($5, $6, $7, $8, 'field_officer')`,
      [
        'System Admin',
        'admin@farmerplot.local',
        '9000000001',
        adminHash,
        'Ramesh Kumar',
        'officer@farmerplot.local',
        '9000000002',
        officerHash,
      ]
    );
    console.log('Seeded default accounts:');
    console.log('  Admin:         admin@farmerplot.local / Admin@123');
    console.log('  Field Officer: officer@farmerplot.local / Officer@123');
  } else {
    console.log('Database schema verified; existing users preserved.');
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url))) {
  initDatabase()
    .then(() => {
      console.log('Database initialization complete.');
      process.exit(0);
    })
    .catch((err) => {
      console.error('Database initialization failed:', err.message);
      process.exit(1);
    });
}

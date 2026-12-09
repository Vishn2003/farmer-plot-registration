# AgriPlot — Farmer Plot Registration: Complete Project & Code Documentation

This document explains the **root folder**, **full project structure**, **tech stack**, **database schema**, and **every backend and frontend module with its source code**.

---

## 1. Root Folder & Project Structure

The project root lives at `farmer-plot-registration/` and follows a **monorepo-style client/server split**:

```text
farmer-plot-registration/
├── .gitignore                        # Ignores node_modules, .env files, dist/, and uploaded media
├── README.md                         # Quickstart setup & run instructions
├── PROJECT_DOCUMENTATION.md          # Complete architecture, stack, and module-by-module guide
│
├── client/                           # Frontend — React 19 + Vite 8 SPA
│   ├── .env                          # Frontend env vars (VITE_GOOGLE_MAPS_API_KEY)
│   ├── .env.example                  # Template for frontend env vars
│   ├── index.html                    # Root HTML shell mounting #root -> src/main.jsx
│   ├── package.json                  # Frontend dependencies & scripts (dev, build, preview)
│   ├── vite.config.js                # Vite React plugin + /api & /uploads dev proxy to port 5000
│   └── src/
│       ├── main.jsx                  # React entry point
│       ├── App.jsx                   # Router & role-protected routes (/login, /officer/*, /admin/*)
│       ├── index.css                 # Global design tokens, responsive layout, tables, modals, maps
│       ├── api/
│       │   └── client.js             # Axios instance, JWT Bearer interceptor, API error formatter
│       ├── context/
│       │   └── AuthContext.jsx       # Global user session state, login(), logout()
│       ├── components/
│       │   ├── Navbar.jsx            # Top navigation bar with role badge & logout
│       │   ├── ProtectedRoute.jsx    # Route guard checking auth & allowedRole
│       │   ├── PlotMap.jsx           # Dual-mode GPS Pin map (Google Maps + Leaflet fallback)
│       │   └── SignaturePad.jsx      # HTML5 Canvas digital signature capture (PNG Blob)
│       └── pages/
│           ├── Login.jsx             # Email/password login + demo quick-fill buttons
│           ├── officer/
│           │   ├── OfficerDashboard.jsx  # Field Officer plot list, search, stats, CRUD actions
│           │   ├── PlotForm.jsx          # Create/Edit Farmer & Plot registration form
│           │   └── PlotDetails.jsx       # Land detail view (map pin, photo, farmer, signature)
│           └── admin/
│               ├── AdminDashboard.jsx    # Field Officer CRUD + System-wide plots tab
│               └── OfficerFarmers.jsx    # View officer's assigned farmers & reassign farmers
│
└── server/                           # Backend — Node.js + Express + PostgreSQL REST API
    ├── .env                          # Backend env vars (PORT, DATABASE_URL, JWT_SECRET, AADHAAR_ENCRYPTION_KEY)
    ├── .env.example                  # Template for backend env vars
    ├── package.json                  # Backend dependencies & scripts (start, dev, db:init, test)
    ├── uploads/                      # Local file storage served at /uploads
    │   ├── photos/                   # Uploaded farmer plot photos
    │   └── signatures/               # Captured farmer digital signatures (PNG)
    ├── tests/
    │   ├── app.test.js               # HTTP smoke & auth-guard integration tests
    │   └── crypto_and_validators.test.js # Unit tests for Aadhaar crypto & Zod schemas
    └── src/
        ├── index.js                  # Server bootstrap: initializes DB schema/seed, starts HTTP listener
        ├── app.js                    # Express app setup: Helmet, CORS, JSON, /uploads, routes, errorHandler
        ├── config/
        │   ├── env.js                # Loads server/.env and exports typed config object
        │   └── db.js                 # PostgreSQL connection pool & withTransaction() helper
        ├── db/
        │   ├── schema.sql            # PostgreSQL DDL (pgcrypto, enum, users, farmers, plots, indexes)
        │   └── init.js               # Runs schema.sql & seeds default Admin & Field Officer users
        ├── middleware/
        │   ├── auth.js               # authenticate() JWT verifier & authorize() RBAC middleware
        │   ├── upload.js             # Multer disk storage for plot_photo & signature + cleanup helper
        │   └── errorHandler.js       # Global Express error translator (Zod, Multer, Postgres codes)
        ├── utils/
        │   ├── crypto.js             # AES-256-GCM Aadhaar encryption, SHA-256 hashing, masking
        │   └── validators.js         # Zod schemas for login, officers, registrations, updates
        ├── services/
        │   └── plotService.js        # Shared transactional CRUD & ownership logic for farmers/plots
        ├── controllers/
        │   ├── authController.js     # login() & me() handlers
        │   ├── officerController.js  # Field Officer route handlers (scoped to req.user.id)
        │   └── adminController.js    # Admin handlers (officers CRUD, reassign, all plots CRUD)
        └── routes/
            ├── auth.routes.js        # /api/auth/*
            ├── officer.routes.js     # /api/officer/*
            └── admin.routes.js       # /api/admin/*
```

### Root Folder Files
- **`.gitignore`**: Keeps secrets (`.env`), installed packages (`node_modules/`), production bundles (`dist/`), and user-uploaded images (`server/uploads/photos/*`, `server/uploads/signatures/*`) out of Git.
- **`README.md`**: Quickstart commands for creating the PostgreSQL database, seeding demo accounts, starting both servers, and adding a Google Maps key later.
- **`client/`**: Completely independent React Single-Page Application (SPA). In development, Vite proxies `/api` and `/uploads` requests to `http://localhost:5000` so the browser talks to one origin.
- **`server/`**: Completely independent Node.js REST API + static file server for uploaded plot photos and signatures.

---

## 2. Tech Stack Explained

### Frontend (`client/`)
| Technology | Version | Role in This Project |
| :--- | :--- | :--- |
| **React & React DOM** | `^19.3.1` | Component-based UI for Admin and Field Officer workflows. |
| **Vite + `@vitejs/plugin-react`** | `^8.4.0` / `^6.3.1` | Fast dev server with Hot Module Replacement, production bundler, and `/api` + `/uploads` proxy to Express. |
| **React Router DOM** | `^7.18.7` | Client-side routing with role-specific protected routes (`/officer/*` and `/admin/*`). |
| **Axios** | `^1.22.0` | HTTP client with automatic JWT `Authorization: Bearer` header injection and `multipart/form-data` uploads. |
| **`@react-google-maps/api`** | `^2.20.8` | Interactive Google Maps view & draggable GPS marker when `VITE_GOOGLE_MAPS_API_KEY` is provided. |
| **Leaflet** | `^1.9.4` | Zero-key interactive fallback map using OpenStreetMap & Esri Satellite tiles when no Google Maps key is configured yet. |
| **`react-signature-canvas`** | `^1.1.0-alpha.2` | HTML5 canvas pad for capturing farmer digital signatures via touch or mouse and exporting PNG blobs. |
| **`lucide-react`** | `^1.87.0` | Clean SVG icons across dashboards, buttons, and forms. |

### Backend (`server/`)
| Technology | Version | Role in This Project |
| :--- | :--- | :--- |
| **Node.js (ESM)** | `v26.14.0` | Runtime running native ES Modules (`"type": "module"`) and built-in `node --test` runner. |
| **Express** | `^4.21.2` | REST API routing, middleware pipeline, and static serving of `/uploads`. |
| **PostgreSQL (`pg`)** | `^8.14.1` | Connection pool (`pg.Pool`) and ACID transactions (`BEGIN`/`COMMIT`/`ROLLBACK`) for multi-table farmer + plot writes. |
| **`bcryptjs`** | `^3.0.2` | Password hashing and verification for Admin and Field Officer accounts. |
| **`jsonwebtoken`** | `^9.0.2` | Stateless JWT authentication tokens carrying user ID (`sub`) and role (`admin` / `field_officer`). |
| **`multer`** | `^2.5.0` | Parses `multipart/form-data` for simultaneous `plot_photo` and `signature` image uploads. |
| **`zod`** | `^3.24.2` | Runtime schema validation for phone numbers, 12-digit Aadhaar, GPS coordinates, and officer inputs. |
| **`helmet` & `cors`** | `^8.1.0` / `^2.8.5` | Security headers (allowing cross-origin uploaded images) and origin-restricted CORS. |
| **`dotenv`** | `^16.4.7` | Loads environment configuration from `server/.env`. |

### Database (`PostgreSQL`)
- **PostgreSQL 17** with **`pgcrypto`** (`gen_random_uuid()`) for UUID primary keys, custom `user_role` ENUM, relational integrity (`farmers.field_officer_id -> users.id`, `plots.farmer_id -> farmers.id`), and B-tree indexes on foreign keys and `survey_no`.

---

## 3. High-Level Request Flow

```mermaid
flowchart LR
  UI["React SPA (Vite :5173)"] -->|"Proxy /api & /uploads"| API["Express API (:5000)"]
  API -->|"1. Helmet + CORS"| MW["Middleware"]
  MW -->|"2. authenticate() + authorize()"| CTRL["Controllers"]
  MW -->|"3. uploadRegistrationFiles (Multer)"| DISK["server/uploads/{photos,signatures}"]
  CTRL -->|"4. Zod Validation & AES-256 Crypto"| SVC["plotService / Queries"]
  SVC -->|"5. ACID Transactions (pg)"| DB[("PostgreSQL: users, farmers, plots")]
```

---

## 4. Database Layer (`server/src/db/`)

### 4.1 `server/src/db/schema.sql`
Defines the database extension, role enum, three core tables (`users`, `farmers`, `plots`), and lookup indexes.
- `farmers` stores `aadhaar_encrypted` (recoverable), `aadhaar_last4` (for UI masking `XXXX-XXXX-1234`), and `aadhaar_hash` (SHA-256 `UNIQUE` index for duplicate detection without exposing raw Aadhaar).
- `plots` links each land plot to both `farmer_id` (`ON DELETE CASCADE`) and `field_officer_id` (`ON DELETE RESTRICT`), enabling one farmer to own multiple plots.

```sql
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'user_role') THEN
    CREATE TYPE user_role AS ENUM ('admin', 'field_officer');
  END IF;
END
$$;

CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(120) NOT NULL,
  email VARCHAR(150) UNIQUE NOT NULL,
  phone VARCHAR(15) UNIQUE,
  password_hash TEXT NOT NULL,
  role user_role NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS farmers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  field_officer_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  name VARCHAR(120) NOT NULL,
  phone VARCHAR(15) NOT NULL,
  aadhaar_encrypted TEXT NOT NULL,
  aadhaar_last4 CHAR(4) NOT NULL,
  aadhaar_hash CHAR(64) UNIQUE NOT NULL,
  signature_url TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS plots (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  farmer_id UUID NOT NULL REFERENCES farmers(id) ON DELETE CASCADE,
  field_officer_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  plot_title VARCHAR(150) NOT NULL,
  survey_no VARCHAR(80) NOT NULL,
  latitude DECIMAL(10, 7) NOT NULL,
  longitude DECIMAL(10, 7) NOT NULL,
  plot_photo_url TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_farmers_officer ON farmers(field_officer_id);
CREATE INDEX IF NOT EXISTS idx_plots_officer ON plots(field_officer_id);
CREATE INDEX IF NOT EXISTS idx_plots_farmer ON plots(farmer_id);
CREATE INDEX IF NOT EXISTS idx_plots_survey_no ON plots(survey_no);
```

### 4.2 `server/src/db/init.js`
Idempotently runs `schema.sql` and seeds a default Admin (`admin@farmerplot.local` / `Admin@123`) and Field Officer (`officer@farmerplot.local` / `Officer@123`) if the `users` table is empty. Can be run standalone via `npm run db:init` or called automatically on server startup.

```javascript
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
```

---

## 5. Backend Modules (`server/src/`)

### 5.1 Configuration (`server/src/config/`)

#### `env.js`
Loads `server/.env` relative to the file location and provides defaults for local development.

```javascript
import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

export const env = {
  port: Number(process.env.PORT || 5000),
  clientOrigin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
  databaseUrl:
    process.env.DATABASE_URL ||
    'postgresql://postgres:postgres@localhost:5432/farmer_plot_db',
  jwtSecret:
    process.env.JWT_SECRET || 'dev-farmer-plot-jwt-secret-change-in-prod',
  aadhaarKeyHex:
    process.env.AADHAAR_ENCRYPTION_KEY ||
    '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef',
};
```

#### `db.js`
Creates a shared `pg.Pool` and provides `query()` for single queries and `withTransaction()` for atomic multi-table operations (such as creating/deleting a farmer + plot together).

```javascript
import pg from 'pg';
import { env } from './env.js';

const { Pool } = pg;

export const pool = new Pool({
  connectionString: env.databaseUrl,
});

export function query(text, params) {
  return pool.query(text, params);
}

/**
 * Execute multiple queries inside a single PostgreSQL transaction.
 */
export async function withTransaction(fn) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await fn(client);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}
```

---

### 5.2 Utilities (`server/src/utils/`)

#### `crypto.js`
Handles Aadhaar privacy using Node's native `node:crypto`:
- **AES-256-GCM** authenticated encryption (`iv:authTag:ciphertext`) so raw Aadhaar numbers are never stored in plaintext.
- **SHA-256** deterministic hashing so duplicate Aadhaar registrations are caught without decrypting every row.
- **Masking** (`XXXX-XXXX-1234`) for safe UI and API responses.

```javascript
import crypto from 'node:crypto';
import { env } from '../config/env.js';

function getKeyBuffer() {
  const key = Buffer.from(env.aadhaarKeyHex, 'hex');
  if (key.length !== 32) {
    throw new Error('AADHAAR_ENCRYPTION_KEY must be a 64-character hex string (32 bytes)');
  }
  return key;
}

/**
 * Encrypt a 12-digit Aadhaar string using AES-256-GCM.
 */
export function encryptAadhaar(aadhaar) {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', getKeyBuffer(), iv);
  const encrypted = Buffer.concat([cipher.update(aadhaar, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${iv.toString('hex')}:${tag.toString('hex')}:${encrypted.toString('hex')}`;
}

/**
 * Decrypt an encrypted Aadhaar payload.
 */
export function decryptAadhaar(payload) {
  const [ivHex, tagHex, dataHex] = payload.split(':');
  const decipher = crypto.createDecipheriv(
    'aes-256-gcm',
    getKeyBuffer(),
    Buffer.from(ivHex, 'hex')
  );
  decipher.setAuthTag(Buffer.from(tagHex, 'hex'));
  const decrypted = Buffer.concat([
    decipher.update(Buffer.from(dataHex, 'hex')),
    decipher.final(),
  ]);
  return decrypted.toString('utf8');
}

/**
 * Compute deterministic SHA-256 hash for duplicate Aadhaar detection.
 */
export function hashAadhaar(aadhaar) {
  return crypto.createHash('sha256').update(aadhaar).digest('hex');
}

/**
 * Format masked Aadhaar display from last 4 digits.
 */
export function maskAadhaar(last4) {
  return `XXXX-XXXX-${last4}`;
}
```

#### `validators.js`
Centralized Zod validation schemas enforcing 10-digit Indian mobile numbers, 12-digit Aadhaar numbers, valid latitude/longitude bounds, and Field Officer account rules.

```javascript
import { z } from 'zod';

const phoneSchema = z
  .string()
  .trim()
  .regex(/^[6-9]\d{9}$/, 'Phone number must be a valid 10-digit Indian mobile number');

const aadhaarSchema = z
  .string()
  .trim()
  .regex(/^\d{12}$/, 'Aadhaar number must be exactly 12 digits');

const coordLatitude = z.coerce
  .number()
  .min(-90, 'Latitude must be between -90 and 90')
  .max(90, 'Latitude must be between -90 and 90');

const coordLongitude = z.coerce
  .number()
  .min(-180, 'Longitude must be between -180 and 180')
  .max(180, 'Longitude must be between -180 and 180');

export const loginSchema = z.object({
  email: z.string().trim().email('Valid email is required').toLowerCase(),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

export const createOfficerSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(120),
  email: z.string().trim().email('Valid email is required').toLowerCase(),
  phone: phoneSchema,
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

export const updateOfficerSchema = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  email: z.string().trim().email().toLowerCase().optional(),
  phone: phoneSchema.optional(),
  password: z.string().min(6).optional(),
  is_active: z.boolean().optional(),
});

export const registrationSchema = z.object({
  farmer_name: z.string().trim().min(2, 'Farmer name is required').max(120),
  phone: phoneSchema,
  aadhaar: aadhaarSchema,
  plot_title: z.string().trim().min(2, 'Plot title is required').max(150),
  survey_no: z.string().trim().min(1, 'Plot survey number is required').max(80),
  latitude: coordLatitude,
  longitude: coordLongitude,
});

export const updatePlotSchema = z.object({
  farmer_name: z.string().trim().min(2).max(120).optional(),
  phone: phoneSchema.optional(),
  aadhaar: aadhaarSchema.optional(),
  plot_title: z.string().trim().min(2).max(150).optional(),
  survey_no: z.string().trim().min(1).max(80).optional(),
  latitude: coordLatitude.optional(),
  longitude: coordLongitude.optional(),
});

export const reassignFarmerSchema = z.object({
  field_officer_id: z.string().uuid('Valid field_officer_id is required'),
});
```

---

### 5.3 Middleware (`server/src/middleware/`)

#### `auth.js`
- `authenticate`: Verifies the JWT signature and checks PostgreSQL on every request so deactivated officers are immediately locked out even if their token hasn't expired.
- `authorize(...allowedRoles)`: Enforces Role-Based Access Control (RBAC).

```javascript
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { query } from '../config/db.js';

/**
 * Verify Bearer JWT and attach active user record to req.user.
 */
export async function authenticate(req, res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    if (!authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    const token = authHeader.slice(7);
    const decoded = jwt.verify(token, env.jwtSecret);

    const { rows } = await query(
      'SELECT id, name, email, phone, role, is_active FROM users WHERE id = $1',
      [decoded.sub]
    );

    const user = rows[0];
    if (!user || !user.is_active) {
      return res.status(401).json({ error: 'Invalid or deactivated account' });
    }

    req.user = user;
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
}

/**
 * Restrict route access to specified user roles.
 */
export function authorize(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      return res.status(403).json({ error: 'Forbidden: insufficient permissions' });
    }
    next();
  };
}
```

#### `upload.js`
Configures Multer disk storage for `plot_photo` (`uploads/photos/`) and `signature` (`uploads/signatures/`), restricts MIME types (`JPEG`, `PNG`, `WebP`) and max file size (`5 MB`), and provides `removeUploadedFile()` with path-traversal protection to clean up replaced or deleted images.

```javascript
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import multer from 'multer';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const uploadsRoot = path.resolve(__dirname, '../../uploads');

const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
]);

const FIELD_SUBDIRS = {
  plot_photo: 'photos',
  signature: 'signatures',
};

const storage = multer.diskStorage({
  destination: async (req, file, cb) => {
    const subdir = FIELD_SUBDIRS[file.fieldname];
    if (!subdir) {
      return cb(new Error(`Unexpected upload field: ${file.fieldname}`));
    }
    const targetDir = path.join(uploadsRoot, subdir);
    try {
      await fs.mkdir(targetDir, { recursive: true });
      cb(null, targetDir);
    } catch (err) {
      cb(err);
    }
  },
  filename: (req, file, cb) => {
    const ext =
      file.mimetype === 'image/png'
        ? '.png'
        : file.mimetype === 'image/webp'
          ? '.webp'
          : '.jpg';
    const uniqueName = `${Date.now()}-${crypto.randomUUID()}${ext}`;
    cb(null, uniqueName);
  },
});

export const uploadRegistrationFiles = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (!ALLOWED_MIME_TYPES.has(file.mimetype)) {
      return cb(new Error('Only JPEG, PNG, and WebP images are allowed'));
    }
    cb(null, true);
  },
}).fields([
  { name: 'plot_photo', maxCount: 1 },
  { name: 'signature', maxCount: 1 },
]);

/**
 * Convert an uploaded Multer file into a public relative URL (/uploads/...).
 */
export function toUploadUrl(file) {
  const subdir = FIELD_SUBDIRS[file.fieldname];
  return `/uploads/${subdir}/${file.filename}`;
}

/**
 * Safely delete an uploaded file given its /uploads/... URL.
 */
export async function removeUploadedFile(fileUrl) {
  if (!fileUrl || !fileUrl.startsWith('/uploads/')) return;
  const relative = fileUrl.slice('/uploads/'.length);
  const fullPath = path.resolve(uploadsRoot, relative);
  if (!fullPath.startsWith(uploadsRoot)) return;
  try {
    await fs.unlink(fullPath);
  } catch {
    // Ignore missing files during cleanup
  }
}
```

#### `errorHandler.js`
Translates Zod validation errors (`400`), Multer upload errors (`400`), PostgreSQL unique/FK violations (`409`/`400`), and application HTTP errors into consistent JSON responses.

```javascript
import multer from 'multer';
import { ZodError } from 'zod';

/**
 * Express global error handler translating validation, upload, and DB errors cleanly.
 */
export function errorHandler(err, req, res, _next) {
  if (err instanceof ZodError) {
    return res.status(400).json({
      error: 'Validation failed',
      details: err.errors.map((e) => ({
        field: e.path.join('.'),
        message: e.message,
      })),
    });
  }

  if (err instanceof multer.MulterError) {
    return res.status(400).json({ error: `File upload error: ${err.message}` });
  }

  if (err?.code === '23505') {
    return res.status(409).json({
      error: 'A record with this email, phone, or Aadhaar already exists',
    });
  }

  if (err?.code === '23503') {
    return res.status(400).json({
      error: 'Cannot complete operation due to linked records',
    });
  }

  if (err?.message?.includes('Only JPEG, PNG') || err?.message?.includes('Unexpected upload field')) {
    return res.status(400).json({ error: err.message });
  }

  console.error(err);
  return res.status(err.status || 500).json({
    error: err.message || 'Internal server error',
  });
}
```

---

### 5.4 Services (`server/src/services/`)

#### `plotService.js`
Shared business logic used by both Field Officer and Admin controllers so query formatting, transactional writes, file cleanup on rollback, and ownership checks are never duplicated:
- **`listPlots` / `getPlotById`**: Joins `plots`, `farmers`, and `users`; scopes by `officerId` when called by a Field Officer.
- **`createRegistration`**: Wraps farmer + plot creation in a PostgreSQL transaction. If the farmer's Aadhaar already exists under the *same* officer, it adds the new plot to that farmer; if it belongs to *another* officer, it throws `409 Conflict`. Cleans up uploaded files if anything fails.
- **`updatePlot`**: Selectively updates plot and farmer fields inside a transaction and removes superseded photo/signature files after commit.
- **`deletePlot`**: Deletes the plot and automatically deletes the parent farmer record if they have zero remaining plots.

```javascript
import { query, withTransaction } from '../config/db.js';
import { removeUploadedFile, toUploadUrl } from '../middleware/upload.js';
import { encryptAadhaar, hashAadhaar, maskAadhaar } from '../utils/crypto.js';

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

  let oldSignatureToRemove = null;

  try {
    const createdPlotId = await withTransaction(async (client) => {
      const existingFarmerRes = await client.query(
        'SELECT id, field_officer_id, signature_url FROM farmers WHERE aadhaar_hash = $1',
        [aadhaarHash]
      );

      let farmerId;
      if (existingFarmerRes.rows[0]) {
        const existing = existingFarmerRes.rows[0];
        if (existing.field_officer_id !== officerId) {
          throw createHttpError(
            409,
            'A farmer with this Aadhaar number is already registered under another field officer'
          );
        }
        oldSignatureToRemove = existing.signature_url;
        await client.query(
          `UPDATE farmers
           SET name = $1, phone = $2, signature_url = $3, updated_at = NOW()
           WHERE id = $4`,
          [data.farmer_name, data.phone, signatureUrl, existing.id]
        );
        farmerId = existing.id;
      } else {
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
        farmerId = farmerRes.rows[0].id;
      }

      const plotRes = await client.query(
        `INSERT INTO plots
           (farmer_id, field_officer_id, plot_title, survey_no, latitude, longitude, plot_photo_url)
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         RETURNING id`,
        [
          farmerId,
          officerId,
          data.plot_title,
          data.survey_no,
          data.latitude,
          data.longitude,
          plotPhotoUrl,
        ]
      );

      return plotRes.rows[0].id;
    });

    if (oldSignatureToRemove) {
      await removeUploadedFile(oldSignatureToRemove);
    }

    return await getPlotById(createdPlotId);
  } catch (err) {
    await Promise.all([
      removeUploadedFile(plotPhotoUrl),
      removeUploadedFile(signatureUrl),
    ]);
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
      addPlotField('latitude', data.latitude);
      addPlotField('longitude', data.longitude);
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
```

---

### 5.5 Controllers (`server/src/controllers/`)

#### `authController.js`
Handles user login (validating email, password, and active status, then issuing a 12-hour JWT) and `/me` session hydration.

```javascript
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { query } from '../config/db.js';
import { env } from '../config/env.js';
import { loginSchema } from '../utils/validators.js';

export async function login(req, res, next) {
  try {
    const { email, password } = loginSchema.parse(req.body);

    const { rows } = await query(
      'SELECT id, name, email, phone, password_hash, role, is_active FROM users WHERE email = $1',
      [email]
    );

    const user = rows[0];
    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    if (!user.is_active) {
      return res.status(403).json({ error: 'Account is deactivated. Contact Admin.' });
    }

    const validPassword = await bcrypt.compare(password, user.password_hash);
    if (!validPassword) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const token = jwt.sign({ sub: user.id, role: user.role }, env.jwtSecret, {
      expiresIn: '12h',
    });

    res.json({
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function me(req, res) {
  res.json({ user: req.user });
}
```

#### `officerController.js`
Exposes Field Officer CRUD endpoints, passing `req.user.id` into `plotService` so officers can only access and mutate their own registered farmers/plots.

```javascript
import {
  createRegistration,
  deletePlot,
  getPlotById,
  listPlots,
  updatePlot,
} from '../services/plotService.js';
import { registrationSchema, updatePlotSchema } from '../utils/validators.js';

export async function getMyPlots(req, res, next) {
  try {
    const plots = await listPlots({
      officerId: req.user.id,
      search: req.query.search || '',
    });
    res.json({ plots });
  } catch (err) {
    next(err);
  }
}

export async function getMyPlotDetail(req, res, next) {
  try {
    const plot = await getPlotById(req.params.id, req.user.id);
    res.json({ plot });
  } catch (err) {
    next(err);
  }
}

export async function registerFarmerPlot(req, res, next) {
  try {
    const data = registrationSchema.parse(req.body);
    const plot = await createRegistration({
      officerId: req.user.id,
      data,
      plotPhotoFile: req.files?.plot_photo?.[0],
      signatureFile: req.files?.signature?.[0],
    });
    res.status(201).json({ plot });
  } catch (err) {
    next(err);
  }
}

export async function updateMyPlot(req, res, next) {
  try {
    const data = updatePlotSchema.parse(req.body);
    const plot = await updatePlot({
      plotId: req.params.id,
      officerId: req.user.id,
      data,
      plotPhotoFile: req.files?.plot_photo?.[0],
      signatureFile: req.files?.signature?.[0],
    });
    res.json({ plot });
  } catch (err) {
    next(err);
  }
}

export async function deleteMyPlot(req, res, next) {
  try {
    await deletePlot(req.params.id, req.user.id);
    res.json({ message: 'Plot registration deleted successfully' });
  } catch (err) {
    next(err);
  }
}
```

#### `adminController.js`
Provides Field Officer CRUD (`listOfficers`, `createOfficer`, `updateOfficer`, `deleteOfficer`), officer-to-farmer drilldown (`getOfficerFarmers`), farmer reassignment (`reassignFarmer`), and unscoped plot management (`listAllPlots`, `getAnyPlotDetail`, `adminUpdatePlot`, `adminDeletePlot`).

```javascript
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
```

---

### 5.6 Routes & App Entry (`server/src/routes/`, `app.js`, `index.js`)

#### `auth.routes.js`
```javascript
import { Router } from 'express';
import { login, me } from '../controllers/authController.js';
import { authenticate } from '../middleware/auth.js';

const router = Router();

router.post('/login', login);
router.get('/me', authenticate, me);

export default router;
```

#### `officer.routes.js`
```javascript
import { Router } from 'express';
import {
  deleteMyPlot,
  getMyPlotDetail,
  getMyPlots,
  registerFarmerPlot,
  updateMyPlot,
} from '../controllers/officerController.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { uploadRegistrationFiles } from '../middleware/upload.js';

const router = Router();

router.use(authenticate, authorize('field_officer'));

router.get('/plots', getMyPlots);
router.get('/plots/:id', getMyPlotDetail);
router.post('/registrations', uploadRegistrationFiles, registerFarmerPlot);
router.put('/plots/:id', uploadRegistrationFiles, updateMyPlot);
router.delete('/plots/:id', deleteMyPlot);

export default router;
```

#### `admin.routes.js`
```javascript
import { Router } from 'express';
import {
  adminDeletePlot,
  adminUpdatePlot,
  createOfficer,
  deleteOfficer,
  getAnyPlotDetail,
  getOfficerFarmers,
  listAllPlots,
  listOfficers,
  reassignFarmer,
  updateOfficer,
} from '../controllers/adminController.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { uploadRegistrationFiles } from '../middleware/upload.js';

const router = Router();

router.use(authenticate, authorize('admin'));

router.get('/officers', listOfficers);
router.post('/officers', createOfficer);
router.put('/officers/:id', updateOfficer);
router.delete('/officers/:id', deleteOfficer);
router.get('/officers/:id/farmers', getOfficerFarmers);

router.patch('/farmers/:id/reassign', reassignFarmer);

router.get('/plots', listAllPlots);
router.get('/plots/:id', getAnyPlotDetail);
router.put('/plots/:id', uploadRegistrationFiles, adminUpdatePlot);
router.delete('/plots/:id', adminDeletePlot);

export default router;
```

#### `app.js` & `index.js`
`app.js` wires security headers, CORS, JSON parsing, `/uploads` static serving, `/api/health`, route groups, and `errorHandler`. `index.js` initializes the database and starts the HTTP server.

```javascript
// server/src/app.js
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { env } from './config/env.js';
import { errorHandler } from './middleware/errorHandler.js';
import { uploadsRoot } from './middleware/upload.js';
import adminRoutes from './routes/admin.routes.js';
import authRoutes from './routes/auth.routes.js';
import officerRoutes from './routes/officer.routes.js';

export function createApp() {
  const app = express();

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    })
  );
  app.use(
    cors({
      origin: env.clientOrigin,
      credentials: true,
    })
  );
  app.use(express.json());
  app.use('/uploads', express.static(uploadsRoot));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/officer', officerRoutes);
  app.use('/api/admin', adminRoutes);

  app.use(errorHandler);
  return app;
}
```

```javascript
// server/src/index.js
import { createApp } from './app.js';
import { env } from './config/env.js';
import { initDatabase } from './db/init.js';

async function start() {
  try {
    await initDatabase();
  } catch (err) {
    console.warn(
      `Warning: Could not initialize PostgreSQL on startup (${err.message}). Verify DATABASE_URL in server/.env.`
    );
  }

  const app = createApp();
  app.listen(env.port, () => {
    console.log(`Server running on http://localhost:${env.port}`);
  });
}

start();
```

---

### 5.7 Backend Tests (`server/tests/`)

#### `crypto_and_validators.test.js`
```javascript
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  decryptAadhaar,
  encryptAadhaar,
  hashAadhaar,
  maskAadhaar,
} from '../src/utils/crypto.js';
import {
  createOfficerSchema,
  registrationSchema,
} from '../src/utils/validators.js';

test('Aadhaar encryption, decryption, hashing, and masking roundtrip', () => {
  const raw = '123456789012';
  const encrypted = encryptAadhaar(raw);
  assert.notEqual(encrypted, raw);
  assert.equal(decryptAadhaar(encrypted), raw);
  assert.equal(hashAadhaar(raw), hashAadhaar(raw));
  assert.equal(hashAadhaar(raw).length, 64);
  assert.equal(maskAadhaar(raw.slice(-4)), 'XXXX-XXXX-9012');
});

test('registrationSchema accepts valid farmer & plot payload', () => {
  const parsed = registrationSchema.parse({
    farmer_name: 'Suresh Reddy',
    phone: '9876543210',
    aadhaar: '123456789012',
    plot_title: 'North Paddy Field',
    survey_no: 'SY-104/2B',
    latitude: '17.385000',
    longitude: '78.486700',
  });
  assert.equal(parsed.latitude, 17.385);
  assert.equal(parsed.longitude, 78.4867);
});

test('registrationSchema rejects invalid Aadhaar and phone', () => {
  assert.throws(() =>
    registrationSchema.parse({
      farmer_name: 'Suresh',
      phone: '12345',
      aadhaar: '1234',
      plot_title: 'Plot A',
      survey_no: 'S1',
      latitude: 17.385,
      longitude: 78.4867,
    })
  );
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
```

#### `app.test.js`
```javascript
import assert from 'node:assert/strict';
import http from 'node:http';
import test from 'node:test';
import { createApp } from '../src/app.js';

function startTestServer() {
  const app = createApp();
  const server = http.createServer(app);
  return new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      resolve({ server, baseUrl: `http://127.0.0.1:${port}` });
    });
  });
}

test('GET /api/health returns ok', async () => {
  const { server, baseUrl } = await startTestServer();
  try {
    const res = await fetch(`${baseUrl}/api/health`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.status, 'ok');
  } finally {
    server.close();
  }
});

test('Protected officer and admin endpoints reject unauthenticated requests', async () => {
  const { server, baseUrl } = await startTestServer();
  try {
    const officerRes = await fetch(`${baseUrl}/api/officer/plots`);
    assert.equal(officerRes.status, 401);

    const adminRes = await fetch(`${baseUrl}/api/admin/officers`);
    assert.equal(adminRes.status, 401);
  } finally {
    server.close();
  }
});
```

---

## 6. Frontend Modules (`client/`)

### 6.1 Build & Entry (`vite.config.js`, `index.html`, `src/main.jsx`)

#### `client/vite.config.js`
Proxies `/api` and `/uploads` directly to `http://localhost:5000` so frontend components can use relative paths like `/api/officer/plots` and `/uploads/photos/...` cleanly.

```javascript
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:5000',
        changeOrigin: true,
      },
      '/uploads': {
        target: 'http://localhost:5000',
        changeOrigin: true,
      },
    },
  },
});
```

#### `client/index.html` & `client/src/main.jsx`
```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>AgriPlot — Farmer Plot Registration</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.jsx"></script>
  </body>
</html>
```

```jsx
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import './index.css';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>
);
```

---

### 6.2 API Client & Auth Context (`client/src/api/`, `client/src/context/`)

#### `client/src/api/client.js`
Creates an Axios instance that attaches the stored JWT (`agriplot_token`), clears invalid tokens on `401` (except during login), and extracts human-readable validation errors via `getApiError()`.

```javascript
import axios from 'axios';

export const api = axios.create({
  baseURL: '/api',
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('agriplot_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && !error.config?.url?.includes('/auth/login')) {
      localStorage.removeItem('agriplot_token');
    }
    return Promise.reject(error);
  }
);

export function getApiError(err, fallback = 'Something went wrong') {
  const data = err?.response?.data;
  if (data?.details?.length) {
    return data.details.map((d) => d.message).join(' • ');
  }
  return data?.error || err?.message || fallback;
}
```

#### `client/src/context/AuthContext.jsx`
Restores the user session on page reload via `GET /api/auth/me` and exposes `login()`, `logout()`, `user`, and `loading`.

```jsx
import { createContext, useContext, useEffect, useState } from 'react';
import { api } from '../api/client';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('agriplot_token');
    if (!token) {
      setLoading(false);
      return;
    }

    api
      .get('/auth/me')
      .then((res) => setUser(res.data.user))
      .catch(() => {
        localStorage.removeItem('agriplot_token');
        setUser(null);
      })
      .finally(() => setLoading(false));
  }, []);

  async function login(email, password) {
    const res = await api.post('/auth/login', { email, password });
    localStorage.setItem('agriplot_token', res.data.token);
    setUser(res.data.user);
    return res.data.user;
  }

  function logout() {
    localStorage.removeItem('agriplot_token');
    setUser(null);
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
```

---

### 6.3 Reusable Components (`client/src/components/`)

#### `ProtectedRoute.jsx`
Blocks unauthenticated access and redirects users who visit a route belonging to the other role.

```jsx
import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export function ProtectedRoute({ allowedRole, children }) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="container">
        <div className="card">Loading session...</div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRole && user.role !== allowedRole) {
    const redirectPath = user.role === 'admin' ? '/admin' : '/officer';
    return <Navigate to={redirectPath} replace />;
  }

  return children;
}
```

#### `Navbar.jsx`
Displays role-appropriate navigation links (`My Plots` / `Register Plot` for Field Officers, `Admin Console` for Admins), role badge, user name, and Logout action.

```jsx
import { LogOut, MapPin, PlusCircle, Shield, Sprout } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate('/login');
  }

  const homePath = user?.role === 'admin' ? '/admin' : '/officer';

  return (
    <header className="navbar">
      <Link to={homePath} className="brand" style={{ textDecoration: 'none' }}>
        <span className="brand-icon">
          <Sprout size={18} />
        </span>
        <span>AgriPlot Registry</span>
      </Link>

      <nav className="nav-links">
        {user?.role === 'field_officer' && (
          <>
            <Link to="/officer" className="btn btn-secondary btn-sm">
              <MapPin size={15} /> My Plots
            </Link>
            <Link to="/officer/register" className="btn btn-primary btn-sm">
              <PlusCircle size={15} /> Register Plot
            </Link>
          </>
        )}

        {user?.role === 'admin' && (
          <Link to="/admin" className="btn btn-secondary btn-sm">
            <Shield size={15} /> Admin Console
          </Link>
        )}

        <div className="nav-user">
          <span className="badge badge-green">
            {user?.role === 'admin' ? 'Admin' : 'Field Officer'}
          </span>
          <strong>{user?.name}</strong>
          <button type="button" onClick={handleLogout} className="btn btn-secondary btn-sm">
            <LogOut size={14} /> Logout
          </button>
        </div>
      </nav>
    </header>
  );
}
```

#### `PlotMap.jsx`
Dual-mode interactive GPS pin component:
- Reads `import.meta.env.VITE_GOOGLE_MAPS_API_KEY`.
- If set, loads `GoogleMap` + draggable `MarkerF` via `@react-google-maps/api`.
- If blank, renders a Leaflet map with OpenStreetMap / Esri World Imagery satellite toggle and a custom inline SVG pin (`L.divIcon`).
- Supports `editable` mode (click-to-pin, drag marker, browser `navigator.geolocation` GPS button, and numeric lat/lng inputs) as well as read-only land inspection with a direct `Open in Google Maps` link.

```jsx
import { GoogleMap, MarkerF, useJsApiLoader } from '@react-google-maps/api';
import L from 'leaflet';
import { Crosshair, ExternalLink, Layers, MapPin } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

const GOOGLE_MAPS_KEY = (import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '').trim();
const DEFAULT_CENTER = { lat: 20.5937, lng: 78.9629 }; // India center fallback

const pinSvg = `
  <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="#15803d" stroke="#ffffff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
    <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/>
    <circle cx="12" cy="10" r="3" fill="#ffffff"/>
  </svg>
`;

const leafletPinIcon = L.divIcon({
  className: 'custom-pin-icon',
  html: pinSvg,
  iconSize: [32, 32],
  iconAnchor: [16, 32],
});

function GoogleMapView({ lat, lng, editable, onChange, satellite }) {
  const { isLoaded, loadError } = useJsApiLoader({
    id: 'google-map-script',
    googleMapsApiKey: GOOGLE_MAPS_KEY,
  });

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

  const center = { lat, lng };

  return (
    <div className="map-container">
      <GoogleMap
        mapContainerStyle={{ width: '100%', height: '100%' }}
        center={center}
        zoom={15}
        mapTypeId={satellite ? 'hybrid' : 'roadmap'}
        onClick={(e) => {
          if (!editable || !e.latLng) return;
          onChange({
            lat: Number(e.latLng.lat().toFixed(6)),
            lng: Number(e.latLng.lng().toFixed(6)),
          });
        }}
      >
        <MarkerF
          position={center}
          draggable={editable}
          onDragEnd={(e) => {
            if (!editable || !e.latLng) return;
            onChange({
              lat: Number(e.latLng.lat().toFixed(6)),
              lng: Number(e.latLng.lng().toFixed(6)),
            });
          }}
        />
      </GoogleMap>
    </div>
  );
}

function LeafletMapView({ lat, lng, editable, onChange, satellite }) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const markerRef = useRef(null);
  const tileLayerRef = useRef(null);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current).setView([lat, lng], 15);
    mapRef.current = map;

    const marker = L.marker([lat, lng], {
      icon: leafletPinIcon,
      draggable: editable,
    }).addTo(map);
    markerRef.current = marker;

    if (editable) {
      map.on('click', (e) => {
        onChangeRef.current({
          lat: Number(e.latlng.lat.toFixed(6)),
          lng: Number(e.latlng.lng.toFixed(6)),
        });
      });

      marker.on('dragend', () => {
        const pos = marker.getLatLng();
        onChangeRef.current({
          lat: Number(pos.lat.toFixed(6)),
          lng: Number(pos.lng.toFixed(6)),
        });
      });
    }

    return () => {
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
      tileLayerRef.current = null;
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
    if (!mapRef.current || !markerRef.current) return;
    markerRef.current.setLatLng([lat, lng]);
    mapRef.current.panTo([lat, lng]);
  }, [lat, lng]);

  return <div ref={containerRef} className="map-container" />;
}

export function PlotMap({ latitude, longitude, onChange, editable = false }) {
  const [satellite, setSatellite] = useState(true);
  const [locating, setLocating] = useState(false);
  const [geoError, setGeoError] = useState('');

  const lat = Number.isFinite(Number(latitude)) ? Number(latitude) : DEFAULT_CENTER.lat;
  const lng = Number.isFinite(Number(longitude)) ? Number(longitude) : DEFAULT_CENTER.lng;

  function handleUseCurrentLocation() {
    if (!navigator.geolocation) {
      setGeoError('Geolocation is not supported by your browser.');
      return;
    }
    setLocating(true);
    setGeoError('');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        onChange({
          lat: Number(pos.coords.latitude.toFixed(6)),
          lng: Number(pos.coords.longitude.toFixed(6)),
        });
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
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={handleUseCurrentLocation}
              disabled={locating}
            >
              <Crosshair size={14} /> {locating ? 'Locating...' : 'Use Current GPS'}
            </button>
          )}
        </div>

        <a
          href={`https://www.google.com/maps?q=${lat},${lng}`}
          target="_blank"
          rel="noreferrer"
          className="btn btn-secondary btn-sm"
        >
          <ExternalLink size={14} /> Open in Google Maps
        </a>
      </div>

      {!GOOGLE_MAPS_KEY && (
        <div className="alert alert-info" style={{ padding: '0.5rem 0.75rem', fontSize: '0.82rem' }}>
          <MapPin size={14} style={{ verticalAlign: 'text-bottom', marginRight: 4 }} />
          Interactive OpenStreetMap preview active. Add <code>VITE_GOOGLE_MAPS_API_KEY</code> in{' '}
          <code>client/.env</code> later to switch to Google Maps.
        </div>
      )}

      {geoError && <div className="alert alert-error">{geoError}</div>}

      {GOOGLE_MAPS_KEY ? (
        <GoogleMapView
          lat={lat}
          lng={lng}
          editable={editable}
          onChange={onChange}
          satellite={satellite}
        />
      ) : (
        <LeafletMapView
          lat={lat}
          lng={lng}
          editable={editable}
          onChange={onChange}
          satellite={satellite}
        />
      )}

      {editable && (
        <div className="form-grid" style={{ marginTop: '0.75rem' }}>
          <div className="field">
            <label htmlFor="latitude">Latitude</label>
            <input
              id="latitude"
              type="number"
              step="0.000001"
              className="input"
              value={lat}
              onChange={(e) =>
                onChange({ lat: Number(e.target.value), lng })
              }
              required
            />
          </div>
          <div className="field">
            <label htmlFor="longitude">Longitude</label>
            <input
              id="longitude"
              type="number"
              step="0.000001"
              className="input"
              value={lng}
              onChange={(e) =>
                onChange({ lat, lng: Number(e.target.value) })
              }
              required
            />
          </div>
        </div>
      )}
    </div>
  );
}
```

#### `SignaturePad.jsx`
Captures digital signatures onto a `480x160` canvas, exports them as PNG `Blob` objects on stroke completion (`onEnd`), and supports clearing or preserving an existing signature during edits.

```jsx
import { Eraser } from 'lucide-react';
import { useRef, useState } from 'react';
import SignatureCanvasModule from 'react-signature-canvas';

const SignatureCanvas = SignatureCanvasModule.default || SignatureCanvasModule;

export function SignaturePad({ onChange, existingUrl = null }) {
  const sigRef = useRef(null);
  const [hasDrawn, setHasDrawn] = useState(false);

  function handleEnd() {
    if (!sigRef.current || sigRef.current.isEmpty()) return;
    setHasDrawn(true);
    const canvas = sigRef.current.getCanvas();
    canvas.toBlob((blob) => {
      if (blob) onChange(blob);
    }, 'image/png');
  }

  function handleClear() {
    sigRef.current?.clear();
    setHasDrawn(false);
    onChange(null);
  }

  return (
    <div>
      {existingUrl && !hasDrawn && (
        <div style={{ marginBottom: '0.6rem' }}>
          <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '0.25rem' }}>
            Current saved signature (draw below only if replacing):
          </div>
          <img src={existingUrl} alt="Saved farmer signature" className="sig-preview" />
        </div>
      )}

      <div className="sig-box" style={{ maxWidth: '480px' }}>
        <SignatureCanvas
          ref={sigRef}
          penColor="#0f1f17"
          onEnd={handleEnd}
          canvasProps={{
            width: 480,
            height: 160,
            style: { width: '100%', height: 'auto', aspectRatio: '3 / 1', display: 'block' },
          }}
        />
      </div>

      <div className="actions-row" style={{ marginTop: '0.45rem', justifyContent: 'space-between' }}>
        <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
          {hasDrawn ? 'Signature captured' : 'Sign inside the box using mouse or touch'}
        </span>
        <button type="button" onClick={handleClear} className="btn btn-secondary btn-sm">
          <Eraser size={14} /> Clear Signature
        </button>
      </div>
    </div>
  );
}
```

---

### 6.4 Pages (`client/src/pages/`) & Router (`App.jsx`)

#### `Login.jsx`
Provides email/password authentication and quick-fill buttons for the seeded Admin and Field Officer accounts, redirecting automatically based on `user.role`.

```jsx
import { Lock, Mail, Sprout } from 'lucide-react';
import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { getApiError } from '../api/client';
import { useAuth } from '../context/AuthContext';

export function Login() {
  const { user, login } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (user) {
    return <Navigate to={user.role === 'admin' ? '/admin' : '/officer'} replace />;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const loggedIn = await login(email, password);
      navigate(loggedIn.role === 'admin' ? '/admin' : '/officer');
    } catch (err) {
      setError(getApiError(err, 'Login failed'));
    } finally {
      setSubmitting(false);
    }
  }

  function fillDemo(role) {
    if (role === 'admin') {
      setEmail('admin@farmerplot.local');
      setPassword('Admin@123');
    } else {
      setEmail('officer@farmerplot.local');
      setPassword('Officer@123');
    }
  }

  return (
    <div className="login-wrapper">
      <div className="card login-card">
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', marginBottom: '0.75rem' }}>
          <span className="brand-icon">
            <Sprout size={18} />
          </span>
          <div>
            <h1 style={{ margin: 0, fontSize: '1.25rem' }}>AgriPlot Registry</h1>
            <p className="page-subtitle" style={{ margin: 0 }}>
              Admin & Field Officer Portal
            </p>
          </div>
        </div>

        {error && <div className="alert alert-error">{error}</div>}

        <form onSubmit={handleSubmit} style={{ display: 'grid', gap: '0.9rem' }}>
          <div className="field">
            <label htmlFor="email">
              <Mail size={14} style={{ verticalAlign: 'text-bottom', marginRight: 4 }} />
              Email Address
            </label>
            <input
              id="email"
              type="email"
              className="input"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@farmerplot.local"
              required
            />
          </div>

          <div className="field">
            <label htmlFor="password">
              <Lock size={14} style={{ verticalAlign: 'text-bottom', marginRight: 4 }} />
              Password
            </label>
            <input
              id="password"
              type="password"
              className="input"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter password"
              required
            />
          </div>

          <button type="submit" className="btn btn-primary" disabled={submitting}>
            {submitting ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        <div
          style={{
            marginTop: '1.25rem',
            paddingTop: '1rem',
            borderTop: '1px solid var(--border)',
          }}
        >
          <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '0.5rem' }}>
            Quick fill seeded demo accounts:
          </div>
          <div className="actions-row">
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => fillDemo('officer')}
            >
              Field Officer Demo
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => fillDemo('admin')}
            >
              Admin Demo
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
```

#### `officer/OfficerDashboard.jsx`
Displays the Field Officer's registered plot titles, survey numbers, farmers, masked Aadhaar numbers, GPS coordinates, search bar, and View Land / Edit / Delete CRUD controls.

```jsx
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
                  <th>GPS Coordinates</th>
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
                        {plot.latitude.toFixed(5)}, {plot.longitude.toFixed(5)}
                      </span>
                    </td>
                    <td>
                      <div className="actions-row">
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
```

#### `officer/PlotForm.jsx`
Reusable Create/Edit form (works for both Field Officers and Admins via `isAdmin`) that submits `FormData` containing farmer details, digital signature PNG, plot title, survey number, plot photo, and GPS coordinates.

```jsx
import { ArrowLeft, Save, Upload } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api, getApiError } from '../../api/client';
import { PlotMap } from '../../components/PlotMap';
import { SignaturePad } from '../../components/SignaturePad';

export function PlotForm({ isAdmin = false }) {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();

  const baseApi = isAdmin ? '/admin/plots' : '/officer';
  const backPath = isAdmin ? '/admin' : '/officer';

  const [form, setForm] = useState({
    farmer_name: '',
    phone: '',
    aadhaar: '',
    plot_title: '',
    survey_no: '',
    latitude: 17.385,
    longitude: 78.4867,
  });
  const [plotPhotoFile, setPlotPhotoFile] = useState(null);
  const [plotPhotoPreview, setPlotPhotoPreview] = useState('');
  const [signatureBlob, setSignatureBlob] = useState(null);
  const [existingSignatureUrl, setExistingSignatureUrl] = useState('');
  const [loading, setLoading] = useState(isEdit);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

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
          latitude: p.latitude,
          longitude: p.longitude,
        });
        setPlotPhotoPreview(p.plot_photo_url);
        setExistingSignatureUrl(p.farmer.signature_url);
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

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    if (!isEdit && !plotPhotoFile) {
      setError('Please upload a plot photo.');
      return;
    }
    if (!isEdit && !signatureBlob) {
      setError('Please capture the farmer digital signature.');
      return;
    }

    const payload = new FormData();
    payload.append('farmer_name', form.farmer_name.trim());
    payload.append('phone', form.phone.trim());
    if (form.aadhaar.trim()) {
      payload.append('aadhaar', form.aadhaar.trim());
    }
    payload.append('plot_title', form.plot_title.trim());
    payload.append('survey_no', form.survey_no.trim());
    payload.append('latitude', String(form.latitude));
    payload.append('longitude', String(form.longitude));

    if (plotPhotoFile) {
      payload.append('plot_photo', plotPhotoFile);
    }
    if (signatureBlob) {
      payload.append('signature', signatureBlob, 'signature.png');
    }

    setSubmitting(true);
    try {
      if (isEdit) {
        const putUrl = isAdmin ? `${baseApi}/${id}` : `/officer/plots/${id}`;
        await api.put(putUrl, payload);
        navigate(isAdmin ? `/admin/plots/${id}` : `/officer/plots/${id}`);
      } else {
        const res = await api.post('/officer/registrations', payload);
        navigate(`/officer/plots/${res.data.plot.id}`);
      }
    } catch (err) {
      setError(getApiError(err, 'Failed to save registration'));
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <div className="container">
        <div className="card">Loading plot registration...</div>
      </div>
    );
  }

  return (
    <div className="container">
      <div className="page-header">
        <div>
          <h1 className="page-title">
            {isEdit ? 'Edit Farmer & Plot Registration' : 'New Farmer & Plot Registration'}
          </h1>
          <p className="page-subtitle">
            Capture farmer details, Aadhaar, digital signature, plot survey number, photo, and GPS pin.
          </p>
        </div>
        <Link to={backPath} className="btn btn-secondary">
          <ArrowLeft size={16} /> Back to Dashboard
        </Link>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <form onSubmit={handleSubmit} style={{ display: 'grid', gap: '1.25rem' }}>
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
            3. Pin Farmer Land Location on Map
          </h2>
          <p className="page-subtitle" style={{ marginBottom: '0.85rem' }}>
            Click on the map, drag the marker, or tap <strong>Use Current GPS</strong> to pin the land.
          </p>
          <PlotMap
            latitude={form.latitude}
            longitude={form.longitude}
            editable
            onChange={({ lat, lng }) =>
              setForm((prev) => ({ ...prev, latitude: lat, longitude: lng }))
            }
          />
        </div>

        <div className="actions-row" style={{ justifyContent: 'flex-end' }}>
          <Link to={backPath} className="btn btn-secondary">
            Cancel
          </Link>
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
```

#### `officer/PlotDetails.jsx`
Displays the farmer's registered land on the interactive map alongside the plot photo, survey number, farmer details, digital signature, and Edit/Delete actions.

```jsx
import { ArrowLeft, Pencil, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api, getApiError } from '../../api/client';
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
                <th>GPS Coordinates</th>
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
              src={plot.farmer.signature_url}
              alt="Farmer digital signature"
              className="sig-preview"
            />
          </div>
        </div>

        <div className="card">
          <h2 style={{ marginTop: 0, fontSize: '1.05rem' }}>Plot Photo</h2>
          <img
            src={plot.plot_photo_url}
            alt={plot.plot_title}
            className="preview-img"
            style={{ maxHeight: '340px' }}
          />
        </div>
      </div>

      <div className="card">
        <h2 style={{ marginTop: 0, fontSize: '1.05rem' }}>Plot Location on Map</h2>
        <PlotMap latitude={plot.latitude} longitude={plot.longitude} editable={false} />
      </div>
    </div>
  );
}
```

#### `admin/AdminDashboard.jsx`
Provides full Field Officer CRUD (create/edit modal, activate/deactivate, delete), farmer/plot counts, drilldown into assigned farmers, and an "All Registered Plots" tab with search & officer filtering.

```jsx
import {
  Eye,
  Pencil,
  PlusCircle,
  Search,
  Trash2,
  UserCheck,
  UserPlus,
  Users,
  UserX,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, getApiError } from '../../api/client';

const EMPTY_OFFICER_FORM = {
  name: '',
  email: '',
  phone: '',
  password: '',
};

export function AdminDashboard() {
  const [tab, setTab] = useState('officers');
  const [officers, setOfficers] = useState([]);
  const [plots, setPlots] = useState([]);
  const [search, setSearch] = useState('');
  const [selectedOfficerFilter, setSelectedOfficerFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingOfficer, setEditingOfficer] = useState(null);
  const [officerForm, setOfficerForm] = useState(EMPTY_OFFICER_FORM);
  const [savingOfficer, setSavingOfficer] = useState(false);

  async function loadData(officerFilter = selectedOfficerFilter, searchQuery = search) {
    setLoading(true);
    setError('');
    try {
      const [officersRes, plotsRes] = await Promise.all([
        api.get('/admin/officers'),
        api.get('/admin/plots', {
          params: {
            ...(officerFilter ? { officer_id: officerFilter } : {}),
            ...(searchQuery ? { search: searchQuery } : {}),
          },
        }),
      ]);
      setOfficers(officersRes.data.officers);
      setPlots(plotsRes.data.plots);
    } catch (err) {
      setError(getApiError(err, 'Failed to load admin data'));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  function openCreateModal() {
    setEditingOfficer(null);
    setOfficerForm(EMPTY_OFFICER_FORM);
    setModalOpen(true);
  }

  function openEditModal(officer) {
    setEditingOfficer(officer);
    setOfficerForm({
      name: officer.name,
      email: officer.email,
      phone: officer.phone || '',
      password: '',
    });
    setModalOpen(true);
  }

  async function handleSaveOfficer(e) {
    e.preventDefault();
    setSavingOfficer(true);
    setError('');

    try {
      if (editingOfficer) {
        const payload = {
          name: officerForm.name.trim(),
          email: officerForm.email.trim(),
          phone: officerForm.phone.trim(),
        };
        if (officerForm.password.trim()) {
          payload.password = officerForm.password;
        }
        await api.put(`/admin/officers/${editingOfficer.id}`, payload);
      } else {
        await api.post('/admin/officers', {
          name: officerForm.name.trim(),
          email: officerForm.email.trim(),
          phone: officerForm.phone.trim(),
          password: officerForm.password,
        });
      }
      setModalOpen(false);
      await loadData();
    } catch (err) {
      setError(getApiError(err, 'Failed to save field officer'));
    } finally {
      setSavingOfficer(false);
    }
  }

  async function handleToggleActive(officer) {
    try {
      await api.put(`/admin/officers/${officer.id}`, {
        is_active: !officer.is_active,
      });
      await loadData();
    } catch (err) {
      setError(getApiError(err, 'Failed to update officer status'));
    }
  }

  async function handleDeleteOfficer(officer) {
    const ok = window.confirm(`Delete field officer "${officer.name}"?`);
    if (!ok) return;
    try {
      await api.delete(`/admin/officers/${officer.id}`);
      await loadData();
    } catch (err) {
      setError(getApiError(err, 'Failed to delete field officer'));
    }
  }

  async function handleDeletePlot(plot) {
    const ok = window.confirm(`Delete plot "${plot.plot_title}" (${plot.survey_no})?`);
    if (!ok) return;
    try {
      await api.delete(`/admin/plots/${plot.id}`);
      await loadData();
    } catch (err) {
      setError(getApiError(err, 'Failed to delete plot'));
    }
  }

  const totalFarmers = officers.reduce((sum, o) => sum + o.farmer_count, 0);
  const totalPlots = officers.reduce((sum, o) => sum + o.plot_count, 0);

  return (
    <div className="container">
      <div className="page-header">
        <div>
          <h1 className="page-title">Admin Dashboard</h1>
          <p className="page-subtitle">
            Manage Field Officers, their assigned farmers, and all registered land plots.
          </p>
        </div>
        <button type="button" className="btn btn-primary" onClick={openCreateModal}>
          <UserPlus size={17} /> Add Field Officer
        </button>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-label">Field Officers</div>
          <div className="stat-value">{officers.length}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Assigned Farmers</div>
          <div className="stat-value">{totalFarmers}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Total Registered Plots</div>
          <div className="stat-value">{totalPlots}</div>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <div className="tabs">
        <button
          type="button"
          className={`tab-btn ${tab === 'officers' ? 'active' : ''}`}
          onClick={() => setTab('officers')}
        >
          Field Officers ({officers.length})
        </button>
        <button
          type="button"
          className={`tab-btn ${tab === 'plots' ? 'active' : ''}`}
          onClick={() => setTab('plots')}
        >
          All Registered Plots ({plots.length})
        </button>
      </div>

      {tab === 'officers' && (
        <div className="card">
          {loading ? (
            <p>Loading field officers...</p>
          ) : officers.length === 0 ? (
            <p style={{ color: 'var(--text-muted)' }}>No field officers created yet.</p>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Officer Name</th>
                    <th>Email</th>
                    <th>Phone</th>
                    <th>Status</th>
                    <th>Assigned Farmers</th>
                    <th>Plots</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {officers.map((officer) => (
                    <tr key={officer.id}>
                      <td>
                        <strong>{officer.name}</strong>
                      </td>
                      <td>{officer.email}</td>
                      <td>{officer.phone || '—'}</td>
                      <td>
                        <span className={`badge ${officer.is_active ? 'badge-green' : 'badge-red'}`}>
                          {officer.is_active ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td>{officer.farmer_count}</td>
                      <td>{officer.plot_count}</td>
                      <td>
                        <div className="actions-row">
                          <Link
                            to={`/admin/officers/${officer.id}`}
                            className="btn btn-primary btn-sm"
                          >
                            <Users size={14} /> Assigned Farmers
                          </Link>
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => openEditModal(officer)}
                          >
                            <Pencil size={14} /> Edit
                          </button>
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => handleToggleActive(officer)}
                          >
                            {officer.is_active ? <UserX size={14} /> : <UserCheck size={14} />}
                            {officer.is_active ? 'Deactivate' : 'Activate'}
                          </button>
                          <button
                            type="button"
                            className="btn btn-danger btn-sm"
                            onClick={() => handleDeleteOfficer(officer)}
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
      )}

      {tab === 'plots' && (
        <div className="card">
          <form
            className="toolbar"
            onSubmit={(e) => {
              e.preventDefault();
              loadData(selectedOfficerFilter, search);
            }}
          >
            <div className="search-box">
              <Search size={16} className="search-icon" />
              <input
                type="text"
                className="input"
                placeholder="Search plot title, survey no, farmer name..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            <div className="actions-row">
              <select
                className="select"
                style={{ width: 'auto', minWidth: '200px' }}
                value={selectedOfficerFilter}
                onChange={(e) => {
                  const val = e.target.value;
                  setSelectedOfficerFilter(val);
                  loadData(val, search);
                }}
              >
                <option value="">All Field Officers</option>
                {officers.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.name}
                  </option>
                ))}
              </select>

              <button type="submit" className="btn btn-secondary btn-sm">
                Filter
              </button>
            </div>
          </form>

          {loading ? (
            <p>Loading plots...</p>
          ) : plots.length === 0 ? (
            <p style={{ color: 'var(--text-muted)' }}>No plots match the selected filter.</p>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Plot Title</th>
                    <th>Survey No.</th>
                    <th>Farmer</th>
                    <th>Field Officer</th>
                    <th>Aadhaar</th>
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
                      <td>
                        {plot.farmer.name} ({plot.farmer.phone})
                      </td>
                      <td>{plot.field_officer.name}</td>
                      <td>{plot.farmer.aadhaar_masked}</td>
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
                            onClick={() => handleDeletePlot(plot)}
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
      )}

      {modalOpen && (
        <div className="modal-backdrop" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h2 style={{ marginTop: 0 }}>
              {editingOfficer ? 'Edit Field Officer' : 'Create Field Officer'}
            </h2>

            <form onSubmit={handleSaveOfficer} style={{ display: 'grid', gap: '0.9rem' }}>
              <div className="field">
                <label htmlFor="officer_name">Full Name</label>
                <input
                  id="officer_name"
                  className="input"
                  value={officerForm.name}
                  onChange={(e) =>
                    setOfficerForm((p) => ({ ...p, name: e.target.value }))
                  }
                  required
                />
              </div>

              <div className="field">
                <label htmlFor="officer_email">Email</label>
                <input
                  id="officer_email"
                  type="email"
                  className="input"
                  value={officerForm.email}
                  onChange={(e) =>
                    setOfficerForm((p) => ({ ...p, email: e.target.value }))
                  }
                  required
                />
              </div>

              <div className="field">
                <label htmlFor="officer_phone">Phone (10 digits)</label>
                <input
                  id="officer_phone"
                  className="input"
                  value={officerForm.phone}
                  onChange={(e) =>
                    setOfficerForm((p) => ({ ...p, phone: e.target.value }))
                  }
                  pattern="[6-9][0-9]{9}"
                  maxLength={10}
                  required
                />
              </div>

              <div className="field">
                <label htmlFor="officer_password">
                  Password {editingOfficer ? '(leave blank to keep current)' : ''}
                </label>
                <input
                  id="officer_password"
                  type="password"
                  className="input"
                  value={officerForm.password}
                  onChange={(e) =>
                    setOfficerForm((p) => ({ ...p, password: e.target.value }))
                  }
                  minLength={6}
                  required={!editingOfficer}
                />
              </div>

              <div className="actions-row" style={{ justifyContent: 'flex-end', marginTop: '0.5rem' }}>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setModalOpen(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={savingOfficer}>
                  <PlusCircle size={15} /> {savingOfficer ? 'Saving...' : 'Save Officer'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
```

#### `admin/OfficerFarmers.jsx`
Displays all farmers assigned to a specific Field Officer, their digital signatures, their registered plots, and a **Reassign** control to transfer a farmer and their plots to another active Field Officer.

```jsx
import { ArrowLeft, ArrowRightLeft, Eye, Pencil, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api, getApiError } from '../../api/client';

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
                    src={farmer.signature_url}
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
                      <th>GPS Coordinates</th>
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
                          {plot.latitude.toFixed(5)}, {plot.longitude.toFixed(5)}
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
```

#### `App.jsx`
Central router wiring `AuthProvider`, `Navbar`, and role-protected routes for Field Officers and Admins.

```jsx
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Navbar } from './components/Navbar';
import { ProtectedRoute } from './components/ProtectedRoute';
import { AuthProvider, useAuth } from './context/AuthContext';
import { AdminDashboard } from './pages/admin/AdminDashboard';
import { OfficerFarmers } from './pages/admin/OfficerFarmers';
import { Login } from './pages/Login';
import { OfficerDashboard } from './pages/officer/OfficerDashboard';
import { PlotDetails } from './pages/officer/PlotDetails';
import { PlotForm } from './pages/officer/PlotForm';

function AuthenticatedLayout({ children }) {
  return (
    <div className="app-shell">
      <Navbar />
      {children}
    </div>
  );
}

function HomeRedirect() {
  const { user, loading } = useAuth();
  if (loading) return null;
  if (!user) return <Navigate to="/login" replace />;
  return <Navigate to={user.role === 'admin' ? '/admin' : '/officer'} replace />;
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />

          <Route
            path="/officer"
            element={
              <ProtectedRoute allowedRole="field_officer">
                <AuthenticatedLayout>
                  <OfficerDashboard />
                </AuthenticatedLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/officer/register"
            element={
              <ProtectedRoute allowedRole="field_officer">
                <AuthenticatedLayout>
                  <PlotForm />
                </AuthenticatedLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/officer/plots/:id"
            element={
              <ProtectedRoute allowedRole="field_officer">
                <AuthenticatedLayout>
                  <PlotDetails />
                </AuthenticatedLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/officer/plots/:id/edit"
            element={
              <ProtectedRoute allowedRole="field_officer">
                <AuthenticatedLayout>
                  <PlotForm />
                </AuthenticatedLayout>
              </ProtectedRoute>
            }
          />

          <Route
            path="/admin"
            element={
              <ProtectedRoute allowedRole="admin">
                <AuthenticatedLayout>
                  <AdminDashboard />
                </AuthenticatedLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/officers/:id"
            element={
              <ProtectedRoute allowedRole="admin">
                <AuthenticatedLayout>
                  <OfficerFarmers />
                </AuthenticatedLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/plots/:id"
            element={
              <ProtectedRoute allowedRole="admin">
                <AuthenticatedLayout>
                  <PlotDetails isAdmin />
                </AuthenticatedLayout>
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/plots/:id/edit"
            element={
              <ProtectedRoute allowedRole="admin">
                <AuthenticatedLayout>
                  <PlotForm isAdmin />
                </AuthenticatedLayout>
              </ProtectedRoute>
            }
          />

          <Route path="*" element={<HomeRedirect />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
```

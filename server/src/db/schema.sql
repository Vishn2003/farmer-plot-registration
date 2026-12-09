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
  boundary_coords JSONB NOT NULL DEFAULT '[]'::jsonb,
  area_acres DECIMAL(10, 3) NOT NULL DEFAULT 0,
  plot_photo_url TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE plots ADD COLUMN IF NOT EXISTS boundary_coords JSONB NOT NULL DEFAULT '[]'::jsonb;
ALTER TABLE plots ADD COLUMN IF NOT EXISTS area_acres DECIMAL(10, 3) NOT NULL DEFAULT 0;

CREATE INDEX IF NOT EXISTS idx_farmers_officer ON farmers(field_officer_id);
CREATE INDEX IF NOT EXISTS idx_plots_officer ON plots(field_officer_id);
CREATE INDEX IF NOT EXISTS idx_plots_farmer ON plots(farmer_id);
CREATE INDEX IF NOT EXISTS idx_plots_survey_no ON plots(survey_no);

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

const coordPointSchema = z.object({
  lat: coordLatitude,
  lng: coordLongitude,
});

const boundaryCoordsSchema = z.preprocess(
  (val) => {
    if (typeof val === 'string') {
      try {
        return JSON.parse(val);
      } catch {
        return val;
      }
    }
    return val;
  },
  z
    .array(coordPointSchema)
    .min(3, 'Plot boundary polygon must have at least 3 corner points')
    .max(500, 'Plot boundary cannot exceed 500 points')
);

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
  boundary_coords: boundaryCoordsSchema,
});

export const addPlotForFarmerSchema = z.object({
  plot_title: z.string().trim().min(2, 'Plot title is required').max(150),
  survey_no: z.string().trim().min(1, 'Plot survey number is required').max(80),
  boundary_coords: boundaryCoordsSchema,
});

export const updatePlotSchema = z.object({
  farmer_name: z.string().trim().min(2).max(120).optional(),
  phone: phoneSchema.optional(),
  aadhaar: aadhaarSchema.optional(),
  plot_title: z.string().trim().min(2).max(150).optional(),
  survey_no: z.string().trim().min(1).max(80).optional(),
  boundary_coords: boundaryCoordsSchema.optional(),
});

export const reassignFarmerSchema = z.object({
  field_officer_id: z.string().uuid('Valid field_officer_id is required'),
});

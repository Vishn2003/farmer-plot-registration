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

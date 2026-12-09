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

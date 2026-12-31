import crypto from 'node:crypto';
import { env, hmacHash } from './core.js';

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function encKey(): Buffer {
  const hex = env.CODE_ENC_KEY;
  const buf = /^[0-9a-fA-F]{64}$/.test(hex) ? Buffer.from(hex, 'hex') : crypto.createHash('sha256').update(hex).digest();
  return buf;
}

export function generatePickupCode(): string {
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += ALPHABET[crypto.randomInt(0, ALPHABET.length)];
  }
  return code;
}

export function hashPickupCode(code: string): string {
  return hmacHash(code.toUpperCase());
}

export function encryptPickupCode(code: string): string {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', encKey(), iv);
  const enc = Buffer.concat([cipher.update(code.toUpperCase(), 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${iv.toString('hex')}:${tag.toString('hex')}:${enc.toString('hex')}`;
}

export function decryptPickupCode(payload: string): string {
  const [ivHex, tagHex, encHex] = payload.split(':');
  const decipher = crypto.createDecipheriv('aes-256-gcm', encKey(), Buffer.from(ivHex, 'hex'));
  decipher.setAuthTag(Buffer.from(tagHex, 'hex'));
  return Buffer.concat([decipher.update(Buffer.from(encHex, 'hex')), decipher.final()]).toString('utf8');
}

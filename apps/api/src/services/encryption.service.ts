/**
 * src/services/encryption.service.ts
 *
 * AES-256-GCM symmetric encryption for OAuth tokens stored at rest.
 * Never stores or exposes raw access tokens in database or API responses.
 */

import { createCipheriv, createDecipheriv, randomBytes, scryptSync } from 'crypto';

import { env } from '../config/env';

const ALGORITHM = 'aes-256-gcm';
const IV_LENGTH = 16;
const TAG_LENGTH = 16;

/**
 * Derives a 32-byte encryption key from ENCRYPTION_KEY or JWT_SECRET.
 */
function getEncryptionKey(): Buffer {
  if (env.integrations.encryptionKey) {
    if (env.integrations.encryptionKey.length === 64) {
      return Buffer.from(env.integrations.encryptionKey, 'hex');
    }
    return scryptSync(env.integrations.encryptionKey, 'deplo.ai-salt', 32);
  }
  return scryptSync(env.auth.jwtSecret, 'deplo.ai-oauth-tokens-salt', 32);
}

/**
 * Encrypts a plaintext string into a combined format: iv:tag:ciphertext (hex encoded).
 */
export function encryptToken(plainText: string): string {
  const key = getEncryptionKey();
  const iv = randomBytes(IV_LENGTH);
  const cipher = createCipheriv(ALGORITHM, key, iv);

  const encrypted = Buffer.concat([cipher.update(plainText, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();

  return `${iv.toString('hex')}:${tag.toString('hex')}:${encrypted.toString('hex')}`;
}

/**
 * Decrypts an encrypted token string. Returns the original plaintext.
 */
export function decryptToken(encryptedString: string): string {
  const parts = encryptedString.split(':');
  if (parts.length !== 3) {
    throw new Error('Invalid encrypted token format');
  }

  const [ivHex, tagHex, cipherHex] = parts;
  const key = getEncryptionKey();
  const iv = Buffer.from(ivHex, 'hex');
  const tag = Buffer.from(tagHex, 'hex');
  const ciphertext = Buffer.from(cipherHex, 'hex');

  const decipher = createDecipheriv(ALGORITHM, key, iv);
  decipher.setAuthTag(tag);

  const decrypted = Buffer.concat([decipher.update(ciphertext), decipher.final()]);
  return decrypted.toString('utf8');
}

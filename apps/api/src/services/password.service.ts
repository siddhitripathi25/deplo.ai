/**
 * src/services/password.service.ts
 *
 * Password hashing and verification through bcryptjs. Plain-text passwords are
 * never persisted or logged; only salted bcrypt hashes are written to the DB.
 */

import bcrypt from 'bcryptjs';

const SALT_ROUNDS = 12;

/**
 * A fixed hash of a non-secret value. Comparing against it when a user does
 * not exist keeps login timing closer to the real-user path.
 */
const DUMMY_HASH = bcrypt.hashSync('deplo-ai-unused-password-value', SALT_ROUNDS);

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, SALT_ROUNDS);
}

export async function verifyPassword(password: string, hash: string | null): Promise<boolean> {
  return bcrypt.compare(password, hash ?? DUMMY_HASH);
}

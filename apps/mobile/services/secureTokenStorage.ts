/**
 * apps/mobile/services/secureTokenStorage.ts
 *
 * Token persistence for deplo.ai Mobile.
 *
 * - Android/iOS: access and refresh tokens are written to Expo SecureStore
 *   (Keychain / Keystore), never AsyncStorage or localStorage.
 * - Web/other platforms: SecureStore is unavailable, so tokens live only in
 *   this module's memory for the current app session. Nothing is persisted in
 *   plaintext. A reload therefore requires signing in again on web.
 */

import * as SecureStore from 'expo-secure-store';

import { AuthTokens } from '../types/auth';

const ACCESS_TOKEN_KEY = 'deploai.auth.accessToken';
const REFRESH_TOKEN_KEY = 'deploai.auth.refreshToken';
const TOKEN_TYPE_KEY = 'deploai.auth.tokenType';

/**
 * AFTER_FIRST_UNLOCK is not deprecated (unlike ALWAYS) and allows a background
 * refresh after a device restart without requiring the phone to stay unlocked.
 */
const SECURE_OPTIONS: SecureStore.SecureStoreOptions = {
  keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK,
};

let memoryTokens: AuthTokens | null = null;
let availabilityCache: boolean | null = null;

export async function isTokenStorageAvailable(): Promise<boolean> {
  if (availabilityCache === null) {
    availabilityCache = await SecureStore.isAvailableAsync();
  }
  return availabilityCache;
}

export async function readTokens(): Promise<AuthTokens | null> {
  if (!(await isTokenStorageAvailable())) {
    return memoryTokens;
  }

  const [accessToken, refreshToken] = await Promise.all([
    SecureStore.getItemAsync(ACCESS_TOKEN_KEY, SECURE_OPTIONS),
    SecureStore.getItemAsync(REFRESH_TOKEN_KEY, SECURE_OPTIONS),
  ]);

  if (!accessToken || !refreshToken) {
    memoryTokens = null;
    return null;
  }

  memoryTokens = {
    accessToken,
    refreshToken,
    tokenType: 'Bearer',
  };
  return memoryTokens;
}

export async function writeTokens(tokens: AuthTokens): Promise<void> {
  // Update memory first so the app can continue even if native storage fails.
  memoryTokens = tokens;

  if (!(await isTokenStorageAvailable())) {
    return;
  }

  await Promise.all([
    SecureStore.setItemAsync(ACCESS_TOKEN_KEY, tokens.accessToken, SECURE_OPTIONS),
    SecureStore.setItemAsync(REFRESH_TOKEN_KEY, tokens.refreshToken, SECURE_OPTIONS),
    SecureStore.setItemAsync(TOKEN_TYPE_KEY, tokens.tokenType, SECURE_OPTIONS),
  ]);
}

export async function clearTokens(): Promise<void> {
  memoryTokens = null;

  if (!(await isTokenStorageAvailable())) {
    return;
  }

  await Promise.all([
    SecureStore.deleteItemAsync(ACCESS_TOKEN_KEY, SECURE_OPTIONS),
    SecureStore.deleteItemAsync(REFRESH_TOKEN_KEY, SECURE_OPTIONS),
    SecureStore.deleteItemAsync(TOKEN_TYPE_KEY, SECURE_OPTIONS),
  ]);
}

/**
 * apps/mobile/context/AuthContext.tsx
 *
 * Single source of truth for authentication state on mobile.
 *
 * Responsibilities:
 * - restore a saved session from SecureStore on app launch
 * - keep access/refresh tokens out of React components
 * - retry failed authenticated requests after one token refresh
 * - coalesce concurrent refreshes so multiple 401s trigger only one rotation
 * - keep the current public user in state for the Profile screen
 */

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';

import { ApiError as ApiClientError } from '../services/apiClient';
import { authErrorMessage, authService } from '../services/authService';
import {
  clearTokens,
  isTokenStorageAvailable,
  readTokens,
  writeTokens,
} from '../services/secureTokenStorage';
import {
  AuthSession,
  AuthTokens,
  AuthUser,
  ChangePasswordInput,
  LoginInput,
  RegisterInput,
  UpdateProfileInput,
} from '../types/auth';

export interface AuthContextValue {
  user: AuthUser | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  error: string | null;
  storageAvailable: boolean;
  signIn(input: LoginInput): Promise<AuthUser>;
  signUp(input: RegisterInput): Promise<AuthUser>;
  signOut(options?: { everywhere?: boolean }): Promise<void>;
  refreshProfile(): Promise<AuthUser>;
  updateProfile(input: UpdateProfileInput): Promise<AuthUser>;
  changePassword(input: ChangePasswordInput): Promise<AuthUser>;
  getAccessToken(): Promise<string>;
  requestWithAuth<T>(request: (accessToken: string) => Promise<T>): Promise<T>;
  clearError(): void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

function isUnauthorized(error: unknown): boolean {
  return error instanceof ApiClientError && error.statusCode === 401;
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [storageAvailable, setStorageAvailable] = useState(false);

  const tokensRef = useRef<AuthTokens | null>(null);
  const userRef = useRef<AuthUser | null>(null);
  const refreshPromiseRef = useRef<Promise<AuthSession | null> | null>(null);

  const setAuthenticatedUser = useCallback((next: AuthUser | null) => {
    userRef.current = next;
    setUser(next);
  }, []);

  const applySession = useCallback(
    async (session: AuthSession) => {
      tokensRef.current = session.tokens;
      setAuthenticatedUser(session.user);
      setError(null);

      try {
        await writeTokens(session.tokens);
        setStorageAvailable(await isTokenStorageAvailable());
      } catch {
        setStorageAvailable(false);
        setError(
          'Signed in, but secure storage is unavailable. This session lasts until you close the app.'
        );
      }
    },
    [setAuthenticatedUser]
  );

  const clearSession = useCallback(async () => {
    tokensRef.current = null;
    setAuthenticatedUser(null);

    try {
      await clearTokens();
    } catch {
      setError(
        'Signed out locally, but stored tokens could not be removed. Please reinstall the app if this persists.'
      );
    }
  }, [setAuthenticatedUser]);

  /**
   * Single-flight refresh. Every caller with an expired token awaits the same
   * promise, so a burst of 401s rotates the refresh token exactly once.
   */
  const refreshSession = useCallback(async (): Promise<AuthSession | null> => {
    const refreshToken = tokensRef.current?.refreshToken;
    if (!refreshToken) {
      return null;
    }
    if (refreshPromiseRef.current) {
      return refreshPromiseRef.current;
    }

    const promise = (async () => {
      try {
        const session = await authService.refresh(refreshToken);
        await applySession(session);
        return session;
      } catch (refreshError) {
        if (isUnauthorized(refreshError)) {
          await clearSession();
          setError('Your session expired. Please sign in again.');
          return null;
        }
        setError(authErrorMessage(refreshError));
        throw refreshError;
      } finally {
        refreshPromiseRef.current = null;
      }
    })();

    refreshPromiseRef.current = promise;
    return promise;
  }, [applySession, clearSession]);

  /** Returns the current access token. All token reads go through the context. */
  const getAccessToken = useCallback(async (): Promise<string> => {
    const accessToken = tokensRef.current?.accessToken;
    if (!accessToken) {
      throw new Error('No active session. Please sign in again.');
    }
    return accessToken;
  }, []);

  /**
   * Runs an authenticated request and, on a 401, refreshes once and retries.
   * Components never read or refresh tokens themselves.
   */
  const requestWithAuth = useCallback(
    async <T,>(request: (accessToken: string) => Promise<T>): Promise<T> => {
      const accessToken = tokensRef.current?.accessToken;
      if (!accessToken) {
        throw new Error('No active session. Please sign in again.');
      }

      try {
        return await request(accessToken);
      } catch (error) {
        if (!isUnauthorized(error)) {
          throw error;
        }

        const refreshed = await refreshSession();
        if (!refreshed) {
          throw error;
        }
        return request(refreshed.tokens.accessToken);
      }
    },
    [refreshSession]
  );

  useEffect(() => {
    let isActive = true;

    const restore = async () => {
      try {
        const storedTokens = await readTokens();
        if (!isActive) {
          return;
        }

        setStorageAvailable(await isTokenStorageAvailable());

        if (!storedTokens) {
          setIsLoading(false);
          return;
        }

        tokensRef.current = storedTokens;

        try {
          const currentUser = await authService.getCurrentUser(storedTokens.accessToken);
          if (isActive) {
            setAuthenticatedUser(currentUser);
          }
        } catch (error) {
          if (!isUnauthorized(error)) {
            throw error;
          }

          const refreshed = await refreshSession();
          if (!refreshed && isActive) {
            setError('Your saved session is no longer valid. Please sign in again.');
          }
        }
      } catch (error) {
        if (isActive) {
          setError(authErrorMessage(error));
          await clearSession();
        }
      } finally {
        if (isActive) {
          setIsLoading(false);
        }
      }
    };

    void restore();

    return () => {
      isActive = false;
    };
  }, [clearSession, refreshSession, setAuthenticatedUser]);

  const signIn = useCallback(
    async (input: LoginInput): Promise<AuthUser> => {
      setError(null);
      setIsLoading(true);
      try {
        const session = await authService.login(input);
        await applySession(session);
        return session.user;
      } catch (error) {
        const message = authErrorMessage(error);
        setError(message);
        throw new Error(message);
      } finally {
        setIsLoading(false);
      }
    },
    [applySession]
  );

  const signUp = useCallback(
    async (input: RegisterInput): Promise<AuthUser> => {
      setError(null);
      setIsLoading(true);
      try {
        const session = await authService.register(input);
        await applySession(session);
        return session.user;
      } catch (error) {
        const message = authErrorMessage(error);
        setError(message);
        throw new Error(message);
      } finally {
        setIsLoading(false);
      }
    },
    [applySession]
  );

  const signOut = useCallback(
    async (options: { everywhere?: boolean } = {}): Promise<void> => {
      const tokens = tokensRef.current;

      try {
        if (options.everywhere) {
          await requestWithAuth((accessToken) => authService.logoutAll(accessToken));
        } else if (tokens?.refreshToken) {
          await authService.logout(tokens.refreshToken);
        }
      } catch (error) {
        // Local sign-out must still succeed when the device is offline.
        setError(authErrorMessage(error));
      } finally {
        await clearSession();
      }
    },
    [clearSession, requestWithAuth]
  );

  const refreshProfile = useCallback(async (): Promise<AuthUser> => {
    const currentUser = await requestWithAuth((accessToken) =>
      authService.getCurrentUser(accessToken)
    );
    setAuthenticatedUser(currentUser);
    return currentUser;
  }, [requestWithAuth, setAuthenticatedUser]);

  const updateProfile = useCallback(
    async (input: UpdateProfileInput): Promise<AuthUser> => {
      const updatedUser = await requestWithAuth((accessToken) =>
        authService.updateProfile(accessToken, input)
      );
      setAuthenticatedUser(updatedUser);
      return updatedUser;
    },
    [requestWithAuth, setAuthenticatedUser]
  );

  const changePassword = useCallback(
    async (input: ChangePasswordInput): Promise<AuthUser> => {
      const session = await requestWithAuth((accessToken) =>
        authService.changePassword(accessToken, input)
      );
      await applySession(session);
      return session.user;
    },
    [applySession, requestWithAuth]
  );

  const clearError = useCallback(() => setError(null), []);
  const isAuthenticated = useMemo(() => user !== null, [user]);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isLoading,
      isAuthenticated,
      error,
      storageAvailable,
      signIn,
      signUp,
      signOut,
      refreshProfile,
      updateProfile,
      changePassword,
      getAccessToken,
      requestWithAuth,
      clearError,
    }),
    [
      user,
      isLoading,
      isAuthenticated,
      error,
      storageAvailable,
      signIn,
      signUp,
      signOut,
      refreshProfile,
      updateProfile,
      changePassword,
      getAccessToken,
      requestWithAuth,
      clearError,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used inside an AuthProvider.');
  }
  return context;
}

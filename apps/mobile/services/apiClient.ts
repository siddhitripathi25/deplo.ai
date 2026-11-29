/**
 * apps/mobile/services/apiClient.ts
 *
 * Centralized API Client for deplo.ai Mobile.
 *
 * Features:
 * - Reads EXPO_PUBLIC_API_URL dynamically with safe local fallback
 * - Configurable request timeouts via AbortController
 * - Unified error taxonomy (NetworkError, TimeoutError, ApiError)
 * - Safe JSON parsing that never crashes on malformed responses or network drops
 */

declare const process: {
  env: {
    EXPO_PUBLIC_API_URL?: string;
    NODE_ENV?: string;
  };
};

export class ApiError extends Error {
  constructor(
    message: string,
    public statusCode: number,
    public responseBody?: unknown
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export class NetworkError extends Error {
  constructor(message = 'Network connection unavailable. Please check your connection.') {
    super(message);
    this.name = 'NetworkError';
  }
}

export class TimeoutError extends Error {
  constructor(message = 'Request timed out. The server took too long to respond.') {
    super(message);
    this.name = 'TimeoutError';
  }
}

interface RequestOptions extends RequestInit {
  timeoutMs?: number;
}

export const getBaseApiUrl = (): string => {
  const envUrl = process.env.EXPO_PUBLIC_API_URL?.trim();
  if (envUrl) {
    // Strip trailing slash if present
    return envUrl.endsWith('/') ? envUrl.slice(0, -1) : envUrl;
  }

  // Production builds must never fall back to a localhost URL that does not
  // exist on a device. Fail fast with an actionable configuration error.
  if (process.env.NODE_ENV === 'production') {
    throw new Error(
      'EXPO_PUBLIC_API_URL is not configured. Set it to the production backend URL before building.'
    );
  }

  // Local development fallback (macOS host / iOS simulator only).
  return 'http://localhost:5001/api';
};

/**
 * Core HTTP fetch wrapper with timeout and error normalization
 */
export async function apiRequest<T>(endpoint: string, options: RequestOptions = {}): Promise<T> {
  const { timeoutMs = 7000, ...fetchOptions } = options;
  const baseUrl = getBaseApiUrl();
  const cleanEndpoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
  const fullUrl = `${baseUrl}${cleanEndpoint}`;

  const controller = new AbortController();
  const timeoutId = setTimeout(() => {
    controller.abort();
  }, timeoutMs);

  try {
    const response = await fetch(fullUrl, {
      ...fetchOptions,
      signal: controller.signal,
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        ...fetchOptions.headers,
      },
    });

    clearTimeout(timeoutId);

    let data: unknown;
    const contentType = response.headers.get('content-type');
    if (contentType && contentType.includes('application/json')) {
      data = await response.json();
    } else {
      data = await response.text();
    }

    if (!response.ok) {
      const errorMessage =
        data && typeof data === 'object' && 'message' in data
          ? String((data as { message: unknown }).message)
          : `HTTP Error ${response.status}`;
      throw new ApiError(errorMessage, response.status, data);
    }

    return data as T;
  } catch (error: unknown) {
    clearTimeout(timeoutId);

    if (error instanceof ApiError) {
      throw error;
    }

    // Handle AbortError / Timeout
    if (error instanceof Error && error.name === 'AbortError') {
      throw new TimeoutError(`Request to ${endpoint} timed out after ${timeoutMs}ms.`);
    }

    // Handle generic TypeError (typically network disconnected / connection refused)
    if (
      error instanceof TypeError ||
      (error instanceof Error && error.message.includes('Network'))
    ) {
      throw new NetworkError(
        `Unable to reach backend at ${baseUrl}. Ensure API is running and reachable.`
      );
    }

    throw new NetworkError((error as Error)?.message || 'An unexpected connection error occurred.');
  }
}

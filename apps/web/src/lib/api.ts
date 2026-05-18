import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';
import { useAuthStore } from '@/store/auth';

const api = axios.create({
  baseURL: '/api',
  headers: {
    'Content-Type': 'application/json',
  },
  withCredentials: true,
});

// Request interceptor to add auth token
api.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const token = useAuthStore.getState().accessToken;
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor for token refresh
api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as InternalAxiosRequestConfig & { _retry?: boolean };

    // If 401 and not already retrying
    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;

      try {
        const refreshToken = useAuthStore.getState().refreshToken;
        if (!refreshToken) {
          throw new Error('No refresh token');
        }

        const response = await axios.post('/api/auth/refresh', { refreshToken });
        const { accessToken, refreshToken: newRefreshToken } = response.data.data;

        useAuthStore.getState().setTokens(accessToken, newRefreshToken);

        originalRequest.headers.Authorization = `Bearer ${accessToken}`;
        return api(originalRequest);
      } catch (refreshError) {
        useAuthStore.getState().logout();
        window.location.href = '/login';
        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(error);
  }
);

export default api;

// Type-safe response wrapper
export interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
}

export interface ApiError {
  success: false;
  error: string;
  details?: unknown;
}

export function isApiError(error: unknown): error is AxiosError<ApiError> {
  return axios.isAxiosError(error);
}

/**
 * Extracts a user-friendly error message from API errors.
 * Only exposes safe validation messages - never internal details.
 */
export function getErrorMessage(error: unknown): string {
  if (!axios.isAxiosError(error)) {
    return 'An unexpected error occurred';
  }

  const response = error.response?.data as ApiError | undefined;

  if (!response) {
    return 'Unable to connect to server';
  }

  // Handle validation errors - extract first field error
  if (response.error === 'Validation error' && response.details) {
    const details = response.details as { fieldErrors?: Record<string, string[]> };
    if (details.fieldErrors) {
      const firstField = Object.keys(details.fieldErrors)[0];
      const firstError = details.fieldErrors[firstField]?.[0];
      if (firstError) return firstError;
    }
  }

  // Safe messages to pass through (400/409 client errors)
  const safeMessages = [
    'Email already in use',
    'Invalid credentials',
    'User not found',
    'Password is required',
    'Validation error',
    'Cannot delete your own account',
  ];

  const status = error.response?.status;
  if ((status === 400 || status === 409) && safeMessages.includes(response.error)) {
    return response.error;
  }

  // Generic fallback for everything else (500s, sensitive errors)
  return 'Something went wrong. Please try again.';
}

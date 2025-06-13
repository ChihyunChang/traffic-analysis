import axios from 'axios';

import type { ApiErrorData } from '@/types';

// Base API URL - use relative path for proxy
const API_BASE_URL = '/api/v1';

// Create axios clients
const createClient = (baseURL: string, useAuth = true) => {
  const client = axios.create({
    baseURL,
    // Don't set default Content-Type - let requests set their own
    // FormData needs multipart/form-data, JSON needs application/json
    timeout: 30000,
  });

  // Add request interceptor for auth if required
  if (useAuth) {
    client.interceptors.request.use(
      (config) => {
        const token = localStorage.getItem('token');
        if (token) {
          config.headers['Authorization'] = `Token ${token}`;
        }
        
        // Set Content-Type for JSON requests only (not for FormData)
        if (config.data && !(config.data instanceof FormData) && !config.headers['Content-Type']) {
          config.headers['Content-Type'] = 'application/json';
        }
        
        return config;
      },
      (error) => Promise.reject(error)
    );
  } else {
    // Add request interceptor for non-auth clients too (for Content-Type handling)
    client.interceptors.request.use(
      (config) => {
        // Set Content-Type for JSON requests only (not for FormData)
        if (config.data && !(config.data instanceof FormData) && !config.headers['Content-Type']) {
          config.headers['Content-Type'] = 'application/json';
        }
        
        return config;
      },
      (error) => Promise.reject(error)
    );
  }

  // Add response interceptor for error handling
  client.interceptors.response.use(
    (response) => {
      return response;
    },
    (error) => {
      // Handle auth errors
      if (error.response && error.response.status === 401) {
        localStorage.removeItem('token');
        // Redirect to login page if needed
        // window.location.href = '/login';
      }
      return Promise.reject(error);
    }
  );

  return client;
};

// API clients
export const clients = {
  v1: {
    private: createClient(API_BASE_URL),
    public: createClient(API_BASE_URL, false),
  },
};

// Default API client export for convenience
export const api = clients.v1.private;

// Generic API error handler
// Export the ApiError class
export class ApiError extends Error {
  status: number;
  data: ApiErrorData | undefined;

  constructor(message: string, status: number, data?: ApiErrorData) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.data = data;
  }
}

export function handleApiError(error: unknown): never {
  if (axios.isAxiosError<ApiErrorData>(error) && error.response) {
    throw new ApiError(
      error.response.data?.message || 'API request failed',
      error.response.status,
      error.response.data
    );
  }
  throw error;
}
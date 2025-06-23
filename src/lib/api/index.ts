import axios from 'axios';

import type { ApiErrorData } from '@/types';

// Base API URL - use relative path for proxy
const API_BASE_URL = '/api/v1';

// Create axios clients
const createClient = (baseURL: string, useAuth = true) => {
  const client = axios.create({
    baseURL,
    
    
    headers: {
      common: {
        // Remove any default Content-Type
      },
      post: {
        // Remove any default Content-Type for POST requests
      }
    },
    // Don't set default Content-Type - let requests set their own
// FormData needs multipart/form-data, JSON needs application/json
timeout: 30000
  });

  // Add request interceptor for auth if required
  if (useAuth) {
    client.interceptors.request.use(
      (config) => {
        const token = localStorage.getItem('token');
        if (token) {
          config.headers['Authorization'] = `Token ${token}`;
        }
        
        // Handle Content-Type based on data type
        if (config.data instanceof FormData) {
          // For FormData, ensure no Content-Type is set
          // Browser will add multipart/form-data with boundary
          delete config.headers['Content-Type'];
          delete config.headers.common?.['Content-Type'];
          delete config.headers.post?.['Content-Type'];
        } else if (config.data && !config.headers['Content-Type']) {
          // For other data types (like JSON), set appropriate Content-Type
          config.headers['Content-Type'] = 'application/json';
        }
        
        return config;
      },
      (error) => Promise.reject(error instanceof Error ? error : new Error(String(error)))
    );
  } else {
    // Add request interceptor for non-auth clients too (for Content-Type handling)
    client.interceptors.request.use(
      (config) => {
        // Handle Content-Type based on data type
        if (config.data instanceof FormData) {
          // For FormData, ensure no Content-Type is set
          // Browser will add multipart/form-data with boundary
          delete config.headers['Content-Type'];
          delete config.headers.common?.['Content-Type'];
          delete config.headers.post?.['Content-Type'];
        } else if (config.data && !config.headers['Content-Type']) {
          // For other data types (like JSON), set appropriate Content-Type
          config.headers['Content-Type'] = 'application/json';
        }
        
        return config;
      },
      (error) => Promise.reject(error instanceof Error ? error : new Error(String(error)))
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
      return Promise.reject(error instanceof Error ? error : new Error(String(error)));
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
      error.response.data?.message ?? 'API request failed',
      error.response.status,
      error.response.data
    );
  }
  throw error;
}
// axiosInstance.js
import axios from 'axios';

// Create Axios instance
// Ensure baseURL always ends with /api/v1
const baseURL = import.meta.env.VITE_API_URL || 'http://localhost:5000';
const instance = axios.create({
  baseURL: baseURL.endsWith('/api/v1') ? baseURL : `${baseURL}/api/v1`,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
  },
  withCredentials: false // Disable credentials by default
});

// Log the base URL for debugging
console.log('API Base URL:', instance.defaults.baseURL);

// List of endpoints that don't require authentication
const publicEndpoints = [
  '/auth/login',
  '/auth/register',
  '/auth/forgot-password',
  '/auth/reset-password'
];

// Request interceptor to attach token and log requests
instance.interceptors.request.use(
  (config) => {
    // Log the full request URL and method for debugging
    console.log(`[Axios] ${config.method?.toUpperCase()}: ${config.baseURL}${config.url}`, {
      params: config.params,
      data: config.data
    });
    
    // Skip token check for public endpoints
    if (publicEndpoints.some(endpoint => config.url.endsWith(endpoint))) {
      console.log('[Axios] Public endpoint - skipping auth');
      return config;
    }

    const token = localStorage.getItem('token');
    console.log('[Axios] Token from localStorage:', token ? 'Token exists' : 'No token found');
    
    // If there is no token, do not reject the request — allow unauthenticated
    // requests to proceed for endpoints that are public (or to let the server
    // decide). Only attach Authorization header when a token exists.
    if (token) {
      const authToken = token.startsWith('Bearer ') ? token : `Bearer ${token}`;
      config.headers['Authorization'] = authToken;
      console.log('[Axios] Added Authorization header to request');
    } else {
      console.warn('[Axios] No auth token available for protected endpoint:', config.url);
    }

    return config;
  },
  (error) => {                                                                                                                                                                                                                                
    console.error('Request interceptor error:', error);
    return Promise.reject(error);
  }
);

// Response interceptor for global error handling
instance.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response) {
      // Handle 401 (unauthorized) and 403 (forbidden) globally
      if (error.response.status === 401 || error.response.status === 403) {
        // Only redirect if we're not already on the login page
        if (!window.location.pathname.includes('/login')) {
          localStorage.removeItem('token');
          window.location.href = '/login';
        }
      }
      console.error('API Error:', {
        status: error.response.status,
        statusText: error.response.statusText,
        url: error.config?.url,
        method: error.config?.method,
        data: error.response.data
      });
    } else if (error.request) {
      console.error('No response received:', error.request);
    } else {
      console.error('Error:', error.message);
    }
    return Promise.reject(error);
  }
);

export default instance;

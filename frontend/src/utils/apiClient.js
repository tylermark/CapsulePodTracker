import axios from 'axios';

// API client with retry logic and better error handling
const apiClient = axios.create({
  baseURL: process.env.REACT_APP_API_URL || 'http://localhost:5000',
  timeout: 10000, // 10 second timeout
});

// Retry configuration
const MAX_RETRIES = 3;
const RETRY_DELAY = 1000; // 1 second

// Sleep utility for retry delays
const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));

// Request interceptor for logging
apiClient.interceptors.request.use(
  (config) => {
    console.log(`API Request: ${config.method?.toUpperCase()} ${config.url}`);
    return config;
  },
  (error) => {
    console.error('API Request Error:', error);
    return Promise.reject(error);
  }
);

// Response interceptor for error handling
apiClient.interceptors.response.use(
  (response) => {
    return response;
  },
  async (error) => {
    const config = error.config;

    // Don't retry if we've already retried max times
    if (!config || !config.retry) {
      config.retry = 0;
    }

    // Handle different error types
    if (error.response) {
      // Server responded with error status
      const { status, data } = error.response;
      
      console.error(`API Error ${status}:`, data);

      // Don't retry client errors (4xx)
      if (status >= 400 && status < 500) {
        return Promise.reject({
          message: data.message || data.error || 'Request failed',
          status,
          data
        });
      }

      // Retry server errors (5xx)
      if (status >= 500 && config.retry < MAX_RETRIES) {
        config.retry += 1;
        console.log(`Retrying request (${config.retry}/${MAX_RETRIES})...`);
        await sleep(RETRY_DELAY * config.retry);
        return apiClient(config);
      }

      return Promise.reject({
        message: 'Server error. Please try again later.',
        status,
        data
      });
    } else if (error.request) {
      // Request made but no response received (network error)
      console.error('Network Error:', error.message);

      // Retry network errors
      if (config.retry < MAX_RETRIES) {
        config.retry += 1;
        console.log(`Retrying request (${config.retry}/${MAX_RETRIES})...`);
        await sleep(RETRY_DELAY * config.retry);
        return apiClient(config);
      }

      return Promise.reject({
        message: 'Network error. Please check your connection and try again.',
        isNetworkError: true
      });
    } else {
      // Something else happened
      console.error('Request Error:', error.message);
      return Promise.reject({
        message: error.message || 'An unexpected error occurred'
      });
    }
  }
);

// Helper function to handle API calls with user-friendly error messages
export const handleApiCall = async (apiCall, errorContext = 'Operation') => {
  try {
    const response = await apiCall();
    return { success: true, data: response.data };
  } catch (error) {
    console.error(`${errorContext} failed:`, error);
    
    const errorMessage = error.message || `${errorContext} failed. Please try again.`;
    
    return {
      success: false,
      error: errorMessage,
      details: error
    };
  }
};

export default apiClient;

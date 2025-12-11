import axios, { AxiosInstance } from 'axios';

// Check if we're in a Node.js environment (server-side)
const isServer = typeof window === 'undefined';

// Base axios configuration for both client and server
const baseConfig = {
    // Timeout for requests
    timeout: 30000,
    // Ensure proper headers
    headers: {
        'Content-Type': 'application/json',
    },
};

// Server-side axios instance with TLS/SSL enforcement
let serverAxiosInstance: AxiosInstance | null = null;

if (isServer) {
    // Only import https module on server-side
    const https = require('https');
    
    serverAxiosInstance = axios.create({
        ...baseConfig,
        // Ensure all requests use HTTPS with proper TLS
        httpsAgent: new https.Agent({
            // Reject unauthorized certificates (enforce proper TLS)
            rejectUnauthorized: true,
            // Use secure TLS protocols
            secureProtocol: 'TLSv1_2_method',
            // Additional security options
            keepAlive: true,
            keepAliveMsecs: 1000,
        }),
    });
} else {
    // Client-side axios instance
    serverAxiosInstance = axios.create(baseConfig);
}

// Request interceptor to ensure HTTPS for all requests
serverAxiosInstance.interceptors.request.use(
    (config) => {
        // If URL is provided and starts with http://, convert to https://
        if (config.url && config.url.startsWith('http://')) {
            config.url = config.url.replace('http://', 'https://');
        }
        return config;
    },
    (error) => {
        return Promise.reject(error);
    }
);

// Response interceptor for error handling
serverAxiosInstance.interceptors.response.use(
    (response) => response,
    (error) => {
        // Log TLS/SSL errors
        if (error.code === 'UNABLE_TO_VERIFY_LEAF_SIGNATURE' || 
            error.code === 'CERT_HAS_EXPIRED' ||
            error.code === 'SELF_SIGNED_CERT_IN_CHAIN') {
            console.error('TLS/SSL verification error:', error.message);
        }
        return Promise.reject(error);
    }
);

// Client-side axios instance (for browser use)
const clientAxiosInstance = axios.create(baseConfig);

// Client-side request interceptor to ensure HTTPS
clientAxiosInstance.interceptors.request.use(
    (config) => {
        // If URL is provided and starts with http://, convert to https://
        if (config.url && config.url.startsWith('http://')) {
            config.url = config.url.replace('http://', 'https://');
        }
        // For relative URLs, ensure they use the current protocol (should be HTTPS in production)
        if (config.url && config.url.startsWith('/') && typeof window !== 'undefined') {
            // Browser will automatically use the current page's protocol
            // In production with HTTPS, this will be HTTPS
        }
        return config;
    },
    (error) => {
        return Promise.reject(error);
    }
);

// Export the appropriate instance based on environment
export default isServer ? serverAxiosInstance! : clientAxiosInstance;

// Export both instances for explicit use
export { serverAxiosInstance, clientAxiosInstance };


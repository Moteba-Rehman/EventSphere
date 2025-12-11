import { NextRequest, NextResponse } from 'next/server';

/**
 * Rate limiter configuration
 * Uses in-memory storage (can be upgraded to Redis for production)
 */

interface RateLimitConfig {
    windowMs: number; // Time window in milliseconds
    maxRequests: number; // Maximum number of requests per window
    message?: string; // Custom error message
    skipSuccessfulRequests?: boolean; // Don't count successful requests
    skipFailedRequests?: boolean; // Don't count failed requests
}

interface RateLimitStore {
    [key: string]: {
        count: number;
        resetTime: number;
    };
}

// In-memory store (for production, consider using Redis)
const store: RateLimitStore = {};

// Cleanup old entries every 5 minutes
setInterval(() => {
    const now = Date.now();
    Object.keys(store).forEach((key) => {
        if (store[key].resetTime < now) {
            delete store[key];
        }
    });
}, 5 * 60 * 1000);

/**
 * Get client identifier from request
 */
export function getClientIdentifier(req: NextRequest): string {
    // Try to get IP from various headers (for proxies/load balancers)
    const forwarded = req.headers.get('x-forwarded-for');
    const realIp = req.headers.get('x-real-ip');
    const ip = forwarded?.split(',')[0] || realIp || req.ip || 'unknown';
    
    // Include user agent for additional identification
    const userAgent = req.headers.get('user-agent') || 'unknown';
    
    // Create a hash-like identifier (simple approach)
    return `${ip}-${userAgent.substring(0, 50)}`;
}

/**
 * Get rate limit entry for a client identifier (for adding headers)
 */
export function getRateLimitEntry(identifier: string): { count: number; resetTime: number } | null {
    return store[identifier] || null;
}

/**
 * Rate limiter middleware function
 */
export function rateLimit(config: RateLimitConfig) {
    return async (req: NextRequest): Promise<NextResponse | null> => {
        const identifier = getClientIdentifier(req);
        const now = Date.now();
        
        // Get or create entry for this identifier
        let entry = store[identifier];
        
        if (!entry || entry.resetTime < now) {
            // Create new entry or reset expired one
            entry = {
                count: 0,
                resetTime: now + config.windowMs,
            };
            store[identifier] = entry;
        }
        
        // Increment request count
        entry.count++;
        
        // Check if limit exceeded
        if (entry.count > config.maxRequests) {
            const retryAfter = Math.ceil((entry.resetTime - now) / 1000);
            
            return NextResponse.json(
                {
                    success: false,
                    message: config.message || 'Too many requests, please try again later.',
                    retryAfter,
                },
                {
                    status: 429,
                    headers: {
                        'Retry-After': retryAfter.toString(),
                        'X-RateLimit-Limit': config.maxRequests.toString(),
                        'X-RateLimit-Remaining': '0',
                        'X-RateLimit-Reset': new Date(entry.resetTime).toISOString(),
                    },
                }
            );
        }
        
        // Add rate limit headers to response
        const remaining = Math.max(0, config.maxRequests - entry.count);
        
        // Return null to continue (we'll add headers in the route handler)
        return null;
    };
}

/**
 * Rate limiter wrapper for API routes
 * Usage: export const POST = withRateLimit(rateLimitConfig, async (req) => { ... })
 */
export function withRateLimit<T extends any[]>(
    config: RateLimitConfig,
    handler: (req: NextRequest, ...args: T) => Promise<NextResponse>
) {
    const limiter = rateLimit(config);
    
    return async (req: NextRequest, ...args: T): Promise<NextResponse> => {
        // Check rate limit
        const rateLimitResponse = await limiter(req);
        if (rateLimitResponse) {
            return rateLimitResponse;
        }
        
        // Get rate limit info for headers
        const identifier = getClientIdentifier(req);
        const entry = store[identifier];
        const remaining = entry ? Math.max(0, config.maxRequests - entry.count) : config.maxRequests;
        
        // Execute handler
        const response = await handler(req, ...args);
        
        // Add rate limit headers
        if (entry) {
            response.headers.set('X-RateLimit-Limit', config.maxRequests.toString());
            response.headers.set('X-RateLimit-Remaining', remaining.toString());
            response.headers.set('X-RateLimit-Reset', new Date(entry.resetTime).toISOString());
        }
        
        return response;
    };
}

/**
 * Predefined rate limit configurations
 */
export const rateLimitConfigs = {
    // Strict rate limiting for authentication (prevent brute force)
    auth: {
        windowMs: 15 * 60 * 1000, // 15 minutes
        maxRequests: 5, // 5 attempts per 15 minutes
        message: 'Too many authentication attempts. Please try again later.',
    },
    
    // Moderate rate limiting for registration
    registration: {
        windowMs: 60 * 60 * 1000, // 1 hour
        maxRequests: 3, // 3 registrations per hour
        message: 'Too many registration attempts. Please try again later.',
    },
    
    // Rate limiting for file uploads (prevent resource exhaustion)
    fileUpload: {
        windowMs: 60 * 60 * 1000, // 1 hour
        maxRequests: 10, // 10 uploads per hour
        message: 'Too many file uploads. Please try again later.',
    },
    
    // Rate limiting for sensitive operations
    sensitive: {
        windowMs: 60 * 1000, // 1 minute
        maxRequests: 10, // 10 requests per minute
        message: 'Too many requests. Please slow down.',
    },
    
    // General API rate limiting
    general: {
        windowMs: 60 * 1000, // 1 minute
        maxRequests: 60, // 60 requests per minute
        message: 'Too many requests. Please try again later.',
    },
};


import { RateLimiterMemory, RateLimiterRes } from 'rate-limiter-flexible';
import { NextRequest, NextResponse } from 'next/server';

/**
 * Rate limiter configuration for authentication endpoints
 * Uses rate-limiter-flexible library for robust rate limiting
 */

// IP-based rate limiter for login attempts
// 5 attempts per 15 minutes per IP
const ipRateLimiter = new RateLimiterMemory({
    points: 5, // Number of attempts
    duration: 15 * 60, // Per 15 minutes (in seconds)
    blockDuration: 15 * 60, // Block for 15 minutes after limit exceeded
});

// Account-based rate limiter (additional protection)
// 10 attempts per hour per email
const accountRateLimiter = new RateLimiterMemory({
    points: 10,
    duration: 60 * 60, // Per hour
    blockDuration: 60 * 60, // Block for 1 hour
});

/**
 * Get client IP address from request
 */
export function getClientIP(req: NextRequest): string {
    // Try various headers for IP (works with proxies, load balancers, etc.)
    const forwarded = req.headers.get('x-forwarded-for');
    const realIp = req.headers.get('x-real-ip');
    const cfConnectingIp = req.headers.get('cf-connecting-ip'); // Cloudflare
    
    // Extract first IP from forwarded header (can contain multiple IPs)
    const ip = forwarded?.split(',')[0]?.trim() || 
               realIp || 
               cfConnectingIp || 
               req.ip || 
               'unknown';
    
    return ip;
}

/**
 * Rate limit response interface
 */
export interface RateLimitResult {
    allowed: boolean;
    response?: NextResponse;
    remainingPoints?: number;
    msBeforeNext?: number;
}

/**
 * Check IP-based rate limit
 */
export async function checkIPRateLimit(req: NextRequest): Promise<RateLimitResult> {
    try {
        const ip = getClientIP(req);
        
        if (ip === 'unknown') {
            // If we can't determine IP, allow but log warning
            console.warn('Could not determine client IP for rate limiting');
            return { allowed: true };
        }

        const result = await ipRateLimiter.consume(ip);
        
        return {
            allowed: true,
            remainingPoints: result.remainingPoints,
            msBeforeNext: result.msBeforeNext,
        };
    } catch (rateLimiterRes: any) {
        // Rate limit exceeded
        if (rateLimiterRes instanceof Error && rateLimiterRes.message === 'RateLimiterRes') {
            const res = rateLimiterRes as unknown as RateLimiterRes;
            const retryAfter = Math.ceil(res.msBeforeNext / 1000);
            
            return {
                allowed: false,
                response: NextResponse.json(
                    {
                        error: 'Too many authentication attempts from this IP. Please try again later.',
                        retryAfter,
                    },
                    {
                        status: 429,
                        headers: {
                            'Retry-After': retryAfter.toString(),
                            'X-RateLimit-Limit': '5',
                            'X-RateLimit-Remaining': '0',
                            'X-RateLimit-Reset': new Date(Date.now() + res.msBeforeNext).toISOString(),
                        },
                    }
                ),
                msBeforeNext: res.msBeforeNext,
            };
        }
        
        // Unknown error - allow request but log
        console.error('Rate limiter error:', rateLimiterRes);
        return { allowed: true };
    }
}

/**
 * Check account-based rate limit (by email)
 */
export async function checkAccountRateLimit(email: string): Promise<RateLimitResult> {
    try {
        if (!email) {
            return { allowed: true };
        }

        // Normalize email for rate limiting
        const normalizedEmail = email.toLowerCase().trim();
        const result = await accountRateLimiter.consume(normalizedEmail);
        
        return {
            allowed: true,
            remainingPoints: result.remainingPoints,
            msBeforeNext: result.msBeforeNext,
        };
    } catch (rateLimiterRes: any) {
        // Rate limit exceeded
        if (rateLimiterRes instanceof Error && rateLimiterRes.message === 'RateLimiterRes') {
            const res = rateLimiterRes as unknown as RateLimiterRes;
            const retryAfter = Math.ceil(res.msBeforeNext / 1000);
            
            return {
                allowed: false,
                response: NextResponse.json(
                    {
                        error: 'Too many authentication attempts for this account. Please try again later.',
                        retryAfter,
                    },
                    {
                        status: 429,
                        headers: {
                            'Retry-After': retryAfter.toString(),
                            'X-RateLimit-Limit': '10',
                            'X-RateLimit-Remaining': '0',
                            'X-RateLimit-Reset': new Date(Date.now() + res.msBeforeNext).toISOString(),
                        },
                    }
                ),
                msBeforeNext: res.msBeforeNext,
            };
        }
        
        // Unknown error - allow request but log
        console.error('Account rate limiter error:', rateLimiterRes);
        return { allowed: true };
    }
}

/**
 * Reset rate limit for an IP (useful after successful login)
 */
export async function resetIPRateLimit(ip: string): Promise<void> {
    try {
        await ipRateLimiter.delete(ip);
    } catch (error) {
        // Ignore errors on reset
        console.error('Error resetting IP rate limit:', error);
    }
}

/**
 * Reset rate limit for an account (useful after successful login)
 */
export async function resetAccountRateLimit(email: string): Promise<void> {
    try {
        if (!email) return;
        const normalizedEmail = email.toLowerCase().trim();
        await accountRateLimiter.delete(normalizedEmail);
    } catch (error) {
        // Ignore errors on reset
        console.error('Error resetting account rate limit:', error);
    }
}


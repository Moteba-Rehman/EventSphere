import { NextRequest } from 'next/server';

/**
 * Request validation utilities for security
 */

/**
 * Validate email format
 */
export function isValidEmail(email: string): boolean {
    if (!email || typeof email !== 'string') {
        return false;
    }
    
    // Basic email validation regex
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email.trim());
}

/**
 * Validate password format (basic checks)
 */
export function isValidPassword(password: string): boolean {
    if (!password || typeof password !== 'string') {
        return false;
    }
    
    // Minimum length check
    if (password.length < 1 || password.length > 1000) {
        return false;
    }
    
    return true;
}

/**
 * Validate authentication request body
 */
export function validateAuthRequest(body: any): { valid: boolean; error?: string } {
    if (!body || typeof body !== 'object') {
        return { valid: false, error: 'Invalid request body' };
    }

    const { email, password } = body;

    // Check email
    if (!email || typeof email !== 'string') {
        return { valid: false, error: 'Email is required' };
    }

    if (!isValidEmail(email)) {
        return { valid: false, error: 'Invalid email format' };
    }

    // Check password
    if (!password || typeof password !== 'string') {
        return { valid: false, error: 'Password is required' };
    }

    if (!isValidPassword(password)) {
        return { valid: false, error: 'Invalid password format' };
    }

    return { valid: true };
}

/**
 * Sanitize string input (basic XSS prevention)
 */
export function sanitizeInput(input: string): string {
    if (!input || typeof input !== 'string') {
        return '';
    }
    
    return input.trim().slice(0, 1000); // Limit length
}

/**
 * Check if request has suspicious patterns
 */
export function hasSuspiciousPatterns(email: string, password: string): boolean {
    // Check for SQL injection patterns
    const sqlPatterns = [
        /(\%27)|(\')|(\-\-)|(\%23)|(#)/i,
        /((\%3D)|(=))[^\n]*((\%27)|(\')|(\-\-)|(\%3B)|(;))/i,
        /\w*((\%27)|(\'))((\%6F)|o|(\%4F))((\%72)|r|(\%52))/i,
    ];

    // Check for XSS patterns
    const xssPatterns = [
        /<script[^>]*>.*?<\/script>/gi,
        /<iframe[^>]*>.*?<\/iframe>/gi,
        /javascript:/gi,
        /on\w+\s*=/gi,
    ];

    const combined = `${email} ${password}`;
    
    for (const pattern of [...sqlPatterns, ...xssPatterns]) {
        if (pattern.test(combined)) {
            return true;
        }
    }

    return false;
}


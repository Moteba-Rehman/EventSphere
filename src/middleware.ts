import { withAuth } from "next-auth/middleware";
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { checkIPRateLimit } from "@/utils/rateLimiter";

/**
 * Check rate limit for authentication endpoints
 * Uses rate-limiter-flexible library for robust protection
 */
async function checkAuthRateLimit(req: NextRequest): Promise<NextResponse | null> {
    // Only apply to auth endpoints (login attempts)
    const pathname = req.nextUrl.pathname;
    
    // Check if this is an auth endpoint that handles login
    const isAuthEndpoint = pathname.startsWith('/api/auth/') && (
        pathname.includes('/callback/credentials') ||
        pathname.includes('/signin') ||
        pathname === '/api/auth/callback/credentials'
    );
    
    if (!isAuthEndpoint) {
        return null;
    }

    // Only check POST requests (actual login attempts)
    if (req.method !== 'POST') {
        return null;
    }

    try {
        // Check IP-based rate limit
        const rateLimitResult = await checkIPRateLimit(req);
        
        if (!rateLimitResult.allowed && rateLimitResult.response) {
            return rateLimitResult.response;
        }
        
        return null;
    } catch (error) {
        // If rate limiting fails, log error but allow request (fail open for availability)
        console.error('Rate limit check error:', error);
        return null;
    }
}

// HTTPS enforcement middleware
function enforceHTTPS(req: NextRequest) {
    // Enforce HTTPS in production and development (when using HTTPS server)
    // Allow HTTP only if explicitly using HTTP dev server (dev:http script)
    const useHTTPS = process.env.USE_HTTPS !== 'false';
    
    if (useHTTPS) {
        const protocol = req.headers.get('x-forwarded-proto') || 
                       (req.nextUrl.protocol === 'https:' ? 'https' : 'http');
        
        if (protocol === 'http') {
            const httpsUrl = req.nextUrl.clone();
            httpsUrl.protocol = 'https:';
            return NextResponse.redirect(httpsUrl, 301);
        }
    }
    return null;
}

// Protected routes that require authentication
const protectedRoutes = ["/events"];

// Combine NextAuth middleware with HTTPS enforcement and rate limiting
export default withAuth(
    async function middleware(req: NextRequest) {
        // First, check rate limit for auth endpoints (before HTTPS check to save processing)
        const rateLimitResponse = await checkAuthRateLimit(req);
        if (rateLimitResponse) {
            return rateLimitResponse;
        }

        // Then, enforce HTTPS for all requests
        const httpsRedirect = enforceHTTPS(req);
        if (httpsRedirect) {
            return httpsRedirect;
        }

        // For protected routes, auth is already checked by withAuth
        // For other routes, just pass through
        return NextResponse.next();
    },
    {
        callbacks: {
            authorized: ({ token, req }) => {
                // Only require auth for protected routes
                const pathname = req.nextUrl.pathname;
                const isProtectedRoute = protectedRoutes.some(route => 
                    pathname.startsWith(route)
                );
                
                // If it's a protected route, require token
                if (isProtectedRoute) {
                    return !!token;
                }
                
                // For non-protected routes, allow through (HTTPS still enforced)
                return true;
            },
        },
    }
);

export const config = { 
    matcher: [
        /*
         * Match all request paths except for the ones starting with:
         * - _next/static (static files)
         * - _next/image (image optimization files)
         * - favicon.ico (favicon file)
         * - public files (images, uploads, etc.)
         * 
         * This includes /api/auth routes for rate limiting
         */
        '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
    ] 
};
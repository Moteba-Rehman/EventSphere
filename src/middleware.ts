import { withAuth } from "next-auth/middleware";
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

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

// Combine NextAuth middleware with HTTPS enforcement
export default withAuth(
    function middleware(req: NextRequest) {
        // First, enforce HTTPS for all requests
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
         * - api (API routes)
         * - _next/static (static files)
         * - _next/image (image optimization files)
         * - favicon.ico (favicon file)
         * - public files (images, uploads, etc.)
         */
        '/((?!api|_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
    ] 
};
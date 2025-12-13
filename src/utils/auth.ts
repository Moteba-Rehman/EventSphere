import CredentialsProvider from "next-auth/providers/credentials";
import { NextAuthOptions } from "next-auth";
import { dbConnect } from "./database";
import { UserModel } from "./models";
import argon2 from "argon2";
import {
    isAccountLocked,
    recordFailedLoginAttempt,
    resetFailedLoginAttempts,
} from "./authSecurity";
import { checkAccountRateLimit, resetAccountRateLimit } from "./rateLimiter";
import { sanitizeInput, hasSuspiciousPatterns, isValidEmail } from "./requestValidator";

export const authConfig: NextAuthOptions = {
    pages: {
        signIn: "/login",
    },
    // Ensure NEXTAUTH_URL uses HTTPS in production
    ...(process.env.NODE_ENV === 'production' && process.env.NEXTAUTH_URL && {
        url: process.env.NEXTAUTH_URL.startsWith('http://')
            ? process.env.NEXTAUTH_URL.replace('http://', 'https://')
            : process.env.NEXTAUTH_URL,
    }),
    session: {
        /**
         * Use JWT-based sessions so that tokens always have explicit expiry and can
         * carry minimal identity/role information.
         */
        strategy: "jwt",
        maxAge: 60 * 60 * 8, // 8 hours
    },
    jwt: {
        maxAge: 60 * 60 * 8, // 8 hours
    },
    providers: [
        CredentialsProvider({
            name: "credentials",
            credentials: {
                email: {
                    label: "Email",
                    type: "email",
                    placeholder: "example@example.com",
                },
                password: { label: "Password", type: "password" },
            },
            async authorize(credentials) {
                if (!credentials || !credentials.email || !credentials.password) {
                    return null;
                }

                const startTime = Date.now();
                let user: any = null;
                let passwordMatches = false;

                try {
                    // Sanitize inputs
                    const email = sanitizeInput(credentials.email);
                    const password = sanitizeInput(credentials.password);

                    // Validate email format
                    if (!isValidEmail(email)) {
                        return null;
                    }

                    // Check for suspicious patterns (SQL injection, XSS, etc.)
                    if (hasSuspiciousPatterns(email, password)) {
                        // Log suspicious activity but don't reveal it
                        console.warn('Suspicious authentication attempt detected');
                        return null;
                    }

                    // Additional account-based rate limiting (second layer of protection)
                    const accountRateLimit = await checkAccountRateLimit(email);
                    if (!accountRateLimit.allowed) {
                        // Rate limited - return null (don't reveal it's rate limiting to prevent enumeration)
                        return null;
                    }

                    await dbConnect();

                    // Find user (use sanitized email)
                    user = await UserModel.findOne({
                        $or: [{ email }, { username: email }],
                    });

                    // Always perform password verification to normalize timing
                    // This prevents timing attacks that could reveal if user exists
                    if (user) {
                        // User exists - verify password
                        passwordMatches = await argon2.verify(user.password, credentials.password);
                        
                        // Check if account is locked
                        const locked = await isAccountLocked(user._id.toString());
                        if (locked) {
                            // Account is locked - still perform timing normalization
                            passwordMatches = false;
                        }
                    } else {
                        // User doesn't exist - perform dummy hash operation to normalize timing
                        // Hash the provided password to consume similar time as verification
                        // This prevents timing differences that could reveal user existence
                        try {
                            await argon2.hash(credentials.password, {
                                type: argon2.argon2id,
                                memoryCost: 65536,
                                timeCost: 3,
                                parallelism: 4,
                            });
                        } catch {
                            // Ignore errors - we just need to consume time
                        }
                        passwordMatches = false;
                    }

                    // Normalize response time to prevent timing attacks
                    // Ensure minimum response time regardless of user existence
                    const elapsed = Date.now() - startTime;
                    const minResponseTime = 200; // Minimum response time in ms
                    if (elapsed < minResponseTime) {
                        await new Promise(resolve => setTimeout(resolve, minResponseTime - elapsed));
                    }

                    if (!passwordMatches) {
                        // Record failed attempt only if user exists (to prevent enumeration via DB writes)
                        if (user) {
                            await recordFailedLoginAttempt(email);
                        }
                        // Always return null with same timing - don't reveal if user exists
                        return null;
                    }

                    // Successful login - reset failed attempts and rate limits
                    await resetFailedLoginAttempts(user._id.toString());
                    await resetAccountRateLimit(email);

                    return {
                        id: user._id.toString(),
                        username: user.username,
                        email: user.email,
                        profilePicture: user.profilePicture,
                        balance: user.balance,
                        role: user.role,
                    };
                } catch (error) {
                    // Log error but don't reveal details
                    console.error("Authentication error:", error);
                    
                    // Normalize timing even on errors
                    const elapsed = Date.now() - startTime;
                    const minResponseTime = 200;
                    if (elapsed < minResponseTime) {
                        await new Promise(resolve => setTimeout(resolve, minResponseTime - elapsed));
                    }
                    
                    return null;
                }
            },
        }),
    ],
    callbacks: {
        async jwt({ token, user, trigger, session }) {
            if (trigger === "update") {
                if (session?.profilePicture) {
                    token.profilePicture = session.profilePicture;
                } else if (session?.username) {
                    token.username = session.username;
                }
            }

            if (user) {
                token.id = user.id;
                token.username = user.username;
                token.email = user.email;
                token.profilePicture = user.profilePicture;
                token.balance = user.balance;

                const typedUser = user as typeof user & {
                    role?: "user" | "organizer" | "admin";
                };

                token.role = typedUser.role ?? "user";
            }

            return token;
        },
        async session({ session, token }) {
            if (token && session.user) {
                session.user.id = token.id as string;
                session.user.username = token.username as string;
                session.user.email = token.email as string;
                session.user.profilePicture = token.profilePicture as string;
                session.user.balance = token.balance as number;
                session.user.role =
                    (token as typeof token & {
                        role?: "user" | "organizer" | "admin";
                    }).role ?? "user";
            }
            return session;
        },
    },
    secret: process.env.NEXTAUTH_SECRET,
};
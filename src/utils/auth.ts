import CredentialsProvider from "next-auth/providers/credentials";
import { NextAuthOptions } from "next-auth";
import { dbConnect } from "./database";
import { UserModel } from "./models";
import argon2 from "argon2";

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

                await dbConnect();

                const user = await UserModel.findOne({
                    $or: [{ email: credentials.email }, { username: credentials.email }],
                });

                if (!user) {
                    return null;
                }

                const passwordMatches = await argon2.verify(user.password, credentials.password);

                if (!passwordMatches) {
                    return null;
                }

                return {
                    id: user._id.toString(),
                    username: user.username,
                    email: user.email,
                    profilePicture: user.profilePicture,
                    balance: user.balance,
                    role: user.role,
                };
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
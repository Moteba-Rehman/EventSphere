import { dbConnect } from "@/utils/database";
import { UserModel } from "@/utils/models";
import { NextResponse } from "next/server";
import argon2 from "argon2";

export async function POST(req: Request) {
    const startTime = Date.now();
    const { username, email, password } = await req.json();

    if (!username || !email || !password) {
        return NextResponse.json(
            { success: false, message: "Missing required fields" },
            { status: 400 }
        );
    }

    await dbConnect();
    
    // Always perform password hashing to normalize timing (prevents timing attacks)
    // This ensures similar response times whether user exists or not
    const hashedPassPromise = argon2.hash(password, {
        type: argon2.argon2id,
    });

    const existingUser = await UserModel.findOne({ $or: [{ username }, { email }] });

    // Always hash password to normalize timing, even if user exists
    const hashedPass = await hashedPassPromise;

    if (existingUser) {
        // Normalize timing: ensure minimum response time to prevent enumeration
        const elapsed = Date.now() - startTime;
        const minResponseTime = 150; // Minimum response time in ms
        if (elapsed < minResponseTime) {
            await new Promise(resolve => setTimeout(resolve, minResponseTime - elapsed));
        }

        // Return generic message - don't reveal if username or email exists
        return NextResponse.json(
            { success: false, message: "Unable to create account. Please try again." },
            { status: 200 }
        );
    }

    const newUser = new UserModel({
        username,
        email,
        password: hashedPass,
        role: "user",
        profilePicture: "",
    });

    await newUser.save();

    // Normalize timing for successful registration too
    const elapsed = Date.now() - startTime;
    const minResponseTime = 150;
    if (elapsed < minResponseTime) {
        await new Promise(resolve => setTimeout(resolve, minResponseTime - elapsed));
    }

    return NextResponse.json(
        { success: true, message: "Account created successfully!" },
        { status: 200 }
    );
}
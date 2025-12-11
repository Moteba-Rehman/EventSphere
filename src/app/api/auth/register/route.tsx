import { dbConnect } from "@/utils/database";
import { UserModel } from "@/utils/models";
import { NextResponse } from "next/server";
import argon2 from "argon2";

export async function POST(req: Request) {
    const { username, email, password } = await req.json();

    if (!username || !email || !password) {
        return NextResponse.json(
            { success: false, message: "Missing required fields" },
            { status: 400 }
        );
    }

    await dbConnect();
    const existingUser = await UserModel.findOne({ $or: [{ username }, { email }] });

    if (existingUser) {
        return NextResponse.json(
            { success: false, message: "There is already an account with this username or email!" },
            { status: 200 }
        );
    }

    const hashedPass = await argon2.hash(password, {
        type: argon2.argon2id,
    });

    const newUser = new UserModel({
        username,
        email,
        password: hashedPass,
        role: "user",
        profilePicture: "",
    });

    await newUser.save();

    return NextResponse.json(
        { success: true, message: "Account created successfully!" },
        { status: 200 }
    );
}
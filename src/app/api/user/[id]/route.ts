import { dbConnect } from "@/utils/database";
import { EventModel, ReviewModel, UserModel } from "@/utils/models";
import { NextResponse } from "next/server";
import argon2 from "argon2";
import { getServerSession } from "next-auth";
import { authConfig } from "@/utils/auth";

export async function GET(req: Request, { params }: { params: { id: string } }) {
    const { id } = params;

    const session = await getServerSession(authConfig);

    if (!session) {
        return NextResponse.json(
            { success: false, message: "Unauthorized" },
            { status: 401 }
        );
    }

    const isSelf = session.user.id === id;
    const isAdmin = session.user.role === "admin";

    if (!isSelf && !isAdmin) {
        return NextResponse.json(
            { success: false, message: "Forbidden" },
            { status: 403 }
        );
    }

    await dbConnect();
    const user = await UserModel.findById(id);

    if (!user) {
        return NextResponse.json(
            { success: false, message: "User not found" },
            { status: 404 }
        );
    }

    const events = await EventModel.find({ organizer: id });
    const reviews = await ReviewModel.find({ user: id })
        .populate("event", "title")
        .populate("user", "username profilePicture");

    return NextResponse.json({ success: true, user, events, reviews }, { status: 200 });
}

export async function PUT(req: Request, { params }: { params: { id: string } }) {
    const { id } = params;

    const session = await getServerSession(authConfig);

    if (!session) {
        return NextResponse.json(
            { success: false, message: "Unauthorized" },
            { status: 401 }
        );
    }

    const isSelf = session.user.id === id;
    const isAdmin = session.user.role === "admin";

    if (!isSelf && !isAdmin) {
        return NextResponse.json(
            { success: false, message: "Forbidden" },
            { status: 403 }
        );
    }

    await dbConnect();

    if (!id) {
        return NextResponse.json(
            { success: false, message: "User ID is required" },
            { status: 400 }
        );
    }

    try {
        const updates = await req.json();

        if (!updates || Object.keys(updates).length === 0) {
            return NextResponse.json(
                { success: false, message: "No updates provided" },
                { status: 400 }
            );
        }

        const user = await UserModel.findById(id);

        if (!user) {
            return NextResponse.json(
                { success: false, message: "User not found" },
                { status: 404 }
            );
        }

        if (updates.currentPassword && updates.newPassword) {
            const isMatch = await argon2.verify(user.password, updates.currentPassword);

            if (!isMatch) {
                return NextResponse.json(
                    { success: false, message: "Incorrect current password" },
                    { status: 200 }
                );
            }

            const hashedPassword = await argon2.hash(updates.newPassword, {
                type: argon2.argon2id,
            });

            user.password = hashedPassword;
            await user.save();

            return NextResponse.json(
                { success: true, message: "Password updated successfully" },
                { status: 200 }
            );
        }

        delete updates.currentPassword;
        delete updates.newPassword;

        const updatedUser = await UserModel.findByIdAndUpdate(id, updates, {
            new: true,
            runValidators: true,
        });

        return NextResponse.json(
            { success: true, message: "User updated successfully", user: updatedUser },
            { status: 200 }
        );
    } catch (error) {
        console.error("Error updating user:", error);
        return NextResponse.json(
            { success: false, message: "Failed to update user" },
            { status: 500 }
        );
    }
}
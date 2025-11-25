import { dbConnect } from "@/utils/database";
import { EventModel } from "@/utils/models";
import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authConfig } from "@/utils/auth";

export async function GET(req: NextRequest) {
    const url = new URL(req.url);
    const userIdFromQuery = url.searchParams.get("userId");

    const session = await getServerSession(authConfig);

    if (!session) {
        return NextResponse.json(
            { success: false, message: "Unauthorized" },
            { status: 401 }
        );
    }

    const isSelf = userIdFromQuery === null || userIdFromQuery === session.user.id;
    const isAdmin = session.user.role === "admin";
    const organizerId = isSelf || !isAdmin ? session.user.id : userIdFromQuery;

    await dbConnect();

    try {
        const events = await EventModel.find({ organizer: organizerId }).populate("reviews");

        if (events.length > 0) {
            return NextResponse.json({ success: true, events }, { status: 200 });
        } else {
            return NextResponse.json(
                { success: false, message: "This user doesn't have any events!" },
                { status: 404 }
            );
        }
    } catch (error) {
        console.error("Error fetching events with ratings:", error);
        return NextResponse.json(
            { success: false, message: "Failed to fetch events." },
            { status: 500 }
        );
    }
}
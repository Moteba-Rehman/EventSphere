import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authConfig } from "@/utils/auth";
import { dbConnect } from "@/utils/database";
import { BookingModel } from "@/utils/models";

export async function GET() {
    const session = await getServerSession(authConfig);

    if (!session) {
        return NextResponse.json(
            { success: false, message: "Unauthorized" },
            { status: 401 }
        );
    }

    await dbConnect();

    try {
        const bookings = await BookingModel.find({
            user: session.user.id,
        }).populate("event");

        // Extract unique events the user has a reservation for
        const seen = new Set<string>();
        const events = bookings
            .map((booking) => booking.event)
            .filter((event: any) => {
                if (!event?._id) return false;
                const id = event._id.toString();
                if (seen.has(id)) return false;
                seen.add(id);
                return true;
            });

        return NextResponse.json(
            { success: true, events },
            { status: 200 }
        );
    } catch (error) {
        console.error("Error fetching user reservations:", error);
        return NextResponse.json(
            { success: false, message: "Failed to fetch reservations." },
            { status: 500 }
        );
    }
}



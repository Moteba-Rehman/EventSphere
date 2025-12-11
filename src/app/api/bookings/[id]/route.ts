import { dbConnect } from "@/utils/database";
import { BookingModel, EventModel } from "@/utils/models";
import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authConfig } from "@/utils/auth";

export async function GET(req: Request, { params }: { params: { id: string } }) {
    const { id: eventId } = params;

    const session = await getServerSession(authConfig);

    if (!session) {
        return NextResponse.json(
            { success: false, message: "Unauthorized" },
            { status: 401 }
        );
    }

    await dbConnect();

    const event = await EventModel.findById(eventId);

    if (!event) {
        return NextResponse.json(
            { success: false, message: "Event not found" },
            { status: 404 }
        );
    }

    const isOrganizer = event.organizer?.toString() === session.user.id;
    const isAdmin = session.user.role === "admin";

    if (!isOrganizer && !isAdmin) {
        return NextResponse.json(
            { success: false, message: "Forbidden" },
            { status: 403 }
        );
    }

    const bookings = await BookingModel.find({ event: eventId });

    return NextResponse.json({ success: true, bookings }, { status: 200 });
}
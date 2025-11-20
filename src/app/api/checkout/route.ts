import { NextRequest, NextResponse } from "next/server";
import { dbConnect } from "@/utils/database";
import { BookingModel, EventModel } from "@/utils/models";
import { getServerSession } from "next-auth";
import { authConfig } from "@/utils/auth";

interface ReservationBody {
    quantity: number;
    eventId: string;
}

export async function POST(req: NextRequest) {
    try {
        const session = await getServerSession(authConfig);

        if (!session) {
            return NextResponse.json(
                { error: "Unauthorized" },
                { status: 401 }
            );
        }

        const { quantity, eventId }: ReservationBody = await req.json();

        if (!eventId || !quantity || quantity <= 0) {
            return NextResponse.json(
                { error: "Missing or invalid required fields" },
                { status: 400 }
            );
        }

        await dbConnect();

        // Check seat availability
        const event = await EventModel.findById(eventId);
        if (!event) {
            return NextResponse.json(
                { error: "Event not found" },
                { status: 404 }
            );
        }

        const availableSeats = event.availableSeats - event.bookedSeats;
        if (availableSeats < quantity) {
            return NextResponse.json(
                { error: "Not enough seats available" },
                { status: 400 }
            );
        }

        const booking = new BookingModel({
            event: eventId,
            user: session.user.id,
            numberOfSeats: quantity,
            status: "reserved",
        });
        await booking.save();

        // Update booked seats
        await EventModel.findByIdAndUpdate(
            eventId,
            { $inc: { bookedSeats: quantity } },
            { new: true }
        );

        return NextResponse.json(
            {
                success: true,
                bookingId: booking._id,
                message: "Seat(s) reserved successfully",
            },
            { status: 200 }
        );
    } catch (error) {
        console.error("Reservation error:", error);
        return NextResponse.json(
            { error: "Failed to create reservation" },
            { status: 500 }
        );
    }
}

import { NextRequest, NextResponse } from "next/server";
import { dbConnect } from "@/utils/database";
import { BookingModel, EventModel, UserModel } from "@/utils/models";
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

        // Get user information for ticket
        const user = await UserModel.findById(session.user.id);
        if (!user) {
            return NextResponse.json(
                { error: "User not found" },
                { status: 404 }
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

        // Generate ticket with QR code
        try {
            const { v4: uuidv4 } = await import('uuid');
            const { generateTicket } = await import("@/utils/generate-ticket-node");
            
            const ticketId = uuidv4();
            const eventDateObj = new Date(event.date);
            const expiresAt = new Date(eventDateObj);
            expiresAt.setDate(expiresAt.getDate() + 1);

            const payload = {
                ticket_id: ticketId,
                user_name: user.username,
                event_name: event.title,
                event_date: eventDateObj.toISOString(),
                issued_at: new Date().toISOString(),
                expires_at: expiresAt.toISOString(),
                booking_id: booking._id.toString(),
                seats: quantity
            };

            const ticketNumber = booking._id.toString().replace(/[^a-zA-Z0-9]/g, "").substring(0, 10) || Date.now().toString();
            const result = await generateTicket(payload, ticketNumber);
            
            // Update booking with ticket information
            booking.ticketId = ticketId;
            booking.qrSignature = result.signature || '';
            booking.qrCodePath = result.qrCodePath;
            await booking.save();
        } catch (ticketError) {
            console.error("Error generating ticket:", ticketError);
            // Don't fail the booking if ticket generation fails
        }

        return NextResponse.json(
            {
                success: true,
                bookingId: booking._id,
                ticketId: booking.ticketId,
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

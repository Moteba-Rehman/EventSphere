import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authConfig } from "@/utils/auth";
import { dbConnect } from "@/utils/database";
import { BookingModel } from "@/utils/models";
import { generateTicket } from "@/utils/generate-ticket-node";
import { v4 as uuidv4 } from "uuid";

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
            status: { $ne: "cancelled" }
        }).populate("event");

        // Backfill tickets that failed to generate previously
        for (const booking of bookings) {
            await ensureTicketForBooking(booking, session.user.username);
        }

        // Group bookings by event and include booking details
        const eventMap = new Map();
        
        bookings.forEach((booking: any) => {
            const event = booking.event;
            if (!event?._id) return;
            
            const eventId = event._id.toString();
            if (!eventMap.has(eventId)) {
                eventMap.set(eventId, {
                    event: event,
                    bookings: [],
                    totalSeats: 0
                });
            }
            
            const eventData = eventMap.get(eventId);
            eventData.bookings.push({
                bookingId: booking._id.toString(),
                numberOfSeats: booking.numberOfSeats,
                bookingDate: booking.bookingDate,
                ticketId: booking.ticketId,
                qrCodePath: booking.qrCodePath,
                status: booking.status
            });
            eventData.totalSeats += booking.numberOfSeats;
        });

        // Convert map to array
        const reservations = Array.from(eventMap.values()).map(item => ({
            ...item.event.toObject(),
            bookings: item.bookings,
            totalSeats: item.totalSeats
        }));

        return NextResponse.json(
            { success: true, reservations },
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

async function ensureTicketForBooking(booking: any, username: string) {
    try {
        if (!booking) return;
        if (booking.ticketId && booking.qrCodePath) {
            return;
        }
        if (!booking.event) {
            return;
        }

        const ticketId = uuidv4();
        const eventDate = booking.event.date ? new Date(booking.event.date) : new Date();
        const expiresAt = new Date(eventDate);
        expiresAt.setDate(expiresAt.getDate() + 1);

        const payload = {
            ticket_id: ticketId,
            user_name: username,
            event_name: booking.event.title || "Event Ticket",
            issued_at: new Date().toISOString(),
            expires_at: expiresAt.toISOString(),
            booking_id: booking._id.toString(),
            seats: booking.numberOfSeats
        };

        const ticketNumber = booking._id
            .toString()
            .replace(/[^a-zA-Z0-9]/g, "")
            .substring(0, 10) || Date.now().toString();

        const result = await generateTicket(payload, ticketNumber);

        booking.ticketId = ticketId;
        booking.qrSignature = result.signature || "";
        booking.qrCodePath = result.qrCodePath;
        await booking.save();
    } catch (error) {
        console.error("Failed to ensure ticket for booking:", booking?._id?.toString(), error);
    }
}



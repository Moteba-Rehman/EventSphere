import { NextRequest, NextResponse } from "next/server";
import { dbConnect } from "@/utils/database";
import { BookingModel } from "@/utils/models";
import { getServerSession } from "next-auth";
import { authConfig } from "@/utils/auth";

export async function GET(
    req: NextRequest,
    { params }: { params: { id: string } }
) {
    try {
        const session = await getServerSession(authConfig);

        if (!session) {
            return NextResponse.json(
                { hasReservation: false, bookings: [] },
                { status: 200 }
            );
        }

        const { id: eventId } = params;

        await dbConnect();

        const bookings = await BookingModel.find({
            event: eventId,
            user: session.user.id,
            status: { $ne: "cancelled" }
        }).select("_id ticketId qrCodePath numberOfSeats bookingDate status");

        return NextResponse.json({
            hasReservation: bookings.length > 0,
            bookings: bookings.map(booking => ({
                bookingId: booking._id.toString(),
                ticketId: booking.ticketId,
                qrCodePath: booking.qrCodePath,
                numberOfSeats: booking.numberOfSeats,
                bookingDate: booking.bookingDate,
                status: booking.status
            }))
        }, { status: 200 });

    } catch (error: any) {
        console.error("Error checking reservation:", error);
        return NextResponse.json(
            { hasReservation: false, bookings: [] },
            { status: 200 }
        );
    }
}




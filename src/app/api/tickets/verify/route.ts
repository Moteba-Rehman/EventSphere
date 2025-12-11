import { NextRequest, NextResponse } from "next/server";
import { dbConnect } from "@/utils/database";
import { BookingModel, EventModel } from "@/utils/models";
import { getServerSession } from "next-auth";
import { authConfig } from "@/utils/auth";
import { verifyTicket } from "@/utils/verify-ticket";
import path from "path";

export async function POST(req: NextRequest) {
    try {
        const session = await getServerSession(authConfig);
        
        // Only organizers/admins can verify tickets
        if (!session || (session.user.role !== "organizer" && session.user.role !== "admin")) {
            return NextResponse.json(
                { error: "Unauthorized - Organizer/Admin access required" },
                { status: 401 }
            );
        }

        const { qrContent } = await req.json();
        
        if (!qrContent || typeof qrContent !== "string") {
            return NextResponse.json(
                { error: "QR content is required and must be a string" },
                { status: 400 }
            );
        }

        await dbConnect();

        // Get public key path
        const keysPath = path.join(process.cwd(), "keys", "public.pem");
        
        // Get client IP for logging
        const clientIp = req.headers.get("x-forwarded-for") || 
                        req.headers.get("x-real-ip") || 
                        "unknown";

        // Verify ticket using Node.js verification
        const result = verifyTicket(qrContent, keysPath);
        
        if (!result.valid || !result.payload || !result.signature) {
            return NextResponse.json(
                { 
                    error: "Invalid ticket",
                    reason: result.reason || "Verification failed"
                },
                { status: 400 }
            );
        }

        const payload = result.payload;
        const ticketId = payload.ticket_id;
        const signature = result.signature;

        // ANTI-REPLAY CHECK: Check if ticket has already been used
        const existingBooking = await BookingModel.findOne({ 
            ticketId: ticketId,
            status: "used"
        });

        if (existingBooking) {
            // Log the replay attempt
            await BookingModel.findOneAndUpdate(
                { ticketId: ticketId },
                {
                    $push: {
                        verificationAttempts: {
                            timestamp: new Date(),
                            success: false,
                            ipAddress: clientIp
                        }
                    }
                }
            );

            return NextResponse.json(
                { 
                    error: "Ticket already used",
                    reason: "This ticket has already been verified and used",
                    originalUseDate: existingBooking.verifiedAt,
                    ticketId: ticketId
                },
                { status: 409 } // Conflict
            );
        }

        // Find booking by ticket ID first, then try to match by user/event
        let booking = await BookingModel.findOne({
            ticketId: ticketId
        });

        // If not found by ticketId, try to find by matching user and event
        // Note: This requires matching user_name to user ID and event_name to event ID
        // For now, we'll search for bookings without ticketId that might match
        if (!booking) {
            // Try to find booking by event name (you may need to adjust this logic)
            // This is a simplified approach - in production, you'd want better matching
            const bookings = await BookingModel.find({
                ticketId: { $exists: false },
                status: { $in: ["reserved", "confirmed"] }
            }).populate("event user");

            // Try to match by event name and user
            booking = bookings.find((b: any) => {
                const eventMatch = b.event?.title === payload.event_name;
                const userMatch = b.user?.username === payload.user_name || 
                                 b.user?.email === payload.user_name;
                return eventMatch && userMatch;
            }) || null;
        }

        if (!booking) {
            // Log failed verification attempt (ticket valid but no booking found)
            return NextResponse.json(
                { 
                    error: "Booking not found for this ticket",
                    reason: "Ticket is valid but no corresponding booking was found in the database",
                    ticketId: ticketId,
                    payload: {
                        userName: payload.user_name,
                        eventName: payload.event_name
                    }
                },
                { status: 404 }
            );
        }

        // Update booking status to "used"
        booking.status = "used";
        booking.ticketId = ticketId;
        booking.qrSignature = signature;
        booking.verifiedAt = new Date();
        booking.verificationAttempts.push({
            timestamp: new Date(),
            success: true,
            ipAddress: clientIp
        });

        await booking.save();

        return NextResponse.json(
            {
                success: true,
                message: "Ticket verified successfully",
                ticket: {
                    ticketId: payload.ticket_id,
                    userName: payload.user_name,
                    eventName: payload.event_name,
                    issuedAt: payload.issued_at,
                    expiresAt: payload.expires_at,
                    verifiedAt: booking.verifiedAt
                },
                booking: {
                    id: booking._id,
                    numberOfSeats: booking.numberOfSeats,
                    bookingDate: booking.bookingDate
                }
            },
            { status: 200 }
        );

    } catch (error: any) {
        console.error("Verification error:", error);
        return NextResponse.json(
            { 
                error: "Failed to verify ticket",
                details: process.env.NODE_ENV === "development" ? error.message : undefined
            },
            { status: 500 }
        );
    }
}


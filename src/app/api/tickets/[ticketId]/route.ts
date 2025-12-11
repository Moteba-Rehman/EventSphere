import { NextRequest, NextResponse } from "next/server";
import { dbConnect } from "@/utils/database";
import { BookingModel } from "@/utils/models";
import { getServerSession } from "next-auth";
import { authConfig } from "@/utils/auth";
import fs from "fs";
import path from "path";

export async function GET(
    req: NextRequest,
    { params }: { params: { ticketId: string } }
) {
    try {
        const session = await getServerSession(authConfig);

        if (!session) {
            return NextResponse.json(
                { error: "Unauthorized" },
                { status: 401 }
            );
        }

        const { ticketId } = params;

        await dbConnect();

        // Find booking by ticketId
        const booking = await BookingModel.findOne({
            ticketId: ticketId,
            user: session.user.id
        }).populate("event");

        if (!booking) {
            return NextResponse.json(
                { error: "Ticket not found" },
                { status: 404 }
            );
        }

        // Read ticket JSON file if it exists
        let ticketData = null;
        if (booking.qrCodePath) {
            const projectRoot = process.cwd();
            const ticketJsonPath = path.join(
                projectRoot,
                "tickets",
                booking.qrCodePath.replace(".png", ".json")
            );

            if (fs.existsSync(ticketJsonPath)) {
                try {
                    ticketData = JSON.parse(fs.readFileSync(ticketJsonPath, "utf-8"));
                } catch (error) {
                    console.error("Error reading ticket file:", error);
                }
            }
        }

        return NextResponse.json({
            success: true,
            ticket: {
                ticketId: booking.ticketId,
                qrCodePath: booking.qrCodePath,
                bookingId: booking._id.toString(),
                event: booking.event,
                numberOfSeats: booking.numberOfSeats,
                bookingDate: booking.bookingDate,
                status: booking.status,
                payload: ticketData?.payload || null,
                signature: ticketData?.signature || null
            }
        }, { status: 200 });

    } catch (error: any) {
        console.error("Error fetching ticket:", error);
        return NextResponse.json(
            { error: error.message || "Failed to fetch ticket" },
            { status: 500 }
        );
    }
}




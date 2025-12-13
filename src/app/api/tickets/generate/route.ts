import { NextRequest, NextResponse } from "next/server";
import { exec } from "child_process";
import { promisify } from "util";
import path from "path";
import fs from "fs";
import { v4 as uuidv4 } from "uuid";

const execAsync = promisify(exec);

interface GenerateTicketRequest {
    bookingId: string;
    eventName: string;
    userName: string;
    eventDate: string;
    numberOfSeats: number;
}

export async function POST(req: NextRequest) {
    try {
        const body: GenerateTicketRequest = await req.json();
        const { bookingId, eventName, userName, eventDate, numberOfSeats } = body;

        if (!bookingId || !eventName || !userName || !eventDate) {
            return NextResponse.json(
                { error: "Missing required fields" },
                { status: 400 }
            );
        }

        // Generate unique ticket ID
        const ticketId = uuidv4();
        
        // Calculate expiry date (event date + 1 day)
        const eventDateObj = new Date(eventDate);
        const expiresAt = new Date(eventDateObj);
        expiresAt.setDate(expiresAt.getDate() + 1);

        // Create ticket payload
        const payload = {
            ticket_id: ticketId,
            user_name: userName,
            event_name: eventName,
            event_date: eventDateObj.toISOString(),
            issued_at: new Date().toISOString(),
            expires_at: expiresAt.toISOString(),
            booking_id: bookingId,
            seats: numberOfSeats
        };

        // Get the project root directory
        const projectRoot = process.cwd();
        const scriptPath = path.join(projectRoot, "src", "sign_ticket.py");
        const ticketsDir = path.join(projectRoot, "tickets");
        
        // Ensure tickets directory exists
        if (!fs.existsSync(ticketsDir)) {
            fs.mkdirSync(ticketsDir, { recursive: true });
        }

        // Create a temporary JSON file with the payload
        const tempPayloadPath = path.join(ticketsDir, `temp_${ticketId}.json`);
        fs.writeFileSync(tempPayloadPath, JSON.stringify(payload, null, 2));

        // Generate ticket number based on booking ID
        const ticketNumber = bookingId.replace(/[^a-zA-Z0-9]/g, "").substring(0, 10) || Date.now().toString();

        // Call Node.js wrapper that uses Python script
        const { generateTicket } = await import("@/utils/generate-ticket-node");
        const result = await generateTicket(payload, ticketNumber);

        // Clean up temp file
        if (fs.existsSync(tempPayloadPath)) {
            fs.unlinkSync(tempPayloadPath);
        }

        // Return ticket information
        return NextResponse.json({
            success: true,
            ticketId,
            qrCodePath: result.qrCodePath,
            ticketPath: result.ticketPath,
            payload
        }, { status: 200 });

    } catch (error: any) {
        console.error("Ticket generation error:", error);
        return NextResponse.json(
            { error: error.message || "Failed to generate ticket" },
            { status: 500 }
        );
    }
}


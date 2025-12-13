import { NextRequest, NextResponse } from "next/server";
import fs from "fs";
import path from "path";
import { getServerSession } from "next-auth";
import { authConfig } from "@/utils/auth";
import { dbConnect } from "@/utils/database";
import { BookingModel } from "@/utils/models";

export async function GET(
    req: NextRequest,
    { params }: { params: { filename: string } }
) {
    try {
        const session = await getServerSession(authConfig);

        if (!session) {
            return NextResponse.json(
                { error: "Unauthorized" },
                { status: 401 }
            );
        }

        const { filename } = params;

        // Verify that the user owns a booking with this ticket
        await dbConnect();
        const booking = await BookingModel.findOne({
            qrCodePath: filename,
            user: session.user.id
        });

        if (!booking) {
            return NextResponse.json(
                { error: "Ticket not found or access denied" },
                { status: 403 }
            );
        }

        // Get the file path
        const projectRoot = process.cwd();
        const filePath = path.join(projectRoot, "tickets", filename);

        if (!fs.existsSync(filePath)) {
            return NextResponse.json(
                { error: "Ticket image not found" },
                { status: 404 }
            );
        }

        // Read and return the image
        const imageBuffer = fs.readFileSync(filePath);
        
        return new NextResponse(imageBuffer, {
            headers: {
                "Content-Type": "image/png",
                "Cache-Control": "public, max-age=31536000, immutable",
            },
        });

    } catch (error: any) {
        console.error("Error serving ticket image:", error);
        return NextResponse.json(
            { error: "Failed to serve ticket image" },
            { status: 500 }
        );
    }
}




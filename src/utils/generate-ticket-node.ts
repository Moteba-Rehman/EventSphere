import { exec } from 'child_process';
import { promisify } from 'util';
import fs from 'fs';
import path from 'path';

const execAsync = promisify(exec);

async function ensurePythonDeps() {
    try {
        await execAsync('python -c "import ecdsa, qrcode"');
    } catch {
        console.warn("Python deps missing; installing ecdsa and qrcode via pip...");
        await execAsync('python -m pip install --quiet ecdsa qrcode', {
            cwd: process.cwd()
        });
    }
}

interface TicketPayload {
    ticket_id: string;
    user_name: string;
    event_name: string;
    event_date?: string;
    issued_at: string;
    expires_at: string;
    booking_id?: string;
    seats?: number;
}

export async function generateTicket(payload: TicketPayload, ticketNumber: string) {
    try {
        const projectRoot = process.cwd();
        const ticketsDir = path.join(projectRoot, "tickets");

        // Ensure required python deps exist before running helper script
        await ensurePythonDeps();
        
        // Ensure tickets directory exists
        if (!fs.existsSync(ticketsDir)) {
            fs.mkdirSync(ticketsDir, { recursive: true });
        }

        // Create a temporary JSON file with the payload
        const tempPayloadPath = path.join(ticketsDir, `temp_${ticketNumber}.json`);
        fs.writeFileSync(tempPayloadPath, JSON.stringify(payload, null, 2));

        // Create a Python script that will call sign_ticket functions
        const pythonScript = `
import sys
import os
import json

# Add src directory to path
src_path = os.path.join('${projectRoot.replace(/\\/g, '/')}', 'src')
sys.path.insert(0, src_path)

from sign_ticket import sign_ticket, save_ticket

# Read payload from temp file
with open(r'${tempPayloadPath.replace(/\\/g, '/')}', 'r') as f:
    payload = json.load(f)

# Sign the ticket
signature = sign_ticket(payload)

# Save the ticket
save_ticket(payload, signature, '${ticketNumber}')

print("SUCCESS")
`;

        const tempScriptPath = path.join(ticketsDir, `temp_script_${ticketNumber}.py`);
        fs.writeFileSync(tempScriptPath, pythonScript);

        // Execute Python script
        const { stdout, stderr } = await execAsync(`python "${tempScriptPath}"`, {
            cwd: projectRoot
        });

        // Clean up temp files
        if (fs.existsSync(tempPayloadPath)) {
            fs.unlinkSync(tempPayloadPath);
        }
        if (fs.existsSync(tempScriptPath)) {
            fs.unlinkSync(tempScriptPath);
        }

        if (stderr && !stdout.includes("SUCCESS")) {
            throw new Error(`Python script error: ${stderr}`);
        }

        // Read the signature from the generated JSON file
        const ticketJsonPath = path.join(ticketsDir, `ticket_${ticketNumber}.json`);
        let signature = '';
        if (fs.existsSync(ticketJsonPath)) {
            const ticketData = JSON.parse(fs.readFileSync(ticketJsonPath, 'utf-8'));
            signature = ticketData.signature || '';
        }

        return {
            qrCodePath: `ticket_${ticketNumber}.png`,
            ticketPath: `ticket_${ticketNumber}.json`,
            signature
        };
    } catch (error: any) {
        console.error("Error generating ticket:", error);
        throw new Error(`Failed to generate ticket: ${error.message}`);
    }
}


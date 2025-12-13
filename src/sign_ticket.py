# src/sign_ticket.py
import os
import json
import base64
from ecdsa import SigningKey
from generate_qr import generate_qr

def sign_ticket(payload):
    base = os.path.dirname(__file__)
    private_path = os.path.join(base, "..", "keys", "private.pem")

    with open(private_path, "rb") as f:
        private_key = SigningKey.from_pem(f.read())

    # Sign the payload (use sort_keys=True for consistent JSON serialization)
    payload_str = json.dumps(payload, sort_keys=True)
    signature = private_key.sign(payload_str.encode())
    return signature

def save_ticket(payload, signature, ticket_number):
    base = os.path.dirname(__file__)
    tickets_folder = os.path.join(base, "..", "tickets")
    os.makedirs(tickets_folder, exist_ok=True)

    # Create data structure for JSON file (for reference/debugging)
    data = {
        "payload": payload,
        "signature": signature.hex()
    }

    json_path = os.path.join(tickets_folder, f"ticket_{ticket_number}.json")
    qr_path = os.path.join(tickets_folder, f"ticket_{ticket_number}.png")

    # Save JSON file with payload and signature
    with open(json_path, "w") as f:
        json.dump(data, f, indent=4)

    # Create QR content in correct format: base64(payload + '.' + signature)
    payload_str = json.dumps(payload, sort_keys=True)
    signature_hex = signature.hex()
    qr_content = f"{payload_str}.{signature_hex}"
    qr_content_b64 = base64.b64encode(qr_content.encode()).decode()

    # Format dates for human readability
    from datetime import datetime
    try:
        issued_date = datetime.fromisoformat(payload.get('issued_at', '').replace('Z', '+00:00'))
        expires_date = datetime.fromisoformat(payload.get('expires_at', '').replace('Z', '+00:00'))
        # Use event_date if available, otherwise fall back to issued_at
        event_date_str = payload.get('event_date') or payload.get('issued_at', '')
        event_date = datetime.fromisoformat(event_date_str.replace('Z', '+00:00'))
    except Exception as e:
        # If date parsing fails, use raw strings
        issued_date = payload.get('issued_at', 'N/A')
        expires_date = payload.get('expires_at', 'N/A')
        event_date = payload.get('event_date', payload.get('issued_at', 'N/A'))

    # Create human-readable QR content
    # Format: Human-readable info + separator + base64 verification data
    def format_date(dt):
        if isinstance(dt, datetime):
            return dt.strftime('%Y-%m-%d %H:%M')
        return str(dt)
    
    human_readable = f"""EVENT TICKET
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Event: {payload.get('event_name', 'N/A')}
Attendee: {payload.get('user_name', 'N/A')}
Ticket ID: {payload.get('ticket_id', 'N/A')}
Event Date: {format_date(event_date)}
Seats: {payload.get('seats', 1)}
Issued: {format_date(issued_date)}
Expires: {format_date(expires_date)}
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
VERIFY:{qr_content_b64}"""

    # Generate QR code with human-readable content + verification data
    generate_qr(human_readable, qr_path)

    print(f"Ticket Saved: ticket_{ticket_number}.json + PNG generated")
    print(f"QR Format: Human-readable + base64(payload + '.' + signature)")
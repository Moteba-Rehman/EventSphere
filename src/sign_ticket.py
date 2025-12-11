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

    # Generate QR code with base64 encoded content
    generate_qr(qr_content_b64, qr_path)

    print(f"Ticket Saved: ticket_{ticket_number}.json + PNG generated")
    print(f"QR Format: base64(payload + '.' + signature)")
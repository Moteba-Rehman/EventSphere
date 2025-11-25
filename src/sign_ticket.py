# src/sign_ticket.py
import os
import json
from ecdsa import SigningKey
from generate_qr import generate_qr

def sign_ticket(payload):
    base = os.path.dirname(__file__)
    private_path = os.path.join(base, "..", "keys", "private.pem")

    with open(private_path, "rb") as f:
        private_key = SigningKey.from_pem(f.read())

    signature = private_key.sign(json.dumps(payload).encode())
    return signature

def save_ticket(payload, signature, ticket_number):
    base = os.path.dirname(__file__)
    tickets_folder = os.path.join(base, "..", "tickets")
    os.makedirs(tickets_folder, exist_ok=True)

    data = {
        "payload": payload,
        "signature": signature.hex()
    }

    json_path = os.path.join(tickets_folder, f"ticket_{ticket_number}.json")
    qr_path = os.path.join(tickets_folder, f"ticket_{ticket_number}.png")

    with open(json_path, "w") as f:
        json.dump(data, f, indent=4)

    generate_qr(data, qr_path)

    print(f"Ticket Saved: ticket_{ticket_number}.json + PNG generated")
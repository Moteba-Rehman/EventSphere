Secure Ticket Signing Module (Moteba Rehman)

Purpose:
This module generates digitally signed event tickets using ECDSA and encodes them as QR codes.

Technology:
- Python
- ECDSA (SECP256k1 curve)
- SHA-256 hashing
- Base64 signature formatting
- QR Code encoding

How to Use:

1. Run:  python src/generate_keys.py
   → Creates private.pem and public.pem

2. Run:  python src/main.py
   → Generates signed tickets + QR images

Files Produced:
- /tickets/ticket_X.json (signed ticket)
- /tickets/ticket_X.png (QR code)

Files to share with integration team:
- public.pem
- tickets folder
- This README

Private key must never be shared.

Security Features:
- Digital signature prevents forging
- Tampering detection (payload hash-validation)
- Replay protection (nonce + expiry timestamp)

Attack Demonstration Ready:
- Modify the JSON → Signature fails.
- Duplicate QR → System should reject.
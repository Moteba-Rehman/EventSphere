# src/ticket_payload.py
import uuid
from datetime import timezone, datetime, timedelta

def create_ticket(user_name, event_name):
    return {
        "ticket_id": str(uuid.uuid4()),
        "user_name": user_name,
        "event_name": event_name,
        "issued_at": datetime.now().isoformat(),
        "expires_at": (datetime.now() + timedelta(days=10)).isoformat()
    }
# src/main.py
from ticket_payload import create_ticket
from sign_ticket import sign_ticket, save_ticket

def issue_ticket(user, event, ticket_number):
    payload = create_ticket(user, event)
    signature = sign_ticket(payload)
    save_ticket(payload, signature, ticket_number)

    print(f"Ticket #{ticket_number} created for {user}")

if __name__ == "__main__":
    users = [
        ("Ali Khan", "Tech Expo 2025"),
        ("Zara Ahmed", "Tech Expo 2025"),
        ("Bilal Khan", "Tech Expo 2025"),
        ("Fatima Noor", "Tech Expo 2025"),
        ("Hamza Shah", "Tech Expo 2025")
    ]

    print("\nGenerating Tickets...\n")

    for i, (name, event) in enumerate(users, start=1):
        issue_ticket(name, event, i)

    print("\nAll tickets generated successfully! Check the /tickets folder.\n")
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
# EventSphere – Event Booking System

EventSphere is a Next.js 14 application that helps users discover events, reserve seats, and share feedback, while giving organizers tools to publish and maintain their listings. The project uses the App Router, MongoDB, secure credential auth with NextAuth, and argon2id password hashing.

## Key Features
- **Account & Session Management** – Email/username login via NextAuth credentials provider with argon2-hashed passwords, profile updates, avatar uploads, and role-based access.
- **Event Discovery** – Landing, listing, explore, and event detail pages with filters, day pickers, and Google Maps embeds to preview event locations.
- **Reservations** – Authenticated attendees can reserve seats, track their bookings, and view order history from profile pages.
- **Organizer Workflow** – Authenticated organizers can create, edit, and manage their events, including capacity, pricing, and media.
- **Reviews & Ratings** – Attendees can rate events, and organizers can monitor feedback in real time.
- **Responsive UI** – TailwindCSS, Radix UI primitives, and custom components for a polished desktop and mobile experience.

## Tech Stack
- **Framework** – Next.js 14 (App Router) + TypeScript
- **Database** – MongoDB with Mongoose models
- **Auth** – NextAuth.js (JWT strategy) + argon2id password hashing
- **UI** – TailwindCSS, Radix UI, Framer Motion, Lucide icons
- **Maps & Media** – Google Maps Embed API, Next/Image optimized assets

## Project Structure
```
src/
  app/                 # App Router routes, API endpoints, layouts
  components/          # Shared UI components
  utils/               # Database connection, auth config, Mongoose models
  lib/                 # Shared helpers (e.g., formatting utilities)
public/                # Static assets (logos, images, uploads)
```

## Getting Started
### Prerequisites
- Node.js ≥ 18
- npm ≥ 9
- A MongoDB cluster/connection string

### Setup
1. **Clone & install**
   ```bash
   git clone https://github.com/Fabulosu/event-booking-system.git
   cd event-booking-system
   npm install
   ```
2. **Configure environment variables**  
   Create `.env.local` in the project root and provide:
   ```
   MONGO_URI=your-mongodb-connection-string
   NEXTAUTH_SECRET=complex-random-string
   NEXT_PUBLIC_GOOGLE_MAPS_API=google-maps-browser-key
   NEXTAUTH_URL=https://localhost:3000
   ```
   **Security Notes:**
   - Ensure `MONGO_URI` uses `mongodb+srv://` (MongoDB Atlas) or includes TLS parameters for secure connections
   - For local development with HTTPS: set `NEXTAUTH_URL=https://localhost:3000`
   - In production: set `NEXTAUTH_URL` to your HTTPS domain (e.g., `https://yourdomain.com`)
   - The application enforces HTTPS in production and development (when using HTTPS server) with automatic HTTP to HTTPS redirects
   - All external API calls use HTTPS with TLS verification
   - Add any other secrets (e.g., file storage keys) as needed.
3. **Generate SSL certificates for local HTTPS** (optional but recommended)
   ```bash
   npm run dev:setup
   ```
   This generates self-signed SSL certificates for `localhost`. Your browser will show a security warning for self-signed certificates - this is normal for local development. Click "Advanced" and "Proceed to localhost" to continue.

4. **Run the dev server**
   ```bash
   npm run dev
   ```
   Visit `https://localhost:3000` (HTTPS enabled for secure local development).
   
   **Alternative:** If you prefer HTTP for local development, use:
   ```bash
   npm run dev:http
   ```
   Visit `http://localhost:3000` (HTTP only - not recommended for testing HTTPS features).

## Available Scripts
- `npm run dev` – Start the Next.js dev server with Turbopack.
- `npm run build` – Create the production build.
- `npm run start` – Run the compiled app.
- `npm run lint` – Lint the codebase with ESLint + Next.js rules.

## License
MIT © EventSphere contributors.

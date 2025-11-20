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
   ```
   Add any other secrets (e.g., file storage keys) as needed.
3. **Run the dev server**
   ```bash
   npm run dev
   ```
   Visit `http://localhost:3000`.

## Available Scripts
- `npm run dev` – Start the Next.js dev server with Turbopack.
- `npm run build` – Create the production build.
- `npm run start` – Run the compiled app.
- `npm run lint` – Lint the codebase with ESLint + Next.js rules.

## License
MIT © EventSphere contributors.

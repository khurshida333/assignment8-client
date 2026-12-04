# LetsHelp — Social Development Events Platform

LetsHelp is a community service events platform where volunteers discover and join local social development initiatives, and organizers create, update, and manage their own events. It also includes a community moments gallery for sharing photos from past drives.

## Live Site

**URL:** `https://your-live-site-url.example` <!-- TODO: replace with the deployed URL (e.g. https://lets-help.vercel.app) -->

> Replace the placeholder above with the actual deployed site URL before submitting the project. If the app is hosted on Vercel/Netlify, paste the production domain here.

## Features

- **Browse upcoming events** — search and filter community events by category (Cleanup, Plantation, Donation, Education, Healthcare, Other).
- **Event details & joining** — view full event information, organizer contact, and join a drive in one click; joined events are tracked per user.
- **Create and manage events** — authenticated organizers can create new events and update or delete events they own.
- **Joined events dashboard** — a private page listing every event the signed-in volunteer has joined, sorted by date.
- **Community moments gallery** — publish up to 10 photos per moment, browse the gallery with search, tag filters, grid/strip layouts, and a lightbox.
- **Authentication** — email/password and Google sign-in via Better Auth, with password strength rules and protected routes.
- **Light/dark theme** — persistent theme toggle with loading skeletons and responsive layouts throughout.

## Tech Stack

- [Next.js 16](https://nextjs.org) (App Router, Turbopack, React Compiler)
- React 19
- TypeScript
- Tailwind CSS v4 + shadcn/ui
- Better Auth (MongoDB adapter) + Google OAuth
- Sonner toasts, Lucide icons, next-themes

## Getting Started

### Prerequisites

- Node.js 20+
- A MongoDB database (for Better Auth)
- Access to the LetsHelp API server (defaults to `http://localhost:8000`)

### Install

```bash
npm install
```

### Environment variables

Create `.env.local` in the project root:

```bash
# Better Auth server
MONGODB_URI=mongodb+srv://<user>:<password>@<cluster>/<db>
BETTER_AUTH_SECRET=<random-secret>
BETTER_AUTH_URL=http://localhost:3000

# Google OAuth
GOOGLE_CLIENT_ID=<google-client-id>
GOOGLE_CLIENT_SECRET=<google-client-secret>

# External API base URL
NEXT_PUBLIC_API_URL=http://localhost:8000
```

For production, set `BETTER_AUTH_URL` to the deployed site URL and `NEXT_PUBLIC_API_URL` to the deployed API URL.

### Run locally

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Build

```bash
npm run build
npm start
```

### Lint

```bash
npm run lint
```

## Routes

| Route | Description |
| --- | --- |
| `/` | Home page with featured events, gallery highlights, and newsletter |
| `/events` | Upcoming events with search and category filters |
| `/events/[id]` | Event details and join action |
| `/login` | Email/password and Google login |
| `/register` | Account registration with password validation |
| `/create-event` | Private — create a new event |
| `/manage-events` | Private — update or delete your events |
| `/joined-events` | Private — events you have joined |
| `/gallery` | Community moments gallery |
| `/add-moment` | Private — publish photos from an event |

## Project Structure

```text
src/
  app/                 App Router pages and the Better Auth route handler
  components/layout/   Navbar, Footer, ThemeToggle
  components/ui/       shadcn/ui components
  hooks/               Custom React hooks
  lib/                 API client, auth, validators, utilities
  types/               Shared TypeScript types
```

## Notes

- Protected pages redirect unauthenticated visitors to `/login?callbackUrl=...`.
- The session is exchanged for an API JWT stored under `letshelp_jwt` in `localStorage`.
- Remote images are allowed through `next.config.ts` for event thumbnails and gallery photos.

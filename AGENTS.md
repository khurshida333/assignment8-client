<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

# LetsHelp Client

Next.js 16 App Router frontend for a community-service events platform. This repo is **client only**; the Express API lives in the sibling `../lets-help-server` (defaults to `http://localhost:8000`).

## Commands

- `npm run dev` — Next dev with Turbopack + React Compiler.
- `npm run lint`, `npm run build`.
- No test suite. For focused verification use `npx tsc --noEmit` plus manual flows.

### Known baseline failures

These predate current work — don't chase them unless the task is to fix them:
- `npm run lint` fails on `src/components/ui/carousel.tsx` and `src/hooks/use-mobile.ts` (`react-hooks/set-state-in-effect`).
- `npm run build` / `npx tsc --noEmit` fail type-checking on `src/components/ui/combobox.tsx` and `src/components/ui/pagination.tsx` (`render` / `nativeButton` props).

## Environment

`.env.local` (never commit values): `MONGODB_URI`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `NEXT_PUBLIC_API_URL`.

- `src/lib/auth.ts` throws at import if `MONGODB_URI` is missing; the auth route imports it.
- `NEXT_PUBLIC_BETTER_AUTH_URL` is optional; unset means Better Auth uses the current origin.
- There is **no Next.js rewrite/proxy**. The browser calls the Express API directly, so the server's `CLIENT_URL` CORS allowlist must include the client origin.

## Auth & API

- Two-layer auth: Better Auth cookie session (`src/app/api/auth/[...all]/route.ts`) plus a separate JWT for the Express API in `localStorage` under `letshelp_jwt`.
- All API calls go through `apiRequest<T>` in `src/lib/api-client.ts`; responses are expected as `{ success, data }`; failures throw `ApiError` with `.status`.
- `requiresAuth: true` adds `Authorization: Bearer <jwt>`. On 401, `apiRequest` clears the token, re-exchanges once via `authClient.getSession()`, retries once, then throws. Do not add more retries or 403 special-casing (403 means ownership, not auth).
- `exchangeSessionForJwt(email, name)` runs after login/register and from `Navbar` when a session exists but no JWT is stored. Logout calls `clearStoredJwt()`.
- Private pages wrap content in `<RouteGuard>` from `src/components/ui/RouteGuard.tsx` (redirects to `/login?callbackUrl=...`). Follow the `<RouteGuard><XForm /></RouteGuard>` split.

## Conventions & gotchas

- Import alias `@/*` → `src/*`. Interactive pages are `"use client"` and fetch in `useEffect`.
- Tailwind v4 is CSS-first (`src/app/globals.css`); shadcn style is `radix-nova` built on `@base-ui/react` (not classic Radix APIs). `cn` is re-exported from the `cn` npm package in `src/lib/utils.ts`.
- `src/components/ui/` holds shadcn components; many are unused. Check usage before deleting.
- `next.config.ts` enables `cacheComponents`, `partialPrefetching`, `reactCompiler`, and a Turbopack CSS loader. Read `node_modules/next/dist/docs/` before changing data fetching or config.
- Avoid synchronous `setState` in `useEffect` (lint rule); use `useSyncExternalStore` for client-only reads (`ThemeToggle`, home newsletter). `note.txt` documents the autofill/`set-state-in-effect` workaround.
- Remote images are broadly allowed; many are rendered `unoptimized` intentionally.
- Using `Tooltip` requires wrapping with `TooltipProvider` per `note.txt`.

## Routes

See `README.md` for the full route table. Private routes: `/create-event`, `/manage-events`, `/joined-events`, `/add-moment`.

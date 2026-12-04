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

Next.js 16 App Router frontend for a community-service events platform. Users browse/join local social events, organizers create and manage events, and volunteers post photo "moments". This repo is the **client only**; event/auth data comes from a separate API.

## Commands

```bash
npm run dev      # next dev (Turbopack + React Compiler)
npm run build    # production build
npm run lint     # eslint (flat config)
```

There is no test suite configured.

## Environment

Copy expected vars into `.env.local` (names only; never commit values):

- `MONGODB_URI`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL` — Better Auth server
- `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` — Google OAuth
- `NEXT_PUBLIC_API_URL` — external backend base URL (defaults to `http://localhost:8000`)

Note: `src/lib/auth.ts` throws at import if `MONGODB_URI` is missing, and `src/app/api/auth/[...all]/route.ts` imports it. Keep this in mind when running builds/scripts that import the auth route.

## Architecture

- `src/app/**/page.tsx` — App Router routes. Nearly every page is a `"use client"` component that fetches in `useEffect`.
- `src/app/api/auth/[...all]/route.ts` — Better Auth handler (`toNextJsHandler`). The only server route; everything else talks to the external API.
- `src/components/layout/` — `Navbar`, `Footer`, `ThemeToggle`.
- `src/components/ui/` — shadcn/ui components (style `radix-nova`, config in `components.json`). Many are unused; don't delete without checking usage.
- `src/lib/api-client.ts` — all backend calls, JWT storage/exchange.
- `src/lib/auth-client.ts` — Better Auth React client (`signIn`, `signUp`, `signOut`, `useSession`).
- `src/lib/validators.ts` — password/URL validation helpers.
- `src/types/event.ts` — `SocialEvent` / `EventCategory` types.
- `src/hooks/` — `use-mobile`, `use-highlighted-code`.

### Routes

`/` home + newsletter, `/events`, `/events/[id]`, `/create-event`, `/manage-events`, `/joined-events`, `/gallery`, `/add-moment`, `/login`, `/register`.

## Data & auth patterns

Follow these existing patterns rather than introducing new libraries:

1. **API calls** go through `apiRequest<T>(path, { requiresAuth? })` in `src/lib/api-client.ts`. Responses are expected to be `{ success: boolean; data: T }`; errors throw `Error(data.message)`.
2. **Auth** is Better Auth for sessions, plus a **JWT exchanged from the session** for the external API:
   - After login/register or OAuth, call `exchangeSessionForJwt(email, name)`.
   - The JWT is stored in `localStorage` under `letshelp_jwt`.
   - `Navbar` auto-syncs the JWT on session change when missing.
   - `clearStoredJwt()` on logout.
3. **Protected pages** wrap their content in `<RouteGuard>` (from `@/components/ui/RouteGuard`), which redirects unauthenticated users to `/login?callbackUrl=...`. The pattern is a page component returning `<RouteGuard><XForm /></RouteGuard>`.
4. **Toasts** use `sonner` (`toast.success` / `toast.error`); `<Toaster />` is mounted in `src/app/layout.tsx`.
5. **Styling**: Tailwind v4 (CSS-first, see `src/app/globals.css`), shadcn components, `cn` re-exported from `cn` in `src/lib/utils.ts`. Dark mode via `next-themes` class strategy. Use existing spacing/color tokens (`bg-background`, `text-muted-foreground`, `border`, etc.).
6. **Dates**: format inline with `toLocaleDateString("en-US", ...)`; no shared date utility exists.

## Conventions & gotchas

- Import alias: `@/*` → `./src/*`.
- Keep client components explicit with `"use client"` at the top.
- Remote images are allowed via broad `remotePatterns` in `next.config.ts`; some places use `unoptimized` intentionally.
- `next.config.ts` enables `cacheComponents`, `partialPrefetching`, `reactCompiler`, and Turbopack CSS rules. Verify Next.js 16 behavior in `node_modules/next/dist/docs/` before changing config or data-fetching.
- Avoid `setState` directly inside `useEffect` for hydration/autofill workarounds; prefer `autoComplete="off"` and `useSyncExternalStore` (see `ThemeToggle` and the home newsletter). `note.txt` documents the `react-hooks/set-state-in-effect` issue.
- If adding tooltip usage, wrap with `TooltipProvider` per `note.txt`.

# Agents — DevMinds Marketplace frontend

Frontend for **DevMinds Marketplace** (`https://marketplace.devminds.net`): people browse, post and moderate listings, blogs, stories and profiles across Afghanistan; admins manage users, categories, ads, stories, contacts, notifications and content status. It is a Next.js App Router app that talks to the API repo `noorullahazizidxb/MarketPlace-Back-End-Node-Parisma` (Node, Express, Prisma). The browser calls `NEXT_PUBLIC_API_BASE_URL` (fallback `NEXT_PUBLIC_API_BASE`, then `https://marketplace.devminds.net/api`) through `src/lib/axiosClient.ts`; production uses `https://marketplace.devminds.net/backend/api`. On Vercel, `next.config.mjs` rewrites `/backend/:path*` to `BACKEND_VERCEL_URL` and `/uploads/:path*` to the API origin (`next.config.js` only forwards to the `.mjs` file). Route handlers in `src/app/api/**` own the session cookies, OAuth callbacks, blog social actions, contacts and the persisted appearance state (`/api/ui-context`, proxied to the API). Feature map: `docs/feature-graph.md`. Deploy docs: `docs/vercel-deployment.md`, `docs/ubuntu.md`, `docs/docker.md`.

## How to work (applies to every request from now on)

Implement every requested feature and task as these four people would, together, and hold the result to their standard:

- **Elite Senior Software Engineer (20+ years):** correct, simple, secure, well-tested code; root cause before fix (reproduce first, failing test first); small cohesive modules; no speculative abstractions.
- **Elite Senior Front-End Designer (20+ years):** a faithful, token-driven implementation of the design tokens in `src/app/globals.css` (plus `src/styles/responsive-tokens.css`) and the theme engine in `src/lib/theme`; responsive from phone (320px) to wide desktop; light and dark; RTL-correct; no hard-coded colours, sizes or strings; sensible motion that respects `prefers-reduced-motion`.
- **Elite Senior UX/UI Designer (20+ years):** every screen has loading, empty, error, success and forbidden states; clear hierarchy and copy; destructive actions confirmed and reversible where possible; forms validate inline and keep the user's input on failure; keyboard-only and screen-reader use works (WCAG 2.2 AA: focus order and visible focus, labels, contrast 4.5:1, target size, announced status changes).

### Rate your work after each implementation

After each implementation, score every touched feature out of 10 against the principles below, **from evidence, not impression**: name the check, test or file that backs each score, and say plainly what is still weak.

| Principle | Evidence to cite |
| --- | --- |
| KISS, YAGNI | No code or option nobody uses; the shortest design that meets the need |
| DRY | One home per rule or component; no copy-pasted logic (search before adding) |
| Separation of concerns, high cohesion | Routes in `src/app` compose, feature components in `src/components/<feature>` render, shared UI lives in `src/components/ui/{atoms,molecules,organisms,templates}`, pure logic in `src/lib`, state in `src/store`, server-only data in route handlers or `*.server.ts`; one reason to change per file |
| SOLID, loose coupling | Small interfaces; features depend on `src/lib`, `src/store`, `src/hooks` and `src/components/ui`, never on each other's internals; dependencies point inward |
| Clean, maintainable code | Intention-revealing names, short functions, comments explain why, strict types, no `any`, no dead code, docs match the code |
| Security | The Security rules below hold; inputs validated (Zod) and outputs escaped; no PII or secrets in storage, URLs, logs or the bundle; least privilege; fail closed; nothing trusted from the client |
| Resilience and UX | Every async path has loading/empty/error states; transient failures never destroy a valid session or the user's work |
| Accessibility and i18n | `npm run lint` clean (Next core-web-vitals rules); keyboard and screen-reader paths; en/fa present in `src/lib/i18n.ts`; logical (RTL-safe) classes |
| Tests | Behaviour tested at the right level (unit tests in `tests/*.test.ts`, browser checks with Playwright against `npm run start`); every fixed bug gets a regression test |

**Gate:** if any feature scores below **9.5**, modify it until it does, then **re-verify**: re-run `npm run lint && npm run typecheck && npm test && npm run build` and re-score with fresh evidence. Report the final scores in the reply. Never raise a score without a change or a check that justifies it, and never claim a check passed that was not run.

## Ask the user first

New dependency (rules: official publisher, active within 12 months, no open critical/high CVE, MIT/BSD/Apache/MPL licence), changing a stack choice (framework, styling, state, data fetching, package manager), adding or loosening security headers in `next.config.mjs` (none are set today apart from `X-Robots-Tag` on `*.vercel.app`) or the nginx config in `docs/nginx-marketplace.devminds.net.conf`, storing anything new in the browser (cookies, `localStorage`, `sessionStorage`), force pushes.

## Stack

- Next.js 16.2 (App Router; `output: "standalone"` outside Vercel), React 19.2, TypeScript 6 (`strict`)
- Tailwind CSS 4.3 (`@tailwindcss/postcss`, tokens in `src/app/globals.css`), `tw-animate-css`, `class-variance-authority`, `clsx`, `tailwind-merge`
- Radix UI primitives with shadcn-style wrappers in `src/components/ui/atoms/shadcn`, `lucide-react` and `react-icons`, `vaul`, `cmdk`, `sonner` and `react-hot-toast`
- framer-motion 11 (motion tokens in `src/lib/motion.ts`, `MotionProvider` with `reducedMotion="user"`), `@fontsource/*` fonts
- Data: axios 1.x (`src/lib/axiosClient.ts`), TanStack Query 5, SWR 2, zustand 4, react-hook-form 7 with zod 4
- Charts: recharts 3. Realtime: socket.io-client 4. Monitoring: `@sentry/nextjs` 11. Progress bar: `@bprogress/next`
- Node 24 for scripts and tests (built-in `node:test`, native TypeScript type stripping)
- Package manager: npm (`package-lock.json`; the Docker build runs `npm ci`). `pnpm-lock.yaml` is also committed; keep both untouched unless a dependency change is approved.

## Commands

```bash
npm ci                 # install exactly from package-lock.json
npm run dev            # scripts/dev.js loads .env, then next dev (PORT passes through)
npm run build          # production build
npm run start          # serve the production build (PORT=xxxx npm run start)
npm run lint           # eslint . (eslint-config-next core-web-vitals)
npm run typecheck      # tsc --noEmit
npm test               # node --test tests/*.test.ts (tests/setup/register-paths.mjs: @/ alias, extensionless imports, .tsx)
node scripts/verify-atomic-imports.mjs  # no stale flat imports of moved UI modules
```

Done = `npm run lint && npm run typecheck && npm test && npm run build` clean.

## Layout

| Path | What lives there |
| --- | --- |
| `src/app/**/page.tsx` | Routes: `/`, `/listings`, `/listings/[id]`, `/listings/create`, `/my-listings`, `/pendings`, `/blogs`, `/blogs/[id]`, `/blogs/create`, `/blog`, `/blog/[id]`, `/profile`, `/profile/[id]`, `/about`, `/contact`, `/sign-in`, `/sign-up`, `/settings`, `/settings/appearance`, `/settings/themes`, `/admin/**` (users, categories, ads, stories, contacts, notifications, manage-content-status) |
| `src/app/api/**/route.ts` | Route handlers: session (`login-session`, `session-*`, `logout`), OAuth (`auth/google`, `auth/facebook`), blog likes/shares/comments, contacts, health, env, `ui-context` (persisted appearance state) |
| `src/app/layout.tsx` | Root layout: theme CSS from `ui-context`, providers, app shell, JSON-LD |
| `src/components/layout` | App shell, navbar and topbar, sidebar, footer, "More from DevMinds" products block |
| `src/components/ui/atoms` | Smallest pieces; `atoms/shadcn/` holds the Radix wrappers (button, card, table, badge, dialog, input, skeleton …) |
| `src/components/ui/molecules` | Composed pieces (button with motion, card, search box, variant panel, toaster …) |
| `src/components/ui/organisms` | Listing card and its variants, filters bar, mobile nav drawer, bottom navigation, theme customizer, footer/header sections |
| `src/components/ui/templates` | Page templates (`base-layout`, `admin-base-layout`) |
| `src/components/<feature>` | Feature components: `listings`, `blogs`, `stories`, `categories`, `users`, `ads`, `profile`, `settings`, `skeletons`, `seo`, `providers` |
| `src/lib` | `axiosClient.ts`, `api.ts`, `api-hooks.ts`, `server/backend-api.ts`, session and auth helpers, `i18n.ts`, `motion.ts`, `site-config.ts` (metadata and JSON-LD), `devminds-products.ts` (+ `.server.ts` CMS refresh), `listing-grid.ts`, `category-tree.ts` |
| `src/lib/theme` | Theme engine: presets (`presets/`), preset resolver, server theme CSS, ui-context store, density resolver |
| `src/store` | zustand stores: auth, language, ui, component variants, theme presets, listings, search, notifications |
| `src/hooks` | Client hooks (component variants, reCAPTCHA, reduced motion, sockets) |
| `public/brand` | Marketplace logos; `public/brand/products/` holds the DevMinds product logos |
| `tests/` | Node unit tests (`*.test.ts`) and `tests/setup/register-paths.mjs`; `tests/e2e/public-shell.spec.ts` is a Playwright spec kept for manual runs (it needs `@axe-core/playwright`, which is not installed) |
| `docs/` | Feature graph, deploy docs, nginx config |

## Extension points

- **New page or route:** add `src/app/<route>/page.tsx` plus `loading.tsx` (skeletons in `src/components/skeletons`). Export `metadata` or `generateMetadata` using `pageMetadata()` from `src/lib/site-config.ts`; add private routes to `src/app/robots.ts` and public ones to `src/app/sitemap.ts`. Update `docs/feature-graph.md`.
- **Nav item:** desktop links live in `src/components/layout/topbar.tsx` (categories row in `navbar-categories.tsx`), mobile in `src/components/ui/organisms/mobile-nav-drawer.tsx` and `src/components/ui/organisms/bottom-navigation/`; admin items in `src/components/layout/admin-nav.ts`. Label keys go in both locales.
- **API call:** client code uses `axiosClient` from `src/lib/axiosClient.ts` (bearer token, refresh, toasts from `src/lib/http/http-messages.ts`) through the hooks in `src/lib/api-hooks.ts` or `src/lib/api.ts`; route handlers use `src/lib/server/backend-api.ts`. If a request path or body changes, update the backend route in the API repo in the same change.
- **Translations:** add the key to both `en` and `fa` in `src/lib/i18n.ts` (new UI strings go in the side-by-side `sharedUiMessages` map); read them with `useLanguage().t()` from `src/components/providers/language-provider.tsx`.
- **Theme token:** add the variable to `:root` and `.dark` in `src/app/globals.css` and alias it in `@theme inline`. Presets live in `src/lib/theme/presets`; `tests/theme-presets.test.ts` checks every curated preset in light and dark.
- **Appearance variant:** per-component looks (navbar and its opacity, listing card, blog card, footer, sidebar, stories bar, skeleton, captcha, card/table radius) live in `src/store/component-variants.store.ts` (types in `src/lib/theme/types.ts`), are persisted through `/api/ui-context`, mirrored to `<html data-*>` by `src/components/layout/component-radius-sync.tsx` and picked in `src/components/ui/molecules/component-variants-panel.tsx`. Radius tokens live in the ladder in `globals.css`.
- **Footer product:** add the entry to `DEVMINDS_PRODUCTS` in `src/lib/devminds-products.ts` (same order as the deployed apps list), copy its four SVGs into `public/brand/products/`, and update `tests/devminds-products.test.ts`.

## Rules

- **Data layer:** components never build raw `fetch` wrappers for the API; use `axiosClient` through the hooks above (TanStack Query or SWR). Server-only data (route handlers, the CMS refresh in `src/lib/devminds-products.server.ts`) stays in server modules. Validate external payloads with zod; no `any` in new code.
- **Components:** reuse `src/components/ui/atoms/shadcn/*` (Button, Card, Table, Badge, Dialog, Input, Skeleton) and the listing-card organisms before writing markup; new shared pieces go in the right atomic level of `src/components/ui/{atoms,molecules,organisms,templates}` (`node scripts/verify-atomic-imports.mjs` guards against stale flat imports). Client components start with `"use client"`. Keep pure logic (formatting, mapping, maths) out of components so `tests/` can import it.
- **Styling:** semantic tokens only (`bg-card`, `text-muted-foreground`, `rounded-(--radius-card)` and so on). No hex values, magic pixel sizes or inline strings in components. Radius comes from the ladder in `globals.css` (`--radius-control`, `--radius-button`, `--radius-input`, `--radius-chip`, `--radius-card`, `--radius-table`, `--radius-dialog`), so theme radius and appearance settings reach every component.
- **Motion:** import durations, easings, springs and variants from `src/lib/motion.ts`; animate transform and opacity only; `MotionProvider` sets `reducedMotion="user"`. Never hide LCP content behind an initial `opacity: 0` on SSR.
- **i18n and RTL:** languages are English (`ltr`) and Dari (`fa`, `rtl`, from `useLanguageStore`). Use logical classes (`ms-/me-/ps-/pe-/start-/end-`, `text-start`), never `left/right` for layout.
- **Accessibility:** visible focus rings, labelled controls, tap targets of at least 24px (40px for primary actions), `aria-live` for async status, no interactive element nested in another.
- **Security:** the API token lives in the persisted zustand `auth-store` and the httpOnly `mp_session` / `user_info` cookies set by the session route handlers (`src/lib/session-cookies.ts`); do not add new storage for credentials or PII. No secrets in `NEXT_PUBLIC_*` variables or the repo (`.env*` is ignored; only `*.example` templates are committed). Never read, print or commit `.env*` files with real values. reCAPTCHA secrets stay server-side (`src/lib/recaptcha-server.ts`).
- **SEO:** only through the Next Metadata API (`metadata`, `generateMetadata`, `robots.ts`, `sitemap.ts`) and the JSON-LD in `src/components/seo/seo-json-ld.tsx`. No SEO-only body text; never remove existing metadata.
- **Commits:** Conventional Commits (`feat(listings): …`, `fix(theme): …`), no AI or co-author trailers.

## Env switches

| Variable | Free Vercel | VPS / Docker |
| --- | --- | --- |
| `NEXT_PUBLIC_SITE_URL` | `https://marketplace.devminds.net` | same, or the VPS host |
| `NEXT_PUBLIC_API_BASE_URL` | `https://marketplace.devminds.net/backend/api` | same if nginx proxies `/backend` |
| `BACKEND_VERCEL_URL` | API `*.vercel.app` (rewrite and `ui-context` target, no trailing slash) | empty when nginx proxies locally |
| `NEXT_PUBLIC_APPEARANCE_PREVIEW_ORIGIN` | second hostname of this project for the anonymous appearance preview | same idea |
| `NEXT_PUBLIC_SOCKET_IO_ENABLED` | `false` | `true` only if the API runs Socket.IO |
| `NEXT_PUBLIC_ENABLE_ELASTIC_SEARCH` | `false` | as needed |
| `NEXT_PUBLIC_RECAPTCHA_SITE_KEY` / `RECAPTCHA_SECRET_KEY` | optional Google keys | same |

Templates: `.env.example`, `.env.vercel.example`.

## Deploy

Free Vercel: [docs/vercel-deployment.md](docs/vercel-deployment.md) (`bash scripts/deploy-vercel.sh`; deploy the API first so `BACKEND_VERCEL_URL` exists). Domain `marketplace.devminds.net` is attached to this project only. VPS: [docs/ubuntu.md](docs/ubuntu.md). Docker: [docs/docker.md](docs/docker.md).

## Features

Read `docs/feature-graph.md` before changing a page. If a request path or body changes, update the API route in the backend repo in the same change.

- **Listing details actions:** share and copy link only. The API has no endpoint to save (favourite) or report a listing, so those buttons are intentionally absent; add them only together with the backend route.
- **Admin mobile chrome:** `src/components/ui/organisms/mobile-nav-drawer.tsx` is the bottom sheet rendered by `site-header.tsx` inside `AdminBaseLayout` (used by `src/components/layout/admin-shell.tsx`).

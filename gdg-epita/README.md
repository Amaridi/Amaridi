# GDG on Campus EPITA — website

The chapter's site: an immersive front end (GSAP, Motion, Three.js, MapLibre) built on a small, maintainable back end (Next.js App Router, libSQL, an organizer admin).

```
npm install
cp .env.example .env.local      # set AUTH_SECRET + ADMIN_PASSWORD (or Google OAuth)
npm run db:seed                 # optional: imports data/seed-events.json
npm run dev                     # http://localhost:3000 — admin at /admin
```

The database is created automatically (`./data/gdg.db`). There is nothing else to install.

---

## 1. GDG events integration: what is possible

**Findings (Dec 2026).** `gdg.community.dev` runs on Bevy.

- **No public chapter API.** There is no documented public events API for chapters. Bevy's API documentation targets the network administrator (Google HQ), not individual chapters.
- **No public ICS feed.** There is no documented public ICS feed per chapter either. Bevy only attaches `.ics` files to registration e-mails.
- **Undocumented endpoints were not used.** The `/api/...` JSON endpoints that circulate in community projects are undocumented. They could not be verified, so the site does not depend on them.

**What the site does instead** (`src/lib/events/providers/gdg.ts`). It relies only on public, standard web data:

1. It reads the public chapter page (`GDG_CHAPTER_URL`) and collects the `/events/details/...` links.
2. It reads each public event page and parses its **schema.org `Event` JSON-LD**, the structured data published for search engines. OpenGraph tags serve as a fallback.
3. It keeps the original URL as the registration link.

> Not verifiable from the build environment: `gdg.community.dev` was blocked by the network there. On first deployment, run **Admin → Sync now** and check the sync log. If Bevy does not expose JSON-LD on its event pages, the sync reports "0 event(s) read" without breaking anything. Organizers then use the fallbacks below.

**Fallbacks, all in production:**

| Source | How |
|---|---|
| A single GDG event | Admin → paste its `gdg.community.dev/events/details/...` URL |
| ICS feed (Google Calendar, Luma…) | `EVENTS_ICS_URL` (automatic sync) or upload in the admin |
| JSON / CSV file | Upload or paste in the admin (format below) |
| Manual | Admin → Events → New event |

**Synchronization**
- `GET /api/sync` is protected by `Authorization: Bearer $CRON_SECRET`. On Vercel it runs every 6 hours via `vercel.json`; any other cron works too.
- **Deduplication** checks, in order: the pair (source, externalId), then the canonical URL across all sources, then the same title on the same day.
- **Edits survive the sync.** A field edited by hand on a synced event becomes *locked*, and the sync no longer overwrites it.
- **Failures are isolated.** A failing source never deletes data: the error is logged (Admin → Overview) and the site keeps serving the last known data.
- **Upcoming vs past** is computed at render time from the dates. Pages are regenerated every 5 minutes (ISR) and immediately after any admin action.

**Architecture: the provider is separate from the UI.**
```
providers/{gdg,ics,file}.ts  →  ImportedEvent[]  →  sync.ts (upsert, dedup)  →  DB  →  queries.ts  →  UI
```
To add an official source someday, implement `EventProvider` (`src/lib/events/types.ts`) and register it in `providers/index.ts`. The front end does not change.

### Import format (JSON / CSV)
JSON is either an array or `{ "events": [...] }`. CSV uses the same column names (`,` or `;` separator; tags separated by `|`).

| field | required | example |
|---|---|---|
| `title` | ✓ | `Gemini API workshop` |
| `start` | ✓ | `2027-01-21T18:30:00+01:00` (ISO 8601) |
| `end` |  | ISO 8601 |
| `id` |  | stable ID (dedup); otherwise slug(title)+date |
| `description`, `type`, `tags` |  | `tags`: `ai`, `cloud`, `web`, `android`, `mobile`, `firebase`, `security`, `opensource` (inferred if absent) |
| `venue`, `address`, `city`, `country`, `lat`, `lng` |  | EPITA coordinates are filled automatically when the address mentions EPITA / Kremlin-Bicêtre |
| `online`, `cancelled` |  | `true` / `false` |
| `image`, `registrationUrl` |  | URLs |

Public feeds produced by the site: `GET /api/events` (JSON) and `GET /api/events.ics` (iCal subscription).

---

## 2. Data honesty

- **No invented figures.** With no stats entered, the community strip shows **live counts computed from events**, labeled as such. "Verified" figures are entered in Admin → Site settings, with their source.
- **No placeholder people or projects.** The Speakers and Projects sections display an invitation (propose a talk, the GitHub org) until organizers publish real profiles.
- **The seed contains one real event.** It is *From Code to Cloud* (16 Oct 2025), found on the official chapter page. Its time comes from a search snippet; the GDG sync corrects it by URL match.
- **Map and globe show real venues only.** Only real coordinates are used: the EPITA campus, 14-16 rue Voltaire, Le Kremlin-Bicêtre, plus event venues.

## 3. Administration

`/admin` is protected by an HttpOnly signed session (JWT HS256, 7 days) **and** by a `requireAdmin()` check in every page and every server action.

- **Google OAuth (recommended).** Create an OAuth "Web application" client with redirect URI `<SITE_URL>/api/auth/callback`, then list organizers in `ADMIN_EMAILS`. The allowlist is re-checked on every request, so removing an e-mail revokes access immediately.
- **Fallback password.** `ADMIN_PASSWORD` provides an emergency login. It is rate-limited and uses a constant-time comparison. Leave it empty in production if Google is configured.

What organizers can manage:
- **Events:** create, edit, recap, photos, resources, speakers, featured, hide.
- **Imports and sync.**
- **Speakers and projects.**
- **Site settings:** banner, hero headline, join link, socials, verified figures, contact.
- **Newsletter subscribers:** CSV export.

**Newsletter.** Consent is explicit: the exact text and its timestamp are stored. Every address gets an unsubscribe link. Double opt-in e-mails go through Resend if `RESEND_API_KEY` + `NEWSLETTER_FROM` are set; otherwise subscriptions stay "pending" until organizers confirm them.

## 4. Front end: motion system

| Element | Implementation |
|---|---|
| Intro (once per session) | `Loader`: counter + four-color curtains, emits `gdg:ready` |
| Hero | GSAP `MotionPathPlugin`: the 4 bars of the GDG mark enter from 4 edges on Bézier curves, near/far depth (some pass behind the headline), velocity-indexed motion blur, convergence into `< >`, elastic spring, shockwave. Gravitational Canvas 2D particles spiral into an orbital disc (pointer repulsion, network links). Headline lights up letter by letter (variable weight 100→560), then reacts to the pointer (wght/wdth axes of Google Sans Flex) |
| Hero scroll | Scrubbed timeline: the mark explodes outward, the copy lifts away |
| Section reveals | `Reveal`: arc trajectories (X and Y with different easings), `SplitText` masked + blur |
| What we do | Section pinned on desktop + horizontal scroll (`containerAnimation`); a natural vertical stack on mobile |
| Globe | Raw Three.js: Natural Earth land dot-matrix (`public/data/land-dots.json`, regenerable via `npm run data:land`), fresnel atmosphere, beacons + pulses, animated arcs, drag, raycast click → camera transition to the venue. Lazy-loaded; 2D SVG fallback without WebGL or on weak hardware |
| Event map | MapLibre: globe projection → `flyTo` onto the exact venue, 3D pitch + extruded buildings, glowing marker with signal pulses, directions button |
| Micro-interactions | Magnetic buttons, two-layer cursor with contextual labels (desktop only), tilt + spotlight cards, velocity-reactive marquee, route transitions |
| Easter eggs | Konami code (debug grid), type `gemini` / `sudo` / `hello`, devtools console |

**Performance and accessibility**
- **Animation cost:** GPU transforms only; rAF loops are paused off-screen and when the tab is hidden.
- **Lazy loading:** Three.js and MapLibre are loaded on demand. DPR is capped at 1.75 for WebGL.
- **Reduced motion:** `prefers-reduced-motion` disables Lenis, the cursor, the intro and trajectories, and switches to fades.
- **Mobile:** fewer particles, no links or blur, no pinning.
- **Accessibility:** skip link, ARIA labels on interactive SVG, keyboard alternative to the globe (list of venues), visible focus.

## 5. Deployment

**Vercel + Turso (recommended)**
1. `turso db create gdg-epita`, then `DATABASE_URL=libsql://…` and `DATABASE_AUTH_TOKEN=…`.
2. Set the environment variables from `.env.example`.
3. Run `npm run db:push`, or let the bootstrap DDL create the tables on first request.

The `/api/sync` cron is declared in `vercel.json`.

A Node server with a local SQLite file also works (`npm run build && npm start`); mount `./data` as a volume.

**Map:** the basemap is CARTO Dark Matter (free with attribution). Replace it with `NEXT_PUBLIC_MAP_STYLE` (MapTiler, Stadia, self-hosted Protomaps).

## 6. Structure

```
src/
  app/(site)/          public pages (home, /events, /events/[slug] + dynamic OG, /newsletter)
  app/admin/           login, panel, server actions (actions.ts)
  app/api/             events (JSON), events.ics, sync, newsletter, auth
  components/hero/     choreographed hero + particle field
  components/globe/    Three.js scene, wrapper, 2D fallback
  components/map/      MapLibre map
  components/motion/   Lenis, cursor, magnetic, Reveal, SplitText, Counter
  components/sections/ home sections
  lib/events/          types, providers, normalization, sync, queries
  lib/db/              Drizzle schema + libSQL client
```

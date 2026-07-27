# PinSpot Documentation

A Location-Based Review and Discovery App.

---

## Stack

| Layer | Technology |
|-------|-----------|
| Framework | Next.js 16 (App Router, TypeScript) |
| Styling | Tailwind CSS v4 |
| Database | PostgreSQL + PostGIS |
| Maps | Leaflet + OpenStreetMap |
| Auth | NextAuth v5 (Google) |
| Storage | Uploadthing (optional, not wired up) |
| Package Manager | Bun |

---

## Project Structure

```
pinspot/
├── db/
│   └── schema.sql                  # PostgreSQL schema
├── public/                         # Static assets (SVGs, favicon)
├── src/
│   ├── app/
│   │   ├── globals.css             # Tailwind entry + Leaflet CSS
│   │   ├── layout.tsx              # Root layout + Navbar
│   │   ├── page.tsx                # Homepage (full-screen map, auto-detect location, click to drop pin + add spot)
│   │   ├── feed/page.tsx           # Activity feed (reviews from followed users)
│   │   ├── places/
│   │   │   ├── [id]/page.tsx       # Place detail + reviews
│   │   │   └── new/page.tsx        # Add place (map picker + form, accepts ?lat=&lng= from URL)
│   │   ├── users/
│   │   │   └── [id]/page.tsx       # User profile
│   │   └── api/
│   │       ├── auth/
│   │       │   └── [...nextauth]/route.ts
│   │       ├── places/
│   │       │   ├── route.ts        # GET (list/search), POST (create)
│   │       │   └── [id]/route.ts   # GET (detail), DELETE
│   │       ├── reviews/route.ts    # POST (create)
│   │       ├── users/
│   │       │   ├── [id]/route.ts   # GET (profile + stats)
│   │       │   └── [id]/follow/route.ts  # POST (toggle follow)
│   │       └── feed/route.ts       # GET (activity feed)
│   ├── components/
│   │   ├── Navbar.tsx              # Top nav with auth
│   │   ├── FollowButton.tsx        # Follow/unfollow toggle
│   │   ├── map/Map.tsx             # Leaflet map (pan-to-load, center/zoom persists to localStorage, click handler, selectedPosition marker)
│   │   └── review/ReviewForm.tsx   # Star rating + comment form
│   └── lib/
│       ├── types.ts                # Shared TypeScript types
│       ├── db.ts                   # pg Pool + sql tagged template
│       └── auth.ts                 # NextAuth config
├── .env.example                    # Environment variable template
├── .gitignore
├── package.json
├── tsconfig.json
├── postcss.config.mjs
├── setup.sh                        # WSL perf setup (symlinks node_modules to /tmp)
├── Documentation.md
└── README.md
```

---

## Database Schema

### Tables

#### `users`
| Column | Type | Notes |
|--------|------|-------|
| id | UUID | PK, auto-generated |
| name | TEXT | nullable |
| email | TEXT | unique, nullable |
| image | TEXT | nullable |
| bio | TEXT | default '' |
| created_at | TIMESTAMPTZ | default now() |

#### `places`
| Column | Type | Notes |
|--------|------|-------|
| id | UUID | PK, auto-generated |
| name | TEXT | NOT NULL |
| description | TEXT | default '' |
| location | GEOGRAPHY(Point, 4326) | PostGIS, NOT NULL |
| address | TEXT | default '' |
| category | TEXT | default '' |
| image_url | TEXT | default '' |
| submitted_by | UUID | FK -> users.id, NOT NULL |
| created_at | TIMESTAMPTZ | default now() |

#### `reviews`
| Column | Type | Notes |
|--------|------|-------|
| id | UUID | PK, auto-generated |
| place_id | UUID | FK -> places.id ON DELETE CASCADE |
| user_id | UUID | FK -> users.id |
| rating | INT | CHECK 1-5 |
| body | TEXT | default '' |
| created_at | TIMESTAMPTZ | default now() |

#### `follows`
| Column | Type | Notes |
|--------|------|-------|
| follower_id | UUID | FK -> users.id, PK |
| following_id | UUID | FK -> users.id, PK |
| created_at | TIMESTAMPTZ | default now() |

Constraint: `follower_id <> following_id` (no self-follows).

### Indexes
- `idx_places_location` — GIST on `location` (spatial queries)
- `idx_places_submitted_by` — on `submitted_by`
- `idx_reviews_place_id` — on `place_id`
- `idx_reviews_user_id` — on `user_id`
- `idx_follows_follower_id` — on `follower_id`
- `idx_follows_following_id` — on `following_id`

---

## API Reference

### `GET /api/places`

Query params (either bounding box or nearby):

**Bounding box:**
| Param | Type | Description |
|-------|------|-------------|
| swLat | number | South-west corner latitude |
| swLng | number | South-west corner longitude |
| neLat | number | North-east corner latitude |
| neLng | number | North-east corner longitude |

**Nearby:**
| Param | Type | Description |
|-------|------|-------------|
| lat | number | Center latitude |
| lng | number | Center longitude |
| radius | number | Radius in meters (default 5000) |

**No params:** Returns latest 50 places.

Returns: `Place[]` with `lat`, `lng`, `avg_rating`, `review_count`.

### `POST /api/places`

Auth required. Body:

| Field | Type | Required |
|-------|------|----------|
| name | string | yes |
| description | string | no |
| lat | number | yes |
| lng | number | yes |
| address | string | no |
| category | string | no |
| image_url | string | no |

Returns `{ id }` (201).

### `GET /api/places/[id]`

Returns place detail + `reviews[]`.

### `DELETE /api/places/[id]`

Auth required. Ownership required. Returns `{ success: true }`.

### `POST /api/reviews`

Auth required. Body:

| Field | Type | Required |
|-------|------|----------|
| place_id | string (uuid) | yes |
| rating | number (1-5) | yes |
| body | string | no |

Returns `{ id, created_at }` (201).

### `GET /api/users/[id]`

Returns `{ user, places, reviews, follower_count, following_count }`.

### `POST /api/users/[id]/follow`

Auth required. Toggles follow/unfollow. Returns `{ following: boolean }`.

### `GET /api/feed`

Returns recent reviews. If authenticated, filters to followed users + self.

---

## Environment Variables

| Variable | Description |
|----------|-------------|
| `DATABASE_URL` | Postgres connection string (e.g. `postgres://localhost:5432/pinspot`) |
| `AUTH_SECRET` | NextAuth secret (`openssl rand -base64 32`) |
| `AUTH_GOOGLE_ID` | Google OAuth client ID |
| `AUTH_GOOGLE_SECRET` | Google OAuth client secret |
| `UPLOADTHING_SECRET` | Uploadthing API key (optional) |
| `UPLOADTHING_APP_ID` | Uploadthing app ID (optional) |

---

## Setup

### WSL Performance Setup

The project works on Windows via WSL. For better filesystem performance, symlink `node_modules` to `/tmp`:

```bash
mkdir -p /tmp/pinspot-node-modules
ln -sf /tmp/pinspot-node-modules/node_modules node_modules
bun install
```

Or run `./setup.sh` which does this automatically.

### Standard Setup

```bash
cp .env.example .env.local
# fill in .env.local with your secrets

createdb pinspot
psql pinspot < db/schema.sql

bun install
bun run dev
```

### Prerequisites

- PostgreSQL with PostGIS extension
- Google OAuth credentials (https://console.cloud.google.com/apis/credentials)
- Bun (https://bun.sh)
- Uploadthing account (optional, for photo uploads)

---

## Known Issues & TODOs

### Missing Features
- [ ] Photo uploads on reviews (Uploadthing is a dependency but not wired up)
- [ ] Place categories/tags
- [ ] Search by name/category
- [ ] Infinite scroll on feed
- [ ] ESLint config file (eslint is in devDeps but no `eslint.config.*` exists)

### Security
- `.env.local` currently contains real Google OAuth credentials — rotate them if this repo goes public

---

## Architectural Notes

- **Server components by default** — data fetching happens server-side in page components. Only interactive pieces (`Map`, `ReviewForm`, `FollowButton`) are client components.
- **Map view persistence** — center and zoom are saved to `localStorage` on every `moveend` event and restored on mount. The `center` prop only applies on first visit (no saved state yet).
- **Click-to-add flow** — clicking the homepage map drops a pin at that location. A floating "Add a spot here" button navigates to `/places/new?lat=X&lng=Y`. The New Place page reads these query params as the initial position, falling back to geolocation.
- **Server actions** — sign-in/sign-out use inline `"use server"` actions inside `<form>` elements (Next.js 16 pattern).
- **PostGIS** — all location queries use `ST_DWithin`, `ST_MakeEnvelope`, `ST_X`/`ST_Y` with `geography(Point, 4326)` for accurate distance calculations.
- **Auth** — NextAuth v5 with JWT strategy. Users are auto-created on first Google sign-in.
- **Database access** — Thin `pg` wrapper with tagged template literals for parameterized queries. No ORM.

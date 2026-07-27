# PinSpot

A Location-Based Review and Discovery App.

## Stack

- **Framework:** Next.js 16 (App Router, TypeScript)
- **Styling:** Tailwind CSS
- **Database:** PostgreSQL + PostGIS
- **Maps:** Leaflet + OpenStreetMap
- **Auth:** NextAuth v5 (Google)
- **Storage:** Uploadthing

## Getting Started

### Prerequisites

- PostgreSQL with PostGIS extension
- Google OAuth credentials
- Uploadthing account (optional for photos)

### Setup

```bash
# Copy env file and fill in your values
cp .env.example .env.local

# Install dependencies
npm install

# Create the database
createdb pinspot

# Run the schema
psql pinspot < db/schema.sql

# Start dev server
npm run dev
```

### Env Vars

| Variable | Description |
|----------|-------------|
| `DATABASE_URL` | Postgres connection string |
| `AUTH_SECRET` | NextAuth secret (`openssl rand -base64 32`) |
| `AUTH_GOOGLE_ID` | Google OAuth client ID |
| `AUTH_GOOGLE_SECRET` | Google OAuth client secret |
| `UPLOADTHING_SECRET` | Uploadthing API key |
| `UPLOADTHING_APP_ID` | Uploadthing app ID |

## Project Structure

```
src/
├── app/
│   ├── page.tsx              # Full-screen map (discover)
│   ├── layout.tsx            # Root layout + navbar
│   ├── places/[id]/page.tsx  # Place detail + reviews
│   ├── places/new/page.tsx   # Add place (map picker + form)
│   ├── users/[id]/page.tsx   # User profile
│   ├── feed/page.tsx         # Activity feed
│   └── api/                  # REST endpoints
├── components/
│   ├── map/Map.tsx           # Leaflet with pan-to-load
│   ├── review/ReviewForm.tsx # Star rating + comment form
│   ├── FollowButton.tsx      # Follow/unfollow toggle
│   └── Navbar.tsx            # Top nav with auth
└── lib/
    ├── db.ts                 # pg Pool + sql helper
    ├── auth.ts               # NextAuth config
    └── types.ts              # Shared types
```

## API

- `GET /api/places?swLat&swLng&neLat&neLng` — places in bounding box
- `GET /api/places?lat&lng&radius` — nearby places (radius in meters)
- `POST /api/places` — create a place (auth required)
- `GET /api/places/[id]` — place detail + reviews
- `DELETE /api/places/[id]` — delete your place
- `POST /api/reviews` — submit review (auth required)
- `GET /api/users/[id]` — user profile with their places/reviews
- `POST /api/users/[id]/follow` — toggle follow
- `GET /api/feed` — activity feed

## TODO

- [ ] Photo uploads on reviews
- [ ] Place categories/tags
- [ ] Search by name/category
- [ ] Infinite scroll on feed

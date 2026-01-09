# replit.md

## Overview

A Tinder-style mobile web app for discovering restaurants and nightlife venues. Users set their location and preferences, swipe through cuisine categories to narrow down options, then swipe through AI-generated restaurant recommendations. Matched (liked) restaurants are saved for later viewing.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript
- **Routing**: Wouter (lightweight alternative to React Router)
- **State Management**: TanStack React Query for server state, React hooks for local state
- **Styling**: Tailwind CSS with shadcn/ui component library (New York style)
- **Animations**: Framer Motion for swipe gestures and page transitions
- **Build Tool**: Vite with hot module replacement

The app follows a mobile-first design with these main pages:
1. **Landing** - Location/preferences setup form
2. **CuisineSwipe** - Swipe through cuisine categories
3. **Explore** - Swipe through restaurant cards
4. **Matches** - View liked restaurants (with tabs for Food, Nightlife, Saved)
5. **Groups** - Create/join groups for Group Mode
6. **GroupSelection** - Selection round voting on combined picks
7. **Store** - Premium upgrade ($2.99) with features list

### Group Mode Flow (Two-Phase)
1. **Individual Picking Phase**: Each group member independently:
   - Selects cuisine preferences
   - Swipes through restaurants, with right swipes saved as "picks"
   - Clicks "Done Picking" when finished
   
2. **Selection Round Phase**: When all members finish:
   - All picks are combined (deduped)
   - Members vote on the combined picks
   - Winner determined by match votes or highest pick count
   
Database tables for Group Mode:
- `groupMemberStatus` - Tracks member status (picking/done) per session
- `groupMemberPicks` - Individual restaurant picks per member
- `groupSessions` - Session phase tracking (individual/selection)

### Backend Architecture
- **Runtime**: Node.js with Express
- **Language**: TypeScript with ESM modules
- **API Structure**: RESTful endpoints under `/api/*`
- **Build**: esbuild for production bundling with allowlisted dependencies

Key server files:
- `server/index.ts` - Express app setup and middleware
- `server/routes.ts` - API route handlers
- `server/storage.ts` - Database abstraction layer
- `server/static.ts` - Static file serving for production

### Data Storage
- **Database**: PostgreSQL via Drizzle ORM
- **Schema Location**: `shared/schema.ts`
- **Migrations**: Drizzle Kit with `db:push` command

Database tables:
- `sessions` - User session preferences (location, radius, price range, cuisines, mode)
- `restaurants` - Cached restaurant data (name, cuisine, address, rating, price level)
- `likes` - User swipe decisions (session ID, restaurant ID, liked boolean)

### API Structure
Routes are defined in `shared/routes.ts` with Zod validation:
- `POST /api/sessions` - Create new user session
- `GET /api/sessions/:sessionId` - Get session by ID
- `PATCH /api/sessions/:sessionId` - Update session cuisines
- `GET /api/restaurants` - List restaurants by cuisine
- `POST /api/likes` - Record a swipe decision
- `GET /api/cuisines` - Get cuisine categories

### AI Integration
OpenAI integration via Replit AI Integrations for:
- Restaurant recommendations generation
- Image generation capabilities
- Chat functionality (pre-built routes available)

Configuration uses environment variables:
- `AI_INTEGRATIONS_OPENAI_API_KEY`
- `AI_INTEGRATIONS_OPENAI_BASE_URL`

## External Dependencies

### Database
- PostgreSQL (connection via `DATABASE_URL` environment variable)
- Drizzle ORM for type-safe queries
- connect-pg-simple for session storage

### AI Services
- OpenAI API via Replit AI Integrations
- Pre-built integrations in `server/replit_integrations/`:
  - `batch/` - Rate-limited batch processing
  - `chat/` - Conversation management
  - `image/` - Image generation

### Frontend Libraries
- Radix UI primitives for accessible components
- Lucide React for icons
- React Hook Form with Zod resolver for form validation
- Embla Carousel for carousels
- date-fns for date formatting

### Development Tools
- Vite dev server with HMR
- TypeScript for type checking
- Tailwind CSS with PostCSS
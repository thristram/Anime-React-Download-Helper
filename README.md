# Anime React Download Helper

A Next.js application for tracking anime progress, managing download commands, and organizing anime collections.

## Features

- Track anime watching progress and download progress with episode-by-episode status (`statusType=51` download state isolated from Cour's `statusType=52` watch state)
- Manage anime collections (`statusType=65`) with interest status (`statusType=3`) and watch status (`statusType=50`)
- Strict `collected === true` enforcement on load and soft-uncollect (`mode: "soft"`, `statusType=65, status=0`) on delete so watch history is preserved and Trakt sync never resurrects removed titles
- Direct AKS-only canonical subject IDs (`aks_subj_*`, `aks_ep_*`) via server-side Next.js BFF routes (`/api/aks/*`, `/api/ahs/*`, `/api/downloads/scan`)
- Generic OIDC authentication (`openid-client` PKCE + encrypted HttpOnly JWE cookies) with automatic fallback to Local Dev Mode when OIDC env vars are unset
- Organize anime by series (year/month), generate download/rename commands, and edit personal preferences & AKS TMDB/Mikanani external mappings

## Tech Stack

- **Next.js 15.5.4** - React framework
- **React 19.1.0** - UI library
- **Bootstrap 5.3.8** - CSS framework
- **React Bootstrap** - Bootstrap components for React
- **Axios** - HTTP client
- **React Toastify** - Toast notifications

## Getting Started

### Prerequisites

- Node.js (v18 or higher)
- npm, yarn, pnpm, or bun

### Installation

1. Clone the repository:
```bash
git clone <your-repo-url>
cd AnimeReactDownloadHelper
```

2. Install dependencies:
```bash
npm install
# or
yarn install
# or
pnpm install
```

3. Run the development server:
```bash
npm run dev
# or
yarn dev
# or
pnpm dev
```

4. Open [http://localhost:3000](http://localhost:3000) in your browser

## Project Structure

```
├── src/
│   ├── app/              # Next.js app directory
│   ├── components/       # React components
│   ├── AppContext.js     # App-wide React context and hooks
│   └── lib/              # Core business logic
│       ├── appBootstrap.js       # Application-level anime data preload
│       ├── DataManagers/         # Anime list, download, series managers
│       ├── DataTypes/            # Domain models
│       └── helpers/              # Utility functions
├── schema/               # YAML schema definitions
└── public/               # Static assets
```

## Architecture & Collection Contract

- **Server-Side BFF Routes (`src/app/api/`)**:
  - `/api/auth/*`: Generic OIDC sign-in/callback/sign-out/status (`openid-client` v6 PKCE + `jose` encrypted JWE cookies). Browser JS never holds raw bearer tokens or hardcoded `Customer-Id`.
  - `/api/aks/*`: Server-side proxy to `Anime Knowledge Service` (search, batch subjects `<= 200`, subject detail joined with AHS `anime_preferences`, episodes, external mapping calibration).
  - `/api/ahs/[...path]`: Authenticated server-side proxy forwarding caller JWT to `AnimeHostService`.
  - `/api/downloads/scan`: Local Node.js filesystem download-folder scanner.
- **Strict Collection Contract (`statusType=65`)**:
  - `AnimeListManager.initAnimeFromRemoteCollectionData()` strictly requires `animeCollectionData.collected === true` (matching AHS `GET /api/collection` default filtering).
  - Deleting an anime (`HTTPClient.deleteCollectedAnime`) sends `DELETE /api/collection/anime` with `{ mode: "soft", animeId }`, writing `statusType=65, status=0` so it immediately disappears from both ADH and Cour while preserving historical watch/download rows and acting as a tombstone against external Trakt sync re-collecting it.

## Application-level anime data preload

Remote anime collection data is loaded once when the app starts, not per screen. `AppProvider` (in `src/AppContext.js`) calls `startAnimeDataPreload()` on mount. The preload logic lives in `src/lib/appBootstrap.js` and wraps `animeListManager.initFromRemoteData()`.

### Load lifecycle

| Status    | Meaning                                      |
|-----------|----------------------------------------------|
| `idle`    | Preload has not started yet                  |
| `loading` | Fetching collection and anime data           |
| `ready`   | `animeListManager` is initialized            |
| `error`   | Preload failed; `error` holds the failure    |

Multiple callers share the same in-flight promise. After a successful load, later calls resolve immediately.

### React components

Use the `useAnimeDataReady()` hook from `@/AppContext`:

```javascript
import { useAnimeDataReady } from '@/AppContext';
import animeListManager from '@/lib/DataManagers/AnimeListManager';

const MyComponent = () => {
  const { isReady, isLoading, error, status } = useAnimeDataReady();

  if (isLoading) return <div>Loading anime data...</div>;
  if (error) return <div>Failed to load anime data</div>;
  if (!isReady) return null;

  // animeListManager is ready
  return <div>{animeListManager.animeList.length} anime loaded</div>;
};
```

You can also read these fields from `AppContext` directly:

- `isAnimeDataReady`
- `isAnimeDataLoading`
- `animeDataLoadError`
- `animeDataLoadStatus`

`TrackAnimeProgress` uses this pattern instead of calling `initFromRemoteData()` locally.

### Non-React code

Subscribe or await from utilities and managers:

```javascript
import {
  subscribeAnimeDataLoad,
  ensureAnimeDataLoaded,
  getAnimeDataLoadState,
} from '@/lib/appBootstrap';

// Listen for state changes (callback runs immediately with current state)
const unsubscribe = subscribeAnimeDataLoad(({ isReady, isLoading, error }) => {
  if (isReady) {
    // run logic after data is available
  }
});

// Or await the shared promise
await ensureAnimeDataLoaded();

// Snapshot without subscribing
const { isReady, status } = getAnimeDataLoadState();

unsubscribe();
```

### API reference (`appBootstrap.js`)

| Export                    | Description                                                                 |
|---------------------------|-----------------------------------------------------------------------------|
| `startAnimeDataPreload()` | Fire-and-forget preload (used by `AppProvider`)                             |
| `ensureAnimeDataLoaded()` | Returns a promise that resolves when data is ready                          |
| `subscribeAnimeDataLoad(callback)` | Subscribe to lifecycle updates; returns unsubscribe function     |
| `getAnimeDataLoadState()` | Current `{ status, error, isReady, isLoading }` snapshot                    |

## Available Scripts

- `npm run dev` - Start development server with Turbopack
- `npm run build` - Build for production
- `npm run start` - Start production server
- `npm run lint` - Run ESLint

## Deploy on Vercel

The easiest way to deploy this Next.js app is using the [Vercel Platform](https://vercel.com/new):

1. Push your code to GitHub
2. Import your repository on Vercel
3. Vercel will automatically detect Next.js and configure the build settings

## License

This project is private.

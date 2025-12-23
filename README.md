# Anime React Download Helper

A Next.js application for tracking anime progress, managing download commands, and organizing anime collections.

## Features

- Track anime watching progress with episode-by-episode status
- Manage anime collections with interest status and watch status
- Organize anime by series (year/month)
- Generate download commands for anime episodes
- Edit anime metadata (subtitle, download URL, cover image)
- Filter anime by series, completion status, and watch status
- Support for multiple episode types (EP, OP, ED, PV, MAD, etc.)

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
│   ├── context/          # React context providers
│   └── lib/              # Core business logic
│       ├── helpers/      # Utility functions
│       └── ...
├── schema/               # YAML schema definitions
└── public/               # Static assets
```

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

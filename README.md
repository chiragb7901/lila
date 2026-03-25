# Lila - Multiplayer Tic-Tac-Toe

A production-ready, server-authoritative multiplayer Tic-Tac-Toe game built with **Nakama** (game server) and **React** (frontend).

## Architecture

```
┌──────────────┐       WebSocket/HTTP        ┌──────────────┐       ┌────────────┐
│  React App   │  ◄──────────────────────►   │  Nakama      │  ───► │ PostgreSQL │
│  (Vite + TS) │    @heroiclabs/nakama-js    │  Game Server │       │            │
└──────────────┘                             └──────────────┘       └────────────┘
     Client                                    Server (TS Runtime)
```

### Design Decisions

- **Server-Authoritative**: All game logic (move validation, win detection, turn management) runs on the Nakama server. Clients only send move requests and render state received from the server. This prevents cheating.
- **Nakama TypeScript Runtime**: Game logic is written in TypeScript and compiled to JS, loaded by Nakama's embedded JS runtime. Single `main.ts` entry point (idiomatic for Nakama).
- **React + Vite**: Fast dev experience, small bundle (~76KB gzipped), mobile-first responsive design.
- **Label-based Matchmaking**: Matches are tagged with JSON labels (`{mode, open}`) enabling efficient filtering for open games by mode.

## Features

### Core
- Real-time multiplayer with WebSocket communication
- Server-side move validation and game state management
- Automatic matchmaking (find or create matches)
- Two game modes: **Classic** (no time limit) and **Timed** (30s per turn)
- Responsive mobile-first UI with dark theme

### Bonus
- **Concurrent Games**: Full match isolation — multiple games run simultaneously
- **Leaderboard**: Global ranking with W/L/D stats and win streaks
- **Timed Mode**: 30-second turn timer with auto-forfeit, circular countdown UI

## Project Structure

```
lila/
├── docker-compose.yml          # Nakama + PostgreSQL setup
├── nakama/                     # Server-side game logic
│   ├── src/main.ts             # Match handler, RPCs, leaderboard
│   ├── build/main.js           # Compiled output (loaded by Nakama)
│   ├── package.json
│   └── tsconfig.json
└── client/                     # React frontend
    ├── src/
    │   ├── App.tsx             # State machine (nickname→menu→matchmaking→game→result)
    │   ├── nakama.ts           # Nakama client wrapper
    │   ├── types.ts            # Shared TypeScript interfaces
    │   └── components/
    │       ├── NicknameScreen   # Authentication entry
    │       ├── MatchmakingScreen # Waiting for opponent
    │       ├── GameScreen       # Active game with board
    │       ├── Board            # 3x3 grid with animations
    │       ├── Timer            # Circular countdown (timed mode)
    │       ├── ResultScreen     # Win/loss/draw + leaderboard
    │       └── Leaderboard      # Top players display
    ├── package.json
    └── vite.config.ts
```

## Setup & Installation

### Prerequisites
- [Docker](https://docs.docker.com/get-docker/) & Docker Compose
- [Node.js](https://nodejs.org/) v18+

### 1. Clone & Install

```bash
git clone <repo-url> lila && cd lila

# Install server dependencies & build
cd nakama
npm install
npm run build
cd ..

# Install client dependencies
cd client
npm install
cd ..
```

### 2. Start Nakama Server

```bash
docker compose up -d
```

This starts:
- **PostgreSQL** on port 5432
- **Nakama** on ports 7350 (HTTP/WS), 7351 (Console)

Verify Nakama is running:
- Console: http://localhost:7351 (default login: `admin` / `password`)
- Health check: http://localhost:7350/healthcheck

### 3. Start Frontend

```bash
cd client
npm run dev
```

Opens at http://localhost:5173

### 4. Environment Configuration

Create `client/.env` to point to your Nakama server:

```env
VITE_NAKAMA_HOST=127.0.0.1
VITE_NAKAMA_PORT=7350
VITE_NAKAMA_KEY=defaultkey
VITE_NAKAMA_SSL=false
```

For production deployments, set `VITE_NAKAMA_SSL=true` and update host/port accordingly.

## Deployment

### Nakama Server (Cloud)

1. Provision a VM (e.g., AWS EC2, DigitalOcean Droplet) with Docker installed
2. Copy `docker-compose.yml` and `nakama/build/` to the server
3. Set strong passwords in `docker-compose.yml` for PostgreSQL
4. Run `docker compose up -d`
5. Configure firewall to expose port 7350 (API) and optionally 7351 (Console)
6. (Recommended) Put behind a reverse proxy (nginx/Caddy) with TLS

### Frontend (Static Hosting)

```bash
cd client
VITE_NAKAMA_HOST=your-nakama-server.com \
VITE_NAKAMA_PORT=7350 \
VITE_NAKAMA_SSL=true \
npm run build
```

Deploy `client/dist/` to any static host:
- **Vercel**: `npx vercel --prod`
- **Netlify**: drag-drop `dist/` folder
- **AWS S3 + CloudFront**: upload `dist/` to S3 bucket

## API / Server Configuration

### Op Codes (Client ↔ Server)
| Code | Direction | Description |
|------|-----------|-------------|
| 1 | Client → Server | Move request `{position: 0-8}` |
| 2 | Server → Client | State update (full game state) |
| 3 | Server → Client | Game over notification |
| 4 | Server → Client | Opponent left notification |

### RPCs
| Endpoint | Payload | Response |
|----------|---------|----------|
| `find_match` | `{mode: "classic"\|"timed"}` | `{matchId: string}` |
| `get_leaderboard` | `{}` | `{leaderboard: [{rank, userId, username, score, wins, losses, draws, streak, maxStreak}]}` |
| `get_stats` | `{userId?: string}` | `{userId, wins, losses, draws, streak, maxStreak, score}` |

### Scoring
| Outcome | Points |
|---------|--------|
| Win (classic) | +200 |
| Win (timed) | +250 |
| Draw | +100 |
| Loss | +50 |

## Testing Multiplayer

1. Start the server and client as described above
2. Open **two browser windows** (or one regular + one incognito) at http://localhost:5173
3. In each window, enter a different nickname and click Continue
4. In both windows, select the same game mode (Classic or Timed)
5. One player creates a match; the other finds and joins it automatically
6. Take turns clicking cells — moves are validated server-side
7. After the game ends, view the result screen with leaderboard
8. Click "Play Again" to start a new match

### Verify Server Authority
- Open browser dev tools → try sending invalid moves via console
- The server rejects: wrong turn, occupied cells, out-of-range positions
- Game state only changes when the server broadcasts validated updates

## Tech Stack

| Component | Technology |
|-----------|-----------|
| Game Server | [Nakama](https://heroiclabs.com/nakama/) 3.x (TypeScript runtime) |
| Database | PostgreSQL 16 |
| Frontend | React 19 + TypeScript + Vite |
| Client SDK | [@heroiclabs/nakama-js](https://github.com/heroiclabs/nakama-js) |
| Deployment | Docker Compose |

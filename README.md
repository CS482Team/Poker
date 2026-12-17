# Hearts & Diamonds

https://heartsdiamonds.onrender.com/

An online five-card draw poker game where players can create or join tables, play live hands with friends, chat at the table, and customize their look.

## Features

- Create private or public poker tables, set your own stakes, and play live hands with other players.
- Chat with everyone at the table, send emotes, and open an in-game hand rankings and rules guide.
- Earn chips from games, daily rewards, and sponsored videos to unlock avatars, card backs, table themes, name tags, and emotes.
- Manage your profile, add friends, and review past hands.

## Interface

| Log In | Lobby |
| --- | --- |
| ![Log In](images/log-in.png) | ![Lobby](images/lobby.png) |

| Game Table | Shop |
| --- | --- |
| ![Game Table](images/game.png) | ![Shop](images/shop.png) |

## Local Setup

Need Node.js 20+ and [Docker](https://docs.docker.com/desktop/) running in the background.

```bash
cd frontend && npm install
cd ../backend && npm install
npx supabase start     
npx supabase db reset 
```

Setup the .env files:

Backend
```bash
SUPABASE_URL=http://127.0.0.1:54321 
SUPABASE_SERVICE_KEY=sb_secret_(...)
FRONTEND_URL=http://localhost:3000
PORT=4000
```

Frontend
```bash
NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321 
NEXT_PUBLIC_SUPABASE_ANON_KEY=sb_secret_(...)
NEXT_PUBLIC_API_URL=http://localhost:4000
```

## Run

```bash
./scripts/start.sh
```

## Demo

Starts everything with seeded data for testing or demo.

```bash
./scripts/demo.sh
./scripts/max_demo.sh
```

## Test

```bash
cd backend && npm run test:coverage
cd frontend && npm run test:coverage
```

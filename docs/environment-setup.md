# deplo.ai — Environment Setup Guide

This guide details environment variable configuration and local networking setups for the **deplo.ai** monorepo (`apps/api` and `apps/mobile`).

---

## 1. Backend Environment Configuration (`apps/api/.env`)

The backend reads configuration exclusively through `src/config/env.ts` using `dotenv`.

### Environment Template (`apps/api/.env.example`)

```env
# Server
API_PORT=5000
NODE_ENV=development

# Explicit browser origins allowed by CORS (required in production)
CORS_ORIGIN=http://localhost:3000,http://localhost:19006

# Database
DATABASE_URL="postgresql://USER:PASSWORD@localhost:5432/deplo_ai?schema=public"

# Authentication (required in production; ephemeral in development/test)
# Generate two different values, e.g. `openssl rand -hex 32`
# JWT_SECRET="<generate-a-unique-32-plus-character-secret>"
# JWT_REFRESH_SECRET="<generate-a-different-32-plus-character-secret>"
# JWT_ACCESS_EXPIRES_IN=15m
# JWT_REFRESH_EXPIRES_IN=7d

# Reserved for future provider integrations (not required to start the API)
# GITHUB_CLIENT_ID=""
# GITHUB_CLIENT_SECRET=""
# VERCEL_CLIENT_ID=""
# VERCEL_CLIENT_SECRET=""
```

### macOS Port 5000 Notice

On macOS Monterey, Ventura, Sonoma, and Sequoia, port `5000` is used by default by the **AirPlay Receiver** service (`ControlCenter`). If port 5000 is occupied:

1. Set `API_PORT=5001` in your local `apps/api/.env` file, **OR**
2. Disable AirPlay Receiver in macOS: **System Settings → General → AirDrop & AirPlay → AirPlay Receiver (Off)**.

### Validation Rules

- **`NODE_ENV`**: Must be `development`, `production`, or `test`. Defaults to `development`.
- **`API_PORT`**: Must be a valid integer between `1` and `65535`. Defaults to `5000`.
- **`DATABASE_URL`**: Must start with `postgresql://` or `postgres://`. In `production`, startup will fail immediately if this variable is missing.
- **`CORS_ORIGIN`**: Optional in `development`/`test` (localhost web and Expo defaults apply). Required in `production`, comma-separated, and must contain explicit `http(s)` origins. Wildcards such as `*` are rejected in production.
- **`JWT_SECRET` / `JWT_REFRESH_SECRET`**: Required in `production`, at least 32 characters each, and must be different values. In `development`/`test`, omitted secrets are generated in memory and rotate on restart; never use those ephemeral signing keys outside local development.
- **`JWT_ACCESS_EXPIRES_IN` / `JWT_REFRESH_EXPIRES_IN`**: Optional `jsonwebtoken` durations. Defaults are `15m` and `7d`. Refresh expiry also controls the database session expiry.

---

## 2. Mobile Environment Configuration (`apps/mobile/.env`)

React Native and Expo bundle all variables starting with `EXPO_PUBLIC_` directly into the client-side JavaScript bundle.

### ⚠️ Security Rules for Mobile

- **NEVER** place database credentials, JWT secrets, private API keys, or OAuth client secrets in `apps/mobile/.env`.
- Any value in `EXPO_PUBLIC_*` is completely public and can be viewed by anyone who downloads the app bundle.
- Only the backend API base URL belongs here.
- Auth tokens are never placed in `EXPO_PUBLIC_*`. On Android/iOS they are stored with Expo SecureStore (Keychain/Keystore); on web the session is memory-only and a reload requires signing in again.

### Mobile Networking Modes

| Development Target            | `EXPO_PUBLIC_API_URL` Setting   | Explanation                                                                                                                                                                      |
| ----------------------------- | ------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **iOS Simulator**             | `http://localhost:5001/api`     | The iOS simulator shares the network interface with macOS. `localhost` reaches the host directly.                                                                                |
| **Android Emulator**          | `http://10.0.2.2:5001/api`      | Android runs in an isolated virtual machine. Android maps `10.0.2.2` to the host machine's `127.0.0.1`.                                                                          |
| **Physical Device (Expo Go)** | `http://<YOUR_LAN_IP>:5001/api` | The physical device is a separate device on your local Wi-Fi. It cannot use `localhost`. Find your host IP using `ipconfig getifaddr en0` (e.g. `http://192.168.1.50:5001/api`). |
| **Production Build**          | `https://api.deplo.ai/api`      | Live production HTTPS domain.                                                                                                                                                    |

---

## 3. Local PostgreSQL Setup

### Starting PostgreSQL (Homebrew macOS)

```bash
brew services start postgresql@18
```

### Creating Database

```bash
createdb -h localhost -p 5433 -U $(whoami) deplo_ai
```

### Connecting with Prisma

```bash
cd apps/api
npm run prisma:validate
npm run prisma:generate
npm run prisma:migrate:status
npm run prisma:migrate
```

`npm run prisma:migrate` is for local development. Use `npx prisma migrate deploy` in deployed environments. Never run `prisma migrate reset` or drop tables during routine setup.

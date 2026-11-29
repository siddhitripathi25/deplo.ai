# deplo.ai API

Express + TypeScript backend for deplo.ai. Phase 3 adds the full persistent data model, API foundations, versioned routing, and health diagnostics. It does **not** add authentication, CRUD endpoints, OAuth, uptime workers, or notification delivery.

## Stack

- Node.js `>= 18`
- Express `4.21.2`
- TypeScript `5.8.3` (CommonJS, ES2022 target)
- PostgreSQL
- Prisma ORM `6.19.3` with `prisma-client-js`

> Prisma 6 is installed. Do not copy Prisma 7 adapter/configuration examples into this app unless the dependency is deliberately upgraded.

## Architecture

```text
apps/api/src/
├── config/         Environment validation, Prisma client, DB lifecycle
├── controllers/    HTTP request handlers
├── middleware/     Security headers, 404, centralized error handling
├── repositories/   Reserved for future data-access modules
├── routes/         Express routers mounted under /api and /api/v1
├── services/       Reusable business logic (database health check)
├── types/          Shared API types
├── utils/          ApiError, response helpers, async wrapper, safe logging
├── validators/     Dependency-free request validation structure
├── app.ts          Express application factory (no process lifecycle)
└── server.ts       HTTP startup, DB initialization, graceful shutdown
```

`createApp()` builds and configures Express. `server.ts` initializes Prisma without aborting startup on a temporary database outage, starts the HTTP listener, and handles `SIGINT`/`SIGTERM`.

## Environment

Copy `.env.example` to `.env` and configure:

| Variable                                    | Required        | Notes                                                                                                                       |
| ------------------------------------------- | --------------- | --------------------------------------------------------------------------------------------------------------------------- |
| `API_PORT`                                  | No              | Defaults to `5000`; use `5001` if macOS AirPlay occupies 5000.                                                              |
| `NODE_ENV`                                  | No              | `development`, `test`, or `production`; defaults to `development`.                                                          |
| `DATABASE_URL`                              | Production: yes | PostgreSQL connection string. Never log or expose it.                                                                       |
| `CORS_ORIGIN`                               | Production: yes | Comma-separated explicit origins. Wildcards are rejected in production. Development defaults to localhost web/Expo origins. |
| `JWT_SECRET`                                | No              | Reserved for future authentication.                                                                                         |
| `JWT_REFRESH_SECRET`                        | No              | Reserved for future refresh tokens.                                                                                         |
| `GITHUB_CLIENT_ID` / `GITHUB_CLIENT_SECRET` | No              | Reserved for future OAuth.                                                                                                  |
| `VERCEL_CLIENT_ID` / `VERCEL_CLIENT_SECRET` | No              | Reserved for future Vercel integration.                                                                                     |

No credentials are hardcoded and secrets are never printed by startup logs.

## Database schema overview

| Model                    | Purpose                                          | Key relationships                                                         |
| ------------------------ | ------------------------------------------------ | ------------------------------------------------------------------------- |
| `User`                   | Account identity and password hash placeholder   | Has connected accounts, projects, alerts, and one notification preference |
| `ConnectedAccount`       | Future GitHub/Vercel OAuth links                 | Belongs to `User`; unique provider/account and user/provider pairs        |
| `Project`                | Deployed repository/project                      | Belongs to `User`; has deployments, monitored websites, alerts            |
| `Deployment`             | One deployment attempt                           | Belongs to `Project`; has build logs and alerts                           |
| `BuildLog`               | Individual log line                              | Belongs to `Deployment`                                                   |
| `MonitoredWebsite`       | Website uptime configuration and current summary | Belongs to `Project`; has checks and incidents                            |
| `MonitoringCheck`        | One uptime/latency sample                        | Belongs to `MonitoredWebsite`                                             |
| `Incident`               | Uptime incident window                           | Belongs to `MonitoredWebsite`; may be referenced by alerts                |
| `Alert`                  | User-scoped alert with optional entity links     | Belongs to `User`; optional links to project/deployment/incident          |
| `NotificationPreference` | One preference row per user                      | Belongs uniquely to `User`                                                |

Enums: `DeploymentStatus`, `DeploymentEnvironment`, `DeploymentTrigger`, `ProjectProvider`, `ConnectedAccountProvider`, `BuildLogLevel`, `MonitoringStatus`, `IncidentStatus`, `AlertCategory`, and `AlertSeverity`.

Cascade behavior:

- Deleting a `User` cascades to connected accounts, projects, alerts, and notification preferences.
- Deleting a `Project` cascades to deployments and monitored websites, then their logs/checks/incidents.
- Deleting a `Deployment` or `Incident` sets optional alert links to `null` instead of deleting alert history.

`User.passwordHash` is nullable until authentication exists. It must only ever contain a salted password hash. `ConnectedAccount.accessToken` and `refreshToken` are storage placeholders; production implementations must encrypt tokens at rest and restrict access. No API currently exposes these fields.

## Prisma commands

From `apps/api`:

```bash
npm run prisma:validate
npm run prisma:generate
npm run prisma:migrate:status
npm run prisma:migrate
npm run prisma:studio
```

`npm run prisma:migrate` runs `prisma migrate dev` and is for development. For deployed environments use `npx prisma migrate deploy`.

Never run `prisma migrate reset`, drop tables, or delete user data as part of routine setup.

## Development commands

From `apps/api`:

```bash
npm run dev
npm run build
npm start
npm run typecheck
npm run format
npm run format:check
```

From the repository root:

```bash
npm run dev:api
npm run build:api
npm run typecheck:api
npm run prisma:generate
npm run prisma:validate
npm run prisma:migrate:status
```

## API conventions

All JSON responses use a consistent envelope.

Success:

```json
{
  "success": true,
  "message": "Request completed successfully",
  "data": {}
}
```

Error:

```json
{
  "success": false,
  "message": "Invalid request",
  "code": "INVALID_REQUEST"
}
```

`code` and `details` are included when safe. Production responses never include stack traces or internal database errors. Async handlers are wrapped so rejected promises reach the central error middleware.

### Endpoints

| Method | Endpoint         | Description                                                                                                    |
| ------ | ---------------- | -------------------------------------------------------------------------------------------------------------- |
| `GET`  | `/api/health`    | Legacy health endpoint used by the mobile diagnostics screen. Includes top-level `database` for compatibility. |
| `GET`  | `/api/v1/health` | Versioned health endpoint using the standard response envelope.                                                |

Both endpoints return HTTP 200 with `database: "connected"` or `"unavailable"`. A database outage is reported in the response and logs; it does not crash the server.

## Security foundations

- Explicit CORS allow-list; no production wildcard.
- Helmet-compatible baseline security headers without adding a dependency.
- `X-Powered-By` disabled.
- JSON and URL-encoded body size limited to `1mb`.
- Centralized 404 and error responses.
- Safe logging that redacts common secret patterns.
- Basic body/query/params validation structure under `src/validators`.

Authentication and JWT middleware are intentionally deferred.

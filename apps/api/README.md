# deplo.ai API

Express + TypeScript backend for deplo.ai. Phase 3 adds the full persistent data model, API foundations, versioned routing, health diagnostics, and email/password authentication with rotating refresh sessions. It does **not** add project/deployment CRUD, OAuth integrations, uptime workers, or notification delivery.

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
├── config/         Environment validation (including JWT), Prisma client, DB lifecycle
├── controllers/    Health, auth, and current-user HTTP request handlers
├── middleware/     Security headers, auth, rate limiting, 404, error handling
├── repositories/   Reserved for future data-access modules
├── routes/         Express routers mounted under /api and /api/v1
├── services/       Database health, password hashing, JWT, and user/auth logic
├── types/          Shared API types and Express request augmentation
├── utils/          ApiError, response helpers, async wrapper, safe logging
├── validators/     Dependency-free request validation, including auth rules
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
| `JWT_SECRET`                                | Production: yes | Access-token signing secret; at least 32 chars and different from the refresh secret. Ephemeral in development/test.        |
| `JWT_REFRESH_SECRET`                        | Production: yes | Refresh-token signing secret; at least 32 chars and different from the access secret. Ephemeral in development/test.        |
| `JWT_ACCESS_EXPIRES_IN`                     | No              | `jsonwebtoken` duration for access tokens; defaults to `15m`.                                                               |
| `JWT_REFRESH_EXPIRES_IN`                    | No              | `jsonwebtoken` duration for refresh tokens and DB session expiry; defaults to `7d`.                                         |
| `GITHUB_CLIENT_ID` / `GITHUB_CLIENT_SECRET` | No              | Reserved for future OAuth.                                                                                                  |
| `VERCEL_CLIENT_ID` / `VERCEL_CLIENT_SECRET` | No              | Reserved for future Vercel integration.                                                                                     |

No credentials are hardcoded and secrets are never printed by startup logs.

## Database schema overview

| Model                    | Purpose                                          | Key relationships                                                      |
| ------------------------ | ------------------------------------------------ | ---------------------------------------------------------------------- |
| `User`                   | Account identity, bcrypt hash, token version     | Has connected accounts, projects, alerts, sessions, and one preference |
| `RefreshSession`         | Hashed, rotating refresh-token session           | Belongs to `User`; unique token hash, expiry, and revocation timestamp |
| `ConnectedAccount`       | Future GitHub/Vercel OAuth links                 | Belongs to `User`; unique provider/account and user/provider pairs     |
| `Project`                | Deployed repository/project                      | Belongs to `User`; has deployments, monitored websites, alerts         |
| `Deployment`             | One deployment attempt                           | Belongs to `Project`; has build logs and alerts                        |
| `BuildLog`               | Individual log line                              | Belongs to `Deployment`                                                |
| `MonitoredWebsite`       | Website uptime configuration and current summary | Belongs to `Project`; has checks and incidents                         |
| `MonitoringCheck`        | One uptime/latency sample                        | Belongs to `MonitoredWebsite`                                          |
| `Incident`               | Uptime incident window                           | Belongs to `MonitoredWebsite`; may be referenced by alerts             |
| `Alert`                  | User-scoped alert with optional entity links     | Belongs to `User`; optional links to project/deployment/incident       |
| `NotificationPreference` | One preference row per user                      | Belongs uniquely to `User`                                             |

Enums: `DeploymentStatus`, `DeploymentEnvironment`, `DeploymentTrigger`, `ProjectProvider`, `ConnectedAccountProvider`, `BuildLogLevel`, `MonitoringStatus`, `IncidentStatus`, `AlertCategory`, and `AlertSeverity`.

Cascade behavior:

- Deleting a `User` cascades to connected accounts, projects, alerts, notification preferences, and refresh sessions.
- Deleting a `Project` cascades to deployments and monitored websites, then their logs/checks/incidents.
- Deleting a `Deployment` or `Incident` sets optional alert links to `null` instead of deleting alert history.

`User.passwordHash` is nullable only for legacy rows created before authentication; newly registered users always receive a salted bcrypt hash. `RefreshSession.tokenHash` is a SHA-256 fingerprint of a signed refresh JWT; raw refresh tokens are never stored. `User.tokenVersion` increments on password change or logout-all so previously issued access tokens stop working. `ConnectedAccount.accessToken` and `refreshToken` are still placeholders; production OAuth must encrypt them at rest. No API exposes hashes, token versions, or session records.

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

| Method   | Endpoint                                  | Auth | Description                                                                                                             |
| -------- | ----------------------------------------- | ---- | ----------------------------------------------------------------------------------------------------------------------- |
| `GET`    | `/api/health`                             | No   | Legacy health endpoint used by mobile diagnostics. Includes top-level `database` for compatibility.                     |
| `GET`    | `/api/v1/health`                          | No   | Versioned health endpoint using the standard response envelope.                                                         |
| `POST`   | `/api/v1/auth/register`                   | No   | Create an account and receive an access/refresh token pair.                                                             |
| `POST`   | `/api/v1/auth/login`                      | No   | Verify credentials and receive an access/refresh token pair.                                                            |
| `POST`   | `/api/v1/auth/refresh`                    | No   | Rotate a valid refresh token into a new token pair; the old token is revoked.                                           |
| `POST`   | `/api/v1/auth/logout`                     | No   | Revoke the refresh session represented by the supplied refresh token.                                                   |
| `POST`   | `/api/v1/auth/logout-all`                 | Yes  | Revoke all refresh sessions and increment the user's token version.                                                     |
| `GET`    | `/api/v1/users/me`                        | Yes  | Return the current user's safe public profile.                                                                          |
| `PATCH`  | `/api/v1/users/me`                        | Yes  | Update `name` and/or `avatarUrl`. Email, password hash, and token version cannot be changed here.                       |
| `PATCH`  | `/api/v1/users/me/password`               | Yes  | Verify current password, set a new bcrypt hash, revoke sessions, and return a fresh token pair.                         |
| `POST`   | `/api/v1/projects`                        | Yes  | Create a user-owned project. `userId` is rejected; duplicate repository/domain values return `409 CONFLICT`.            |
| `GET`    | `/api/v1/projects`                        | Yes  | List projects with `page`, `limit`, `search`, `status`, `provider`, and `sortOrder`; includes pagination/status counts. |
| `GET`    | `/api/v1/projects/:projectId`             | Yes  | Return one owned project with deployment counts, latest deployment, and monitoring summary.                             |
| `PATCH`  | `/api/v1/projects/:projectId`             | Yes  | Update supported project fields. Ownership fields and `provider` are rejected.                                          |
| `DELETE` | `/api/v1/projects/:projectId`             | Yes  | Delete an owned project; related deployments, logs, monitors, checks, and incidents cascade or are unlinked.            |
| `GET`    | `/api/v1/projects/:projectId/deployments` | Yes  | Paginated deployment history for one owned project.                                                                     |
| `POST`   | `/api/v1/projects/:projectId/deployments` | Yes  | **Internal/future-provider only:** create a database deployment record. No provider deployment is triggered.            |
| `GET`    | `/api/v1/deployments`                     | Yes  | Paginated, filterable deployment list (`search`, `status`, `environment`, `projectId`, sorting).                        |
| `GET`    | `/api/v1/deployments/:deploymentId`       | Yes  | Return one owned deployment with metadata and stored build-log count.                                                   |
| `GET`    | `/api/v1/deployments/:deploymentId/logs`  | Yes  | Paginated build-log entries for one owned deployment.                                                                   |
| `POST`   | `/api/v1/deployments/:deploymentId/logs`  | Yes  | **Internal/future-provider only:** ingest build-log entries. It does not call Vercel or any deployment provider.        |

Both health endpoints return HTTP 200 with `database: "connected"` or `"unavailable"`. A database outage is reported in the response and logs; it does not crash the server.

Authentication endpoints use `Authorization: Bearer <accessToken>` for protected routes. Refresh uses a JSON body `{ "refreshToken": "..." }`. All successes use the standard envelope with `data`; failures use safe codes such as `INVALID_CREDENTIALS`, `INVALID_TOKEN`, `TOKEN_EXPIRED`, `REFRESH_SESSION_INVALID`, and `RATE_LIMITED`.

### Project and deployment resources

- All project and deployment endpoints require a valid access token and are scoped to the authenticated user. `userId`, `id`, timestamps, and other ownership/internal fields are rejected in request bodies.
- List responses use `{ projects | deployments | logs, pagination }`; pagination metadata is `{ page, limit, total, totalPages }`.
- Supported deployment statuses are `ready`, `building`, `failed`, `queued`, and `cancelled`. Environments are `production`, `preview`, and `staging`; triggers are `git_push`, `manual`, `rollback`, and `hook`. Build-log levels are `INFO`, `WARN`, and `ERROR`.
- `DELETE /api/v1/projects/:projectId` cascades to deployments, build logs, monitored websites, monitoring checks, and incidents. Related alerts remain but their `projectId`/`deploymentId` links are set to `null`.
- `POST /api/v1/projects/:projectId/deployments` and `POST /api/v1/deployments/:deploymentId/logs` are authenticated database-ingestion endpoints reserved for an authorized internal service or future provider integration. They **do not trigger Vercel deployments**, accept provider callbacks, or make outbound provider API calls.

## Security foundations

- Explicit CORS allow-list; no production wildcard.
- Helmet-compatible baseline security headers without adding a dependency.
- `X-Powered-By` disabled.
- JSON and URL-encoded body size limited to `1mb`.
- Centralized 404 and error responses.
- Safe logging that redacts common secret patterns; passwords, tokens, and authorization headers are never logged.
- Dependency-free validation for registration, login, refresh, profile updates, and password changes.
- bcrypt with 12 salt rounds; a dummy hash keeps missing-user login timing closer to real-user login.
- Separate HS256 secrets for access and refresh tokens, with issuer/audience claims and `jti` rotation.
- Refresh tokens are signed, stored only as SHA-256 hashes, rotated on use, and revocable via `revokedAt`.
- Access tokens carry a token version; password changes and logout-all invalidate older access tokens.
- In-memory per-IP rate limiting (30 requests / 15 minutes) on every auth route.
- Production startup fails if JWT secrets are missing, shorter than 32 characters, or identical.

The rate limiter is process-local by design. A horizontally scaled deployment should replace it with a shared store such as Redis.

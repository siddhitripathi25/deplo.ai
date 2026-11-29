# deplo.ai API

Express + TypeScript backend for deplo.ai. The API provides the persistent data model, versioned routing, health diagnostics, email/password authentication with rotating refresh sessions, project/deployment CRUD and history, database-backed website monitoring, in-app alerts, and notification preferences. It does **not** add provider OAuth, provider deployment triggering, automatic uptime polling, webhook listeners, or push-notification delivery.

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
| `MONITORING_INGEST_SECRET`                  | No              | Shared secret for the internal check recorder. Must be at least 16 chars; the route returns `404` when unset or too short.  |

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

| Method   | Endpoint                                           | Auth         | Description                                                                                                                           |
| -------- | -------------------------------------------------- | ------------ | ------------------------------------------------------------------------------------------------------------------------------------- |
| `GET`    | `/api/health`                                      | No           | Legacy health endpoint used by mobile diagnostics. Includes top-level `database` for compatibility.                                   |
| `GET`    | `/api/v1/health`                                   | No           | Versioned health endpoint using the standard response envelope.                                                                       |
| `POST`   | `/api/v1/auth/register`                            | No           | Create an account and receive an access/refresh token pair.                                                                           |
| `POST`   | `/api/v1/auth/login`                               | No           | Verify credentials and receive an access/refresh token pair.                                                                          |
| `POST`   | `/api/v1/auth/refresh`                             | No           | Rotate a valid refresh token into a new token pair; the old token is revoked.                                                         |
| `POST`   | `/api/v1/auth/logout`                              | No           | Revoke the refresh session represented by the supplied refresh token.                                                                 |
| `POST`   | `/api/v1/auth/logout-all`                          | Yes          | Revoke all refresh sessions and increment the user's token version.                                                                   |
| `GET`    | `/api/v1/users/me`                                 | Yes          | Return the current user's safe public profile.                                                                                        |
| `PATCH`  | `/api/v1/users/me`                                 | Yes          | Update `name` and/or `avatarUrl`. Email, password hash, and token version cannot be changed here.                                     |
| `PATCH`  | `/api/v1/users/me/password`                        | Yes          | Verify current password, set a new bcrypt hash, revoke sessions, and return a fresh token pair.                                       |
| `POST`   | `/api/v1/projects`                                 | Yes          | Create a user-owned project. `userId` is rejected; duplicate repository/domain values return `409 CONFLICT`.                          |
| `GET`    | `/api/v1/projects`                                 | Yes          | List projects with `page`, `limit`, `search`, `status`, `provider`, and `sortOrder`; includes pagination/status counts.               |
| `GET`    | `/api/v1/projects/:projectId`                      | Yes          | Return one owned project with deployment counts, latest deployment, and monitoring summary.                                           |
| `PATCH`  | `/api/v1/projects/:projectId`                      | Yes          | Update supported project fields. Ownership fields and `provider` are rejected.                                                        |
| `DELETE` | `/api/v1/projects/:projectId`                      | Yes          | Delete an owned project; related deployments, logs, monitors, checks, and incidents cascade or are unlinked.                          |
| `GET`    | `/api/v1/projects/:projectId/deployments`          | Yes          | Paginated deployment history for one owned project.                                                                                   |
| `POST`   | `/api/v1/projects/:projectId/deployments`          | Yes          | **Internal/future-provider only:** create a database deployment record. No provider deployment is triggered.                          |
| `GET`    | `/api/v1/deployments`                              | Yes          | Paginated, filterable deployment list (`search`, `status`, `environment`, `projectId`, sorting).                                      |
| `GET`    | `/api/v1/deployments/:deploymentId`                | Yes          | Return one owned deployment with metadata and stored build-log count.                                                                 |
| `GET`    | `/api/v1/deployments/:deploymentId/logs`           | Yes          | Paginated build-log entries for one owned deployment.                                                                                 |
| `POST`   | `/api/v1/deployments/:deploymentId/logs`           | Yes          | **Internal/future-provider only:** ingest build-log entries. It does not call Vercel or any deployment provider.                      |
| `POST`   | `/api/v1/projects/:projectId/monitoring`           | Yes          | Register a monitored website for an owned project. New sites start `unknown` with no checks.                                          |
| `GET`    | `/api/v1/monitoring/websites`                      | Yes          | Paginated, filterable website list (`page`, `limit`, `search`, `status`, `isEnabled`, `projectId`, `sortOrder`).                      |
| `GET`    | `/api/v1/monitoring/websites/:websiteId`           | Yes          | Return one owned website with the latest stored check and incident count.                                                             |
| `PATCH`  | `/api/v1/monitoring/websites/:websiteId`           | Yes          | Update `url`, `displayName`, `isEnabled`, and/or `checkIntervalSeconds`. Ownership fields are rejected.                               |
| `DELETE` | `/api/v1/monitoring/websites/:websiteId`           | Yes          | Delete an owned website; its stored checks and incidents cascade.                                                                     |
| `GET`    | `/api/v1/monitoring/websites/:websiteId/checks`    | Yes          | Paginated stored checks (`status`, `from`, `to` filters).                                                                             |
| `GET`    | `/api/v1/monitoring/websites/:websiteId/incidents` | Yes          | Paginated incidents (`status` filter).                                                                                                |
| `POST`   | `/api/v1/monitoring/internal/checks`               | Yes + secret | **Internal only:** record a check result using header `x-ingest-secret`. Never exposes arbitrary result submission to ordinary users. |
| `GET`    | `/api/v1/alerts`                                   | Yes          | Paginated in-app alerts (`category`, `severity`, `isRead` filters); includes `unreadCount`.                                           |
| `GET`    | `/api/v1/alerts/unread-count`                      | Yes          | Return the authenticated user's unread alert count.                                                                                   |
| `PATCH`  | `/api/v1/alerts/:alertId/read`                     | Yes          | Mark one owned alert read and return the refreshed unread count.                                                                      |
| `PATCH`  | `/api/v1/alerts/read-all`                          | Yes          | Mark all owned alerts read in one transaction.                                                                                        |
| `GET`    | `/api/v1/notification-preferences`                 | Yes          | Return the user's preference row, creating defaults on first access.                                                                  |
| `PATCH`  | `/api/v1/notification-preferences`                 | Yes          | Update any supported boolean preference. User IDs are rejected.                                                                       |

Both health endpoints return HTTP 200 with `database: "connected"` or `"unavailable"`. A database outage is reported in the response and logs; it does not crash the server.

Authentication endpoints use `Authorization: Bearer <accessToken>` for protected routes. Refresh uses a JSON body `{ "refreshToken": "..." }`. All successes use the standard envelope with `data`; failures use safe codes such as `INVALID_CREDENTIALS`, `INVALID_TOKEN`, `TOKEN_EXPIRED`, `REFRESH_SESSION_INVALID`, and `RATE_LIMITED`.

### Project and deployment resources

- All project and deployment endpoints require a valid access token and are scoped to the authenticated user. `userId`, `id`, timestamps, and other ownership/internal fields are rejected in request bodies.
- List responses use `{ projects | deployments | logs, pagination }`; pagination metadata is `{ page, limit, total, totalPages }`.
- Supported deployment statuses are `ready`, `building`, `failed`, `queued`, and `cancelled`. Environments are `production`, `preview`, and `staging`; triggers are `git_push`, `manual`, `rollback`, and `hook`. Build-log levels are `INFO`, `WARN`, and `ERROR`.
- `DELETE /api/v1/projects/:projectId` cascades to deployments, build logs, monitored websites, monitoring checks, and incidents. Related alerts remain but their `projectId`/`deploymentId` links are set to `null`.
- `POST /api/v1/projects/:projectId/deployments` and `POST /api/v1/deployments/:deploymentId/logs` are authenticated database-ingestion endpoints reserved for an authorized internal service or future provider integration. They **do not trigger Vercel deployments**, accept provider callbacks, or make outbound provider API calls.

### Monitoring, incidents, alerts, and preferences

Part 7/8 resources are database-backed and user-scoped. Every endpoint requires `Authorization: Bearer <accessToken>`; ownership is resolved from the token, never from a request body. `userId`, `projectId` (on updates), IDs, timestamps, and computed fields are rejected by validators. URL values must be valid `http`/`https` addresses, `checkIntervalSeconds` must be 30–86400, and list endpoints are paginated (`page` ≥ 1, `limit` ≤ 100).

Register a website (the response uses the standard envelope; `data` is shown below):

```bash
curl -X POST http://localhost:5001/api/v1/projects/PROJECT_ID/monitoring \
  -H "Authorization: Bearer ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"url":"https://example.com","displayName":"Example","checkIntervalSeconds":300}'
```

```json
{
  "id": "WEBSITE_ID",
  "projectId": "PROJECT_ID",
  "projectName": "Example Project",
  "url": "https://example.com/",
  "displayName": "Example",
  "status": "unknown",
  "isEnabled": true,
  "checkIntervalSeconds": 300,
  "totalChecks": 0,
  "upChecks": 0,
  "downChecks": 0,
  "uptimePercentage": null,
  "averageResponseTimeMs": null,
  "lastCheckedAt": null,
  "latestCheck": null,
  "openIncidentCount": 0,
  "createdAt": "2026-11-29T00:00:00.000Z",
  "updatedAt": "2026-11-29T00:00:00.000Z"
}
```

A newly registered website is `unknown` with `latestCheck: null`. It is **not** reported as UP. Uptime and response-time averages are `null` until real checks are recorded. The mobile client displays `—`, `No data`, or `No monitoring data yet.` for these cases.

Checks and incidents are written only by the internal recorder. Ordinary users cannot submit arbitrary check results. Configure `MONITORING_INGEST_SECRET` (at least 16 characters) and send it in `x-ingest-secret`; when the secret is missing or too short the route is hidden with `404 NOT_FOUND`.

```bash
curl -X POST http://localhost:5001/api/v1/monitoring/internal/checks \
  -H "Authorization: Bearer INTERNAL_ACCESS_TOKEN" \
  -H "x-ingest-secret: YOUR_LONG_SHARED_SECRET" \
  -H "Content-Type: application/json" \
  -d '{"websiteId":"WEBSITE_ID","status":"down","statusCode":503,"responseTimeMs":1200,"errorMessage":"service unavailable"}'
```

The recorder runs in a Prisma transaction: it stores the check, updates `MonitoredWebsite.status` and `lastCheckedAt`, and manages incidents.

- A `down` result opens one `open` incident when none exists. Additional failures update the existing incident's reason instead of creating duplicates.
- An `up` result resolves every open incident, sets `resolvedAt`, and stores `durationSeconds`.
- `website_down` and `website_recovered` alerts are generated after commit only when the website is enabled and the owner's preferences allow that category. Equivalent alerts are deduplicated within 15 minutes by user, category, title, project, deployment, and incident.
- Missing optional relations are handled safely: alerts can exist without a project, deployment, or incident link.

Read history with `GET /api/v1/monitoring/websites/:websiteId/checks?page=1&limit=20` and `GET /api/v1/monitoring/websites/:websiteId/incidents?page=1&limit=10`. Checks are returned newest-first; incidents are ordered by `startedAt` descending. `GET /api/v1/monitoring/websites` supports `status` (`up`, `operational`, `degraded`, `down`, `unknown`), `isEnabled`, `search`, `projectId`, and `sortOrder`.

Alerts and preferences example:

```bash
curl http://localhost:5001/api/v1/alerts?category=website_down\&isRead=false\&page=1\&limit=10 \
  -H "Authorization: Bearer ACCESS_TOKEN"

curl -X PATCH http://localhost:5001/api/v1/notification-preferences \
  -H "Authorization: Bearer ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"websiteDown":false}'
```

`GET /api/v1/alerts` returns `{ alerts, pagination, unreadCount }`; categories include `deployment_success`, `deployment_failure`, `website_down`, and `website_recovered` (legacy `deployments` and `monitoring` values are also accepted). `PATCH /api/v1/alerts/:alertId/read` and `PATCH /api/v1/alerts/read-all` return the refreshed `unreadCount`. Preferences are `{ userId, pushEnabled, deploymentSuccess, deploymentFailure, websiteDown, websiteRecovered, createdAt, updatedAt }`; `GET` creates the default row on first access.

**Limitations:** there is no scheduler, health-check worker, provider webhook listener, or outbound monitoring request in this phase. `x-ingest-secret` protects the ingestion route, but it is a shared secret, not per-user authorization. `pushEnabled` is the master switch for **in-app alert generation only**; no device token is registered and no APNs/FCM/push provider is contacted. Deployment success/failure alerts are emitted from the authenticated internal deployment-record ingestion flow, not from Vercel events.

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

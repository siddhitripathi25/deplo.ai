# deplo.ai Mobile — apps/mobile

A React Native + Expo mobile application for the deplo.ai developer control center.

## Tech Stack

- **React Native 0.88** / **React 19**
- **Expo SDK 58**
- **Expo Router 5** (file-based navigation)
- **TypeScript 6** (strict mode)
- **ESLint + Prettier**

## Getting Started

```bash
# From this directory (apps/mobile)
npm install

# Start the Expo development server
npm start

# Or open directly on a platform:
npm run ios       # iOS simulator
npm run android   # Android emulator
npm run web       # Browser
```

## Screens and Navigation

The root route redirects signed-in users to the bottom-tab experience and
unauthenticated users to `/login`. The Phase 1 diagnostics screen remains
public at `/welcome` and can be opened from the Profile or auth screens.

| Route                | Purpose                                                        |
| -------------------- | -------------------------------------------------------------- |
| `/(tabs)`            | Home dashboard with real project/deployment API metrics        |
| `/(tabs)/projects`   | API-backed project directory with search, filters, and paging  |
| `/(tabs)/monitoring` | API-backed website list and derived status summary             |
| `/(tabs)/alerts`     | API-backed alert feed with filters, paging, and mark-read      |
| `/(tabs)/profile`    | Authenticated profile, appearance, notifications, and app info |
| `/login`             | Email/password sign-in                                         |
| `/register`          | New account registration                                       |
| `/change-password`   | Password change with token rotation                            |
| `/deployments`       | API-backed deployment history with search, filters, and paging |
| `/deployment/[id]`   | API-backed deployment detail, timeline, metadata, and logs     |
| `/project/[id]`      | API-backed project detail, history, and delete confirmation    |
| `/monitoring/[id]`   | API-backed detail, check history, incidents, and config edits  |
| `/welcome`           | Phase 1 API health/diagnostics screen                          |
| `+not-found`         | Themed fallback for unmatched deep links/routes                |
| `loading`            | Themed route-level loading fallback                            |

## Profile, Settings, and Authentication

The Profile screen loads the current user from `GET /api/v1/users/me` and
provides:

- Real identity card (name, email, initials, and member-since date).
- Working **dark/light appearance toggle** that updates every themed screen.
- API-backed notification preference toggles with loading/save/error states.
  `pushEnabled` is the master switch for in-app alerts; no push delivery exists.
- Placeholder GitHub and Vercel connection cards.
- A real account details dialog, password-change shortcut, and
  log-out-everywhere action.
- App/version information and the preserved `/welcome` diagnostics shortcut.
- Logout that revokes the refresh session and clears stored tokens.

Reusable settings UI lives in `components/profile/`:

- `ProfileHeaderCard`
- `SettingsSection`
- `SettingsRow`
- `ToggleRow`
- `ConnectedAccountCard`

## Limitations

This phase intentionally adds no OAuth, push delivery, provider deployment
triggering, or uptime workers:

- **Theme mode** remains in memory and resets when the app process restarts.
- **Monitoring is read-only plus config updates.** The app never performs an
  HTTP health check of a monitored website and never calls the internal
  ingestion endpoint. New websites show `unknown` / `No monitoring data yet.`
  until a real check is stored.
- **Alerts are in-app records only.** Read/unread state and the unread count
  come from the API; `pushEnabled` controls alert generation, not push delivery.
- **Notification preferences** are loaded and saved through
  `/api/v1/notification-preferences`. No device token is registered and no
  APNs/FCM/push provider is contacted.
- **Connected accounts** are visual placeholders; pressing them shows an
  explanatory dialog and opens no browser or OAuth flow.
- **Provider deployment actions** are not rendered. The mobile app never calls
  the internal deployment/log-ingestion endpoints and never triggers Vercel or
  any other provider.
- On web, auth tokens are memory-only and a reload requires signing in again
  because SecureStore is native-only.

## Shared State

`context/` contains app-wide providers mounted in `app/_layout.tsx`:

- `ThemeProvider` / `useAppTheme` — runtime palette selection and status bar.
- `AuthProvider` / `useAuth` — session state, SecureStore token access,
  single-flight refresh, protected navigation, and current-user profile.
- `AlertsProvider` / `useAlerts` — API-backed alerts, unread count for the tab
  badge and Home card, and mark-read operations.
- `PreferencesProvider` / `usePreferences` — API-backed notification flags.

`hooks/useThemedStyles.ts` creates memoized styles from the active palette, so
components stay consistent across dark and light mode.

## Token Storage

`services/secureTokenStorage.ts` writes access and refresh tokens to Expo
SecureStore on Android/iOS. Nothing is written to AsyncStorage, localStorage,
or `EXPO_PUBLIC_*` env values. On web, SecureStore is unavailable, so tokens
remain only in module memory for the current app session. `AuthProvider` is
the only consumer: it restores the session, refreshes on a centralized 401
retry, coalesces concurrent refreshes, and clears tokens on logout.

## Data Sources

Project, deployment, monitoring, alert, and preference screens use the matching
services in `services/`. Every call goes through `useAuth().requestWithAuth`, so
the access token is attached centrally and a 401 triggers one coordinated
refresh/retry. Services unwrap the standard API envelope and convert DTOs into
the existing UI shapes. No projects, deployments, websites, checks, incidents,
or alerts are read from mock files by active screens.

Monitoring screens call `/api/v1/monitoring/websites`, the detail/check/incident
routes, and `PATCH` for configuration. They derive visible counts from returned
API records only; no uptime percentage or response time is invented. Alerts and
preferences call `/api/v1/alerts*` and `/api/v1/notification-preferences`. The
internal check-ingestion route is never called by the mobile app.

## States and Feedback

- **Loading:** route-level `app/loading.tsx` plus pull-to-refresh indicators and
  `LoadingState` for suspended/async UI work.
- **Empty:** `EmptyState` for filtered Projects, Monitoring, Alerts, deployment
  history, and missing detail sub-sections.
- **Error:** `ErrorState` for unavailable/deleted detail records and a root
  `ErrorBoundary`.
- **Not found:** `app/+not-found.tsx` for unmatched routes and deep links.

## Folder Structure

```
apps/mobile/
├── app/                     # Expo Router screens (file-based routes)
│   ├── (tabs)/              # Five bottom tabs + tab layout
│   ├── deployment/[id].tsx  # Deployment detail
│   ├── deployments/         # Global deployment history
│   ├── monitoring/[id].tsx  # Monitor detail
│   ├── project/[id].tsx     # Project detail
│   ├── _layout.tsx          # Root stack + providers + error boundary
│   ├── +not-found.tsx       # Unmatched route fallback
│   ├── loading.tsx          # Route-level loading fallback
│   ├── index.tsx            # Redirect to /(tabs)
│   └── welcome.tsx          # Phase 1 diagnostics
├── assets/                  # Static images
├── components/              # Reusable UI components
│   └── profile/             # Profile/settings building blocks
├── constants/theme.ts       # Design tokens + dark/light palettes
├── context/                 # Theme, alerts, preferences providers
├── data/                    # Mock data sources
├── hooks/                   # Shared React hooks
├── services/                # API service layer
├── types/                   # Shared TypeScript types
├── utils/                   # Helper functions
├── app.json                 # Expo configuration
├── tsconfig.json            # TypeScript configuration
├── eslint.config.js         # ESLint configuration
└── .prettierrc              # Prettier formatting rules
```

## Scripts

| Script              | Description                       |
| ------------------- | --------------------------------- |
| `npm start`         | Start Expo development server     |
| `npm run ios`       | Launch on iOS simulator           |
| `npm run android`   | Launch on Android emulator        |
| `npm run web`       | Launch in browser                 |
| `npm run lint`      | Run ESLint                        |
| `npm run lint:fix`  | Auto-fix ESLint issues            |
| `npm run format`    | Format all files with Prettier    |
| `npm run typecheck` | Check TypeScript without building |

Run `npm run typecheck` and `npm run lint` before considering a change complete.

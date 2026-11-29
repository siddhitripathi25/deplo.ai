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
| `/(tabs)/monitoring` | Website uptime, latency, and incident monitoring               |
| `/(tabs)/alerts`     | Shared unread alert feed with category filters                 |
| `/(tabs)/profile`    | Authenticated profile, appearance, notifications, and app info |
| `/login`             | Email/password sign-in                                         |
| `/register`          | New account registration                                       |
| `/change-password`   | Password change with token rotation                            |
| `/deployments`       | API-backed deployment history with search, filters, and paging |
| `/deployment/[id]`   | API-backed deployment detail, timeline, metadata, and logs     |
| `/project/[id]`      | API-backed project detail, history, and delete confirmation    |
| `/monitoring/[id]`   | Monitor detail, response chart, uptime timeline, and incidents |
| `/welcome`           | Phase 1 API health/diagnostics screen                          |
| `+not-found`         | Themed fallback for unmatched deep links/routes                |
| `loading`            | Themed route-level loading fallback                            |

## Profile, Settings, and Authentication

The Profile screen loads the current user from `GET /api/v1/users/me` and
provides:

- Real identity card (name, email, initials, and member-since date).
- Working **dark/light appearance toggle** that updates every themed screen.
- Local notification preference toggles with a master switch and disabled
  sub-switches when notifications are off.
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

## Local-State Limitations

This phase intentionally does **not** add OAuth, push notifications, provider
deployment triggering, or live uptime workers:

- **Theme mode** is in memory and resets when the app process restarts.
- **Notification preferences** are in-memory/session-only. No persistence
  library is installed and no push service is registered.
- **Alert read/unread state** is shared through `AlertsContext` for the current
  session only. It never mutates the imported mock data.
- **Connected accounts** are visual placeholders; pressing them shows an
  explanatory dialog and opens no browser or OAuth flow.
- **Dashboard projects, deployments, project detail, deployment history, and
  build logs** come from authenticated APIs. Monitoring and alerts screens
  still use mock data; their APIs are outside this phase.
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
- `AlertsProvider` / `useAlerts` — live unread count for the tab badge, header
  dot, and Alerts screen.
- `PreferencesProvider` / `usePreferences` — local notification flags.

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

Project and deployment screens use `services/projectService.ts` and
`services/deploymentService.ts`. Every call goes through `useAuth().requestWithAuth`,
so the access token is attached centrally and a 401 triggers one coordinated
refresh/retry. The services unwrap the standard API envelope and convert API
DTOs into the existing `Project` and `Deployment` UI shapes; no project or
deployment records are imported from mock files.

Monitoring and alert screens still use their existing mock modules. Their data
is internally consistent, but no live uptime checks are performed and no
monitoring/alerts API is called in this phase.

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

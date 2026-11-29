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

The app opens on the bottom-tab experience at `/`. The Phase 1 diagnostics
screen remains available at `/welcome` and can be opened from the Profile tab.

| Route                 | Purpose                                                        |
| --------------------- | -------------------------------------------------------------- |
| `/(tabs)`             | Home dashboard with derived metrics and recent deployments      |
| `/(tabs)/projects`    | Searchable/filterable project directory                        |
| `/(tabs)/monitoring`  | Website uptime, latency, and incident monitoring                |
| `/(tabs)/alerts`      | Shared unread alert feed with category filters                  |
| `/(tabs)/profile`     | Local profile, appearance, notifications, and app info          |
| `/deployments`        | Global deployment history                                      |
| `/deployment/[id]`    | Deployment detail, timeline, metadata, and build logs           |
| `/project/[id]`       | Project detail and per-project deployment history               |
| `/monitoring/[id]`    | Monitor detail, response chart, uptime timeline, and incidents  |
| `/welcome`            | Phase 1 API health/diagnostics screen                           |
| `+not-found`          | Themed fallback for unmatched deep links/routes            |
| `loading`             | Themed route-level loading fallback                        |

## Phase 2 Profile and Settings

The Profile screen is a polished local preview. It provides:

- Placeholder identity card (name, email, plan, role, member since, location).
- Working **dark/light appearance toggle** that updates every themed screen.
- Local notification preference toggles with a master switch and disabled
  sub-switches when notifications are off.
- Placeholder GitHub and Vercel connection cards.
- Placeholder account, billing, and security rows.
- App/version information and the preserved `/welcome` diagnostics shortcut.
- A logout confirmation dialog that explicitly does **not** clear any session.

Reusable settings UI lives in `components/profile/`:

- `ProfileHeaderCard`
- `SettingsSection`
- `SettingsRow`
- `ToggleRow`
- `ConnectedAccountCard`

## Local-State Limitations

This phase intentionally does **not** add authentication, OAuth, push
notifications, persistence, or backend writes:

- **Theme mode** is in memory and resets when the app process restarts.
- **Notification preferences** are in-memory/session-only. No persistence
  library is installed and no push service is registered.
- **Alert read/unread state** is shared through `AlertsContext` for the current
  session only. It never mutates the imported mock data.
- **Connected accounts** are visual placeholders; pressing them shows an
  explanatory dialog and opens no browser or OAuth flow.
- **Logout** is a confirmation dialog only; no account state is changed.

## Shared State

`context/` contains app-wide providers mounted in `app/_layout.tsx`:

- `ThemeProvider` / `useAppTheme` — runtime palette selection and status bar.
- `AlertsProvider` / `useAlerts` — live unread count for the tab badge, header
  dot, and Alerts screen.
- `PreferencesProvider` / `usePreferences` — local notification flags.

`hooks/useThemedStyles.ts` creates memoized styles from the active palette, so
components stay consistent across dark and light mode.

## Mock Data Consistency

Dashboard and monitoring summaries are derived from the same mock sources used
by the individual screens:

- `mockDashboardMetrics` derives project/deployment/site counts from
  `mockProjects`, `mockDeployments`, and `mockMonitoringSummary`.
- `mockMonitoringSummary` derives status counts, uptime, and average latency
  from `mockWebsites` (excluding failed zero-ms samples from the average).
- Alert deployment/monitor references all point to real records.
- Project uptime/domain values match their monitor records.
- Active deployment counts match in-flight (`building`/`queued`) records, and
  per-monitor averages are derived from response histories.

All data remains mock; no live uptime checks are performed.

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

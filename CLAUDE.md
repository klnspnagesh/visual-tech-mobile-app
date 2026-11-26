# CLAUDE.md

Guidance for Claude Code in visual-tech-mobile-app.

## What this is

Visual Tech Mobile (VTM): the React Native 0.81 / React 19 technician app, Android id `com.vtmapp`,
iOS project `ios/VTMAPP.xcodeproj`. Offline-first: work orders are synced into a local SQLite DB and
pushed back later. It talks to two backends, `visual-tech-api` and `visual-tech-middleware`.
Branches: work lands on `Feature`; a push to `Release` runs `increment-version.yml`, which bumps
`VERSION` in `.env`, pushes it to `Release` and `Feature`, and tags. `main` also exists.
The README is the stock RN template.

## Commands

```bash
npm install              # postinstall runs patch-package (patches/ must apply cleanly)
npm start                # Metro
npm run android          # react-native run-android
npm run ios              # needs: bundle install && cd ios && bundle exec pod install
npm test                 # jest (__tests__/)
npm run lint             # eslint .
npm run release          # cd android && gradlew assembleRelease (Windows-style; use ./gradlew on macOS/Linux)
```

- Node `>=20` (`engines`); CI builds with Node 22. Android builds only `arm64-v8a`.
- APK/AAB builds are manual GitHub workflows (`build-android-apk.yml`, `build-android-aab.yml`) that
  take the branch as an input.
- Jest coverage is small: 6 files in `__tests__/` (theme tokens, scaling, responsive, workflow footer,
  dataplate analyzer, App). UI is covered by Appium in `visual-tech-appium`.

## Layout

| Path | Owns |
|---|---|
| `index.js` | Entry: polyfills, `installScaling` (must run before anything renders), providers, background reconcilers |
| `App.tsx` | Root providers, environment init, session restore (the only `.tsx`; `src/` is all `.js`/`.jsx`) |
| `src/navigation/` | Stack, bottom tabs, top tabs (`Navigation.js`, `BottomtabsNavigation.js`, ...) |
| `src/screens/<area>/` | Screens: workorder, workorderdetails, workflow, equipment, customer, Parts, warranty, login, ... |
| `src/components/{atoms,molecules,organisms}/` | Shared UI |
| `src/services/` | HTTP services; `ApiClient.js` builds `ninePackApi` and the middleware client |
| `src/sqlDatabase/` | SQLite schema and local DB access (`SqliteMainDb.js`, `DbWriteQueue.js`, `LocalDbComponents/`) |
| `src/store/` | zustand stores (`globalStore.js` holds session, login, role permissions and subscribed packages); read `src/store/README.md` first |
| `src/theme/` | Design tokens and the text/icon scaling system; read `src/theme/README.md` first |
| `src/config/Environment.js` | dev / staging / production backend URLs |
| `src/utils/AutomationTestId.js` | All `testID` constants |
| `android/app/src/main/java/com/vtmapp/` | Native Kotlin modules (dataplate OCR, edge detection, PDF thumbnails, share overlay) |
| `patches/` | patch-package patches for react-native, screens, paper, blob-util, fs, vision-camera, ... |

## Architecture facts worth knowing before editing

- **Environment is switched at runtime**, not at build time: `APP_MODE` in AsyncStorage selects
  `dev`/`staging`/`production` in `src/config/Environment.js` (default `production`), via
  `EnvSwitchModal.js`. Always read URLs through `Environment.ninePackUrl` / `.middleWareUrl`.
- **`@env` comes from `.env` via react-native-dotenv with `allowUndefined: false`**: importing a
  name that is not in `.env` fails the bundle. Restart Metro with `--reset-cache` after editing `.env`.
- **Login credentials are AES-encrypted with `secretAuthKey`** (`src/services/AuthService.js`); it
  must match the key the API decrypts with.
- **Role permissions**: `useRolePermission('a.b.leaf')` / `getRolePermission` in
  `src/utils/rolePermissions.js`, backed by `useRolePermissionsStore`. Always address a leaf flag
  (a group path is truthy just because it exists), and gate layout on `useRolePermissionsReady()` so
  the pre-load state isn't shown as "everything denied". `hasPermission` elsewhere means OS permissions.
- **`testID` contract with `visual-tech-appium`**: ids come from the constants in
  `src/utils/AutomationTestId.js`, and are usually paired with an `accessibilityLabel` of the same value.
  Renaming one breaks Appium tests. Add new ids there, not inline strings.
- **Text and icon sizes scale with a user setting**: `installScaling` swaps RN `Text`/`TextInput` for
  scaling wrappers. Use the tokens in `src/theme/tokens/`; see `src/theme/README.md`.
- **Subscribed packages (`packageAccess`) live only in `useSubscribedPackagesStore`** (MMKV-persisted), not in
  `AppContext`. Read with a selector, write only at login / PIN unlock / app-update refresh; see `src/store/README.md`.
- **Theme wrappers render the same element tree on every path**: a wrapper that returns a bare `<Base/>` on one
  path and a Provider-wrapped one on another remounts the whole navigator when the body colour changes. See
  "Body colour, app-wide" in `src/theme/README.md`.

## Large files (sample, don't read whole)

| File | Lines |
|---|---|
| `src/services/DbInteractor.js` | ~3,250 |
| `src/screens/equipment/EquipementUI.js` | ~3,200 |
| `src/screens/workorder/workorder/createWo/CreateWorkOrderUi.js` | ~3,100 |
| `src/sqlDatabase/LocalDbComponents/DbWoworkFlowRes.js` | ~2,600 |
| `src/screens/workflow/components/Steps/NumericTypeComponent.jsx` | ~2,300 |
| `src/services/AttachmentServices.js` | ~2,150 |

## Environment

`.env` is tracked and read by the bundle and CI. Names: `VERSION` (managed by `increment-version.yml`;
`visual-tech-api`'s release workflow compares it to the web version), `GENAI_MODEL`, `Test`,
`secretAuthKey`. Android release signing reads `MYAPP_UPLOAD_STORE_FILE`, `MYAPP_UPLOAD_KEY_ALIAS`,
`MYAPP_UPLOAD_STORE_PASSWORD` and `MYAPP_UPLOAD_KEY_PASSWORD` from `android/gradle.properties`.

## Never commit

- New secrets in `.env`, `src/config/Environment.js` or `android/gradle.properties`: all three are
  tracked and ship in every clone. Secrets are already committed in them; treat them as compromised
  and rotate rather than adding more.
- Upload keystores, new provisioning profiles or certificates (`ios/Certificates/` is already tracked).
- A hand-edited `VERSION`: the Release workflow owns it, and a mismatch with web fails the API release merge.

## Conventions

- New screens and components are `.js`/`.jsx` (no TypeScript in `src/`). Prettier config: `.prettierrc.js`.
- Library fixes go through `patch-package` (`npx patch-package <pkg>`), never by editing `node_modules`.

## Definition of done: dynamic, permission-gated, readable, automated

This holds across every 9 Pack repo and sits alongside this repo's own rules above. Where the two
conflict, the repo-specific rule wins. Every feature meets all four before it is done. Report a gap
as a bug; don't build around it.

1. **Nothing static.** No page, settings screen, option list, threshold, label or role name is
   hardcoded, and no organisation-level setting lives only in the browser (`localStorage` /
   `sessionStorage`). Organisation config is stored server-side and edited from the app's Settings.
   Per-user conveniences (a collapsed panel, a remembered tab) may stay in the browser.
2. **A permission per piece.** Every page, section, tab, action and field has its own permission key
   that roles grant or deny, with per-user overrides, editable from the role/permission settings. Never
   gate on a hardcoded role name or username, and **enforce the same key on the server/API**, not only
   in the UI. Settings may differ between products; the functionality must be the same.
3. **Readable in both themes.** Colours come from the design tokens, never hex literals or brand fill
   colours used as text; colours the app doesn't control (avatars, user-picked status/project colours)
   get a readable text colour computed from the background. Text stays legible and there are no stray
   white panels in light *and* dark mode — check with a contrast audit or a UI review, not by eye.
4. **Automated.** Ship end-to-end tests for the feature: Playwright for web surfaces, Appium for mobile
   surfaces. Cover the **denied** path as well as the allowed one. Every new interactive control gets a
   stable automation id (`itemid` on web, `testID` on mobile).

See the `9-pack-conventions` skill (9-pack-agents plugin) for the shared conventions behind these rules.

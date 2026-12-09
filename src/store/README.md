# State stores

App-wide state lives in zustand stores in this folder (`globalStore.js` and the
`*Store.js` files). Screens read state from these stores, not from SQLite and not
from React context.

## Rules for every store

- **One home per piece of state.** Keep it in one store. Don't copy it into React
  context or into a screen's `useState`.
- **Read it in a component with a selector**, and select only what the component
  uses. The component then re-renders only when that value changes.
  ```js
  const hasParts = useSubscribedPackagesStore(state => state.subscribedPackages?.hasVisualTechParts);
  ```
- **Read it outside React** (utils, services, socket handlers) with `getState()`:
  ```js
  const { subscribedPackages } = useSubscribedPackagesStore.getState();
  ```
- **State that must survive an app restart or a root remount** (Fast Refresh, a
  theme change) is persisted with zustand `persist`, on MMKV:
  - Tenant or user data that logout must clear: `persistStorage` from
    `appStorage.js` (`createJSONStorage(() => persistStorage)`).
  - State that must outlive logout (session flags, text size): `mmkvStorage` in
    `globalStore.js` (the `visual-tech-storage` instance).

  React context and `useState` are reset by any remount of the tree above them.
- **Other key/value data** goes through `appStorage` (`import appStorage from
  '../store/appStorage'`). It has AsyncStorage's API, runs on MMKV, and logout clears
  everything in it except `APP_MODE`. Don't import
  `@react-native-async-storage/async-storage` in new code: AsyncStorage is still
  installed only so the first launch after the update can copy its old data across.
  See `docs/app-storage-mmkv/README.md`.
- **Session state is cleared in `logout()`** (`useGlobalSessionStore`). If you add a
  store that holds tenant or user data, clear it in `logout()` too.

## Subscribed packages (`packageAccess`)

`useSubscribedPackagesStore` in `globalStore.js`, persisted to MMKV as
`subscribed-packages-storage`. It holds the tenant's package flags
(`hasVisualTechParts`, `hasVisualTechLabor`, `hasAI`, `hasSurvey`, ...) that show or
hide whole features: the Registry tab, the labour status strip, the WO list
filter, the AI assistant and the survey menu.

| Do | How |
|---|---|
| Read in a component | `useSubscribedPackagesStore(state => state.subscribedPackages?.hasVisualTechParts)` |
| Read outside React | `useSubscribedPackagesStore.getState().subscribedPackages` |
| Write | `useSubscribedPackagesStore.getState().setSubscribedPackages(res?.data?.packageAccess)` |
| Clear | `useSubscribedPackagesStore.getState().clearSubscribedPackages()` |

- **Only three places write it**, each one where the server returns `packageAccess`:
  login (`Login.js`), PIN unlock (`EnterPassCode.js`, from the Keychain copy via
  `await getFeatureFlags()`) and the app-update refresh (`App.tsx`). Don't write it
  from a screen.
- **A non-object payload stores `{}`**, so a failed or empty response never keeps the
  previous tenant's packages.
- **It is cleared** by `logout()`, `handleResetAppContext()` (environment switch) and
  the `createTable` rollback in `Login.js`. Clear it in any new sign-out or reset path.
- **Don't** put it back into `AppContext` (`UseAppContext()` now holds only
  `isInitialLogin`, `handleSetInitialLogin` and `handleResetAppContext`).
- **Don't** use `await getFeatureFlags()` in new code to read packages; the store is
  already loaded and synchronous.
- Tests: `__tests__/subscribed-packages-store-test.js`. Update it when the store's
  behaviour changes.

Why: packages used to live in `AppContext` state. A remount of the tree (a Fast
Refresh that errors, or the theme wrappers flipping shape) reset them to `{}`
while the zustand session stayed logged in, so the PIN screen was skipped and
nothing set them again. Registry and the labour strip disappeared until an app
restart.

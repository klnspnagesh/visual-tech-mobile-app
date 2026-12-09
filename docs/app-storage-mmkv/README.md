# App storage: AsyncStorage → MMKV

The app's small saved values (backend environment, login details, role permissions, theme
colours, note types, sync bookkeeping and a few caches) now live in
[MMKV](https://github.com/mrousavy/react-native-mmkv) instead of AsyncStorage. MMKV reads are
synchronous and don't cross the React Native bridge, so saved state is ready before the first
screen renders instead of a moment after it.

On the first launch after the update, everything already in AsyncStorage is copied into MMKV
once, so nobody loses their settings, their login or their pending sync bookkeeping.

---

## 1. Developer instructions

### 1.1 What is where

| File | Role |
|---|---|
| `src/store/appStorage.js` | The storage module. Default export `appStorage` has AsyncStorage's API (`getItem`, `setItem`, `removeItem`, `getAllKeys`, `multiRemove`, `clear`). `persistStorage` is for zustand `persist`. `clearAppStorageExceptMode()` is used by logout. |
| `src/store/globalStore.js` | `useLoginDetailsStore`, `useRolePermissionsStore`, `useNoteTypeList` now persist through `persistStorage`. |
| `src/store/themeColorStore.js` | `useThemeColorStore` now persists through `persistStorage`. |
| `src/sqlDatabase/LocalDbComponents/ClearAllData.js` | `clearAsyncStorageExceptMode()` (name kept) now calls `clearAppStorageExceptMode()`. |
| 17 other files | Only their import changed: `appStorage` instead of `AsyncStorage`. |
| `__tests__/app-storage-test.js` | The copy, launches after it, a failed copy, logout, synchronous store hydration. |
| `jest.setup.js` | The MMKV mock now keeps one store per instance id and has `getAllKeys` and `remove`. |

### 1.2 Two MMKV instances

| Instance id | Holds | Cleared on logout? |
|---|---|---|
| `app-storage` (new) | Everything that used to be in AsyncStorage | Yes, except `APP_MODE` |
| `visual-tech-storage` (existing) | Session flags (`app-auth-storage`), subscribed packages, text and icon size | No (unchanged) |

They are separate so logout can clear `app-storage` the way it cleared AsyncStorage, without
also resetting the user's text size.

### 1.3 How the first-launch copy works

1. At import, `appStorage.js` checks for the flag `__appStorage.migratedFromAsyncStorage` in
   `app-storage`.
2. **Flag set** (every launch after the first): storage is ready immediately. Reads are
   synchronous, and the zustand stores are filled when they are created.
3. **Flag not set** (first launch after the update): it reads every AsyncStorage key, writes each
   one to MMKV unless MMKV already has that key, then sets the flag. Until this finishes, every
   read and write waits, in the order it was made. The zustand stores fill a moment later, as
   they did with AsyncStorage.
4. **Copy fails** (AsyncStorage can't be read): this launch keeps using AsyncStorage for
   everything, and the copy is tried again on the next launch.

AsyncStorage's own data is **not** deleted after the copy, so rolling back to the previous build
still finds it. Logout clears both, so a previous user's data doesn't stay behind.

### 1.4 Rules for new code

- Use `appStorage` for key/value data: `import appStorage from '../store/appStorage'`.
- For a new persisted zustand store, use `createJSONStorage(() => persistStorage)` if logout
  should clear it, or `mmkvStorage` from `globalStore.js` if it must survive logout.
- **Don't import `@react-native-async-storage/async-storage`.** It stays installed only for the
  copy. Data written to it directly is never read.
- Values are stored as strings, as before. `JSON.stringify` objects yourself.

### 1.5 After pulling this change

No native step beyond the usual: `react-native-mmkv` was already installed. Restart Metro with
`npm start -- --reset-cache`.

### 1.6 Measuring the difference

Development builds log two lines to the Metro console:

```
[appStorage] copied 14 of 14 AsyncStorage keys to MMKV in 23 ms     (first launch after the update only)
[startup] saved state ready 2 ms after App loaded (storage: mmkv)
```

To compare with the previous build, run the old build and the new build on the same phone and
compare the `[startup]` line. The previous build doesn't print it, so to time it there, add the
same three lines from `App.tsx` (`APP_MODULE_LOADED_AT` and the `console.log` after
`waitForHydration`) to a local copy of that build. For a whole-app comparison, use the stopwatch
steps in section 3, step 5.

### 1.7 Removing AsyncStorage later

Once every phone has run a build with this change (at least one release later):

1. Delete `copyFromAsyncStorage` and the legacy clearing in `clearAppStorageExceptMode`.
2. `npm uninstall @react-native-async-storage/async-storage`, then `pod install`.
3. Remove its mock from `jest.setup.js`.

---

## 2. User manual section

**Faster start-up after updating the app**

This update changes where the app keeps its settings on your phone. The app opens a little
faster, and your company colours and permissions are ready as soon as the first screen appears.

You don't need to do anything:

- You stay logged in, and the app stays connected to the same server.
- Your colours, text size and settings are kept.
- Work you did offline and haven't synced yet is kept, and syncs as usual.

If you log out, your settings are cleared as before. Your text size is kept.

---

## 3. Playthrough (QA, with dummy data)

Run it on **one Android phone and one iPhone**, against the **staging** environment, with a test
technician account. Don't use a production login.

Dummy data used throughout:

| Item | Value |
|---|---|
| Customer | `Playthrough Demo Customer` |
| Work order description | `DUMMY – storage check` |
| Note | `Playthrough storage note (offline)` |
| Text size | two steps larger than the default |

### Step 1: Before the update (old build)

1. Install the current release build.
2. Switch the app to the **staging** environment (environment switch on the login screen).
3. Log in with the test technician and let the first sync finish.
4. In Settings, make the text size two steps larger.
5. Note the header and body colours the tenant uses, and that the bottom tabs you can see match
   the role (for example, File Room shown or hidden).
6. Open a work order, generate its summary PDF once (so its file name is cached).
7. Turn on **airplane mode**, create a work order for `Playthrough Demo Customer` with description
   `DUMMY – storage check`, and add the note `Playthrough storage note (offline)`.
8. Leave airplane mode **on**.

### Step 2: Update to the new build (still offline)

1. Install the new build **over** the old one. Don't uninstall first.
   - Android: `adb install -r app-release.apk`
   - iOS: install the TestFlight build over the existing app.
2. Open the app.

### Step 3: Check everything survived (offline)

1. You are **not** asked to log in again (only the PIN, if one is set).
2. The environment is still **staging**: the environment switch shows staging.
3. The tenant's colours show on the first screen, not the default colours.
4. The bottom tabs are the same as in Step 1.5.
5. The text size is still two steps larger.
6. `DUMMY – storage check` and its note are there.

### Step 4: Sync (online)

1. Turn off airplane mode and let the sync finish.
2. On the web app (staging), `DUMMY – storage check` and its note are there, once (not twice).
3. Open the work order from Step 1.6 and open its summary PDF again. It opens.

### Step 5: Speed check

On the same phone, with the old build first and then the new build, three tries each:

1. Close the app fully and open it. Time from the tap until the first screen (PIN or work order
   list) shows with the tenant's colours.
2. In a development build, read the `[startup] saved state ready … ms` line in the Metro console
   instead.

Expected: the new build is the same or faster. Slower on any try is a bug: report the phone model
and both times.

### Step 6: Logout

1. Log out.
2. The login screen shows the default colours, not the tenant's.
3. The environment is still **staging**.
4. The text size is still two steps larger.
5. Log in again. Colours, permissions and the work order list load as normal.

### Step 7: Fresh install

1. Uninstall, install the new build, switch to staging, log in.
2. The first sync completes and the work order list loads with the tenant's colours.

### Expected result

Every check above passes on both phones. If anything is missing after Step 2, **stop**, don't
uninstall, and report the phone model, OS version and which check failed.

> Release note: mobile builds take about **two days** to reach users, because Google Play and the
> App Store each have to approve them. Keep the previous build ready in case this one must be held
> back.

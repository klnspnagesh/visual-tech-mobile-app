# Page names on mobile

Sponsors and integrations can rename pages (for example **Work Orders** to **Jobs**). They do this on
the web, under **Sponsor › Page Names** or **Integration Setup › Pages & roles**. The mobile app now
shows those names in its page titles, tab labels and Create menu. The rules match the web
(`visual-tech-web` `src/common/utils/permission_terms.js`).

Mobile has no screen for editing names. It only displays them.

## Instructions

### Where the names come from

At login, when the passcode unlocks the app and on pull-to-refresh of the Work Orders list, the app calls
`GET {middleware}/api/Permissions/effective?user_id=<id>`
(`fetchRolePermissionBundleAsync` in `src/services/AuthService.js`). The answer is
`{ success, data: { permissions, labels, version } }`:

- `permissions`: the same permission tree the older `/Maintenance/user/role_permissions/fetch` returned.
- `labels`: `{ "<permission path>": "<name>" }`, for example `{ "workOrders": "Jobs", "workOrders.list.create": "New Job" }`.
- `version`: increases each time the sponsor's names or grants change.

If that call fails, or the middleware does not have it yet, the app falls back to the older
`role_permissions/fetch`. In that case the names it already holds stay as they are. If both calls fail
(for example, offline), the stored tree and names stay. Logout clears them.

The tree and names are kept in `useRolePermissionsStore` (`permissionLabels`, `permissionLabelsVersion`),
which persists to AsyncStorage, so the names also show offline.

### Rules (`src/utils/permissionTerms.js`)

- A page's built-in name is its key, humanized: `workOrders` becomes "Work Orders" and `fileRoom` becomes "File Room".
- **Page titles** use the name exactly as the sponsor set it.
- **Other text** swaps whole words only. It handles singular and plural, and keeps Title, lower, Sentence and
  UPPER case: "Create Work Order" becomes "Create Job", and "a work order" becomes "an inspection".
- `dashboard`, `communication`, `settings`, `reports` and `userProfileSettings` rename only their own
  title, never words inside other text.
- A name set on a control (`workOrders.list.create`) replaces that control's text.
- Bad names from the server are dropped: non-strings, blanks, names over 100 characters and malformed paths.
  The screen then shows its built-in text.

### Using it in a screen (`src/Hooks/usePageNames.js`)

| Hook | Use |
|---|---|
| `usePageTitle(pageKey, builtIn)` | A page's title |
| `useRenamedText()` → `rt(text)` | Built-in text that mentions pages |
| `useNodeText()` → `nt(path, text)` | A control tied to one permission node |
| `useTerm()` → `term(key, {plural, lower})` | A page's name in new code |
| `renameText(text)` / `term(key)` | Outside React (alerts, PDFs) |

Rename text only where it is **displayed**. Route titles, `switch (title)` checks and `Strings.*`
comparisons must keep the built-in text. For example, `TopTabsNavigation` matches tabs by title.

### Where it is applied

| Place | Key / call |
|---|---|
| Work Orders, Dashboard, Communication and File Room titles (`Header.js`, `pageKey` prop) | `workOrders`, `dashboard`, `communication`, `fileRoom` |
| Work order, customer and equipment detail tab labels (`TopTabsTabBar.js`) | `rt(route.title)` |
| Work order header fallback "Work Order #…" (`DynamicHeader.js`) | `rt` |
| Equipment header fallback "Equipment Info" (`EquipDynamicHeader.js`) | `rt` |
| Parts screen titles (`DynamicScreenHeader.jsx`) | `rt` |
| Create menu (`useCreateMenuItems.js`) | `nt('workOrders.list.create')`, `nt('estimates.list.create')` |

Body text, alerts and the remaining screens still show built-in names. To extend coverage, wrap the
displayed text with the hooks above.

### Permissions

Showing names needs no extra key. `/api/Permissions/effective` returns only the signed-in user's own
tree and their sponsor's names (the sponsor comes from the JWT). Editing names is gated on the web and
middleware by `settings.userSetup.pageNames.edit` and the integration keys (see the web's
`docs/features/permission-pages.md`).

### Release

This is a mobile change. A build for the live app takes about **two days** to reach users, because
Google Play and the App Store must each approve it. The middleware endpoint is already on Feature.
Until a server serves `/api/Permissions/effective`, the app uses the older call and shows built-in names.

## User manual

**Seeing your company's page names on the phone**

1. An admin renames a page on the web, under **Settings › User Setup › Page Names**.
2. On the phone, pull down to refresh the Work Orders list, or sign in again.
3. The page titles, detail tabs and Create menu now use the new names.

Notes:
- Names come with your permissions, so they work offline after one successful refresh.
- When a page is not renamed, the app shows its usual name.
- Hiding a page or removing access is done in Role Management. Names only change what text you see.

## Playthrough (dummy data)

Uses a dev sponsor, **Demo Sponsor**, and a technician account, **demo.tech**.

1. On the web, as Demo Sponsor's admin, open **Settings › User Setup › Page Names** and set:
   - Work Orders: `Jobs`
   - File Room: `Documents`
   - Work Orders › List › Create: `New Job`

   Save.
2. On the phone, set **APP_MODE** to `dev` (Env switch). Sign in as `demo.tech`.
3. The bottom-tab landing page title reads **Jobs** instead of **Work Orders**.
4. Tap the File Room tab. The title reads **Documents**.
5. Open the **+** Create menu. The first entry reads **New Job**.
6. Open a work order that has no name. The header reads **Job #1234**.
7. Turn on airplane mode and restart the app. The names are still shown.
8. On the web, clear the Work Orders name. On the phone, go online and pull to refresh. The title
   goes back to **Work Orders**.
9. **Denied / fallback path:** point the app at a middleware without `/api/Permissions/effective`, or
   block that call. The app still signs in with the older permission call. It keeps the names it had
   and never locks the user out.

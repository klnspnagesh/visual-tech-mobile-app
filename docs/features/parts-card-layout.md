# Parts card layout on mobile

A sponsor can choose which elements show on a part card and in what order. They do this on the web,
under **Settings › Dashboard Setup › Parts Card Layout**. The mobile parts card (`PartsCatalogCard`, used by
the Parts Catalog, the WO parts Registry and Collect Payment) now follows the same layout. The rules
match the web (`visual-tech-web` `src/features/parts_and_labour/parts_card_layout.js`).

Mobile has no screen for editing the layout. It only displays it.

## Instructions

### Where the layout comes from

Each card element is a permission node:

| Group | Node | Shows |
|---|---|---|
| Fixed | `parts.card.fixed.image` | Part image on the left |
| Fixed | `parts.card.fixed.info` | The ⓘ icon (opens Part Details); the role also needs `parts.details.view` |
| Header | `parts.card.header.partName` | Part name (value only) |
| Header | `parts.card.header.manufacturerNumber` | `Manufacture # : …` |
| Header | `parts.card.header.partNumber` | `Part # : …` |
| Header | `parts.card.header.warehouse` | `Warehouse : …` |
| Details | `parts.card.details.price` | Net price (plus the `Net Price :` label and `Ext. Price` on Registry) |
| Details | `parts.card.details.stock` | `N in Stock` |
| Details | `parts.card.details.status` | Status dropdown (where the card already showed it) |

The app reads them from the same call it already makes for permissions and page names,
`GET {middleware}/api/Permissions/effective`. Its answer now also carries `data.order`:

```json
{ "permissions": { "parts": { "card": { "header": { "warehouse": true, "partNumber": true } } } },
  "labels": { "parts.card.header.partNumber": "Item #" },
  "order": { "parts.card.header": ["warehouse", "partNumber", "manufacturerNumber"] },
  "version": 42 }
```

- An element the sponsor switched off (or the user's role is denied) is missing from `permissions`, so it
  does not show.
- `order` lists a group's elements in the sponsor's order. It is only sent for groups the sponsor reordered.
- `labels` renames an element (Page Names). The card shows `<name> : <value>`.
- When `permissions` has no `parts.card` node at all (the database does not have the nodes yet), the
  card shows every element in its built-in order, exactly as before.

`order` is cleaned by `sanitizeOrder` (`src/utils/permissionTerms.js`) and stored as `permissionOrder`
in `useRolePermissionsStore`, which persists to AsyncStorage (so the layout also shows offline) and is
cleared on logout.

### When a change reaches the phone (no re-login)

Every permission save on web (role or user grants, Page Names, Parts Card layout) bumps the sponsor's
row in `permission_version`. That change travels the same sync path as the rest of the app's data:

1. **Database:** trigger `trigger_permission_version_notify` on `public.permission_version`
   (function `vt_permission_version_notify`) sends
   `{"tableName":"permission_version","objects":[{"sponsor_id":167,"permission_version_number":2289}]}`
   on the `data_change` channel. The SQL file is `public.vt_permission_version_notify.sql`, next to the other
   parts card SQL in the web branch (`docs/features/`), waiting for a DB repo version folder. It's applied
   on pack_dev only.
2. **visual-tech-api** (`database.service.ts`, `emitPermissionVersion`, branch `VTA-PermissionVersionSync`):
   sends the event to the socket room of every phone of that sponsor's users signed in today, the same way
   division preference changes are sent.
3. **Mobile** (`src/services/permissionRefresh.js`): `UseSocketInit` passes the event to
   `handlePermissionVersionEvent`. It ignores other sponsors and a version the app already holds;
   otherwise it reloads `/api/Permissions/effective` and the card updates on screen.

The socket is off while the app is in the background or offline, so the app also reloads permissions:

- in the sync that runs when the app returns to the foreground or comes back online
  (`pullServerChanges` in `BottomtabsNavigation.js`)
- on pull to refresh of the Parts Catalog list or table (`PartsScreen`)
- at login, passcode unlock and Work Orders pull to refresh, as before

Calls that land together share one request. Offline, or on a failed call, the saved copy stays.

| Situation | Card shows |
|---|---|
| Online, app open | New layout within seconds |
| App in background | New layout when it's opened |
| Offline | Last saved layout |
| Back online | New layout right away |

### Code

- `src/screens/Parts/partsCardLayout.js`: element list, `resolvePartsCardLayout(permissions, order)` and
  the `usePartsCardLayout()` hook.
- `src/screens/Parts/PartsCatalogCard.jsx`: shows the image only when switched on; renders the
  header lines and the details (price, stock, status) in the sponsor's order. The first header line
  is the card title, in the title font, whichever element it is (the part name by default). On Collect Payment, Part #
  and Warehouse still share one row, placed where the first of the two comes in the order.
- `src/services/AuthService.js`, `src/store/globalStore.js`: carry `order` from the call to the store.

### Behaviour changes on the default layout

The details (price, stock, status) are now one block beside the quantity controls, so the description
line moves above the price on the Parts Catalog and Registry. Collect Payment has no description and
looks the same.

### Release

A mobile change takes about **two days** to reach users, because each build must be approved by Google
Play and the App Store. Until then, users on the old build see the built-in card whatever the sponsor
sets.

## User manual

**Changing the parts card (web, admins):** open **Settings › Dashboard Setup › Parts Card Layout**. Switch an
element off to hide it, drag it (or use the arrows) to move it within its group, then **Save**.

**On the phone or tablet:** the parts cards pick up the new layout by themselves, within seconds while the
app is open, or as soon as it's opened or back online. To force it, pull down on the Parts Catalog list.
Nothing needs to be set on the device, and no re-login is needed.

**What can be changed:** the image and the ⓘ icon (Info) can only be hidden. The part name, Manufacture #, Part # and
Warehouse can be hidden and reordered among themselves, and the first of them is the card title. Price,
stock and status can be hidden and reordered among themselves.

## Playthrough (dummy data)

Sample sponsor *Demo Plumbing*, sample part **WH-1001 "Water heater element"**, Manufacture # **AOS-77**,
warehouse **MAIN**, net price **$45.00**, **12 in stock**.

1. On the web as an admin of *Demo Plumbing*, open **Settings › Dashboard Setup › Parts Card Layout**.
2. Switch **Image** off. Drag **Warehouse** to the top of Header, above **Part name**. Drag **Stock** above **Price**. Click **Save**.
3. On the phone, sign in as a technician of *Demo Plumbing* and keep the app open.
4. Open a work order › **Parts** › **Parts Catalog** and search `WH-1001`. (If the card hasn't changed
   within a few seconds, pull down on the list.)
5. The card shows no image. `Warehouse : MAIN` is the title, in the title font. Below it:
   *Water heater element*, `Manufacture # : AOS-77`, `Part # : WH-1001`, then `12 in Stock`, `$45.00` and the
   status dropdown, with the quantity controls on the right.
6. On the web, rename **Part #** to `Item #` under **Sponsor › Page Names** and save. Without touching the
   phone, the line changes to `Item # : WH-1001`.
7. Turn on airplane mode on the phone. On the web, switch **Image** back on and drag the elements back;
   save. The phone keeps the old card. Turn airplane mode off: the card goes back to the built-in layout.
8. On the web, switch **Info** off and save. On the phone the ⓘ icon disappears from every parts card.
   Switch it back on: the icon returns.

## Automation IDs

| testID | Element |
|---|---|
| `parts_catalog_card_image` | Image (absent when hidden) |
| `parts_catalog_card_partName_<partNumber>` | Part name line (the title when it comes first) |
| `parts_catalog_card_manufacturerNumber_<partNumber>` | Manufacture # line |
| `parts_catalog_card_partNumber_<partNumber>` | Part # line |
| `parts_catalog_card_warehouse_<partNumber>` | Warehouse line |
| `parts_catalog_card_price_<partNumber>` | Price block |
| `parts_catalog_card_stock_<partNumber>` | Stock line |
| `parts_catalog_card_status_<partNumber>` | Status dropdown (existing ID) |

No Jest or Appium files are added to the mobile app for now (team decision); an Appium spec would
check that a hidden element's testID is absent and that the IDs appear in the saved order.

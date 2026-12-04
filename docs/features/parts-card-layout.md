# Parts card layout on mobile

A sponsor can choose which elements show on a part card and in what order. They do this on the web,
under **Settings › Dashboard Setup › Parts Card**. The mobile parts card (`PartsCatalogCard`, used by
the Parts Catalog, the WO parts Registry and Collect Payment) now follows the same layout. The rules
match the web (`visual-tech-web` `src/features/parts_and_labour/parts_card_layout.js`).

Mobile has no screen for editing the layout. It only displays it.

## Instructions

### Where the layout comes from

Each card element is a permission node:

| Group | Node | Shows |
|---|---|---|
| Fixed | `parts.card.fixed.partName` | Part name (the card title) |
| Fixed | `parts.card.fixed.image` | Part image on the left |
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

### Code

- `src/screens/Parts/partsCardLayout.js`: element list, `resolvePartsCardLayout(permissions, order)` and
  the `usePartsCardLayout()` hook.
- `src/screens/Parts/PartsCatalogCard.jsx`: shows the image and title only when switched on; renders the
  header lines and the details (price, stock, status) in the sponsor's order. On Collect Payment, Part #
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

**Changing the parts card (web, admins):** open **Settings › Dashboard Setup › Parts Card**. Switch an
element off to hide it, drag it (or use the arrows) to move it within its group, then **Save**.

**On the phone or tablet:** the parts cards pick up the new layout the next time permissions load: at
login, when the passcode unlocks the app, or on pull-to-refresh of the Work Orders list. Nothing needs
to be set on the device.

**What can be changed:** the image and part name can only be hidden. Manufacture #, Part # and
Warehouse can be hidden and reordered among themselves; so can price, stock and status.

## Playthrough (dummy data)

Sample sponsor *Demo Plumbing*, sample part **WH-1001 "Water heater element"**, Manufacture # **AOS-77**,
warehouse **MAIN**, net price **$45.00**, **12 in stock**.

1. On the web as an admin of *Demo Plumbing*, open **Settings › Dashboard Setup › Parts Card**.
2. Switch **Image** off. Drag **Warehouse** above **Part #**. Drag **Stock** above **Price**. Click **Save**.
3. On the phone, sign in as a technician of *Demo Plumbing* (or pull to refresh the Work Orders list).
4. Open a work order › **Parts** › **Parts Catalog** and search `WH-1001`.
5. The card shows no image. The lines read, top to bottom: *Water heater element*,
   `Manufacture # : AOS-77`, `Warehouse : MAIN`, `Part # : WH-1001`, then `12 in Stock`, `$45.00` and the
   status dropdown, with the quantity controls on the right.
6. On the web, rename **Part #** to `Item #` under **Sponsor › Page Names**, save, and refresh on the phone:
   the line now reads `Item # : WH-1001`.
7. On the web, switch **Image** back on and drag the elements back; save. After a refresh the phone card
   is back to the built-in layout.

## Automation IDs

| testID | Element |
|---|---|
| `parts_catalog_card_image` | Image (absent when hidden) |
| `parts_catalog_card_partName_<partNumber>` | Title |
| `parts_catalog_card_manufacturerNumber_<partNumber>` | Manufacture # line |
| `parts_catalog_card_partNumber_<partNumber>` | Part # line |
| `parts_catalog_card_warehouse_<partNumber>` | Warehouse line |
| `parts_catalog_card_price_<partNumber>` | Price block |
| `parts_catalog_card_stock_<partNumber>` | Stock line |
| `parts_catalog_card_status_<partNumber>` | Status dropdown (existing ID) |

No Jest or Appium files are added to the mobile app for now (team decision); an Appium spec would
check that a hidden element's testID is absent and that the IDs appear in the saved order.

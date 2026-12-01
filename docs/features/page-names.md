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
| `renameText(text)` / `term(key)` | Outside React (alerts, toasts, PDFs, model helpers). It reads the names loaded at that moment, so it also works in a render where adding the hook is awkward |

Rename text only where it is **displayed**. Route titles, `switch (title)` checks and `Strings.*`
comparisons must keep the built-in text. For example, `TopTabsNavigation` matches tabs by title.

### Shared components rename for you

These components rename their own text. Pass them the built-in text (`title={Strings.WORKORDERSTATUS}`)
and don't wrap it in `rt`:

| Component | Text it renames | Opt-out for record data |
|---|---|---|
| `ModalHeader` | string `title` | `renameTitle={false}` |
| `DynamicButton` | string `title` | none |
| `CustomTextInputField` | `label`, `placeholder` | `renameLabel={false}` |
| `FormField` (`components/form`) | `label` | `renameLabel={false}` |
| `FormSection`, `FormScreenHeader` (`components/form`) | `title` | none |
| `EmptyListView` | `message`, `subtitle` | none |
| `AttachmentSectionHeader` | `title` | none |
| `Search` (`screens/workorder/search`) | `placeholder` | none |
| `ContactDeleteModal` (shared delete confirm) | `deleteText` | none |
| Warranty `SectionHeader`, profile `UserMainHeader` | shown title (testIDs keep the built-in title) | none |

A title passed as an element (`title={<Text>…</Text>}`) is shown as given.

Opt-outs in use, where the text is record data or a server field name:
- `renameTitle={false}`: `SettingsModal.js`, `EquipInfoModal.js`, `MemoryBoardModalPreview.js` (all
  four previews), `TechnicianModal.js`, `MessageDialog.js`, `StatusChangeAlert.js`.
- `renameLabel={false}`: master/additional field labels in `CustomerEditScreen.js`, `EquipementUI.js`
  and `EstimateFormAdditionalFieldsSection.jsx`.

Everything else needs `rt` / `renameText` where it is shown: inline `<Text>`, `CustomText`,
`ShowMessageModal` messages, `Alert.alert`, toasts and PDF text. `CustomText` and `ShowMessageModal`
don't rename on their own because they also show record data and server messages.

### Where it is applied

| Place | Key / call |
|---|---|
| Work Orders, Dashboard, Communication and File Room titles (`Header.js`, `pageKey` prop) | `workOrders`, `dashboard`, `communication`, `fileRoom` |
| Work order and estimate detail tab labels (`TopTabsTabBar.js`) | `nt(route.labelPath, route.title)`: the tab node's own name (`workOrders.details.tabs.workflows` / `.mediaCenter` / `.registry`, `estimates.details.tabs.workflows` / `.mediaCenter`), else the title with page renames |
| Customer detail tab labels (`TopCustTabsNavigation.js`) | `rt(route.title)` |
| Equipment detail tab labels (`TopEquipTabsNavigation.js`) | `rt(route?.title)` |
| Work order header fallback "Work Order #…" (`DynamicHeader.js`) | `rt` |
| Equipment header fallback "Equipment Info" (`EquipDynamicHeader.js`) | `rt` |
| Parts and Labor screen titles (`DynamicScreenHeader.jsx`) | `rt` |
| Create menu (`useCreateMenuItems.js`) | `nt('workOrders.list.create')`, `nt('estimates.list.create')` |
| Work order details "Add Tag" pill (`DetailInfoSection.jsx`) | `nt('workOrders.details.tags')`, else `nt('workOrders.list.tags')`, else "Add Tag" |
| Work order details "Add Technician" pill (`DetailInfoSection.jsx`) and the technician picker title (`AllTechnicians.js`) | `nt('workOrders.list.allTechnicians')`, else "Add Technician" |
| Work order details "Contacts" header (`DetailContactsSection.jsx`) | `nt('workOrders.details.contacts')`, else "Contacts" |
| Work order / estimate / equipment work order card "Media(n)" link (`WoCardStatsIconsRow.jsx`) | `nt('<prefix>.mediaCenter')`; prefix `workOrders.details.tabs` by default, `estimates.details.tabs` from `EstimateCard.jsx` |
| Work order details "Info" header (`DetailInfoSection.jsx`) and "Details" tab (`TopTabsNavigation.js` `labelPath`) | `nt('workOrders.details.tabs.info')`, else "Info" / "Details" |
| Work order details "Notes" header (`DetailNotesSection.jsx`) | `nt('workOrders.details.notes')`, else "Notes" |
| Notes screen title "Notes (n)" (`Notes.js`) | `nt('customers.details.notes')` for customer notes, otherwise `nt('workOrders.details.notes')`; else "Notes" |
| Add / Edit Note modal title (`AddEditNoteNewModal.js`) | "Add / Edit <singular of the same notes node name>"; equipment and workflow-step notes keep "Note" |
| Work order details "Communication" header (`WorkOrderDetails.js`) | `nt('workOrders.details.tabs.communication')`, else "Communication" |
| Work order details "Equipments" header (`DetailEquipmentSection.jsx`) | `nt('workOrders.details.tabs.equipment')`, else "Equipments" with page renames |
| Work order field labels: Create / Edit Work Order and the details Info section (`getFieldLabel` in `WorkOrderFields.js`) | `workOrders.details.fields.<master_field>` name (e.g. `.address`, `.email_id`), else the work-order field setup name, else the built-in label |
| Customer Info "Contacts" header (`CustInfo.js`) | `nt('customers.details.contacts')`, else "Contacts" |
| "Contact List" title (`CustomerContacts.js`) | `nt('customers.details.contacts')` from Customer Info / Edit, otherwise `nt('workOrders.details.contacts')`; else "Contact List" |
| Equipment Library "Manuals" section (`EquipmentLibrary.js`) | `rt` |
| Global search: section headers, filter options, "downloaded" message (`GlobalSearch.js`, `GlobalSearchFilterModal.js`) | `rt` |
| Every shared component in the table above | built in |
| Modals: labels, empty states and messages that name a page | `rt` (see list below) |
| Screens: Estimates (details, form, proposals), Payments (receipt, summary, charges, methods, parts picker), Parts (details, catalog, table), Labor catalog, Equipment, Customer, Warranty (create and details), Daily time log, Charts, Memory board, Notes, Work order create / search / details, Workflow steps and footer, AI troubleshoot, Profile preferences, Activity logs, Customer survey | `rt` / `renameText` on the displayed text |
| Alerts and toasts that name a page | `renameText` |
| PDFs: estimate proposals and summary, work order summary, payment invoice and receipt, time log, chart report, workflow checkout and step forms | `renameText` on the built-in labels (record data stays as stored) |

Modals covered: AI troubleshoot chat and workflow view, Settings ("Active Work Order"), Create
Scheduled Assignment, chart Work Order Range, Equipment info / delete / cannot-be-saved / select,
manual download, Add Time Line, time sheet type picker, Memory Board preview ("Open Work Order /
Equipment / Customer"), payment QR and payment process, Add Warranty, workflow error, Workflow is on
Work Order, Update / Work Order Status, Status Update Failed (built-in fallback only; the API's
reason is shown as sent), Calculate Session, Customer, work order Sort chips, attachment viewer
reference label, Duplicate Work Order and Cart preview.

`CustDynamicHeader.js` shows the customer's name, not a page name; its `title` prop only drives
`switch` checks and stays built-in. Record data inside a title (customer names, equipment types) is
never renamed: wrap only the built-in part, e.g. `` `${rt('Duplicate Work Order for')} #${no}` ``.

Left built-in on purpose:
- Record data and server text: customer, technician and equipment names, equipment types, statuses,
  server error messages, AI output, master/additional field names.
- Text used in logic: route names and params, `switch` / `===` checks, `ESTIMATE_ERROR_LABELS` (the
  error modal maps the tapped text back to a field), warranty claim-type options, store keys.
- Manufacturer documents: the A. O. Smith warranty PDF and the warranty email subject.
- One-word spellings such as "WorkOrder" or "Equipmenttype": renaming swaps whole words only.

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
6a. Open any equipment record. The middle tab reads **Jobs**. Open a customer: the second tab
    reads **Jobs**.
6b. Open global search and tap the filter icon. The options read **Jobs**, Customers, Contacts,
    Equipment. Search "1234": the result section header reads **Jobs**.
6c. In a work order's workflow, open the status picker. The modal title reads **Job Status**.
    On the Work Orders list, open the filter: the sort chip reads **Job Number**.
7. Turn on airplane mode and restart the app. The names are still shown.
8. On the web, clear the Work Orders name. On the phone, go online and pull to refresh. The title
   goes back to **Work Orders**.
9. **Denied / fallback path:** point the app at a middleware without `/api/Permissions/effective`, or
   block that call. The app still signs in with the older permission call. It keeps the names it had
   and never locks the user out.

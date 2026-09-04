# Customer Library: Deleted Attachment Resurrection — Handoff

## Bug report

Repro (customer library, `CustLibrary.js`):
1. Add 3 attachments to a customer on device 1. They sync to device 2.
2. Delete the 3rd attachment on device 1 → correctly disappears on device 2.
3. Delete the 2nd attachment on device 1 → correctly disappears on device 2, but
   **within seconds the 3rd attachment (already deleted) reappears on device 2**.

Reporter confirmed this was seen specifically during **Android ↔ iOS** cross-platform
testing (not Android-to-Android).

## Context: what changed right before this bug appeared

Same-day commit sequence on `Implementing-Background-Downloader-process`:

1. `1c9cb8d23` "Android to IOS and vice versa sync changes" — fixed several
   iOS-vs-Android attachment sync issues, including one directly relevant here:
   iOS stores the attachment `id` column as SQLite `REAL`, so an id that has
   round-tripped through an iOS device's local DB comes back as `"46260.0"`
   instead of `"46260"`. `mergeAttachmentsById` (`AttachmentUtils.js`) got a
   local `normalizeId()` helper (strip trailing `.0`) to fix this — but only for
   that one function. Several *other* new `String(item?.id ?? item?.attachment_id)`
   dedup-by-Map blocks added in the same commit (`Library.js`, `WoListAttachments.js`)
   do **not** normalize the `.0` suffix.
2. `ebed656bf` "Update SocketChanges.js" — removed an existing-row check
   (`attachmentExistsById` + 300ms retry) that used to discard UPDATE events for
   attachments not yet in the local DB. Necessary fix: it was silently and
   permanently dropping legitimate attachments whose INSERT event was lost in a
   rapid multi-file batch upload.
3. `50f1e03cf` "Changes for Equipment and Customer for delete sync" — since (2)
   made `insertAttachment` unconditional, this added a session-scoped tombstone
   (`recentlyDeletedAttachmentIds` Set in `SocketChanges.js`) so a delayed/
   backlogged UPDATE arriving *after* its own DELETE doesn't resurrect the row.
   Also added customer/equipment library "latest wins" fetch-sequence guards and
   fixed an INSERT-socket-handler id-matching bug in `CustLibrary.js` /
   `EquipmentLibrary.js`.

## Root cause

`50f1e03cf`'s tombstone functions (`markAttachmentDeleted` / `wasRecentlyDeleted`
in `SocketChanges.js`) keyed the `Set` by plain `String(id)` — they did **not**
reuse the `normalizeId()` fix from step 1 above, even though that fix exists in
the same file's import (`AttachmentUtils.js`) and addresses exactly this class of
bug.

So: attachment gets deleted on device 1, id recorded in the tombstone as
`"46566"` (Android-formatted). A delayed/backlogged UPDATE for that same
attachment — re-broadcast after passing through an iOS device somewhere in the
sync chain — arrives shortly after, carrying the id as `"46566.0"`.
`wasRecentlyDeleted("46566.0")` looks up `"46566.0"` in a Set that only has
`"46566"` → **miss** → the tombstone silently fails to protect → `insertAttachment`
runs → the deleted row is recreated → UI shows the "already deleted" attachment
again on the next refetch.

This explains why two Android-only repro attempts here did **not** reproduce it:
both ends produced consistently-formatted plain-integer ids, so the `.0` mismatch
never occurred. It should reproduce reliably once an iOS device is anywhere in
the sync loop for the deleted attachment.

## Fix applied (uncommitted at time of writing — being committed now)

- **`src/components/molecules/AttachmentUtils.js`**: extracted `normalizeId()`
  out of `mergeAttachmentsById` into a standalone exported function, so other
  call sites can reuse it instead of duplicating (or missing) the `.0`-strip.
- **`src/components/SocketChanges.js`**: `markAttachmentDeleted()` and
  `wasRecentlyDeleted()` now both run the id through `normalizeId()` before
  using it as the Set key, so `"46566"` and `"46566.0"` always collide on the
  same tombstone entry regardless of which platform last touched the id.

Not touched in this pass (flagged, not fixed, since they're a different bug
class — duplicate display, not resurrection): the several other un-normalized
`String(id)` dedup-by-Map blocks added in `Library.js` / `WoListAttachments.js`
by `1c9cb8d23`. If iOS↔Android duplicate-attachment-in-list bugs show up
separately from this resurrection bug, look there first — same root cause
(missing `.0` normalization), different symptom.

## Debug logging still in place (do not remove yet)

Tag: `TEMPDBG_ATTACH_RACE` — search logcat with
`adb logcat | grep TEMPDBG_ATTACH_RACE` (use `-s <serial>` per device to keep
two devices' streams separate).

Present in:
- `SocketChanges.js`: every attachment INSERT/UPDATE event received, the
  tombstone check result (with id + whether it matched), `insertAttachment`
  start/done, delete-received/delete-committed/tombstone-marked timestamps
  (both single and array delete paths), `attachment_link` insert events
  (standalone + fan-out shapes), and the raw payload forwarded to the UI via
  `saveFlagForSocketRender`.
- `CustLibrary.js`: every `setSocketUpdate` invocation (full raw event list),
  which of the three refetch triggers fired, the INSERT-branch DB lookup
  result, and `getCustomerAttachments` start/result (with the stale-discard
  seq guard).

**Once verified fixed, remove these `console.log('TEMPDBG_ATTACH_RACE ...')`
calls** — they were added purely for this diagnosis.

## What's left to verify (do this on the Mac, Android ↔ iOS)

Repeat the exact repro against an iOS device (either direction — Android
deletes syncing to iOS, or iOS deletes syncing to Android):
1. Add 3 attachments to a customer on device A, confirm sync to device B.
2. Delete 3rd, confirm removed on B. Delete 2nd shortly after, confirm removed
   on B.
3. Watch B for ~15-30s for the 3rd attachment reappearing.
4. Pull logcat (Android side) / device console (iOS side) filtered on
   `TEMPDBG_ATTACH_RACE` and check the `tombstone check` log lines for the
   previously-deleted id: confirm `tombstoned: true` even when the incoming
   event's id is float-formatted (e.g. `"46566.0"`) — that's the specific case
   this fix targets. Before the fix, this is exactly where it would have
   printed `tombstoned: false` despite the id having just been deleted.

If it reproduces again even with the fix in place, check whether the incoming
`attachment?.id` at that point is something `normalizeId()` doesn't handle
(e.g. more than one trailing zero pattern, or a non-numeric-looking id) —
add a `console.log` of the raw pre-normalization id value if needed.

# Local database: op-sqlite

The app's offline database (`9packapp.db`) now runs on
[`@op-engineering/op-sqlite`](https://github.com/OP-Engineering/op-sqlite) instead of
`react-native-sqlite-storage`. op-sqlite calls SQLite through JSI instead of the old asynchronous
bridge, so each query no longer pays the cost of serialising its parameters and rows to JSON and
crossing threads twice. Screens that run many small queries, such as opening a workflow (about 700
statements), gain the most.

App code does not change. Every file still uses the same callback API
(`db.transaction(tx => tx.executeSql(sql, params, onSuccess, onError))`). The same database file
is opened, so an app update keeps everything already on the device, including unsynced offline work.

---

## 1. Developer instructions

### 1.1 What is where

| File | Role |
|---|---|
| `src/sqlDatabase/SqliteStorageCompat.js` | The `react-native-sqlite-storage` API on top of op-sqlite. `SQLite.openDatabase()` and `SQLite.DEBUG()` work as before. |
| `src/sqlDatabase/SqliteMainDb.js` | Opens `9packapp.db` through the adapter. Otherwise unchanged. |
| `src/screens/workflow/components/utils/WFDbUtils/woFlowDbUtils.js` | Same, for the workflow tables. Shares the connection and the queue with `SqliteMainDb`. |
| `patches/@op-engineering+op-sqlite+19.0.5.patch` | Native patch: binds numbers the way the old library did on each platform (see 1.4), and adds `executeMany`, which runs a whole batch of statements in one native call (see 1.8). |
| `src/sqlDatabase/DbWriteQueue.js` | Bulk upserts from sync, packed into multi-row INSERTs (up to 500 rows / 8,000 parameters per statement). |
| `__tests__/sqlite-storage-compat-test.js` | Tests the adapter against a real SQLite engine, for both iOS and Android behaviour. |

### 1.2 After pulling this change

```bash
npm install                 # installs op-sqlite and applies the patch (postinstall)
cd ios && bundle exec pod install && cd ..
npm start -- --reset-cache
```

Then do a clean native build:

- **Android:** `cd android && ./gradlew clean && cd ..`, then `npm run android`.
- **iOS:** in Xcode, Product → Clean Build Folder, then `npm run ios`.

The old native module is gone, so a build cached from before this change will not start.

### 1.3 Rules for new database code

- Import the database from `src/sqlDatabase/SqliteMainDb.js` as before. **Do not import
  `@op-engineering/op-sqlite` directly.** The adapter binds parameters the way rows already on the
  device were written. A direct op-sqlite call skips that and can write `"123"` where existing rows
  hold `"123.0"`, which breaks id lookups.
- Keep using the callback API. Promise-style op-sqlite calls (`db.execute`) are not available through
  the adapter.
- `tx.executeSql` has to be called synchronously, either inside the transaction function or inside
  another statement's success callback. Calling it after an `await` throws `InvalidStateError`,
  exactly as before.

### 1.4 Behaviour kept from `react-native-sqlite-storage`

These are deliberate. Existing data and existing code depend on them:

| Behaviour | iOS | Android |
|---|---|---|
| Whole number written to a TEXT column | stored as `"123.0"` (bound as a double) | stored as `"123"` (bound as an integer) |
| Parameters of a SELECT / CREATE / PRAGMA (anything other than INSERT, UPDATE or DELETE) | keep their types | bound as **strings**; `null` becomes `''` |
| `rowsAffected` of a multi-row INSERT | number of rows | `1` |
| `insertId` | present after a write | present only after an INSERT that added a row |
| Statement error `code` | WebSQL code (5 syntax, 6 constraint, 4 full, 0 other) | `0` |
| BLOB columns | base64 string | base64 string |

Transactions behave as before as well:

- One queue per database name, first in, first out.
- Statements queued from a success callback join the same transaction.
- **Any** failing statement rolls the whole transaction back, even when its error callback returns `false`.
- An exception thrown inside a statement callback is logged, not raised, and the transaction still commits.
- `readTransaction` refuses INSERT, UPDATE, DELETE, CREATE, DROP, ALTER, REPLACE and REINDEX.

The only differences: error messages contain SQLite's own text without Android's
`(code N SQLITE_…), while compiling: …` suffix (no app code reads that text), and op-sqlite ships
its own, newer SQLite build instead of the phone's system SQLite.

### 1.5 Where the file lives

| Platform | Path | Notes |
|---|---|---|
| Android | `/data/data/com.vtmapp/databases/9packapp.db` | op-sqlite's default folder, the same one used before |
| iOS | `<app>/Library/LocalDatabase/9packapp.db` | Created with "exclude from iCloud backup", as before. If an old install had fallen back to `Library/9packapp.db`, that file is used instead. |

### 1.6 Upgrading op-sqlite later

The patch is tied to version `19.0.5` (pinned exactly in `package.json`).

1. Install the new version: `npm install @op-engineering/op-sqlite@<version> --save-exact`.
2. Re-apply every change from the old patch by hand. Each one is marked `VTM patch`:
   - `to_variant` in `cpp/OPUtils.cpp` and the `long long` branch of `opsqlite_bind_statement` in
     `cpp/OPBridge.cpp` (number binding);
   - the `executeMany` host function in `cpp/OPDatabase.cpp`;
   - `executeMany: db.executeMany` in `enhanceDB` in `src/functions.ts` and `lib/module/functions.js`,
     and its type in `src/types.ts`.
3. Delete any Android build output inside the package (`android/.cxx`, `android/build`), then run
   `npx patch-package @op-engineering/op-sqlite --exclude '^package\.json$|android/\.cxx/|android/build/|\.gradle/'`
   and delete the old patch file. Without the exclude, build artifacts end up in the patch.
4. Run `npx jest sqlite-storage-compat`, then run the playthrough in section 3 on both platforms.

### 1.7 Debugging

- `SQLite.DEBUG(true)` (see `SQL_VERBOSE_LOGGING` in `SqliteMainDb.js`) logs every statement and its parameters.
- In development builds, any batch slower than 100 ms is logged as a warning:
  `[SQLite] slow batch: 340 ms, 12 statement(s), first: SELECT ...`. Use it to find the queries worth
  optimising (see 1.9). Release builds don't log it.
- The Rozenite SQLite plugin still works; its adapter is now labelled `op-sqlite`.

### 1.8 Performance work in place

| Change | Where | What it saves |
|---|---|---|
| **One native call per batch.** The statements queued in a transaction run back to back on op-sqlite's worker thread through `executeMany`. | patch, `SqliteStorageCompat.js` (`executeBatchNative`) | Before, every statement was its own JS ↔ native round trip, and each one waited for the JS thread to be free before the next could start. A transaction of 200 statements now makes one trip instead of 200. |
| **COMMIT in the same call.** When none of a batch's statements has a success callback, nothing can queue more statements, so COMMIT is sent with the batch. Not done for `async` transaction functions, which can queue statements after an `await`. A statement that still arrives while the batch is running (from a timer or promise) runs in a follow-up transaction before the success callback, never dropped. | `SqliteStorageCompat.js` (`run`, `settleFoldedCommit`) | One round trip per fire-and-forget write transaction instead of two. |
| **Memory-mapped reads** (`PRAGMA mmap_size = 128 MB`). | `SqliteMainDb.js` | Pages are read straight from the file mapping instead of being copied into SQLite's cache. Uses address space, not RAM. |
| **Query planner statistics** (`PRAGMA optimize = 0x10002`, `analysis_limit = 400`), once per launch after the indexes are ensured. | `SqliteMainDb.js` (`refreshQueryPlannerStats`) | The planner picks indexes from real table sizes instead of guessing. Sampled, so it takes milliseconds. |
| **Bigger bulk INSERTs**: 500 rows / 8,000 parameters per statement, up from 250 / 900. | `DbWriteQueue.js` | Fewer statements to parse and run during sync. The 999-parameter limit belonged to Android's system SQLite; op-sqlite's SQLite allows 32,766. |

None of these change what is written to the database or what callbacks receive. Callbacks were
already invoked only after their whole batch had come back, so the order of callbacks is the same.
Without the patch (or in Jest without `executeMany`), the adapter falls back to one call per
statement, and `__tests__/sqlite-storage-compat-test.js` runs every test both ways.

### 1.9 Further speed-ups, one call site at a time

These were left out on purpose. Each one changes behaviour at its call site, so it needs that flow
tested offline (UUID ids) and online (numeric ids) on both platforms before it ships:

- **Loops that open one transaction per row** (e.g. `localdbAllCustomers` in `DbAllCustomers.js`).
  One transaction for all rows is faster, but then one bad row rolls back every row instead of only
  itself.
- **`INSERT OR REPLACE` → `INSERT … ON CONFLICT DO UPDATE`.** Cheaper when the row exists, but
  columns not listed keep their old values instead of being reset, and the conflict column needs a
  UNIQUE index.
- **`SELECT *` on wide tables** → only the columns the screen uses. Every reader of the result has to
  be checked.
- **`LIKE '%…%'` search → an FTS5 index** (`"op-sqlite": {"fts5": true}` in `package.json`). Needs
  new tables kept in step with the source tables.
- **op-sqlite `performanceMode`.** About 5–15% faster, but it compiles SQLite with `SQLITE_DQS=0`,
  so any SQL that writes a text value in double quotes (`WHERE status = "Open"`) fails. Audit all SQL
  first.

Pick them from the slow-batch warnings (1.7) rather than guessing.

---

## 2. User manual section

**Offline data after updating the app**

This update changes how the app stores data on your phone. It makes screens that read a lot of
local data faster, especially opening workflows, work order lists and equipment, and it shortens
the first sync after logging in.

You don't need to do anything:

- Work orders, workflows, notes, photos and equipment already on your phone are kept when you update.
- Work you did offline and haven't synced yet is kept, and syncs as usual once you're back online.
- You don't need to log out, reinstall or sync before you update.

If something looks missing after the update, **don't uninstall the app**. Uninstalling deletes any
work that hasn't synced yet. Contact support instead.

---

## 3. Playthrough (QA, with dummy data)

This checks the one thing that can't be undone: data already on a phone has to survive the update.
Run it on **one Android phone and one iPhone**, against the **staging** environment, with a test
technician account. Don't use a production login.

Dummy data used throughout:

| Item | Value |
|---|---|
| Customer | `Playthrough Demo Customer` |
| Work order description | `DUMMY – no heat in unit 4B` |
| Equipment | `Demo RTU-1`, serial `DEMO-0001` |
| Note | `Playthrough note 1 (offline)` |
| Workflow answer | any step: `42` (numeric) and `Demo answer` (text) |

### Step 1: Before the update (old build)

1. Install the current release build, which uses the old database library.
2. Switch the app to the **staging** environment and log in with the test technician.
3. Let the first sync finish. Write down the number of work orders in the list (for example `37`).
4. Open any synced work order with a **numeric** id (an online work order). Write down its id, and
   check that its workflow steps and attachments load.
5. Turn on **airplane mode**.
6. Create a work order for `Playthrough Demo Customer` with description `DUMMY – no heat in unit 4B`.
7. Add equipment `Demo RTU-1`, serial `DEMO-0001`.
8. Add the note `Playthrough note 1 (offline)`.
9. Open a workflow on the new work order and answer one numeric step with `42` and one text step with
   `Demo answer`.
10. Leave airplane mode **on**.

### Step 2: Update to the new build (still offline)

1. Install the new build **over** the old one. Don't uninstall first.
   - Android: `adb install -r app-release.apk`
   - iOS: install the TestFlight build over the existing app.
2. Open the app. You should **not** be asked to log in again.

### Step 3: Check the data survived (offline)

1. The work order list shows the same count as in Step 1.3, plus the new offline work order.
2. Open `DUMMY – no heat in unit 4B`. The customer, equipment `Demo RTU-1` / `DEMO-0001`, the note,
   and the answers `42` and `Demo answer` are all there.
3. Open the numeric-id work order from Step 1.4. Its workflow steps and attachments still load. This
   checks that id lookups still match rows written by the old build.
4. Add a second note `Playthrough note 2 (after update)`.

### Step 4: Sync (online)

1. Turn off airplane mode. Wait for the sync indicator to finish.
2. On the web app (staging), find `DUMMY – no heat in unit 4B`. The equipment, both notes and both
   workflow answers are there. None of the ids sent to the server end in `.0`.
3. In the mobile app, refresh the work order list. The work order now shows its server (numeric) id
   and nothing is duplicated.

### Step 5: Speed check (online)

Do this on the same phone with the old build first, then the new build, and compare. Use a
stopwatch; each time is the average of three tries.

1. Open `DUMMY – no heat in unit 4B`, then open its workflow. Time from the tap until the steps show.
2. Answer the numeric step with `43`, go back, and open the workflow again. Time it again.
3. Go back to the work order list, pull to refresh, and time until the list stops loading.

Expected: every time on the new build is the same or shorter than on the old build. A longer time
on any step is a bug: report it with the phone model and both times.

### Step 6: Fresh install

1. Uninstall the app, then install the new build.
2. Log in to staging. The first sync completes and the work order list loads.
3. Open a workflow and answer a step. It saves, and syncs when online.

### Expected result

Every check above passes on both phones. If any data is missing after Step 2, **stop**, don't
uninstall, and report it with the phone model, OS version and the work order description.

> Release note: mobile builds take about **two days** to reach users, because Google Play and the
> App Store each have to approve them. Keep the previous build ready in case this one must be held
> back.

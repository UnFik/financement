# Design

## Context

Stage 1 keeps all records in one SQLite file on one phone. Stage 2 adds an optional account, a local server and a sync that the server cannot read. `proposal.md` and `specs` give the behaviour. This document gives the reason for each choice that had more than one good option.

These facts limit the choices:

- The server is a program on a local computer. Emails go to a local folder (owner decision 125).
- The phone is the first place of the data. The app must work without a server.
- The server must not be able to read an amount, a name, a category, a wallet or a date (SINK-14). For this reason, the server cannot compare or join two versions of a record. The phones do this.
- No phone and no emulator was available for this design. Each result has one of these marks:
  - **Measured**: a small test ran on the shared Linux computer (4 cores, x64, 28 December 2026). It is not a phone.
  - **Phone test**: not tested. A person must do it on an Android phone.

**State on 29 December 2026.** This version has the changes F1 to F13 of the review. It also has the owner decisions 140 to 143 and the technical decisions of the Tech Lead Manager. The review is `financement-tahap-2.md` in the shared project folder. The part "Changes of the review" tells where each one is.

### Words in this document

| Word | Meaning |
|---|---|
| Copy | All locked data of one account on the server. It has a random `copy_id`. A new start of the sync makes a new copy |
| Item | One wallet, category, favorite or record. A transfer with its fee is one item. A split expense with its parts is one item |
| Change | One new version of one item, locked by one phone. A change does not change after the lock |
| Data key | A random key of 256 bits that locks the changes. It has a number: 1, 2, 3 |
| Phone list | The signed list of the phones that can open the copy. Each change of the list is a new **entry** with a number |
| Send | 1 to 100 changes of one phone with one signature |
| Checkpoint | The last number and hash of one phone, written in a signed list entry |
| Generation | A random value of the server database. It changes only when a backup is restored |

## Goals / Non-Goals

**Goals:**

- No record is lost or double after a bad connection, a stopped app or a restored server.
- A person who controls the server cannot read the records, cannot add a phone and cannot put false data in the app.
- The envelope of a change can stay the same when stage 9 adds shared wallets.
- Each rule that does not need a phone has an automatic test.

**Non-Goals:**

- A server that users can reach, HTTPS, a real email service and a backup in a different place.
- Shared wallets, receipt photos and the app lock.
- Protection of data that a removed phone or a stolen old copy already has. No design can give this.
- A sync in the background. The sync works while the app is open.

## Decisions

### 1. The folder `server`: one Go program and one SQLite file

```text
server/
  go.mod
  cmd/financement-server/     serve, backup, restore, restore-check
  internal/config/            settings from a file, checked at the start
  internal/httpapi/           routes, limits, sessions, answers, log
  internal/account/           account, sign-in, links, limit for wrong passwords
  internal/password/          Argon2id, length and easy passwords
  internal/copies/            copies, changes, phone list, joins
  internal/store/             open the database, migrations, SQL for sqlc
  internal/mail/              one interface and the local folder
  internal/removals/          the list of things that must not come back
  internal/backup/            snapshot, lock, restore, check
```

- `httpapi` calls `account` and `copies`. These two use `store`. No package imports `httpapi`.
- Go is 1.27.5 or a later patch version. The router is `net/http`.
- goose runs the migrations from files in the program. sqlc makes the Go functions from SQL. sqlc marks its SQLite support as Beta, so the version is exact and each query has a test with a real file [S1][S2].
- **Measured**: goose 3.30.2 made a table in a database that `ncruces` encrypts. A second run changed nothing.

Not used: gRPC, a gateway, a cache, a message queue and an object store, because one program with a small API does not need them.

### 2. SQLite driver: `ncruces/go-sqlite3` with `adiantum`

The server database is encrypted on the disk, because it contains emails and password hashes. The driver must have encryption and WAL at the same time. With WAL, a read does not wait for a write.

**Measured**: 25,400 changes of 768 bytes, `synchronous=FULL`, the middle value of each run, two or three runs. The versions are `ncruces` 0.39.1 and `modernc` 1.64.0.

| Driver and encryption | WAL | Store 1 change | Store 100 changes | Read 200 changes | Read during writes | Snapshot | Program |
|---|---|---|---|---|---|---|---|
| `ncruces`, none | yes | 1.5 ms | 5 ms | 0.4 ms | 0.2 ms | 0.17 s | |
| **`ncruces`, adiantum** | yes | 1.7 ms | 9 ms | 0.6 ms | 0.2 ms | 0.23 s | 9.3 MB |
| `ncruces`, xts | yes | 1.8 ms | 12 ms | 2.1 ms | 0.2 ms | 0.66 s | |
| `modernc`, none | yes | 1.6 ms | 6 ms | 0.6 ms | 0.2 ms | 0.16 s | 7.5 MB |
| `modernc`, xts | no | 4.9 ms | 15 ms | 1.1 ms | 0.2 to 19.5 ms | 0.33 s | |

More results for `ncruces` with adiantum:

- The largest memory use was 18 to 19 MB.
- A sample text was not in the database, the WAL or the snapshot. The same search found it about 26,000 times in the file without encryption.
- A wrong key gives "file is not a database".
- We stopped the program with force 10 times during writes. No confirmed change was lost, and `integrity_check` was correct each time. A power loss was not tested.

**Page size and table type.** The table above used boxes of 768 bytes. The final boxes have 2,076 bytes (decision 11). **Measured** with these boxes, 25,400 changes and one run for each line:

| Page | Table | Store 100 changes | Read 200 changes | Read during writes | File | Snapshot |
|---|---|---|---|---|---|---|
| 4 KiB | `WITHOUT ROWID` | 17 ms | 5.0 ms | 3.5 ms | 114 MB | 1.4 s |
| 4 KiB | normal | 14 ms | 1.8 ms | 0.2 ms | 99 MB | 1.0 s |
| **8 KiB** | **normal** | 9 ms | 1.3 ms | 0.2 ms | 67 MB | 0.6 s |
| 16 KiB | normal | 8 ms | 1.1 ms | 0.2 ms | 55 MB | 0.5 s |
| 8 KiB | `WITHOUT ROWID` | 17 ms | 4.9 ms | 4.5 ms | 224 MB | 3.2 s |

The choice is a page of 8 KiB and a normal table. With 16 KiB the file is a little smaller, but the storage of one change takes longer (2.1 ms and not 1.8 ms), and this is the usual case. The page size must be set before the first table.

**With the signatures (decision 11).** **Measured** on 29 December 2026 with 25,400 changes, a page of 8 KiB and the table `sends`. The computer was busy (load 15 on 4 cores), so the second line is the old test at the same time.

| Test | Store 1 change | Store 100 changes | 95% | Read 200 changes | 95% | File | Snapshot |
|---|---|---|---|---|---|---|---|
| With hashes and signature | 3.6 ms | 23 ms | 76 ms | 5.9 ms | 12 ms | 74 MB | 1.3 s |
| Without | 4.0 ms | 14 ms | 57 ms | 2.1 ms | 5.9 ms | 67 MB | |

The checks alone take 0.2 ms for 1 change and 2.1 ms for 100 changes. The file grows by about 10%. The choice of the page does not change.

`modernc` 1.64.0 refuses WAL with its encryption. Its change log has WAL with encryption for one process in version 1.64.1, but the Go proxy did not have this version on 28 December 2026 [S3].

Rules for the use:

- One connection writes and some connections read. `synchronous` is `FULL`, `foreign_keys` and `secure_delete` are on, and `temp_store` is `memory`. The documentation of adiantum recommends the last one [S4].
- The key comes from a file with permission 0600 outside the data folder. The program gives it to each new connection. It is never in a path or a log.
- Adiantum hides the content but does not find a changed file. It also shows which blocks changed between two copies [S4]. The locks of the phones and of the backup find changes.

Not used: `modernc`, for the reason above. Not used: a disk encryption only, because a copied file is then readable.

### 3. The API

All bodies are JSON. Locked bytes are base64. Each path starts with `/v1`. The columns "Session" and "Phone" tell what the server checks before it reads the body. "Phone" means that the session belongs to a phone in the current phone list.

| Request | Purpose | Session | Phone |
|---|---|---|---|
| `POST /accounts` | Make an account and a session | no | no |
| `POST /sessions` | Sign in | no | no |
| `POST /password-resets` | Ask for a reset link | no | no |
| `POST /password-resets/check` | Tell if a link is valid | no | no |
| `POST /password-resets/complete` | Save the new password | no | no |
| `POST /email-proofs` | Prove the email with a link | no | no |
| `POST /email-proofs/links` | Send a new proof link | yes | no |
| `GET /account` | Email, proof, `copy_id`, list number, generation | yes | no |
| `DELETE /account` | Delete the account. Needs a permission | yes | no |
| `DELETE /sessions/current`, `DELETE /sessions` | Sign out here, or on all devices | yes | no |
| `PUT /sessions/current/phone` | Connect the session to a phone in the list | yes | no |
| `POST /password-checks` | Check the password and get a permission for one action | yes | no |
| `POST /copy` | Start the sync: first list and first key boxes | yes | no |
| `DELETE /copy` | Delete the copy. Needs a permission | yes | no |
| `GET /copy/keys` | Phone list and the key boxes for the caller | yes | no |
| `POST /copy/keys` | Add one entry to the phone list. Kinds 2 (from a listed phone) and 3 need a permission | yes | yes, or the recovery key |
| `POST /copy/joins`, `GET /copy/joins/{id}` | Offer a new phone, and read the state | yes | no |
| `POST /copy/changes` | Send changes | yes | yes |
| `GET /copy/changes?after=&limit=` | Get changes | yes | yes |
| `POST /copy/repairs` | Tell that a change is damaged | yes | yes |

- The account comes only from the session, never from the path or the body. Each SQL query has `account_id` as a condition. Data of another account gives the same answer as data that does not exist (AMAN-2).
- **Send.** The body of `POST /copy/changes` is `{"sends":[{"first","hashes","signature","changes":[{"header","box","box_hash"}]}]}`. `hashes` has the change hashes one after the other. A new send has all its changes. A repair can have a part of them.
- **Read.** The answer of `GET /copy/changes` has `sends` (`phone`, `first`, `hashes`, `signature`) and `changes` (`place`, the position of the send in this answer, `header`, `box`, `box_hash`).
- **Permission (F9, F10).** `POST /password-checks` gets the password and one purpose: `add_phone`, `new_keys` (with the id of the phone to remove, if there is one. The entry can then remove only this phone), `delete_copy` or `delete_account`. A correct password gives a random token of 32 bytes. It is valid for 10 minutes, one time, for this session and this purpose. The next request sends it in the header `Password-Permission`. A phone that is not in the list can only get the two purposes for a deletion.
- The password is not in the body of a `DELETE`. RFC 9110 says that such a body has no general meaning and that some programs refuse the request [S18]. One mechanism for all four actions is also simpler.
- A repeat of `POST /copy/keys` with an entry that the server already has gets the first answer, before the check of the permission. Thus a lost answer does not need the password again.
- `POST /copy` and `POST /copy/changes` refuse an account without a proved email (SINK-22).
- An error has a fixed code, for example `key_replaced`, and no content of the request.
- The route table in the code also has the data type of each route. A test reads the table. It fails when a data type has no read, change and delete test for two accounts.
- Limits: 5 s for the headers, 15 s for the body, 30 s for the answer, 64 KiB for a normal body, 2 MiB for changes. One request has at most 100 changes. The app makes a smaller send when the boxes are large, and the server makes a smaller page. The server completes open requests before it stops.
- The log has only: time, route pattern, status, duration, size and a random request number. It has no address, email, id, header or body (PRIV-1).

### 4. The server schema

All tables are `STRICT`. Times are UTC milliseconds.

| Table | Main columns |
|---|---|
| `accounts` | `id`, `email`, `email_key` (unique, small letters), `password_hash`, `email_proved_at`, `created_at` |
| `sessions` | `token_hash` (key), `account_id`, `phone_id`, `created_at`, `last_used_at` |
| `email_links` | `token_hash` (key), `account_id`, `kind`, `expires_at`, `used_at` |
| `password_limits` | `limit_key` (key: the email or one session, decision 19), `failures`, `last_failure_at`, `blocked_until` |
| `permissions` | `token_hash` (key), `account_id`, `session_hash`, `purpose`, `phone_id`, `expires_at`, `used_at` |
| `copies` | `account_id` (key), `copy_id`, `last_place`, `list_number`, `created_at` |
| `phone_list` | `account_id`, `number`, `entry`, `signature`, `code_signature`, `entry_hash` |
| `phones` | `account_id`, `phone_id`, `sign_key`, `box_key`, `last_number`, `held_until`, `removed_at` |
| `key_boxes` | `account_id`, `key_number`, `receiver`, `box` |
| `old_keys` | `account_id`, `old_number`, `new_number`, `box` |
| `joins` | `id`, `account_id`, `phone_id`, `sign_key`, `box_key`, `expires_at`, `used_at`, `approval` |
| `sends` | `id`, `account_id`, `phone_id`, `first_number`, `hashes`, `signature` |
| `changes` | `account_id`, `place`, `send_id`, `change_id`, `item_id`, `phone_id`, `phone_number`, `key_number`, `header`, `box`, `box_hash`, `resend_asked` |
| `server_state` | `generation` |

- `changes` is a normal table with the unique pair (`account_id`, `place`). The pairs (`account_id`, `change_id`) and (`account_id`, `phone_id`, `phone_number`) are unique. `place` is the order in which the server received the changes of one account.
- `box` is empty after a permanent removal (decision 9). `header`, `box_hash` and the send stay.
- The server takes the columns of `changes` from the header and never from a separate field of the request.
- All tables of an account go away with the account through foreign keys.

**What the server can see (F13).** The consent text must agree with this list.

- The email, and when the account was made and used.
- The time and the size of each send, and the number of changes in it.
- A stable random number for each item. It does not show the type or the name. It shows how frequently this item changes, on which phone, and its size level.
- The number of phones, their random ids and public keys, and when a phone was added or removed.
- Permanent removals, and which changes they make empty.
- When the data key and the recovery code were replaced.

The server cannot see amounts, names, categories, wallets, dates of records, notes or the names of phones.

### 5. Migrations on the phone

`mobile/src/data/migrations` gets three new files. `001` and `002` do not change.

**Migration 003: fixed numbers of the built-in categories.** The app already has 13 fixed ids in `builtInCategories.ts`. Test builds between the commits `07ff711` and `c2932ed` made random ids, and these databases still have them. The tags `iter-1` and `v0.1.0` have the fixed ids. Migration 003 does this in one transaction:

1. Make a temporary table with the old id and the fixed id for each pair of `type` and `built_in_key`.
2. Replace the id in `categories`, `records`, `record_parts`, `change_log.entity_id` and the JSON text of the history.
3. Add `change_log.entry_id` with a random value for each row, and a unique index.

The fixed ids are written in the migration. They must never change after this.

**Measured** with the real SQL of `001` and `002` in Node.js: a database with random ids and 2,000 records had only fixed ids after 63 ms, with no wrong reference. A database with fixed ids did not change. Step 3 was not in this test.

**Migration 004: the table of the account.** It has one row with the account id, the email, the proof, the session, the reason of an ended session and the selection of a deletion. The account works without the sync, so it has its own table.

**Migration 005: the tables of the sync.**

| Table | Contents |
|---|---|
| `sync_state` | One row: `copy_id`, phone id, private keys, state, generation, last place, next own number, last own hash, time of the last complete sync |
| `sync_keys` | Data keys with their numbers |
| `sync_list` | The accepted entries of the phone list |
| `sync_outbox` | One row for each item that waits: type, id, time |
| `sync_sent` | Own changes with their number, header, box, `box_hash` and state |
| `sync_sends` | Own sends: first number, hashes, signature |
| `sync_chain` | For each phone: number, change hash and change id |
| `sync_versions` | The known changes of each item: ids, parents, place, and the content while a decision waits |
| `sync_phones` | The last number and the last hash of each other phone |
| `sync_inbox` | Received changes that wait for a selection in SINK-7 or for a missing wallet or category |
| `sync_problems` | Damaged, missing and waiting changes |
| `sync_notices` | Notices about the phone list (decision 13) |

Migration 005 also adds the column `shown_name` to the wallets, categories and favorites (decision 24).

Queries that use `rowid` for the order of equal dates must use the id. `rowid` is different on each phone.

### 6. The send queue is a separate table

`docs/architecture.md` says that the rows of `change_log` are the queue. This is not sufficient: `change_log` has no state of a send, and the removal after 30 days deletes its rows. The app would then lose a deletion that was not sent.

- `saveHistory` is the one function that each write already calls. It also puts the item in `sync_outbox`, in the same transaction. `removeExpiredRecords` does not call it, so it gets its own code (decision 9).
- An item is in the queue one time. Two offline edits of "Kopi" make one change with two history rows. "Belum terkirim" counts the items that wait or that the server did not confirm.
- Changes from the server do not go through `saveHistory`. They do not go back into the queue.
- At the first start, the app puts all wallets, records, own categories, changed built-in categories and favorites in the queue. The trash and the history go too. A built-in category that never changed is not sent.
- Without a copy, the queue is not used. After a sign-out with "Keluar dan simpan di HP", the queue continues to collect.

One sync at a time, in this order:

1. Read `GET /account`. Stop when the copy is different (decision 17).
2. Get new entries of the phone list and new keys. Check the entries before any change (decision 13).
3. Send own changes that the server lost or asks for.
4. Take up to 100 items from the queue. In one transaction, give each a change id and the next own number, and keep the content in `sync_sent`.
5. Lock them outside the transaction, with the newest data key and the newest list entry. Sign the send one time. Save the locked bytes and the signature before the send.
6. Send. After an answer, mark them as confirmed.
7. Get changes until the last place. Do the checks of decision 11 and open each page outside the transaction. Then write the page and the last place in one transaction.
8. Save the time when the queue is empty and no page waits.

A repeat always sends the bytes that are in `sync_sent`. A second tap on "Sinkronkan sekarang" joins the sync that runs. The app syncs at the start, when it comes to the front, 2 s after a write, when the internet comes back, and each 60 s while it is open. After an error it waits 2, 4, 8 s and up to 5 minutes, with a random part. "Sinkronkan sekarang" does not wait.

`expo-network` tells if the internet is available. Only this gives the state "no internet". A server that does not answer is a different state.

Not used: one queue row for each edit, because it makes more versions and more questions for the user. Not used: a background task as a promise, because Android gives no exact time.

### 7. A repeated send

The server does this for each change. It checks the hashes and the signature before the transaction. The other steps are in one transaction:

1. The change id exists with the same change hash: give the first answer again. Store nothing, if it is not a repair.
2. The change id exists with a different change hash: refuse the request.
3. The key number is not the current one: refuse the request with `key_replaced`. Two changes can have an old number: a repeat that the server confirmed before, and a change that fills a gap up to the checkpoint for this key (decision 18).
4. The own number is not the next number of this phone, and it does not fill a gap: refuse the request.
5. The phone is held (decision 13), or the header names a list entry that the server does not have: refuse the request.
6. Store the send one time and the change with the next place.

The check of the id comes before the check of the key. Without this order, a lost answer and a new key together could make a double change.

After `key_replaced`, nothing of the request is stored. The phone gets the new key and locks the same content again, with the same change id and own number, a new nonce and a new send.

### 8. Versions and decisions by the user

Each change has the ids of the versions that it replaces, its **parents**. This is the base version of SINK-5. It is in the locked part.

- A version is **open** when no known change replaces it.
- One open version: this is the item.
- More than one open version with different values: the app asks the user.
- The app shows the version that the server received first. It starts at the first version and always goes to the replacement with the lowest place, until there is no replacement. The clock of a phone has no effect.
- An own change that is not sent yet comes after all received changes.
- When a permanent removal of the item is known, the app shows the open version that is not deleted and that the server received first.
- **The app asks for each type of item: records, wallets, categories and favorites** (owner decision 141). The page shows all open versions, also when there are three or more.
- The selection of the user is a new change. Its parents are all open versions. Thus it closes the question on each phone. It also has one history row for each version that the user did not select. Thus the history has all versions.
- Two different selections make two open versions again. The app asks again.
- Equal values do not make a question. The comparison does not use `updated_at` or the last use of a favorite. The highest time of the last use wins.

For a deletion against a change, the app asks also. Until the answer, the changed version stays visible with a mark (owner decision 141). When two or more versions are not deleted, the app shows the one that the server received first.

**Measured**: a model of these rules ran 390,000 random cases for one item with 3 phones, lost answers, half sends, restored servers, deletions and permanent removals. After the sync, all phones and one new phone had the same item, the same open versions and the same question each time. About 11% of the cases had a question. As a control, the same test with one rule removed failed in 47 of 3,000 cases. The first versions of the rules failed too, and this gave the two rules for the removal list in decision 9. The model is not the app code. The app needs the same test.

After each page, the app checks the rules of stage 1 that two phones can break together:

- A wallet in the archive with a balance that is not zero becomes active, and the app tells the user (owner decision 72).
- When no category of a type is active, the first category becomes active again.
- A record whose wallet or category did not arrive waits in `sync_inbox`.
- The app calculates the shown names again (decision 24).

**The balance date after a sync.** The selection of a version, or a record that another phone made offline, can put the first record of a wallet before its stored balance date. Owner decision 73 forbids this for one phone. The app does not write a change for it, because two phones could then make a question that no user caused. The app calculates the balance date when it reads the wallet: it is the earlier one of the stored date and the date of the first record that is not in the trash.

- All pages and all checks take the calculated date. The decision page shows the stored date of each version, so that the user can see the difference between them.
- The opening amount and the balance stay the same, because the balance is the opening amount and all records.
- When the user saves the wallet without a change of the date, the stored date stays. A new date is a normal change of the wallet.

Not used: "the last write wins", because it loses a version without a question. Not used: a comparison in the server, because the server cannot read the values, and after a restore it would refuse correct changes. Not used: a mix of fields, because the spec forbids it.

### 9. Deletion, trash and permanent removal

A deletion of a record is a normal change with `deleted_at`. The record is in the trash of each phone with the same date.

After 30 days, or when the user deletes a favorite, the phone sends a **removal**. It is a small change without the old values. In one transaction, the phone deletes the row, its history and its stored boxes, and puts the removal in the queue.

- The header of a removal has a list of the change ids that the server must empty. The list has each version that the phone knows and each parent of these versions. The server deletes only these boxes. A change that the phone did not know stays.
- One header has at most 4,096 ids. A longer list needs a second removal.
- A version in this list is never open. This is necessary because a new phone cannot read the parents of an empty change.
- The removal names the deletion that it completes. A restore that knew this deletion wins without a question. This is the scenario "A restore from day 29 arrives on day 31". The phone with the record then sends it again with its complete history.
- A change that did not know the deletion makes a question (SINK-6). When the user keeps the record, the phone that made this version sends it again with its complete history.
- A record with a question is not removed.
- When the deletion itself was never sent, the removal takes its place. No other phone keeps the record by mistake.

A phone accepts an empty change only when an accepted removal has its id in the list, or when a note closes it (decision 18). Otherwise it is a missing change. For this reason a new phone shows no false message.

The headers stay for the life of the copy. Each has 180 bytes or more and no readable value. The chain and the signatures need them.

### 10. The history of a record

A change has the complete new values and the history rows that were not sent before. A row has its `entry_id`, the time and the values before the edit. The values after the edit are the next row or the present values.

The app adds a history row one time, by its `entry_id`. The order is the time and then the id. A wrong clock can change the order of two history rows, but not the values of the record.

### 11. The format of the locked data

This decision and decisions 13 to 16 give the exact bytes. The server and the app can be made separately from them. `examples/format-1.json` in this folder has fixed examples that must be accepted and examples that must be refused. Two separate programs, one in JavaScript and one in Go, gave the same result for each example.

**General rules**

- Numbers are unsigned and big-endian. `u16` has 2 bytes and `u32` has 4 bytes. `‖` puts bytes one after the other.
- An id is a random UUID. It has 16 bytes in the binary data and 36 characters (small letters and hyphens) in JSON.
- SHA-256, HMAC-SHA256 and HKDF-SHA256 give 32 bytes, if no other length is given. HKDF is written as `HKDF(secret, salt, info, length)`.
- The header, the list entry and the messages have a fixed binary form and not JSON. JSON permits different bytes for the same values, and two JSON readers can take a different value when a name comes two times. The binary form is also smaller: 180 bytes and not about 420.
- The content in the box is JSON, because only the app reads it.

**Prefixes (F5).** Each message has its own prefix: the ASCII text and then one byte with the value 0. Because of this last byte, no prefix is the start of a different prefix. The prefixes are the same for all format versions.

| Use | Prefix |
|---|---|
| Ed25519 signature | `financement/v1/send`, `financement/v1/list`, `financement/v1/code`, `financement/v1/session` |
| HMAC message | `financement/v1/item`, `financement/v1/approval` |
| HKDF `info` | `financement/v1/changes`, `financement/v1/items`, `financement/v1/old-key`, `financement/v1/key-check`, `financement/v1/key-box`, `financement/v1/code-keys` |
| Hash | `financement/v1/code-check` |

In the text below, `label(send)` is the prefix `financement/v1/send` with its last byte.

#### The envelope (F2)

The envelope is the header, the chain and the signature of the send. It is **frozen**: a later format version must not change it.

**Header**: 180 bytes and 16 bytes for each id in `removes`.

| Offset | Length | Field |
|---|---|---|
| 0 | 4 | `FNCH` in ASCII |
| 4 | 2 | `format`, now 1 |
| 6 | 16 | `account` |
| 22 | 16 | `copy` |
| 38 | 16 | `change`, the id of this change |
| 54 | 32 | `item`, the locked number of the item (below) |
| 86 | 16 | `phone` |
| 102 | 4 | `number`, the next number of this phone, from 1 |
| 106 | 32 | `previous`, the change hash of the number before. 32 zero bytes for number 1 |
| 138 | 4 | `key`, the number of the data key |
| 142 | 4 | `list_number`, the newest list entry that the sender knows (F3) |
| 146 | 32 | `list_hash`, the hash of this entry (F3) |
| 178 | 2 | the number of ids in `removes`, at most 4,096 |
| 180 | 16 each | `removes`, the change ids that a permanent removal makes empty |

A format above 1 can have more bytes after `removes`. The hash also protects these bytes. In format 1 they are not permitted.

**Box**: `nonce (12) ‖ AES-256-GCM ciphertext ‖ tag (16)`.

- Key: `HKDF(data key, copy, label(changes), 32)`.
- Nonce: 12 new random bytes for each lock. NIST permits at most 2^32 locks with one key for such nonces [S5]. An account does not come near this number.
- Additional data: the exact header bytes.

**Chain.**

```text
box_hash    = SHA-256(box)
change_hash = SHA-256(header ‖ box_hash)
previous    = change_hash of the same phone with number - 1
```

**Signature of a send (F1).** A phone sends 1 to 100 changes with consecutive numbers. It signs one time for each send, with its Ed25519 key:

```text
label(send) ‖ account ‖ copy ‖ phone ‖ first number (u32) ‖ count (u16)
  ‖ change_hash of each number, from the first to the last
```

This is different from the text of F1, which signs only the last number and hash. The reason is the scenario "The changes stay missing" of `sync`: when the server lost number 2 of 3, HP A must still get numbers 1 and 3. The header of number 2 is lost, so nothing connects number 1 to a signature of number 3. With all hashes in the signature, each change has a proof without the others. The cost is 32 bytes for each change. One signature for each change has the same guarantee, but it costs 100 signature checks and not one for a full send.

The chain is still necessary. It connects a change to a checkpoint.

#### The content of format 1

```text
plaintext = length of the JSON (u32) ‖ JSON in UTF-8 ‖ zero bytes
```

The size of the plaintext is the smallest level that is sufficient: 2,048, 4,096, 8,192 and so on, up to 262,144 bytes. The first level gives a box of 2,076 bytes.

| JSON field | Meaning |
|---|---|
| `type` | `wallet`, `category`, `record`, `favorite`, `phone` or `note` |
| `id` | The id of the item |
| `parents` | The ids of the changes that this version replaces (decision 8) |
| `seen` | For each other phone: its id and the last number that this phone saw (decision 18) |
| `values` | The columns of the item. `null` for a permanent removal |
| `history` | The history rows that were not sent before (decision 10) |
| `closes`, `ends` | Only in a `note` (decision 18) |

**Locked number of an item.** `item = HMAC(items key, label(item) ‖ type (1 byte) ‖ id)`. The items key is `HKDF(data key 1, copy, label(items), 32)`. The types are 1 `wallet`, 2 `category`, 3 `record`, 4 `favorite`, 5 `phone` and 6 `note`. The items key never changes, so that an item keeps its number. The ids of the built-in categories are public. Without this step, the server could see that a user changed "Makan". A new type needs a new format number.

#### The checks of a receiver (F1, F2, F6)

The app does these checks in this order. It stops at the first wrong one. The codes are the same as in the examples.

| No. | Check | Code | Action |
|---|---|---|---|
| 1 | The header has its first four bytes, the full length for its `removes`, at most 4,096 ids, and no zero in `format`, `number`, `key` and `list_number` | `header_bad` | Refuse |
| 2 | `account` and `copy` are equal to the own values of the phone | `wrong_copy` | Refuse |
| 3 | The hash of the box is `box_hash`. An empty box has no check here | `box_damaged` | Refuse, ask for a repair |
| 4 | The phone knows the entry `list_number` | `list_missing` | Keep, read the list, check again |
| 5 | `list_hash` is the hash of this entry | `list_fork` | Stop the sync and tell the user |
| 6 | `phone` is in this entry | `phone_unknown` | Refuse |
| 7 | `key` is the data key of this entry | `key_wrong` | Refuse |
| 8 | The send has the same phone, and it has `change_hash` at the position of `number` | `not_signed` | Refuse |
| 9 | The signature is correct with the key of the phone **in this entry** | `signature_bad` | Refuse |
| 10 | Find the first later entry with a different data key or without this phone. `number` is not above the checkpoint in that entry (F1) | `after_close` | Refuse |
| 11 | No known change and no checkpoint has a different hash for this number. `previous` agrees with the number before and the number after. The change id has no other hash | `fork` | Refuse and tell the user. The first one stays |
| 12 | When the phone is not in the newest entry, the change connects to a checkpoint without a gap | `wait` | Keep and do not show |

Only after check 12 does the app read `format`. Thus a server cannot use a high number to skip a check.

| No. | Check | Code | Action |
|---|---|---|---|
| 13 | `format` is 1 | `format_new` | Keep the change, stop the sync after this page and ask for an update of the app. Local records continue |
| 14 | Nothing comes after `removes` | `header_bad` | Refuse |
| 15 | An empty box: an accepted removal or a note has this change id (`emptied`) | `missing` | A missing change (decision 18) |
| 16 | The box has 28 bytes or more and opens | `box_bad` | Refuse, ask for a repair |
| 17 | The size is the smallest level, the length fits, all other bytes are zero, the text is UTF-8 and JSON, the type is known and `id` has the correct form | `content_bad` | Refuse |
| 18 | `item`, calculated again from `type` and `id`, is equal to the header (F6) | `item_wrong` | Refuse |

- Check 12 is necessary for a removed phone that works together with the server. Such a phone can sign a false change with an old number for a new phone. The checkpoint has a hash, so the false change cannot connect to it. When the server holds back the numbers between, the change waits.
- A gap in the numbers of a phone that is still in the list does not stop its other changes. The app reports the gap (decision 18).
- The app uses only the header, the box, `box_hash` and the send. The server also returns `place`. All other columns of the server are not part of an answer (F6).
- **The checks of the server.** The server does checks 1 to 11 with its own data before it stores a change. It accepts an empty box only in a repair. It takes its columns from the header only. This keeps errors out of the copy. It does not replace the checks of the app.

**Measured**: for each part of the checks in the test program we removed one part and ran the examples. The examples found almost all removed parts. The others were parts that a different check also covers, and the limit of 4,096 ids. This limit needs a test with a large header.

**Difference between the libraries.** The page of `ed25519` in Go does not name this case [S19]. The test showed that `Verify` accepts a public key of small order, for which a signature without a secret exists. The strict check of `@noble/curves` refuses it. The example `weak-sign-key` shows this. The app must refuse such a key in a QR and in a list entry. In the server it has no effect, because only the owner of the phone can put the key in the list.

#### Sizes and times

| Content (measured, JSON bytes) | Size |
|---|---|
| Favorite, wallet, short expense, adjustment | 468 to 748 |
| Expense with 0, 1, 2 and 3 history rows | 639, 1,156, 1,674 and 2,192 |
| Split of 4 with 0, 1, 2 and 3 history rows | 841, 1,560, 2,280 and 3,000 |
| Transfer with a fee | 1,282 |
| Split of 13 | 1,825 |

The first level is 2 KiB, not 1 KiB. With 1 KiB, a transfer with a fee and an edited expense would have a different size from a new expense. The signature does not change the size of the box.

| Part of one change | Bytes |
|---|---|
| Header | 180 |
| Box, first level | 2,076 |
| `box_hash` | 32 |
| Share of the send | 32, and 64 for each send |

An item above 256 KiB stays on the phone, and the page "Sinkronisasi" tells the user. With names of at most 50 characters this needs hundreds of history rows, and a send has only the new ones.

**Measured** in Node.js 22 for 100 changes of the first level. The shared computer was busy (load 14 to 17 on 4 cores), so these are high values.

| Work for 100 changes | Normal | Without the compiler of the engine |
|---|---|---|
| All hashes before the send, with `@noble/hashes` | 15 ms | 440 ms |
| Lock and open the boxes (native AES) | 12 ms | 30 ms |
| Sign one send | 4 ms | 22 ms |
| Check one send | 10 ms | 19 ms |
| All hashes at the receiver, with `@noble/hashes` | 15 ms | 460 ms |

The hash of one box takes about 2 ms in JavaScript without the compiler. That is about 10 s for 5,000 changes. For this reason, the app must use the native `digest()` of `expo-crypto` for `box_hash` [S6]. The small hashes (header, item) can stay in `@noble/hashes`. One signature check for each full send adds about 1 s for 5,000 changes. **Phone test**: these times on a cheap Android phone.

**Measured** before: 2,000 locks of the same content had 2,000 different nonces. **Phone test**: the same examples with `expo-crypto`, which has AES-GCM with additional data [S6]. Its page does not tell which error a wrong tag gives.

### 12. Libraries for the keys

| Need | Choice |
|---|---|
| AES-256-GCM and random bytes | `expo-crypto` (already in the app, native) |
| X25519 and Ed25519 | `@noble/curves` 2.5.2 |
| HKDF, HMAC, and SHA-256 of small data | `@noble/hashes` 2.5.1 |
| SHA-256 of a box | `digest()` of `expo-crypto` (native). Decision 11 gives the reason |
| Show a QR | `qr` 0.7.2 makes the pattern, and `react-native-svg` (already in the app) draws it |
| Scan a QR | `expo-camera` |

`@noble/curves` had audits in 2023, 2024 and August 2026. The last one was for version 2.3.0 [S7]. Version 2.5.2 is newer than this audit. The version must be exact, and a person must read the changes before each update.

**Measured** in Node.js 22 (the examples of RFC 7748, RFC 8032 and RFC 5869 pass):

| Work | Normal | Without the compiler of the engine |
|---|---|---|
| Lock a key for a phone | 3.4 ms | 5.1 ms |
| Open a key box | 2.4 ms | 3.2 ms |
| Sign | 1.2 ms | 4.1 ms |
| Check a signature | 2.7 ms | 5.6 ms |

The app does this work for the phone list, and signs or checks one time for each send (decision 11). The second column is a weak hint for Hermes. It is not a measurement of Hermes. **Phone test**: the times on a cheap Android phone.

Conditions that the tests showed:

- React Native has no `crypto.getRandomValues`, and the library then stops with an error. The app gives the seed from `expo-crypto` to each function. It does not add a global value.
- Use `ed25519.verify` with `{ zip215: false }`. This is the strict check. Before the app accepts a new signing key, it also refuses a key of small order.
- The library refuses an X25519 key that gives only zeros. The test confirmed it.
- The packages have only ES modules. Jest fails until `transformIgnorePatterns` has `@noble`. The test with this change passes. `qr` also has only ES modules, and it was not tested in Jest.
- JavaScript cannot promise equal times or delete a key from the memory [S7]. An attacker who can measure this is already on the phone.

Not used: `react-native-libsodium` and `react-native-quick-crypto`, because each adds native code for a small number of operations. They are the second choice when the phone test is too slow. Not used: the Signal protocol, because all phones of one user must read the old records. Not used: a copy of HPKE from a package, because it adds one more dependency for one operation. The construction in decision 13 has the same parts, but it is our own composition. An expert must read it (AMAN-9).

### 13. Keys of each phone and the signed phone list

Each phone makes two key pairs: X25519 to receive keys and Ed25519 to sign. A new database file means a new phone.

**Where the keys are.** The session, the private keys and the data keys are in the SQLCipher database. The key of this database is in `expo-secure-store`. Reasons: one transaction can change a key together with the state of the sync, "Mulai baru" cannot mix two sets of keys, and the deletion of the database removes all. A person who can open the database can already read the records. The Tech Lead Manager accepted this on 29 December 2026. A build without SQLCipher does not start the sync, except in tests.

#### The list entry

An entry has 193 bytes, 80 bytes for each phone and 52 bytes for each checkpoint. For example, a new key for 3 phones has an entry of 589 bytes.

| Offset | Length | Field |
|---|---|---|
| 0 | 4 | `FNCL` in ASCII |
| 4 | 2 | `format`, now 1 |
| 6 | 1 | `kind`: 1 start, 2 add, 3 new keys, 4 leave |
| 7 | 16 | `account` |
| 23 | 16 | `copy` |
| 39 | 4 | `number`, from 1 |
| 43 | 32 | `previous`, the hash of the entry before. 32 zero bytes for number 1 |
| 75 | 16 | `signer`, the id of a phone. 16 zero bytes for the recovery key |
| 91 | 4 | `key`, the number of the data key |
| 95 | 32 | `key_check` of this data key |
| 127 | 32 | Ed25519 public key of the recovery code |
| 159 | 32 | X25519 public key of the recovery code |
| 191 | 1 | `p`, the number of phones, 0 to 20 |
| 192 | 80 each | For each phone: id (16), Ed25519 public key (32), X25519 public key (32) |
| 192 + 80p | 1 | The number of checkpoints |
| 193 + 80p | 52 each | For each checkpoint: id of the phone (16), last number (u32), change hash of this number (32) |

```text
entry_hash     = SHA-256(entry)
signature      = Ed25519(key of the signer, label(list) ‖ entry)
code_signature = Ed25519(new recovery key, label(code) ‖ entry)     kinds 1 and 3 only
key_check      = HKDF(data key, copy, label(key-check), 32)
```

- The phones keep the order of the entry before. A new phone is the last one.
- **Checkpoints (F3).** An entry has one checkpoint for each phone of the entry **before** it, in the same order. The first entry has none. A phone without a change has number 0 and 32 zero bytes.
- The signer uses its own verified chain for the checkpoints. It first completes a sync. An entry that the recovery key signs copies the last checkpoints of the earlier entries, because the new phone did not read a change yet.

**What each kind can change.** All other fields must be equal to the entry before.

| Kind | Signer | Permitted change |
|---|---|---|
| 1 start | The one phone in the entry | Only entry 1. One phone, data key 1 |
| 2 add | A phone in the entry before, or the recovery key | One new phone at the end. The id and the two keys were never in the list before |
| 3 new keys | A phone that is in the entry before and stays | Zero or more phones go away. The key number is one higher, and `key_check` and the two recovery keys are new |
| 4 leave | The phone that leaves | Only this phone goes away. The keys stay |

This table is F4: only kind 3 can remove a different phone, and it always brings a new data key and a new recovery code. A phone that leaves deletes its own keys, so the keys can stay.

**The checks of a receiver.** The order is fixed, and the codes are those of the examples.

| No. | Check | Code |
|---|---|---|
| 1 | First four bytes, `format` 1, at most 20 phones, exact length | `entry_bad` |
| 2 | `account` and `copy` are the own values | `wrong_copy` |
| 3 | The next number and the correct `previous` | `order_bad` |
| 4 | The signer is in the entry before (entry 1: in itself), or it is the recovery key of the entry before and the kind is 2 | `signer_unknown` |
| 5 | `signature` | `signature_bad` |
| 6 | No phone comes two times, no signing key has a small order, and the kind permits each change | `rule_bad` |
| 7 | Kinds 1 and 3 have a correct `code_signature` with the recovery key in this entry. Kinds 2 and 4 have none | `code_signature_bad` |
| 8 | The checkpoints have the correct phones and order. No number is lower than an earlier checkpoint of this phone, and an equal number has the same hash. The recovery key changes no checkpoint | `checkpoint_bad` |

- A wrong entry stops the sync, and the phone keeps its old list. A phone never accepts a lower number or a different entry with the same number. When the format of an entry is above 1, the app asks for an update. An entry cannot be skipped.
- The first trust comes from the own start (entry 1 of this phone), from the code (decision 14) or from the QR (decision 15).
- The server does the same checks, without the check of a small order. It accepts only the next number. When two phones change the list at the same time, the second gets the new list and does its step again. For a new recovery code it does not repeat by itself. It tells the user.
- For kinds 3 and 4, the server also compares each checkpoint with its last number of this phone. A lower number, or an equal number with a different hash, gives `checkpoint_old`. The signer then gets the missing changes and tries again. Without this check, a correct change of another phone could be closed by mistake.
- After an entry, the next number of a phone is one above the higher of its last number and its checkpoint. The server accepts the numbers below it only to fill a gap (decision 18).
- A phone locks keys only for phones on the list that it checked. It does not use the table `phones` of the server.

#### Key boxes and old keys (F5)

**Key box**, 92 bytes: `E (32) ‖ nonce (12) ‖ ciphertext (32) ‖ tag (16)`. It locks one data key for one phone or for the recovery code.

```text
E       = public key of a new X25519 pair, one for each box
context = label(key-box) ‖ account ‖ copy ‖ key number (u32)
          ‖ receiver (16, zeros for the recovery code) ‖ E ‖ X25519 public key of the receiver
key     = HKDF(X25519 shared secret, copy, context, 32)
additional data = context
nonce   = 12 new random bytes
```

**Old data key**, 60 bytes: `nonce (12) ‖ ciphertext (32) ‖ tag (16)`. A new data key locks the one before it.

```text
key             = HKDF(new data key, copy, label(old-key), 32)
additional data = label(old-key) ‖ account ‖ copy ‖ old key number (u32) ‖ new key number (u32)
nonce           = 12 new random bytes
```

A receiver refuses a different length, a shared secret with only zeros and a box that does not open (`box_bad`). It then compares `key_check` of the opened key with the list entry of this key number. A difference gives `key_wrong`. Thus a key box from the server cannot put a false key in the app.

#### Connect a session

After the sign-in, a phone on the list signs `label(session) ‖ account ‖ copy ‖ phone ‖ SHA-256(session token)`. The server then connects the session to the phone and ends the earlier sessions of the same phone. Without this step, the session can only do the requests with "Phone: no" in decision 3. Thus a person with only the password cannot send, read or add a phone (SINK-16, SINK-19).

#### Removal and sign-out of a phone

- **"Lepas" (SINK-23, owner decision 140).** The page shows the phones of the list with their names. The user enters the password (F9), gets a new recovery code and types a part of it again. Then the app sends one entry of kind 3 without this phone. In the same transaction, the server stores the entry, removes the key boxes of the old number and ends **all** sessions of this phone (F7). It first writes their token hashes to `removals.db`.
- During the 10 minutes of the password permission, the server refuses new changes of the phone that the user removes (`phone_held`). Without this, a stolen phone could send without a stop, and each new entry would have an old checkpoint. When the permission ends without an entry, the phone can send again.
- **"Keluar dan hapus dari HP" with internet.** The phone sends an entry of kind 4. The server deletes its key box and ends its sessions in the same transaction.
- **A sign-out without internet (F12).** The phone keeps only its session token and the address of the server. Later it sends one `DELETE /sessions/current`, with no body and no record. It repeats this message only until the server answers. For "Keluar dan hapus dari HP", the new empty database holds the token, and the keys and the records are deleted immediately. The phone stays in the list without keys, and the user can remove it with "Lepas". After "Keluar dan simpan di HP", a new sign-in of the same phone also ends the old session.

#### Notices on the other phones (F8)

Each phone compares a new correct entry with the one before it. It shows a notice when a phone was added, when a phone was removed or left, and when the recovery code was replaced. The notice comes from the checked list and not from a text of the server.

- The phone that made the entry does not show it. A new phone shows no notice for entries before its own.
- The name comes from the item `phone`. When it is not there, the text is "HP lain".
- A notice stays in the table `sync_notices` until the user reads it.

### 14. The recovery code

**Bytes.** The code has 16 random bytes and the first 12 bits of `SHA-256(label(code-check) ‖ the 16 bytes)`. These 140 bits make 28 symbols of 5 bits, from the highest bit, with `0123456789ABCDEFGHJKMNPQRSTVWXYZ` [S17]. The app shows 7 groups of 4 with one space between them. It accepts small letters and all or no spaces. It refuses a different length, the letters I, L, O and U, and a code with wrong check bits. Wrong check bits find all but about 1 of 4,096 typing errors.

```text
keys = HKDF(the 16 bytes, account ‖ copy, label(code-keys), 64)
bytes 0 to 31   secret of the Ed25519 recovery key
bytes 32 to 63  secret of the X25519 recovery key
```

A slow password hash is not necessary, because nobody can guess 128 random bits.

- The app shows the code and asks for two random groups. Before the correct answer, the server has no copy (SINK-15). The app then sends the first list, the key boxes and the first changes.
- The code is in the database of the phone until the server confirms. Then the app deletes it.

**The code also approves the list.** The entry that brings a new code has `code_signature`. A new phone with the code checks all entries from number 1. It accepts the list only when the newest entry of kind 1 or 3 has the two public keys of this code. Without this signature, the server could make its own list and its own data key, and lock both for the public key of the code. The new phone would then lock new records with a key that the server knows.

**Open with the code.** The phone checks the list, opens the key box of the code and adds itself with an entry of kind 2. The recovery key signs this entry. The app first checks the internet. Then it uses the 12 bits to find a typing error.

**A new code (SINK-19).** The user enters the password. The server gives a permission that works one time for 10 minutes. The app shows the new code, and the user types a part of it (Q-10). The old code stops immediately after this step: one request sends

- a new entry of kind 3 with the new recovery keys and the next key number,
- the new data key for each phone on the list and for the new code,
- the old data key, locked with a key from the new data key.

The server deletes all key boxes of the old number in the same transaction. The old code then opens nothing on the server. When the answer does not arrive, the phone reads the list. The hash of the last entry tells which code is valid. The same step with one phone less is "Lepas" (decision 13).

The text must not promise too much. A person who already has the old code and its key box can still open the changes with the old keys.

### 15. A new phone with a QR

1. HP B makes its keys, a join id and a secret of 16 random bytes. It sends the join id, its phone id and its public keys. The server gives 5 minutes.
2. HP B shows the QR. It is `FIN1` and then base64url without padding of these 144 bytes: `account (16) ‖ copy (16) ‖ join id (16) ‖ phone id (16) ‖ Ed25519 public key (32) ‖ X25519 public key (32) ‖ secret (16)`. This makes 196 characters. It is not a link. The server never gets the secret.
3. HP A reads the QR. It refuses a different beginning, a different length, a different account or copy, and a signing key of small order. It asks the user to confirm and to enter the password (F9).
4. HP A completes a sync. Then it signs an entry of kind 2 with the keys **from the QR**, and sends it with the key box for HP B and the approval:

   ```text
   approval = HMAC(secret, label(approval) ‖ account ‖ copy ‖ join id
                           ‖ number of the new entry (u32) ‖ entry_hash)
   ```

5. The server accepts the join one time, only before its end and only for the same account.
6. HP B calculates the approval again with its own values, checks all entries up to this one, and opens the key box. Then it opens the old keys and gets the changes.

The keys come from the screen and the approval comes back with the secret. Thus the server cannot put its own phone or its own list between the two phones.

**Checkpoints in the approval (F3).** The approval does not repeat the last number and hash of each phone. It has the hash of the new entry, and this entry has the checkpoints of all phones, also of HP A. The guarantee is the same with less bytes and one rule less. HP B must have each checkpoint after the first complete read. When a change below a checkpoint is missing, HP B tells the user that a part did not arrive (decision 18).

`expo-camera` asks for the permission only when the user opens the scan. Its setting `recordAudioAndroid` must be `false`, because the default adds the microphone permission. **Phone test**: show and scan the QR.

**No usage data from the scanner.** On Android, `expo-camera` reads the QR with Google ML Kit. The images and the content of the QR stay on the phone, but ML Kit sends usage data to Google: the phone model, the app name and version, an id of the installation, times and error codes (https://developers.google.com/ml-kit/terms and https://developers.google.com/ml-kit/android-data-disclosure). The consent text of decision 4 does not name this. For this reason, a config plugin removes the components of `com.google.android.datatransport` from the merged manifest. The scan must still operate, and a test must show that the app makes no connection to Google. If this is not possible, the owner selects between a different scanner and a clear text for the user.

**The QR has no name.** The page before the approval cannot show the model of HP B, because the QR has only the 144 bytes above and a name from the server has no proof. The page says "HP baru". After the approval, HP A shows the name when the item `phone` of HP B arrives. Until then it says "HP baru".

Not used: only an id in the QR, because HP A must then trust the keys from the server.

### 16. Replacement of the data key

| Event | New data key |
|---|---|
| New recovery code | Yes |
| Removal of a different phone | Yes, always with a new recovery code (F4) |
| A phone leaves at its own sign-out | No |
| Password reset or sign-out of all devices | No. It ends the sessions only |
| New phone | No |

- A new key locks only new changes. Old changes keep their key number. The new key opens the old keys, one after the other.
- **An old key closes (F1).** The entry with the new key has the last number and hash of each phone. All phones refuse a later number with the old key (`after_close`).
- An own change at or below the checkpoint keeps its bytes. The entry does not cover an own change above it, so the phone locks this change again. The change id and the number stay. The key, `list_number`, the nonce and the send are new.
- **An own change above the checkpoint without a box.** The phone cannot lock the content again, because a permanent removal deleted it or because the 35 days are over. The phone makes a new header with the same change id, item, number and `removes`, and with the new key and list entry. It keeps the old `box_hash` and sends an empty box. Thus the numbers stay without a gap and the later changes keep their numbers. The receiver takes the empty box as correct when an accepted removal has this change id. When no removal has it, the phone also sends the present version of the item and a note with `closes` (decision 18). The server accepts a new number with an empty box only after a restore, and this case occurs only then.
- When the own chain has a different hash at the checkpoint, the phone stops the sync and tells the user.
- A reset does not change the key, because the person with the new password cannot open the old key. If the server permitted it, a stolen email would lock out the owner.
- Unsent changes are not locked until the send. They always use the current key.

### 17. States of the phone

`sync_state` has one of these states: `signed_out`, `email_not_proved`, `no_consent`, `code_not_stored`, `locked`, `join_question`, `active`, `stopped`, `copy_replaced`, `sign_in_again`, `update_needed`, `list_problem`.

- **Second set of records (SINK-7).** The phone gets and opens all changes into `sync_inbox` and counts them. It writes nothing in the records and sends nothing. "Gabungkan" writes the received items and fills the queue in one transaction. "Batal" keeps the state `join_question`. Equal names get a number (decision 24).
- The comparison uses the local ids. The same id with the same values is one item. When the phone has only items that are also in the account, the app does not ask.
- **Sign-in to a different account.** The phone deletes the sync state and makes new keys. Its records are then its own records, and the app asks as in SINK-7.
- **Copy stopped or started new on another phone.** The `copy_id` is missing or different. The phone keeps its records and its queue, tells the user and sends nothing.
- **Session ended.** The server answers with a reason: `password_changed`, `signed_out_everywhere`, `phone_removed` or `account_deleted`. It finds the reason in the list of removals (decision 20). The phone sends its random account id for this.
- **App too old (`update_needed`).** A change or a list entry has a higher format number. The sync stops, the page asks for an update, and local records continue. The phone keeps the received change and reads it after the update.
- **Problem with the list (`list_problem`).** A list entry is not correct, or two phones know a different entry (`list_fork`). The sync stops, and local records continue.
- **"Keluar dan hapus dari HP"** makes a new empty database first and then deletes the old file and its key.
  - Before the app changes to the new file, it saves the number of the old file in the key store as "to delete". After the change, it erases the tables, closes the old database, deletes its file and its key, and removes this number.
  - When the app stops in the middle, the next start completes the deletion. When the number is the number of the current file, the change did not occur: the app only removes the number and deletes nothing.
  - "Mulai baru" for a file that the app cannot read does not save this number. Thus that file stays, as in stage 1.
- **Account deleted (owner decision 143).** The user selects "keep" or "delete" for the records on this phone. The phone stores the selection before the request. It deletes the records only after the server confirms the deletion, or answers `account_deleted` to a repeat. When the server cannot be reached, nothing is deleted. The other phones keep their records and go to `signed_out`.
  - "Delete" uses the same steps as "Keluar dan hapus dari HP": a new empty database, and then the deletion of the old file and its key. The state "account deleted" goes to the new database in the same step, so that the last page still opens after a stop.
  - Before the app fills the new file, it saves the number of the new file in the same "to delete" list. The change to the new file removes this number from the list. After a stop or an error before the change, the next start thus deletes the new file and its key. The app never deletes the file that the key store names as the current one.

### 18. Damaged and missing changes

Each change has the next number of its phone and the hash of the change before it. Each change also tells the last number that the phone saw from each other phone. This number (`seen`) is only a hint for a message. The checkpoints of the list are the proof.

| What the phone finds | What it does |
|---|---|
| The box does not open, or a hash is wrong | Refuse this change only, continue with the others, ask for a repair and tell the user |
| A known change comes with a different content or an old box | The same |
| A number is missing after all pages, also below a checkpoint | Keep the later changes and tell the user the name of the source phone |
| Another phone saw a higher number than the server has | Wait 24 hours and then tell the user, because the source phone can still send |
| Two changes with one number | Refuse the second and tell the user |

**Repair.** The server tells each phone which own numbers are missing and for which a repair was asked. The phone sends the stored bytes again, with the first send and its signature. The server accepts a repair only when the hash is equal to the stored one, or when it fills a gap and connects to the numbers around it. The change gets a new place, so that each phone gets it. When it arrives, the message goes away.

A phone keeps the header, `box_hash` and the send of its own changes for the life of the copy, about 250 bytes for each change. It keeps the boxes for 35 days after the confirmation, longer than the oldest backup.

**Notes.** Some changes can never come back complete. A locked change of the type `note` closes them. A note has its own new id and no parents. A receiver accepts a note only from a phone in the newest entry. A note from a different phone is not refused, because its number is part of the chain. It only closes nothing, so it has no code. When the phone of a note leaves the list, the gap is open again. A phone in the list that has the changes then does the step of the table again with its own note. When no phone has them, the message about the missing part shows again. No record changes.

An empty box can arrive before its removal or its note, also on an earlier page. The app keeps such a change in `sync_problems` and decides only after the last page.

| Field of the note | Use |
|---|---|
| `closes`: change ids | The box is gone, but the header is not. The source phone sends the header and `box_hash` with an empty box, the present version of the item as a new change, and the note. The receiver takes an empty box with this id as correct |
| `ends`: phone id, number, change hash | The numbers after this one, up to the checkpoint, are lost, and the source phone is gone. A phone that has one of these changes sends the present item as its own change, and then the note. The receiver stops to wait for the gap |

**A checkpoint below a known number.** After a restore, a phone without the lost changes can make an entry with a new key. Its checkpoint can then be lower than a number that a third phone already accepted. The third phone keeps these versions by their change id and forgets the chain above the checkpoint. The source phone locks the same changes again (decision 16), and they get the same ids. When the source phone was removed, the third phone puts these items in its own queue.

The name of a phone is an item of the type `phone` with the model name of Android, cut to 50 characters. When it is not there, the text is "HP lain".

**Limits: what the checkpoints prove, and what they do not prove (F3).**

- A phone that knows a list entry finds each lost or changed number up to the checkpoints in this entry. Two phones with a different list find it with the first change, because each change has the hash of the newest entry.
- With a QR, HP B gets the newest entry from HP A. The server cannot show HP B a state from before this entry.
- **With only the code, a new phone cannot know the newest entry.** A server can show an old list together with the old changes of that time. The new phone then has correct but old data. The other phones find the difference at their next sync, because the old list has a lower number.
- A server that holds back all new changes after the last checkpoint looks the same as a phone without internet. The page shows the time of the last sync, but the app cannot prove the reason.

### 19. Account, password, session and links

**Password.** Argon2id with 19 MiB, 2 rounds and 1 lane. This is a minimum of OWASP [S8]. At most 2 calculations run at the same time. **Measured**: 43 ms (95%: 78 ms) and 43 MB for the process.

- The length is 15 to 128 Unicode characters, after NFC. NIST has 15 as the minimum for a password alone, and asks for a comparison of the complete password with a list [S9].
- The server refuses a password on a local list, a repeated short part, a simple sequence and the email. The three examples of the spec are in the tests. The licence of the list must be checked before it goes into the repository. The app checks the length first. The server decides.

**Limit for wrong passwords (AMAN-4).** The key for a sign-in is HMAC of the email, with a server secret. An email without an account uses the same table and the same Argon2id calculation.

- The server adds the attempt before it checks the password. A correct password deletes the row. Thus parallel requests cannot get more attempts.
- At the fifth failure, the wait is 15 minutes from this failure. The server does not check a password during the wait. After the wait, the count starts at zero. A failure older than 15 minutes does not count.
- **A separate counter for a signed-in phone (F11).** `POST /password-checks` from a phone in the list has its own counter for this session. The limit is the same: 5 failures and 15 minutes. Thus a person who knows only the email cannot stop a removal or a new code. A session of a phone that is not in the list uses the counter of the email.
- A reset by email ends the wait of the email (decision for Q-8). OWASP also recommends this way out [S10].
- Sessions that exist continue. A person who knows the email can start the wait again and again, but cannot stop the records on the phone or a signed-in phone.

**Session.** A random token of 32 bytes. The server stores only its SHA-256. A new connection of a phone ends its earlier sessions (decision 13). The session ends after 180 days without use. The server writes the last use at most one time each day. Not used: JWT, because the server must end a session immediately.

**Links.** A random token of 32 bytes, stored as SHA-256.

| Link | Valid | Use |
|---|---|---|
| Reset | 1 hour | One time. A refused password does not use it. A new link makes the old one invalid |
| Proof of the email | 24 hours (decision for Q-9) | A second use changes nothing. The user can ask for a new link |

- The base address is a setting. It does not come from the `Host` header [S11].
- The token is after `#`. Thus it is not in a request line, a log or a referrer.
- The proof page sends the token to the server and shows the result. It works on each device.
- The reset page has a button that opens the page "Buat kata sandi baru" in the app with `financement://`. Another app can use the same scheme. Android App Links with a real domain must replace it before users can reach the server [S12].
- `POST /password-resets` puts the email in a list in the memory and answers immediately. A worker then looks for the account. Thus the time of the answer does not show an account. Each email gets at most 3 links in one hour, and the answer stays the same.
- A reset ends all sessions and links of the account in one transaction. It does not sign the user in.
- The local mail is one file for each email, with permission 0600, in a folder outside the repository. A start with a different mail setting stops with an error.

**An account that exists (decision for Q-7).** The page "Buat akun" gives a direct answer that the email has an account. The same answer for each email is not possible, because a new account is signed in immediately. The server permits at most 10 new accounts in one hour for each address. The address stays only in the memory. The reset page still gives the same answer for each email. The remaining risk is in the part "Risks".

### 20. Delete, and do not let it come back

`DELETE /copy` deletes the changes, the phone list, the key boxes and the joins. `DELETE /account` deletes all rows of the account. A second request gives the same result.

- **Password (F10).** Both requests need a permission for this action (decision 3). A locked phone can still start again immediately: the user confirms, enters the password, and the app sends `DELETE /copy` and then `POST /copy`.
- **Email.** After the deletion, the server sends a notice to the email. It has the time and the action, and no record. The server reads the address before the deletion and sends after the commit. When the server stops between the two steps, the notice can be lost.
- **Remaining risk.** A person with the password can delete the server copy, also without a phone of the user. The phones keep their records, and the notice tells the owner. The deletion gives no access to the records.
- The records on the phone follow the selection of the user (decision 17, owner decision 143).

A backup from before the deletion still has the data. For this reason, the server keeps a second small encrypted file, `removals.db`. It has no email and no content:

| Kind | Stored value | Effect after a restore |
|---|---|---|
| Account, copy | SHA-256 of the random id | Delete it again |
| Session, also those of a removed phone | SHA-256 of the token | Delete it again |
| Password | Account hash and time | The old password does not work. The user makes a reset |
| Phone list | Copy hash, list number and entry hash | Give no key boxes, accept no new entry and refuse changes with an unknown entry, until a phone sends the newer list. Thus an old recovery code and a removed phone stay out |

- For an account, a copy and a session, the server writes this file first and then deletes. At each start, it does the open deletions again.
- For a new list entry, the server writes this file immediately after the commit. At each start it compares the two. When the database is newer, the server stopped between the two steps, and it corrects this file. When this file is newer, the database comes from a backup.
- A phone sends the newer entries again with their signatures. The server accepts them without a permission only when the last one has the number and the hash in this file. The phone also sends new key boxes for all phones of the list and for the recovery key, and the locked old keys. It can make them again, because it has the data keys and the public keys.
- The backup always takes the newest `removals.db`. A restore uses the rows of the two files together, so a row in one of them is sufficient.
- One step after a restore can have more than one entry. The phone proves with its session signature that it is in the last entry. A body for the list can have 2 MiB for this reason.
- When the server accepts the newer list, it deletes the changes of a phone that are above the last number in an entry that closes them.
- After a restore, the links in emails and the permissions from before are not valid.
- A row stays for 180 days, longer than the backups.

### 21. Backup, restore and restore test

**Backup.**

1. `VACUUM INTO` makes a snapshot with the same encryption, in a new file. SQLite gives a consistent state while the server works [S13].
2. `age` locks the snapshot with a public key. The private key is not in the server folder. The program uses the post-quantum keys of `age`, because version 1.4.0 gives a warning for the old type [S14].
3. The program writes to a temporary name, calls `fsync`, gives the final name and deletes the snapshot.

The key of the database is also stored, locked by `age`, next to the backups. Without it, a backup cannot open.

**Time (decision for Q-5).** One backup each hour for 48 hours, and one each day for 30 days. The text for the user is "paling lama 30 hari". In this stage, the backups are on the same computer. They do not help when the disk is lost.

**Restore.** The command makes a new folder. It never writes over the active database.

The command stops when the server uses the database.

1. Open the `age` file completely. Use the result only when the end is correct.
2. Run `integrity_check` and `foreign_key_check`, and compare the numbers of rows.
3. Do the open deletions of `removals.db`.
4. Write a new generation.
5. A person changes the setting to the new folder and starts the server.

Step 1 is important. **Measured**: for a changed file, `age` gave 13 MB of data before it gave the error. A copied file without the check of the end would be a damaged database.

**After a restore, the phones repair the server.** A phone sees the new generation, or a last place that is higher than the server has. It sends the newer entries of the phone list first. Then it reads `own` in the answer of `GET /copy/changes`. It must use `missing` and not only `next_number`, because the server can have a later change and not an earlier one. It sends these changes, with their first signatures and in the original order. A change without a box goes with an empty box. Then it gets all changes from the start. It knows most of them by their id and adds only new ones. It calculates the shown version again for each open question. The loss of up to one hour gives no message when the source phones connect.

**Measured** on 25,400 changes: with boxes of 768 bytes, the snapshot took 0.23 s and `age` 0.16 s. With boxes of 2,076 bytes and a page of 8 KiB, they took 0.6 s and 0.3 s. The restored file was correct and had all rows. The new type of `age` keys locked 25 MB in 0.10 to 0.14 s.

When the source phone was removed, its lost changes cannot come back from it. Decision 18 tells how a different phone sends the present items.

**The restore test** is a script, and it runs in `go test` with small data: make two accounts, sync, back up, change more, delete one account, restore, and check the numbers, the deleted account, the sessions and the repair by the phones.

**The search test of SINK-14** must open the database with its key and read each value. A search in the encrypted file finds nothing even when the phone sends readable data. The test also has a control: a readable text that it must find.

### 22. The local connection

The server listens only on `127.0.0.1`. A phone or an emulator uses `adb reverse`, so that its own address `127.0.0.1` goes to the computer. No password goes through the Wi-Fi.

Android refuses HTTP by default for apps with a target of API level 28 or higher [S15]. The test build gets a network setting for `127.0.0.1` only. A release build does not get it. **Phone test**: this setting and `adb reverse`.

The minimum version of the app is lower than API level 28, and Android 8 permits HTTP by default. For this reason, a release build has a network setting that refuses HTTP to all addresses. Only the test build permits HTTP, and only to `127.0.0.1`. The development build keeps HTTP for the connection to Metro.

### 23. Folders of the app

| Folder | Contents |
|---|---|
| `mobile/src/domain/sync` | Versions, open questions, size levels, recovery code, shown names. No database and no React |
| `mobile/src/data/sync` | The tables of migration 005, the queue, the write of received changes |
| `mobile/src/data/server` | Requests and their answers. New folder below `data` |
| `mobile/src/data/crypto` | The lock, the key boxes, the phone list |
| `mobile/src/features/account`, `features/sync` | The screens |

After each received page, the app marks all queries as old, as after a local write.

### 24. Equal names after a join (owner decision 142)

Two items can get the same name when two sets come together or when two phones add a name offline. The app keeps the two items. It **shows** a different name for the second one. It does not store or send this name.

The shown names are a function of the set of items only. Each phone calculates them from the same items, so the result is the same for each order of the changes. With a stored new name, two phones could rename two different items or make a new conflict.

**Groups.** All wallets, also those in the archive. The categories of one type. The favorites of one type. Deleted favorites are not in the group.

**Equal.** Two names are equal when `cleanName(name).toLowerCase()` is equal. This is the rule of stage 1 in `names.ts`.

**Order of the items.** Built-in categories first, then the lower `created_at`, then the lower id as text. These values are the same on each phone. A wrong clock can change which item gets the number, but the result is still the same on each phone.

**Steps.**

1. Go through the items in this order. When no earlier item has an equal name, the item shows its stored name.
2. Go through the other items in the same order. Take the stored name without an ending of the form ` (number)`. This is the base.
3. Start with 2. Make ` (2)`. Cut the base so that the base and this ending have at most 50 characters, counted with `Array.from` as in stage 1. Remove spaces and U+200D at the end of the cut base. Add the ending.
4. When this name is equal to a name that is already in use, do step 3 with the next number.

| Stored names, in order | Shown names |
|---|---|
| Tunai, Tunai | Tunai, Tunai (2) |
| Tunai, Tunai, Tunai (2) | Tunai, Tunai (3), Tunai (2) |
| Tunai (2), Tunai (2) | Tunai (2), Tunai (3) |
| 50 times "x", 50 times "x" | 50 times "x", 46 times "x" and " (2)" |

- The app calculates the names again in the transaction that writes the items, and keeps them in a local column. This column is not in a change.
- All pages, the search, the conflict page and the check for a name that is in use take the shown name.
- **The user can change it.** The form shows "Tunai (2)". When the user saves without a change of the name, the stored name stays. A new name is a normal change of the item.
- When the first item gets a different name, the second one shows "Tunai" again. The number is only necessary while two names are equal.
- A user can still enter "Tunai (2)" as an own name. Step 1 keeps it, and the calculated name takes the next number.

**Measured**: 100,000 random sets of 1 to 9 items, each in two orders. About 57,000 sets had an equal name. All results were the same in the two orders, had no equal names and had at most 50 characters. As a control, the same rule without the fixed order failed in 38,742 sets. `examples/names.json` has 10 fixed examples.

## Tests

| Test | Place |
|---|---|
| All cases of `examples/format-1.json`: the same bytes, and the same code for each refusal | Jest and `go test` |
| A header with 4,096 and 4,097 ids, a gap that a note closes, and a list after a restore | Jest and `go test` |
| All cases of `examples/names.json`, and random sets in different orders | Jest, `domain/sync` |
| The version rules with random cases, and a control that must fail | Jest, `domain/sync` |
| Two and three real databases with one local server: each scenario of `sync` and `sync-conflicts` | Jest with `node:sqlite` and the Go program |
| Stop after the store and before the answer, two sends at the same time, a different order, a wrong clock | The same |
| Each attack in decisions 11, 13, 14 and 15 | Jest, with WebCrypto in place of `expo-crypto` |
| Migration 003 with random ids, fixed ids and a database of `v0.1.0` | Jest |
| Two accounts and each route | `go test -race` |
| Limit for passwords with parallel requests, and the time of answers with a test clock | `go test -race` |
| Backup, restore, removals, and the search with its control | `go test` |
| `go vet` and `govulncheck` | The check of the server |

**Phone tests.** These are open, and the design is not proved without them:

1. `expo-crypto`: AES-GCM with additional data, a changed byte, and the boxes of `examples/format-1.json`. This is item 7 of the encryption review. Do it before the work on the format starts.
2. `@noble/curves` and the native `digest()` with Hermes in a release build: correct examples, times, and no other random source.
3. The first sync of 5,000 records and the first opening on a new phone: time, memory and a usable screen.
4. The QR, the camera permission and the app without the microphone permission.
5. Airplane mode, a closed app during a send, and `adb reverse`.
6. Migrations 003, 004 and 005 from an installed version `v0.1.0`.

### The fixed examples

| File | Contents |
|---|---|
| `examples/format-1.json` | Keys, codes, key boxes, QR, approval, session, 5 correct list entries, 43 entries that must be refused, and 50 cases for a receiver with the expected code of each change |
| `examples/names.json` | 10 sets of items with their shown names |

- All bytes are in hexadecimal. The keys are public and only for tests. The product must never use them.
- A test locks with the nonces and keys of the file and compares the bytes. The product takes new random values.
- `list` gives the entry that the phone knows. `before` has the sends that arrived earlier, and `page` has the sends to check. `expect` has one code for each change of the page.
- `checked_by: app` marks a case that only the app refuses.
- There is no example for a note, for the repair after a restore or for an own change that is locked again with an empty box. The tests with real databases must have them.

**Measured**: the program in JavaScript checked 138 values and an independent program in Go checked 183 values. All were correct.

## The list "Yang perlu masuk spesifikasi tahap 2"

| Item of the encryption review | State | Decision |
|---|---|---|
| 1. Signed phone list, and who can change it | Closed (F4) | 13, 14, 15 |
| 2. Key number in each change, old key locked by the new key, two replacements at the same time | Closed | 7, 11, 13, 14, 16 |
| 3. A password reset does not replace the key | Closed | 16 |
| 4. Numbers of each phone, checkpoints, server restore and a message with the name of the phone | Closed with one limit: a new phone with only the code cannot know that the server shows an old list and the old data of that time (F3) | 11, 13, 15, 18, 21 |
| 5. Size levels and a nonce that does not repeat | Closed | 11, 13 |
| 6. Format version in each locked item | Closed, with a frozen envelope (F2) | 11 |
| 7. Small library test on a phone | Closed on the emulator (`library-proof/README.md`). **Open** on a real phone: `arm64` and the times | 11, 12, phone tests 1 and 2 |

The review also recommends the removal of one phone. It is in this stage (SINK-23, decision 13).

## Changes of the review

| No. | Where | Result |
|---|---|---|
| F1 | 11, 13, 16 | Included, with one difference: the signature has all change hashes of the send and not only the last number and hash. Reason: with the last hash only, one lost change would also stop the correct changes before it |
| F2 | 11 | Included. The checks 1 to 12 come before the field `format` |
| F3 | 11, 13, 15, 18 | Included. The QR approval has the hash of the new entry, and this entry has the checkpoints. The guarantee is the same without a second list. The text of decision 18 and row 4 are correct now |
| F4 | 13, 16 | Included. The kind of an entry tells what it can change |
| F5 | 11, 13, 14, 15 | Included. HKDF and the additional data of the keys have prefixes too |
| F6 | 4, 11 | Included. The server also takes its columns only from the header |
| F7 | 13, 20 | Included. The sessions stay ended after a restore |
| F8 | 13 | Included. The notice comes from the checked list |
| F9 | 3, 13, 15 | Included, with one permission for one action |
| F10 | 3, 20 | Included. The password is in `POST /password-checks` and not in the `DELETE` |
| F11 | 19 | Included. Only a phone in the list has its own counter |
| F12 | 13 | Included. This is different from a scenario of `sync-exit` (points for the specs) |
| F13 | 4 | Included |

Other changes: the header and the list entry are binary and not JSON (decision 11), the hash of a box is native (decision 11), and equal names have an exact rule (decision 24).

## Risks / Trade-offs

- [The lock and the list are our own composition of known parts] → Each attack has a test. An expert reads it before users get the app (AMAN-9).
- [The libraries are not proved on a phone] → Phone tests 1 and 2 come first. The second choice is in decision 12.
- [The data keys are in the database and not directly in `expo-secure-store`] → The key of the database is there. The Tech Lead Manager accepted it.
- [A person with the password can delete the server copy, because SINK-18 permits it for a locked phone] → The phones keep their records, and the server sends an email (decision 20).
- [All phones and the code are lost] → Nobody can open the copy. The app tells this before the first send.
- [A lost phone keeps its keys and the records that it has] → "Lepas" stops all new downloads and changes. Nothing can take back the old records, and the page says this.
- [`ncruces` uses its own code for WAL and file locks, and its documentation calls this less tested than the original [S16]] → Only one program opens the file. The forced stop test is in the test set.
- [The complete list of changes grows] → A normal user makes some thousand changes in one year. Phone test 3 gives the limit. A summary of old changes is possible later with a new format number.
- [`toLowerCase` can give a different result for a very new script on two versions of Android] → Only a shown name can be different. The items stay correct.
- [An adjustment keeps its amount when an older record arrives later] → This is the rule of PRD 4.4. The balance is correct as a sum, but it can be different from the real balance on that day.
- [The wait of 15 minutes does not limit the total number of attempts. NIST has a limit of 100 failures one after the other, and we read this part only as a summary] → Decide before users can reach the server.
- [A change of the scheme and the package name] → Do it before the first test with links, because an installed app with a different package name keeps its own data.

### Accepted risks

The Tech Lead Manager accepted these risks on 29 December 2026.

1. `place` has no signature. A server can change the order of the changes and thus the version that a phone shows before the answer to a question. It cannot change a version, and a different order does not remove the question.
2. A person with an old recovery code and its key box can also open changes that use an old data key and that the person gets later.
3. After a restore from before a new code, the key boxes stay closed until a phone sends the newer list. When all phones are lost at the same time, the new code cannot open the copy.
4. The page "Buat akun" shows that an email has an account. The limit is 10 new accounts in one hour for each address.

### Necessary before users can reach the server

These points are not in this stage: HTTPS, Android App Links, a limit of requests for each address, a limit of storage for each account, and the removal of old files from the local mail folder. Two more points come from the risks above: a limit for the total number of wrong passwords, and the expert review (AMAN-9).

## Permissions that this design needs

The Tech Lead Manager granted all of them on 29 December 2026. The slug in `app.json` stays `personal-finance`, because the EAS project uses it.

| File or package | Reason |
|---|---|
| `docs/architecture.md` | The queue is a separate table (decision 6), and three new folders (decision 23) |
| `mobile/src/data/migrations`, `mobile/src/data/database` | Migrations 003, 004 and 005, and the change to a new file at a sign-out |
| `mobile/package.json` | `@noble/curves`, `@noble/hashes`, `qr`, `expo-camera`, `expo-network`, `expo-intent-launcher` (only to open the email app) |
| `mobile/jest.config.js` | `transformIgnorePatterns` for the ES modules |
| `mobile/plugins` | Config plugins for the network setting (decision 22) and for the scanner (decision 15) |
| `mobile/src/test` | Shared helpers for the tests of the sync |
| `mobile/app.json` | Camera without microphone, scheme `financement`, package `com.unfik.financement` (owner decision 112), HTTP for `127.0.0.1` in the test build |
| `server/` | New folder, with its own check |

## Points for the specs

This document does not change the specs. The specs must agree with these points.

1. **Sign-out without internet (F12)**: `sync-exit` says that the phone sends nothing later. It now sends one message without a record that ends the session.
2. **Password**: it is necessary before a QR approval, "Lepas", a new recovery code, the deletion of the copy, the deletion of the account, and "start again" on a locked phone (F9, F10).
3. **Phone list, "Lepas" and notices (SINK-23, F8)**: new scenarios are necessary.
4. **Consent text (F13)**: it must have the complete list of decision 4.
5. **Questions for the user (141)**: records, wallets, categories and favorites. The changed version stays visible with a mark.
6. **Favorites**: a favorite that one phone only used and another phone deleted makes no question. The deletion wins, because a use is not an edit. The Tech Lead Manager accepted this rule on 29 December 2026. The model of decision 8 does not have it yet, so the test of the app must have it.
7. **Equal names (142)**: the number is only shown and not stored. It goes away when the other item gets a different name (decision 24).
8. **Account deletion (143)**: keep or delete the records on this phone, and an email notice.
9. **Names**: at most 50 characters, also for a phone.
10. **App that is too old**: the sync stops with a text that asks for an update. Local records continue.
11. **Number of unsent changes**: a record that the user changed two times before a send counts one time (decision 6). During the first send, the page shows only the number of records, although wallets and categories also wait.
12. **After a restored backup**: a user who changed the password after the backup must make a reset again (decision 20).
13. **Backups**: "paling lama 30 hari" has no open question now.
14. **Tasks**: task 6.3 says 26 characters. The recovery code has 28.

## Open Questions

There is no open question for the owner. These questions are closed:

| No. | Answer | Decision |
|---|---|---|
| Q-1 | The changed version stays visible with a mark until the user selects (141) | 8 |
| Q-2 | Keep both, and the second one shows a different name (142) | 24 |
| Q-3 | Ask for all types of items (141) | 8 |
| Q-4 | The user selects: keep or delete the records on this phone (143) | 17 |
| Q-5 | At most 30 days | 21 |
| Q-6 | "Lepas" is in this stage, together with a new recovery code (140) | 13, 14 |
| Q-7 | A direct answer, with a limit for each address | 19 |
| Q-8 | A reset ends the wait | 19 |
| Q-9 | 24 hours, and a new link on request | 19 |
| Q-10 | The user types a part of the new code. The old code stops immediately after this step | 14 |

The phone tests are still open. They can change the libraries of decision 12, but not the bytes.

## Sources

The pages S1 to S16 were read on 28 December 2026 and S17 to S19 on 29 December 2026. RFC 8032 and RFC 5869 were used only for their correct examples. The two pages in the line "Order by the server" come from the earlier project research and were not read again.

- [S1] goose: <https://pkg.go.dev/github.com/pressly/goose/v3>
- [S2] sqlc, support for each database: <https://docs.sqlc.dev/en/latest/reference/language-support.html>
- [S3] `modernc.org/sqlite`: <https://pkg.go.dev/modernc.org/sqlite> and its change log <https://gitlab.com/cznic/sqlite/-/blob/master/CHANGELOG.md>
- [S4] adiantum for `ncruces`: <https://github.com/ncruces/go-sqlite3/blob/main/vfs/adiantum/README.md>
- [S5] NIST SP 800-38D, section 8.3: <https://nvlpubs.nist.gov/nistpubs/Legacy/SP/nistspecialpublication800-38d.pdf>
- [S6] `expo-crypto`, SDK 58: <https://docs.expo.dev/versions/v58.0.0/sdk/crypto/>
- [S7] `@noble/curves`, audits and limits: <https://github.com/paulmillr/noble-curves>
- [S8] OWASP, storage of passwords: <https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html>
- [S9] NIST SP 800-63B-4, passwords: <https://pages.nist.gov/800-63-4/sp800-63b.html>
- [S10] OWASP, sign-in and lockout: <https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html>
- [S11] OWASP, forgotten passwords: <https://cheatsheetseries.owasp.org/cheatsheets/Forgot_Password_Cheat_Sheet.html>
- [S12] Android App Links: <https://developer.android.com/training/app-links>
- [S13] SQLite `VACUUM INTO`: <https://sqlite.org/lang_vacuum.html>
- [S14] age 1.4.0: <https://pkg.go.dev/filippo.io/age>
- [S15] Android network security: <https://developer.android.com/privacy-and-security/security-config>
- [S16] WAL and file locks of `ncruces`: <https://github.com/ncruces/go-sqlite3/blob/main/vfs/README.md>
- [S17] The symbols of the recovery code: <https://www.crockford.com/base32.html>
- [S18] RFC 9110, section 9.3.5, `DELETE`: <https://www.rfc-editor.org/rfc/rfc9110.html#section-9.3.5>
- [S19] `crypto/ed25519` of Go: <https://pkg.go.dev/crypto/ed25519>
- Key box parts: RFC 9180 <https://www.rfc-editor.org/rfc/rfc9180.html>, RFC 7748 <https://www.rfc-editor.org/rfc/rfc7748>, RFC 8032 <https://www.rfc-editor.org/rfc/rfc8032>, RFC 5869 <https://www.rfc-editor.org/rfc/rfc5869>
- `qr`: <https://github.com/paulmillr/qr>. `expo-network`: <https://docs.expo.dev/versions/v58.0.0/sdk/network/>
- Order by the server and not by a clock: <https://doc.replicache.dev/strategies/global-version>. Local data first: <https://developer.android.com/topic/architecture/data-layer/offline-first>
- Project documents: `TINJAUAN-ENKRIPSI-E1-E6.md`, `RISET-ENKRIPSI-WHATSAPP.md`, `RISET-PRAKTIK-BACKEND.md`, `RISET-PRAKTIK-MOBILE-DATA.md`, `USULAN-TEKNOLOGI.md`, `PRD.md` and `KEPUTUSAN.md`

The small tests are in `~/.cache/financement-spike` on the shared computer, outside the repository. They are not part of the product and can be deleted.

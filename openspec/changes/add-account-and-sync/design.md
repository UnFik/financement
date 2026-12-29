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

### Words in this document

| Word | Meaning |
|---|---|
| Copy | All locked data of one account on the server. It has a random `copy_id`. A new start of the sync makes a new copy |
| Item | One wallet, category, favorite or record. A transfer with its fee is one item. A split expense with its parts is one item |
| Change | One new version of one item, locked by one phone. A change does not change after the lock |
| Data key | A random key of 256 bits that locks the changes. It has a number: 1, 2, 3 |
| Phone list | The signed list of the phones that can open the copy |
| Generation | A random value of the server database. It changes only when a backup is restored |

## Goals / Non-Goals

**Goals:**

- No record is lost or double after a bad connection, a stopped app or a restored server.
- A person who controls the server cannot read the records, cannot add a phone and cannot put false data in the app.
- The format of the locked data can stay the same when stage 9 adds shared wallets.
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
| `DELETE /account` | Delete the account | yes | no |
| `DELETE /sessions/current`, `DELETE /sessions` | Sign out here, or on all devices | yes | no |
| `PUT /sessions/current/phone` | Connect the session to a phone in the list | yes | no |
| `POST /password-checks` | Check the password for a new recovery code | yes | yes |
| `POST /copy` | Start the sync: first list and first key boxes | yes | no |
| `DELETE /copy` | Delete the copy | yes | no |
| `GET /copy/keys` | Phone list and the key boxes for the caller | yes | no |
| `POST /copy/keys` | Add one entry to the phone list | yes | yes, or the recovery key |
| `POST /copy/joins`, `GET /copy/joins/{id}` | Offer a new phone, and read the state | yes | no |
| `POST /copy/changes` | Send changes | yes | yes |
| `GET /copy/changes?after=&limit=` | Get changes | yes | yes |
| `POST /copy/repairs` | Tell that a change is damaged | yes | yes |

- The account comes only from the session, never from the path or the body. Each SQL query has `account_id` as a condition. Data of another account gives the same answer as data that does not exist (AMAN-2).
- `POST /copy` and `POST /copy/changes` refuse an account without a proved email (SINK-22).
- An error has a fixed code, for example `key_replaced`, and no content of the request.
- The route table in the code also has the data type of each route. A test reads the table. It fails when a data type has no read, change and delete test for two accounts.
- Limits: 5 s for the headers, 15 s for the body, 30 s for the answer, 64 KiB for a normal body, 2 MiB for changes. One request has at most 100 changes. The server completes open requests before it stops.
- The log has only: time, route pattern, status, duration, size and a random request number. It has no address, email, id, header or body (PRIV-1).

### 4. The server schema

All tables are `STRICT`. Times are UTC milliseconds.

| Table | Main columns |
|---|---|
| `accounts` | `id`, `email`, `email_key` (unique, small letters), `password_hash`, `email_proved_at`, `created_at` |
| `sessions` | `token_hash` (key), `account_id`, `phone_id`, `created_at`, `last_used_at` |
| `email_links` | `token_hash` (key), `account_id`, `kind`, `expires_at`, `used_at` |
| `password_limits` | `email_hash` (key), `failures`, `last_failure_at`, `blocked_until` |
| `copies` | `account_id` (key), `copy_id`, `last_place`, `list_number`, `created_at` |
| `phone_list` | `account_id`, `number`, `entry`, `signature`, `code_signature`, `entry_hash` |
| `phones` | `account_id`, `phone_id`, `sign_key`, `box_key`, `last_number` |
| `key_boxes` | `account_id`, `key_number`, `receiver`, `box` |
| `joins` | `id`, `account_id`, `phone_id`, `sign_key`, `box_key`, `expires_at`, `used_at`, `approval` |
| `changes` | `account_id`, `place`, `change_id`, `item_id`, `phone_id`, `phone_number`, `key_number`, `header`, `box`, `box_hash`, `resend_asked` |
| `server_state` | `generation` |

- `changes` is a normal table with the unique pair (`account_id`, `place`). The pairs (`account_id`, `change_id`) and (`account_id`, `phone_id`, `phone_number`) are unique. `place` is the order in which the server received the changes of one account.
- `box` is empty after a permanent removal (decision 9). `header` and `box_hash` stay.
- All tables of an account go away with the account through foreign keys.

The server can see: the email, the times, the number and size of the changes, the number of phones, random ids, the order of the changes of each phone, permanent removals and changes of the keys. The names of phones are locked.

### 5. Migrations on the phone

`mobile/src/data/migrations` gets two new files. `001` and `002` do not change.

**Migration 003: fixed numbers of the built-in categories.** The app already has 13 fixed ids in `builtInCategories.ts`. Test builds between the commits `07ff711` and `c2932ed` made random ids, and these databases still have them. The tags `iter-1` and `v0.1.0` have the fixed ids. Migration 003 does this in one transaction:

1. Make a temporary table with the old id and the fixed id for each pair of `type` and `built_in_key`.
2. Replace the id in `categories`, `records`, `record_parts`, `change_log.entity_id` and the JSON text of the history.
3. Add `change_log.entry_id` with a random value for each row, and a unique index.

The fixed ids are written in the migration. They must never change after this.

**Measured** with the real SQL of `001` and `002` in Node.js: a database with random ids and 2,000 records had only fixed ids after 63 ms, with no wrong reference. A database with fixed ids did not change. Step 3 was not in this test.

**Migration 004: the tables of the sync.**

| Table | Contents |
|---|---|
| `sync_state` | One row: account, `copy_id`, phone id, private keys, session, state, generation, last place, next own number, last own hash, time of the last complete sync |
| `sync_keys` | Data keys with their numbers |
| `sync_list` | The accepted entries of the phone list |
| `sync_outbox` | One row for each item that waits: type, id, time |
| `sync_sent` | Own changes with their number, header, box and state |
| `sync_versions` | The known changes of each item: ids, parents, place, and the content while a decision waits |
| `sync_phones` | The last number and the last hash of each other phone |
| `sync_inbox` | Received changes that wait for a selection in SINK-7 or for a missing wallet or category |
| `sync_problems` | Damaged and missing changes |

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
2. Get new entries of the phone list and new keys.
3. Send own changes that the server lost or asks for.
4. Take up to 100 items from the queue. In one transaction, give each a change id and the next own number, and keep the content in `sync_sent`.
5. Lock them outside the transaction. Save the locked bytes before the send.
6. Send. After an answer, mark them as confirmed.
7. Get changes until the last place. Check and open each page outside the transaction. Then write the page and the last place in one transaction.
8. Save the time when the queue is empty and no page waits.

A repeat always sends the bytes that are in `sync_sent`. A second tap on "Sinkronkan sekarang" joins the sync that runs. The app syncs at the start, when it comes to the front, 2 s after a write, when the internet comes back, and each 60 s while it is open. After an error it waits 2, 4, 8 s and up to 5 minutes, with a random part. "Sinkronkan sekarang" does not wait.

`expo-network` tells if the internet is available. Only this gives the state "no internet". A server that does not answer is a different state.

Not used: one queue row for each edit, because it makes more versions and more questions for the user. Not used: a background task as a promise, because Android gives no exact time.

### 7. A repeated send

In one transaction, the server does this for each change:

1. The change id exists with the same `box_hash`: give the first answer again. Store nothing.
2. The change id exists with a different `box_hash`: refuse the request.
3. The key number is not the current one: refuse the request with `key_replaced`. A repeat of a change that the server confirmed before may have an old number.
4. The own number is not the next number of this phone, and it does not fill a gap: refuse the request.
5. Store the change with the next place.

The check of the id comes before the check of the key. Without this order, a lost answer and a new key together could make a double change.

After `key_replaced`, nothing of the request is stored. The phone gets the new key and locks the same content again, with the same change id and own number and a new nonce.

### 8. Versions and decisions by the user

Each change has the ids of the versions that it replaces, its **parents**. This is the base version of SINK-5. It is in the locked part.

- A version is **open** when no known change replaces it.
- One open version: this is the item.
- More than one open version with different values: the app asks the user.
- The app shows the version that the server received first. It starts at the first version and always goes to the replacement with the lowest place, until there is no replacement. The clock of a phone has no effect.
- An own change that is not sent yet comes after all received changes.
- When a permanent removal of the item is known, the app shows the open version that is not deleted and that the server received first.
- The selection of the user is a new change. Its parents are all open versions. Thus it closes the question on each phone. It also has one history row for each version that the user did not select. Thus the history has all versions.
- Two different selections make two open versions again. The app asks again.
- Equal values do not make a question. The comparison does not use `updated_at` or the last use of a favorite. The highest time of the last use wins.

For a deletion against a change, the app asks also. Until the answer, it shows the changed record. This is the proposal of question Q-1.

**Measured**: a model of these rules ran 390,000 random cases for one item with 3 phones, lost answers, half sends, restored servers, deletions and permanent removals. After the sync, all phones and one new phone had the same item, the same open versions and the same question each time. About 11% of the cases had a question. As a control, the same test with one rule removed failed in 47 of 3,000 cases. The first versions of the rules failed too, and this gave the two rules for the removal list in decision 9. The model is not the app code. The app needs the same test.

After each page, the app checks the rules of stage 1 that two phones can break together:

- A wallet in the archive with a balance that is not zero becomes active, and the app tells the user (owner decision 72).
- When no category of a type is active, the first category becomes active again.
- A record whose wallet or category did not arrive waits in `sync_inbox`.

Not used: "the last write wins", because it loses a version without a question. Not used: a comparison in the server, because the server cannot read the values, and after a restore it would refuse correct changes. Not used: a mix of fields, because the spec forbids it.

### 9. Deletion, trash and permanent removal

A deletion of a record is a normal change with `deleted_at`. The record is in the trash of each phone with the same date.

After 30 days, or when the user deletes a favorite, the phone sends a **removal**. It is a small change without the old values. In one transaction, the phone deletes the row, its history and its stored boxes, and puts the removal in the queue.

- The header of a removal has a list of the change ids that the server must empty. The list has each version that the phone knows and each parent of these versions. The server deletes only these boxes. A change that the phone did not know stays.
- A version in this list is never open. This is necessary because a new phone cannot read the parents of an empty change.
- The removal names the deletion that it completes. A restore that knew this deletion wins without a question. This is the scenario "A restore from day 29 arrives on day 31". The phone with the record then sends it again with its complete history.
- A change that did not know the deletion makes a question (SINK-6). When the user keeps the record, the phone that made this version sends it again with its complete history.
- A record with a question is not removed.
- When the deletion itself was never sent, the removal takes its place. No other phone keeps the record by mistake.

A phone accepts an empty change only when a removal has its id in the list. Otherwise it is a missing change. For this reason a new phone shows no false message.

The headers stay for the life of the copy. Each has some hundred bytes and no readable value.

### 10. The history of a record

A change has the complete new values and the history rows that were not sent before. A row has its `entry_id`, the time and the values before the edit. The values after the edit are the next row or the present values.

The app adds a history row one time, by its `entry_id`. The order is the time and then the id. A wrong clock can change the order of two history rows, but not the values of the record.

### 11. The format of the locked data

One change has a readable header and a locked box.

```text
header  format, account, copy, change, item, phone, number, previous,
        key, removes[]
box     nonce (12 bytes) + AES-256-GCM(content with padding) + tag (16 bytes)
content type, id, parents, values, history, seen numbers of other phones
```

- The phone uses the exact header bytes as the additional data of AES-GCM. The server stores the same bytes. No program must make the JSON again in the same form.
- The item type, the base versions and the seen numbers are in the content. AES-GCM protects them and the server does not see them.
- `item` is not the id of the record. It is HMAC-SHA256 of the type and the id with a key from data key 1. The ids of the built-in categories are public. Without this step, the server could see that a user changed "Makan".
- The nonce is 12 new random bytes for each lock. NIST permits at most 2^32 locks with one key for such nonces [S5]. An account does not come near this number.
- HKDF-SHA256 makes a different key for each purpose from the data key: changes, item ids, old keys and the key check. A separate key for a MAC is not necessary, because AES-GCM already finds a change.
- `format` is 1. A phone that gets a higher number keeps the change, tells the user to update the app and does not show an error for damaged data.

**Size levels.** The content has a length field and zeros up to 2 KiB, 4 KiB, 8 KiB and so on, up to 256 KiB.

| Content (measured, JSON bytes) | Size |
|---|---|
| Favorite, wallet, short expense, adjustment | 468 to 748 |
| Expense with 0, 1, 2 and 3 history rows | 639, 1,156, 1,674 and 2,192 |
| Split of 4 with 0, 1, 2 and 3 history rows | 841, 1,560, 2,280 and 3,000 |
| Transfer with a fee | 1,282 |
| Split of 13 | 1,825 |

The first level is 2 KiB, not 1 KiB. With 1 KiB, a transfer with a fee and an edited expense would have a different size from a new expense. The price is storage: 10,000 changes have about 26 MB in the server file.

An item above 256 KiB stays on the phone, and the page "Sinkronisasi" tells the user. The app has no limit for the length of a name, so this can occur. A limit is necessary in the specs.

**Measured** in Node.js with the real structure: a changed byte, an exchanged box, a wrong key and a changed account, copy, item, number or key number in the header were each refused. 2,000 locks of the same content had 2,000 different nonces. **Phone test**: the same tests with `expo-crypto`, which has AES-GCM with additional data [S6]. Its page does not tell which error a wrong tag gives.

### 12. Libraries for the keys

| Need | Choice |
|---|---|
| AES-256-GCM and random bytes | `expo-crypto` (already in the app, native) |
| X25519 and Ed25519 | `@noble/curves` 2.5.2 |
| HKDF, HMAC, SHA-256 | `@noble/hashes` 2.5.1 |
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

The app does this work only for the phone list and not for each record. The second column is a weak hint for Hermes. It is not a measurement of Hermes. **Phone test**: the times on a cheap Android phone.

Conditions that the tests showed:

- React Native has no `crypto.getRandomValues`, and the library then stops with an error. The app gives the seed from `expo-crypto` to each function. It does not add a global value.
- Use `ed25519.verify` with `{ zip215: false }`. This is the strict check.
- The library refuses an X25519 key that gives only zeros. The test confirmed it.
- The packages have only ES modules. Jest fails until `transformIgnorePatterns` has `@noble`. The test with this change passes. `qr` also has only ES modules, and it was not tested in Jest.
- JavaScript cannot promise equal times or delete a key from the memory [S7]. An attacker who can measure this is already on the phone.

Not used: `react-native-libsodium` and `react-native-quick-crypto`, because each adds native code for a small number of operations. They are the second choice when the phone test is too slow. Not used: the Signal protocol, because all phones of one user must read the old records. Not used: a copy of HPKE from a package, because it adds one more dependency for one operation. The construction in decision 13 has the same parts, but it is our own composition. An expert must read it (AMAN-9).

### 13. Keys of each phone and the signed phone list

Each phone makes two key pairs: X25519 to receive keys and Ed25519 to sign. A new database file means a new phone.

**Where the keys are.** The session, the private keys and the data keys are in the SQLCipher database. The key of this database is in `expo-secure-store`. Reasons: one transaction can change a key together with the state of the sync, "Mulai baru" cannot mix two sets of keys, and the deletion of the database removes all. A person who can open the database can already read the records. The technology proposal names `expo-secure-store` for keys and sessions, so the Tech Lead Manager must accept this change. A build without SQLCipher does not start the sync, except in tests.

**The list.** An entry has: format, account, copy, list number, hash of the entry before it, all phones with their two public keys, the two public keys of the recovery code, the number of the data key, a key check and the id of the signer.

- The signer must be in the entry before. A phone checks the hash, the number and the signature of each entry. It never accepts a lower number or a different entry with the same number.
- The server accepts only the next number. When two phones change the list at the same time, the second gets the new list and does its step again. For a new recovery code it does not repeat by itself. It tells the user.
- **Key check**: a value from the data key by HKDF. A key box is correct only when its key gives the signed key check. Thus a key box from the server cannot put a false key in the app.
- **Key box**: a new X25519 pair for each box, HKDF-SHA256 with the two public keys, the account, the copy, the key number and the receiver, and then AES-256-GCM.
- A phone locks keys only for phones on the list that it checked. It does not use the table `phones` of the server.

The list can remove a phone from the first version. A removal must make a new data key. The screen for it waits for question Q-6. At "Keluar dan hapus dari HP" with internet, the phone takes itself off the list without a new data key, because it deletes its keys.

**Connect a session.** After the sign-in, a phone on the list signs the account, the copy and the hash of its session token. The server then connects the session to the phone. Without this step, the session can only do the requests with "Phone: no" in decision 3. Thus a person with only the password cannot send, read or add a phone (SINK-16, SINK-19).

### 14. The recovery code

- The code has 128 random bits and 12 bits to find typing errors. It has 28 characters in 7 groups of 4, without I, L, O and U. The app accepts small letters and spaces.
- HKDF makes two key pairs from the code, the account and the copy. A slow password hash is not necessary, because nobody can guess 128 random bits.
- The app shows the code and asks for two random groups. Before the correct answer, the server has no copy (SINK-15). The app then sends the first list, the key boxes and the first changes.
- The code is in the database of the phone until the server confirms. Then the app deletes it.

**The code also approves the list.** The entry that brings a new code has a second signature with the key from this code. A new phone with the code accepts the list only when it finds this signature. Without it, the server could make its own list and its own data key, and lock both for the public key of the code. The new phone would then lock new records with a key that the server knows. **Measured**: the test refused such a list.

**Open with the code.** The phone checks the list, opens the key box of the code and adds itself with a signature of the recovery key. The app first checks the internet. Then it uses the 12 bits to find a typing error.

**A new code (SINK-19).** The user enters the password. The server gives a permission that works one time for 10 minutes. The app shows the new code and asks for a part (Q-10). Then one request sends:

- a new entry with the new recovery keys and the next key number,
- the new data key for each phone on the list and for the new code,
- the old data key, locked with a key from the new data key.

The server deletes all key boxes of the old number in the same transaction. The old code then opens nothing on the server. When the answer does not arrive, the phone reads the list. The hash of the last entry tells which code is valid.

The text must not promise too much. A person who already has the old code and an old copy of the server can still open that old copy.

### 15. A new phone with a QR

1. HP B makes its keys and sends them as a join. The server gives 5 minutes.
2. HP B shows a QR with `FIN1`, the account, the copy, the join id, its two public keys and a secret of 16 bytes. The QR has about 184 characters. It is not a link. The server never gets the secret.
3. HP A reads the QR. It refuses a different beginning and a different account. It asks the user to confirm.
4. HP A adds the keys **from the QR** to the list, and sends the key box and the approval. The approval is HMAC of the hash of the new entry with the secret.
5. The server accepts the join one time, only before its end and only for the same account.
6. HP B checks the approval, the list and the key check. Then it opens the old keys and gets the changes.

The keys come from the screen and the approval comes back with the secret. Thus the server cannot put its own phone or its own list between the two phones. **Measured**: the approval did not fit a different list.

`expo-camera` asks for the permission only when the user opens the scan. Its setting `recordAudioAndroid` must be `false`, because the default adds the microphone permission. **Phone test**: show and scan the QR.

Not used: only an id in the QR, because HP A must then trust the keys from the server.

### 16. Replacement of the data key

| Event | New data key |
|---|---|
| New recovery code | Yes |
| Removal of a phone (Q-6) | Yes |
| Password reset or sign-out of all devices | No. It ends the sessions only |
| New phone | No |

- A new key locks only new changes. Old changes keep their key number. The new key opens the old keys, one after the other.
- A reset does not change the key, because the person with the new password cannot open the old key. If the server permitted it, a stolen email would lock out the owner.
- Unsent changes are not locked until the send. They always use the current key.

### 17. States of the phone

`sync_state` has one of these states: `signed_out`, `email_not_proved`, `no_consent`, `code_not_stored`, `locked`, `join_question`, `active`, `stopped`, `copy_replaced`, `sign_in_again`.

- **Second set of records (SINK-7).** The phone gets and opens all changes into `sync_inbox` and counts them. It writes nothing in the records and sends nothing. "Gabungkan" writes the received items and fills the queue in one transaction. "Batal" keeps the state `join_question`.
- The comparison uses the local ids. The same id with the same values is one item. When the phone has only items that are also in the account, the app does not ask.
- **Sign-in to a different account.** The phone deletes the sync state and makes new keys. Its records are then its own records, and the app asks as in SINK-7.
- **Copy stopped or started new on another phone.** The `copy_id` is missing or different. The phone keeps its records and its queue, tells the user and sends nothing.
- **Session ended.** The server answers with a reason: `password_changed`, `signed_out_everywhere` or `account_deleted`. It finds the reason in the list of removals (decision 20). The phone sends its random account id for this.
- **"Keluar dan hapus dari HP"** makes a new empty database first and then deletes the old file and its key.

### 18. Damaged and missing changes

Each change has the next number of its phone and the hash of the change before it. Each change also tells the last number that the phone saw from each other phone.

| What the phone finds | What it does |
|---|---|
| The box does not open, or the hash is wrong | Refuse this change only, continue with the others, ask for a repair and tell the user |
| A known change comes with a different content or an old box | The same |
| A number is missing after all pages | Keep the later changes and tell the user the name of the source phone |
| Another phone saw a higher number than the server has | Wait 24 hours and then tell the user, because the source phone can still send |
| Two changes with one number | Refuse the second and tell the user |

**Repair.** The server tells each phone which own numbers are missing and for which a repair was asked. The phone sends the stored bytes again. The server accepts a repair only when the hash is equal to the first `box_hash`. The change gets a new place, so that each phone gets it. When it arrives, the message goes away.

A phone keeps the boxes of its own changes for 35 days after the confirmation, longer than the oldest backup. For an older number it sends the present version of the item and a locked note that closes the number.

The name of a phone is an item of the type `phone` with the model name of Android. When it is not there, the text is "HP lain".

**Limit.** A server that holds back all new changes looks the same as a phone without internet. The page shows the time of the last sync, but the app cannot prove the reason. A new phone with only the code also cannot know that the server shows an old state. The other phones find this when they connect.

### 19. Account, password, session and links

**Password.** Argon2id with 19 MiB, 2 rounds and 1 lane. This is a minimum of OWASP [S8]. At most 2 calculations run at the same time. **Measured**: 43 ms (95%: 78 ms) and 43 MB for the process.

- The length is 15 to 128 Unicode characters, after NFC. NIST has 15 as the minimum for a password alone, and asks for a comparison of the complete password with a list [S9].
- The server refuses a password on a local list, a repeated short part, a simple sequence and the email. The three examples of the spec are in the tests. The licence of the list must be checked before it goes into the repository. The app checks the length first. The server decides.

**Limit for wrong passwords (AMAN-4).** The key is HMAC of the email, with a server secret. An email without an account uses the same table and the same Argon2id calculation.

- The server adds the attempt before it checks the password. A correct password deletes the row. Thus parallel requests cannot get more attempts.
- At the fifth failure, the wait is 15 minutes from this failure. The server does not check a password during the wait. After the wait, the count starts at zero. A failure older than 15 minutes does not count.
- A reset by email ends the wait (Q-8). OWASP also recommends this way out [S10].
- Sessions that exist continue. A person who knows the email can start the wait again and again, but cannot stop the records on the phone or a signed-in phone.

**Session.** A random token of 32 bytes. The server stores only its SHA-256. The session ends after 180 days without use. The server writes the last use at most one time each day. Not used: JWT, because the server must end a session immediately.

**Links.** A random token of 32 bytes, stored as SHA-256.

| Link | Valid | Use |
|---|---|---|
| Reset | 1 hour | One time. A refused password does not use it. A new link makes the old one invalid |
| Proof of the email | 24 hours (answer to Q-9) | A second use changes nothing. The user can ask for a new link |

- The base address is a setting. It does not come from the `Host` header [S11].
- The token is after `#`. Thus it is not in a request line, a log or a referrer.
- The proof page sends the token to the server and shows the result. It works on each device.
- The reset page has a button that opens the page "Buat kata sandi baru" in the app with `financement://`. Another app can use the same scheme. Android App Links with a real domain must replace it before users can reach the server [S12].
- `POST /password-resets` puts the email in a list in the memory and answers immediately. A worker then looks for the account. Thus the time of the answer does not show an account. Each email gets at most 3 links in one hour, and the answer stays the same.
- A reset ends all sessions and links of the account in one transaction. It does not sign the user in.
- The local mail is one file for each email, with permission 0600, in a folder outside the repository. A start with a different mail setting stops with an error.

**An account that exists (Q-7).** The proposal wants the same answer for each email. This is not possible together with the scenario "Make an account", where the user is signed in immediately. A person can always try a sign-in with the new password and see the difference. Recommendation: a direct answer that the email has an account, with a limit of 10 new accounts in one hour for each address. The address stays only in the memory.

### 20. Delete, and do not let it come back

`DELETE /copy` deletes the changes, the phone list, the key boxes and the joins. `DELETE /account` deletes all rows of the account. A second request gives the same result.

A backup from before the deletion still has the data. For this reason, the server keeps a second small encrypted file, `removals.db`. It has no email and no content:

| Kind | Stored value | Effect after a restore |
|---|---|---|
| Account, copy | SHA-256 of the random id | Delete it again |
| Session | SHA-256 of the token | Delete it again |
| Password | Account hash and time | The old password does not work. The user makes a reset |
| Phone list | Copy hash and list number | Give no key boxes until a phone sends the newer list. Thus an old recovery code stays invalid |

- For an account, a copy and a session, the server writes this file first and then deletes. At each start, it does the open deletions again.
- The backup always takes the newest `removals.db`. A restore uses the newest one and not the one of the old backup.
- A row stays for 180 days, longer than the backups.

### 21. Backup, restore and restore test

**Backup.**

1. `VACUUM INTO` makes a snapshot with the same encryption, in a new file. SQLite gives a consistent state while the server works [S13].
2. `age` locks the snapshot with a public key. The private key is not in the server folder. The program uses the post-quantum keys of `age`, because version 1.4.0 gives a warning for the old type [S14].
3. The program writes to a temporary name, calls `fsync`, gives the final name and deletes the snapshot.

The key of the database is also stored, locked by `age`, next to the backups. Without it, a backup cannot open.

**Time (answer to Q-5).** One backup each hour for 48 hours, and one each day for 30 days. The text for the user is "paling lama 30 hari". In this stage, the backups are on the same computer. They do not help when the disk is lost.

**Restore.** The command makes a new folder. It never writes over the active database.

1. Open the `age` file completely. Use the result only when the end is correct.
2. Run `integrity_check` and `foreign_key_check`, and compare the numbers of rows.
3. Do the open deletions of `removals.db`.
4. Write a new generation.
5. A person changes the setting to the new folder and starts the server.

Step 1 is important. **Measured**: for a changed file, `age` gave 13 MB of data before it gave the error. A copied file without the check of the end would be a damaged database.

**After a restore, the phones repair the server.** A phone sees the new generation, or a last place that is higher than the server has. It sends the newer entries of the phone list and its own changes that are missing, in the original order. Then it gets all changes from the start. It knows most of them by their id and adds only new ones. It calculates the shown version again for each open question. The loss of up to one hour gives no message when the source phones connect.

**Measured** on 25,400 changes: with boxes of 768 bytes, the snapshot took 0.23 s and `age` 0.16 s. With boxes of 2,076 bytes and a page of 8 KiB, they took 0.6 s and 0.3 s. The restored file was correct and had all rows. The new type of `age` keys locked 25 MB in 0.10 to 0.14 s.

**The restore test** is a script, and it runs in `go test` with small data: make two accounts, sync, back up, change more, delete one account, restore, and check the numbers, the deleted account, the sessions and the repair by the phones.

**The search test of SINK-14** must open the database with its key and read each value. A search in the encrypted file finds nothing even when the phone sends readable data. The test also has a control: a readable text that it must find.

### 22. The local connection

The server listens only on `127.0.0.1`. A phone or an emulator uses `adb reverse`, so that its own address `127.0.0.1` goes to the computer. No password goes through the Wi-Fi.

Android refuses HTTP by default for apps with a target of API level 28 or higher [S15]. The test build gets a network setting for `127.0.0.1` only. A release build does not get it. **Phone test**: this setting and `adb reverse`.

### 23. Folders of the app

| Folder | Contents |
|---|---|
| `mobile/src/domain/sync` | Versions, open questions, size levels, recovery code. No database and no React |
| `mobile/src/data/sync` | The tables of migration 004, the queue, the write of received changes |
| `mobile/src/data/server` | Requests and their answers. New folder below `data` |
| `mobile/src/data/crypto` | The lock, the key boxes, the phone list |
| `mobile/src/features/account`, `features/sync` | The screens |

After each received page, the app marks all queries as old, as after a local write.

## Tests

| Test | Place |
|---|---|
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

1. `expo-crypto`: AES-GCM with additional data, a changed byte, and a box from the Node.js test. This is item 7 of the encryption review. Do it before the work on the format starts.
2. `@noble/curves` with Hermes in a release build: correct examples, times, and no other random source.
3. The first sync of 5,000 records and the first opening on a new phone: time, memory and a usable screen.
4. The QR, the camera permission and the app without the microphone permission.
5. Airplane mode, a closed app during a send, and `adb reverse`.
6. Migration 003 and 004 from an installed version `v0.1.0`.

## The list "Yang perlu masuk spesifikasi tahap 2"

| Item of the encryption review | State | Decision |
|---|---|---|
| 1. Signed phone list, and who can change it | Closed | 13, 14, 15 |
| 2. Key number in each change, old key locked by the new key, two replacements at the same time | Closed | 7, 11, 13, 14, 16 |
| 3. A password reset does not replace the key | Closed | 16 |
| 4. Numbers of each phone, checkpoints, server restore and a message with the name of the phone | Closed | 9, 18, 21 |
| 5. Size levels and a nonce that does not repeat | Closed | 11 |
| 6. Format version in each locked item | Closed | 11 |
| 7. Small library test on a phone | **Open**. Only the test on the computer is complete | 11, 12, phone tests 1 and 2 |

The review also recommends the removal of one phone. The format has it, but the screen waits for Q-6.

## Risks / Trade-offs

- [The lock and the list are our own composition of known parts] → Each attack has a test. An expert reads it before users get the app (AMAN-9).
- [The libraries are not proved on a phone] → Phone tests 1 and 2 come first. The second choice is in decision 12.
- [The data keys are in the database and not directly in `expo-secure-store`] → The key of the database is there. The Tech Lead Manager must accept it.
- [A person with only the password can delete the server copy, because SINK-18 permits it for a locked phone] → The phones keep their records. The text asks for a confirmation.
- [All phones and the code are lost] → Nobody can open the copy. The app tells this before the first send.
- [A lost phone keeps its keys, and Q-6 is open] → The user can sign out all devices. This stops new downloads, but the phone keeps the records that it has.
- [`ncruces` uses its own code for WAL and file locks, and its documentation calls this less tested than the original [S16]] → Only one program opens the file. The forced stop test is in the test set.
- [The complete list of changes grows] → A normal user makes some thousand changes in one year. Phone test 3 gives the limit. A summary of old changes is possible later with a new format number.
- [Two phones with the same name of a category or wallet] → Waits for Q-2. The sync does not stop, because the database has no unique name.
- [An adjustment keeps its amount when an older record arrives later] → This is the rule of PRD 4.4. The balance is correct as a sum, but it can be different from the real balance on that day.
- [The wait of 15 minutes does not limit the total number of attempts. NIST has a limit of 100 failures one after the other, and we read this part only as a summary] → Decide before users can reach the server.
- [A change of the scheme and the package name] → Do it before the first test with links, because an installed app with a different package name keeps its own data.

## Permissions that this design needs

| File or package | Reason |
|---|---|
| `docs/architecture.md` | The queue is a separate table (decision 6), and three new folders (decision 23) |
| `mobile/src/data/migrations`, `mobile/src/data/database` | Migrations 003 and 004, and the change to a new file at a sign-out |
| `mobile/package.json` | `@noble/curves`, `@noble/hashes`, `qr`, `expo-camera`, `expo-network` |
| `mobile/jest.config.js` | `transformIgnorePatterns` for the ES modules |
| `mobile/app.json` | Camera without microphone, scheme `financement`, package `com.unfik.financement` (owner decision 112), HTTP for `127.0.0.1` in the test build |
| `server/` | New folder, with its own check |

## Points for the specs

These points need a change or a confirmation in the specs. This document does not change them.

1. **Q-7**: the same answer for each email is not possible with an immediate sign-in (decision 19).
2. **Consent text**: `sync-consent` names the email, the times, the number and the size. The server can also see the number of phones, permanent removals and changes of the keys. The scenario "Compare the text with the server" fails without these items.
3. **Number of unsent changes**: a record that the user changed two times before a send counts one time (decision 6). During the first send, the page shows only the number of records, as the spec says, although wallets and categories also wait.
4. **Length of a name**: a limit is necessary (decision 11). Proposal: 100 characters.
5. **App that is too old**: a text is necessary for a change with a higher format number.
6. **After a restored backup**: a user who changed the password after the backup must make a reset again (decision 20).

## Open Questions

### Questions for the owner

The numbers are those of `proposal.md`. The design works with each answer. The effect tells what changes.

| No. | Question | Recommendation | Effect on the design |
|---|---|---|---|
| Q-1 | One phone deleted a record and another phone changed it. What do the phones show before the answer? | Show the changed record with a mark | One rule in decision 8 |
| Q-2 | Two sets have a wallet, category or favorite with the same name. What does the app do? | Keep the two, and give the second one a different visible name | One more step at "Gabungkan" and after each page |
| Q-3 | Does the app also ask for two versions of a wallet, a category or a favorite? | Yes for all three | None. With "no", the first version wins and the other stays only in the history |
| Q-4 | What happens with the records on this phone after the deletion of the account? | The user selects: keep or delete | None on the server |
| Q-6 | Can the user remove one lost phone in this stage? | Yes, on the page for the new recovery code, because the two steps belong together | The format is ready. A list, a confirmation and a new PRD code are necessary |

### Answers to the technical questions of the proposal

The Tech Lead Manager must confirm them: Q-5 is 30 days (decision 21), Q-7 is a direct answer (decision 19), Q-8 is yes (decision 19), Q-9 is 24 hours with a new link on request (decision 19), Q-10 is yes, before the old code becomes invalid (decision 14).

## Sources

The pages S1 to S16 were read on 28 December 2026. RFC 8032 and RFC 5869 were used only for their correct examples. The two pages in the line "Order by the server" come from the earlier project research and were not read again.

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
- Key box parts: RFC 9180 <https://www.rfc-editor.org/rfc/rfc9180.html>, RFC 7748 <https://www.rfc-editor.org/rfc/rfc7748>, RFC 8032 <https://www.rfc-editor.org/rfc/rfc8032>, RFC 5869 <https://www.rfc-editor.org/rfc/rfc5869>
- `qr`: <https://github.com/paulmillr/qr>. `expo-network`: <https://docs.expo.dev/versions/v58.0.0/sdk/network/>
- Order by the server and not by a clock: <https://doc.replicache.dev/strategies/global-version>. Local data first: <https://developer.android.com/topic/architecture/data-layer/offline-first>
- Project documents: `TINJAUAN-ENKRIPSI-E1-E6.md`, `RISET-ENKRIPSI-WHATSAPP.md`, `RISET-PRAKTIK-BACKEND.md`, `RISET-PRAKTIK-MOBILE-DATA.md`, `USULAN-TEKNOLOGI.md`, `PRD.md` and `KEPUTUSAN.md`

The small tests are in `~/.cache/financement-spike` on the shared computer, outside the repository. They are not part of the product and can be deleted.

# Tasks

## Order

1. Sections 1 to 4 start first. They do not use the format of the locked data.
2. Section 5 starts after 2.6. The app can use a test server that gives the answers of the design until then.
3. **Gate: open since 29 December 2026.** The Tech Lead Manager accepted `design.md` with F1 to F13, and section 3 is complete. `Shared/projects/financement-tahap-2.md` has F1 to F13.
4. Sections 5, 6, 7 and 8.1 to 8.8 are complete. The Tech Lead Manager accepted them on 29 December 2026. Section 9 and tasks 8.9 to 8.11 can start at the same time.
5. Sections 11 and 12 come last.

The changes of stage 1 go into the archive before this change.

## Folders

| Owner | Folders |
|---|---|
| Backend Developer | `server` |
| Mobile Developer | `mobile/app.json`, `mobile/package.json`, `mobile/jest.config.js`, `mobile/src/data/migrations`, `mobile/src/data/crypto`, `mobile/src/data/sync`, `mobile/src/domain/sync`, `docs/architecture.md` |
| Mobile Developer 2 | `mobile/src/data/server`, `mobile/src/features/account`, `mobile/src/features/sync` and the changes of screens from stage 1 |
| Tech Lead Manager | each `_layout.tsx`, `mobile/src/i18n/id/index.ts`, `mobile/src/data/database`, `mobile/src/test` |

Each feature has its own text file in `mobile/src/i18n/id`. A change outside your folders needs a message to the owner of the folder.

## Marks

- **phone test**: the task needs a phone or the emulator. The text tells which one.

Use sample data only. All email goes to the local folder.

## 1. Shared files (Mobile Developer)

- [x] 1.1 Change the name to "Financement", the scheme to `financement` and the Android package to `com.unfik.financement` (owner decision 112). Keep the slug. Change the package name in `mobile/package.json` to `financement-mobile`. Test: `npx expo config` shows the values, `npx expo-doctor` passes, and a search finds the old scheme and package only in old records
- [x] 1.2 Permit HTTP to `127.0.0.1` in the test build only. Test: the generated files of the test build have the rule, and the generated files of a release build do not have it
- [x] 1.3 Change `docs/architecture.md`: the send queue is a separate table, and there are three new folders. Test: the document agrees with decisions 6 and 23 of the design

## 2. Server: skeleton and account (Backend Developer)

- [x] 2.1 Make the Go program, the settings, the encrypted database, the first migration and the check command (`go vet`, `govulncheck`, `go test -race`). Test: a wrong key stops the start, the key is in no log, and a second start changes nothing
- [x] 2.2 Add the routes, the limits, the fixed error codes and the log. Test: a large body and a slow body are refused, and the log has no email, id, header or body (PRIV-1)
- [x] 2.3 Make an account and sign in, with Argon2id and the rules for the password. Test: 14 characters are refused and 15 are accepted, the three easy examples are refused, two fast requests make one account, and a new account for a known email gets the direct answer (SINK-12)
- [x] 2.4 Add the wait after five wrong passwords. Test: parallel requests get no sixth attempt, an unknown email gives the same answers, the wait ends after 15 minutes, and other sessions continue (AMAN-4)
- [x] 2.5 Add the sessions, the sign-out here and the sign-out on all devices. Test: an old token is refused, and the database has no readable token (AMAN-4, SINK-13)
- [x] 2.6 Add the proof of the email, the reset of the password, the two web pages and the local mail folder. Test: each link has its time limit, a reset link works one time, a reset ends all sessions and the wait, a new session needs a sign-in, and the token is in no request line (SINK-11, SINK-13, SINK-22)
- [x] 2.7 Delete the account with the password, and write it to `removals.db` first. Test: a stop between the two steps completes the deletion at the next start, a second request gives the same result, and a new account with the same email is empty (DATA-4)
- [x] 2.8 Add the test of two accounts that reads the route table. Test: the test fails when a data type has no read, change and delete case (AMAN-2, AMAN-3)

## 3. Proof of the libraries on the emulator (Mobile Developer)

- [x] 3.1 Add `@noble/curves` and `@noble/hashes` with exact versions, and the Jest setting for ES modules. Test: `npm run check` and `npx expo-doctor` pass
- [x] 3.2 phone test (emulator): in a release build with Hermes, lock and open with `expo-crypto` and additional data, refuse one changed byte, and open a box from Node.js. Test: the result of each case is in the report, with the version of Android
- [x] 3.3 phone test (emulator): in the same build, run the official examples for Ed25519, X25519, HKDF and SHA-256, and check that the random values come from `expo-crypto`. Test: all examples are correct. The times of the emulator are not a measure for a phone

Keep the test page out of the product: use a separate entry file outside `mobile/src/app`, or a separate copy of the project.

## 4. Built-in categories with fixed ids (Mobile Developer)

- [x] 4.1 Add migration 003. Test: a database with random ids gets the fixed ids in all tables and in the history, a database of `v0.1.0` does not change, each history row has a different `entry_id`, and a stop in the middle changes nothing (CAT-9)
- [x] 4.2 Use the id and not `rowid` for the order of equal dates. Test: two databases with a different order of writes show the same list

## 5. Account in the app (Mobile Developer 2)

- [x] 5.1 Add the requests to the server, with time limits and fixed errors. Test: no internet, a slow answer, a wrong answer and an ended session each give the correct error, and an error has no email and no password (PRIV-1)
- [x] 5.2 Add "Buat akun" and "Masuk" with the entrances in "Pengaturan". Test: each scenario of the spec `account` for these pages, two fast taps make one account, and the app without an account works as before (SINK-11, SINK-12)
- [x] 5.3 Add the wait after wrong passwords and the message about bank secrets. Test: the remaining time is visible, and a record can be saved during the wait (AMAN-4, AMAN-5)
- [x] 5.4 Add the proof of the email and the reset of the password, with the link `financement://` and a button for a new proof link. Test: each scenario for a correct, old, used and wrong link, and for a request that comes too soon (SINK-11, SINK-13, SINK-22)
- [x] 5.5 Add the sign-out on all devices and the sign-in after a session ends. Test: the records stay, and the page tells the reason (AMAN-4, SINK-13)
- [x] 5.6 Add the deletion of the account with the password, two confirmations and the selection to keep or delete the records on this phone. Test: each scenario of the spec `account-deletion`, and an answer that is lost (DATA-4, owner decision 143)

## 6. Locked data and keys (Mobile Developer)

- [x] 6.1 Add the envelope, the chain, the signature and the size levels. Test: each case of `examples/format-1.json` gives the same bytes and the same code, a header with 4,096 ids is correct and one with 4,097 is refused, and a signing key of small order is refused (F1, F2, F5, F6)
- [x] 6.2 Add the keys of the phone, the signed phone list, the replacement of the data key and the removal of a phone. Test: a phone that is not in the list, a list with a missing entry, a removal without new keys and a late change with an old key are refused (SINK-14, SINK-23, F3, F4)
- [x] 6.3 Add the recovery code. Test: 28 characters are correct with and without spaces, one wrong character is found, and the old code opens nothing after a new code (SINK-15, SINK-19)
- [x] 6.4 Add the QR for a new phone. Test: an old, used or different QR is refused, and the server cannot replace a key (SINK-16)
- [x] 6.5 phone test (emulator): run the cases of `examples/format-1.json` in a release build with Hermes, as in section 3. Test: each case gives the expected result, and the app uses the native `digest()` for the hash of a box

## 7. Server: copies, backup and restore (Backend Developer)

- [x] 7.1 Add the copy, the phone list, the key boxes, the locked old keys and the joins. A new data key and a new phone by QR need a password permission. Test: the list examples of `examples/format-1.json` give the expected results in Go, two phones that add an entry at the same time get one winner, a removed phone has no session, its sends are refused during the removal, and an entry with an old checkpoint is refused (SINK-19, SINK-23, F3, F4, F7, F9, F11)
- [x] 7.2 Add the send and the read of changes with one signature for each send. Test: the change examples of `examples/format-1.json` give the expected results in Go, the columns come only from the header, a gap accepts only the correct change, a repeated send stores one change, a stop before the answer loses nothing, and an account without a proved email is refused (SINK-3, SINK-4, SINK-22, F1, F2, F6)
- [x] 7.3 Add the permanent removal and the deletion of the copy with a password permission and an email notice. Test: the content is gone from the active system, a deletion without a permission is refused, and a permission works one time (CAT-6, SINK-10, F10)
- [x] 7.4 Add the backup, the restore and the restore check. Write the number and the hash of the newest list entry to `removals.db`. Test: the full story of decision 21, a restore from before a new recovery code gives no key box until a phone sends the newer list, a changed backup file is refused, and a deleted account does not come back (DATA-5, DATA-6)
- [x] 7.5 Search the open database for sample texts after a full sync. Test: the control text is found and no record text is found (SINK-14)

## 8. Sync in the app (Mobile Developer)

- [x] 8.1 Add migration 005 and the queue in the same transaction as each write. Test: a failed write leaves no row in the queue, and an installed `v0.1.0` gets the tables without loss (CAT-9)
- [x] 8.2 Add the versions and the rule for the shown version. Test: random orders give the same result on three phones, a favorite that one phone only used and another phone deleted goes away without a question, and a control with a wrong rule fails (SINK-5, SINK-6)
- [x] 8.3 Send and receive with the real server. Test: each scenario of the spec `sync` with two databases, a stop before the answer, a different order and a wrong clock (SINK-1 to SINK-4, SINK-13)
- [x] 8.4 Find damaged and missing changes, and repair the server after a restore. Test: each scenario of `local-data-safety` and `sync` for these cases, an own change with an empty box above the checkpoint of a new key, a note from a phone that is not in the list, and a removal that arrives on a later page than the empty box (SINK-20, SINK-21, decisions 16 and 18)
- [x] 8.5 Join two sets of records and calculate the shown names. Test: nothing is deleted before the selection, two wallets "Tunai" become "Tunai" and "Tunai (2)" on each phone with the same balances, also when two phones add them without internet, a new name works, and all cases of `examples/names.json` are correct (SINK-7, owner decision 142)
- [x] 8.6 Add the sign-out, the stop of the sync and the later message to the server. Test: each scenario of the spec `sync-exit` (SINK-9, SINK-10, F12)
- [x] 8.7 Stop the sync when a change or a list entry has a newer format. Test: each scenario of "An app that is too old stops the sync safely" in `sync`, and the change is read after the update
- [x] 8.8 Send the permanent removal after 30 days. Test: each scenario of the spec `trash` with two phones (CAT-6)
- [x] 8.9 Calculate the balance date when the app reads a wallet (decision 8). Test: each scenario of "The balance date stays correct after a sync" in `sync-conflicts`, with two databases and the real server (owner decision 73)
- [x] 8.10 Delete the old file and its key after "Keluar dan hapus dari HP", also when the app stops in the middle (decision 17). Test: a stop at each step and then a new start, a stop before the change to the new file deletes nothing, and "Mulai baru" keeps the old file (SINK-9)
- [x] 8.11 Add the native packages of this stage and make the test build for the emulator. Test: the build reaches the server on `127.0.0.1` with `adb reverse`, airplane mode gives "no internet", and the return to the front starts a sync
- [x] 8.12 Refuse HTTP in a release build on all Android versions, and permit only `127.0.0.1` in the test build (decision 22). Test: the merged manifest and the network setting of a release, a test and a development build, and the development build still loads from Metro (AMAN-1)
- [x] 8.13 Remove the components that send usage data of the scanner to Google (decision 15), and correct the camera text in `app.json`: the user scans a QR of an own phone and not of a partner. Test: the merged release manifest has no component of `com.google.android.datatransport`, the scan page opens without a crash, and the app makes no connection to Google
- [x] 8.14 Delete the old file and its key when the user deletes the account and selects "delete" (decision 17). Test: a stop at each step and then a new start, the last page still opens, and "keep" deletes nothing (DATA-4, owner decision 143)
- [x] 8.15 Decrease the number of database commands in the first sync. Now it is approximately 35 for each record. Test: the number for 5,000 records in Node before and after, at least 3 times lower, and all tests of sections 6 and 8 pass without a change of the format
- [x] 8.16 Find why the state goes back to "online" for approximately 14 seconds when airplane mode starts. Test: the state stays "no internet" until the connection returns (SINK-8)
- [x] 8.17 Delete a new database file that the app filled but did not use (decision 17). Test: a stop and an error at each step before and after the change of the file, then a new start: only the current file and its key are there, the current file is never deleted, and three failed tries leave no file (DATA-4)

## 9. Sync screens (Mobile Developer 2)

- [x] 9.1 Add the consent and the first recovery code. Test: nothing is sent before the consent and before the user types the part again, and the text has the complete list of F13 (PRIV-7, SINK-2, SINK-15)
- [x] 9.2 Add the page "Sinkronisasi" with the true state. Test: each state of the spec, also without internet (SINK-8)
- [x] 9.3 Add the locked new phone, the QR, the code, and the page for lost phones and a lost code. Test: each scenario of the spec `new-phone`, and the camera without permission (SINK-16, SINK-18)
- [x] 9.4 Add the decision for conflicts of records, wallets, categories and favorites. Test: each scenario of `sync-conflicts`, with two and three versions (SINK-5, SINK-6, owner decision 141)
- [x] 9.5 Add the new recovery code, the list of phones, "Lepas" and the notices. Test: the password comes first, the old code stops only after the new part is correct, and each other phone shows the notice (SINK-19, SINK-23, F8, F9)
- [x] 9.6 Add the sign-out and the deletion of the copy. Test: the number of unsent changes is correct, and the deletion of the copy asks for the password (SINK-9, SINK-10, F10)
- [x] 9.7 End the introduction after the records of the account are open. Test: each scenario of the spec `onboarding`
- [x] 9.8 Show the true state of the account and the sync in "Pengaturan". Test: each scenario of "\"Pengaturan\" shows no false state" in `app-navigation` (UMUM-3)
- [x] 9.9 Start the sync schedule in the app. Test: a write starts a sync, all pages show received items without a restart, and after "Keluar dan hapus dari HP" the app uses the new database
- [x] 9.10 Correct section 5: the page "Buat akun" does not name shared wallets, and "Buka aplikasi email" opens the inbox and not a new email. Test: the text, and the intent on the emulator. If the inbox does not open there, remove the button (UMUM-3)
- [x] 9.11 Show the names of decision 24 on all pages, in the search, on the decision page and in the check for a name that is in use. Test: "Tunai" and "Tunai (2)" on each of these pages, and a save without a new name keeps the stored name (owner decision 142)

## 10. Local use of the server (Backend Developer)

- [x] 10.1 Write how to start the server, read the local mail, connect a phone with `adb reverse`, back up and restore. Test: a different person follows the steps without help

## 11. Checks of all parts together (Tech Lead Manager)

- [ ] 11.1 Run the full story with two phones and the real server: two offline records, a conflict, a join, a removed phone, a new code, a restore and the deletion of the account. Test: the numbers of PRD 14 for stage 2
- [ ] 11.2 Compare the code with official documents and write the result in `docs/audits`. Test: each finding has a source
- [ ] 11.3 Read all commits for secrets and personal data before the push. Test: no finding is open

## 12. Phone tests (Quality Assurance, sample data only)

- [x] 12.1 phone test (emulator): make an account, prove the email, start the sync and open the records on a second app with the recovery code
- [x] 12.2 phone test (emulator): stop the app during a send and use airplane mode (SINK-3, SINK-4)
- [x] 12.3 phone test (emulator): update an installed `v0.1.0` and compare the records (CAT-9)
- [x] 12.4 phone test (emulator): use each new screen with 200% text, in light and in dark (AKSES-2, AKSES-3)
- [ ] 12.5 phone test (real phone): the QR, the camera permission, TalkBack, and the first sync of 5,000 records

## 13. Corrections after the phone test

- [x] 13.1 Do not show "Semua sudah tersinkron" while the app reads the list of questions (QA-26, Mobile Developer 2). Test: "The list of questions is not ready"
- [x] 13.2 phone test (emulator): open "Sinkronisasi" with one question (Quality Assurance)
- [ ] 13.3 Open Beranda from "Ke Beranda" after the join of a new phone, also when the user started in "Pengaturan" (QA-28, Mobile Developer). Test: "Go to Beranda after the join"
- [ ] 13.4 phone test (emulator): examine 13.3 on a new build (Quality Assurance)

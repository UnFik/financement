# Tasks

## Order

1. Sections 1 to 4 start first. They do not use the format of the locked data.
2. Section 5 starts after 2.6. The app can use a test server that gives the answers of the design until then.
3. **Gate.** Sections 6 to 10 start only after the Tech Lead Manager accepts the new `design.md` with F1 to F13 and after section 3 is complete. `Shared/projects/financement-tahap-2.md` has F1 to F13.
4. Sections 6 and 7 start together. Section 8 waits for them. Section 9 can build screens with values from props before section 8 is complete.
5. Sections 11 and 12 come last.

The changes of stage 1 go into the archive before this change.

## Folders

| Owner | Folders |
|---|---|
| Backend Developer | `server` |
| Mobile Developer | `mobile/app.json`, `mobile/package.json`, `mobile/jest.config.js`, `mobile/src/data/migrations`, `mobile/src/data/crypto`, `mobile/src/data/server`, `mobile/src/data/sync`, `mobile/src/domain/sync`, `mobile/src/features/account`, `docs/architecture.md` |
| Mobile Developer 2 | `mobile/src/features/sync` and the changes of screens from stage 1 |
| Tech Lead Manager | each `_layout.tsx`, `mobile/src/i18n/id/index.ts`, `mobile/src/data/database`, `mobile/src/test` |

Each feature has its own text file in `mobile/src/i18n/id`. A change outside your folders needs a message to the owner of the folder.

## Marks

- **(gate)**: wait for the gate in step 3 of the order.
- **phone test**: the task needs a phone or the emulator. The text tells which one.

Use sample data only. All email goes to the local folder.

## 1. Shared files (Mobile Developer)

- [ ] 1.1 Change the name to "Financement", the scheme to `financement` and the Android package to `com.unfik.financement` (owner decision 112). Keep the slug. Change the package name in `mobile/package.json` to `financement-mobile`. Test: `npx expo config` shows the values, `npx expo-doctor` passes, and a search finds the old scheme and package only in old records
- [ ] 1.2 Permit HTTP to `127.0.0.1` in the test build only. Test: the generated files of the test build have the rule, and the generated files of a release build do not have it
- [ ] 1.3 Change `docs/architecture.md`: the send queue is a separate table, and there are three new folders. Test: the document agrees with decisions 6 and 23 of the design

## 2. Server: skeleton and account (Backend Developer)

- [ ] 2.1 Make the Go program, the settings, the encrypted database, the first migration and the check command (`go vet`, `govulncheck`, `go test -race`). Test: a wrong key stops the start, the key is in no log, and a second start changes nothing
- [ ] 2.2 Add the routes, the limits, the fixed error codes and the log. Test: a large body and a slow body are refused, and the log has no email, id, header or body (PRIV-1)
- [ ] 2.3 Make an account and sign in, with Argon2id and the rules for the password. Test: 14 characters are refused and 15 are accepted, the three easy examples are refused, two fast requests make one account, and a new account for a known email gets the direct answer (SINK-12)
- [ ] 2.4 Add the wait after five wrong passwords. Test: parallel requests get no sixth attempt, an unknown email gives the same answers, the wait ends after 15 minutes, and other sessions continue (AMAN-4)
- [ ] 2.5 Add the sessions, the sign-out here and the sign-out on all devices. Test: an old token is refused, and the database has no readable token (AMAN-6)
- [ ] 2.6 Add the proof of the email, the reset of the password, the two web pages and the local mail folder. Test: each link has its time limit, a reset link works one time, a reset ends all sessions and the wait, a new session needs a sign-in, and the token is in no request line (SINK-20, SINK-21, SINK-22)
- [ ] 2.7 Delete the account with the password, and write it to `removals.db` first. Test: a stop between the two steps completes the deletion at the next start, a second request gives the same result, and a new account with the same email is empty (DATA-4)
- [ ] 2.8 Add the test of two accounts that reads the route table. Test: the test fails when a data type has no read, change and delete case (AMAN-2, AMAN-3)

## 3. Proof of the libraries on the emulator (Mobile Developer)

- [ ] 3.1 Add `@noble/curves` and `@noble/hashes` with exact versions, and the Jest setting for ES modules. Test: `npm run check` and `npx expo-doctor` pass
- [ ] 3.2 phone test (emulator): in a release build with Hermes, lock and open with `expo-crypto` and additional data, refuse one changed byte, and open a box from Node.js. Test: the result of each case is in the report, with the version of Android
- [ ] 3.3 phone test (emulator): in the same build, run the official examples for Ed25519, X25519, HKDF and SHA-256, and check that the random values come from `expo-crypto`. Test: all examples are correct. The times of the emulator are not a measure for a phone

Keep the test page out of the product: use a separate entry file outside `mobile/src/app`, or a separate copy of the project.

## 4. Built-in categories with fixed ids (Mobile Developer)

- [ ] 4.1 Add migration 003. Test: a database with random ids gets the fixed ids in all tables and in the history, a database of `v0.1.0` does not change, each history row has a different `entry_id`, and a stop in the middle changes nothing (CAT-9)
- [ ] 4.2 Use the id and not `rowid` for the order of equal dates. Test: two databases with a different order of writes show the same list

## 5. Account in the app (Mobile Developer)

- [ ] 5.1 Add the requests to the server, with time limits and fixed errors. Test: no internet, a slow answer, a wrong answer and an ended session each give the correct error, and an error has no email and no password (PRIV-1)
- [ ] 5.2 Add "Buat akun" and "Masuk" with the entrances in "Pengaturan". Test: each scenario of the spec `account` for these pages, two fast taps make one account, and the app without an account works as before (SINK-11, SINK-12)
- [ ] 5.3 Add the wait after wrong passwords and the message about bank secrets. Test: the remaining time is visible, and a record can be saved during the wait (AMAN-4, AMAN-5)
- [ ] 5.4 Add the proof of the email and the reset of the password, with the link `financement://`. Test: each scenario for a correct, old, used and wrong link (SINK-20 to SINK-22)
- [ ] 5.5 Add the sign-out on all devices and the sign-in after a session ends. Test: the records stay, and the page tells the reason (AMAN-6)
- [ ] 5.6 Add the deletion of the account with the password, two confirmations and the selection to keep or delete the records on this phone. Test: each scenario of the spec `account-deletion`, and an answer that is lost (DATA-4, owner decision 143)

## 6. Locked data and keys (gate) (Mobile Developer)

- [ ] 6.1 Add the envelope, the chain, the signature and the size levels. Test: the fixed examples give the same bytes in Node.js and in the app, and each attack in the design is refused (F1, F2, F5, F6)
- [ ] 6.2 Add the keys of the phone, the signed phone list, the replacement of the data key and the removal of a phone. Test: a phone that is not in the list, a list with a missing entry, a removal without new keys and a late change with an old key are refused (SINK-14, SINK-23, F3, F4)
- [ ] 6.3 Add the recovery code. Test: 26 characters are correct with and without spaces, one wrong character is found, and the old code opens nothing after a new code (SINK-15, SINK-19)
- [ ] 6.4 Add the QR for a new phone. Test: an old, used or different QR is refused, and the server cannot replace a key (SINK-16)

## 7. Server: copies, backup and restore (gate) (Backend Developer)

- [ ] 7.1 Add the copy, the phone list, the key boxes and the joins. Test: two phones that add an entry at the same time get one winner, and a removed phone has no session (SINK-23, F7)
- [ ] 7.2 Add the send and the read of changes. Test: a repeated send stores one change, a stop before the answer loses nothing, and an account without a proved email is refused (SINK-3, SINK-4, SINK-22)
- [ ] 7.3 Add the permanent removal and the deletion of the copy with the password. Test: the content is gone from the active system (CAT-6, SINK-9)
- [ ] 7.4 Add the backup, the restore and the restore check. Test: the full story of decision 21, a changed backup file is refused, and a deleted account does not come back (DATA-5, DATA-6)
- [ ] 7.5 Search the open database for sample texts after a full sync. Test: the control text is found and no record text is found (SINK-14)

## 8. Sync in the app (gate) (Mobile Developer)

- [ ] 8.1 Add migration 004 and the queue in the same transaction as each write. Test: a failed write leaves no row in the queue, and an installed `v0.1.0` gets the tables without loss (CAT-9)
- [ ] 8.2 Add the versions and the rule for the shown version. Test: random orders give the same result on three phones, and a control with a wrong rule fails (SINK-5, SINK-6)
- [ ] 8.3 Send and receive with the real server. Test: each scenario of the spec `sync` with two databases, a stop before the answer, a different order and a wrong clock (SINK-1 to SINK-4, SINK-13)
- [ ] 8.4 Find damaged and missing changes, and repair the server after a restore. Test: each scenario of `local-data-safety` and `sync` for these cases (SINK-13)
- [ ] 8.5 Join two sets of records. Test: nothing is deleted before the selection, and two wallets "Tunai" become "Tunai" and "Tunai (2)" on each phone, with the same balances (SINK-7, owner decision 142)
- [ ] 8.6 Add the sign-out, the stop of the sync and the later message to the server. Test: each scenario of the spec `sync-exit` (SINK-9, SINK-10, F12)

## 9. Sync screens (gate) (Mobile Developer 2)

- [ ] 9.1 Add the consent and the first recovery code. Test: nothing is sent before the consent and before the user types the part again (PRIV-7, SINK-2, SINK-15)
- [ ] 9.2 Add the page "Sinkronisasi" with the true state. Test: each state of the spec, also without internet (SINK-8)
- [ ] 9.3 Add the locked new phone, the QR, the code, and the page for lost phones and a lost code. Test: each scenario of the spec `new-phone`, and the camera without permission (SINK-16, SINK-18)
- [ ] 9.4 Add the decision for conflicts of records, wallets, categories and favorites. Test: each scenario of `sync-conflicts`, with two and three versions (SINK-5, SINK-6, owner decision 141)
- [ ] 9.5 Add the new recovery code, the list of phones, "Lepas" and the notices. Test: the password comes first, the old code stops only after the new part is correct, and each other phone shows the notice (SINK-19, SINK-23, F8, F9)
- [ ] 9.6 Add the sign-out and the deletion of the copy. Test: the number of unsent changes is correct (SINK-9, SINK-10)

## 10. Local use of the server (Backend Developer)

- [ ] 10.1 Write how to start the server, read the local mail, connect a phone with `adb reverse`, back up and restore. Test: a different person follows the steps without help

## 11. Checks of all parts together (Tech Lead Manager)

- [ ] 11.1 Run the full story with two phones and the real server: two offline records, a conflict, a join, a removed phone, a new code, a restore and the deletion of the account. Test: the numbers of PRD 14 for stage 2
- [ ] 11.2 Compare the code with official documents and write the result in `docs/audits`. Test: each finding has a source
- [ ] 11.3 Read all commits for secrets and personal data before the push. Test: no finding is open

## 12. Phone tests (Quality Assurance, sample data only)

- [ ] 12.1 phone test (emulator): make an account, prove the email, start the sync and open the records on a second app with the recovery code
- [ ] 12.2 phone test (emulator): stop the app during a send and use airplane mode (SINK-3, SINK-4)
- [ ] 12.3 phone test (emulator): update an installed `v0.1.0` and compare the records (CAT-9)
- [ ] 12.4 phone test (emulator): use each new screen with 200% text, in light and in dark (AKSES-2, AKSES-3)
- [ ] 12.5 phone test (real phone): the QR, the camera permission, TalkBack, and the first sync of 5,000 records

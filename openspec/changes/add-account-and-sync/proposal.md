# Proposal

## Why

After stage 1, the records are only on one phone. A user who loses the phone loses all records, and a user with two phones has two different lists. Stage 2 of the PRD ("Akun dan sinkronisasi") gives an optional account, a server copy that the server cannot read, and the same data on two phones. The risk of lost, double or readable records is large, so the tests for it come before budgets, bills and shared wallets.

## What Changes

- An optional account with an email and a password: make an account, proof of the email, sign in, a reset by email, a limit for wrong passwords, and a sign-out of all devices.
- A consent page that tells what the phone sends, why, for how long, and what the server can still see.
- End-to-end encryption: the phone locks all synced data before it sends it.
- A recovery code that the user must store before the first send, and a new code at a later time.
- A new phone opens the records with a QR scan by an old phone or with the recovery code. The app asks before it joins two sets of records.
- Sync between two phones, with repeat of a send, the state page and "Sinkronkan sekarang".
- A decision by the user when two phones changed one record, or when one phone deleted it.
- Protection against damaged data and missing changes on the server.
- A sign-out with a choice about the data on the phone, and a stop of the sync with the deletion of the server copy.
- Deletion of the account from the app.
- The server keeps the data of each account apart.
- **Changes of stage 1 behaviour:** the entrances of the account open the real pages, "Pengaturan" shows the true state, and locked data can leave the phone after the consent.

The server runs only on a local computer in this stage (owner decision 125). Emails go to a local capture. No service account is necessary.

## Capabilities

### New Capabilities

- `account`: a new account, the password rules, proof of the email, sign-in, the limit for wrong passwords, reset, and sign-out of all devices.
- `sync-consent`: the consent before the first send, and its honest text.
- `recovery-code`: the code at the first start of the sync, the check before the first send, and a new code.
- `new-phone`: locked records, the QR, the recovery code, the join of two sets of records, and the loss of all phones and the code.
- `sync`: equal data on all phones, repeated sends, the state page, locked data, damaged data and missing changes.
- `sync-conflicts`: two versions of a record, and a deletion against a change.
- `sync-exit`: sign-out from one phone, and stop of the sync.
- `account-deletion`: deletion of the account from the app.
- `server-access`: separation of accounts, sessions and secrets on the server.

### Modified Capabilities

- `local-data-safety`: use without internet with an active sync (the new test of CAT-9), and the rule about data that leaves the phone.
- `app-navigation`: the entrances of the account and the sync, and the true state on "Pengaturan".
- `onboarding`: the introduction is also complete when the user opens the records of an account.
- `trash`: the permanent removal with two phones.

The base texts of the four modified capabilities are in the change `add-money-records`. That change must go to the archive before this change. Two scenarios of `app-navigation` keep their old titles, because OpenSpec does not archive a change that removes a scenario title.

## PRD stage and codes

This change is row 2 of the table in PRD section 3, with section 2.6 and parts of sections 5.2 to 5.4.

| Result in stage 2 | Codes |
|---|---|
| Complete | SINK-2 to SINK-4, SINK-8 to SINK-13, SINK-15 to SINK-21, CAT-9 (new test with an active sync), AMAN-4 |
| Complete after an answer | SINK-5 and UMUM-5 (Q-3), SINK-6 (Q-1), SINK-7 (Q-2), DATA-4 (Q-4), DATA-5 (Q-5) |
| One part only | SINK-1: only the parts of stages 1 and 2. SINK-14: stored receipt photos come in stage 8. SINK-22: shared wallets come in stage 9 and receipt photos in stage 8. AMAN-2: shared wallets come in stage 9. DATA-4: only the way from the app. PRIV-7: the consent only, and the privacy policy is a different document. AMAN-1: data is locked before the send, and the test on the server that users can reach comes before the MVP goes to users |
| Obeyed, not complete here | AMAN-5, PRIV-1, PRIV-3, UMUM-3, UMUM-7, CAT-6, AKSES-1, AKSES-3 |

### Where each code has its scenarios

| Code | Spec | Requirement |
|---|---|---|
| SINK-1 | `account`, `local-data-safety` | The app works without an account; The app works without internet |
| SINK-2 | `sync` | Two phones have the same data |
| SINK-3 | `sync` | Records from two offline phones come together |
| SINK-4 | `sync` | A repeated send stores a record one time |
| SINK-5 | `sync-conflicts` | The app keeps the two versions of a record; The app shows how many records need a decision |
| SINK-6 | `sync-conflicts`, `trash` | A deletion and a change need a decision; The app removes a record after 30 days |
| SINK-7 | `new-phone` | The app asks before it joins two sets of records |
| SINK-8 | `sync`, `app-navigation` | The page "Sinkronisasi" shows the true state; "Pengaturan" shows no false state |
| SINK-9 | `sync-exit` | The three requirements for a sign-out |
| SINK-10 | `sync-exit` | A user can stop the sync and delete the server copy |
| SINK-11 | `account` | A user can make an account; A user can sign in; the two requirements for a reset link |
| SINK-12 | `account` | The password has 15 characters or more |
| SINK-13 | `account`, `server-access` | A reset signs out all other phones; The server refuses a request without a valid session |
| SINK-14 | `sync`, `server-access` | The server cannot read the records; The server stores no readable secret |
| SINK-15 | `recovery-code` | The first start of the sync makes a recovery code; The user types a part of the code before the first send |
| SINK-16 | `new-phone`, `server-access` | The first three requirements of `new-phone`; A locked phone cannot take over the records |
| SINK-17 | `account` | A reset restores the account and not the records |
| SINK-18 | `new-phone` | A user who lost all phones and the code gets an honest explanation |
| SINK-19 | `recovery-code` | A phone with the records can make a new code |
| SINK-20 | `sync` | The phone refuses damaged data |
| SINK-21 | `sync` | The phone finds missing changes |
| SINK-22 | `account` | The sync waits for the proof of the email |
| CAT-9 | `local-data-safety`, `sync`, `trash` | The app works without internet; Records from two offline phones come together |
| AMAN-2 | `server-access` | An account cannot read or change data of another account |
| AMAN-4 | `account` | Five wrong passwords start a wait of 15 minutes; A user can sign out of all devices |
| DATA-4 | `account-deletion` | The app explains the deletion of the account; The deletion needs a second confirmation |
| DATA-5 | `account-deletion` | The account and its data are gone after the deletion; The app tells which data stays in a backup |
| PRIV-7 | `sync-consent` | All requirements |

## Out of scope

| Part | Stage |
|---|---|
| Sync of budgets, bills, net worth, reports and imports | 3 to 7. Each stage adds its data types to the sync tests |
| Receipt photos, AI and deletion of photos (DATA-8) | 8 |
| Shared wallets, their roles and the security code (KEL-21) | 9 |
| App lock with a PIN (AMAN-3), export (DATA-1 to DATA-3) and deletion of all local data (DATA-6) | Before the MVP goes to users (owner decision 126) |
| Restore test of the server backup (AMAN-6), data leak procedure (AMAN-7) and the server that users can reach | Before the MVP goes to users (PRD 3.1) |
| Payment, and the 90 days after the end of a subscription (owner decisions 108, 110 and 111) | After stage 9 |
| Web page to delete an account (DATA-7) | Before stage 10 |
| Encryption check by an outside expert (AMAN-9) | The owner decides before stage 10 |
| iPhone | After the MVP |
| Change of the email or the password while signed in | Not in the PRD |
| List of phones and removal of one phone | Not in the PRD. See question Q-6 |

## Owner decisions for this change

| Decision | Result in the specs | Spec |
|---|---|---|
| 37, 38, 40 | Email and password, one-use reset link of 1 hour, and sign-out of the other phones after a reset | `account` |
| 72 | A wallet in the archive becomes active again when a record of another phone changes its balance | `sync` |
| 77, 78, 79 | End-to-end encryption, the mandatory recovery code, a new code and a new start | `sync`, `recovery-code`, `new-phone` |
| 80, 83 | Damaged data is refused. Missing changes are repaired first and then told | `sync` |
| 84 | The password has 15 characters or more. This replaces decision 39 | `account` |
| 125 | Local server only | all |
| 129 | The design team makes the screens that are not drawn. The specs mark them "(screen in work)" or "(text in work)" | all |
| 133, 135, 136, 139 | Proof of the email, "Sinkronkan sekarang", 5 attempts and 15 minutes, and deletion of the account from the app | `account`, `sync`, `account-deletion` |

## Open questions

The specs do not answer these questions. A requirement that waits for an answer names its question. Q-6, Q-9 and Q-10 are not in the specs, because they can add behaviour.

### Questions for the owner

| No. | Question | Why the documents do not answer it | Proposal |
|---|---|---|---|
| Q-1 | One phone deleted a record and another phone changed it. Which state do the other phones show before the decision? | SINK-6 does not tell it. SINK-5 gives a rule only for two amounts. `design.md` lists it as open | Show the changed record with a mark, because then no record goes away silently |
| Q-2 | Two sets of records have a wallet, an own category or a favorite with the same name, for example "Tunai". What does the app do? | SINK-3 and SINK-7 join all data. Decisions 67, 69 and 70 refuse equal names | Keep the two items, give the second one a different visible name, and let the user change it. The balances then do not mix |
| Q-3 | Two phones change the same wallet, category or favorite offline. Does the user select, as in SINK-5? | SINK-5 and UMUM-5 name only a record ("catatan") | Ask for a wallet, because its opening balance changes the balance. Ask also for a category and a favorite, to have one rule |
| Q-4 | What happens with the records on the phones after the deletion of the account? | DATA-4 and DATA-5 name only the account and the active system. Design screen 19 says that transactions and wallets are deleted, but not where | Let the user keep or delete the records on this phone, as in SINK-9. Other phones keep their records |
| Q-5 | How long can deleted data stay in a server backup? | SINK-10, DATA-5 and PRD 5.2 need a time in the text. No decision gives it | The Tech Lead Manager gives a value with the backup plan. The value must be known before the text is final |
| Q-6 | Can a user remove one lost phone? | The encryption review recommends a list of phones with removal. The PRD has only "keluar dari semua perangkat" (AMAN-4) | Decide if this is a new PRD code. This change does not include it |

### Questions for the Tech Lead Manager

| No. | Question | Proposal |
|---|---|---|
| Q-7 | Which answer does a person get when the email already has an account? A direct answer shows that the email is registered. SINK-11 has the equal answer only for the reset page | The same answer for each email, and an email to the owner of the account |
| Q-8 | Does a reset by email end the wait of 15 minutes (AMAN-4)? | Yes, because the user proved the email |
| Q-9 | How long is the proof link valid, and can the user ask for a new one (SINK-22)? Without a new link, a lost email stops the sync permanently | A new link on request. The time is a technical value in `design.md` |
| Q-10 | Must the user also type a part of a new recovery code (SINK-19)? SINK-15 has this step only for the first code | Yes, before the old code becomes invalid |

## Differences between the documents

| Difference | Treatment in this change |
|---|---|
| PRIV-7 wants the consent to name shared wallets and AI receipt photos. These parts do not exist in stage 2, and UMUM-3 forbids a false state | The text names them as PRIV-7 says, and does not suggest that they are available. The Tech Lead Manager must confirm this |
| CAT-6 says that a deletion is permanent after 30 days. SINK-6 says that a change on an offline phone is not lost silently | The app asks the user. This can bring a record back after day 30, but only from a phone that still has it |
| The prototype shows "Minimal 8 karakter" and "Coba tiga kata yang tidak berkaitan." Decision 84 and `design.md` have 15 characters and a sentence | The specs use the texts of `design.md` |
| `design.md` lists the sync button and the time of the sign-in limit as open | Decisions 135 and 136 are newer and answer them |
| Design screens 15B and 19 name the API key, receipt photos and shared wallets as deleted or kept data | These parts do not exist in stage 2. The text names only existing data |
| Design screen 10 does not tell about the encryption or the visible data | A new text is necessary (SINK-14, PRIV-7) |

### Technical details that this change adds

These points follow from a PRD rule or keep data safe. The Tech Lead Manager can change them in the review.

- The number of records in SINK-7: a transfer with its fee is one record, a split expense is one record, and the trash does not count. The join includes the trash.
- "Batal" in SINK-7 stops only the sync on this phone. The two sets stay.
- The app compares complete versions of a record. It does not mix the fields of two versions.
- The sync works while the app is open. The app does not promise a sync in the background.
- When the user stops the sync or starts new on one phone, the other phones keep their records, tell the user and send nothing.
- A new start of the sync after a stop asks for the consent again and makes a new recovery code.
- A sign-out of all devices includes the current phone, as the text of design screen 23 says.
- The wrong passwords of SINK-19 count for the limit of AMAN-4.
- A restored server backup does not bring a deleted account back.
- In the search test of SINK-14, "Kopi" and "20000" can occur by chance in locked data or in a time. For this reason, the test also uses unique values.
- The account card opens "Masuk" for a user without an account, because this page also has the link to "Buat akun".

## Impact

- Code: a new local server, and in the phone app the account, the sync, the encryption, "Pengaturan", the introduction and the trash. `design.md` gives the parts, and `tasks.md` gives the owner of each folder.
- Data: each synced item needs a state on the phone. An update from a stage 1 version must keep all data (CAT-9).
- Dependencies: `design.md` names the packages. A camera is necessary for the QR. No service, account or purchase is necessary.
- Screens: the consent, the proof of the email, the recovery code, the locked phone, the QR, the lost code, refused data and missing changes are not drawn.
- Tests: all scenarios use sample data and a local server. Some scenarios need two phones or two emulators. The QR scan needs a phone test.

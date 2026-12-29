# Proposal

## Why

After stage 1, the records are only on one phone. A user who loses the phone loses all records, and a user with two phones has two different lists. Stage 2 of the PRD ("Akun dan sinkronisasi") gives an optional account, a server copy that the server cannot read, and the same data on two phones. The risk of lost, double or readable records is large, so the tests for it come before budgets, bills and shared wallets.

## What Changes

- An optional account with an email and a password: make an account, proof of the email, sign in, a reset by email, a limit for wrong passwords, and a sign-out of all devices.
- A list of the phones that can open the records, the removal of one phone together with a new recovery code, and notices on the other phones.
- The password before each sensitive step: access for a new phone, removal of a phone, a new recovery code, deletion of the server copy and deletion of the account.
- A consent page that tells what the phone sends, why, for how long, and what the server can still see.
- End-to-end encryption: the phone locks all synced data before it sends it.
- A recovery code that the user must store before the first send, and a new code at a later time.
- A new phone opens the records with a QR scan by an old phone or with the recovery code. The app asks before it joins two sets of records.
- Sync between two phones, with repeat of a send, the state page and "Sinkronkan sekarang".
- A decision by the user when two phones changed one record, wallet, category or favorite, or when one phone deleted it.
- Two items with the same name both stay, and the second one gets a different name.
- Protection against damaged data and missing changes on the server.
- A sign-out with a choice about the data on the phone, and a stop of the sync with the deletion of the server copy.
- Deletion of the account from the app, with a selection to keep or delete the records on this phone.
- The server keeps the data of each account apart.
- **Changes of stage 1 behaviour:** the entrances of the account open the real pages, "Pengaturan" shows the true state, and locked data can leave the phone after the consent.

The server runs only on a local computer in this stage (owner decision 125). Emails go to a local capture. No service account is necessary.

## Capabilities

### New Capabilities

- `account`: a new account, the password rules, proof of the email, sign-in, the limit for wrong passwords, reset, and sign-out of all devices.
- `sync-consent`: the consent before the first send, and its honest text.
- `phones`: the list of phones, the removal of one phone, and the notices on the other phones.
- `recovery-code`: the code at the first start of the sync, the check before the first send, and a new code.
- `new-phone`: locked records, the QR, the recovery code, the join of two sets of records, and the loss of all phones and the code.
- `sync`: equal data on all phones, equal names, repeated sends, the state page, locked data, damaged data, missing changes and an app that is too old.
- `sync-conflicts`: two versions of a record, a wallet, a category or a favorite, and a deletion against a change.
- `sync-exit`: sign-out from one phone, and stop of the sync.
- `account-deletion`: deletion of the account from the app.
- `server-access`: separation of accounts, sessions, the password before a sensitive step, and secrets on the server.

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
| Complete | SINK-2 to SINK-13, SINK-15 to SINK-21, SINK-23, UMUM-5, CAT-9 (new test with an active sync), AMAN-4, DATA-5 |
| One part only | SINK-1: only the parts of stages 1 and 2. SINK-14: stored receipt photos come in stage 8. SINK-22: shared wallets come in stage 9 and receipt photos in stage 8. AMAN-2: shared wallets come in stage 9. DATA-4: only the way from the app. PRIV-7: the consent only, and the privacy policy is a different document. AMAN-1: data is locked before the send, and the test on the server that users can reach comes before the MVP goes to users |
| Obeyed, not complete here | AMAN-5, PRIV-1, PRIV-3, UMUM-3, UMUM-7, CAT-6, AKSES-1, AKSES-3 |

### Where each code has its scenarios

| Code | Spec | Requirement |
|---|---|---|
| SINK-1 | `account`, `local-data-safety` | The app works without an account; The app works without internet |
| SINK-2 | `sync` | Two phones have the same data |
| SINK-3 | `sync` | Records from two offline phones come together |
| SINK-4 | `sync` | A repeated send stores a record one time |
| SINK-5 | `sync-conflicts` | The app keeps the two versions of a record; The app keeps the two versions of a wallet, a category and a favorite; The app shows how many items need a decision |
| SINK-6 | `sync-conflicts`, `trash` | A deletion and a change need a decision; The app removes a record after 30 days |
| SINK-7 | `new-phone`, `sync` | The app asks before it joins two sets of records; Items with the same name both stay; All phones show the same names for equal items |
| SINK-8 | `sync`, `app-navigation` | The page "Sinkronisasi" shows the true state; An app that is too old stops the sync safely; "Pengaturan" shows no false state |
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
| SINK-23 | `phones`, `server-access`, `app-navigation` | All requirements of `phones`; The server asks for the password before a sensitive step; The account and the sync have visible entrances |
| CAT-9 | `local-data-safety`, `sync`, `trash` | The app works without internet; Records from two offline phones come together |
| AMAN-2 | `server-access` | An account cannot read or change data of another account |
| AMAN-4 | `account`, `server-access` | Five wrong passwords start a wait of 15 minutes; A user can sign out of all devices; A signed-in phone has its own limit for wrong passwords |
| DATA-4 | `account-deletion` | The app explains the deletion of the account; The deletion needs a second confirmation; The user selects what happens with the records on this phone |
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
| Deletion of a wallet or a category | Not in stage 1. They can only go to the archive |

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
| 140 | A list of phones and "Lepas", with a new recovery code in the same step | `phones` |
| 141 | A question for each conflict of a record, a wallet, a category or a favorite. The changed version stays visible until the selection | `sync-conflicts` |
| 142 | Equal names: keep the two items, and the second one gets a different name | `sync`, `new-phone` |
| 143 | Keep or delete the records on this phone after the deletion of the account | `account-deletion` |

## Closed questions

All questions of the first version have an answer. No question for the owner is open.

| No. | Answer | Source | Spec |
|---|---|---|---|
| Q-1 | The changed version stays visible with a mark on all phones until the user selects | Owner decision 141 | `sync-conflicts` |
| Q-2 | Keep the two items. The second one gets a different name, for example "Tunai (2)", and the user can change it | Owner decision 142 | `sync`, `new-phone` |
| Q-3 | The app asks also for a wallet, a category and a favorite | Owner decision 141 | `sync-conflicts` |
| Q-4 | The user keeps or deletes the records on this phone. The other phones keep their records | Owner decision 143 | `account-deletion` |
| Q-5 | Deleted data stays in a server backup for 30 days at most | Technical decision, DATA-5 | `account-deletion`, `sync-exit`, `sync-consent` |
| Q-6 | The user can remove one phone, together with a new recovery code | Owner decision 140, SINK-23 | `phones` |
| Q-7 | A direct answer that the email has an account, and 10 new accounts at most in one hour for each address. The reset page keeps the equal answer | Technical decision | `account` |
| Q-8 | A reset by email ends the wait of 15 minutes | Technical decision | `account` |
| Q-9 | The proof link is valid for 24 hours, and the user can ask for a new one | Technical decision | `account` |
| Q-10 | The user types a part of the new recovery code. The old code stops immediately after this step | Technical decision | `recovery-code`, `phones` |

### One point for the Tech Lead Manager

One phone only used a favorite, and another phone deleted it. The PRD does not tell if this is a change (SINK-6). `design.md` proposes that the deletion wins without a question. The specs have no scenario for this case until it is confirmed.

## Differences between the documents

| Difference | Treatment in this change |
|---|---|
| PRIV-7 wants the consent to name shared wallets and AI receipt photos. These parts do not exist in stage 2, and UMUM-3 forbids a false state | The text names them as PRIV-7 says, and does not suggest that they are available. The Tech Lead Manager confirmed this |
| CAT-6 says that a deletion is permanent after 30 days. SINK-6 says that a change on an offline phone is not lost silently | The app asks the user. This can bring a record back after day 30, but only from a phone that still has it |
| The prototype shows "Minimal 8 karakter" and "Coba tiga kata yang tidak berkaitan." Decision 84 and `design.md` have 15 characters and a sentence | The specs use the texts of `design.md` |
| `design.md` lists the sync button and the time of the sign-in limit as open | Decisions 135 and 136 are newer and answer them |
| Design screens 15B and 19 name the API key, receipt photos and shared wallets as deleted or kept data | These parts do not exist in stage 2. The text names only existing data |
| Design screen 10 names only the email, the sync time, the number and size of the data, and shared wallets | The text also needs the other data of F13. The scenario "Read what stays visible" has the complete list |
| Design screen 36 shows the time of the last use of each phone ("Terakhir aktif 20 Des, 19.12"). `design.md` does not send this time to the phones, and the server writes it one time each day | The specs do not have this time. The Tech Lead Manager decides: remove it from the screen or add it to the design |
| Design screen 36 tells the user to replace the recovery code after "Lepas" | SINK-23 replaces the code in the same step. The text of the screen must change |
| Design screens 33C and 33D show the model of the new phone. The QR has no name (decision 15 of `design.md`) | The screens say "HP baru" until the name arrives with the sync |
| Design screen 08 says that an account is necessary for shared wallets. They do not exist in stage 2, and UMUM-3 forbids a false state | The page "Buat akun" names only the sync and the backup |
| Two phones of the same model have the same name in the list. The PRD and `design.md` do not tell how the user sees the difference | The scenario "Two phones of the same model" needs a visible difference. The design team and the Backend Developer select it |

### Technical details that this change adds

These points follow from a PRD rule or keep data safe. The Tech Lead Manager can change them in the review.

- The number of records in SINK-7: a transfer with its fee is one record, a split expense is one record, and the trash does not count. The join includes the trash.
- "Batal" in SINK-7 stops only the sync on this phone. The two sets stay.
- The app compares complete versions of a record. It does not mix the fields of two versions.
- The sync works while the app is open. The app does not promise a sync in the background.
- When the user stops the sync or starts new on one phone, the other phones keep their records, tell the user and send nothing.
- A new start of the sync after a stop asks for the consent again and makes a new recovery code.
- A sign-out of all devices includes the current phone, as the text of design screen 23 says.
- A password check on a phone that can open the records has its own counter for each session (F11). Thus a person who knows only the email cannot stop these steps.
- One password check is valid for one step, one time, for 10 minutes.
- The server sends an email after the deletion of the server copy or of the account (F10).
- After a sign-out without internet, the phone sends one later message that ends its session. It has no record (F12).
- The number in "Tunai (2)" is only shown. It goes away when the other item gets a different name.
- A record that changed two times before a send counts as one unsent change.
- A move of a wallet or a category to the archive is a change. When another phone changed the same item offline, the app asks the user.
- A phone that signed out with "hapus dari HP" without internet stays in the list until the user removes it.
- When the password changed after a server backup, a restore of this backup can make a new reset necessary.
- A restored server backup does not bring a deleted account back.
- In the search test of SINK-14, "Kopi" and "20000" can occur by chance in locked data or in a time. For this reason, the test also uses unique values.
- The account card opens "Masuk" for a user without an account, because this page also has the link to "Buat akun".

## Impact

- Code: a new local server, and in the phone app the account, the sync, the encryption, "Pengaturan", the introduction and the trash. `design.md` gives the parts, and `tasks.md` gives the owner of each folder.
- Data: each synced item needs a state on the phone. An update from a stage 1 version must keep all data (CAT-9).
- Dependencies: `design.md` names the packages. A camera is necessary for the QR. No service, account or purchase is necessary.
- Screens: `LAYAR-TAHAP-2.md` has the screens of this stage. The design team changes them for decisions 140 to 143 and for F8, F9 and F13. Parts that are not drawn have the mark "(screen in work)" or "(text in work)".
- Tests: all scenarios use sample data and a local server. Some scenarios need two phones or two emulators. The QR scan needs a phone test.

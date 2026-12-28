# Design

## Context

`docs/architecture.md` gives the layers and the rules. This document gives the reason for each choice that had more than one good option.

Two facts limit the choices. Expo Go and the web test tool have no SQLCipher, and they give no error when the app sets a key. The tests run on Node.js, where the native parts of Expo do not exist.

## Goals / Non-Goals

**Goals:**

- A developer can build a feature with the public functions of this base only.
- A wrong import, an effect in a component, a comment or a missing text key makes `npm run check` fail.
- The tests use the same SQL as the app.

**Non-Goals:**

- Repositories, default categories and screens of stage 1.
- Proof on a physical phone. `tasks.md` gives these tasks the mark "phone test".

## Decisions

### 1. One connection with a lock in our code

`expo-sqlite` has two transaction functions. `withTransactionAsync` lets a different query run inside the transaction. `withExclusiveTransactionAsync` opens a second connection, which has no key and no foreign keys, and it does not work on web.

The app keeps one connection. A queue in `data/database` runs one task at a time. A write is one task: `BEGIN IMMEDIATE`, the statements, `COMMIT`. A read outside the transaction waits until the transaction ends.

Result: inside a transaction, use only the `sql` value that the transaction gives. A call to `database` inside a transaction waits forever, and the test stops with a timeout. After the end of the transaction, the `sql` value throws an error.

### 2. Two drivers below the same SQL

A repository gets a `Database`. The app gives it `expo-sqlite`, and the tests give it `node:sqlite`, which is part of Node.js 22. The queue and the transaction code are the same in both cases.

Not used: a copy of the database behaviour in JavaScript, because it does not find errors in SQL. Not used: `better-sqlite3`, because it is a native package that needs a compiler or a download for each Node.js version.

### 3. The check of the encryption

The order is: read `PRAGMA cipher_version`, set the key, read `PRAGMA cipher_status`, read one table. The last step is necessary because SQLCipher reports a wrong key only at the first read.

- The key is 32 random bytes from `expo-crypto`. The app saves the key before it uses the key. A crash between the two steps loses nothing.
- When the key does not open the file, the app stops with the code `database_unreadable`. It does not make a new file and it deletes nothing.
- When the file has data and the key store has no key, the app gives the same code. It does not make a new key.
- After the user confirms "Mulai baru" (owner decision 62), the app makes a new file with the next number and its own key. It saves the number after the new file opens. The old file and the old key stay.
- A production build without SQLCipher stops with the code `encryption_missing`.
- A development build without SQLCipher opens the file and the app shows a notice.

### 4. No Android backup of the files

Android can copy the app files to the Google account. The key in `expo-secure-store` cannot go with them, because the phone hardware protects it. The copy of the database is then unreadable on a new phone. For this reason `android.allowBackup` is `false`. In stage 2, the account gives the backup.

Some phones with Android 12 or later ignore this setting when they copy the files directly to a new phone. The plugin of `expo-secure-store` adds rules that permit only the shared preferences in such a copy. The database file stays on the old phone, and the app on the new phone starts empty.

### 5. One font family for each weight

Expo SDK 58 can load a variable font, and it can put more than one weight in a family. On Android 9 and older, a font that the app loads at run time shows only one weight of the family. The font plugin does not work in Expo Go and on web.

The app loads one static file for each weight and gives each file its own family name. A text style has the family name and no `fontWeight`. This works in all four places.

### 6. All queries are old after each write

A write can change balances, lists and totals on more than one screen (CAT-5). The query client has one function that marks all queries as old after each successful write. A developer cannot forget it.

The network mode is `always`, because the data is on the phone. With the default mode, a read stops when the phone has no internet connection (CAT-9).

### 7. Money and dates without library types

`Money` is an object with an integer and a currency code. The type system then rejects a plain number, and `addMoney` rejects two different currencies.

A local date is a string `YYYY-MM-DD`. The calculations use integers and not `Date`, because a `Date` object always has a time zone and can move a record to a different day (TGL-1).

### 8. Our own lint rule for the layers

The rule `import/no-restricted-paths` can check folders, but it needs one entry for each feature. A new feature folder would have no check until a person adds it. Our rule reads the feature name from the file path, so a new feature has the check immediately. A test gives a bad example and a good example to each rule.

### 9. A development build on the build service of Expo

Expo Go has no SQLCipher, and at the time of this decision this laptop had no Android SDK. Since 28 December 2026 this laptop makes the release variant for the phone test (owner decision 91, `docs/android-test-build.md`). The owner permits the build service of Expo for test builds (owner decision 82). The decision covers the free plan and Android. It does not cover a payment, an Apple account or a store.

- The profile `development` makes a debug APK with `expo-dev-client`. A debug APK lets `adb` copy the database file from the phone. A release APK does not.
- The Android package is `com.example.personalfinance`. It is temporary. The final name is a different app for Android, with its own empty data. Google Play does not accept `com.example`, so this name cannot go to the store by mistake.
- The file `.easignore` is in the root of the repository, because EAS CLI reads it only there. It replaces all `.gitignore` files. For this reason it repeats their rules for secrets, keys and databases. It also keeps `.agents`, `.claude`, `docs` and `openspec` on the laptop.
- Before the first upload, a person or an agent reads the list of files that EAS CLI would send.
- EAS CLI is not a dependency of the app. The commands use `npx` with a fixed version.
- `react-native-reanimated` and `react-native-worklets` have the fixed versions of the Expo SDK 58 list. Without them, npm selects newer versions that do not compile with this SDK. Examine the two versions at each SDK upgrade.
- The token of the Expo account is in OpenBot only. It is not in a file of the repository, in a log or in a report.

The proof of AMAN-1 uses a copy of the file. The copy does not start with the text `SQLite format 3`, and SQLite without the key cannot read a table. The hidden notice is not sufficient proof, because the app itself decides to hide it.

## Risks / Trade-offs

- [The lock makes reads wait for a write] → A write on the phone takes a few milliseconds. The tests show the order.
- [The key is lost after a restore to a different phone] → The app keeps the file and offers "Coba lagi" and "Mulai baru" (owner decision 62).
- [The tests do not use `expo-sqlite`] → The driver is a small file without logic. A phone test checks it together with the encryption.
- [The first migration can change while the specs of stage 1 change] → No release has it. After the first tag, only a new migration can change a table.

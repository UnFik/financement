# Tasks

The Tech Lead Manager does sections 1 to 7. One developer does section 8. Section 9 needs a physical phone. The Mobile Developer does section 10, and its result is necessary for task 9.2.

## 1. Configuration (Tech Lead Manager: the root of `mobile`)

- [x] 1.1 Set the package name, the scripts, the app config, TypeScript, Metro, Prettier, Jest and the standard lint rules. Remove the template code. Check: `npm run check` passes, and `npx expo config` shows the plugins
- [x] 1.2 Add our own lint rules for the layers, the effects and the comments. Test: `eslint.config.test.ts` gives a bad and a good example to each rule

## 2. Theme (Tech Lead Manager: `src/theme`)

- [x] 2.1 Add the colours for light and dark, the sizes, the font files, the text styles and `useTheme`. Test: the text colours have the contrast of AKSES-2, and each text style has a font that the app loads

## 3. Texts (Tech Lead Manager: `src/i18n`)

- [x] 3.1 Add the typed function `t`, the Indonesian texts and the names of days and months. Test: a variable goes into the text, a date has the form of the design, and the type check rejects an unknown key

## 4. Domain (Tech Lead Manager: `src/domain`)

- [x] 4.1 Add `DomainError` and money. Test: the examples of UANG-1 to UANG-6, the limits and the input of the keypad (CAT-2)
- [x] 4.2 Add the local date. Test: leap years, month ends and the date of the phone at 00.30 (TGL-1)
- [x] 4.3 Add the period with a start day. Test: the example of R-2.1, start day 31, and no missing or double day in ten years (TGL-5)

## 5. Data (Tech Lead Manager: `src/data/database`, `src/data/migrations`)

- [x] 5.1 Add the interfaces `Sql` and `Database`, the queue and the drivers for `expo-sqlite` and `node:sqlite`. Test: two writes at the same time do not mix, and an error removes all statements of its transaction
- [x] 5.2 Add the migration runner. Test: each migration runs one time, a failed migration changes nothing, and a newer database gives an error
- [x] 5.3 Add the check of the encryption and the key store. Test: each step of decision 3 in `design.md`, with a driver that acts as SQLCipher
- [x] 5.4 Add the first migration. Test: the table rules reject bad rows, and the lists use their indexes
- [x] 5.5 Add `DataContext`. Test: the ids are different, and the clock gives the local date

## 6. Test tools (Tech Lead Manager: `src/test`)

- [x] 6.1 Add the test database, the test context and the render helper. Test: a sample part reads a value from the database and shows it

## 7. Start of the app (Tech Lead Manager: `src/app`, `src/hooks`, `src/components/AppText`)

- [x] 7.1 Add `AppText`. Test: the text has the font and the colour of its style
- [x] 7.2 Add the query client, the data provider and the start of the app. Test: a write marks all queries as old (CAT-5), and the start shows the correct message for each error code
- [x] 7.3 Add the root layout and one temporary screen. Test: the route shows an amount, a date and the version of the database

## 8. Shared parts (one developer: `src/components`)

The numbers are the screens in the prototype and in the design file. Each part has its texts from the props, a role and a name for the screen reader, and light and dark colours.

- [x] 8.1 `Icon`: the line icons of the design as SVG, with a size and a colour name. Screens 24663, 12097 and 2276. Test: each icon name draws, and an unknown name fails the type check
- [x] 8.2 `Button`: the main button, the second button, the text button and the button for a danger. States: pressed, off and busy. Screens 2229, 2863 and 3298. Test: a busy button ignores a tap (CAT-8), and the height is 48 or more
- [x] 8.3 `PageHeader`: the title in the centre, the back button and one action on the right. Screens 3208, 3242 and 3406. Test: the back button has a name, and a long title stays complete
- [x] 8.4 `ListRow`: an icon, a title, a detail, an amount and an arrow. Screens 3208, 3340, 3506 and 2380. Test: the screen reader reads the title, the detail and the amount with its sign (AKSES-5)
- [x] 8.5 `Card`: a box with a title and an action. Screens 2276 and 3381. Test: a card with an action is one button with one name
- [x] 8.6 `ChoiceSheet`: a list from the bottom with one selected value. Screen 24663. Test: the selected row has the state "selected", and the phone back button closes the sheet
- [x] 8.7 `ConfirmSheet`: a question, an effect and two buttons. Screens 3298 and 3533. Test: a tap outside changes nothing
- [x] 8.8 `TextField`: a label, a value, a help text and an error. Screens 2249, 3406, 3113 and 12325. Test: an error names the field and keeps the value (CAT-2)
- [x] 8.9 `Chip`: one choice in a row of choices. Screens 2863, 3208 and 2249. Test: the touch height is 48, and the state is not only a colour (AKSES-1)
- [x] 8.10 `EmptyState`: a picture, a title, one explanation and one next step. Screens 7845, 5737, 5719, 5773, 5809 and 6025. Test: the next step is a button (UMUM-3)
- [x] 8.11 `Notice`: a message, an error or a success on the page. Screens 7891, 3003 and 3034. Test: the screen reader reads a new notice
- [x] 8.12 `Keypad`: the digits, 000 and delete, with the amount above. Screen 2863. Test: a digit after the limit changes nothing, and a large amount stays on one line
- [x] 8.13 `BottomMenu`: Beranda, Anggaran, Catat, Tagihan and Laporan. Screens 2276 and 7845. Test: the current page has the state "selected"

## 9. Phone tests (a person with a phone)

- [ ] 9.1 Phone test: start the app in Expo Go on Android. The fonts, the temporary screen and the notice about sample data are correct
- [ ] 9.2 Phone test: make a development build with SQLCipher. The notice does not show, and a copy of the database file is not readable without the key (AMAN-1)
- [ ] 9.3 Phone test: start a production build. The splash screen changes to the first screen without a white flash in light and in dark
- [ ] 9.4 Phone test: set the text size of the phone to 200%. All text on the temporary screen stays complete (AKSES-3)

## 10. Development build (Mobile Developer: the app config, `eas.json` and `.easignore`)

- [x] 10.1 Add `expo-dev-client`, the temporary Android package, `eas.json` with the profile `development`, and `.easignore`. Check: `npm run check` and `npx expo-doctor` pass, and `npx expo config` shows the package and `useSQLCipher`
- [x] 10.2 Connect the project to the Expo account and read the files that EAS CLI would send. Check: the list has no secret, no key, no database and none of `.agents`, `.claude`, `docs` and `openspec`. Set `EAS_NO_VCS=1` for `build:inspect` and for `build`. Without it, EAS CLI also sends a copy of `.git`, and that copy contains the files that `.easignore` excludes
- [x] 10.3 Make the Android build on the free plan. Check: the build has the status "finished", the APK is a debug APK, and it contains the library of SQLCipher
- [x] 10.4 Write the steps for the phone test of 9.2, with the copy of the database file. Check: each command is correct on this laptop, as far as possible without a phone

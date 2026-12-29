# Tasks

## Order

1. `add-app-foundation` sections 4 to 7 come first. Section 8 of that change (the shared parts) can continue at the same time as track A.
2. The Tech Lead Manager does section 1.
3. Track A starts. Tracks B, C and D start at the same time with the tasks that have the mark "no data", because these tasks get all values from props.
4. The other tasks of B, C and D start when the A task in their brackets is complete.
5. The Tech Lead Manager does section 8 before the open tasks of tracks B, C and D.
6. Sections 6 and 7 come last.

These tasks are ready early, because a different track waits for them:

| Task | Who waits |
|---|---|
| 2.1 types | B, C, D |
| 3.1 date picker | C (4.3), D (5.9) |
| 3.2 to 3.5 other form parts | D (5.9 to 5.11) |
| 3.15 question about the opening balance | D (5.9, 5.10) |
| 5.1 and 5.2 record row and record days | C (4.8, 4.9) |

## Folders

All paths are in `mobile/src`. Each track changes only its own folders, its own text files and its own route files.

| Track | Owns |
|---|---|
| Tech Lead Manager | each `_layout.tsx` in `app`, `components/PageStack`, `components/PageError`, `i18n/id/index.ts`, `data/database`, `data/migrations`, `theme`, `test` |
| A data | `data/wallets`, `data/records`, `data/categories`, `data/favorites`, `data/settings`, `data/types.ts`, `domain/records`, `domain/wallets`, `hooks/queries`, `hooks/useToday` |
| B record entry | `features/record-entry`, `features/favorites`, `components/DatePicker`, `components/WalletPicker`, `components/CategoryPanel`, `components/TransferFee`, `components/SplitEditor`, `components/OpeningBalanceQuestion`, `i18n/id/recordEntry.ts`, `i18n/id/favorites.ts` |
| C wallets, categories, start, settings | `features/wallets`, `features/categories`, `features/onboarding`, `features/settings`, `features/later-stage`, `components/WalletFields`, `i18n/id/wallets.ts`, `i18n/id/categories.ts`, `i18n/id/onboarding.ts`, `i18n/id/settings.ts`, `i18n/id/laterStage.ts` |
| D list, detail, trash, Beranda | `features/record-history`, `features/trash`, `features/home`, `components/RecordRow`, `components/RecordDays`, `i18n/id/recordHistory.ts`, `i18n/id/trash.ts`, `i18n/id/home.ts` |

The routes of the introduction are in `app/onboarding`. All other routes are in `app/(main)`.

A feature cannot import a different feature. For this reason, the form parts that the entry form and "Ubah transaksi" use together are in `components`. They cannot read data. The screen gives them the data.

## Marks

- **(screen in work)** and **(text in work)**: the design does not have this screen or text. Build the behaviour first. Do not guess the appearance. `KRITERIA-TERIMA.md` section 11 has the proposed texts.
- **(no data)**: the task does not wait for track A.
- **phone test**: the task needs a physical phone.

The foundation tests the rules for currencies, decimals, the rupiah format and rounding (UANG-2 to UANG-5, task 4.1 of that change). Do not test them again in each track. Use its functions.

`KRITERIA-TERIMA.md` in the product folder (`tahap-1`) has the screen numbers, the steps and the proposed texts.

## 1. Before the tracks (Tech Lead Manager)

- [x] 1.1 Compare the first migration with the specs and correct it before the first tag. The tables must hold: the balance date and the type of a wallet, the four record types, the two wallets of a transfer, the link from a fee to its transfer, the parts of a split, a built-in category with its language key and its changed name, the archive date, a category with its icon, a favorite with its record type and its time of use, the date, time zone and deletion time of a record, and the history. Test: the table rules reject an income with a split and a transfer with the same two wallets
- [x] 1.2 Add all route files of stage 1 with a temporary screen, and an empty text file for each feature. After this task, a developer replaces only their own route file. Test: each route opens, and the type check accepts a link to each route

## 2. Track A: data (waits for section 1)

- [x] 2.1 Add the types of a wallet, a record, a category, a favorite and a history row in `data/types.ts`. Test: the type check rejects an income with parts and a transfer with a category (R-4.1, CAT-12)
- [x] 2.2 Save, read, list and change a wallet, with a history row for each write. Test: Rp 0 is accepted, an empty name is refused, 50 characters are accepted and 51 are refused, " bca " is refused when "BCA" exists or is archived, "bca" can become "BCA", "Tunai" cannot become "Kartu kredit" and the opposite is also refused, the list has the order of creation, and an error has no name and no amount (CAT-2, PRIV-1). With a first record on 19 December, a balance date of 20 December is refused with the date of that record, and 19 December is accepted. A record in the trash does not count (owner decision 73)
- [x] 2.3 Add the 13 built-in categories at the first start. List, archive and activate a category. Test: a second start adds nothing, an archived category is not in the list for the panel, the last active category of a list cannot go to the archive, "Biaya admin" can go to the archive, and a second language changes the built-in names only (CAT-7, UMUM-6)
- [x] 2.4 Add a category with an icon, and change its name and its icon. Test: an empty name is refused, " hiburan " is refused in the expense list when "Hiburan" exists or is archived, "Hiburan" is accepted in the income list, 50 characters are accepted and 51 are refused, a changed built-in name stays after a new start, and old records show the new name
- [x] 2.5 Add the check of the input and save an expense and an income. Test: all errors come together (CAT-2, CAT-11, CAT-13), two saves with one id make one record (CAT-8), a name of 50 characters is accepted and one of 51 is refused, and an error in the transaction changes nothing
- [x] 2.6 Calculate the balance of a wallet, its calculation page and "Saldo pribadi". Test: Rp 100.000 minus Rp 25.500 is Rp 74.500 (CAT-1), a balance can be below zero, ten times Rp 25.500 is exact (UANG-1), and a credit card with an owed amount of Rp 500.000 does not change "Saldo pribadi" of Rp 28.400.000 (KAY-1)
- [x] 2.7 Calculate the shares in `domain/wallets`. Test: 87, 8 and 5; 34, 33 and 33; no shares for a total of Rp 0 or an ordinary wallet below zero; no share for a credit card (UANG-7)
- [x] 2.8 Save a transfer with an optional fee as one write. Test: the examples of CAT-3 and CAT-4, the fee has "Biaya admin" also after a change of its name and after its archive, the same wallet two times is refused, a stop after the first side changes nothing (PRD 4.3), and the payment of a credit card makes no second expense (CAT-10)
- [x] 2.9 Check and save a split expense. Test: one category is refused, the same category two times is refused, Rp 70.000 and Rp 30.000 are saved exactly, the balance changes one time (R-4.1), and Rp 10.000 or Rp 1 that is left gives an error (R-4.2)
- [x] 2.10 Save an adjustment of a balance. Test: −Rp 10.000 and +Rp 10.000 give the real balance, a difference of Rp 0 makes no record, and the month totals stay the same (PRD 4.4)
- [x] 2.11 Change a record of each type. Test: balances and totals follow a change of amount, wallet, date and category (CAT-5), a fee of Rp 2.500 changes to Rp 5.000 and can go away, the fee gets the new date of its transfer, a change of the type is refused, the id stays the same, and the history has the values before and after (UMUM-5). A change of an adjustment is refused (owner decision 74). An archived wallet that gets Rp 8.000 is active again, and the result of the write gives the wallet (owner decision 72)
- [x] 2.12 Delete, list, restore and permanently remove a record. Test: a restore gives the same numbers (CAT-6), a transfer of Rp 50.000 and its fee of Rp 2.500 move as one event (Rp 947.500 to Rp 1.000.000 and back), and day 30 removes the record and its history. A deletion or a restore that gives an archived wallet a balance activates it, and the result gives the wallet (owner decision 72). A restore of an expense of 19 December, after a move of the balance date to 21 December, gives a balance date of 19 December and the balance from before the deletion
- [x] 2.13 List records by day with the search, the month, the wallet and the category. Test: "kopi" finds "Kopi" and "Kopi susu", a transfer is in the list of its two wallets, the category "Makan & Minum" gives Rp 70.000 of a split of Rp 70.000 and Rp 30.000, and the number and total of the result are correct (PRD 2.1)
- [x] 2.14 Calculate "Masuk" and "Keluar" of a month, of one wallet and of a day. Test: transfers and adjustments are not in the month totals (CAT-3), the total of a day with expenses of Rp 50.000 and an income of Rp 5.000.000 is −Rp 50.000, the totals of one wallet include transfers, and a time zone change moves no record (TGL-1)
- [x] 2.15 Save, list, change and delete a favorite for each record type, and set its time of use. Test: the three lists are separate, " kopi " is refused when "Kopi" is in the same list, 50 characters are accepted and 51 are refused, a selection puts a favorite first, a new favorite is first, a change of the name does not change the order, and old records keep their names (R-3.2, R-3.3)
- [x] 2.16 Store the end of the introduction and "Lewati". "Lewati" makes the wallet "Tunai" in the same write. Give the last wallet of each record type from the records. Test: the last wallet is different for an expense and an income, an archived wallet gives the first wallet of the list, two calls make one wallet (CAT-8), and a stop in the write leaves the introduction open
- [x] 2.17 Add the queries and the writes for the screens in `hooks/queries`. Test: after a write, each query gives the new value (CAT-5), and all queries work without a network (CAT-9)
- [x] 2.18 Add `hooks/useToday` and the permanent removal at the start and at a new day. Test: the date changes at midnight and when the app comes back to the screen (CAT-6, TGL-1)
- [x] 2.19 Refuse a date after the current day, and move the opening balance for a record from before the balance date, in the same write as the record. Test, with 21 December 2026 as the current day: 21 December is accepted and 22 December is refused (TGL-1). With an opening balance of Rp 100.000 on 21 December: an expense of Rp 25.500 on 19 December without a move gives the question and saves nothing. With a move, the opening balance is Rp 125.500 on 19 December and the balance stays Rp 100.000. An income of Rp 50.000 gives an opening balance of Rp 50.000, and the balance stays Rp 100.000. A transfer of Rp 50.000 with a fee of Rp 2.500 changes the opening balances of Rp 1.000.000 and Rp 200.000 to Rp 1.052.500 and Rp 150.000, and the balances stay the same. A credit card with an owed opening balance of Rp 500.000 and an old purchase of Rp 100.000 gets an owed opening balance of Rp 400.000. An error in the write changes nothing (PRD 4.4)
- [x] 2.20 Archive and activate a wallet. Test: "Tunai" with Rp 1.450.000 is refused, and also a wallet with −Rp 15.500 and a card with an owed amount of Rp 500.000. After a transfer of Rp 1.450.000 to "Rekening Utama", "Tunai" has Rp 0 and goes to the archive. It is not in the list and not in the choices, its old records show "Tunai", its name cannot be used for a new wallet, and the activation puts it back (PRD 2.1)

## 3. Track B: record entry (waits for `add-app-foundation` section 8)

- [x] 3.1 `DatePicker` (no data). Screens 43175 to 44375. Test: a selection gives a local date, a day after the current day cannot be selected, and the current day and the selected day have different names for the screen reader (TGL-1)
- [x] 3.2 `WalletPicker` (no data). Screens 40824, 41118, 41526, 41799 and 41891. Test: the rows show the type, the name and the balance, a credit card shows "Terutang", the selected wallet has a mark (AKSES-1), and the wallet of the other side of a transfer shows "Sudah dipakai di Dari" and cannot be selected
- [x] 3.3 `CategoryPanel` (no data). Screens 24663 and 30043. Test: a selection gives one category, a close gives no change, and only an expense has "Bagi ke beberapa kategori" (CAT-13)
- [x] 3.4 `TransferFee` (no data). Screens 45187 to 45463. Test: an empty fee is "Tidak ada", Rp 2.500 shows "Total berkurang Rp 52.500", and "Hapus biaya" gives "Tidak ada" again (CAT-4)
- [x] 3.5 `SplitEditor` (no data). Screens 3034, 3059 and 45778 to 46196. Test: the texts for Rp 10.000 left, complete and "Lebih Rp 10.000 dari belanja" (R-4.2), a category of a different part cannot be selected, one category is refused (text in work), and the bar has text (AKSES-7)
- [x] 3.6 Add the state of the form. Test: a change of the type keeps amount, name and date, clears the category and removes the parts (CAT-12), and a favorite changes only the name (R-3.1)
- [x] 3.7 Build the forms "Pengeluaran" and "Pemasukan" with the title choices (2.17). Screens 2863, 11634, 11760, 2932 and 11943. Test: the start values are correct, the wallet is the last wallet of the type, and the current type has a mark (PRD 2.1, CAT-12). A test version shows the short `TestNotice`
- [x] 3.8 Connect the category panel, the wallet picker and the date picker to the form (3.1, 3.2, 3.3). Screens 24663 and 30043. Test: each selection changes only its own field (CAT-13), and "Tambah dompet" in the wallet picker comes back with the new wallet and all input
- [x] 3.9 Save an expense and an income, with the errors next to the fields (2.5, 2.17). Screens 3003, 13490 and 57412. Test: all errors show together, the input stays (CAT-2), two fast taps make one record (CAT-8), and a failed save keeps the form
- [x] 3.10 Build "Catatan tersimpan" for an expense, an income and a transfer. Screens 3553 and 46430 (screen in work for an income and a transfer). Test: the page shows the saved values of each type, a split shows "Dibagi 2 kategori", and the back button does not open the saved form (AKSES-6, CAT-8)
- [x] 3.11 Build the form "Transfer" with the fee (2.8, 3.4). Screens 2967, 12097, 13785, 13877 and 42167. Test: the example of CAT-4 from the form to the balances, the wallet of the other side is not a possible choice, and the text for one wallet only
- [x] 3.12 Build "Bagi kategori" for a new expense (2.9, 3.5). Screens 3034, 3059, 46234 and 46332. Test: the example of R-4.1, the category of the form is the first part with no amount, a form without a category starts without a part, a refused save (R-4.2), an amount of Rp 0 does not open the page, "Simpan" goes back to the form and saves no record, and a return without a change
- [x] 3.13 Show the favorites of the current type on the forms (2.15). Screens 2863, 11442, 2932 and 2967. Test: two rows at most and one row for a transfer, "Tambah" is the last button (R-3.3), only an equal name has the mark, and the last used favorite is first at the next start of the form
- [x] 3.14 Build the page "Favorit" with add, change and delete (2.15). Screens 3084, 12325, 3113, 5773 and 58025. Test: a tap fills only the name (R-3.1), the form keeps its input, an equal name and a name of 51 characters show an error (text in work), old records keep their names (R-3.2), and a deletion asks first (AKSES-6)
- [x] 3.15 Build `OpeningBalanceQuestion` and ask before a save from before the opening balance, for an expense, an income and a transfer (2.19, 3.9, 3.11). Screens 57720 and 57818. The text for two wallets is not in the design (text in work). Test: "Majukan saldo awal ke 19 Des" saves the record and keeps the balance of Rp 100.000, "Ganti tanggal catatan" opens the calendar and keeps the input, and the same day as the opening balance gives no question (PRD 4.4)
- [x] 3.16 Add "Tukar Dari dan Ke" to the form of a new transfer and to "Ubah transaksi" (owner decision 90). The button is not in the design yet (screen in work). Test: the two wallets change places, the other input stays, the balances and the fee follow the new direction, and the button does not show with one wallet

## 4. Track C: wallets, categories, start and settings (waits for `add-app-foundation` section 8)

- [x] 4.1 Build the page for later stages and connect its entrances (no data). Screens 59778, 59814 and 59850. Test: each entrance of the spec `app-navigation` opens the page with its name and without an amount (UMUM-3, UMUM-7)
- [x] 4.2 Build "Pengaturan" (2.3). Screens 59610 and 59691. Test: "Kategori" shows "13 aktif", each row of a later stage shows "Tahap berikutnya", and the account card shows "Belum ada akun" (UMUM-3, UMUM-7). A test version shows `TestNotice`
- [x] 4.3 `WalletFields` for "Dompet pertama", "Tambah dompet" and "Ubah dompet" (3.1). Screens 2249 and 3406. Test: "Kartu kredit" has the label "Saldo awal terutang", an empty name, an equal name and a name of 51 characters show their errors (CAT-2) (text in work), a day after the current day cannot be selected, and "Ubah dompet" does not permit a change to or from "Kartu kredit"
- [x] 4.4 Build steps 1 and 2 of the introduction (no data). Screens 2229 and 7785. Test: the texts are complete, and the app asks for no permission (UMUM-2)
- [x] 4.5 Build step 3 and open Beranda at the next start (2.2, 2.16, 4.3). Screen 2249. Test: "Uang harian" with Rp 500.000 is on Beranda, and the introduction does not come again (UMUM-2)
- [x] 4.6 Add "Lewati" to the three steps (2.16). Screen 7891. Test: each step makes one wallet "Tunai" with Rp 0, and the input of step 3 is not used (owner decision 54)
- [x] 4.7 Build "Dompet" with the shares (2.6, 2.7). Screens 3340, 5719, 58100 and 58379. Test: the example with 87%, 8% and 5%, the text for each bar part (AKSES-7), no shares at Rp 0, a credit card shows "Terutang Rp 500.000" and no share, and the empty state (UMUM-3)
- [x] 4.8 Build "Tambah dompet" and the calculation of the balance (2.6, 4.3, 5.1). Screens 3406 and 3433. Test: the example of CAT-1, a new wallet opens its calculation, "Penyesuaian" shows only after an adjustment (PRD 4.4), and a tap on the balance of a wallet opens it again
- [x] 4.9 Build the page of a wallet (2.13, 2.14, 5.2). Screens 3381, 58445 and 58826. Test: "Masuk" and "Keluar" include transfers and the heading says so (CAT-3), and the empty state has one next step (UMUM-3)
- [x] 4.10 Build "Ubah dompet" (4.3). Screens 3457 and 58509 (screen in work for the balance date). Test: Rp 1.500.000 to Rp 1.600.000 changes the balance by Rp 100.000 (CAT-5), a new balance date shows in the calculation, and a new name shows on old records. A date after the first record shows the latest possible day and keeps the input (owner decision 73) (text in work)
- [x] 4.11 Build "Sesuaikan saldo" (2.10). Screens 3480 and 58801. Test: the difference shows before the save (AKSES-6), Rp 0 is accepted, and two fast taps make one adjustment (CAT-8)
- [x] 4.12 Build "Kategori" with the numbers and the search (2.3). Screens 3506 and 6025. Test: "9 aktif" and "4 aktif", and an empty search has "Hapus pencarian" (UMUM-3)
- [x] 4.13 Archive and activate a category. Screens 3533, 28223, 28298, 54644, 54696 and 54719. Test: the question comes first (AKSES-6), an old record keeps its category, the last active category stays active (text in work), and the panel has the category again after the activation (CAT-7)
- [x] 4.14 Add a category, and change its name and its icon (2.4). Screens 53494 to 54343. Test: "Olahraga" is in the panel of its list only, an empty name shows "Isi nama kategori dulu, misalnya Olahraga", " hiburan " shows "Kategori Hiburan sudah ada. Pakai nama lain.", and an old record shows the new name (CAT-4, CAT-13)
- [x] 4.15 Archive and activate a wallet (2.20). Screens 58546, 58583, 58649, 58672 and 58709. Test: with four wallets, the archive of "Uang harian" with Rp 0 asks first and then shows "3 dompet" and "Diarsipkan" "1 dompet". "Tunai" with Rp 1.450.000 shows "Tunai masih punya saldo", stays in the list, and "Pindahkan lewat transfer" opens the form with Rp 1.450.000 from "Tunai". "Aktifkan" gives "4 dompet" again. A balance below zero and an owed amount show their text (text in work) (PRD 2.1, AKSES-6)

## 5. Track D: list, detail, change, trash and Beranda (waits for `add-app-foundation` section 8)

- [x] 5.1 `RecordRow` (no data). Screens 3208 and 3381. Test: an expense has "−", an income has "+" and a transfer has no sign (AKSES-1), a split shows "2 kategori", and the screen reader reads the name, the wallet and the amount (AKSES-5)
- [x] 5.2 `RecordDays`: the records in groups by day (no data). Screens 3208 and 3381. Test: the newest day is first, and "Hari ini" and "Kam, 17 Des" are correct (PRD 2.1, TGL-1)
- [x] 5.3 Build the list "Transaksi" (2.13, 2.14). Screens 3208 and 5737. Test: the example of two days, the total does not count a transfer (CAT-3) or an income and counts a fee (CAT-4), a day with only an income has no total, and the empty month has one next step (UMUM-3)
- [x] 5.4 Add the search. Screens 15949 and 5755. Test: "kopi" gives "2 transaksi" and −Rp 40.000, and the search stays after a return from the detail (PRD 2.1)
- [x] 5.5 Add the filters and "Hapus filter". Screens 15949, 5755 and 52360 to 52924. Test: the filters work together with the search, "Semua bulan" shows all months, a category filter shows only the part of a split, and "Hapus filter" selects the current month (PRD 2.1, AKSES-1)
- [x] 5.6 Build "Detail transaksi" for an expense and an income. Screens 3242 and 47468. Test: the page shows all saved values (PRD 2.1)
- [x] 5.7 Add the detail of a transfer, a split expense and an adjustment (2.8 to 2.10). Screens 47525, 47582 and 47639. Test: a transfer shows two wallets and its fee, a tap on the fee in the list opens the transfer, and a split shows Rp 70.000 and Rp 30.000 (CAT-3, CAT-4, R-4.1). An adjustment has "Sesuaikan saldo lagi" and no "Ubah transaksi" (owner decision 74)
- [x] 5.8 Delete a record with a question. Screens 3298 and 47696 to 47900. Test: the question of each type has the correct effect, "Batal" changes nothing (AKSES-6), and "Hapus" opens the trash (CAT-6). When the deletion activates an archived wallet, the app tells the user (owner decision 72) (text in work)
- [x] 5.9 Build "Ubah transaksi" for an expense and an income (2.11, 3.1 to 3.3). Screens 3267 and 48341 to 49399. Test: Rp 18.000 to Rp 20.000 changes the balance and the totals (CAT-5), "abc" is refused and the input stays (CAT-2), a date from before the opening balance gives the question of 3.15, the page has no control for the type, and a return without a save changes nothing. When the change activates an archived wallet, the app tells the user (owner decision 72) (text in work)
- [x] 5.10 Add the change of a transfer and its fee (3.4). Screens 49977 to 50795. Test: the two balances follow a change of the amount, of a wallet and of the fee (Rp 2.500 to Rp 5.000, and no fee) (CAT-5, PRD 4.3)
- [x] 5.11 Add the change of a split expense (3.5). Screens 51396 to 51805 and 46489 to 46600. Test: a new amount with an old split shows "Pembagian belum sesuai. Periksa lagi." and saves nothing (R-4.2). For an adjustment, connect "Sesuaikan saldo lagi"
- [x] 5.12 Build "Tempat sampah" (2.12). Screens 3318, 5809 and 47968. Test: 30, 27 and 23 days, the row of each type is correct, a restore gives the same numbers and opens "Transaksi" (CAT-6), two fast taps restore one time, and the empty state has one next step (UMUM-3). When the restore activates an archived wallet, the app tells the user (owner decision 72) (text in work)
- [x] 5.13 Build Beranda without records (2.16). Screens 7845, 7891 and 59443. Test: the wallet card, the hint, no sample data (UMUM-3), and the warning only after "Lewati"
- [x] 5.14 Build Beranda with records and its entrances (2.14). Screens 59211 and 59327. Test: the month totals of the spec `home`, a day without records shows "Belum ada catatan hari ini", a purchase with a credit card does not change "Saldo pribadi", a new month starts at Rp 0, and each entrance opens its page (UMUM-1, UMUM-7). A test version shows `TestNotice`

## 6. Checks of all parts together (Tech Lead Manager)

- [x] 6.1 Add a test that goes through the full story: introduction, wallet, expense, transfer with a fee, split, change, deletion, restore, adjustment, a move of the opening balance and the archive of a wallet. Test: the balances and month totals after each step are the numbers in `KRITERIA-TERIMA.md` (CAT-1 to CAT-8, R-4.1, R-4.2)
- [x] 6.2 Add a test that makes each write fail. Test: no balance changes, the input stays, and the errors have no name and no amount (CAT-2, PRIV-1)
- [x] 6.3 Add a test for the texts and the roles of all screens. Test: each button has a name, and each amount has a sign or a word (AKSES-1, AKSES-5)

## 7. Phone tests (Quality Assurance, sample data only)

- [x] 7.1 phone test: use all parts in airplane mode, close the app immediately after a save and open it again (CAT-9)
- [x] 7.2 phone test: tap "Simpan" two times quickly on a slow phone (CAT-8)
- [ ] 7.3 phone test: set the text to 200% and use each screen in light and in dark (AKSES-2, AKSES-3)
- [ ] 7.4 phone test: save, change and delete a record with TalkBack or VoiceOver (AKSES-5)
- [ ] 7.5 phone test: set the phone to grey colours and read the lists, the filters and the errors (AKSES-1)
- [x] 7.6 phone test: change the time zone from Jakarta to Jayapura near midnight (TGL-1)
- [ ] 7.7 phone test: compare the same sample data on Android and on iPhone (UMUM-4)
- [x] 7.8 phone test: read the network traffic of a version with SQLCipher, and look for an amount or a name in the device log (PRD 5.1, PRIV-1, AMAN-1)

## 8. Fixes from the practice review (Tech Lead Manager)

- [x] 8.1 Run each migration with the foreign keys off, check the references before the end of the transaction, and set the foreign keys on again. Test: a migration that makes the table of the records again keeps the records, the parts and the fees, and a migration that breaks a reference is refused and changes nothing (CAT-9)
- [x] 8.2 Add the migration 002 and store the recorded balance and the real balance of an adjustment in its record, not only in the history. Test: an old adjustment keeps its two balances after the migration, and an adjustment without history shows its balances (PRD 4.4)
- [x] 8.3 Give each built-in category a fixed id. Test: two phones give the same ids, and all ids are different (CAT-7)
- [x] 8.4 Start the work of each day in `AppFrame`, and add the names of the built-in categories to the texts. Test: the 13 categories are there after the first start, and each key has a name (CAT-6, CAT-7)
- [x] 8.5 Say each change on the page on iPhone and on Android. Test: iPhone gets one announcement for each change, and Android uses only the live region (AKSES-5)
- [x] 8.6 Add the error page for a page that fails. Test: the page shows "Coba lagi" and not the text of the error (PRIV-1)
- [x] 8.7 Keep the start image until the app knows the state of the introduction, and open the correct first page. Test: a new phone opens step 1, a completed introduction opens Beranda, and the introduction does not open again (UMUM-2)
- [x] 8.8 Set the React Compiler on. Test: all tests pass, and the app bundle builds
- [x] 8.9 Show the delete button for each part of a split, and open the amount after the category of a new part. Test: one of two parts can go away, and "Simpan" is refused with one part (R-4.2)

## 9. Fixes from the QA review and the owner decisions 94 to 100 (Tech Lead Manager)

- [x] 9.1 Open the list after the archive of a wallet or a category, also when the database is slow. Test: with 5 ms for each database command, each save opens its next page (PRD 2.1, CAT-7)
- [x] 9.2 Check the limit of an opening balance and a day after the current day only when the user changes the value. Test: a wallet with a very large opening balance gets a new name, a record of "tomorrow" gets a new amount, and a new date after the current day is refused (TGL-1)
- [x] 9.3 Open a page one time after two fast taps, and refuse `router.push` in the lint. Test: two taps on an entrance and one tap on the back button give the page before (UMUM-7)
- [x] 9.4 Ask "Buang isian ini?" before a form with an input closes. Test: the close button and the back button of the phone ask, "Lanjut mengisi" keeps the input, "Buang" makes no record, an empty form and a save do not ask (AKSES-6)
- [x] 9.5 Select the wallet of the page in the entry form. Test: the three record types use this wallet, and a transfer has a different destination (PRD 2.1)
- [x] 9.6 Show the year of a date of a different year. Test: the headings, the trash, the form, the question about the opening balance and the calculation show 2026 in 2027 (TGL-1)
- [x] 9.7 Show "Belum ada transaksi bulan ini." when there are older records. Test: a new user still sees the first text (UMUM-3)
- [x] 9.8 Show "Lebih bayar tercatat" for an overpaid card. Test: "Sesuaikan saldo" and the detail show Rp 50.000 without a minus sign (CAT-10)
- [x] 9.9 Show the amount of an adjustment of a card without a sign in the detail. Test: a higher and a lower debt show the amount and the words, and the row keeps its sign (PRD 4.4)

## 10. Fixes from the QA test on the emulator (Mobile Developer 2)

`tahap-1/uji-emulator/HASIL.md` in the product folder has the steps and the pictures of QA-5 to QA-16 and D-1.

- [x] 10.1 Calculate each key of the keypad from the newest value and not from the last drawn value (D-1). Test: many key presses in one batch, before the screen draws again, give all digits, and the limit of the amount stays (CAT-2)
- [x] 10.2 Keep the entry form usable with 200% text on a screen of 360 x 640 dp (QA-5). Test: the amount, the name, the category and the wallet can come into view, and "Simpan" stays available (AKSES-3)
- [x] 10.3 Bring the first field with an error into view after "Simpan" (QA-6). Test: a missing category is visible above the keypad, also for a transfer and a split (CAT-2, AKSES-5)
- [x] 10.4 Put the detail of a section heading on the next line when there is no space (QA-7). Test: "Hari ini" stays on one line with 200% text (AKSES-3)
- [x] 10.5 Show the entry form after the clock of the phone goes back (QA-8). Test: the form opens after a step back of 8 minutes and of 5 hours, and it shows new data (CAT-1)
- [x] 10.6 Keep the buttons of the bottom sheet above the navigation buttons of Android 8 (QA-10). Test: the sheet uses the safe area of the window that it is in
- [x] 10.7 Put the filters of "Transaksi" in one row with the margin of the page (QA-11). Test: the picture `12-beranda-transaksi-tukar-terang.png` and the screen agree at 360 dp
- [x] 10.8 Do not divide a word when there is space on the next line with 200% text (QA-12). Test: "Lewati", "Pengeluaran", "Dompetmu" and "Pengaturan" stay complete on a screen of 360 dp, or the text becomes smaller only as much as necessary (AKSES-3)
- [x] 10.9 Keep the input when the text size of the phone changes (QA-9). Test: on the emulator, the form and its input stay after a change of the text size (AKSES-6)

- [ ] 10.10 Keep the keypad in one position while the user types in an amount panel (QA-14). Give the amount and the extra line a fixed height for the current text size. Test: with 1, 2, 7 and 13 digits, each key has the same position in the fee panel and in each other amount panel. On the emulator, 8 of 8 fast entries are correct at 360 x 640 dp with 100%, 130% and 200% text, and at 360 x 800 dp with 200% (CAT-2, AKSES-3)
- [ ] 10.11 Keep the keypad and "Simpan" of an amount panel in view, outside the part that scrolls (QA-10). Test: "Simpan" is complete and above the navigation buttons in each amount panel, for the same sizes as 10.10 (AKSES-3)
- [ ] 10.12 Do not divide the words "Rekening" and "digital" in step 3 of the introduction with 200% text (QA-12). Test: the two words stay complete at 360 dp (AKSES-3)
- [ ] 10.13 Show sufficient text of the name of a filter with 200% text (QA-15). Test: "Makan & Minum" is not cut to "M..." at 360 dp, and its full name stays available for the screen reader (AKSES-3)
- [ ] 10.14 Keep a very large amount on one line, and make its text smaller only as much as necessary (QA-16). Test: the largest permitted amount is on one line and complete at 360 dp with 100% and 200% text (AKSES-3)

QA-13 (start picture) waits for the selection of the app icon by the owner.

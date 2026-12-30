# Personal Finance | Hening

**Approved visual baseline · 21 December 2026**  
Use page **01 Hening** in the [FigCraft file](figcraft/fitur-1-3.figcraft). The three frames on this page are locked. The [preview](figcraft/fitur-1-3.png) shows the same frames at 2×. Use the frame values below at 1×.

![Catat transaksi, Anggaran, and Tagihan](figcraft/fitur-1-3.png)

| Frame | ID | Use this pattern for |
| --- | --- | --- |
| 01 / Catat transaksi | 2 | Focused entry, amount, choices, keypad, and save action |
| 02 / Anggaran | 43 | Period selection, summary, category cards, and progress |
| 03 / Tagihan | 69 | Items that need attention, dated lists, and reminders |

The 15 frames on **Manrope / 01-05** are comparisons. Use Hening for Home and shared components. Use Pendar for dark color direction only. Keep the Hening components in dark mode. The owner replaced the stacked Lapis cards on Wallet with one card per wallet on 23 December 2026. Keep stacked cards off all screens.

This decision covers visual design. The [PRD](PRD.md) defines product behavior. The examples use fictional data. An action in a mockup does not authorize a new feature. Resolve any difference between the PRD and OpenSpec before implementation.

## Build a new screen

1. Choose the closest frame above. Insert only the necessary instances from Design System into a new frame in the same file. Leave the three source frames locked.
2. Put the main amount first in the reading order after its label and context. Show the next action close to its subject. Use short Indonesian labels. Put details in the relevant view.
3. Use a white canvas, dark text, and one primary action per task. Use pastel colors for category identity. Use open rows for ordinary lists. Reserve cards for related values or an item that needs attention.
4. Reuse the original vector icons. Keep the same symbol and color for each category. Avoid system emoji, extra borders, gradients, and nested cards.
5. Compare the result at 1× with the source and run the checks below.

## Component library

Use **Design System** in the same file. The library has 57 sets with 215 variants and 22 Hening source blocks. Stage 1 added 37 single components on 24 December 2026 and 29 on 28 December 2026. Stage 2 added 5 sets and 17 single components on 28 December 2026. The review of stage 2 added 3 sets and 10 single components on 29 December 2026 and removed one. Use only instances as direct children of product frames. Keep criteria in the frame name. See the [screen index](figcraft/screens.csv), [library preview](figcraft/system.png) and [page exports and audits](figcraft/hening-previews.zip). Stage 3 added 6 sets and 9 single components on 29 December 2026, and 2 sets on 30 December 2026. The library preview and the page exports do not show the stage 2 and stage 3 components. See the [stage 2 components](figcraft/tahap-2/komponen-baru-terang.png) and the [components after the review](figcraft/tahap-2/komponen-baru-2-terang.png). See also the [stage 3 components](figcraft/tahap-3/komponen-baru-terang.png).

- Use a Primitives value through a Semantic alias. Set Semantic to Light or Dark on the parent. Use Color/Canvas for the background, Color/Ink for text and Color/OnPrimary on Color/Primary. The Dark palette follows Pendar.
- Use Color/Tile Rose #FFE1E8, Color/Tile Gold #FFEBCA, Color/Tile Mint #CCF5ED and Color/Tile Iris #E8E0FF for every icon tile. They are equal in Light and Dark. There is no blue tile: the four blue ones now use Tile Iris with the glyph #5943CA.
- Use Color/On Card #19191C for text on a wallet card, in Light and Dark. The cards are Color/Gold #FFBC5D for Tunai, #AA91FF for a bank, #4ED6B6 for a digital wallet and #F87898 for a credit card.
- Use Detail/Caption with Color/Muted for the type below the name in a wallet row.
- Use the 20 Manrope styles. Use Gap/Inline 8, Gap/Stack 12, Inset/Row 16 and Inset/Page 24. Tile, card, choice and sheet radii are 14, 22, 24 and 32. Depth/Flat is 0 and Depth/Overlay is 8.
- Start with Shell/Header and Shell/Navigation. Use Action/Button for primary, secondary and ghost actions. Use Action/Icon with an accessible name. Select Type and State. Use Action/Continue for Compact or Large. Keep the focus outline visible. Place error messages next to Form/Field.
- Set text properties on each instance. Use Show to control visibility and Symbol to swap the nested icon where available. Keep auto layout on rows and controls. Use Choice/Pill for shortcuts and Choice/Segment for exclusive choices.
- Use List/Row for transactions and bills. Use Card/Budget with Safe, Near or Over. Keep the icon, label, amount and percentage. Over also has a striped bar. Use Card/Due and Panel/Reminder for due dates. Keep amounts out of locked notifications.
- Use Feedback/Banner for connection status, Feedback/Message for empty or error views, Loading/Skeleton while data loads and Feedback/Toast after a short action. Use Dialog/Confirm before destructive actions. Family/Member must show the role in text. Keep shared money out of personal totals.
- Use Onboarding/Header (Step=1, 2 or 3) for the back control, step bars, step number and **Lewati**. Step 1 hides the back control. Pair it with Onboarding/Title (Title/Onboarding, 28 / 700) and Onboarding/Point. Use Feedback/Notice for a warning that stays on the page. Use Onboarding/Hint once above the add button.
- Brand/Mark is a placeholder until the owner selects an icon. The name Financement is decided. See the [three icon proposals](ikon/perbandingan-ikon.png). Note/Decision marks an open question. Remove both before release.
- Use Beranda/Glance, Beranda/Week, Beranda/Agenda section, Beranda/Late row, Beranda/Budget row (Over or Near) and Beranda/Bottom inset on Beranda only. Beranda/Total, Beranda/Flow, Beranda/Section, Beranda/Categories and Beranda/Alert belong to the replaced "Arus uang" layout. No screen uses them now.
- Use the Catat components on the entry and favorite screens only: Catat/Header (Type), Catat/Amount, Catat/Name, Catat/Favorites, Catat/Pay from, Catat/Transfer fee, Catat/Type menu (Current) and Catat/Favorite row. Do not use Choice/Segment on the entry screens. Catat/Phone keyboard only illustrates the keyboard of the phone. Do not build it. The earlier Hening entry header, amount, favorites and wallet blocks have no use in product screens now.
- Use Akun/Hero (Type), Akun/Email, Akun/Password and Akun/Security note on the account screens in row 0.04 only. Pair them with Onboarding/Title and Content/Text.
- Use the components of the redesign on 23 December 2026 by group: Rincian/ (rows, detail cards, bottom panels), Ikon baris/ (row icons), Kekayaan/, Target/, Utang/, Investasi/, Anggaran/, Tagihan/, Pengaturan/, Keamanan/, Data/, Favorit/, Rutin/, Catat/Bagi kategori/, Dompet/Selisih saldo, Dompet/Saldo dari awal, Topik kosong/ (empty states) and Perkenalan/Gambar/ (onboarding). These are 87 single components, not variants of a set.
- Use the bill budget components on 23 December 2026 for budgets that come from bills: Anggaran/Baris tagihan/ (Belum dibayar, Dibayar), Anggaran/Rincian tagihan/ (Belum dibayar, Dibayar), Anggaran/Pos dan laporan, Pos anggaran/Pilihan/ (Aktif, Biasa), Laporan/Kategori/Cicilan motor and Ikon baris/Rumah.
- Use Action/Icon with Type=Profil for the entrance to Pengaturan on Beranda. The camera button is a part of Catat/Header. Use Ikon baris/Kategori, Ikon baris/Impor and Ikon baris/Bagi for the rows with these names only.
- Use Ikon baris/Arsip for the row **Diarsipkan** on Kategori only. Akun/Email has the property **Garis alur**: turn it off when no field follows the email. Set the amounts and states of Tagihan/Kemajuan cicilan with its properties.
- Use Akun/Keterangan isian for one hint below a password field. Akun/Password has the property **Pesan** for its error state. Use Tagihan/Nominal isian for the amount in the Nominal panel, and the Tagihan/Pilih tanggal/ components (Bulanan, Tahunan, Sekali) for a due date. They are built from Tagihan/Tanggal/ and Tagihan/Bulan/, with touch areas of at least 48 x 48.
- Use Anggaran/Perubahan batas for a limit before and after a move. Its note shows the new percentage and, for the source, also the amount left. Use Tagihan/Perkiraan for the optional estimate, Anggaran/Rincian tagihan/Belum ada batas for a budget without a limit, Pos anggaran/Pilihan/Tidak tersedia for a choice that is not available with its reason, and Bersama/Dompet ditutup for a wallet that waits for deletion. Anggaran/Rincian pas batas, Anggaran/Pemakaian pas batas and Beranda/Budget row/Full are samples of exactly 100%. The Anggaran/Sesudah pindah/ components, Beranda/Budget row/Near/ (Belanja Harian 96%, Transportasi 84%) and Bersama/Anggota ringkas/ (Sari dan Ayu, Ayu dan Sari) are samples of one state after a change.
- Use the components added for stage 1 by group: Ikon kategori/ (Kesehatan, Pendidikan, Biaya admin, Lainnya, Hadiah, Olahraga), Kategori/Pilihan ikon/, Tanggal/ (calendar states), Catat/Bagi kategori/ (states of the parts), Catat/Pay from/ with a long wallet name or a split, Riwayat/Filter/Aktif, lebar and Biasa, sempit, Dompet/Card/Kartu kredit, Transaksi/Trash row, tiap jenis, and Topik kosong/Arsip. Tahap/Gambar/Berikutnya and Versi uji/Baris exist in the test version only.
- Use the components added on 28 December 2026 by group: Feedback/Notice/Salah (one line and **tiga baris**) for a refused action, Feedback/Toast/Dengan Tutup, Catat/Bagi kategori/ (Satu bagian, awal; Tanpa bagian; Satu bagian; Bagian Rp 0), Dompet/Hitungan saldo/ (Satu baris, Dua baris, Tiga baris, Empat baris), Riwayat/Filter/ (**Aktif, nama panjang**, **Aktif, bulan dan tahun** and **Biasa, ringkas**), Ikon baris/Peringatan for a panel with a danger button, Rincian/Baris/Satu teks for a row with one line, Tanggal/Kalender/ (1 Des and 20 Des dipilih), Form/09/Rail/Wallet/Fixed/Continue for a type that cannot change, and the Form/09/Rail/ variants with **salah** for a field error.
- Use the components added for stage 2 by group: Sinkron/Hero akun (top area for the email, recovery code and locked states), Kode/Kartu (recovery code in 7 numbered groups), Kode/Isian (one field for the code, with its states), QR/Kartu (valid or expired), QR/Kamera, Akun/HP (this phone or another phone), Sinkron/Terlihat server and Sinkron/Tidak terlihat server (the two lists of the consent), Sinkron/Catatan panjang, Konten/Paragraf, Data/Keterangan (Terhapus, Tetap, Perhatian), Riwayat/Baris/Perlu dipilih (a row with an open choice) and Sinkron/Pemberitahuan (a notice on Beranda). The Teks 200%/ components are drawings of the text at 200%. Do not build them as separate components: the normal component must grow.
- Use the components added for stage 3 by group: Anggaran/Total, Anggaran/Kartu kategori, Anggaran/Rincian kategori and Anggaran/Pemakaian batas, isi bebas (budgets without bills); Anggaran/Peringatan di aplikasi (the warning in the app); Ikon/Pengembalian dana, Form/Pesan isian, Tanggal/Kalender/Dibatasi belanja, Catat/Bagi kategori/Pas, isi bebas and Beranda/Glance, dana kembali (refunds); Sinkron/Versi beberapa isi and Sinkron/Point panjang (data that needs a choice, and the consent). Teks 200%/Total anggaran, Teks 200%/Kartu kategori and Teks 200%/Peringatan are drawings of the text at 200%. Do not build them as separate components.
- Reserve Hening source blocks for exact reference layouts. Keep the 15 comparison frames outside the product inventory. F9 contains empty states for F0 through F8.

### Static checks on 28 December 2026

**Before stage 2:** All 648 feature and state frames have direct instances only. The accessibility audit of the whole file found no issues in Light or Dark. The recommended audit found 128 medium and 4,506 low issues after decisions 94 and 97 to 100 were drawn. Before this change, it found 128 medium and 4,487 low. They concern fixed values, spacing, radii and weights. A comparison of the document data shows changes on the affected screens, their component board, and the links between them only. Growth of the text to 200% was not tested in the file; 03V is a drawing at about 130%. All 5,877 prototype links have an existing target, and every screen has an incoming link. The scrolled Transaksi list has a last row that continues below the frame, as designed. The **01 Hening** and **Manrope / 01-05** pages named above were already absent before this change.

**After stage 2:** The file has 706 frames, and all of them have direct instances only. The accessibility audit of the whole file found no issues in Light or Dark. The recommended audit found 203 medium and 5,020 low issues. They concern fixed values, spacing, radii and weights. All 6,305 prototype links have an existing target. A comparison of the document data shows changes on the affected screens, their component board, the section positions and the links only. The new screens have no touch target smaller than 48 x 48. Nine drawings show the text at 200% (row 0.23). The real 200% setting on a phone, the screen reader, the camera and the QR scan were not tested. The file `figcraft/present.html` is an older export with 166 frames and does not show stage 2.

**After the review of stage 2, 29 December 2026:** The file has 756 frames: 50 new, 17 changed. The accessibility audit of the whole file found no issues in Light or Dark. All 6,662 prototype links have an existing target. The new and changed screens have no touch target smaller than 48 x 48. The title that opens the next state in the prototype is not a control of the app. A comparison of the document data shows changes on the affected screens, their component board, the positions and the links only. A real phone and a screen reader were not used. `figcraft/present-links.csv` leaves out 49 links from titles and arrows of older screens.

**After stage 3, 29 December 2026:** The file has 842 frames: 86 new, 4 older ones changed. The accessibility audit of the whole file found no issues in Light or Dark. All 7,247 links in `figcraft/present-links.csv` have an existing target. Three drawings of stage 3 data choices and consent and eight drawings of budgets and refunds show the text at 200%. A real phone, an emulator and a screen reader were not used.

**After the linked limits, 30 December 2026:** The file has 854 frames: 12 new in row 0.27. The accessibility audit of the whole file found no issues in Light or Dark. All 7,325 links have an existing target. Four of the new frames show the text at 200%.

**After stage 4, 30 December 2026:** The file has 933 frames: 79 new, 13 older ones changed. The accessibility audit of the whole file found no issues in Light or Dark. All 7,863 links have an existing target. The frames with a number that ends in Z show the text at 200%. A real phone, an emulator and a screen reader were not used.

**After the skip that is taken back, 30 December 2026:** The file has 950 frames: 17 new, 4 older ones changed. The accessibility audit of the whole file found no issues in Light or Dark. All 7,975 links have an existing target. Nine of the new frames show the text at 200%, 360 wide. A real phone, an emulator and a screen reader were not used.

**After the group of stopped items, 30 December 2026:** The file has 958 frames: 8 new, 17 older ones changed. On 8 of these 17, only the links changed. The accessibility audit of the whole file found no issues in Light or Dark. All 8,054 links have an existing target. Five of the new frames show the text at 200%, 360 wide. A real phone, an emulator and a screen reader were not used.

| Pair | Light | Dark |
| --- | ---: | ---: |
| Ink on Canvas | 17.54 | 17.43 |
| Muted on Surface | 5.95 | 8.75 |
| Alert on Surface | 6.23 | 7.52 |
| Late on Warm | 6.09 | 9.60 |
| OnPrimary on Primary | 17.54 | 15.46 |
| Border on Surface | 3.66 | 4.99 |
| Border on Tint | 3.33 | 4.21 |
| Positive on Track | 5.16 | 6.20 |
| Late on Track | 5.29 | 6.67 |
| Alert on Track | 5.36 | 4.54 |
| Focus on Track | 5.43 | 5.06 |
| Ink on Track | 13.97 | 8.82 |

Ratios use relative luminance for solid colors. New controls target 48 or more. The original period arrows have 44 × 44 targets. Verify real hit areas and reading order on a phone.

### Sources

- [Figma variants](https://help.figma.com/hc/en-us/articles/360056440594-Create-and-use-variants)
- [Figma component properties](https://help.figma.com/hc/en-us/articles/5579474826519-Explore-component-properties)
- [Figma variable modes](https://help.figma.com/hc/en-us/articles/15343816063383-Modes-for-variables)
- [Figma auto layout](https://help.figma.com/hc/en-us/articles/5731482952599-Using-auto-layout)
- [Apple accessibility](https://developer.apple.com/design/human-interface-guidelines/accessibility)
- [Android Material touch targets](https://developer.android.com/develop/ui/compose/accessibility/api-defaults)
- [Atomic Design composition](https://atomicdesign.bradfrost.com/chapter-2/)
- [WCAG non-text contrast](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html)
- [WCAG text contrast](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html)

## Layout

All dimensions are design units on a 400 × 870 frame. The 36-unit outer radius and the status and home indicators show the device. Use native safe areas in the app. Do not draw the device chrome twice.

| Element | Reference measurements |
| --- | --- |
| Header | Center the title at x = 200. Put the two action icons near x = 32 and 367. |
| Content | Use 24 side margins for rows, 18 for cards, and 20 for the full-width primary button. |
| Primary button | Dark pill with white text. Radius equals half the height. Use 360 × 60 for Save, 360 × 58 for budget coverage, and 332 × 56 inside an overdue card. |
| Category icon | Rounded square, about 36–37 on cards and entry selectors, 44 in list rows. |
| Bottom navigation | Divider at y = 771. Use Beranda, Anggaran, a central add button, Tagihan, and Laporan in that order. The add button is 56 × 56 with radius 18. Tabs are 80 × 64. The active item uses a filled icon and dark ink. The others use an outline icon and muted ink. |
| Focused entry | Replace bottom navigation with the keypad and Save. Keep a close control at the top left. |

Keep these margins and proportions when space permits. Derive widths from the available space. Let rows grow and allow scrolling. If two cards cannot fit their labels and amounts, switch to one column. Keep the full amount visible.

## Type and content

Use **Manrope** on all screens. Check for missing fonts before measuring. Use automatic line height as in the source frames. Enable tabular digits for aligned amounts where supported.

| Use | Size / weight |
| --- | --- |
| Entry amount · summary amount | 53 / 600 · 40 / 600 |
| Screen title · entry title | 19 / 700 · 18 / 600 |
| Section heading · entry description | 21 / 700 · 20 / 500 |
| Summary label · bill name | 17 / 500 · 17 / 600 or 700 for overdue |
| Category, choice, and wallet labels | 16 / 600 |
| Percentage · remaining or excess amount | 15 / 700 · 15 / 600 |
| Supporting details · navigation | 14 / 500 · 12 / 600 |
| Keypad digit · triple zero | 26 / 600 · 20 / 600 |
| Save · budget action · paid action | 19 / 700 · 16 / 600 · 17 / 600 |

Use Indonesian sentence case. Address the user as **kamu**, not **Anda**. Keep the currency prefix and amount together, as in **Rp 18.000**. Use periods for thousands and a comma for fractions. Preserve cents when present. Use **25 Nov – 24 Des** for a period and **Terlambat 2 hari · 19 Des** for an overdue item. Derive the date and amount from the selected period.

## Color roles

| Role | Value | Use |
| --- | --- | --- |
| Canvas / inverse text | #FFFFFF | Page and text on dark buttons |
| Ink | #19191C | Main text, selected choice, primary action, total progress |
| Muted ink | #605D69 | Supporting text, dates, inactive navigation |
| Surface | #F6F6F7 | Cards, reminders, inactive choices |
| Keypad panel / key | #F5F5F7 / #E8E8EB | Soft separation without outlines |
| Total track / category track | #ECECEF / #E5E5EA | Progress backgrounds |
| Excess text / stripe | #AD2448 / #FFB4BC | Warning and diagonal pattern |
| Overdue surface / text | #FFF4DD / #944700 | Overdue item and its status |

| Category | Icon | Icon background | Progress fill |
| --- | --- | --- | --- |
| Makan & Minum | Bowl | #FFE1E8 | #F87898 |
| Belanja Harian | Bag | #FFEBCA | #FFBC5D |
| Transportasi | Train | #CCF5ED | #4ED6B6 |
| Hiburan | Music notes | #E8E0FF | #AA91FF |

The other default categories use an icon tile of 44 with radius 14. A progress fill is set when they get a budget.

| Category | Icon | Icon background | Glyph |
| --- | --- | --- | --- |
| Rumah | House | #E8E0FF | #5943CA |
| Kesehatan | Heart | #FFE1E8 | #AD2448 |
| Pendidikan | Graduation cap | #FFEBCA | #944700 |
| Biaya admin | Receipt | #CCF5ED | #006B58 |
| Lainnya (expense and income) | Three dots | #E8E0FF | #5943CA |
| Gaji | Money in | #CCF5ED | #006B58 |
| Bonus | Star | #FFEBCA | #944700 |
| Hadiah | Gift | #FFE1E8 | #AD2448 |

## Screen rules

### Catat transaksi

This layout replaces the entry frame in the baseline image above. The owner asked for it on 22 December 2026. See the [preview](catat-transaksi-baru.png) and CAT-11 to CAT-13, R-3.1 and R-3.3 in the [PRD](PRD.md).

- **Type:** the centered title is a button with the type icon on the left and the switch icon on the right. It opens a menu with Pengeluaran, Pemasukan and Transfer. The entry screen opens on **Pengeluaran**. This replaces the tabs, at the request of the owner. Changing the type keeps the amount, name and date. The prototype shows each type from Rp 0.
- **Type menu:** use a 1 px Color/Line border, radius 22 and a soft shadow (y 12, blur 32, 16%). Do not use Color/Border. The menu is 280 × 160 with rows of 48. It starts 8 below the title and ends above the favorites. Mark the current type with a fill and a check.
- **Same layout:** all three types use the same header, amount, name, favorites, bottom row and keypad. Do not use form cards.
- **Scope and date:** show them above the amount.
- **Name:** required free text below the amount. Show **Tulis nama** while it is empty. The edit icon shows that the user can type. Show the line below the name only while the field has focus, in Color/Focus. An error shows a message and no line.
- **Favorites:** a favorite fills the name only. It never changes the amount, category or wallet. Pengeluaran and Pemasukan use the same layout: three favorites on the first row, then one favorite and **Tambah** on the second row. Transfer shows one row at most, at the request of the owner. **Tambah** is always the last button. Keep a long name on one line and shorten it. Use the dark fill only when the name matches the favorite exactly.
- **Camera:** on Pengeluaran only, a camera icon in a Color/Tint circle opens Izin foto struk. The circle is 40 in a target of 48. Favorit on its right has no circle, so the two icons look different (STRUK-17).
- **Category panel (01F to 01N, 04A):** **Pilih kategori** opens a bottom panel. It shows the active expense categories in the order of Kategori (22), then **Bagi ke beberapa kategori** (R-4.1). Items from bills follow the defaults from the stage that adds bills. After a choice, the user returns to the same form with the category filled in. If a category is already selected, mark it with a border, a fill and a radio button. For a split record, mark none (13AQ). The prototype links **Makan & Minum** only.
- **Income category (02D to 02H):** the same panel pattern on Pemasukan. It shows Gaji, Bonus, Hadiah and Lainnya (row 56 in [KEPUTUSAN.md](KEPUTUSAN.md)).
- **Category and wallet:** keep them on the row below the favorites. The user selects the category. It is required for expense and income. Transfer shows **Dari** and **Ke** in the same position, and no category.
- **Transfer fee:** optional. Show the fee and the total that leaves the source wallet. Only the fee counts as an expense (CAT-4). Use a plain row without a fill.
- **Save:** keep **Simpan** active. If a value is missing, keep the input and show the message next to the field.
- **Space:** at large text sizes, scroll the content above the keypad. Keep the keypad and **Simpan** in place. Reduce the text size of an amount above Rp 9.999.999 so that it stays on one line.
- **Favorite lists:** each type has its own list (row 55). The expense list is 3084, the income list is 07B and the transfer list is 07D.
- **Pickers:** see [Catat uang, stage 1](#catat-uang-stage-1-panels-states-and-rules) for the wallet, date and fee.

Start the keypad panel at y = 479 with top radii of 32. Use three columns and four rows. Keys are 114 × 56 with radius 24, horizontal gap 10 and vertical gap 7. The last row is **000**, **0**, and backspace. Place **Simpan** below the keys.

### Catat uang, stage 1: panels, states and rules

Added on 24 December 2026 for stage 1 (rows 54 to 62 in [KEPUTUSAN.md](KEPUTUSAN.md)). Rows **1.12** to **1.25**, **0.12** to **0.14** and **7.03** have the screens. Panels follow **Pilih kategori**: a title, one sentence, rows of at least 48, a border, fill and radio button on the current choice, and the area above the panel closes it without a change.

- **Previews:** wallet, date and fee in [Light](figcraft/tahap-1/1-dompet-tanggal-biaya-terang.png) and [Dark](figcraft/tahap-1/1-dompet-tanggal-biaya-gelap.png); split and detail in [Light](figcraft/tahap-1/2-bagi-dan-detail-terang.png) and [Dark](figcraft/tahap-1/2-bagi-dan-detail-gelap.png); Ubah transaksi in [Light](figcraft/tahap-1/3-ubah-transaksi-terang.png) and [Dark](figcraft/tahap-1/3-ubah-transaksi-gelap.png); filters and categories in [Light](figcraft/tahap-1/4-saringan-dan-kategori-terang.png) and [Dark](figcraft/tahap-1/4-saringan-dan-kategori-gelap.png); saving and wallets in [Light](figcraft/tahap-1/5-simpan-dan-dompet-terang.png) and [Dark](figcraft/tahap-1/5-simpan-dan-dompet-gelap.png); test version and later stages in [Light](figcraft/tahap-1/6-khusus-dan-lanjutan-terang.png) and [Dark](figcraft/tahap-1/6-khusus-dan-lanjutan-gelap.png).
- **Pilih dompet** (01O to 01V, 02I to 02L, 03D to 03J): one panel for Pengeluaran, Pemasukan, **Dari**, **Ke** and Ubah transaksi. Show the icon, name and balance. The last row is **Tambah dompet**. After saving, return to the same form with the new wallet selected. In a transfer, the wallet on the other side cannot be selected. Its second line says **Sudah dipakai di Ke** or **Sudah dipakai di Dari**. With one wallet only, a panel says **Transfer perlu dua dompet** and offers **Tambah dompet** (03H).
- **Tanggal** (01W to 01AC, 02M to 02O, 03K to 03M): the line **Pribadi · Hari ini** opens the calendar. Dates after today cannot be selected (row 57). A filled day is the choice, and an outline marks today. The button repeats the choice, for example **Pakai 19 Desember**. After that, the form shows **Pribadi · Sab, 19 Des**. **Tanggal saldo** of a wallet uses the same panel.
- **Before the starting balance** (01AP, row 60): offer **Majukan saldo awal ke 19 Des** or **Ganti tanggal catatan**. State that the current balance stays the same. A transfer before both starting balances uses 03S.
- **Biaya transfer** (03N to 03Q): the row opens a panel with the keypad. The panel has two lines: **Dicatat sebagai pengeluaran Biaya admin.** and **Total berkurang Rp 52.500 dari Rekening Utama.** **Hapus biaya** clears it. The fee belongs to **Biaya admin** (row 56). It follows its transfer when the user deletes or restores it, and a tap on the fee opens the transfer (row 61).
- **Bagi kategori** (05A to 05O, 06A to 06G): add a part, change its category, change its amount or delete it. A category used in another part cannot be selected and says **Sudah dipakai di bagian lain**. Below the bar, show **! Lebih Rp 10.000 dari belanja**. Keep **Simpan** active and refuse with a reason until the parts match. If the amount on the form changes later, the form says **Pembagian belum sesuai. Periksa lagi.** (01AE). The legend shows each category with its percentage.
- **Ubah transaksi** (13A to 13AR): the same panels for expense, income, transfer and split records. The type of a record cannot be changed. Kategori of a split record opens **Pilih kategori** first, then **Bagi kategori** (row 88).
- **Detail** (12A to 12G): income, transfer with **Dari**, **Ke** and **Biaya transfer**, split with one row for each category, and **Penyesuaian saldo** with the recorded and the actual balance. An adjustment is not income or an expense, and says so. Its button is **Sesuaikan saldo lagi**.
- **Delete text** (14A to 14E): name the wallet and the amount that returns. For a transfer, name both wallets, and the fee when there is one. Always state **Bisa dipulihkan selama 30 hari**.
- **Filters** (11C to 11K): **Bulan**, **Dompet** and **Kategori** open a panel with one choice each, and the first row is **Semua**. An active filter shows its value, a check mark and a border. Give the active filter more width and shorten a long value on one line.
- **Save fails** (24E): keep all input, say **Belum tersimpan** and offer **Coba lagi** and **Kembali ke catatan**. Use the same rule on every form that saves.
- **Default categories** (row 56): expense: Makan & Minum, Belanja Harian, Transportasi, Hiburan, Rumah, Kesehatan, Pendidikan, Biaya admin and Lainnya. Income: Gaji, Bonus, Hadiah and Lainnya. Categories from bills appear after the defaults, from the stage that adds bills (22AC, 22AD).
- **Kategori** (22D to 22AE, 23B): search, add, rename, choose an icon, archive and restore. The name is required. An empty name shows **Isi nama kategori dulu, misalnya Olahraga**, and a used name shows **Kategori Hiburan sudah ada. Pakai nama lain.** No result offers **Tambah Olahraga** (18). An empty favorite name has a message at the field too.
- **Favorit** (08A, 08C, 08E): a tap on delete asks **Hapus favorit Kopi?** and states that old records do not change.
- **Arsipkan dompet** (20A to 20C, 16G, 16H, rows 54, 58 and 59): possible only at Rp 0. With money left, the panel offers **Pindahkan lewat transfer** and **Sesuaikan saldo**. Below zero or with a debt, it offers **Sesuaikan saldo** only (20L, 20M). An archived wallet leaves the lists, keeps its records and can be active again.
- **Kartu kredit** (18H, 16F, row 59): show it in its own section with **Terutang Rp 500.000**, or **Lebih bayar Rp 50.000** when too much was paid (16I). Its page is 17E and its calculation is 19D. When too much was paid, they are 17G and 19F. It does not reduce Saldo pribadi.
- **Test version only:** show **Versi uji. Data belum dienkripsi, jadi jangan isi data keuangan asli.** as Feedback/Notice on Beranda and Pengaturan (03B to 03D, 05F). On all three types of Catat, show one line above the keypad, **Versi uji. Jangan isi data keuangan asli.** (01AQ). It never blocks an entry. Remove it when the data is encrypted.
- **Later stages, test version only** (28 to 28B): the tabs Anggaran, Tagihan and Laporan, the rows with **Tahap berikutnya** in Pengaturan, the camera icon and **Masuk** open **Bagian ini dibuat di tahap berikutnya**. **Kembali** returns to the origin and keeps the input of the form.
- **Beranda, stage 1** (03B to 03D): no **Perlu ditindak** and no **Akan datang**. 03C has no records of today, and 03D has no records at all.
- **Data cannot be opened** (29, 29A, row 62): offer **Coba lagi** and **Mulai baru**. The second one asks again and states that the old data stays unreadable and its file is not deleted automatically.
- **Prototype limit:** a prototype without code cannot store values. Only the drawn choices change the form. After **Simpan perubahan**, the original detail opens. 03H, 11H, 24E, 03C, 03D, 29, 29A and 09A are states, so they have no visible button that leads to them. The states of rows 1.26 to 1.29 open with a tap on the page title or an arrow key. 28433 and 28565 (Dompet from Catat) have no entrance: the panel **Pilih dompet** replaced it. Do not build them. They stay in the file until the Tech Lead Manager reviews their removal.

### Decisions 94 and 97 to 100 in the screens, 28 December 2026

- **Previews:** all six screens in [Light](figcraft/tahap-1/17-tutup-isian-dan-tahun-terang.png) and [Dark](figcraft/tahap-1/17-tutup-isian-dan-tahun-gelap.png).
- **Close a filled form** (01AR, row 94): show the panel **Buang isian ini?** with **Catatan ini belum disimpan.** The red button is **Buang** and the text button is **Lanjut mengisi**. The icon is Ikon baris/Peringatan, the warning sign on the rose tile. Use the same panel for income, transfer and **Ubah transaksi**, and for the back button of the phone. An empty form closes at once.
- **Date of another year** (11L, 15C, row 97): add the year, for example **Sen, 21 Des 2026** and **18 Des 2026** seen in January 2027. A date of the current year stays short. The month filter follows the same rule: use Riwayat/Filter/Aktif, bulan dan tahun for **Desember 2026**.
- **New month without records** (11M, row 98): when older records exist, show **Belum ada transaksi bulan ini.** and **Catat transaksi**, without a second sentence. Keep the search, the three filters and the trash button. A new user still sees 02.
- **Overpaid credit card** (21D, 12G, row 99): **Sesuaikan saldo** and the detail of the adjustment show **Lebih bayar tercatat** and **Rp 50.000**, without a minus sign.
- **Sign of a credit card adjustment** (row 100): the detail (12G) shows **Rp 50.000** without a sign, with **Utang naik** or **Utang turun** below it. **Sesuaikan saldo** keeps **+Rp 50.000**, and the row on Transaksi keeps its own sign. The detail of an ordinary wallet (12D) keeps its sign.
- **Prototype limit:** the month filter moves directly between 11M and 11L, without a panel. The delete button on 12G has no link, because the delete text for a credit card is not drawn.

### Decision 92 and the overpaid card in the screens, 28 December 2026

- **Previews:** wallet names and calculation in [Light](figcraft/tahap-1/15-nama-dompet-dan-hitungan-terang.png) and [Dark](figcraft/tahap-1/15-nama-dompet-dan-hitungan-gelap.png); overpaid card and transfer without a fee in [Light](figcraft/tahap-1/16-lebih-bayar-dan-tanpa-biaya-terang.png) and [Dark](figcraft/tahap-1/16-lebih-bayar-dan-tanpa-biaya-gelap.png).
- **Name equal to the type** (row 92): show the text one time. Upper or lower case makes no difference. On a card (16, 16D to 16G, 16I), hide the type at the top and keep the name at its usual height. On an empty Beranda (02B, 03D), the row has one line in the middle. In **Pilih dompet** (01O, 01R, 02I, 03D, 13A, 13I, 13Q, 13AB), the second line is the balance only. **Diarsipkan** (16H) follows the same rule.
- **Type names:** use **Tunai**, **Rekening bank**, **Dompet digital** and **Kartu kredit** only. When the name differs from the type, the second line is the type and the balance, for example **Rekening bank · Rp 24.800.000**.
- **Filter chip on Transaksi** (03): show the name of the selected wallet, not the type. Use Riwayat/Filter/Aktif, nama panjang for a long name.
- **Lihat hitungan:** show it on the balance card of each wallet (17, 17A to 17D), below the share of Saldo pribadi. A wallet without records shows the opening balance only (19G). A wallet with one record is 19H.
- **Transfer without a fee:** the detail (12F) has no fee row, and the delete text (14E) does not name a fee. The form keeps **Biaya transfer: Tidak ada**.
- **Overpaid credit card** (17G, 19F): show **Lebih bayar** and a positive amount. The calculation shows **Lebih bayar sekarang** with an empty bar. **Sesuaikan saldo** (21D) shows **Lebih bayar tercatat** and **Rp 50.000**, without a minus sign (row 99). After the adjustment to Rp 0, the card shows **Terutang Rp 0** (17H, 19I). **Ubah dompet** is 20O.

### Decisions 87 to 90 in the screens, 28 December 2026

- **Previews:** Beranda, Transaksi and swap in [Light](figcraft/tahap-1/12-beranda-transaksi-tukar-terang.png) and [Dark](figcraft/tahap-1/12-beranda-transaksi-tukar-gelap.png); split record and saved record in [Light](figcraft/tahap-1/13-ubah-bagi-dan-simpan-terang.png) and [Dark](figcraft/tahap-1/13-ubah-bagi-dan-simpan-gelap.png); credit card in [Light](figcraft/tahap-1/14-kartu-kredit-terang.png) and [Dark](figcraft/tahap-1/14-kartu-kredit-gelap.png).
- **Beranda** (row 87): each record has its sign, for example **−Rp 18.000**. A transfer has no sign. The second line is the wallet only, because the heading already says **Hari ini**.
- **Empty Transaksi** (02, row 87): keep the search, the three filters and the trash button. The search without a result (03) also keeps the trash button.
- **Wallet without records** (17A): show **Masuk** and **Keluar** with **Rp 0** and an empty bar, then the message and **Catat transaksi**.
- **Kategori of a split record** (13AQ, row 88): the row opens **Pilih kategori** first. No category is selected. One category replaces the split (13AR, 12E). **Bagi ke beberapa kategori** opens the parts (13AG). The panel of an ordinary expense (13F) has the same last row.
- **Tukar Dari dan Ke** (row 90): an icon button of 48 x 48 with this name for the screen reader. Show it only when both wallets have a value, so not in 03H. It swaps the two wallets and keeps the amount, the name and the fee. In the new transfer the wallets are side by side and the icon is left-right (03, 03U). With large text (03V) and in **Ubah transaksi** (13P, 13AP) they are one below the other and the icon is up-down. In **Ubah transaksi** the button stands on the line, between the two wallet icons.
- **Kartu kredit, page** (17E, 17F): **Terutang**, the amount and **Lihat hitungan** in the color of the card. There is no share of Saldo pribadi, because a debt is not money. The rest is the same as for the other wallets.
- **Kartu kredit, calculation** (19D, 19E): **Terutang sekarang**, then **Saldo awal terutang, 1 Des**, **Utang naik** and **Utang turun**. **Penyesuaian** appears only when the card has an adjustment (row 75). A lower debt has a minus sign here, but **Penyesuaian saldo** in the list has a plus sign, because the wallet gains.

### Stage 1 gaps closed on 28 December 2026

Rows **1.26** to **1.29** and screen 29B (row 0.14) complete the screens for the developers (decisions 70 to 76, 84 and 85 in [KEPUTUSAN.md](KEPUTUSAN.md)). The numbers and links are in [LAYAR-TAHAP-1.md](figcraft/tahap-1/LAYAR-TAHAP-1.md).

- **Previews:** split in [Light](figcraft/tahap-1/7-bagi-lengkap-terang.png) and [Dark](figcraft/tahap-1/7-bagi-lengkap-gelap.png); saved records and favorites in [Light](figcraft/tahap-1/8-hasil-dan-favorit-terang.png) and [Dark](figcraft/tahap-1/8-hasil-dan-favorit-gelap.png); wallet, balance date and balance calculation in [Light](figcraft/tahap-1/9-dompet-dan-hitungan-terang.png) and [Dark](figcraft/tahap-1/9-dompet-dan-hitungan-gelap.png); archive refused and messages in [Light](figcraft/tahap-1/10-ditolak-dan-kabar-terang.png) and [Dark](figcraft/tahap-1/10-ditolak-dan-kabar-gelap.png); failed page, fee and password in [Light](figcraft/tahap-1/11-galat-biaya-kata-sandi-terang.png) and [Dark](figcraft/tahap-1/11-galat-biaya-kata-sandi-gelap.png).
- **Bagi kategori, start** (05J, 05K, 05N): the category of the form is the first part, with **Isi nominal** in the amount button and 0% in the legend. Without a category, the page shows only the total, **! Sisa Rp 100.000 belum dibagi** and **Tambah kategori**.
- **Bagi kategori, delete** (05M, all parts): every part has a delete button of 48 x 48, also the last one. There is no confirmation, because nothing is saved yet.
- **Bagi kategori, Simpan** (06D to 06G): one look, always the primary button. Do not grey it out. A tap on an incomplete split shows one Feedback/Notice/Salah above the button, with a warning icon and one reason: **Pilih minimal dua kategori**, **Isi nominal di atas nol**, **Sisa Rp 10.000 belum dibagi** or **Lebih Rp 10.000 dari belanja**. All other Bagi kategori screens use the same button.
- **Hitungan saldo** (3433, 19A to 19C): the rows are **Saldo awal, 1 Des**, **Masuk**, **Keluar** and **Penyesuaian**. Hide a row of Rp 0, except the starting balance. **Penyesuaian** appears only when the wallet has an adjustment (row 75). It has its own sign, for example **−Rp 10.000**, and it is not part of Masuk or Keluar.
- **Catatan tersimpan** (24H, 24I): income shows **+Rp 5.000.000**, **Pemasukan**, Tanggal, Dompet and Kategori. A transfer shows the amount without a sign, **Transfer**, Tanggal, Dari, Ke and **Biaya transfer**. Leave out this row when there is no fee (24K).
- **Ubah dompet** (3457, 58509, 20D to 20J): **Tanggal saldo** is the last field and opens the calendar. When the date is after the first record, keep the choice, show **Paling akhir 19 Des, tanggal catatan pertama dompet ini.** below the field and do not save (row 73).
- **Ubah dompet, credit card** (20K): the amount says **Saldo awal terutang**. The type is fixed: no arrow, and the caption **Jenis kartu kredit tidak bisa diganti.**
- **Favorites for each type** (07B to 07J, 08B to 08E): expense 3084, income 07B, transfer 07D. Each opens from the entry form of the same type and returns to it. The panels are the same for all three.
- **Examples for each type:** an empty list and an empty name use **Kopi** for an expense, **Gaji** for an income and **Tarik tunai** for a transfer.
- **Name errors:** empty wallet **Isi nama dompet dulu, misalnya Uang harian** (18O), empty favorite **Isi nama dulu, misalnya Kopi** (07H), used wallet **Dompet BCA sudah ada. Pakai nama lain.** (18P), used favorite **Favorit Kopi sudah ada. Pakai nama lain.** (07G), too long **Nama paling panjang 50 huruf** (18Q, 07I). The text stands below the field, with the line in the alert color.
- **Archive refused** (20L to 20N, 22AF): state the balance in the title and the next step in the body. Below zero and a debt offer **Sesuaikan saldo**. A credit card with money left (**Lebih bayar Rp 50.000**, 16I) also offers **Pindahkan lewat transfer** (03T). The last active category of a type shows a notice and stays active.
- **Two starting balances** (03S, 24J): for a transfer before both starting balances, one panel names both wallets and one button moves both dates.
- **Archived wallet active again** (15B): Feedback/Toast/Dengan Tutup with **Uang harian aktif lagi** and **Saldonya sekarang Rp 18.000.** It stays until the user taps **Tutup**.
- **A page fails** (29B): title **Halaman belum bisa dibuka**, text **Ada gangguan di halaman ini. Catatan yang sudah tersimpan tetap ada.**, button **Coba lagi**. It has no **Mulai baru**, because the data is not damaged.

### Anggaran

Center the period between arrows. Align the remaining amount to the left. Use a 350 × 14 total bar with the percentage on the left and limit on the right below it.

Use two columns of 177 × 143 cards with radius 22. The gaps are 10 across and 11 down. Put the icon and percentage first, then the category, amount, and 147 × 9 bar. For excess spending, cap the bar at full width. Show the actual percentage, an exclamation mark, **Lebih Rp 180.000**, and diagonal stripes together. Keep the **Sisa** label for positive balances. See ANG-4.

**Move a limit** (owner, 24 December 2026, ANG-10 and ANG-11 in the [PRD](PRD.md), and row 48 in [KEPUTUSAN.md](KEPUTUSAN.md)). See the previews in [Light](pindah-batas-2-terang.png) and [Dark](pindah-batas-2-gelap.png).

- **Tutup Rp 180.000 dari Hiburan** on 01 and 01A opens a confirmation panel (01C to 01H). List only the categories with enough left: Hiburan, Transportasi and Belanja Harian. Show both limits before and after, each with the new percentage. For the source, also show the amount left, for example **Terpakai 84% · Sisa Rp 160.000**. The user sees the new percentage here, so no 80% warning follows (ANG-11). State that the change is for this period only, and that the total limit and the wallet balances do not change. **Batal** and the area above the panel close it without a change.
- After the move (01I to 01N), Makan & Minum shows 100% and **Sisa Rp 0**, without **Lebih**, stripes or the coverage button. One note names the source. The summary keeps Rp 1.477.000, 81% and Rp 7.605.000.
- Sample from Hiburan: Rp 2.500.000 becomes Rp 2.680.000, and Rp 1.000.000 becomes Rp 820.000 with Rp 400.000 left (51%). From Transportasi: Rp 1.020.000, Rp 160.000 left (84%). From Belanja Harian: Rp 1.620.000, Rp 72.000 left (96%).
- **State after the move:** the category details, Ubah batas and Beranda keep the numbers of the same source. Back from the details, the tab **Anggaran** and **Simpan batas** return to the Anggaran of that source. Back from Ubah batas returns to the details. From Hiburan: 03A, 02B, 04A and 03D. From Transportasi: 03B, 02C, 04B, 04C and 03E. From Belanja Harian: 03C, 02D, 04D and 03F. The add button, **Lihat transaksi**, the balance card, the transactions, the rows in **Dari tagihan** and the other tabs open the ordinary screens.
- **Beranda after the move:** from Transportasi, **Perlu ditindak** has 4 rows: Listrik, Makan & Minum 100%, Belanja Harian 86% and Transportasi 84% (03E). From Hiburan it has 3 rows, with Belanja Harian at 86% (03D). From Belanja Harian it has 3 rows, with Belanja Harian at 96% (03F).
- **80% warning** (ANG-11): do not send it if only the limit changed. 04C shows **Mencapai 80%** with **Batasnya dipindah** and **Tidak dikirim**, and **Mencapai 100%** with **Menunggu**. One sentence gives the reason. The category stays in **Perlu ditindak**, and the 100% warning still applies. Later transactions in that category do not send the 80% warning in the same period (assumption in the PRD).
- **Near the limit:** the cards on Anggaran show the percentage and the bar, without a mark. Transportasi 84% (01J, 01M) looks like Belanja Harian 86%. The mark **! Hampir habis** is on 04 and 04A to 04D.
- **04 Batas 80%** shows the same numbers as its card on 01: 86%, Rp 252.000 left, and Rp 1.548.000 of Rp 1.800.000. Back returns to 01.

**Bills in the budget** (owner, 23 December 2026, TAG-10 to TAG-18 and ANG-9 in the [PRD](PRD.md), and rows 1 to 14 in [KEPUTUSAN.md](KEPUTUSAN.md)). A bill is a budget with a schedule. See the previews in [Light](pos-tagihan-terang.png) and [Dark](pos-tagihan-gelap.png).

- **01 Anggaran:** put the section **Dari tagihan** with its total limit at y = 724, below the coverage button. It opens 01A, the scrolled view. The summary includes the budgets from bills.
- **Row of an unpaid bill:** show **Terpakai Rp 0**, an empty bar, **! Belum dibayar · 19 Des** in `Color/Late` and the limit. After payment, show the amount used, a full bar and the payment date.
- **Budget detail:** before payment, mark the limit of a variable bill with **Perkiraan**. It uses the last amount. After payment, show the payment. The budget uses the period of the due date. Laporan uses the payment date (TAG-17). State both in one short note.
- **Installment:** count the full Rp 620.000 in the budget. In stage 4, **Keluar** counts the full amount too, and one sentence says so. From stage 5, show **Masuk pos** and **Masuk laporan** together. Laporan then counts only the interest, Rp 120.000.
- **Tambah batas and Ubah batas:** the add button, and **Atur batas** on the empty Anggaran, open an empty Tambah batas. If the category already has a limit in that period, open Ubah batas with its use and one sentence. Never show two limits for one category in one period.
- **Sample totals:** four categories Rp 6.500.000 and two bill budgets Rp 1.105.000 make Rp 7.605.000. Used: Rp 5.508.000 and Rp 620.000, or 81%. Left: Rp 1.477.000. In stage 4, Beranda shows Rp 6.128.000 out, because it counts the full installment (decision 149). Beranda of stages 1 and 2 has no bills and shows Rp 5.508.000. Laporan shows Rp 5.628.000, because it counts only the interest from stage 5.

The other Anggaran screens are described in [Detail and form screens](#detail-and-form-screens).

### Stage 4 bills on 30 December 2026

Fifteen rows got 104 frames for the change `add-bills` (decisions 149 to 155 and 157). See the [screen table, the exact texts and the open points](figcraft/tahap-4/LAYAR-TAHAP-4.md). The same folder has the Light and Dark images.

| Row | Frames | Requirement |
| --- | --- | --- |
| 0.29 | 59 to 59EZ bill and salary data that needs a choice | SINK-5, SINK-6, TAG-2, R-1.1, UMUM-5, TAG-6, TAG-4, AKSES-1, AKSES-3 |
| 0.30 | 60 to 60AZ notifications without permission | TAG-5, UMUM-7, TAG-9, TAG-21, AKSES-3 |
| 1.34 | 56 to 56AZ form of a regular record | R-1, R-1.1, CAT-3, AKSES-3 |
| 1.35 | 57 to 57DZ confirm or skip a period | R-1.1, R-1.2, CAT-1, CAT-3, AKSES-3 |
| 1.36 | 58 to 58AZ stop a schedule | R-1, R-1.1, AKSES-3 |
| 1.37 | 62 to 62CZ a skipped period that is taken back | R-1.1, AKSES-3 |
| 1.38 | 58C to 58CZ a stopped schedule on Transaksi rutin | R-1.1, AKSES-3 |
| 2.13 | 55 to 55Z limits from bills | ANG-10, TAG-11, TAG-12, ANG-9, TAG-8, AKSES-3 |
| 3.16 | 50A to 50FZ amount at the payment | TAG-18, TAG-2, AKSES-3 |
| 3.17 | 51 to 51CZ partial payment of each bill | TAG-8, TAG-4, AKSES-3 |
| 3.18 | 52 to 52Z payment of a credit card bill | TAG-15, CAT-10, AKSES-3 |
| 3.19 | 53 to 53Z skipped, stopped and finished bills | TAG-4, TAG-16, TAG-6, TAG-3, CAT-6, TAG-7, AKSES-3 |
| 3.20 | 54 to 54EZ errors of the bill form | TAG-1, TAG-6, TAG-10, TAG-11, TAG-20, CAT-7, AKSES-3 |
| 3.21 | 61 to 61CZ a skip of a bill that is taken back | TAG-4, TAG-16, TAG-2, AKSES-3 |
| 3.22 | 63 to 63BZ a stopped bill on Tagihan, and the menu with large text | TAG-16, TAG-2, AKSES-3 |

- **Amount at the payment (07, 50 to 50F):** the row **Nominal** opens the keypad. Start with the last amount or the estimate. Without one, show **Isi nominal**.
- **Partial payment (51 to 51C):** every bill can have it. The rest is the maximum, and the error repeats that amount.
- **Credit card bill (52 to 52D):** the payment is a transfer to a card, so **Keluar** does not grow.
- **Installment:** count the full Rp 620.000 in the budget and in **Keluar** in stage 4. The split into principal and interest starts in stage 5.
- **Bill limits (55 to 55D):** money for bills cannot move to a different category. Offer **Tambah batas** only.
- **Regular record (57 to 58B):** a new amount is for one period only. The wallet of a waiting period cannot change, thus its row has no arrow.
- **Two phones (59 to 59G):** name the amount, the phone and the time of each version. Show which one the app uses now.
- **Skip that is taken back (53, 53B, 61 to 61C, 62 to 62C):** the skipped row has the button **Batal lewati**, 114 × 48. One tap does it, with no question. Then show the notice and move the focus of the screen reader to it. A due date after the stop of the bill has no button. A row without this button uses the usual row component.
- **Stopped items (63, 58B, 58C):** show the group **Dihentikan** last. Each row has an icon, the name and an arrow, with no amount. Do not show the group when it is empty. A stopped bill that is late stays with the late bills (63A).
- **Menu with large text (63Z, 63AZ, 63BZ):** above 130%, use two rows of 56 dp with the add button in the centre. Put each label to the right of its icon. Let the labels grow to 1.8x, not more. Do not hide a page in another menu. This layout is a design choice and needs approval.
- **Notifications (60 to 60B):** say that the phone must give the permission. Never promise an exact time.

### Tagihan

Show the unpaid total, then the overdue item above **Akan jatuh tempo**. Use a 364 × 154 warm card with radius 22. Include the name, amount, delay, date, and **Sudah dibayar**. This action records one period at most once. It does not send money (TAG-2).

Use 76-high rows with the amount on the right and date and recurrence below the name. Use a 364 × 102 reminder panel with radius 22. State the approximate timing and **Tanpa nominal di layar terkunci**. Omit amounts from lock-screen notifications by default (TAG-9).

**Pos anggaran** (owner, 23 December 2026):

- Put the field **Pos anggaran** below **Nama** in Tambah, Ubah and Sekali bayar. The default is a new budget with the name of the bill. The label then shows **Pos anggaran · baru**.
- The field opens a bottom panel with the choices. Show the limit of each existing budget. The last choice is **Kartu kredit, tanpa pos**. It keeps the schedule and the reminder, but creates no budget. Do not add a separate field for credit cards.
- If the selected budget already has a limit set by the user, ask in a second panel. Show **Dari** and **Ke**, for example Rp 1.000.000 to Rp 1.485.000. The actions are **Tambah batas** and **Tetap Rp 1.000.000**. Every budget with a limit opens this question, in Tambah and in Ubah (02C, 02D, 03B, 03D). **Kartu kredit, tanpa pos** opens the form without a budget (02B, 03E).
- **Schedule** (owner, 24 December 2026, TAG-14, TAG-19, TAG-20): the row **Jadwal** in Tambah and Ubah opens a bottom panel with **Sekali**, **Bulanan** and **Tahunan** (02E, 02I, 02J, 03F, 03G, 04A). See the previews in [Light](jadwal-dan-keluar-terang.png) and [Dark](jadwal-dan-keluar-gelap.png).
- **Yearly bill (02F to 02H):** the sample is Pajak kendaraan, Rp 1.200.000. State that the full amount enters the budget in the period of the due date. Do not divide it by 12.
- **One-time bill (04 to 04C):** state that the new budget is archived automatically after its period ends and the bill is paid. An existing budget such as Transportasi is not archived. The date and the recurrence are one row, **Jadwal**, which leaves room for **Pengingat**. Servis motor is due in 2 days, so it uses 1 day before. 3 and 7 days are not available (04F).
- **Jumlah pembayaran** shows for monthly installments only. Hide it for Sekali and Tahunan.
- When the user records a payment, the budget is already filled in.
- **Bill detail:** put **Sudah dibayar** first, **Ubah tagihan** second (secondary button) and **Lewati periode ini** last. Installments show **Catat pembayaran** and **Ubah tagihan**. Every bill in the list opens its detail.
- **Prototype limit:** 03 Ubah tagihan shows Listrik as the sample for all bills. In the app, fill the form with the bill that the user opened. See the previews in [Light](jalur-tagihan-terang.png) and [Dark](jalur-tagihan-gelap.png).
- **Nominal panel** (02K to 02S, 03H to 03M, 04D): the row **Nominal** opens a bottom panel with **Tetap** and **Berubah** (TAG-6). Tetap shows the amount and the keypad. Berubah hides both, because the user enters the amount at payment. For a new bill, Berubah has the optional row **Perkiraan · boleh dilewati** (02AC to 02AL). With an estimate, the budget uses it and shows **Perkiraan**. Without it, the budget shows **Belum ada batas** and no bar until the first amount. A credit card has no estimate, because it creates no budget. For an existing bill, state the temporary limit from the last amount and the label **Perkiraan** (TAG-18). A one-time bill has the keypad only.
- **Due date panel** (02T, 02U, 02Z, 03N, 03O, 04E): Bulanan shows days 1 to 31 and states that a shorter month uses its last day. Tahunan shows the month and the day. Sekali shows a calendar. The button repeats the choice, for example **Pakai tanggal 31**. **Bulanan** in the Jadwal panel continues to the day.
- **Reminder panel** (02V to 02AB, 02AM to 02AO, 03P to 03S, 04F): five choices, pick one: **Tanpa pengingat**, **Di hari jatuh tempo**, **Sekitar 1 hari**, **3 hari** and **7 hari sebelumnya**. The default for a new bill is 3 days (TAG-21). Give each an example date. If the date has passed, keep the choice visible, disable it and give the reason. Every available choice returns to the form with that value (02AP to 02AU, 03T to 03Y, 04H). See the previews in [Light](batas-pengingat-terang.png) and [Dark](batas-pengingat-gelap.png). State that the amount does not show on a locked screen (TAG-9).
- **After a choice**, return to the form that opened the panel. See the previews in [Light](perapian-terang.png) and [Dark](perapian-gelap.png). In the prototype, only the selected day and the sample amount are fixed examples. The other days, the month arrows and the digits do not change the value.
- **Schedule limit:** Sekali opens the sample Servis motor and Tahunan opens the sample Pajak kendaraan, also from Ubah tagihan. In the app, keep the name and amount of the same bill.
- **Hentikan tagihan** opens a confirmation. State that the budget and the history stay, and that the limit no longer grows from the next period.

### Splash and onboarding

Follow [the content research](RISET-SPLASH-ONBOARDING.md). Row **0.01 Mulai** shows the order. See the [preview](figcraft/onboarding.png).

- Splash: the Beranda canvas color and a centered 104-unit mark. No text. Export the [light](figcraft/splash/splash-icon-light.png) and [dark](figcraft/splash/splash-icon-dark.png) icons at 1024 × 1024 with a transparent background. For expo-splash-screen, plan on `imageWidth` 200, `backgroundColor` #FFFFFF and dark `backgroundColor` #14141C. The 1,000 ms delay exists only in the prototype. The app should hide the splash when it is ready.
- Steps: 01 Selamat datang, 01A Datamu disimpan di HP ini, 02 Dompet pertama. Every step shows **Lewati** and its number of 3. Do not ask for notifications, camera, PIN, budget or an account here.
- After step 3 show the empty Beranda with one hint near the add button. **Lewati** creates the wallet Tunai with Rp 0 (row 54). After **Lewati**, also show the same Feedback/Notice as step 2 and link it to 08 Buat akun. A user who skips step 1 has not seen this required warning. Keep it clear of the hint.
- Open: the name and logo.

Steps 1 and 2 follow the style of Masuk since 23 December 2026: a tinted area with an illustration at the top (Perkenalan/Gambar), then the title, the points and the buttons. Step 3 keeps its layout.

### Detail and form screens

The owner asked for this redesign on 23 December 2026. It covers 65 screens. See [Kekayaan](redesign-kekayaan.png), [Anggaran and Tagihan](redesign-anggaran-tagihan.png), [Pengaturan and Catat uang](redesign-pengaturan-catat.png) and [Dark](redesign-gelap.png). All amounts are sample data.

- **Pattern:** one main amount, one bar that explains it, open rows, one primary button. Repeat the meaning of each bar in text.
- **Kekayaan:** one bar for the composition of what the user owns. Show debt as a deduction below it. Do not add a history chart. Shared wallets stay out of the total.
- **Target:** show the progress bar, the amount still needed and the history. Do not show a target date. Setting money aside does not move it: show the wallet with the part for the target and the free part.
- **Utang and Investasi:** split an installment into principal, which reduces the debt, and interest, which counts as an expense. Show the date of each investment value and mark an old value. A change in value is not income.
- **Anggaran:** the detail card shows the amount left or over, the bar and the limit. The warning screens list which reminder was sent.
- **Tagihan:** a segmented bar shows paid, partial and open installments. Reminders on the lock screen never show an amount.
- **Pengaturan and data:** group rows by topic. **Pencatatan** also has Kategori, Transaksi rutin and Impor transaksi (UMUM-7). The page scrolls: 05B, 05C and 05E show the scrolled view. In the prototype, tap the heading **Keamanan dan data** to scroll down and **Foto struk dan AI** to scroll up. The deletion pages state what is deleted and what stays. Every deletion asks twice.
- **Bottom panels:** Tambah and Ubah favorit, Ubah jadwal, Salin batas, and confirmations. Hapus akun, Konfirmasi ulang, Data di HP and Hapus data lokal stay full pages.
- **Empty states:** one illustration for the topic, one sentence and one button.
- **Prototype links:** **Lanjutkan** on Data di HP now opens the second confirmation. Before, it skipped that step.
- **Fixed on 23 December 2026:** the arrows in the shared form fields use `Color/Muted`, so they show in Dark. The divider in these fields uses `Color/Line`. **Lanjut** on Ubah tagihan opens Ubah jadwal. **Back** on Cicilan motor opens Tagihan, and on Ubah jadwal it opens Ubah tagihan.
- **Installment states** (24 December 2026): 05 shows the full Rp 620.000 for installment 4. 05A shows Rp 300.000 paid and Rp 320.000 left, and opens only after **Bayar sebagian**. 06A pays the rest, and 05B shows installment 4 as paid.

### Laporan, Impor, Foto struk and Dompet bersama

Same request, second half: 48 screens, 23 December 2026. See [Laporan and Impor](redesign-laporan-impor.png), [Foto struk](redesign-struk.png), [Dompet bersama](redesign-bersama.png) and [Dark](redesign-laporan-bersama-gelap.png). All amounts and names are sample data. New components start with `Laporan/`, `Impor/`, `Struk/`, `Bersama/`, `Topik kosong/` or `Ikon baris/`. Existing shared components did not change.

- **Laporan:** period, amount out, one share bar, each category with percentage and amount, one sentence with the conclusion, then the 6-month trend with a figure on each bar. The default period follows payday (R-2). 06 is now the calendar-month view; before, it was named Laporan gajian. A month without records shows a dash, not zero.
- **Impor:** four steps: Berkas, Kolom, Format, Periksa. Show a sample value from the file next to each field. Ask about an ambiguous date or amount with the result of each answer. Show possible duplicates side by side. Do not import them unless the user selects them.
- **Foto struk:** the camera area is always dark, in both modes. Show the corner frame, one instruction, the shutter, **Pilih gambar** and **Isi manual**. State where the photo goes before the first use. See [Fitur AI and receipt photos](#fitur-ai-and-receipt-photos) for the two paths. An unreadable total stays empty: show the cropped part of the photo.
- **Dompet bersama:** the active invitation is a card with the wallet, role, expiry date and link. **Bagikan undangan** opens the share sheet of the phone, so it has no target in the prototype. `contoh.app/undangan/7KM2` is an example link. Before a member accepts, state what others can see. Use a colored initial and the name, never color alone.
- **Leave the wallet (13):** **Keluar dari dompet** is at the bottom of Anggota. Sari is a Pencatat, so no step asks for a new owner. After leaving, 16B shows Dompet without Belanja Rumah. 14 Pengganti pemilik is for the owner only (KEL-12).
- **New owner** (owner, 24 December 2026, KEL-12, row 49 in [KEPUTUSAN.md](KEPUTUSAN.md)): the owner can select any member, also a Pembaca. The new role starts only after that person accepts it. 14 has Sari selected, and 14F has Ayu. For a Pembaca, state that an owner can also add and edit transactions (14F and 15A). **Tolak** returns to the selection of that person. See the previews in [Light](pindah-batas-2-terang.png) and [Dark](pindah-batas-2-gelap.png).
- **After the new owner accepts** (KEL-10, KEL-12): Budi leaves the wallet (assumption in the PRD). Two members stay, the balance stays Rp 875.000, and the records of Budi show **Budi (sudah keluar)**. 06B and 08C are the view of Sari, and 06C and 08D are the view of Ayu. The new owner shows **Pemilik, kamu**, and the other member keeps the role. The member row on 06B and 06C opens 08C and 08D. The buttons on these four screens, and the member row on 08C and 08D, have no target yet, because the existing targets belong to Budi or to the earlier role.
- **Roles** (PRD 2.10): only the owner invites, changes a role and revokes access. 08 Anggota is the view of Sari, a Pencatat: the list, the meaning of the roles and **Keluar dari dompet**. 08A is the view of Budi, the owner, with **Undang anggota** and rows that open Peran Sari and Peran Ayu. 06A, 07A are the owner view of the wallet and report. 16A, 17A are the deposit by Sari.
- **Invitation** (KEL-2): it is valid for 7 days and works once. From 21 December, show 28 Des 2026.
- **Close the wallet** (KEL-12): **Tutup dompet** on 14 opens the confirmation 14A. For 30 days all members can only view the wallet. Show the deletion date, 20 Jan 2027. The owner sees **Batalkan penutupan** and **Ekspor data** (14B). A member sees who closed the wallet, the date and **Ekspor data** (14C). Nobody sees a button to add a record.
- **Full wallet** (KEL-18): with 6 people, 08B shows **6 dari 6 orang**, disables **Undang anggota** and gives the reason above it. Active invitations count.
- **Confirmations:** Batalkan impor, Cabut akses, Keluar and Terima peran are bottom panels.
- **References:** [Copilot categories](https://help.copilot.money/en/articles/9504513-categories-tab-overview), [Monarch](https://apps.apple.com/app/id1459319842), [import mapping](https://www.saasui.design/blog/saas-data-import-mapping-ux-patterns), [CSV mapping](https://dromo.io/blog/data-mapping-best-practices-csv-imports), [SAP document scanner](https://www.sap.com/design-system/fiori-design-ios/v24-12/patterns/scan/document-scanner/usage), [SAP OCR scan](https://www.sap.com/design-system/fiori-design-android/v26-4/patterns/ocr-scan/usage), [Scandit](https://docs.scandit.com/data-capture-sdk/ios/best-practices-for-usability.html), [Revolut group invite](https://help.revolut.com/help/transfers/group-bills/group-bills-invite-users-to-group/), [Money Lover](https://moneylover.zendesk.com/hc/en-us/articles/35187764576793-Share-a-wallet-with-another-user). Read as search summaries, not tested in the products.
- **Not drawn:** the notice to the old owner after the handover (KEL-12), the member warning for an import to a shared wallet (IMP-13), the offline note in Laporan (LAP-9) and KEL-15.

### Fitur AI and receipt photos

The owner approved these rules on 23 December 2026: rows 15 to 22 in [KEPUTUSAN.md](KEPUTUSAN.md), STRUK-13 to STRUK-16 and AI-1 to AI-7 in the [PRD](PRD.md). See the previews in [Light](fitur-ai-terang.png) and [Dark](fitur-ai-gelap.png). Rows 23 to 31 add the entrances and AI-8: see [Light](pintu-masuk-terang.png) and [Dark](pintu-masuk-gelap.png). The address, key and model name are fictional.

- **Pengaturan (05 to 05E):** the group **Foto struk dan AI** has the row **Fitur AI** with the current choice, and the switch **Simpan foto struk**. The switch is off by default. It applies to the next receipts only (STRUK-16).
- **Fitur AI (26, 26A, 26C):** two choices for all AI features. **Server aplikasi** needs an account and has a limit for each account. **Kunci API sendiri** needs no account, and the user pays the provider. Explain the key as "Kode rahasia dari penyedia AI, mirip kata sandi."
- **Own key (27, 27A, 27B):** the fields are **Alamat penyedia**, **Nama model** and **Kunci API**. Use Akun/Password with the property **Field** for the key. Check the connection before the app saves the key. If the check fails, keep the input and state that the key is not saved.
- **Saved key (26A, 26B):** show the last four characters only. Offer **Ganti kunci** and **Hapus kunci**. State that the key stays on this phone and is not part of sync or export. After deletion, no path is active (26C). Do not select the server automatically. Pengaturan then shows **Belum dipilih** (05D).
- **Server with a saved key (26D, 26E):** the saved key stays visible with the label **Tidak dipakai**. The user can select it again without a new entry, or delete it (AI-8). A user who already has an account selects the server without the account screen.
- **Origin of the key form:** 27C to 27E start from no choice, 27F to 27H from **Ganti kunci**, F7 / 10C to 10E from Perlu akun, and F7 / 10M to 10O from the panel Pilih jalur AI. **Back** opens the origin.
- **Perlu akun (F7 / 10):** show it before the permission screen if the user has no account and no key. The actions are **Buat akun**, **Masuk**, **Pakai kunci API sendiri** and **Isi manual**. State that a new account does not start sync. **Buat akun** and **Masuk** open 10A and 10B. These screens name foto struk and then return to the permission screen.
- **Permission (F7 / 01, 01A):** ask separately for each path. 01 names SumoPod and the DeepSeek model, says **Bisa diproses di luar Indonesia** and **SumoPod menyatakan tidak menyimpan foto**. Do not name a country: the place is checked before stage 8 (row 52). 01A shows the provider address, says that the photo goes directly to the provider, and says that the provider rules control the storage time. Both screens show the current value of **Simpan foto struk**. The samples show it off. Periksa draf has no choice for each photo.
- **Key problems (F7 / 06A, 06B, 06C):** rejected key, no balance at the provider, or a model that cannot read images. Offer **Buka Fitur AI** and **Isi manual**. Do not change the path.
- **Limit (F7 / 09, 09A):** 50 photos for each account each month on the server path (row 53). 09 says **50 foto bulan ini sudah terpakai. Tersedia lagi 1 Jan.** If the limit of all accounts is reached, 09A says **Pembacaan struk lewat server sedang penuh. Tersedia lagi 1 Jan.** and offers **Isi manual** and **Pakai kunci API sendiri**. An own key has no limit from the app.
- **Data deletion (21, 22):** state that the API key is deleted too.
- **Entrance:** the camera icon on Catat transaksi opens the permission screen (01). The sample user has an account. A user with no account and no key sees Perlu akun (10) instead.
- **No AI path (F7 / 10F, 10G):** if the user has an account but no path, the camera icon opens a panel with **Server aplikasi** and **Kunci API sendiri** (AI-9). No choice is selected in advance. State that the choice is saved and can be changed in Pengaturan. **Batal** returns to Catat transaksi.

### Masuk and Buat akun

Row **0.11** has the forgotten password screens 09C to 09K. Row **7.05** has the same screens for foto struk, 10H to 10L, 10P, 10Q and 10T, and Buat akun while typing (10R) and with a password that is too easy to guess (10S). Row **0.04** has seven frames: 08 Buat akun, 08A while typing, 08B password too easy to guess, 09 Masuk, 09A while typing, 09B wrong email or password, 25 Login dibatasi. See the [preview](login-baru.png).

- Top area: Akun/Hero, 400 × 296, Color/Tint, bottom radius 36. The drawing shows the same records on two phones. It is decorative. Hide it from screen readers.
- Hide the top area while the keyboard is open. Keep both fields and **Masuk** above the keyboard.
- Fields: visible labels, icon rail on the left. Show the line below a field only while it has focus.
- Password: the eye button is 48 × 48. Name it by its action.
- Wrong sign-in: show **Email atau kata sandi salah**. Do not say which field is wrong. Keep the email.
- Always show the reminder that the app does not ask for a bank PIN, OTP or bank password (AMAN-5).
- Forgotten password (SINK-11): put **Lupa kata sandi?** below the password field on every Masuk screen. After the request, show the same text for a registered and an unregistered email. The link is valid for 1 hour and works once. State both on Periksa email. An expired or used link opens 09G with **Minta tautan baru**. After the reset, return to Masuk. From foto struk, Masuk then continues to the permission screen.
- New password (SINK-12): show **Minimal 15 karakter. Pakai kalimat agar mudah diingat. Simbol tidak wajib.** below the field in Buat akun and Kata sandi baru (row 84). If the password is too easy to guess, show **Terlalu mudah ditebak** and **Coba kalimat dengan kata yang tidak berkaitan. Simbol tidak wajib.** (08B, 09J, 10S, 10T). State that symbols and capital letters are not required. Do not add such a rule.
- Other phones (SINK-13): after a reset, state that all other phones are signed out. 09K is the view on such a phone: ask for a new sign-in, state that the records stay on the phone, and show the number of unsent changes that wait.
- Sign-in limit (AMAN-4, decision 136): after 5 wrong passwords, the next try waits for 15 minutes. Screen 25 shows the time when the user can try again. It does not show a running countdown.
- Reset and encryption (SINK-17): 09C, 09E, 09F, 09J, 10H, 10J, 10K and 10T state that a new password restores the account, not the content of the records. Show this before the user sends the request and again after the reset.
- **Buat akun** continues to 30 Bukti email. **Masuk** on a new phone continues to 32 Catatanmu masih terkunci. On a phone that still has its records, the records open immediately (SINK-17).

### Sinkronisasi and Keluar akun

Row **0.05** has eleven frames: 10 Aktifkan sinkronisasi?, 11 offline, 11A sending, 11B records that need a decision, 11C all in sync, 12 Pilih versi, 13 Catatan dihapus, 14 Gabungkan data, 14A to 14C names after the join. Row **0.06** has 15 to 15C Keluar akun and 16 to 16B Hentikan sinkronisasi. See the [preview](sinkronisasi-baru.png).

- **Two rows at the bottom of 11, 11A, 11B and 11C:** **Hentikan sinkronisasi** says that the copy on the server is deleted. **Keluar akun** says that the copy on the server stays. Never put both actions in one button.
- **Keluar akun:** 15 warns about 2 unsent changes. 15A has none. Removing the data from the phone asks again (15B, 15C). **Batal** returns to Sinkronisasi (SINK-9).

- Top area: Sinkron/Hero, 400 × 296, same style as Akun/Hero. It is decorative. The title below it always states the status in text.
- 11, 11A, 11B and 11C are states of one screen. Always show the last sync and the number of unsent changes (SINK-8).
- Offline is not an error. Say that the records are safe on the phone. Do not use the alert color.
- While sending, do not show a percentage until the app can calculate a true one.
- Two versions: show both on Sinkron/Compare with device, amount and time. Give both buttons the same weight and put the amount and the device in the label (SINK-5).
- Deleted record: keep it until the user decides (SINK-6).
- At 200% text, stack the two phones and the two facts.
- References: [Google offline and sync guideline](https://developers.google.com/open-health-stack/design/offline-sync-guideline), [sync status and recovery](https://screensdesign.com/articles/mobile-cloud-sync-status-recovery-ux/), [conflict screens](https://vp0.com/blogs/local-first-database-conflict-resolution-ui-mobile).
- **Sinkronkan sekarang** (SINK-8) is on 11, 11B and 11C. On 11A, the button shows the sending state and is not available. When the phone is offline, keep the button and state that the phone has no internet connection.
- **Kode pemulihan** opens 35. **HP di akunmu** opens 36.
- While a deletion conflict is open, all phones show the changed version with a mark (decision 141, SINK-6). See row 0.24.

### Stage 2: encryption, recovery code and phones

Rows **0.15** to **0.23** got 58 frames on 28 December 2026 for decisions 77 to 84 and 126 to 139. The review added 50 frames on 29 December 2026 for decisions 140 to 143, also in rows 0.05, 0.06, 0.08 and **0.24** to **0.26**. The owner gave the design team the choice of the form (decision 129) and reviews it at the final check. See the [screen table and the PRD codes](figcraft/tahap-2/LAYAR-TAHAP-2.md). The same folder has the Light and Dark images.

| Row | Frames | Requirement |
| --- | --- | --- |
| 0.05 | 10 consent, 11 to 11C manual sync | SINK-2, SINK-8, SINK-14, PRIV-7 |
| 0.05 | 14 to 14C join and equal names | SINK-7 |
| 0.06 | 16 to 16B stop the sync, with the password | SINK-10 |
| 0.08 | 19 to 20E delete the account | DATA-4, DATA-5 |
| 0.15 | 30 to 30D email proof | SINK-22 |
| 0.16 | 31 to 31F first recovery code | SINK-15 |
| 0.17 | 32 to 32H new phone, still locked | SINK-16, SINK-7 |
| 0.18 | 33 to 33G connect from the old phone | SINK-16, AMAN-4 |
| 0.19 | 34 to 34E all phones and the code are lost | SINK-18 |
| 0.20 | 35 to 35F new recovery code | SINK-19, AMAN-4 |
| 0.21 | 36 to 36N phones in the account | SINK-23, AMAN-4 |
| 0.22 | 37 to 37C sync problems | SINK-8, SINK-10, SINK-20, SINK-21 |
| 0.23 | Eleven drawings with the text at 200% | All of the above |
| 0.24 | 11D to 11F, 12A to 12H, 13A data that needs a choice | SINK-5, SINK-6 |
| 0.25 | 38 to 38C notices on the other phones | SINK-23 |
| 0.26 | 39 to 39B amount entry at 200% on 360 x 640 dp | AKSES-3 |

- **Consent (10):** state first that the records are locked on the phone. Then show two lists: what the server can see, and what it cannot see. The first list has all items of finding F13. State that the backups keep a locked copy for at most 30 days. Shared wallets and AI photos are named, but the text does not say that they are available. Say **dikunci di HP**, not "enkripsi end-to-end".
- **Email proof (30):** the records on the phone stay available. Do not block the app.
- **Recovery code (31, 35C):** show the code in 7 numbered groups of 4 characters. Use a font size that separates similar characters. After **Salin kode**, tell the user to keep the code in a safe place (31A).
- **Retype (31B, 35D):** ask for two random groups by their numbers. This step has no skip action (SINK-15). If the user leaves, sync stays off and 31E states this. Do not send a record before this step is complete.
- **Code entry (32D):** use one field for the whole code. Accept paste, spaces and lower case. Keep the entered text after an error. State the error in text and with an icon, not only with a color.
- **Locked phone (32 to 32G):** show no amount, no wallet name and no number of records. Offer the QR first and the code second. A link to 34 helps a user who has neither.
- **QR (32A, 33):** keep the QR dark on white in Light and Dark, because a camera must read it. The new phone shows the QR and the old phone scans it. The old phone always asks for approval and shows the name of the new phone (33C). Then it asks for the password (33F). The QR is valid for 5 minutes and one time only.
- **All lost (34):** state that nobody can open the old records, including the team. Offer **coba lagi nanti** and a new start. Delete the locked copy only after the confirmation in 34A and the password in 34E.
- **New code (35):** ask for the password first. The old code stays valid until the retype is complete (35D). 35F states that the old code is still valid when the phone has no connection to the server.
- **Remove a phone (36):** confirm (36A), password (36F), new code (36H), retype (36I), done (36B). The phone stays in the account until the retype is complete. State before the action that the records on that phone cannot be taken back. If the connection stops, 36L states that the old code is still valid. Do not show a time of last use. Give two phones of the same model different names, such as "Redmi 13 (2)", and show their order.
- **Notices (38):** show Sinkron/Pemberitahuan on Beranda below the balance until the user taps **Mengerti**. It has one action: **Lihat HP di akunmu**.
- **Delete the account (19):** let the user select to keep or to delete the records on this phone. Select no option in advance. If the user continues without a selection, show the error next to the options (19B). Then ask for the password and confirm again. Only the last step uses Action/Danger. Other phones keep their records (20E).
- **Equal names after a join (14A):** keep both items. The second one gets a number, such as "Tunai (2)". The full name has at most 50 characters. Each row opens the page to change the name.
- **Choose a version (12 to 13A):** use the same page for a record, a wallet, a category and a favorite. With three versions, use a list with one selection. Before the choice, mark the row with an icon and the text **Perlu dipilih**, not only with a color.
- **Rejected or missing data (37A, 37B):** state that the records on this phone did not change. In 37B, name the phone that made the change. Do not blame the user and do not show a technical code.
- **Text at 200%:** put the content in one column and let it scroll. Stack the buttons. The drawings use body text at 2x and large titles at about 1.7x, because Android increases large text less.
- **Amount entry at 200% on a small screen (39):** keep only the header with close, camera and favorite at the top, 72 dp. Let the type, the amount and the other fields scroll in the 204 dp below it. Use keys of 48 dp and a save button of 56 dp. The digits must fit in these keys. After an error, scroll to the field with the error.
- Icons and top areas are decorative. Hide them from screen readers. Read the code one group at a time.

**References, read on 28 December 2026:**

| Question | Source | Decision |
| --- | --- | --- |
| How does a user keep a recovery code? | [Apple recovery key](https://support.apple.com/en-us/109345): 28 characters, a retype step, and a statement that Apple cannot supply the key | Adapt: retype two groups, not the full code |
| How does an old phone approve a new one? | [Bitwarden log in with device](https://bitwarden.com/help/log-in-with-device/): an existing device approves the request | Adapt: approval on the old phone after the QR scan |
| Where are the connected phones? | [WhatsApp linked devices](https://faq.whatsapp.com/1428782138011916/?cms_platform=web): list, then sign out per device. The page was read in part | Adapt: list with one action per phone |
| One field or many fields for a code? | [W3C failure F109](https://www.w3.org/WAI/WCAG22/Techniques/failures/F109): do not prevent paste of a code | Adopt: one field |

**Decided after the review:**

| Topic | Value |
| --- | --- |
| Backups after a deletion | At most 30 days |
| Removal of one phone | In stage 2 (decision 140, SINK-23) |
| Email link | 24 hours |
| QR | 5 minutes, one time |
| Password reset | Ends the wait of 15 minutes |
| Old recovery code | Stops immediately after the retype of the new code |
| Check before a new code, a QR approval and a removal | The password, because the app lock comes in a later stage |

The format of the recovery code agrees with the server design: 28 characters in 7 groups, without I, L, O and U. The codes are sample data.

**Open, do not decide this in code:** a favorite that is used on one phone and deleted on another phone. The PRD does not describe it.

### Stage 3: budgets, refunds and warnings in the app

Ten rows got 86 frames on 29 December 2026 for the change `add-budgets`, and row 0.27 got 12 more on 30 December 2026. See the [screen table, the exact texts and the decisions](figcraft/tahap-3/LAYAR-TAHAP-3.md). The same folder has the Light and Dark images.

| Row | Frames | Requirement |
| --- | --- | --- |
| 0.27 | 40 to 45C, 40Z, 41Z budget data that needs a choice | SINK-5, SINK-6 |
| 0.27 | 40B, 41D to 41H, 41DZ, 41FZ limits of two categories in one choice | SINK-5, ANG-10 |
| 0.27 | 44E, 44F, 44EZ, 44FZ two versions of one refund | SINK-5, SINK-6, ANG-8 |
| 0.28 | 46 to 47A Beranda and Pengaturan without bills | UMUM-1, UMUM-3, SINK-8 |
| 1.30 | 30 to 30F record a refund | ANG-8 |
| 1.31 | 31 to 31G refunds in Transaksi | ANG-8, CAT-6 |
| 1.32 | 32 to 32E refused refunds | ANG-8 |
| 1.33 | 33 to 33H refunds and split expenses | ANG-8, R-4.1 |
| 2.09 | 11 to 11J Anggaran without bills | ANG-1, ANG-4, ANG-7, ANG-10 |
| 2.10 | 12 to 12G warnings in the app | ANG-2, ANG-3, ANG-11 |
| 2.11 | 13 to 13C delete a limit | ANG-12 |
| 2.12 | 14 to 14G text at 200% | AKSES-3 |

- **Older screens:** the Anggaran screens with bills stay for the stage that adds bills. In stage 3, use row 2.09, and use 13 for **Ubah batas**.
- **Warning page (12D to 12F):** the app shows the warning only in the app. Say **Tidak ditampilkan** for a warning that did not show. The older 04C and 05 say **Tidak dikirim** and stay as they are.
- **Moves (11J, 14G):** show one line for each move, with its amount and its source.
- **Refund limit (33E to 33H):** a part cannot become smaller than its refund, and the user cannot delete it or change its category. Show the reason and do not save the change.
- **Linked limits (41D to 41H):** ask one question for all categories that a move connects. Each option lists each category with its final amount, its phone and its time. The option in use is selected first, and the button names the selected option.
- **Two versions of one refund (44E, 44F):** keep both versions until the user selects one. A change is not lost when the other phone deleted the refund.
- **Consent (10, 10Z):** state that the server can see if the account uses budgets or refunds and the number of changes, but not the content.
- **Words:** use **bulan** for the setting and a full month. Use **periode** for the date range on a page.

### Transaksi and Dompet

Rows **1.05**, **1.06** and **1.07**. The owner chose this direction on 23 December 2026. See the [preview](transaksi-dompet-baru.png) and the [weak screens found in the audit](audit-layar-sederhana.png).

- Transaksi: search, three filters, then rows per day. Riwayat/Day shows the total of the rows below it. Show expenses with a minus sign. Show a transfer without a sign and leave it out of the day total (CAT-3, CAT-4).
- An active filter shows its value, a check mark and a border. Color is not the only signal.
- Header right: Tempat sampah on Transaksi, Hapus on the detail. Give each icon button an accessible name.
- Detail: Transaksi/Receipt shows amount, name, type, date, wallet and category. It has no note row (owner decision, 24 December 2026). **Ubah transaksi** is the only primary button.
- Delete decisions use Sheet/Confirm over the origin screen, with Sheet/Scrim behind it. Only the last step uses Action/Danger. Account deletion stays a full page.
- Tempat sampah: each row has its own **Pulihkan** button and shows the days left of 30. One sentence above the list says that records are then deleted permanently (CAT-6).
- Dompet bersama: the row below the personal wallets opens Belanja Rumah. Its heading says **Di luar saldo pribadi**. Never add this balance to the personal total. The empty Dompet has a row that opens the empty Dompet bersama.
- Entrances to Dompet: the balance card on Beranda opens 16. The wallet in Catat transaksi opens the panel **Pilih dompet**, no longer 16A or 16C. The row **Kekayaan pribadi** opens Kekayaan. A prototype without code cannot store the origin: 16A returns to the empty form, and the wallet details and Kekayaan return to 16.
- Kategori: the row **Diarsipkan** opens 22A. **Aktifkan** restores the category (22B). State that it is now a regular category and is not archived automatically again. **Lihat semua kategori** opens 22C, which lists Servis motor and has no archived row.
- Dompet: Dompet/Total shows the share per wallet in a bar and in text. The shares add up to 100%. Each type has its own color and a text label with the name of the wallet. Dompet/Card and Dompet/Balance have no wallet icon (owner decision, 23 December 2026). The add card keeps a plus sign without a container.
- One wallet: balance, two small actions, money in and out, then its own rows per day. A transfer counts in this in and out figure because it changes the balance of the wallet. State this on the screen.
- Empty pages: Kosong/Illustration, one sentence, and one button right below it (UMUM-3).
- At 200% text, put the wallet cards in one column and let the filters scroll sideways.
- References: [MX transactions](https://docs.mx.com/products/experience/mobile/features/transactions), [Dash.fi transactions](https://help.dash.fi/mobile/transactions), [NN/g on empty states](https://nngroup.com/articles/empty-state-interface-design). Read from search results only.
- The choice lists behind the filters are 11C, 11E, 11G and 11H.

## Beranda

Option D "Agenda" is installed on 22 December 2026. The owner chose it from [the second set of five options](beranda-lima-usulan-d2.png). It replaces "Arus uang", which was option D of the other set and was installed by mistake. Frame 03 shows the first view and 03A the scrolled view. They are one screen in the app: only the content scrolls, while the header and bottom navigation stay in place. See the [preview](beranda-agenda-terpasang.png) and the [research](RISET-BERANDA-D2.md).

- Order: personal balance with money in and out, seven days ahead, items that need action, records of today, upcoming bills.
- Put overdue bills first in **Perlu ditindak**, then budgets over the limit, then budgets near the limit. The count is the number of rows. State the status in text.
- The dot in the week row marks a due date. Read it aloud as "Jumat 25, 1 jatuh tempo".
- Let every block grow with its text, so a long name or amount pushes the next block down.
- Header right: the profile icon opens Pengaturan (UMUM-7). It is on 03, 03A, 02A and 02B. The bottom navigation does not change.
- Links: balance to Dompet, week and upcoming bills to Tagihan, overdue bill to its bill, over-budget item to its category, near-limit item to Anggaran, today to Transaksi, installment to its bill.
- Open in the PRD: the week row, the records of today, and a destination for the **Perlu ditindak** heading. In the prototype that heading only scrolls the page.
- The empty Beranda (02A, 02B) keeps its own layout.
- On 23 December 2026 the Wi-Fi icon on 03 and 03A was bound to `Color/Ink`, so it shows in Dark. The 65 screens of the later redesign on that day are fixed too. The other screens were fixed later that day: the status bar component now uses `Color/Ink`.

## Bottom navigation

Icon option D "Garis ke isi" with the count badge from option J is installed on every screen with bottom navigation. Page **Ikon menu bawah** keeps the comparison of options A to J. See [all 8 screens](ikon-menu/menu-d-badge-8-layar.png).

- The badge on Tagihan counts overdue bills. Hide it at 0. Show **9+** above 9. This rule is a design assumption until the PRD defines it.
- Set `Badge` and `Count` on Shell/Navigation. Read it aloud as "Tagihan, 1 terlambat". Never rely on color alone.
- Fixed on 23 December 2026: the header icons, period arrows and reminder bell on Anggaran and Tagihan, and the Wi-Fi icon on all screens, use `Color/Ink`. Bind each icon stroke to a color variable. Do not use a fixed color on a surface that changes with the mode.

## Review before handoff

- Compare the header, first amount, icons, card spacing, primary button, and navigation with the locked frame. Verify Manrope, editable text, and vector icons.
- Check normal text at 4.5:1 or higher. Measured pairs include ink on white 17.54:1, muted ink on white 6.43:1, muted ink on surface 5.95:1, excess text on surface 6.23:1, and overdue text on its card 6.09:1.
- Pastel bars against the category track measure only 1.33:1 to 2.06:1. Keep them supplementary. Always provide the amount, percentage, and status in text. Check essential graphics and control states at 3:1 or higher.
- Test 200% text size, long amounts and names, empty data, zero balance, overspending, and overdue bills. Check focus order, named icon controls, selected states, and screen reader output. Aim for touch areas of at least 44 × 44, including small icons.
- Verify notification privacy and duplicate-payment protection on a device. Static frames cannot establish these behaviors or full accessibility compliance.
- For an approved change to the baseline, unlock only the affected frame. Update its measurements here, export the preview, verify it, and lock the frame again. Keep comparison frames separate.

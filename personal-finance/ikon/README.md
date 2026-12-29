# App icon and opening image: three proposals

29 December 2026. These files are proposals for the owner. No file is installed in the app. All shapes are our own work, made from basic shapes in `design.md` colors.

Compare the proposals in [perbandingan-ikon.png](perbandingan-ikon.png).

| Folder | Idea | Colors | Contrast of the shapes on the background |
| --- | --- | --- | --- |
| `a-huruf-f` (recommended) | The letter F of Financement, made from three bars | #19191C background, violet, yellow and mint bars | 6.9, 10.5 and 9.7 to 1 |
| `b-dompet` | An open wallet with a coin | #5943CA background, white wallet, yellow coin | 6.8 and 4.1 to 1 |
| `c-struk-tercatat` | A receipt with a check mark | #FFBC5D background, #19191C receipt | 10.5 to 1 |

Each folder has the same five files, as `.svg` (source) and `.png` (1024 x 1024):

| File | Use |
| --- | --- |
| `icon` | Square icon |
| `android-icon-foreground` | Adaptive icon, front layer |
| `android-icon-background` | Adaptive icon, back layer |
| `android-icon-monochrome` | One-color icon. Android gives the color |
| `splash-icon` | Opening image, made for `imageWidth` 200. The tile is 104 units wide |

- All shapes stay in the safe circle of the adaptive icon (radius 313 of 1024). Thus a round mask does not cut them.
- Proposal A on the dark opening screen: the tile has almost the same color as the background (#14141C). Only the letter F is visible. This is intended.
- After the selection, install one folder and replace the placeholder Brand/Mark in the design file.
- Not checked: the look on a real phone, and the similarity with icons or brands of other companies. Check the similarity before the release.

## Ten more proposals

29 December 2026. The owner asked for ten alternatives. The files are in [alternatif-10](alternatif-10). Compare them in [perbandingan-10-logo.png](alternatif-10/perbandingan-10-logo.png). No file is installed in the app. Proposals A, B and C stay available.

| Number | Folder | Idea |
| --- | --- | --- |
| 1 (recommended) | `01-struk-f` | A receipt with the letter F |
| 2 | `02-cincin-kategori` | A ring with three categories |
| 3 | `03-tumpukan-koin` | Three coins |
| 4 | `04-masuk-keluar` | Money in and money out |
| 5 | `05-celengan` | A piggy bank with a coin |
| 6 | `06-kecambah` | A plant that grows from a coin |
| 7 | `07-gembok-koin` | A coin in a padlock |
| 8 | `08-buku-catatan` | A notebook with a bookmark |
| 9 | `09-koin-senyum` | A coin with a smile |
| 10 | `10-tangga-naik` | Bars that become higher, with a coin |

- Each folder has only `icon.svg` and `icon.png` (1024 x 1024). After the selection, make the adaptive icon layers, the one-color icon and the opening image for the selected proposal.
- At the adaptive icon scale, all shapes stay in the safe circle (radius 313 of 1024). The shapes in `icon` are 1.25 times larger.
- Small yellow details have a low contrast in proposals 5 and 10. The main shape has a minimum contrast of 3 to 1 in all proposals.
- Not checked: the look on a real phone, and the similarity with icons or brands of other companies.

## Second round: eight proposals after a study of references

29 December 2026. The owner asked for a study of design sites before the next proposals. The files are in [putaran-2](putaran-2). Compare them in [perbandingan-putaran-2.png](putaran-2/perbandingan-putaran-2.png). No file is installed in the app. All earlier proposals stay available.

### What we examined

| Source | What we saw | Limit |
| --- | --- | --- |
| [Dribbble: finance app icon logo](https://dribbble.com/search/finance-app-icon-logo) and [expense tracker app icon](https://dribbble.com/search/expense-tracker-app-icon) | 20 pictures | None |
| [Mobbin Finance+](https://mobbin.com/finance) | 41 icons on the public page | The full library needs an account |
| [Behance: fintech logo app icon](https://www.behance.net/search/projects/fintech%20logo%20app%20icon) | 16 project covers | Covers only |
| [iOS Icon Gallery: finance](https://www.iosicongallery.com/categories/6015) | 24 icons | None |
| App Store search, United States and Indonesia | 98 icons | Some icons occur two times |

We do not keep copies of these pictures in the repository.

### What we learned

| Lesson | Example | Used in |
| --- | --- | --- |
| Use one large shape with one special detail | [Revolut](https://apps.apple.com/us/app/revolut-send-spend-and-save/id932493382): a letter with one gap | 11 |
| A mascot needs only eyes and a mouth | [Mascot App Icon](https://dribbble.com/shots/27883481-Mascot-App-Icon) | 12 |
| Do not use a pig, a wallet or a dollar sign. Many finance apps have them | [Money Manager](https://apps.apple.com/us/app/money-manager-expense-budget/id560481810) | 13 |
| A fold gives depth without many colors | [Taxfyle](https://www.iosicongallery.com/icons/taxfyle-2018-01-26/) | 14 |
| Put the shape on a grid | [Bird & Wallet](https://dribbble.com/shots/27650431-Bird-Wallet-App-Logo-Design) | 15 |
| Select an object that other apps do not use frequently | [Bobby](https://www.iosicongallery.com/icons/bobby-track-subscriptions-2018-08-07/): a squirrel | 16 |
| Put two meanings in one shape | [Kasavio](https://www.behance.net/gallery/260604571/Kasavio-App-Logo-Identity-Uygulama-Logosu-Kimlik): the letter K and a check mark | 17, 18 |

### The proposals

| Number | Folder | Idea |
| --- | --- | --- |
| 11 (recommended) | `11-koin-f` | A coin with two cuts that make the letter F |
| 12 | `12-struk-kedip` | A receipt with a smile. The eyes are a plus sign and a minus sign |
| 13 | `13-celengan-ayam` | A clay money bank in the shape of a chicken |
| 14 | `14-pita-struk-f` | A paper receipt, folded into the letter F |
| 15 | `15-lumbung` | A rice barn with a coin as the door |
| 16 | `16-sempoa-f` | The beads of an abacus that make the letter F |
| 17 | `17-kunci-struk` | A coin and a receipt that make a keyhole |
| 18 | `18-f-dua-arah` | The letter F. One arm points out and one arm receives |

- Each folder has only `icon.svg` and `icon.png` (1024 x 1024). The background has a light gradient.
- At the adaptive icon scale, all shapes stay in the safe circle. The largest radius is 309 of 313.
- The main shape has a minimum contrast of 4.3 to 1. The second color of 14 has 3.4 to 1. The thin lines of 16 are decoration.
- At 16 pixels, 12 loses the face and 16 is not clear.
- We removed one design from this round because it was too similar to the Figma logo.
- Not checked: the look on a real phone, and the similarity with registered trademarks.

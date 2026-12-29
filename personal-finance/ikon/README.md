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

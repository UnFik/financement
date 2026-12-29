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

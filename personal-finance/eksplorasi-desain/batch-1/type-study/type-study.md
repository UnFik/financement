# Type study | Hening and Pendar

The owner approved Manrope for Hening and Pendar on 21 December 2026. Sizes and weights remain proposals. The original studies use Segoe UI. These proofs keep the same content and use a common balance size of 44 at weight 600. Each screen is 400 design units wide. The figures are samples.

## Reference evidence

- [Dime iOS source](https://github.com/rafsoh/dimeApp/blob/main/app/dime/Utilities/FontExtension.swift) identifies SF Pro Rounded as the default. The code supports alternative fonts. The selected face in an individual screenshot is unknown.
- [Monarch website](https://www.monarchmoney.com/) served ABC Oracle Book and ABC Otto Regular as preload assets. Its styles also declare Copernicus and Beltram Mono. This does not establish the mobile UI typeface.
- [Origin website](https://www.useorigin.com/) declares Suisseintl and Lyon Display among other families. This does not establish the mobile UI typeface.

## Measurements

Source files from [Google Fonts](https://github.com/google/fonts/tree/main/ofl). HarfBuzz shaped the strings at weight 600 with default optical size and tabular figures requested. Each width is in design units before rasterization. The proofs use the actual glyph outlines. The tests cover these files only.

| Font file | Digit widths among 0–9 | Rp 28.400.000 at 44 | Rp 148.750.000 at 40 | Same at 36 |
| --- | ---: | ---: | ---: | ---: |
| [Manrope](https://github.com/google/fonts/tree/main/ofl/manrope) | 1 with tnum | 307.6 | 304.5 | 274.0 |
| [Inter](https://github.com/google/fonts/tree/main/ofl/inter) | 1 with tnum | 319.3 | 316.2 | 284.6 |
| [Nunito](https://github.com/google/fonts/tree/main/ofl/nunito) | 1 by default | 299.5 | 296.2 | 266.6 |
| [DM Sans](https://github.com/google/fonts/tree/main/ofl/dmsans) | 9 | 314.9 | 295.6 | 266.0 |

## Proposal

Use Manrope across both themes. Use 40/600 for balances, 22/700 for section titles, 17/600 for transaction amounts, 16/500 for labels and 14/500 for secondary text. Enable tabular figures for amounts. Right-align values and keep signs visible. Inter is the alternative for dense reports. Nunito is the softer alternative. DM Sans has variable digit widths in this file.

At a screen width of 360 with 24 units of padding on each side, 312 units remain. Manrope fits the nine-digit example at 40. At 320, only 272 units remain. Use 32 for that example (243.6 units) at default text scale. For large accessibility text, allocate more space and reflow adjacent controls. Never truncate amounts. Verify on Android and iOS with 200% text, long negative amounts and decimal values. No device tests or product changes were made.

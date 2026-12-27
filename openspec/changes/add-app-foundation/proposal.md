# Proposal

## Why

Stage 1 of the PRD ("Catat uang") needs one app that several developers can build at the same time. This change makes the shared technical base first. Then each feature has the same rules for money, dates, texts, colours and data.

This change adds no product behaviour. For this reason it has no specs. The behaviour of stage 1 is in the change `add-money-records`.

## What Changes

- The configuration of `mobile`: Expo, TypeScript, ESLint, Prettier, Jest and Metro. One command, `npm run check`, runs all checks.
- Lint rules that keep the layers of `docs/architecture.md`, the location of effects and the rule about comments.
- The design tokens for light and dark, the text styles and the font.
- The Indonesian texts with typed keys, and the names of days and months.
- The calculations for money, local dates and periods, with the examples of the PRD.
- The encrypted database, the migration runner and the first tables.
- The test tools: the same SQL on a real SQLite database in memory, and a render helper.
- The start of the app, with one temporary screen that shows that the parts work together.
- A list of the shared parts of the user interface. A developer builds them (section 8 of `tasks.md`).

PRD codes that this base prepares: UANG-1, UANG-2, UANG-3, UANG-4, UANG-5, UANG-6, TGL-1, TGL-5, CAT-5, UMUM-4, UMUM-6, PRIV-1, AMAN-1, AKSES-2 and AKSES-3. The features prove the related behaviour in their own changes.

## Capabilities

### New Capabilities

None. This change has no behaviour that a user can see, and `.openspec.yaml` has `skip_specs: true`.

### Modified Capabilities

None.

## Impact

- Code: all of `mobile`, except the features.
- Dependencies: the packages in `mobile/package.json`. The app needs no service and no account. The test build uses the build service of Expo (owner decision 82).
- Data: a new SQLite file on the phone. No old data exists.

## Out of scope

| Part | Where |
|---|---|
| Wallets, records, transfers, corrections, categories, favorites and split records | Stage 1, change `add-money-records` |
| The default categories | Stage 1, change `add-money-records`, after the decision of the owner |
| Account, sync and the queue to the server | Stage 2 |
| A start day of the month that the user can change | Stage 3. The calculation is in this change |
| App lock with a PIN or a fingerprint (AMAN-3) | Stage 10, or before it in a change of its own |
| The app icon, the product name and the final package name | Before the first build for a store. The test build has the template icon and a temporary package name |

## Owner decisions for this change

| Decision | Result |
|---|---|
| 62 | When the app cannot open the data, it offers "Coba lagi" and "Mulai baru". "Mulai baru" asks first and starts with an empty file. The app keeps the old file |
| 82 | The build service of Expo makes the test build, on the free plan. A payment, an Apple account and a store are not permitted |

## Open questions for the owner

1. What is the name of the product? The first table of the PRD shows it as open. The configuration has the work name "Personal Finance" and a temporary package name for the test build. The final package name is necessary before the first build for a store.

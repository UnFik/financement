# Proof of the rules for budgets

Result on 29 December 2026: all checks passed, and each control failed as it must. The programs ran in Node on the shared Linux computer. They are models of the rules in `design.md`. They are not the code of the app, and no check ran on a phone.

## Versions

| Part | Version |
|---|---|
| Code of the app that the programs read | Commit `a7fabf9` |
| Node | 22.23.1, x64 |
| Go | 1.27.5 |

## Results of the rules

A control removes one rule. It must find failures, because a test that cannot fail proves nothing.

| Program | What it proves | Passed | Control |
|---|---|---|---|
| `moves.mjs` | The scenarios for limits and moves, and 2,000 random runs with three phones. The connection stops after 1 to 3 changes. 144,000 views have no half move | 396,609 of 396,609 | One half of a move counts: 8,378 failures. The base is not compared: 1 failure |
| `start-day.mjs` | The scenarios for the start day, and 5,000 random runs with 58,113 changes of the start day and 47,537 limits | 478,913 of 478,913 | A limit goes to the period with its first day: 5,094 failures |
| `shared-period.mjs` | A selection of the start day puts two limits in one period, and one of them has a move. 3,000 random runs, 3,863 moves that must wait | 25,202 of 25,202 | A move with a limit that is not shown counts: 2,416 failures |
| `refunds.mjs` | The scenarios for refunds, and 3,000 random runs with three phones, 2,465 marked refunds and 1,162 questions about a deleted expense | 90,133 of 90,133 | The order of the clock of the phone: 1 failure |
| `migration.mjs` | Migration 006 on the data of stage 1, of stage 2 and on an empty file, with a stop after each of its 23 statements | 538 of 538 | The last number of the history is not copied: 2 failures. No transaction: 2 failures |

The two controls with 1 failure use one fixed case and not the random runs.

These parts are the real code of the app: `resolveVersions`, `comparisonKey`, `periodAt`, `periodAfter`, `previewStartDay`, `refundLeft`, `migrations`, `runMigrations`, `receiveChanges` and the code that locks a change. The rest is a model.

## Results of the examples

| Program | What it proves | Passed |
|---|---|---|
| `check-examples.mjs` | A second program, which uses only `node:crypto`, opens and calculates all 16 changes of `../examples/format-2.json` again. Its control changes the format number, and it finds all 16 | 112 of 112 |
| `old-app.mjs` | The code of the app of stage 2 reads the five cases of `receive` | 5 of 5 |
| `server-check.go.txt` | The server of stage 2 accepts all 16 changes without a change of its code. Its control changes one byte, and the server test finds it | 16 of 16 |

## Not proved

- The code of stage 3. It does not exist, so tasks 3.1 to 4.7 need the same tests with the real code.
- `expo-sqlite` with SQLCipher on a phone with migration 006. The proof uses the SQLite of Node.
- The complete way of the format through HTTP, the database of the server, and an update of a stage 2 app with budget data (task 4.7).
- Times on a phone with many limits, moves and refunds.
- Random runs that mix a new start day, moves and versions of a limit in one run. `shared-period.mjs` mixes the first two only.

## Do the test again

```text
cd openspec/changes/add-budgets/budget-proof
node moves.mjs
node start-day.mjs
node shared-period.mjs
node refunds.mjs
node migration.mjs
node make-examples.mjs
node check-examples.mjs
node old-app.mjs
```

The complete set takes less than 20 seconds. `make-examples.mjs` writes the same bytes each time.

For the server, copy `server-check.go.txt` in a separate copy of the repository to `server/internal/locked/format2_test.go`. Then run it in `server`:

```text
FORMAT_2=<full path of format-2.json> go test ./internal/locked -run TestFormatTwo -v
```

# Design

## Context

Stages 1 and 2 keep all records in one encrypted SQLite file on each phone, and sync them through a server that cannot read them. Stage 3 adds limits, moves, the start day, refunds and warnings. `proposal.md` and `specs` give the behaviour. This document answers questions D-1 to D-9 and gives the reason for each choice that had more than one good option.

These facts limit the choices. They come from the code of commit `a7fabf9`:

- The format of the locked data has a closed list of types, and the envelope is frozen (decision 11 of `add-account-and-sync`). In this document, "stage 2, decision 11" is a decision of that change.
- Each change replaces one item. The app compares the open versions of one item, and shows the one that the server received first (stage 2, decision 8).
- A page of the server has at most 100 changes, and the app writes each page in one transaction. Two changes that a user made together can come in two pages.
- The server knows the order (`place`) of all changes. The phones know it only after they receive the changes.
- The app must not write a change that no user caused. Two phones could then make a question that no user caused.
- Migrations 001 to 005 do not change. `records.type`, `sync_outbox.type` and `change_log.entity` permit only the values of stages 1 and 2.
- No phone and no emulator was available. Each result has one of these marks:
  - **Measured**: a program in `budget-proof` ran on the shared Linux computer. It is a model of the rules, with real parts of the app. It is not a phone.
  - **Phone test**: not tested. A person must do it on an Android phone or the emulator.

**State on 29 December 2026.** First version, for the review of the Tech Lead Manager. The owner decisions 144 to 147 are in it. `budget-proof/README.md` has all results.

### Words in this document

| Word | Meaning |
|---|---|
| Typed limit | The amount that the user typed or copied. A copy uses this amount |
| Limit | The typed limit with the moves that count |
| Move | A part of one limit that covers the excess of another limit in the same period |
| Base | The state of the two limits that the user saw when the user confirmed a move |
| Counts | A move changes the two limits. A refund changes the balance and the budget |
| Mark | The app shows that something needs a decision of the user |
| Plan | The complete history of the start day |
| Tag | The number of one version of the plan. A limit has the tag of the plan in which it was made |
| Order of the server | The place of the **first** version of an item. An item that is not sent comes last, in the order of its `created_at` |

The amounts in the examples are in the smallest unit: Rp 2.500.000 is `250000000`.

## Goals / Non-Goals

**Goals:**

- All phones show the same amounts and the same marks from the same changes, in each order of arrival.
- No page of data shows a half move, also when the connection stops after each change.
- No limit, move, start day or refund goes away without a question.
- An app of stage 2 continues until the first budget data comes, and then stops without loss.
- Format 1, the server and migrations 001 to 005 do not change.

**Non-Goals:**

- A question that also explains a difference of the clocks of two phones.
- Limits in more than one currency, a limit for a year, or an automatic limit for each new period.
- A server that knows what a budget is.

## Decisions

### 1. Format 2 has only the five new types (D-1)

Format 2 has the same envelope as format 1: the same header, hash, chain, box and signature. The two bytes `format` are 2. The prefixes stay `financement/v1/…`, because they are the same for all format versions.

| Type | Number | Item |
|---|---|---|
| `limit` | 7 | The limit of one category in one period |
| `move` | 8 | One move between two limits |
| `start_day` | 9 | The plan. An account has one item |
| `refund` | 10 | One refund |
| `warning` | 11 | One threshold of one limit |

The number of a type belongs to its format. The checks of stage 2 change only here:

| No. | Check of the new app | Code |
|---|---|---|
| 13 | `format` is 1 or 2. A higher number stops the sync as before | `format_new` |
| 14 | Nothing comes after `removes`, in the two formats | `header_bad` |
| 17 | Types 1 to 6 are in format 1, and types 7 to 11 in format 2 | `content_bad` |

The server does not change. It reads the header only, and refuses only format 0. **Measured**: the code of the server accepted all 16 changes of the examples. The control changed one byte, and the server found it.

A result of this choice: the server sees that a change has format 2. It thus knows that an account uses budgets and how many budget changes it has. It cannot see which of the five types it is, because `item` is an HMAC and all examples have a box of the same size. The consent must not say that the server knows nothing about the use of budgets.

Not used:

- A new value `type` in format 1, because the app of stage 2 answers with `content_bad`. It refuses the change and continues. After the update, the change does not come back.
- The start day or a limit in the `values` of a category or wallet, because the app of stage 2 removes a field that it does not know when it sends the item again.
- Format 2 with new prefixes, because then the server must change too, and the guarantee stays the same.

### 2. The content of format 2 (D-1)

The plaintext is the same as in format 1: the length, the JSON and zero bytes, with 2,048 bytes as the smallest level. The fields `type`, `id`, `parents`, `seen`, `values` and `history` have the same meaning. `values` has exactly these fields. The app refuses a content with a wrong or missing field.

| Type | `values` |
|---|---|
| `limit` | `category_id`, `period_start`, `tag`, `made_in`, `amount`, `moves`, `without`, `created_at`, `updated_at`, `deleted_at` |
| `move` | `source_id`, `target_id`, `amount`, `bases`, `over`, `instead_of`, `turn`, `is_based_again`, `created_at`, `updated_at`, `deleted_at` |
| `start_day` | `changes` with `start_day`, `from` and `transition_start`; `steps` with `tag`, `start_day`, `next_from`, `next_to` and, only for two periods, `split`; `updated_at` |
| `refund` | `expense_id`, `category_id`, `amount`, `local_date`, `time_zone`, `created_at`, `updated_at`, `deleted_at`, `deleted_date` |
| `warning` | `limit_id`, `threshold`, `status`, `reason`, `created_at` |

Decisions 6 to 14 explain the fields. A permanent removal has `values: null` and occurs only for a refund. A warning has no `history`.

The part "The fixed examples" below has the bytes. The order of the work is: first the examples in the app and in Go (4.1), then the storage in the queue (4.2), then each type.

### 3. The old types stay in format 1 (D-2)

The new app writes `wallet`, `category`, `record`, `favorite`, `phone` and `note` in format 1. Only the five new types use format 2. One send and one page can have the two formats.

- An account without a limit, a start day and a refund sends exactly the bytes of stage 2. An app of stage 2 continues without an end.
- The function that locks a change takes the format from the type. Now it always writes `FORMAT`. When the app locks a change again after a new data key (`lockAgain`), the change keeps its format.
- The update itself puts nothing in the queue. **Measured**: after migration 006, the queue has the same rows as before.
- A wallet or a record gets no new field in this stage. A new field needs a new decision about the format.

Not used: format 2 for all types after the first limit, because an app of stage 2 then also keeps records that it can read now. It would make the stop larger and give nothing.

### 4. An app of stage 2 that gets the new data

This is the behaviour of the code that exists, not a plan:

| Step | What the app of stage 2 does | Code or test |
|---|---|---|
| 1 | Checks 1 to 12 pass, because the envelope is the same | `receive.ts`, `receiveChanges` |
| 2 | The format is above 1: `format_new`, before it opens the box | `receive.ts:238` |
| 3 | It keeps the complete change in `sync_problems` with the kind `newer`. The other changes of this page are stored as usual | `receivePages.ts:255` |
| 4 | The state is `update_needed`. After this page, it gets no page and sends nothing | `receivePages.ts:56` |
| 5 | The page "Sinkronisasi" asks for an update. Records, unsent changes and new records stay on the phone | `newerApp.test.ts` |
| 6 | After the update, the app reads the kept change first, then the next pages, and sends its own changes one time | `newerApp.test.ts` |

**Measured**: the real `receiveChanges` of stage 2 gave `accept` for the record and `format_new` for each of the 11 budget changes in the same page. A limit in format 1 gave `content_bad`. The three tests of `newerApp.test.ts` use the real server and a change of a higher format. They passed in the last complete run.

Not proved: a real app of stage 2 with a real limit. Task 4.7 does this. The old app of that test must be the last commit before task 4.1, and not a changed copy.

### 5. No notice before the first budget data (D-3)

The app does not ask or warn before it sends the first limit. HP B itself asks for the update, and no data is lost.

- The server does not know the version of a phone. HP A could only say that another phone perhaps needs an update. The user would read this also when all phones are new.
- The specs need the safe stop only.

A result: until its update, HP B has old amounts, and only HP B tells this. When the owner wants a notice later, one sentence in "Anggaran" is sufficient, and the format does not change.

Not used: the version of the app in the item `phone`, because this changes the content of format 1.

### 6. Two phones make the same item without contact (D-5)

A limit, a move, a warning and the start day have an id that the app calculates. Two offline phones thus make two versions of **one** item. The existing rules for versions then do the rest.

```text
id = UUID version 8 from the first 16 bytes of
     SHA-256( "financement/v2/<name>" ‖ zero byte ‖ text )
```

Byte 6 gets the version 8, and byte 8 gets the variant `10`. All other bits are from the hash.

| Name | Text | Same id when |
|---|---|---|
| `limit` | `category_id`, line feed, `period_start`, line feed, `tag` | The two phones have the same category, period and plan |
| `move` | The comparison text of `source_id`, `target_id`, `amount` and `bases` | The two users saw the same limits and moved the same amount |
| `warning` | `limit_id`, line feed, `80` or `100` | The same threshold of the same limit |
| `start-day` | Empty. The id is always `8f8fbdc2-e7d4-8b27-9bd2-af06990f3493` | Always |

- A refund has a random id. Two refunds of Rp 40.000 are two refunds, and the app must not join them.
- Equal values make no question. The comparison does not use `updated_at`, `created_at` and `made_in`. For the start day it uses only the selected day (decision 10). For a warning it uses nothing, so a warning never makes a question.
- These short comparisons decide only about a question. The check "is there something to send" compares all values. Without this difference, a change from 25 to 1 and back to 25 could stay unsent with a different plan.
- The server learns nothing from the fixed id, because the header has only the HMAC of the id with a key of the account.
- RFC 9562 keeps UUID version 8 for the own rules of an application. It fixes only the bits of the version and the variant. A version 4 id says that it is random, and this would not be true.

Not used:

- A random id and a unique key in the table, because the second limit then cannot be stored and one of the two gets lost, or one phone must rename an item of the other.
- One item for all limits of a period, because a change of "Makan & Minum" and a change of "Belanja Harian" then make a question.
- UUID version 5, because it needs SHA-1.

### 7. A limit and its deletion (ANG-12)

A limit has the typed amount, and not the calculated one.

- `moves` has the ids of the moves that the user already saw in the limit when the user typed the amount. The new amount contains them, so the app does not add them again. This gives "Type a limit after the move": Rp 3.000.000 and not Rp 3.180.000, and "Hiburan" still has Rp 820.000.
- `without` has the moves that this phone knew but that did not count at this time.
- A phone can get a limit before a move that is in its `moves`. The page still shows the old limit until the move is there. Both then change together.
- Two different amounts are two versions of one item. The first one that the server received stays, with a mark. A selection is a new change with the two versions as its parents.
- A copy writes one limit for each category, with the typed amount. Two phones that copy the same limits make equal values and no question.
- A limit of Rp 0 is possible only as the result of a move. The typed amount is always more than 0.

**"Hapus batas"** is a new version of the limit with `deleted_at`. The row stays and never gets a permanent removal, because the trash is for records only.

| Case | Result |
|---|---|
| The user deletes the limit of a category | Records, balances and other limits do not change. The history has the deletion |
| The deleted limit has a move that counted | The id of the move is in `moves` of the deleted version. The other limit keeps the moved amount: "Makan & Minum" stays Rp 2.680.000 |
| The user adds the limit again | A new version of the same item. The warnings of this item are still there, so the 80% warning does not come again |
| One phone deletes, one phone changes, in any order | The changed limit stays visible with a mark. The question is "keep or delete". The deletion is one new version |
| One phone deletes, one phone uses the limit in a move | The move counts, and the deletion waits with a mark (decision 8) |
| Two phones delete | Equal values, no question |

Not used: a real deletion of the row, because the other phone would add the limit again and nobody would see the difference. Not used: a new item for each "add again", because the warnings and the versions then have no connection.

### 8. A move is its own item and is calculated when the app reads (D-4)

A move is **one** change with the two limits, the amount and the base of each limit. The rows of the limits do not change. The app calculates the effect each time it reads a period. Thus a page can contain a complete move or no move, but not a half one.

`bases` has for each of the two limits: `typed`, `limit`, `moves` and `is_deleted`, as the user saw them.

**Which moves count.** The app takes the moves in the order of the server. For each move, it checks its two limits:

| State of one limit | Result for this limit |
|---|---|
| The move is in `moves` of the limit | It is already in the amount. Nothing to add |
| The state is equal to the base | It fits |
| The limit has a different typed amount or is deleted. No other move changed it, the limit does not know this move, each move in the base counts when the base has a calculated part, and the server received the shown version of the limit **later** than the move | It fits with the amount of the base. The typed amount or the deletion waits with a mark |
| The limit is in `over` of the move: the user selected the move against this amount | It fits with the amount of the base, without a mark |
| The limit or a move in the base is not on this phone yet | The move waits without a mark. More data must come |
| Each other case | It does not fit |

A move counts only when **both** limits fit. Otherwise it changes nothing and has a mark on the limit that does not fit. The total limit is thus the same before and after each move.

- "The server received first" decides between a move and a change of a limit, as for all other items. The scenario of the spec has the change of the source first: Rp 900.000 stays and the move waits. When the server receives the move first, the move counts and Rp 900.000 waits. The user gets the same question.
- Two moves for the same excess have the same base for the target. After the first one, the state is different from the base, so the second one does not count. This prevents Rp 2.860.000.
- Two equal moves have the same id and are one item.
- An expense is not in the base. The scenario with "! 102%" thus keeps the move and the expense.
- A move whose base has a move that does not count waits too.
- A base with a calculated part is a state that a phone saw. Its moves count before this move, thus the app can use it again when the source already had a move in this period (QA-25).
- Nothing of this is stored and nothing is sent. Each phone calculates the same result from the same changes.
- In the third row, the place is that of the version that the page shows, and not that of the first version of the limit. The place of the move is its first version, or the version with `is_based_again`.
- **After a repair or a restore of the server**, a change can get a new place (decision 17 of `add-account-and-sync`). The phone then calculates the result again, also when only the place changed. An amount can thus change one time after a restore: between two moves, and between a move and a change of the limit of its source. In the test, "Makan & Minum" is then Rp 2.680.000 and not Rp 2.500.000 when HP A connects first. The refund that counts can also be a different one. All phones show the same amounts and marks, and no change is lost. Tasks 4.3, 4.5 and 8.3 test this.

**Measured**: all scenarios of `budget-moves` for the storage and of the move in `budget-sync` have the amounts of the specs. In 2,000 random runs, three phones added, typed, deleted, moved and selected with stops after 1 to 3 changes. In 144,000 views, no total of the limits had a half move, and all phones were equal at the end. The control that lets one half count failed 8,378 times.

A known oddity: when a phone types a limit two times offline, and a move comes between the two versions on the server, the side that is shown can change one time before the user answers. The mark stays, and no amount is lost.

Not used:

- Two changes of limits with a common number. The page can stop between them. The app would then need to hide a limit that it already has, and a version of only one of the two could win a question.
- One item for the period. See decision 6.
- A random stamp for each state of a limit. Two phones that do the same work get different stamps and an unnecessary question.
- The calculated limit as a stored amount. A copy then does not know the typed amount, and a sync of one phone would write a new change on the other one.

### 9. One change answers a question about a move

A selection must apply to the complete move, also when the connection stops after the first change.

| Selection | The one change |
|---|---|
| The move | A new version of the move. `over` has the typed amounts and deletions that it wins against, with the `moves` of each limit. `instead_of` has the other moves that it replaces. `turn` is the highest known turn and 1 |
| The changed limit | The move gets `deleted_at` |
| Another move | A new version of that other move, with this move in `instead_of` |

- When the base is not possible now, because other moves came between, the selection takes the present state as the new base. `is_based_again` is then true, and the order uses the place of this version.
- Three or more moves can cover the same excess: they have the same target, and they wait because of the same counted move. Then there is one question. The selection puts all other moves of this question in `instead_of`. It is one change.
- One phone can make two moves of the same question, for example after a new expense. When two or more moves of the question count, the question also shows them together, as the state in use. This selection is a new version of the last of them, with the moves that do not count in `instead_of`. It is one change.
- The question shows the moves together only when they are the state in use. If the move of the other phone came first, the two moves of one phone are separate options, because no phone has their sum as its state now. The selection of one move replaces all others of the question, also a second move of the same phone. The user can make that move again.
- The text of the question counts the phones that made the changes, and not the choices.
- A move in `instead_of` does not count and has no mark. Thus "Hiburan" as the source gives Rp 2.680.000, Rp 1.200.000 and Rp 820.000.
- When two phones answer offline with different moves, a kept move is before a deleted one, then the higher `turn`, then the order of the server. The other one gets a mark while its `turn` is not lower than the `turn` of the winner. Thus the next selection ends the question. The result follows from the rule for two different selections of stage 2.
- The panel shows a move only when the two limits are on the phone.

**Measured**: 282 of 282 selections of a move in the random runs answered the question. The first version of these rules did not have `turn`, and some answers had no effect.

Not used: a new version of the limits as the answer, because an answer with two changes can stop between them. Not used: a deletion of the move that loses, because two different answers could delete both moves.

**Facts for the question pages.** No new data is stored. The time of an option is `deleted_at` or `updated_at` of its values. The phone is the phone of the shown version, or this phone for an edit that is not sent. A limit is new on the phones when the open versions have no version before them in common, and the phone knows all versions before them. The amount before is from the history of the versions. The app gives it only when all open versions have the same parent versions and the same amount before. An expense that is now smaller has an amount before and a phone only when the shown version made the amount smaller.

### 10. The start day is one item with its plan (D-6)

`changes` is the history that `domain/period.ts` already uses: the day, the first date of the new day and the start of the transition period. `steps` tells how each change moved the periods. A step has:

| Field | Meaning |
|---|---|
| `start_day` | The selected day |
| `next_from`, `next_to` | The first day of the next period before and after this change |
| `split` | Only when the current period becomes two periods: `first` and `second`, their first days |
| `tag` | The first 16 characters of SHA-256 of the JSON text of the last tag and this step, in small hexadecimal letters |

- A phone that never changed the start day has no item. It thus takes the day of the other phone without a question. The migration writes no row.
- All periods come from one version of the plan. The app never mixes `changes` of two versions. Until the selection, the version that the server received first gives all periods.
- The question compares the selected day only. The same day with a different date of the change makes no question, and the first version gives the periods.
- A selection writes the complete selected plan as a new version. A record keeps its `local_date`.
- The question shows the periods of each day from the plan before the change, which the history of that version keeps. The plan in use can already have one of the two changes.
- A plan has one step of about 120 bytes for each change of the user. A plan above the first level uses the next level of the box.

**Measured**: the scenarios with 25 and 28, the same day, back to day 1, a past day (26 December to day 25) and 5,000 random runs. Each day is in exactly one period, and a period before the current one did not change.

Not used: only the selected number, because old periods would then change. Not used: one item for each change of the day, because the open versions of two items could mix, and the spec forbids this.

### 11. Which period has a limit (D-6)

A limit keeps `period_start`, `tag` and `made_in` for its full life. `made_in` is the first day of the period that was current when the user typed it. The row does not change when the start day changes. The app calculates the period of the limit:

1. Find the step with the `tag` of the limit. An empty tag is before the first step.
2. For each later step: when the date is equal to `next_from`, it becomes `next_to`.
3. The limit is in the period that has this date.

When the plan does not have the tag, the limit came from a plan that lost a question or from the other side of a join. A limit with `period_start` later than `made_in` was prepared for the next period, and goes to the period after the one that has `made_in`. Each other limit goes to the period that has `period_start`.

| Case | Result |
|---|---|
| "Rumah" Rp 500.000 in 1 to 31 December, new day 25 | In 1 to 24 December |
| Prepared Rp 1.500.000 for January, new day 25 | In 25 December to 24 January |
| 26 December, new day 25: two periods | Each has the full typed limit. The first one keeps its moves |
| Two limits of one category come into one period | The first one of the server counts, with a mark. A selection deletes the other limit. It also writes the selected limit and its moves again, so that two different selections do not delete the two limits. Then each limit has a question to keep or to delete it, and the question about two limits waits for these answers. Each option gives the amount after the selection, thus with the moves that then count. Equal typed amounts make no question, unless a move uses a limit that is not shown (below) |

**The second one of two periods.** The app writes no new limits for it, because the specs forbid a limit that the user did not set, and because two phones would write them. The period takes the typed limits of the first one until it has an own row. When the user changes, deletes or moves such a limit, the app first writes the own row, with the id of the second period and the present tag. A deletion there is also an own row, so the limit does not come back. A warning uses the id that this row would have.

**Moves and a new start day.** The two limits of a move have the same `period_start` and `tag`, so they always go to the same period. A move counts only when its two limits are the shown ones of their categories. When one of them lost to a second limit in the same period, the move waits with a mark. When the user selects the limit that is not in the move, the app deletes the other limit and also the move. The move did not count before this, so a stop between the two changes shows no half move.

**Measured**: the last rule was missing in the first version of this design. A test with 3,863 such moves found it: without the rule, the total limit was wrong in 2,416 views. With the rule, all 25,202 checks passed. The control of the main rule, "a limit goes to the period with its first day", failed 5,094 times. It puts a prepared limit in the wrong period.

**One question for the categories of a waiting move.** A question for each category cannot show a correct amount when a move uses two limits that are not shown: the move counts only after the two answers, and the second answer changes the first amount. Thus the app asks one question for a group.

- **Group.** A present move that uses a limit that is not shown connects the category of its source and the category of its target. A group has the categories of one period that are connected in this way, directly or through other moves. It has no other category. A move that is deleted or replaced connects nothing.
- **Sides.** A side has one limit for each category of the group. The first side has the shown limits. Each other side has the limits of the connected moves. Moves that use the same limit, or different categories, are in one side. A category without a move in a side has its shown limit. A limit that is in no side gets its own side, with the shown limits of the other categories.
- **Options.** There is one option for each side. An option lists each category of the group with the amount after the selection. The app calculates this amount from the changes that the selection writes, with the same rules that show a period. The total of the group in an option is the total that the app then shows.
- **Selection.** The app deletes each other limit of the categories of the group and each move that uses such a limit. It writes the kept limits and their moves again, as for one category.
- **No other question.** The app asks no question about one category of a group. When one limit of these categories has a question to keep or to delete it, the group question waits.
- **More than two sides.** Two phones make two sides. Three phones can make three or more sides, one for each different set of limits, and the app shows all of them. The shown limits can come from different phones. The first side then has limits of two phones, and each limit keeps its own phone and time.
- **Equal options.** Two sides can have equal amounts when a move makes the hidden limits equal to the shown limits. The app shows the two options. Each one gives the same amounts.
- **A later question.** When two moves of one side cover the same excess, only one of them counts. The question of decision 9 about these moves comes after the selection, and its answer can change the amounts again. The option gives the amounts before that second answer.

**What a phone shows during a selection.** The phone that selects writes all changes in one transaction. It sends the limits before the moves (decision 16). Another phone can receive only a part of them. A move counts only when its two limits are shown, so no state has a half move.

| Selected side | A part of the changes is on the other phone |
|---|---|
| The shown limits | The shown amounts do not change. The move waits with a mark until its deletion arrives. When the limit of the move in one category is deleted first, the app can show the question about two limits of the other category |
| The limits of a move | A category can show the kept limit without the move, and another category the old limit. The move waits with a mark, and the group question can show again. The total of the group can be different from the two sides. The last deletion of a shown limit makes the move count |

**Two different selections offline.** Each limit then has a kept version and a deleted version. No limit is lost: the app asks for each such limit to keep it or to delete it (decision 7). After these answers, the group question or the question about two limits shows again, until one selection ends it.

Not used: a new `period_start` in each row after a change of the day, because this is a change for each limit that no user made, and two phones make different ones. Not used: a number of the period (1, 2, 3), because two phones with different plans count differently.

### 12. A warning is synced data (D-7)

`status` is `given` or `not_sent`. `reason` is null for `given`, and one of `same_record`, `limit_moved`, `limit_changed`, `limit_added` and `limit_copied` for `not_sent`. A row that is not there means "Menunggu". `domain/budgets/budgetWarning.ts` decides which row comes.

- The app writes the row in the same transaction as the record or the limit, before it shows the warning. After a stop, the app does not show it again. A stop directly after the write can thus lose the warning, but "Perlu ditindak" still shows the category.
- After each sync, the app calculates the thresholds again for the limits that changed. It does this only after the last page, so that a known warning of the other phone comes first. This gives "Only the sum passes the threshold". The phone keeps the use and the limit of each budget from before the sync in `settings`, until this calculation, also when the sync stops between two pages. A kept amount applies only to the same limit. A limit that is shown after the sync and was not kept, such as the limit of a new period, is a new budget. The phone removes the kept amounts when it leaves the sync.
- The two versions `given` and `not_sent` make no question. The first one of the server counts. For the user both mean: no more warning.
- A warning stays when its limit is deleted. It has no foreign key, because the limit of a second period perhaps has no row.
- An app that joins calculates nothing before the user selected and the first complete sync ended.

Not used: a calculated warning. The present amounts do not tell that the use was above 80% yesterday, or that a move and not an expense passed the threshold. Not used: a local list for each phone, because HP B then warns again.

### 13. A refund is a new type and a new table (D-8)

A refund has its expense, its amount, its date and, only for a split expense, the category of the part. The wallet, the currency and the category of a normal expense come from the expense. Thus a new category or wallet of the expense applies to the refund without a second change.

- `records` and `record_parts` do not change. A refund is not an expense with a negative amount. The old checks (`amount > 0`), the export and each old sum stay correct.
- "Keluar", the balance, the budget and the lists add the refunds that count. "Masuk" does not.
- When the user deletes an expense, its refunds get the same `deleted_at` and `deleted_date` in one transaction. A restore takes back only the refunds with this same time. A refund that the user deleted before stays in the trash.
- After 30 days, the app removes the refunds first and then the expense, each with a removal as in stage 2, decision 9.
- The app checks a local change with `domain/refunds/refundRules.ts` before it saves. The rules of decision 14 are only for changes that two phones made.
- `change_log` has the entity `refund` for the history. The history of a refund goes with the refund.

Not used:

- A new value in `records.type`. The table must be built again with all its foreign keys. Each query of stages 1 and 2 must exclude the new value, and one forgotten query makes the refund an expense.
- The refunds as a list in the expense, because two offline refunds are then two versions of one record. The app would ask although the two fit.

### 14. Refunds that are too much count by the order of the server (D-9)

For each expense, the app takes the refunds that are not deleted, in the order of the server. It keeps for each part how much can still come back. A refund counts when its complete amount fits. If not, it does not count, it has a mark, and the app takes the next one.

| Case | Result |
|---|---|
| Rp 100.000, refunds Rp 70.000 (first) and Rp 60.000 | Rp 70.000 counts. Rp 60.000 has a mark. "Tunai" Rp 470.000, "Hiburan" Rp 30.000 |
| Refunds of Rp 60.000 and Rp 40.000 | Both count, no question |
| Refund Rp 80.000, the expense is now Rp 50.000 | The refund does not count and has a mark |
| The part of the refund is gone, or the expense is split now and the refund has no part | The refund does not count and has a mark |
| The first refund is deleted or gets smaller | The app calculates again. The second one can count, and the mark goes away |

- The app asks one question for each expense. The answer is a normal change or deletion of a refund.
- The place of the **first** version is the order. Thus a later change of a refund does not put it behind the others.
- `refunds.is_counted` has the result for the queries. The app calculates it again in the same transaction as each write or page that touches the expense or a refund, and as each change of the place of a refund, for example after a repair or a restore of the server. It never sends it.

**A refund against the deletion of its expense.** The refund stays, and the expense is deleted. The app shows the two with a mark, and the refund counts. One question is for the two: "keep" restores the expense, and "delete" deletes the refunds. In all sums, an expense with a kept refund is present. The view `present_records` gives this rule one place. The app does not remove such an expense after 30 days while the question is open.

**The order of the send.** A refund that is deleted or gets smaller goes before the records. All other refunds go after the records. Thus a normal change of an expense and its refund makes no mark on the other phone in the time between. One case is left: the user changes a part and a refund together, and the connection stops between the two. The mark is there until the next page and then goes away. The amounts of the sums are then correct again.

**Measured**: all scenarios, and 3,000 random runs with three phones. All phones had the same balance and the same marks, and no phone had a new change after the sync. The control with the clock of the phone gave a different result.

Not used:

- A part of the refund counts. The user recorded Rp 60.000, and Rp 30.000 would be an amount that nobody typed.
- The newest refund wins, because the clock of a phone can be wrong.
- A change by the app that deletes the refund, because two phones would do it and it hides the problem.

### 15. Migration 006

`budget-proof/migration-006.sql` has the exact text for task 3.1. All five tables come in one migration, so a phone has all of them or none.

| Table | Contents |
|---|---|
| `limits` | The values of decision 7. `UNIQUE (category_id, period_start, tag)`, a foreign key to `categories`, `moves` and `without` as JSON |
| `limit_moves` | The values of decision 8, with two foreign keys to `limits`, and one index for each of them |
| `start_day` | At most one row, because its `id` must be the fixed id. `changes` and `steps` as JSON |
| `refunds` | The values of decision 13 and `is_counted`. A foreign key to `records` and one to `categories` |
| `budget_warnings` | The values of decision 12. `UNIQUE (limit_id, threshold)` |
| `present_records` (view) | The records that are not deleted, and the deleted ones with a kept refund |

Two tables of stage 2 are built again, because SQLite cannot change a `CHECK`:

- `sync_outbox` permits the five new types. All rows stay.
- `change_log` permits `limit`, `move`, `start_day` and `refund`. All rows keep their `id`, `entry_id` and `is_sent`. The three indexes come back.
- The last number of `change_log` in `sqlite_sequence` is copied too. Without it, a deleted last row lets SQLite use its number again, and two history rows could have the same number at different times.

`sync_sent`, `sync_versions` and `sync_inbox` have no closed list of types and do not change. `sync_problems.kind` and `sync_notices.kind` need no new value: the app calculates the marks of this stage.

**The data of stages 1 and 2 stays**, because no statement changes `wallets`, `categories`, `records`, `record_parts`, `favorites`, `settings`, `account` or another table of the sync. `runMigrations` already uses one transaction for each migration, checks the foreign keys and then writes the version. A stop gives the old file or the new one. An app of stage 2 on the new file stops with `database_newer`.

**Measured**: with the real `runMigrations`, on data of stage 1, on data of stage 2 (3 unsent changes and one record with two versions) and on an empty file, with a stop after each of the 23 statements. All rows, the last number, the indexes and the queue were the same. Without the transaction, or without the copy of the last number, the test failed. **Phone test**: the same on an installed `v0.1.0` and stage 2 app (10.1).

The view has all columns of `records`. A later migration that builds `records` again must delete the view first and make it again.

Not used: five migrations, because a stop between them leaves a file that no task tests. Not used: `limits.amount` with the moves in it. See decision 8.

### 16. The order in the queue and on arrival

| Order | Send and arrival |
|---|---|
| 1 | `phone`, `wallet`, `category`, `favorite` |
| 2 | `refund` that is deleted or smaller (send only) |
| 3 | `record` |
| 4 | `refund` |
| 5 | `start_day` |
| 6 | `limit` |
| 7 | `move` |
| 8 | `warning` |

- The order makes temporary states rare. It is not a guarantee, because an action can go into two pages. Decisions 8, 11 and 14 are correct in each state between.
- An item whose category, expense or limit is not on the phone waits in `sync_inbox`, as a record without its wallet does now.
- The app writes the row and the queue in one transaction (`saveHistory`). `warning` has no history, so it gets its own call.
- The number on "Sinkronisasi" counts the questions of decision 8, 11 and 14 too. One expense with refunds is one question. A move and the limit that waits are one question. A group of decision 11 is one question.
- "Belum terkirim" counts each limit, move, refund and start day. A warning is not in the number, because the user did not write it. It still stops "Semua sudah tersinkron" until it is sent.

### 17. A join

"Gabungkan" uses the same rules, without a special case:

- The ids are the same for the same built-in category, period and plan. The limit of the account is first and stays, and the limit of the phone waits as a second version. "Rumah" has only one version and is added.
- Own categories have random ids, so "Kopi kantor" and "Kopi kantor (2)" have different limits and no question.
- A start day on the two sides makes one question. The tags of the phone are not in the plan of the account, so decision 11 uses its rule for an unknown tag.
- The app puts the budget items in the queue only after the selection. "Batal" changes nothing on the two sides.

### 18. Folders and shared lists

| Folder or file | Contents |
|---|---|
| `mobile/src/data/budgets` | Repositories for limits, moves, the start day and warnings, and the read of one period |
| `mobile/src/domain/budgets` | The rules of decisions 8, 9 and 11 as pure functions, next to the files of section 2 |
| `mobile/src/domain/refunds` | The rule of decision 14 |
| `mobile/src/data/records` | Refunds, the view `present_records` in all sums |
| `mobile/src/data/sync`, `mobile/src/data/crypto` | The five types, format 2, the two orders of decision 16 |

These sums and lists use `deleted_at IS NULL` now and must use the view: the balance of a wallet, the totals of the month, the list and its totals, the default wallets, the number of days with a record, and the numbers before a join. A search for `deleted_at IS NULL` must find no other sum of records at the end of task 3.6.

## Where each scenario of `budget-sync` has its answer

| Scenario | Decisions | Proof now |
|---|---|---|
| All parts of the budget | 2, 6, 10, 14 | Rules in three programs. The complete story is task 9.1 |
| Offline records on two phones | 8 (an expense is not in a limit) | Sum of records, as in stage 2 |
| A repeated send | 1 (stage 2, decision 7) | Envelope does not change |
| Only the calculated amounts change | 8, 14 | `moves.mjs`, `refunds.mjs`: empty queue |
| Two different amounts | 7 | `moves.mjs` |
| Two new limits for one category | 6, 7 | `moves.mjs` |
| The same copy on two phones | 6, 7 | `moves.mjs` |
| Different limits | 6 | `moves.mjs` |
| A deletion against a change | 7 | `moves.mjs`, the two orders |
| The list of decisions | 16 | Tasks 4.3 and 7.1 |
| A part of the data arrives | 8 | `moves.mjs`, each stop |
| A move against a change of the source | 8, 9 | `moves.mjs`, the two orders |
| Two moves from different sources | 8, 9 | `moves.mjs` |
| The same move on two phones | 6 | `moves.mjs` |
| The source gets an expense on the other phone | 8 | `moves.mjs` for the move. The percentage is in `budgetUse.test.ts` |
| Two different days | 10 | `start-day.mjs` |
| The same day | 10 | `start-day.mjs` |
| Only one phone changed it | 10 | `start-day.mjs` |
| An offline limit of a period that changed | 11 | `start-day.mjs` |
| Two limits come into one period | 11 | `start-day.mjs`, `shared-period.mjs` |
| A known warning | 12 | Task 4.5 |
| Only the sum passes the threshold | 12 | Task 4.5 |
| A move on the other phone | 12 | Task 4.5 |
| Two refunds that are too much | 14 | `refunds.mjs` |
| Two refunds that fit | 14 | `refunds.mjs` |
| A refund against the deletion of the expense | 14 | `refunds.mjs`, the two orders |
| A smaller expense on the other phone | 14 | `refunds.mjs` |
| Limits on the two sides | 6, 17 | Same rule as two new limits. Task 4.6 |
| Different start days | 10, 17 | Same rule as two different days. Task 4.6 |
| Own categories with the same name | 6, 17 | Task 4.6 |
| Cancel | 17 | Task 4.6 |
| Only one phone has the new app | 3 | `old-app.mjs`, `migration.mjs` |
| The first limit | 4 | `old-app.mjs`, `newerApp.test.ts` |
| Records after the stop | 4 | `newerApp.test.ts`. A real limit is task 4.7 |
| Search the server | 1, 2 | `server-check.go.txt`. The search is task 8.2 |
| Airplane mode | 15, 16 | Tasks 3.2 to 3.7 and 10.2 |

The scenarios of `local-data-safety` are in decision 15.

## Tests

- The four programs of rules in `budget-proof` become Jest tests with the real functions and tables. The random runs, the three phones and the controls stay (tasks 3.4, 4.3 to 4.5).
- `examples/format-1.json` must give the same bytes as before. `examples/format-2.json` runs in the app and in Go (4.1).
- Migration 006 gets the test of `migration.mjs` with the real migration file (3.1).
- Tasks 4.3 to 4.5 also mix a new start day, moves and limits in one random run. The proof does not do this for all three.

### The fixed examples

`examples/format-2.json` has 16 changes, 5 sends and 5 cases. It uses the account, the keys, the phone list and the prefixes of `format-1.json`. The keys are public and only for tests. The code of the app wrote the file, and a second program with only `node:crypto` opened and calculated all of it again: 112 of 112 checks. A second run writes the same bytes.

The first limit is "Makan & Minum", Rp 2.500.000, December 2026:

```text
content (335 bytes of JSON)
  {"type":"limit","id":"5e44c22f-6c4f-8241-8a22-3e49f5ee508d","parents":[],"seen":[],
   "values":{"category_id":"5c65a6bf-8240-5934-879c-7ddb7f102258","period_start":"2026-12-01",
   "tag":"","made_in":"2026-12-01","amount":250000000,"moves":[],"without":[],
   "created_at":1798000000000,"updated_at":1798000000000,"deleted_at":null},"history":[]}
plaintext    0000014f ‖ JSON ‖ zero bytes, 2,048 bytes together
header       464e4348 0002 … 180 bytes. Bytes 4 and 5 are the format
item         46bcf0fe846e1e8ba5cda49dc046a6ca916b293b48e629cc9676e3feecf27730
box          4f2dbe136d39d100b2c17e39 (nonce) … 2,076 bytes
change hash  b39010d17d39b92dcd49cd2cd3ce298cde7b4baa404a2eb94b1e632a5bdd6019
```

In the file, the JSON has no line feeds and no added spaces.

| Change | Start of the hash | Stage 2 | Stage 3 |
|---|---|---|---|
| `record-format-1` | `3741e6fc` | `accept` | `accept` |
| `limit`, `limit-source` | `b39010d1`, `2b6bc5d2` | `format_new` | `accept` |
| `move`, `move-selected` | `718c2938`, `4cd33ead` | `format_new` | `accept` |
| `limit-after-move`, `limit-deleted` | `76602357`, `70d9297c` | `format_new` | `accept` |
| `start-day` | `de221f7b` | `format_new` | `accept` |
| `refund`, `refund-of-a-part` | `642803d5`, `15133e47` | `format_new` | `accept` |
| `warning-given`, `warning-not-sent` | `580c2a90`, `b3c77747` | `format_new` | `accept` |
| `limit-in-format-1` | `fb072200` | `content_bad` | `content_bad` |
| `record-in-format-2` | `c4b79080` | `format_new` | `content_bad` |
| `limit-in-format-3` | `ff9f76b4` | `format_new` | `format_new` |
| `format-2-with-a-tail` | `e51be44a` | `format_new` | `header_bad` |

The column "Stage 2" is measured. The column "Stage 3" is the rule for task 4.1. The examples show the bytes of one change. They have empty `parents`, so they are not an example of the rules for versions.

## Risks / Trade-offs

- [The rules for moves have many cases] → They are pure functions with a random test and controls. A case that no rule knows does not count and has a mark, so the total limit stays correct.
- [A read calculates moves and limits each time] → A period has some tens of rows. Phone test: the time of "Anggaran" with 50 limits and 100 moves.
- [`is_counted` can be wrong when a write forgets to calculate it] → One function writes records and refunds from the sync and from the user. A test calculates all rows again after each random step and compares them.
- [A sum forgets `present_records`] → Decision 18 has the list, and the balance test uses a deleted expense with a kept refund.
- [Two phones with different rules calculate different amounts] → A later change of the rules of decisions 8, 11 and 14 needs a new format number, although the bytes stay the same.
- [`place` has no signature] → As in stage 2, a server can change the order and thus the version before an answer. It cannot remove a question or change an amount.
- [The server sees the number of changes in format 2] → Decision 1. The consent must be correct about this.
- [A user with an old phone does not know why it stops] → The page of stage 2 asks for the update. Decision 5.
- [The proofs are a model] → Section 4 repeats them with the real code before the screens of section 7 start.

## Permissions that this design needs

| File | Reason |
|---|---|
| `docs/architecture.md` | New folder `data/budgets`, new tables, the view, and the periods (task 3.8) |
| `mobile/src/data/migrations` | Migration 006 |
| `mobile/src/domain/budgets`, `mobile/src/domain/refunds` | New files for decisions 8, 9, 11 and 14. The files of section 2 do not change |
| `server/internal/lockedtest` | The Backend Developer adds `format-2.json` to the examples (task 8.1). The code of the server does not change |

No new package and no new permission of Android is necessary.

## Points for the specs

All scenarios can be met. No two scenarios are in conflict. The Tech Lead Manager decided these points in the review of 29 December 2026. The specs, `proposal.md` and `tasks.md` have the result. "Anggaran" shows one line for each move (point 5), and the consent names the use of budgets (point 10):

1. **`proposal.md`, "Out of scope"** still has a limit that the user can take away as question Q-5. Q-5 is answered with yes. The row of Q-5 also says "None until the answer".
2. **A limit that the user did not set.** `budget-sync` forbids it, and `budget-period` gives the two periods of a past start day the same limits. This design reads the second one from the first and sends nothing (decision 11). Both texts are then true. One sentence in the spec would make this clear.
3. **The move first, then the change of the source.** The spec has a scenario only for the other order. This design lets the move count and asks about the changed limit (decision 8).
4. **Two different answers offline on two phones** for a move have no scenario. The higher turn wins, and the other one has a mark (decision 9).
5. **"One note"** in `budget-moves` does not tell what the page shows after two moves. This design keeps each move, so the screen can show one line for each. The designer must select.
6. **The date of a refund** can be before the date of its expense, when another phone changed the expense offline. No scenario has this. The refund counts, and the app does not ask.
7. **A move and two limits in one period.** The spec has no scenario. The move waits with a mark (decision 11).
8. **`tasks.md`**: section 2 names the Mobile Developer, but the Mobile Developer 2 did it. The table of folders gives `docs/architecture.md` to the Mobile Developer, and `mobile/src/data/database` to the Tech Lead Manager. Stage 3 needs only the first one.
9. **Task 4.7** must use the last commit before task 4.1 as the old app. "The last commit of stage 2" must have one exact commit number.
10. **Consent**: the text of 1.5 can say that the server cannot read the budgets. It cannot say that the server does not see that budgets are in use (decision 1).

## Open Questions

There is no open question. The Tech Lead Manager accepted decisions 1 to 18 on 29 December 2026.

## Answers to the questions of the proposal

| No. | Answer | Decision |
|---|---|---|
| D-1 | Format 2 with five new types and the same envelope | 1, 2, 4 |
| D-2 | Format 1 for the old types | 3 |
| D-3 | No notice | 5 |
| D-4 | A move is one item, and the app calculates its effect | 8, 9 |
| D-5 | The id comes from the category, the period and the plan | 6, 7 |
| D-6 | One item with the complete plan. A limit has the tag of its plan | 10, 11 |
| D-7 | Synced data that never makes a question | 12 |
| D-8 | A new type and a new table | 13, 15 |
| D-9 | The app calculates it from the order of the server | 14 |

## Sources

- RFC 9562, Universally Unique IDentifiers, version 8: https://www.rfc-editor.org/rfc/rfc9562
- SQLite, "Making Other Kinds Of Table Schema Changes" and `AUTOINCREMENT`: https://www.sqlite.org/lang_altertable.html and https://www.sqlite.org/autoinc.html
- `openspec/changes/add-account-and-sync/design.md`, decisions 6, 7, 8, 9, 11, 17 and 24

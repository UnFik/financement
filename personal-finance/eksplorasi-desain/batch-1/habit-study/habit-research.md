# Daily expense tracking | Design research

Decision proposal for PRD draft 3. This is desk research and a static concept. No local user tests or production tracking took place. All amounts are fictional.

## Evidence and limits

- [Epstein et al., 2015, A Lived Informatics Model of Personal Informatics, p. 8](https://depstein.net/assets/pubs/depstein_ubi15.pdf#page=8). The study includes financial tracking. People forget, find upkeep difficult, skip entries or suspend tracking. Only 12% of financial trackers in this sample reviewed data daily in the previous week. Review frequency is not entry frequency. Let people resume without clearing a backlog.
- [Lally et al., 2010](https://doi.org/10.1002/ejsp.674). Repetition in a stable context supported habit formation. One missed opportunity did not materially change it. The study concerned everyday health behaviours. Test the moment after payment as a cue. Do not punish gaps or count a no-spend day as failure.
- [Harkin et al., 2016](https://pubmed.ncbi.nlm.nih.gov/26479070/). Progress monitoring improved goal attainment on average across experiments. This does not prove that a given screen improves saving or retention. Test whether an updated total helps people check the entry.
- [W3C short critical paths](https://www.w3.org/WAI/WCAG2/supplemental/patterns/o5p02-short-paths/) and [GOV.UK question pages](https://design-system.service.gov.uk/patterns/question-pages/). Keep required steps short and optional input separate. These are design guidelines, not evidence of a universal word limit.

## Proposed screen decisions

1. Home shows the space, wallet balance, daily outflow, one urgent item if present, recent records and one entry action. Keep balance and budget separate. Show an empty state when no records exist. Do not infer zero spending from a missing record.
2. Entry shows amount, category, wallet and date. Show the transaction type and active space. A saved favorite fills the draft only (R-3.1). Let users change every field. Keep split, repeat and notes in details. Offer receipt capture as a separate action before manual input. Keep the server notice and review before save. The mock shows only the favorite expense path.
3. History groups records by date. Search and filter within the selected space. Keep the active filters visible. Update the subtotal to match the list. Tap a row to inspect or correct it even after the temporary confirmation disappears. Transfers do not count as expenses except fees (CAT-3/4). A correction updates all related totals (CAT-5). Keep shared funds separate (KEL-14).
4. Budget shows remaining amount or explicit excess, a time marker and an action. Bills show the next due date first. Put the calendar, earlier periods, cash flow and net worth charts in detail views. Pair charts with numbers. Preserve text labels for status and actions. See local REFERENSI-DESAIN.md for Rocket Money, Cashew and Monarch examples.
5. Do not add logging reminders (R-6 deferred), streak loss, forced return prompts or public rankings. Keep existing opt-in bill alerts separate. Allow a missed purchase to be recorded with its actual date.

## Validation plan

Compare the previous study and this flow in alternating order with first-time and returning users. Use fictional wallets. Ask each participant to identify today's outflow, record a saved coffee favorite, find it, correct the amount, and add yesterday's purchase after a gap. Include one shared wallet distractor. Ask what changed after each save.

- Expected arithmetic in IDR. Daily outflow 150,000 + 18,000 = 168,000. Personal balance 28,400,000 - 18,000 = 28,382,000. Correct coffee to 15,000 and expect 165,000 and 28,385,000. A purchase dated yesterday does not increase today's outflow.
- Record unassisted completions per attempt, median time to a correct save, wrong-space entries, duplicates and successful corrections. A faster entry with more wrong-wallet errors is not a win. Verify offline, large type and screen readers on devices.
- In a voluntary two-week follow-up, compare the share of reported purchase days with a matching entry and resumption at the next purchase after a missed day. Exclude no-purchase days. Ask why records were missed. Two weeks does not establish long-term habit formation.
- Use consented study observations and aggregate counts only. Do not collect actual amounts, wallet names, notes, receipt images or search queries. No analytics SDK or live events are proposed for this draft.

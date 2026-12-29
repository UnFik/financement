# Rules for this repository

These rules apply to each person and each agent that changes this repository.

## Sources

- Read `docs/README.md` first. It gives the location of the product documents and of the design.
- `PRD.md` gives the product rules. `KEPUTUSAN.md` gives the decisions of the owner. A newer decision replaces older PRD text.
- `design.md` and the design file give the colours, sizes, text styles and screens. Read the value. Do not guess it.
- If OpenSpec and a product document are different, stop and tell the Tech Lead Manager. Do not choose one.

## Order of work

1. Write an OpenSpec change in `openspec/changes/<name>/` before you change behaviour.
2. Get the review of the Tech Lead Manager before you write code.
3. Build only the behaviour that the specs give.
4. Set a task to done in `tasks.md` only after its test passes.
5. Continue with the next stage when QA accepts a stage. The owner examines the work one time, when the MVP is complete (decisions 123 and 124).
6. Archive a change only after the owner accepts the MVP.

## Code

- Write code, file names, errors, logs, tests, technical documents and commits in ASD-STE100 English.
- Put screen text only in `mobile/src/i18n`. Screen text is in Indonesian and speaks to the user as "kamu".
- Do not write comments in code. Directives that a tool reads are permitted, for example `eslint-disable-next-line` and `@ts-expect-error`.
- Do not use `useEffect` in a component. Put effects in `mobile/src/hooks`.
- Import with `@/`. Do not import with `../`.
- Obey the layers and the data rules in `docs/architecture.md`.

## Data safety

- Use sample data only. Do not put real money data, account numbers or credentials in code, tests, screenshots or reports.
- Do not write amounts, wallet names, record names or notes to logs or error reports (PRIV-1).
- Do not put secrets in the repository.

## Shared files

Get the permission of the Tech Lead Manager before you change one of these files:

- `package.json` and the lock file
- the app config, and the configs of TypeScript, ESLint, Prettier, Jest, Babel and Metro
- `mobile/src/theme`
- `mobile/src/data/database` and `mobile/src/data/migrations`
- `openspec/config.yaml`, `docs/architecture.md` and this file

## Checks

Run `npm run check` in `mobile` before each commit. It runs the type check, the lint and the tests. Commit only when all of them pass.

The tests of the sync start the real server, thus the check needs Go 1.27.5 in `PATH` (the version in `server/go.mod`).

## Git

- The author and the committer are always the git account of the owner.
- Do not add `Co-authored-by` or a different sign that an agent or an AI made the commit.
- Make one small commit for each task. Use `git add` only for your own paths.
- Write each commit message as `type(scope): summary` (Conventional Commits, decision 148). Use lowercase after the colon, the command form and no full stop. Do not add a body unless it is necessary.
  - Types: `feat`, `fix`, `perf`, `refactor`, `test`, `docs`, `build`, `chore`.
  - Scope: the part that changes, for example `budgets`, `refunds`, `sync`, `entry`, `server`, `openspec`, `repo`.
  - Example: `feat(budgets): save a move of a limit in one transaction`.
- Push to `develop` after each accepted part of an OpenSpec change (decision 148). Accepted means that all checks pass on a clean copy and that the Tech Lead Manager examined the part.
- Push to `main` on GitHub only after a stage passes the tests of Quality Assurance.
- Only the Tech Lead Manager pushes. The repository is public. Examine the commits for secrets and personal data before each push. Do not force a push.
- Do not change branches, the history or the files of a different person without permission.

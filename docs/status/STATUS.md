# Project status

Updated: 2026-11-29

## Current state

Astral Index is a Tauri 2 desktop app with a Vue webview, released as
[1.2.0](https://github.com/shra-ja/astral-index/releases/tag/v1.2.0) on 2026-11-13. Honkai: Star Rail
history import works end to end; Genshin Impact, with no import yet, shows only in development builds (decision 0026).

- **Retrieval, on request only:** the app finds the warp history link by
  searching the game's cache on Windows or from WSL, or in a cache file the user
  chooses, and checks it with HoYoverse. It then retrieves all six warp
  categories, either new rolls only (stopping at saved rolls) or the full
  history, with progress and Cancel. Nothing is saved until the user reviews it.
- **History files:** "Choose file…" reads a UIGF v4.0 to v4.2 file's Star Rail
  accounts and reviews the one chosen, counting banners (pool IDs) it would add.
- **Review and save:** the review shows the account, new, skipped and
  conflicting rolls per warp, and the period covered. Saving is one transaction;
  failures, cancellations and discards save nothing.
- **Saved history:** the History screen pages through each category's saved
  rolls, with tab counts, a summary strip (rolls, 5★ and 4★ counts with rates,
  stored period), each roll's 5★ pity coloured by soft pity, and rarity, item
  name and date-range filters, as a list, a grid of tiles or icons. It opens on
  the account imported last; with more than one saved account, its header
  switches between them. The Import screen shows the last import. Saved history
  is read from this device only. Themed tooltips name the collapsed sidebar's
  links and explain unavailable controls. The sidebar shows the Astral emblem
  beside the wordmark, or alone when collapsed; the app's icon is the emblem in
  its tile. About shows the app's details and its notices.
- **Storage:** one SQLite file in the app's local data folder, or beside the
  executable in portable mode. Accounts and servers are kept apart; repeated or
  overlapping imports add only new rolls, matched by their facts, and fill
  missing pool IDs. A history from an older release is upgraded in one
  transaction after a dated copy is kept beside it; one that can't be opens
  History Unavailable, which restores a backup.
- **Quality gates:** 100% per-file coverage for frontend, tooling and Rust unit
  tests, mutation probes for each gate, end-to-end tests against the mock debug
  binary's synthetic HoYoverse, and checks of the docs, icons, README logo and
  app version. On Windows, CI also runs the Rust unit tests and backup's, export's
  and restore's real-file tests, and smoke-tests the release executable (decision
  0029). A frozen 1.0.0 database shows each schema change keeps saved history.
- **Backup:** the app-wide Backup & Restore screen saves a checked snapshot of
  the whole history where the user chooses, never inside the data folder, and
  shows where history is stored. Restore checks a chosen backup as untrusted
  input, shows its accounts beside the current history's, and replaces the
  history with it, keeping the old one as a safety copy, itself restorable. A
  fresh profile restores a backup (1.0.0's included) with the same history,
  checked on Windows on 2026-10-26.
- **README:** the logo, badges, and screenshots of the mock's synthetic history,
  retaken with `npm run readme:screenshots`; the features as they are today and
  how to download and run the app.

## In progress

### Export screen (2026-11-29)

`feat/export-screen`: 0055's eleventh task, after its mockup was approved on the canvas. The sidebar's View group links to the Export screen at `/:game/export`, after Import. Its UIGF File card offers All accounts, with their count, or one account through the shared selector, which gains an All accounts option and takes a label from every screen, so History's reads "Account: UID …, Asia server" where it read "Switch account. Current: …"; one saved account shows alone. `useExport` reads the accounts, exports through `export_uigf` and says what was saved (`Saved <name>, with 2 accounts and 3,196 rolls.`), what was left out (each account without a time zone or with a repeated UID, and an account's rolls without a banner ID), or why it failed; a new choice clears the last outcome. Below the card, the screen says exports follow UIGF v4.2, with a button opening the standard through `open_uigf_standard`. With nothing saved it offers Import; Genshin Impact's export is coming soon and reads nothing. Two refactors on the way: History's empty state moves to the shared components, taking its icon and text, and `hasAdapter` replaces the views' own comparisons with Star Rail. Assumptions, not on the mockup: accounts that can't be read leave no selector and say so, while All accounts can still be exported; a repeated UID reads "…, as another account exported has the same UID, which UIGF readers refuse. Export it alone." From review: the choice holds while an export runs, so its outcome describes what was exported, and the selector is disabled meanwhile; reading the accounts again clears what the last read said; messages name accounts through one `writtenAccount`; and the selector's label is required rather than History's wording held as defaults. Red: each layer's tests failed first (the selector's 6, the client's 4, the messages' 4, `useExport`'s 8 against a stub, the components' 8 against placeholders, the sidebar's 5 and every app test without the route); green: they pass, and the end-to-end test exports through the mock and reads the file back as UIGF v4.2 with the account's 2,060 rolls, refuses the data folder and a missing folder, and opens the standard.

## Known limitations

- The UI is tested end to end only on Linux (WebKitGTK); Windows CI checks the
  native side, and the wide-window test stalled in 2 of 38 CI attempts after decision 0034, never locally, until it stopped resizing the window on 2026-10-30; the cause is unknown. Live retrieval last worked on Windows on 2026-10-29.
- Browsers may flag the unsigned executable until it is signed
  ([0053](../product/features/0053-code-signing.md)).
- No Genshin Impact adapter or banner catalogue yet, so banners show placeholders
  and pity has no guarantees or 50/50 outcomes. Pity colours use observed rather
  than published soft pity (decision 0020).
- The date fields use the webview's built-in picker, so they show dates in its
  locale's format (09/28/2026 under WebKitGTK), and WebKitGTK shows today in
  grey in an empty field.
- Server names other than Asia (`prod_official_asia`) and Europe
  (`prod_official_eur`) have not been seen in a real retrieval.

## Next

Next: [0055](../product/features/0055-uigf-export.md), UIGF export, finishing with the Windows check: export with the release executable, import the file into another UIGF tool, and import it back into a fresh profile.

## Keeping this file current

STATUS describes the project as it is now: what works, work in progress, known
limitations and the next concrete task. Keep everything above the History
index under 100 lines, which `npm run docs:check` enforces; the history keeps
the detail.

- **While working:** add a dated section under "In progress", such as
  `### Incremental retrieval (2026-10-03)`, with the outcome, the evidence
  (red/green runs and checks) and any limitations. Keep it short. At handoff,
  leave the section under "In progress"; it is archived after integration.
- **Once integrated:** fold the outcome into "Current state", "Known
  limitations" and "Next", mark the section "Integrated through PR #N", and
  archive it before or with the next piece of work.
- **Archiving:** move whole sections verbatim to
  `history/YYYY-MM-DD-<short-topic>.md`, named by the date of the work and a
  short topic, never a milestone. Append to that day's file if one exists,
  oldest first; otherwise create it with the same header as the others. Change
  only relative link paths. Add the file to the index below.
- **Archived text is never rewritten.** Correct an archived statement in STATUS
  or in the relevant living doc instead.

## History

Oldest first. Each file records what was done, how it was verified and what was
next at the time. Some also hold dated logs moved from TESTING and the HSR
research, under a "From" heading.

- [2026-09-17: shell test evidence](history/2026-09-17-shell-test-evidence.md):
  red/green evidence for the offline shell and its coverage gates.
- [2026-09-21: response parser and review](history/2026-09-21-response-parser-review.md):
  parser TDD, its review and the early plan for the acquisition flow.
- [2026-09-22: test layout](history/2026-09-22-test-layout.md).
- [2026-09-23: SQLite services and overlap measurements](history/2026-09-23-sqlite-services-and-overlap.md):
  storage tests, failure injection and the overlapping-import workload.
- [2026-09-25: shell and storage foundations](history/2026-09-25-shell-and-storage-foundations.md):
  the earlier status log, archived on that date: the offline shell, test and
  coverage gates, CI, the HSR API contract, response parsing and SQLite import
  services.
- [2026-09-25: review remediation](history/2026-09-25-review-remediation.md):
  parser and storage fixes from the milestone 2 review.
- [2026-09-26: cache and log discovery](history/2026-09-26-cache-and-log-discovery.md):
  cache extraction, unit-first backend coverage, player-log and current-user discovery.
- [2026-09-27: extraction commands and transport](history/2026-09-27-extraction-commands-and-transport.md):
  automatic extraction, desktop commands and controls, the cache version window,
  real-installation checks, request building, HTTPS transport and outcomes.
- [2026-09-28: acquisition client](history/2026-09-28-acquisition-client.md):
  auth-key validation, pagination, retries, cancellation, progress, account
  resolution, the review DTO, the session and the local database.
- [2026-09-29: import flow and Vue](history/2026-09-29-import-flow-and-vue.md):
  portable mode, retrieve, commit and discard commands and controls, the data
  folder name, pacing, the collaboration endpoint, the toolchain refresh and the
  move to Vue.
- [2026-09-30: Vue app structure](history/2026-09-30-vue-app-structure.md).
- [2026-10-01: linting and design](history/2026-10-01-linting-and-design.md):
  ESLint and Prettier, and the visual design review.
- [2026-10-02: app shell and mock binary](history/2026-10-02-app-shell-and-mock.md):
  the typeface, minimum window, app shell, import screens, mock debug binary,
  saved rarity counts and the stored history page command.
- [2026-10-03: History screen and refresh](history/2026-10-03-history-screen-and-refresh.md):
  category totals, the History screen, server names, icons, the last import line,
  progress counts and incremental retrieval.
- [2026-10-04: end-to-end verification](history/2026-10-04-end-to-end-verification.md):
  the mock's fresh webview profile, development zoom, and the end-to-end checks
  that closed milestone 7.
- [2026-10-04: probe failure snapshots](history/2026-10-04-probe-failure-snapshots.md):
  the frontend emit flake investigation, the probes' failure snapshots and the
  Markdown checks.
- [2026-10-05: Astral Index rebrand](history/2026-10-05-astral-index-rebrand.md):
  the project cleanup milestone, the rename from Roll Tracker, the reordering
  of milestones 9 to 12 and milestone 9's tasks.
- [2026-10-06: account switching](history/2026-10-06-account-switching.md):
  the History screen's account switcher, summary strip, and rarity, item name
  and date-range filters, the bounded, faster mutation probes, and the Pity
  column.
- [2026-10-07: banner catalogue plan](history/2026-10-07-banner-catalogue-plan.md):
  the standalone downloader and catalogue folder for banner metadata and art,
  history completeness as the user's responsibility, the styled tooltip, and the
  grid and icons layouts.
- [2026-10-09: Astral brand](history/2026-10-09-astral-brand.md): the sidebar
  lockup and decision 0023.
- [2026-10-10: application icon](history/2026-10-10-application-icon.md): the
  generated app icons, their check, the suite discovery probe's timeout,
  feature 0047's close, the size overlay and the review's small-window fix.
- [2026-10-11: History panel fit](history/2026-10-11-history-panel-fit.md): one
  scroll region, content width, sidebar, columns, toolbar, pager, figures.
- [2026-10-12: lockup gap and About](history/2026-10-12-lockup-gap.md).
- [2026-10-13: third-party notices](history/2026-10-13-third-party-notices.md):
  cargo-about and the bundle's report, the notices list, the feature toggles,
  the frontend test clock, the retrieval disclosure and the release checks.
- [2026-10-14: Windows CI](history/2026-10-14-windows-ci.md): the Windows job
  and the CI pipeline's parallel jobs.
- [2026-10-15: Windows smoke test](history/2026-10-15-windows-smoke-test.md):
  decision 0029, the release executable's smoke test, the first-release
  sign-off, the STATUS budget, 0052's Windows polish, the sidebar emblem and
  the version from tags, the release workflow, the launch background, the
  shared Windows build and the CI timeouts.
- [2026-10-16: README presentation](history/2026-10-16-readme-presentation.md):
  the logo, screenshots and README, the mock's year of history, the release
  docs housekeeping, the release notes without a heading, the migration
  fixture, the milestone 11 requirements and backups.
- [2026-10-17: restore breakdown](history/2026-10-17-restore-breakdown.md):
  0037's restore, migration recovery and verification steps.
- [2026-10-18: restore preview](history/2026-10-18-restore-preview.md):
  the shared action card, the hardened check, the Restore card and its
  confirmation.
- [2026-10-19: app-wide screen](history/2026-10-19-app-wide-screen.md):
  Backup & Restore at `/backup`, in the sidebar's Data group.
- [2026-10-20: restore, replacing](history/2026-10-20-restore-replacing.md):
  confirming a restore, its safety copy, the exit clean-up, the Windows
  flush fix and restoring a safety copy.
- [2026-10-21: data folder](history/2026-10-21-data-folder.md): one owner
  for the data folder, end-to-end failure snapshots and migration recovery's
  native part.
- [2026-10-22: not-upgraded support](history/2026-10-22-not-upgraded-support.md):
  the history status, restoring over a history that can't be upgraded, the
  mock's failing upgrade, the wide-window stall's diagnostics, the native
  cache file picker, CI's OS package cache, the History Unavailable screen,
  the shared status card and icon tile, CI tests that parse the workflows and
  the setup actions owning their jobs' environment and the release gated on
  the check workflow's run, the Rust cache key that did nothing, and pinned
  asdf plugins.
- [2026-10-25: native times](history/2026-10-25-native-times.md): backup and
  restore reading the local time natively, with no date or time from the webview.
- [2026-10-26: backup and restore verification](history/2026-10-26-backup-restore-verification.md):
  restoring into fresh profiles, 1.0.0's history as a backup, the Windows
  check that finished 0037, and the date popover floating clear of the rolls
  panel.
- [2026-10-27: shared Rust test helpers](history/2026-10-27-shared-rust-test-helpers.md):
  the Rust integration tests' shared temporary folders, synthetic page,
  test-only migration and helpers.
- [2026-10-28: release routing](history/2026-10-28-release-routing.md):
  AGENTS.md routing releases to DEVELOPMENT, and release notes' entries kept
  close to the generated ones.
- [2026-10-29: release 1.1.0](history/2026-10-29-release-1-1-0.md):
  1.1.0 released and checked on Windows, the wide-window stall's recurrence
  in CI, and the mock's trace of when each command arrives and answers
  natively.
- [2026-10-30: wide page by zoom](history/2026-10-30-wide-page-by-zoom.md):
  the wide-window test zoomed out instead of resizing, with the stall's cause
  shelved, and duplicates matched by their facts, with missing pool IDs
  filled.
- [2026-10-31: save speed](history/2026-10-31-save-speed.md): saved rolls
  serialized straight to text after #156 slowed the large history's save, and
  Star Rail's rule for the server a UID belongs to.
- [2026-11-02: UIGF reading](history/2026-11-02-uigf-reading.md): UIGF files'
  Star Rail accounts read as rolls, checked against UIGF's pinned schema.
- [2026-11-03: Windows first start](history/2026-11-03-windows-first-start.md):
  the Windows smoke test's cold first start given 90 s, with its time logged,
  the native commands that read a history file and preview its accounts, one
  bounded read for chosen files and numbered safety copy names.
- [2026-11-04: restore's regular-file check](history/2026-11-04-restore-regular-file.md):
  a backup chosen for restore opened as a regular file, so a named pipe is
  refused without waiting.
- [2026-11-05: shared filesystem test double](history/2026-11-05-shared-filesystem-double.md):
  the in-memory filesystem double moved to the crate's own test module.
- [2026-11-08: Import screen's file import](history/2026-11-08-import-screen-file.md):
  the Import screen reads a UIGF file and reviews one of its Star Rail accounts.
- [2026-11-13: history-file import on Windows](history/2026-11-13-windows-file-import.md):
  a real StarDB export imported on Windows, closing 0030, and release 1.2.0.
- [2026-11-24: export read](history/2026-11-24-export-read.md):
  storage reads the chosen accounts' histories in export order, the first
  task of 0055.
- [2026-11-25: UIGF writing, schema notices and validated export](history/2026-11-25-uigf-writing.md):
  `uigf::write` turns saved accounts into a UIGF v4.2 document, the
  third-party notices list UIGF's schema as a bundled data file, and
  `file_export` checks each export against that schema.
- [2026-11-26: export round trips and one history read](history/2026-11-26-export-round-trips.md):
  integration tests take exports back through file import, and storage's
  test-only `history` read is removed.
- [2026-11-27: end-to-end session cleanup, shared file writing, the shared opener and the export command](history/2026-11-27-session-cleanup.md):
  ending an end-to-end session stops everything the driver started, fixing
  the CSP probe's stall, backup's whole-file write moves into
  `replacing_file`, opening moves out of the About dialog into `opener`, and
  `export_uigf` saves a UIGF file where the user chooses.
- [2026-11-28: shared account selector](history/2026-11-28-account-selector.md):
  the History screen's account chip and switcher move to the shared components
  behind `AccountSelector`, sharing `AccountName`.

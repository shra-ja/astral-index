# 2026-11-28: shared account selector (archived 2026-11-28)

Archived from [current status](../STATUS.md). Statements and “Next” items
below describe their historical context, not current priorities.

### Shared account selector (2026-11-28)

Integrated through PR #179.

`refactor/account-selector`: 0055's tenth task, a refactor with no change in behaviour. The History screen's `AccountChip` and `AccountSwitcher` move from `components/history/` to `components/shared/` with their tests, and a new `AccountSelector` there holds the choice between them: the switcher while more than one account is saved, the chip otherwise, passing on the account chosen. The History screen shows it in its header in their place. From review: the chip and the switcher's button share `AccountName`, the UID and server they each copied, so the chip's server name no longer wraps, as the switcher's never did; and the selector's tests check what it shows rather than which props its parts get. Red: the selector's 3 tests failed against an empty placeholder, which showed neither, as did `AccountName`'s; green: they pass, and the full check passes.

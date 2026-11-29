// Typed client for the native commands. Failures carry categories only: request
// contexts, paths and native detail never reach the webview, apart from the data
// folder the About dialog shows.
import { Channel, invoke } from '@tauri-apps/api/core'

const nativeKinds = [
  'unsupported_host',
  'discovery_failed',
  'no_game_data',
  'no_cache',
  'no_request',
  'file_too_large',
  'invalid_file',
  'expired_key',
  'api_error',
  'rate_limited',
  'network',
  'rejected',
  'invalid_response',
  'internal',
  'cancelled',
  'no_context',
  'history_too_large',
  'mixed_accounts',
  'missing_server',
  'storage',
  'context_mismatch',
  'conflict',
  'stale_preview',
  'no_preview',
  'invalid_request',
  'open_failed',
  'backup_failed',
  'backup_in_data_folder',
  'history_damaged',
  'restore_refused',
  'restore_is_history',
  'restore_failed',
  'restore_changed',
  'import_under_way',
  'history_not_upgraded',
  'not_history_file',
  'unsupported_file',
  'nothing_to_export',
  'export_invalid',
  'export_failed',
  'export_in_data_folder',
] as const
/** Why a backup was refused for restoring. */
const refusals = [
  'too_large',
  'not_database',
  'other_app',
  'newer',
  'damaged',
  'unreadable',
] as const
export type Refusal = (typeof refusals)[number]
/** What an unsupported history file was found to be: a UIGF version outside v4.0 to
 * v4.2, UIGF before v4.0, or SRGF. */
export type Found =
  { format: 'uigf'; major: number; minor: number } | { format: 'legacy_uigf' } | { format: 'srgf' }
/** What an export did with one saved account: wrote its rolls with a banner (pool)
 * ID, leaving out those without, as UIGF requires one, or left it out for having no
 * known time zone, which UIGF requires, or for sharing its UID with another account
 * exported, which UIGF readers refuse. */
export type Exported =
  | { kind: 'rolls'; written: number; without_pool_id: number }
  | { kind: 'no_timezone' | 'repeated_uid' }
/** One saved account of an export, with what it did with it. */
export interface ExportedAccount {
  uid: string
  server: string
  outcome: Exported
}
/** The `gacha_type` codes of the six known categories. */
const categories = ['1', '2', '11', '12', '21', '22']

/** A native failure kind, or `unavailable` for anything unexpected. */
export type Kind = (typeof nativeKinds)[number] | 'unavailable'
/** The category and page being requested when retrieval failed. */
export interface Location {
  gacha_type: string
  page: number
}
/** The failures that carry what they are about: an API error the first nonzero code
 * HoYoverse returned; a refused restore why it was refused; a history that couldn't be
 * upgraded the name of the copy kept before it, or null when none could be; an
 * unsupported file what it was found to be; an export with nothing to export what it
 * did with each account. */
type Detailed =
  | 'api_error'
  | 'restore_refused'
  | 'history_not_upgraded'
  | 'unsupported_file'
  | 'nothing_to_export'
/** A failure that carries nothing but its kind. */
export type PlainKind = Exclude<Kind, Detailed>
/** A native failure; retrieval's may say which category and page were being requested. */
export type Failure = { location?: Location } & (
  | { kind: PlainKind }
  | { kind: 'api_error'; code: number }
  | { kind: 'restore_refused'; refusal: Refusal }
  | { kind: 'history_not_upgraded'; copy: string | null }
  | { kind: 'unsupported_file'; found: Found }
  | { kind: 'nothing_to_export'; accounts: readonly ExportedAccount[] }
)

/** Counts of new, already stored and conflicting rolls. */
export interface Counts {
  inserted: number
  duplicates: number
  conflicts: number
  /** Duplicates that give their banner (pool ID) to a saved roll without one. */
  pool_ids_added: number
}
/** What committing the retrieved history would change, from the native review. */
export interface Review {
  uid: string
  server: string
  timezone: number | null
  summary: Counts
  /** New rows of each highlighted rarity, counted per row, not per item. */
  new_five_star: number
  new_four_star: number
  categories: (Counts & { gacha_type: string })[]
  earliest: string
  latest: string
  conflicts: { id: string; gacha_type: string; time: string }[]
}
export type Retrieved = ({ kind: 'review' } & Review) | { kind: 'no_history' }
/**
 * Retrieval progress: the page about to be requested, with totals so far, a pending
 * retry, or a category a quick refresh ended at rolls already saved.
 */
export type Progress =
  | { kind: 'requesting'; gacha_type: string; page: number; pages: number; records: number }
  | { kind: 'retry_pending'; delay_ms: number }
  | { kind: 'up_to_date'; gacha_type: string }
/** A quick refresh that stops at saved rolls, or the full history (decision 0015). */
export type Mode = 'new' | 'full'

// Whoever watches for a history that can't be used, as any command may find it.
const unavailableWatchers = new Set<(copy: string | null) => void>()

/** Hear of every command that fails because the history couldn't be upgraded, with the
 * copy's name; returns a function that stops. */
export function watchHistoryUnavailable(watcher: (copy: string | null) => void): () => void {
  unavailableWatchers.add(watcher)
  return () => unavailableWatchers.delete(watcher)
}

// What an unsupported file was found to be, if the native side named it in a known
// shape; only the parts that shape names are kept.
function foundOf(code: unknown): Found | undefined {
  const { format, major, minor } = fieldsOf(code)
  if (format === 'legacy_uigf' || format === 'srgf') return { format }
  if (format === 'uigf' && Number.isSafeInteger(major) && Number.isSafeInteger(minor))
    return { format, major: major as number, minor: minor as number }
  return undefined
}

// The fields of `value`, or none when it isn't an object.
const fieldsOf = (value: unknown) =>
  (typeof value === 'object' && value !== null ? value : {}) as Record<string, unknown>
const isCount = (value: unknown) => Number.isSafeInteger(value) && (value as number) >= 0

// What an export did with an account, if the native side sent it in a known shape;
// only the parts that shape names are kept.
function exportedOf(outcome: unknown): Exported | undefined {
  const { kind, written, without_pool_id } = fieldsOf(outcome)
  if (kind === 'no_timezone' || kind === 'repeated_uid') return { kind }
  if (kind === 'rolls' && isCount(written) && isCount(without_pool_id))
    return { kind, written: written as number, without_pool_id: without_pool_id as number }
  return undefined
}

// The accounts an export left with nothing to export, if every one came in its known
// shape.
function exportedAccountsOf(code: unknown): ExportedAccount[] | undefined {
  if (!Array.isArray(code)) return undefined
  const accounts: ExportedAccount[] = []
  for (const account of code) {
    const { uid, server, outcome } = fieldsOf(account)
    const exported = exportedOf(outcome)
    if (typeof uid !== 'string' || typeof server !== 'string' || !exported) return undefined
    accounts.push({ uid, server, outcome: exported })
  }
  return accounts
}

// A known kind with what it carries, if the native side sent that in its known shape: a
// plain failure carries nothing, and each detailed one its own detail. Retrieval's
// failures, plain or an API error, keep where they happened.
function withDetail(
  kind: (typeof nativeKinds)[number],
  code: unknown,
  at: { location?: Location },
): Failure | undefined {
  switch (kind) {
    case 'api_error':
      return Number.isSafeInteger(code) ? { kind, code: code as number, ...at } : undefined
    case 'restore_refused': {
      const refusal = refusals.find((candidate) => candidate === code)
      return refusal && { kind, refusal }
    }
    case 'history_not_upgraded':
      return code === null || typeof code === 'string' ? { kind, copy: code } : undefined
    case 'unsupported_file': {
      const found = foundOf(code)
      return found && { kind, found }
    }
    case 'nothing_to_export': {
      const accounts = exportedAccountsOf(code)
      return accounts && { kind, accounts }
    }
    default:
      return code === undefined ? { kind, ...at } : undefined
  }
}

// Accept only the native shape, anything else being unavailable. A location is kept
// only when both its category and page are valid.
function parse(error: unknown): Failure {
  const { kind, code, gacha_type, page } = fieldsOf(error)
  const at =
    typeof gacha_type === 'string' &&
    categories.includes(gacha_type) &&
    Number.isSafeInteger(page) &&
    (page as number) > 0
      ? { location: { gacha_type, page: page as number } }
      : {}
  const known = nativeKinds.find((candidate) => candidate === kind)
  return (known && withDetail(known, code, at)) ?? { kind: 'unavailable' }
}

// A rejection as a failure, telling the watchers whenever it says the history can't
// be used.
function fail(error: unknown): Failure {
  const failure = parse(error)
  if (failure.kind === 'history_not_upgraded') {
    for (const watcher of unavailableWatchers) watcher(failure.copy)
  }
  return failure
}

async function run(call: () => Promise<unknown>): Promise<Failure | undefined> {
  try {
    await call()
    return undefined
  } catch (error) {
    return fail(error)
  }
}

/** Find the saved request on this device, then validate it with HoYoverse. */
export function extractAutomatically(): Promise<Failure | undefined> {
  return run(() => invoke('extract_automatically'))
}

/** Stop the running extraction or acquisition; the native side keeps no context. */
export function cancelAcquisition(): Promise<Failure | undefined> {
  return run(() => invoke('cancel_acquisition'))
}

/** Retrieve history from the validated context, reporting progress as it goes. */
export async function retrieveHistory(
  mode: Mode,
  onProgress: (progress: Progress) => void,
): Promise<{ retrieved: Retrieved } | { failure: Failure }> {
  try {
    return {
      retrieved: await invoke<Retrieved>('retrieve_history', {
        mode,
        onProgress: new Channel(onProgress),
      }),
    }
  } catch (error) {
    return { failure: fail(error) }
  }
}

/** Write the retrieved history to this device; the native side keeps no preview afterwards. */
export async function commitImport(): Promise<{ summary: Counts } | { failure: Failure }> {
  try {
    return { summary: await invoke<Counts>('commit_import') }
  } catch (error) {
    return { failure: fail(error) }
  }
}

/** Drop the retrieved history without writing anything. */
export function discardImport(): Promise<Failure | undefined> {
  return run(() => invoke('discard_import'))
}

/** The account whose history is shown: the one chosen, or the one an import last went into. */
export interface Account {
  uid: string
  server: string
  /** UTC offset in hours of the server times, when known. */
  timezone: number | null
}
/** A saved account of the game, with the rolls stored for it in every category. */
export interface SavedAccount extends Account {
  rolls: number
}
/** A saved roll; `number` counts from 1 at the category's oldest saved roll. */
export interface StoredRoll {
  number: number
  /** Rolls since the previous 5★ in the category, counting this one. */
  pity: number
  id: string
  name: string
  item_type: string
  rank_type: string
  time: string
}
/** The pity counts from which a category's 5★ is near soft pity, and in it. */
export interface SoftPity {
  near: number
  soft: number
}
/** A whole category's rarity counts and the server times of its oldest and newest rolls. */
export interface CategorySummary {
  five_star: number
  four_star: number
  first: string | null
  last: string | null
}
/** One page of a category, with every category's count; no account until an import. */
export interface StoredHistory {
  account: Account | null
  /** Rolls in the category altogether, for its tab and summary. */
  total: number
  /** Rolls in the category of the rarities shown, for paging. */
  matched: number
  /** The category's soft-pity thresholds; none when its soft pity isn't known. */
  soft_pity: SoftPity | null
  categories: { gacha_type: string; total: number }[]
  summary: CategorySummary
  rolls: StoredRoll[]
}

/** A roll's rarity, as HoYoverse names it. */
export type Rarity = '5' | '4' | '3'

/** Which rolls a history page shows; each one left out shows them all. */
export interface HistoryOptions {
  /** The account to read; otherwise the account imported into last. */
  account?: Account
  /** The rarities shown. */
  rarities?: Rarity[]
  /** Text the item names contain, ignoring case. */
  search?: string
  /** The first and last server days shown, as `YYYY-MM-DD`. */
  from?: string
  to?: string
}

/**
 * Read one page of saved history, newest first. Rolls keep their numbers in the
 * whole category. Reads this device only; never fetches.
 */
export async function historyPage(
  category: string,
  page: number,
  pageSize: number,
  { account, ...shown }: HistoryOptions = {},
): Promise<{ history: StoredHistory } | { failure: Failure }> {
  const named = account && { uid: account.uid, server: account.server }
  // Only the parts given are sent; with none, the native side shows everything.
  const filter = Object.values(shown).some((part) => part !== undefined) ? shown : undefined
  try {
    return {
      history: await invoke<StoredHistory>('history_page', {
        category,
        page,
        pageSize,
        account: named,
        filter,
      }),
    }
  } catch (error) {
    return { failure: fail(error) }
  }
}

/** The game's saved accounts, the one imported into last first. Reads this device only. */
export async function savedAccounts(): Promise<
  { accounts: SavedAccount[] } | { failure: Failure }
> {
  try {
    return { accounts: await invoke<SavedAccount[]>('saved_accounts') }
  } catch (error) {
    return { failure: fail(error) }
  }
}

/** The newest import's summary. `imported_at` is in Unix seconds by this device's clock. */
export interface LastImport {
  imported_at: number
  source: 'hoyoverse' | 'uigf'
  uid: string
  server: string
  inserted: number
}

/** Whether the saved history can be used: nothing when it can, else the failure any use
 * of it would get. Reads this device only. */
export function historyStatus(): Promise<Failure | undefined> {
  return run(() => invoke('history_status'))
}

/** Read the newest import's summary, or null before the first. Reads this device only. */
export async function lastImport(): Promise<{ last: LastImport | null } | { failure: Failure }> {
  try {
    return { last: await invoke<LastImport | null>('last_import') }
  } catch (error) {
    return { failure: fail(error) }
  }
}

// Open the native dialog for a file the native side then holds; only its name comes
// back, so the webview never reads the file (decision 0034).
async function choose(
  command: string,
): Promise<{ chosen: string } | { cancelled: true } | { failure: Failure }> {
  try {
    const result = await invoke<{ kind: 'chosen'; name: string } | { kind: 'cancelled' }>(command)
    return result.kind === 'cancelled' ? { cancelled: true } : { chosen: result.name }
  } catch (error) {
    return { failure: fail(error) }
  }
}

/** Choose the cache file in the native dialog; the native side holds it. */
export const chooseCacheFile = () => choose('choose_cache_file')

/** Read the chosen cache file natively, within its size bound, then validate its link. */
export function extractFromFile(): Promise<Failure | undefined> {
  return run(() => invoke('extract_from_file'))
}

/** Choose a UIGF history file in the native dialog; the native side holds it. */
export const chooseHistoryFile = () => choose('choose_history_file')

/** The fields a history file's record needs to be a roll, as UIGF names them. */
export type RollField =
  'id' | 'gacha_type' | 'gacha_id' | 'item_id' | 'time' | 'name' | 'item_type' | 'rank_type'
/** Other games' sections of a UIGF file, by its key. */
export type OtherGame = 'hk4e' | 'nap' | 'hk4e_ugc'
/** Why a history file's Star Rail account can't be imported, or the server it goes into
 * and how many rolls it holds. */
export type FileAccountStatus =
  | { kind: 'importable'; server: string; rolls: number }
  | {
      kind:
        | 'repeated'
        | 'invalid_timezone'
        | 'no_rolls'
        | 'no_server'
        | 'several_servers'
        | 'timezone_mismatch'
    }
  | {
      kind: 'records'
      /** Records lacking each field a roll needs, by field. */
      missing: Partial<Record<RollField, number>>
      /** Records with a field of the wrong type or value. */
      invalid: number
      /** Records of categories that the file's UIGF version doesn't have yet. */
      newer_categories: number
    }
/** Why a history file's account can't be imported. */
export type FileAccountProblem = Exclude<FileAccountStatus, { kind: 'importable' }>
/** One Star Rail account in a history file. */
export type FileAccount = { uid: string } & FileAccountStatus
/** A history file's Star Rail accounts, and what was left out of it. */
export interface FileContents {
  accounts: FileAccount[]
  /** Star Rail accounts whose UID isn't digits, which aren't listed. */
  malformed_uids: number
  /** Other games' sections, which aren't read. */
  other_games: OtherGame[]
}

/** Read the chosen history file natively, within its size bound, and list its Star Rail
 * accounts; the native side holds the importable ones for a preview. Never fetches. */
export async function readHistoryFile(): Promise<
  { contents: FileContents } | { failure: Failure }
> {
  try {
    return { contents: await invoke<FileContents>('read_history_file') }
  } catch (error) {
    return { failure: fail(error) }
  }
}

/** Preview one account of the file read last for saving or discarding, as retrieval's
 * review is; the file is then used up. Never fetches. */
export async function previewFileAccount(
  uid: string,
): Promise<{ review: Review } | { failure: Failure }> {
  try {
    return { review: await invoke<Review>('preview_file_account', { uid }) }
  } catch (error) {
    return { failure: fail(error) }
  }
}

/** What the About dialog shows: the app's version and where its history is kept. */
/** Which build this is (decision 0030): a release, a CI build of a commit, or a local build. */
export type Build = { kind: 'release' } | { kind: 'dev'; commit: string } | { kind: 'local' }

export interface AppInfo {
  /** The release version, or the last release's for a CI build; meaningless locally. */
  version: string
  build: Build
  /** The data folder in use, or none if the platform gave the app none. */
  folder: string | null
  /** The history file in that folder, joined natively. */
  file: string | null
  portable: boolean
}

/** Read the app's version and data folder. */
export async function appInfo(): Promise<{ info: AppInfo } | { failure: Failure }> {
  try {
    return { info: await invoke<AppInfo>('app_info') }
  } catch (error) {
    return { failure: fail(error) }
  }
}

/** Show the history file in the system's file manager; the native side picks the folder. */
export function revealDataFolder(): Promise<Failure | undefined> {
  return run(() => invoke('reveal_data_folder'))
}

/** Open the project's issues page in the default browser, which makes the request. */
export function openIssuesPage(): Promise<Failure | undefined> {
  return run(() => invoke('open_issues_page'))
}

/** Save a checked backup where the user chooses in the native dialog, which
 * suggests a name from the local date; the saved file's name comes back. */
export async function saveBackup(): Promise<
  { saved: string } | { cancelled: true } | { failure: Failure }
> {
  try {
    const result = await invoke<{ kind: 'saved'; name: string } | { kind: 'cancelled' }>(
      'save_backup',
    )
    return result.kind === 'saved' ? { saved: result.name } : { cancelled: true }
  } catch (error) {
    return { failure: fail(error) }
  }
}

/** What a history holds: its accounts with their roll totals, and its newest import. */
export interface HistoryContents {
  accounts: SavedAccount[]
  last_import: LastImport | null
}
/** A checked backup held for restoring: its file name, and what it and the current history
 * hold; the current history is null when it couldn't be upgraded, so can't be read. */
export interface CheckedBackup {
  name: string
  backup: HistoryContents
  current: HistoryContents | null
}

/** Choose a backup in the native dialog; the native side copies, checks and holds it.
 * Nothing of the history changes, and only the file's name comes back. */
export async function chooseRestore(): Promise<
  { checked: CheckedBackup } | { cancelled: true } | { failure: Failure }
> {
  try {
    const result = await invoke<({ kind: 'checked' } & CheckedBackup) | { kind: 'cancelled' }>(
      'choose_restore',
    )
    if (result.kind === 'cancelled') return { cancelled: true }
    const { name, backup, current } = result
    return { checked: { name, backup, current } }
  } catch (error) {
    return { failure: fail(error) }
  }
}

/** Drop the held copy of the backup; the history is unchanged. */
export function cancelRestore(): Promise<Failure | undefined> {
  return run(() => invoke('cancel_restore'))
}

/** Replace the history with the held backup, keeping it first in a safety copy named
 * from the local time; the copy's name comes back, or none when there was no history. */
export async function confirmRestore(): Promise<
  { safetyCopy: string | null } | { failure: Failure }
> {
  try {
    const result = await invoke<{ safety_copy: string | null }>('confirm_restore')
    return { safetyCopy: result.safety_copy }
  } catch (error) {
    return { failure: fail(error) }
  }
}

/** What an export saved: the file's name, its folder not sent back, and what it did
 * with each account. */
export interface ExportSaved {
  name: string
  accounts: readonly ExportedAccount[]
}

/** Export the saved Star Rail history as a UIGF file, of every account or the one
 * given, where the user chooses in the native dialog, which suggests a name from the
 * local date. One with nothing to export is refused before the dialog opens. Never
 * fetches. */
export async function exportUigf(
  account: { uid: string; server: string } | null,
): Promise<{ saved: ExportSaved } | { cancelled: true } | { failure: Failure }> {
  const named = account ? { uid: account.uid, server: account.server } : undefined
  try {
    const result = await invoke<({ kind: 'saved' } & ExportSaved) | { kind: 'cancelled' }>(
      'export_uigf',
      { account: named },
    )
    if (result.kind === 'cancelled') return { cancelled: true }
    return { saved: { name: result.name, accounts: result.accounts } }
  } catch (error) {
    return { failure: fail(error) }
  }
}

/** Open UIGF's standard in the default browser, which makes the request. */
export function openUigfStandard(): Promise<Failure | undefined> {
  return run(() => invoke('open_uigf_standard'))
}

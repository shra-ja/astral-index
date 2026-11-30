import { clearMocks, mockIPC } from '@tauri-apps/api/mocks'
import { afterEach, expect, test } from 'vitest'
import type { Channel } from '@tauri-apps/api/core'
import {
  appInfo,
  cancelAcquisition,
  commitImport,
  discardImport,
  extractAutomatically,
  chooseCacheFile,
  chooseHistoryFile,
  extractFromFile,
  previewFileAccount,
  readHistoryFile,
  historyPage,
  historyStatus,
  watchHistoryUnavailable,
  lastImport,
  openIssuesPage,
  retrieveHistory,
  revealDataFolder,
  saveBackup,
  savedAccounts,
  chooseRestore,
  cancelRestore,
  confirmRestore,
  exportUigf,
  openUigfStandard,
} from './commands'

// Tauri rejects a command with the native failure as plain data, not an Error.
function reject(failure: unknown): never {
  throw failure
}

afterEach(clearMocks)

test('automatic extraction resolves without detail on success', async () => {
  const calls: string[] = []
  mockIPC((cmd) => {
    calls.push(cmd)
  })
  expect(await extractAutomatically()).toBeUndefined()
  expect(calls).toEqual(['extract_automatically'])
})

test('known native kinds pass through and anything else becomes unavailable', async () => {
  for (const kind of [
    'unsupported_host',
    'discovery_failed',
    'no_game_data',
    'no_cache',
    'no_request',
    'expired_key',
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
    'backup_failed',
    'backup_in_data_folder',
    'history_damaged',
    'restore_is_history',
    'restore_failed',
    'restore_changed',
    'import_under_way',
    'not_history_file',
    'export_invalid',
    'export_failed',
    'export_in_data_folder',
  ]) {
    mockIPC(() => reject({ kind }))
    expect(await extractAutomatically()).toEqual({ kind })
  }
  mockIPC(() => reject({ kind: 'api_error', code: -100 }))
  expect(await extractAutomatically()).toEqual({ kind: 'api_error', code: -100 })
  // Only API errors carry a code, and it must be an integer.
  for (const unexpected of [
    'no_request',
    'extract_automatically not allowed',
    new Error('private detail'),
    undefined,
    null,
    { kind: 'something_new' },
    { kind: 'api_error' },
    { kind: 'api_error', code: '-100' },
    { kind: 'api_error', code: 1.5 },
    { kind: 'network', code: 1 },
    { kind: 'network', code: 'detail' },
    { kind: 'history_not_upgraded', code: 1 },
    { kind: 'restore_refused' },
    { kind: 'restore_refused', code: 'unknown_reason' },
    { kind: 'restore_refused', code: 1 },
    { kind: 'unsupported_file' },
    { kind: 'unsupported_file', code: 'uigf' },
    { kind: 'unsupported_file', code: { format: 'uigf', major: 5 } },
    { kind: 'unsupported_file', code: { format: 'uigf', major: 5, minor: '0' } },
    { kind: 'unsupported_file', code: { format: 'something_new' } },
    { kind: 'nothing_to_export' },
    { kind: 'nothing_to_export', code: {} },
    { kind: 'nothing_to_export', code: [null] },
    {
      kind: 'nothing_to_export',
      code: [{ uid: 100000001, server: 'prod_official_asia', outcome: { kind: 'no_timezone' } }],
    },
    {
      kind: 'nothing_to_export',
      code: [{ uid: '100000001', server: 8, outcome: { kind: 'no_timezone' } }],
    },
    { kind: 'nothing_to_export', code: [{ uid: '100000001', server: 'prod_official_asia' }] },
    {
      kind: 'nothing_to_export',
      code: [{ uid: '100000001', server: 'prod_official_asia', outcome: { kind: 'lost' } }],
    },
    {
      kind: 'nothing_to_export',
      code: [
        { uid: '100000001', server: 'prod_official_asia', outcome: { kind: 'rolls', written: 0 } },
      ],
    },
    {
      kind: 'nothing_to_export',
      code: [
        {
          uid: '100000001',
          server: 'prod_official_asia',
          outcome: { kind: 'rolls', written: 0, without_pool_id: -1 },
        },
      ],
    },
  ]) {
    mockIPC(() => reject(unexpected))
    expect(await extractAutomatically()).toEqual({ kind: 'unavailable' })
  }
})

test('choosing a cache file asks the native side, which sends back only its name', async () => {
  let received: unknown
  mockIPC((cmd, payload) => {
    received = [cmd, payload]
    return { kind: 'chosen', name: 'data_2' }
  })
  expect(await chooseCacheFile()).toEqual({ chosen: 'data_2' })
  expect(received).toEqual(['choose_cache_file', {}])
  mockIPC(() => ({ kind: 'cancelled' }))
  expect(await chooseCacheFile()).toEqual({ cancelled: true })
  mockIPC(() => reject({ kind: 'invalid_file' }))
  expect(await chooseCacheFile()).toEqual({ failure: { kind: 'invalid_file' } })
})

test('file extraction sends nothing: the native side reads the file it holds', async () => {
  let received: unknown
  mockIPC((cmd, payload) => {
    received = [cmd, payload]
  })
  expect(await extractFromFile()).toBeUndefined()
  expect(received).toEqual(['extract_from_file', {}])
  mockIPC(() => reject({ kind: 'file_too_large' }))
  expect(await extractFromFile()).toEqual({ kind: 'file_too_large' })
})

test('an unsupported history file says what it was found to be', async () => {
  for (const found of [
    { format: 'uigf', major: 5, minor: 0 },
    { format: 'legacy_uigf' },
    { format: 'srgf' },
  ]) {
    mockIPC(() => reject({ kind: 'unsupported_file', code: found }))
    expect(await readHistoryFile()).toEqual({ failure: { kind: 'unsupported_file', found } })
  }
  // Only what the native side names is kept.
  mockIPC(() => reject({ kind: 'unsupported_file', code: { format: 'srgf', path: '/private' } }))
  expect(await readHistoryFile()).toEqual({
    failure: { kind: 'unsupported_file', found: { format: 'srgf' } },
  })
})

test('choosing a history file asks the native side, which sends back only its name', async () => {
  let received: unknown
  mockIPC((cmd, payload) => {
    received = [cmd, payload]
    return { kind: 'chosen', name: 'export.json' }
  })
  expect(await chooseHistoryFile()).toEqual({ chosen: 'export.json' })
  expect(received).toEqual(['choose_history_file', {}])
  mockIPC(() => ({ kind: 'cancelled' }))
  expect(await chooseHistoryFile()).toEqual({ cancelled: true })
  mockIPC(() => reject({ kind: 'invalid_file' }))
  expect(await chooseHistoryFile()).toEqual({ failure: { kind: 'invalid_file' } })
})

test('reading the history file sends nothing and lists its Star Rail accounts', async () => {
  const contents = {
    accounts: [
      { uid: '800000001', kind: 'importable', server: 'prod_official_asia', rolls: 2 },
      { uid: '800000002', kind: 'records', missing: { name: 2 }, invalid: 1, newer_categories: 0 },
    ],
    malformed_uids: 1,
    other_games: ['hk4e'],
  }
  let received: unknown
  mockIPC((cmd, payload) => {
    received = [cmd, payload]
    return contents
  })
  expect(await readHistoryFile()).toEqual({ contents })
  expect(received).toEqual(['read_history_file', {}])
  mockIPC(() => reject({ kind: 'not_history_file' }))
  expect(await readHistoryFile()).toEqual({ failure: { kind: 'not_history_file' } })
})

test('previewing a file account sends its UID and returns the review', async () => {
  const review = { uid: '800000001', server: 'prod_official_asia' }
  let received: unknown
  mockIPC((cmd, payload) => {
    received = [cmd, payload]
    return review
  })
  expect(await previewFileAccount('800000001')).toEqual({ review })
  expect(received).toEqual(['preview_file_account', { uid: '800000001' }])
  mockIPC(() => reject({ kind: 'invalid_request' }))
  expect(await previewFileAccount('800000001')).toEqual({ failure: { kind: 'invalid_request' } })
})

test('cancelling asks the native side to stop and reports only unexpected failures', async () => {
  const calls: string[] = []
  mockIPC((cmd) => {
    calls.push(cmd)
  })
  expect(await cancelAcquisition()).toBeUndefined()
  expect(calls).toEqual(['cancel_acquisition'])
  mockIPC(() => reject('cancel_acquisition not allowed'))
  expect(await cancelAcquisition()).toEqual({ kind: 'unavailable' })
})

test('retrieval streams progress, then returns the review or no history', async () => {
  const events: unknown[] = []
  const requesting = { kind: 'requesting', gacha_type: '1', page: 1, pages: 0, records: 0 }
  const upToDate = { kind: 'up_to_date', gacha_type: '1' }
  let command = ''
  let mode: unknown
  mockIPC((cmd, args) => {
    command = cmd
    mode = (args as { mode: unknown }).mode
    ;(args as { onProgress: Channel<unknown> }).onProgress.onmessage(requesting)
    ;(args as { onProgress: Channel<unknown> }).onProgress.onmessage(upToDate)
    return { kind: 'no_history' }
  })
  expect(await retrieveHistory('new', (event) => events.push(event))).toEqual({
    retrieved: { kind: 'no_history' },
  })
  expect(command).toBe('retrieve_history')
  expect(mode).toBe('new')
  expect(events).toEqual([requesting, upToDate])
  const review = { kind: 'review', uid: '100000001', server: 'synthetic-server' }
  mockIPC((_, args) => (args as { mode: string }).mode === 'full' && review)
  expect(await retrieveHistory('full', () => undefined)).toEqual({ retrieved: review })
})

test('retrieval failures keep only a valid category and page', async () => {
  mockIPC(() => reject({ kind: 'expired_key', gacha_type: '2', page: 1 }))
  expect(await retrieveHistory('full', () => undefined)).toEqual({
    failure: { kind: 'expired_key', location: { gacha_type: '2', page: 1 } },
  })
  // An API error keeps its code and where retrieval stopped.
  mockIPC(() => reject({ kind: 'api_error', code: -100, gacha_type: '2', page: 3 }))
  expect(await retrieveHistory('full', () => undefined)).toEqual({
    failure: { kind: 'api_error', code: -100, location: { gacha_type: '2', page: 3 } },
  })
  for (const location of [
    {},
    { gacha_type: '99', page: 1 },
    { gacha_type: '2', page: 0 },
    { gacha_type: '2', page: 1.5 },
  ]) {
    mockIPC(() => reject({ kind: 'network', ...location }))
    expect(await retrieveHistory('full', () => undefined)).toEqual({ failure: { kind: 'network' } })
  }
})

test('committing returns what was added, and failures stay safe categories', async () => {
  const summary = { inserted: 2, duplicates: 5, conflicts: 0, pool_ids_added: 1 }
  const calls: string[] = []
  mockIPC((cmd) => {
    calls.push(cmd)
    return summary
  })
  expect(await commitImport()).toEqual({ summary })
  expect(calls).toEqual(['commit_import'])
  mockIPC(() => reject({ kind: 'stale_preview' }))
  expect(await commitImport()).toEqual({ failure: { kind: 'stale_preview' } })
})

test('discarding asks the native side to drop the preview', async () => {
  const calls: string[] = []
  mockIPC((cmd) => {
    calls.push(cmd)
  })
  expect(await discardImport()).toBeUndefined()
  expect(calls).toEqual(['discard_import'])
})

test('a history page is read by category, page and size, and never fetches', async () => {
  const history = {
    account: { uid: '100000001', server: 'synthetic-server', timezone: 8 },
    total: 1,
    categories: [{ gacha_type: '11', total: 1 }],
    rolls: [
      {
        number: 1,
        id: '1000',
        name: 'Synthetic item',
        item_type: 'Character',
        rank_type: '5',
        time: '2026-09-28 21:14:03',
      },
    ],
  }
  const calls: [string, unknown][] = []
  mockIPC((cmd, args) => {
    calls.push([cmd, args])
    return history
  })
  expect(await historyPage('11', 2, 50)).toEqual({ history })
  expect(calls).toEqual([['history_page', { category: '11', page: 2, pageSize: 50 }]])
  mockIPC(() => reject({ kind: 'invalid_request' }))
  expect(await historyPage('99', 1, 20)).toEqual({ failure: { kind: 'invalid_request' } })
})

test('a history page names the chosen account by UID and server only', async () => {
  const calls: unknown[] = []
  mockIPC((_cmd, args) => {
    calls.push(args)
    return { account: null, total: 0, categories: [], rolls: [] }
  })
  const account = { uid: '100000003', server: 'synthetic-server', timezone: 8, rolls: 2 }
  await historyPage('11', 1, 20, { account })
  expect(calls).toEqual([
    {
      category: '11',
      page: 1,
      pageSize: 20,
      account: { uid: '100000003', server: 'synthetic-server' },
    },
  ])
})

test('a history page names the rarities shown when some are hidden', async () => {
  const calls: unknown[] = []
  mockIPC((_cmd, args) => {
    calls.push(args)
    return { account: null, total: 0, matched: 0, categories: [], rolls: [] }
  })
  await historyPage('11', 1, 20, { rarities: ['5', '4'] })
  expect(calls).toEqual([
    { category: '11', page: 1, pageSize: 20, filter: { rarities: ['5', '4'] } },
  ])
})

test('a history page sends an item search as typed', async () => {
  const calls: unknown[] = []
  mockIPC((_cmd, args) => {
    calls.push(args)
    return { account: null, total: 0, matched: 0, categories: [], rolls: [] }
  })
  await historyPage('11', 1, 20, { search: 'Кафка' })
  expect(calls).toEqual([{ category: '11', page: 1, pageSize: 20, filter: { search: 'Кафка' } }])
})

test('a history page sends the days chosen as one filter with the rest', async () => {
  const calls: unknown[] = []
  mockIPC((_cmd, args) => {
    calls.push(args)
    return { account: null, total: 0, matched: 0, categories: [], rolls: [] }
  })
  await historyPage('11', 1, 20, { from: '2026-09-30', to: '2026-10-06', rarities: ['5'] })
  expect(calls).toEqual([
    {
      category: '11',
      page: 1,
      pageSize: 20,
      filter: { rarities: ['5'], from: '2026-09-30', to: '2026-10-06' },
    },
  ])
})

test('saved accounts are read from this device', async () => {
  const accounts = [
    { uid: '100000003', server: 'synthetic-server', timezone: null, rolls: 2 },
    { uid: '100000002', server: 'synthetic-server', timezone: 8, rolls: 1284 },
  ]
  const calls: string[] = []
  mockIPC((cmd) => {
    calls.push(cmd)
    return accounts
  })
  expect(await savedAccounts()).toEqual({ accounts })
  expect(calls).toEqual(['saved_accounts'])
  mockIPC(() => reject({ kind: 'storage' }))
  expect(await savedAccounts()).toEqual({ failure: { kind: 'storage' } })
})

test('the last import is read from this device, and is null before the first', async () => {
  const last = {
    imported_at: 1790000000,
    source: 'hoyoverse',
    uid: '100000001',
    server: 'synthetic-server',
    inserted: 96,
  }
  const calls: string[] = []
  mockIPC((cmd) => {
    calls.push(cmd)
    return last
  })
  expect(await lastImport()).toEqual({ last })
  expect(calls).toEqual(['last_import'])
  mockIPC(() => null)
  expect(await lastImport()).toEqual({ last: null })
  mockIPC(() => reject({ kind: 'storage' }))
  expect(await lastImport()).toEqual({ failure: { kind: 'storage' } })
})

test('the About details are read from the native side', async () => {
  const info = {
    version: '1.2.0',
    build: { kind: 'release' as const },
    folder: '/local/astral-index',
    portable: false,
  }
  const calls: string[] = []
  mockIPC((cmd) => {
    calls.push(cmd)
    return info
  })
  expect(await appInfo()).toEqual({ info })
  expect(calls).toEqual(['app_info'])
  mockIPC(() => reject('app_info not allowed'))
  expect(await appInfo()).toEqual({ failure: { kind: 'unavailable' } })
})

test('the data folder and issues page open with no arguments, failing by kind alone', async () => {
  const calls: [string, unknown][] = []
  mockIPC((cmd, args) => {
    calls.push([cmd, args])
  })
  expect(await revealDataFolder()).toBeUndefined()
  expect(await openIssuesPage()).toBeUndefined()
  expect(calls).toEqual([
    ['reveal_data_folder', {}],
    ['open_issues_page', {}],
  ])
  mockIPC(() => reject({ kind: 'open_failed' }))
  expect(await revealDataFolder()).toEqual({ kind: 'open_failed' })
  expect(await openIssuesPage()).toEqual({ kind: 'open_failed' })
})

test('a backup sends nothing, and gets back the file’s name or a cancellation', async () => {
  const calls: [string, unknown][] = []
  mockIPC((cmd, args) => {
    calls.push([cmd, args])
    return { kind: 'saved', name: 'Astral-Index-backup-2026-10-16.sqlite' }
  })
  expect(await saveBackup()).toEqual({
    saved: 'Astral-Index-backup-2026-10-16.sqlite',
  })
  expect(calls).toEqual([['save_backup', {}]])
  mockIPC(() => ({ kind: 'cancelled' }))
  expect(await saveBackup()).toEqual({ cancelled: true })
  mockIPC(() => reject({ kind: 'backup_failed' }))
  expect(await saveBackup()).toEqual({ failure: { kind: 'backup_failed' } })
})

test('a refused restore says why, with one of the known reasons', async () => {
  for (const refusal of [
    'too_large',
    'not_database',
    'other_app',
    'newer',
    'damaged',
    'unreadable',
  ]) {
    mockIPC(() => reject({ kind: 'restore_refused', code: refusal }))
    expect(await chooseRestore()).toEqual({ failure: { kind: 'restore_refused', refusal } })
  }
})

test('choosing a backup to restore returns its name and both histories, or a cancel', async () => {
  const contents = (rolls: number) => ({
    accounts: [{ uid: '100000002', server: 'prod_official_asia', timezone: 8, rolls }],
    last_import: null,
  })
  const calls: string[] = []
  mockIPC((cmd) => {
    calls.push(cmd)
    return {
      kind: 'checked',
      name: 'Astral-Index-backup-2026-10-16.sqlite',
      backup: contents(15),
      current: contents(4),
    }
  })
  expect(await chooseRestore()).toEqual({
    checked: {
      name: 'Astral-Index-backup-2026-10-16.sqlite',
      backup: contents(15),
      current: contents(4),
    },
  })
  expect(calls).toEqual(['choose_restore'])
  mockIPC(() => ({ kind: 'cancelled' }))
  expect(await chooseRestore()).toEqual({ cancelled: true })
  mockIPC(() => reject({ kind: 'restore_failed' }))
  expect(await chooseRestore()).toEqual({ failure: { kind: 'restore_failed' } })
  // Cancelling the restore drops the held copy.
  calls.length = 0
  mockIPC((cmd) => {
    calls.push(cmd)
  })
  expect(await cancelRestore()).toBeUndefined()
  expect(calls).toEqual(['cancel_restore'])
})

test('confirming a restore sends nothing and names the safety copy, if any', async () => {
  const calls: unknown[] = []
  mockIPC((cmd, args) => {
    calls.push([cmd, args])
    return { safety_copy: 'history-before-restore-20261020-143000.sqlite' }
  })
  expect(await confirmRestore()).toEqual({
    safetyCopy: 'history-before-restore-20261020-143000.sqlite',
  })
  expect(calls).toEqual([['confirm_restore', {}]])
  // An empty history keeps no safety copy.
  mockIPC(() => ({ safety_copy: null }))
  expect(await confirmRestore()).toEqual({ safetyCopy: null })
  mockIPC(() => reject({ kind: 'restore_changed' }))
  expect(await confirmRestore()).toEqual({
    failure: { kind: 'restore_changed' },
  })
})

test('the history status is nothing when it can be used, or the failure a use would get', async () => {
  mockIPC((cmd) => {
    if (cmd !== 'history_status') throw new Error(cmd)
  })
  expect(await historyStatus()).toBeUndefined()
  mockIPC(() => reject({ kind: 'history_not_upgraded', code: 'history-v2-20261021-143000.sqlite' }))
  expect(await historyStatus()).toEqual({
    kind: 'history_not_upgraded',
    copy: 'history-v2-20261021-143000.sqlite',
  })
  // No copy could be kept; any other code shape is unexpected.
  mockIPC(() => reject({ kind: 'history_not_upgraded', code: null }))
  expect(await historyStatus()).toEqual({ kind: 'history_not_upgraded', copy: null })
  for (const code of [7, undefined, { name: 'x' }]) {
    mockIPC(() => reject({ kind: 'history_not_upgraded', code }))
    expect(await historyStatus()).toEqual({ kind: 'unavailable' })
  }
})

test('any command that finds the history unusable tells whoever watches for it', async () => {
  const seen: (string | null)[] = []
  const stop = watchHistoryUnavailable((copy) => seen.push(copy))
  mockIPC(() => reject({ kind: 'history_not_upgraded', code: 'history-v2-20261021-143000.sqlite' }))
  expect(await lastImport()).toEqual({
    failure: { kind: 'history_not_upgraded', copy: 'history-v2-20261021-143000.sqlite' },
  })
  // Other failures, and failures after it stops watching, tell nothing.
  mockIPC(() => reject({ kind: 'storage' }))
  await lastImport()
  stop()
  mockIPC(() => reject({ kind: 'history_not_upgraded', code: null }))
  await lastImport()
  expect(seen).toEqual(['history-v2-20261021-143000.sqlite'])
})

test('an export sends the account chosen, or none for All accounts, and gets back the file’s name and what it did with each account', async () => {
  const calls: [string, unknown][] = []
  const accounts = [
    {
      uid: '100000001',
      server: 'prod_official_asia',
      outcome: { kind: 'rolls', written: 2030, without_pool_id: 38 },
    },
    { uid: '100000002', server: 'prod_official_usa', outcome: { kind: 'no_timezone' } },
  ]
  mockIPC((cmd, args) => {
    calls.push([cmd, args])
    return { kind: 'saved', name: 'Astral-Index-UIGF-2026-11-28.json', accounts }
  })
  expect(await exportUigf(null)).toEqual({
    saved: { name: 'Astral-Index-UIGF-2026-11-28.json', accounts },
  })
  const chosen = { uid: '100000001', server: 'prod_official_asia', timezone: 8, rolls: 2030 }
  await exportUigf(chosen)
  expect(calls).toEqual([
    ['export_uigf', {}],
    ['export_uigf', { account: { uid: '100000001', server: 'prod_official_asia' } }],
  ])
  mockIPC(() => ({ kind: 'cancelled' }))
  expect(await exportUigf(null)).toEqual({ cancelled: true })
  mockIPC(() => reject({ kind: 'export_failed' }))
  expect(await exportUigf(null)).toEqual({ failure: { kind: 'export_failed' } })
})

test('an export with nothing to export says what it did with each account', async () => {
  const accounts = [
    {
      uid: '100000001',
      server: 'prod_official_asia',
      outcome: { kind: 'rolls', written: 0, without_pool_id: 12 },
    },
    { uid: '100000002', server: 'prod_official_usa', outcome: { kind: 'no_timezone' } },
    { uid: '100000003', server: 'prod_official_eur', outcome: { kind: 'repeated_uid' } },
  ]
  mockIPC(() => reject({ kind: 'nothing_to_export', code: accounts }))
  expect(await exportUigf(null)).toEqual({ failure: { kind: 'nothing_to_export', accounts } })
  // Only the parts each account's known shape names are kept.
  mockIPC(() =>
    reject({
      kind: 'nothing_to_export',
      code: [{ ...accounts[1], path: '/private', outcome: { kind: 'no_timezone', detail: 1 } }],
    }),
  )
  expect(await exportUigf(null)).toEqual({
    failure: { kind: 'nothing_to_export', accounts: [accounts[1]] },
  })
})

test('the standard opens with no arguments, failing by kind alone', async () => {
  const calls: [string, unknown][] = []
  mockIPC((cmd, args) => {
    calls.push([cmd, args])
  })
  expect(await openUigfStandard()).toBeUndefined()
  expect(calls).toEqual([['open_uigf_standard', {}]])
  mockIPC(() => reject({ kind: 'open_failed' }))
  expect(await openUigfStandard()).toEqual({ kind: 'open_failed' })
})

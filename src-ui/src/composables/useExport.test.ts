import { beforeEach, expect, test, vi } from 'vitest'
import { exportUigf, openUigfStandard, savedAccounts, type ExportSaved } from '../commands'
import { useExport } from './useExport'

vi.mock('../commands')
beforeEach(() => {
  vi.resetAllMocks()
})

const NAME = 'Astral-Index-UIGF-2026-11-28.json'
const asia = { uid: '800000117', server: 'prod_official_asia', timezone: 8, rolls: 2030 }
const europe = { uid: '800000245', server: 'prod_official_eur', timezone: 1, rolls: 1204 }
const saved: ExportSaved = {
  name: NAME,
  accounts: [
    {
      uid: asia.uid,
      server: asia.server,
      outcome: { kind: 'rolls', written: 1992, without_pool_id: 38 },
    },
    {
      uid: europe.uid,
      server: europe.server,
      outcome: { kind: 'rolls', written: 1204, without_pool_id: 0 },
    },
  ],
}

async function loaded(accounts = [asia, europe]) {
  vi.mocked(savedAccounts).mockResolvedValue({ accounts })
  const flow = useExport()
  await flow.load()
  return flow
}

test('the saved accounts are read, and nothing shows until they are', async () => {
  let finish!: (value: { accounts: (typeof asia)[] }) => void
  vi.mocked(savedAccounts).mockReturnValue(new Promise((resolve) => (finish = resolve)))
  const flow = useExport()
  expect(flow.reading.value).toBe(false)
  const loading = flow.load()
  expect(flow.reading.value).toBe(true)
  expect(flow.empty.value).toBe(false)
  finish({ accounts: [asia, europe] })
  await loading
  expect(flow.reading.value).toBe(false)
  expect(flow.empty.value).toBe(false)
  expect(flow.accounts.value).toEqual([asia, europe])
  // All accounts is chosen at first.
  expect(flow.chosen.value).toBeNull()
})

test('with no saved account the screen is empty', async () => {
  const flow = await loaded([])
  expect(flow.empty.value).toBe(true)
  expect(flow.reading.value).toBe(false)
})

test('accounts that couldn’t be read say so, and All accounts can still be exported', async () => {
  vi.mocked(savedAccounts).mockResolvedValue({ failure: { kind: 'storage' } })
  const flow = useExport()
  await flow.load()
  expect(flow.reading.value).toBe(false)
  expect(flow.empty.value).toBe(false)
  expect(flow.accounts.value).toBeNull()
  expect(flow.outcome.value).toEqual({
    kind: 'failed',
    message: 'Your saved history couldn’t be read. Try again.',
  })
  vi.mocked(exportUigf).mockResolvedValue({ saved })
  await flow.exportFile()
  expect(exportUigf).toHaveBeenCalledWith(null)
  expect(flow.outcome.value?.kind).toBe('saved')
})

test('exporting asks once at a time, then names the file, what it wrote and what it left out', async () => {
  const flow = await loaded()
  let finish!: (value: { saved: ExportSaved }) => void
  vi.mocked(exportUigf).mockReturnValue(new Promise((resolve) => (finish = resolve)))
  const exporting = flow.exportFile()
  expect(flow.exporting.value).toBe(true)
  void flow.exportFile()
  expect(exportUigf).toHaveBeenCalledTimes(1)
  expect(exportUigf).toHaveBeenCalledWith(null)
  finish({ saved })
  await exporting
  expect(flow.exporting.value).toBe(false)
  expect(flow.outcome.value).toEqual({
    kind: 'saved',
    name: NAME,
    summary: '2 accounts and 3,196 rolls',
    leftOut: ['38 rolls of UID 800000117 (Asia), saved without a banner ID.'],
  })
})

test('the account chosen is exported, and choosing again clears the last outcome', async () => {
  const flow = await loaded()
  vi.mocked(exportUigf).mockResolvedValue({ failure: { kind: 'export_failed' } })
  await flow.exportFile()
  expect(flow.outcome.value).toEqual({
    kind: 'failed',
    message: 'The file couldn’t be saved there. Choose another folder and try again.',
  })
  flow.choose(europe)
  expect(flow.chosen.value).toEqual({ uid: europe.uid, server: europe.server })
  expect(flow.outcome.value).toBeNull()
  await flow.exportFile()
  expect(exportUigf).toHaveBeenLastCalledWith({ uid: europe.uid, server: europe.server })
  flow.chooseAll()
  expect(flow.chosen.value).toBeNull()
  expect(flow.outcome.value).toBeNull()
})

test('cancelling the dialog leaves nothing to report', async () => {
  const flow = await loaded()
  vi.mocked(exportUigf).mockResolvedValue({ saved })
  await flow.exportFile()
  vi.mocked(exportUigf).mockResolvedValue({ cancelled: true })
  await flow.exportFile()
  expect(flow.outcome.value).toBeNull()
})

test('an export with nothing to export says what it left out', async () => {
  const flow = await loaded()
  vi.mocked(exportUigf).mockResolvedValue({
    failure: {
      kind: 'nothing_to_export',
      accounts: [{ uid: asia.uid, server: asia.server, outcome: { kind: 'no_timezone' } }],
    },
  })
  await flow.exportFile()
  expect(flow.outcome.value).toEqual({
    kind: 'nothing',
    leftOut: ['UID 800000117 (Asia), as its time zone isn’t known, and UIGF requires one.'],
  })
})

test('the standard opens on request, saying when it couldn’t, until the next try', async () => {
  const flow = await loaded()
  vi.mocked(openUigfStandard).mockResolvedValue({ kind: 'open_failed' })
  await flow.openStandard()
  expect(flow.standardFailure.value).toBe(
    'The standard couldn’t be opened. Its address is uigf.org/en/standards/uigf.html.',
  )
  vi.mocked(openUigfStandard).mockResolvedValue(undefined)
  await flow.openStandard()
  expect(openUigfStandard).toHaveBeenCalledTimes(2)
  expect(flow.standardFailure.value).toBeNull()
})

test('reading the accounts again clears what the last read or export said', async () => {
  vi.mocked(savedAccounts).mockResolvedValue({ failure: { kind: 'storage' } })
  const flow = useExport()
  await flow.load()
  expect(flow.outcome.value?.kind).toBe('failed')
  vi.mocked(savedAccounts).mockResolvedValue({ accounts: [asia, europe] })
  await flow.load()
  expect(flow.outcome.value).toBeNull()
  expect(flow.accounts.value).toEqual([asia, europe])
})

test('the choice holds while an export runs, so its outcome describes what was exported', async () => {
  const flow = await loaded()
  let finish!: (value: { saved: ExportSaved }) => void
  vi.mocked(exportUigf).mockReturnValue(new Promise((resolve) => (finish = resolve)))
  const exporting = flow.exportFile()
  flow.choose(europe)
  expect(flow.chosen.value).toBeNull()
  flow.chooseAll()
  finish({ saved })
  await exporting
  expect(flow.chosen.value).toBeNull()
  expect(flow.outcome.value?.kind).toBe('saved')
})

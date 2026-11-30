// Exporting the saved Star Rail history as a UIGF file: the saved accounts to choose
// from, All accounts at first, then the native side builds the export, asks where to
// save it and writes it, saying what it wrote and left out. Nothing is fetched;
// UIGF's standard opens in the browser only on request.
import { computed, readonly, shallowRef } from 'vue'
import { exportUigf, openUigfStandard, savedAccounts, type SavedAccount } from '../commands'
import { exportedSummary, exportFailure, exportLeftOut, standardOpeningFailure } from '../messages'

/** How the last export went: saved, with what it wrote and left out; refused, with
 * nothing to export; or failed. */
export type ExportOutcome =
  | { kind: 'saved'; name: string; summary: string; leftOut: readonly string[] }
  | { kind: 'nothing'; leftOut: readonly string[] }
  | { kind: 'failed'; message: string }

export function useExport() {
  // The saved accounts: null until read, or when they couldn't be.
  const accounts = shallowRef<SavedAccount[] | null>(null)
  const reading = shallowRef(false)
  // The account to export, or null for All accounts.
  const chosen = shallowRef<{ uid: string; server: string } | null>(null)
  const exporting = shallowRef(false)
  const outcome = shallowRef<ExportOutcome | null>(null)
  const standardFailure = shallowRef<string | null>(null)

  /** Read the saved accounts, as on opening the screen. One that fails says so, and
   * All accounts can still be exported, which reads the history again. */
  async function load() {
    reading.value = true
    outcome.value = null
    const result = await savedAccounts()
    reading.value = false
    if ('accounts' in result) accounts.value = result.accounts
    else outcome.value = { kind: 'failed', message: exportFailure(result.failure) }
  }

  // Another choice makes the last outcome, about the one before, out of date. The
  // choice holds while an export runs, as its outcome describes that choice.
  function choose(account: SavedAccount) {
    if (exporting.value) return
    chosen.value = { uid: account.uid, server: account.server }
    outcome.value = null
  }
  function chooseAll() {
    if (exporting.value) return
    chosen.value = null
    outcome.value = null
  }

  async function exportFile() {
    if (exporting.value) return
    exporting.value = true
    outcome.value = null
    const result = await exportUigf(chosen.value)
    exporting.value = false
    if ('saved' in result) {
      const { name, accounts: exported } = result.saved
      outcome.value = {
        kind: 'saved',
        name,
        summary: exportedSummary(exported),
        leftOut: exportLeftOut(exported),
      }
    } else if ('failure' in result) {
      const { failure } = result
      outcome.value =
        failure.kind === 'nothing_to_export'
          ? { kind: 'nothing', leftOut: exportLeftOut(failure.accounts) }
          : { kind: 'failed', message: exportFailure(failure) }
    }
  }

  async function openStandard() {
    standardFailure.value = null
    standardFailure.value = (await openUigfStandard()) ? standardOpeningFailure : null
  }

  return {
    accounts: readonly(accounts),
    reading: readonly(reading),
    // Read, with none saved.
    empty: computed(() => accounts.value?.length === 0),
    chosen: readonly(chosen),
    exporting: readonly(exporting),
    outcome: readonly(outcome),
    standardFailure: readonly(standardFailure),
    load,
    choose,
    chooseAll,
    exportFile,
    openStandard,
  }
}

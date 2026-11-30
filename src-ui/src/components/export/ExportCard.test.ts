import { mount } from '@vue/test-utils'
import { expect, test } from 'vitest'
import ExportCard from './ExportCard.vue'

const asia = { uid: '800000117', server: 'prod_official_asia', timezone: 8, rolls: 2030 }
const europe = { uid: '800000245', server: 'prod_official_eur', timezone: 1, rolls: 1204 }
const NAME = 'Astral-Index-UIGF-2026-11-28.json'
const ready = {
  game: 'Honkai: Star Rail',
  available: true,
  accounts: [asia, europe],
  chosen: null,
  exporting: false,
  outcome: null,
}
const status = (wrapper: ReturnType<typeof mount>) => wrapper.get('[role="status"]')
const exportButton = (wrapper: ReturnType<typeof mount>) =>
  wrapper.findAll('button').find((button) => button.text().startsWith('Export'))!

test('offers a UIGF file of the account chosen, and asks for it with an event', async () => {
  const wrapper = mount(ExportCard, { props: ready, attachTo: document.body })
  expect(wrapper.get('h3').text()).toBe('UIGF File')
  expect(wrapper.text()).toContain(
    'A UIGF v4.2 JSON file with each account’s rolls, which other UIGF tools can import.',
  )
  expect(wrapper.findAll('ul > li').map((item) => item.text())).toEqual([
    'IDs and times exactly as saved, in the server’s time',
    'Rolls saved without a banner ID are left out, as UIGF requires one',
    'Written on this device; nothing is sent anywhere',
  ])
  expect(wrapper.get('.choice > span').text()).toBe('Account to export')
  const selector = wrapper.get('button[aria-haspopup="menu"]')
  expect(selector.attributes('aria-label')).toBe('Account to export: All accounts, 2')
  await selector.trigger('click')
  const items = wrapper.findAll('[role="menuitemradio"]')
  await items[2].trigger('click')
  expect(wrapper.emitted('choose')).toEqual([[europe]])
  await wrapper.setProps({ chosen: { uid: europe.uid, server: europe.server } })
  await wrapper.get('button[aria-haspopup="menu"]').trigger('click')
  await wrapper.findAll('[role="menuitemradio"]')[0].trigger('click')
  expect(wrapper.emitted('all')).toEqual([[]])
  expect(exportButton(wrapper).text()).toBe('Export UIGF file…')
  expect(exportButton(wrapper).attributes('disabled')).toBeUndefined()
  expect(status(wrapper).text()).toBe('')
  await exportButton(wrapper).trigger('click')
  expect(wrapper.emitted('export')).toHaveLength(1)
  wrapper.unmount()
})

test('with one saved account, it shows that account alone', () => {
  const wrapper = mount(ExportCard, { props: { ...ready, accounts: [asia] } })
  expect(wrapper.get('[role="group"]').attributes('aria-label')).toBe(
    'Account to export: UID 800000117, Asia server',
  )
  expect(wrapper.find('button[aria-haspopup="menu"]').exists()).toBe(false)
})

test('accounts that couldn’t be read leave no selector', () => {
  const wrapper = mount(ExportCard, {
    props: { ...ready, accounts: null, outcome: { kind: 'failed', message: 'Unreadable.' } },
  })
  expect(wrapper.find('.choice').exists()).toBe(false)
  expect(status(wrapper).text()).toBe('Unreadable.')
})

test('while exporting the button waits; then it names the file, what it wrote and left out', async () => {
  const wrapper = mount(ExportCard, { props: { ...ready, exporting: true } })
  // The choice can't change while it exports.
  expect(wrapper.get('button[aria-haspopup="menu"]').attributes('disabled')).toBeDefined()
  expect(exportButton(wrapper).text()).toBe('Exporting…')
  expect(exportButton(wrapper).attributes('disabled')).toBeDefined()
  await wrapper.setProps({
    exporting: false,
    outcome: { kind: 'saved', name: NAME, summary: '2 accounts and 3,196 rolls', leftOut: [] },
  })
  expect(status(wrapper).text()).toBe(`Saved ${NAME}, with 2 accounts and 3,196 rolls.`)
  expect(status(wrapper).find('.done').exists()).toBe(true)
  expect(status(wrapper).find('.left-out').exists()).toBe(false)
  await wrapper.setProps({
    outcome: {
      kind: 'saved',
      name: NAME,
      summary: '2 accounts and 3,196 rolls',
      leftOut: ['38 rolls of UID 800000117 (Asia), saved without a banner ID.'],
    },
  })
  expect(status(wrapper).get('.left-out').text()).toBe(
    'Left out:38 rolls of UID 800000117 (Asia), saved without a banner ID.',
  )
})

test('an export with nothing to export, or one that failed, says so', async () => {
  const wrapper = mount(ExportCard, {
    props: { ...ready, outcome: { kind: 'nothing', leftOut: ['UID 600000031 (America), …'] } },
  })
  expect(status(wrapper).find('.done').exists()).toBe(false)
  expect(status(wrapper).get('.left-out .heading').text()).toBe(
    'Nothing to export, so no file was saved. Left out:',
  )
  expect(
    status(wrapper)
      .findAll('.left-out li')
      .map((item) => item.text()),
  ).toEqual(['UID 600000031 (America), …'])
  await wrapper.setProps({
    outcome: { kind: 'failed', message: 'The file couldn’t be saved there.' },
  })
  expect(status(wrapper).get('.failed').text()).toBe('The file couldn’t be saved there.')
})

test('a game without export says it is coming soon, with no selector and the button off', () => {
  const wrapper = mount(ExportCard, {
    props: { ...ready, game: 'Genshin Impact', available: false, accounts: null },
  })
  expect(wrapper.find('.choice').exists()).toBe(false)
  expect(exportButton(wrapper).attributes('disabled')).toBeDefined()
  expect(status(wrapper).text()).toBe('Export for Genshin Impact is coming soon.')
})

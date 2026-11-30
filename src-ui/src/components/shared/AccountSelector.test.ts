import { mount } from '@vue/test-utils'
import { expect, test } from 'vitest'
import AccountSelector from './AccountSelector.vue'

const asia = { uid: '100000001', server: 'prod_official_asia', timezone: 8, rolls: 2030 }
const europe = { uid: '100000002', server: 'prod_official_eur', timezone: 1, rolls: 88 }
const current = { uid: asia.uid, server: asia.server }
const named = 'Account: UID 100000001, Asia server'

test('the only saved account shows as text, not a control', () => {
  const wrapper = mount(AccountSelector, { props: { accounts: [asia], current, label: 'Account' } })
  expect(wrapper.get('[role="group"]').attributes('aria-label')).toBe(named)
  expect(wrapper.find('button').exists()).toBe(false)
})

test('the current account shows as text before the saved accounts are read', () => {
  const wrapper = mount(AccountSelector, { props: { accounts: [], current, label: 'Account' } })
  expect(wrapper.get('[role="group"]').attributes('aria-label')).toBe(named)
  expect(wrapper.find('button').exists()).toBe(false)
})

test('with more saved accounts, a switcher offers each and passes on the one chosen', async () => {
  const wrapper = mount(AccountSelector, {
    props: { accounts: [europe, asia], current, label: 'Account' },
    attachTo: document.body,
  })
  expect(wrapper.find('[role="group"]').exists()).toBe(false)
  const button = wrapper.get('button[aria-haspopup="menu"]')
  expect(button.attributes('aria-label')).toBe('Account: UID 100000001, Asia server')
  await button.trigger('click')
  const items = wrapper.findAll('[role="menuitemradio"]')
  expect(items.map((item) => item.get('.uid').text())).toEqual(['100000002', '100000001'])
  await items[0].trigger('click')
  expect(wrapper.emitted('switch')).toEqual([[europe]])
  wrapper.unmount()
})

test('offering All accounts, the only saved account shows as text under the label given', () => {
  const wrapper = mount(AccountSelector, {
    props: { accounts: [asia], current: null, all: true, label: 'Account to export' },
  })
  expect(wrapper.get('[role="group"]').attributes('aria-label')).toBe(
    'Account to export: UID 100000001, Asia server',
  )
  expect(wrapper.find('button').exists()).toBe(false)
})

test('offering All accounts, a switcher names the choice under the label and passes it on', async () => {
  const wrapper = mount(AccountSelector, {
    props: { accounts: [europe, asia], current, all: true, label: 'Account to export' },
    attachTo: document.body,
  })
  const button = wrapper.get('button[aria-haspopup="menu"]')
  expect(button.attributes('aria-label')).toBe('Account to export: UID 100000001, Asia server')
  await button.trigger('click')
  await wrapper.findAll('[role="menuitemradio"]')[0].trigger('click')
  expect(wrapper.emitted('all')).toEqual([[]])
  wrapper.unmount()
})

test('with no account chosen or saved, it shows nothing', () => {
  const wrapper = mount(AccountSelector, {
    props: { accounts: [], current: null, all: true, label: 'Account to export' },
  })
  expect(wrapper.find('[role="group"]').exists()).toBe(false)
  expect(wrapper.find('button').exists()).toBe(false)
})

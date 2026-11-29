import { mount } from '@vue/test-utils'
import { TextAlignStart } from '@lucide/vue'
import { expect, test } from 'vitest'
import EmptyState from './EmptyState.vue'

test('says nothing is saved yet, as a live status, with the caller’s icon and action', () => {
  const wrapper = mount(EmptyState, {
    props: {
      icon: TextAlignStart,
      title: 'No Warp History Yet',
      text: 'Import your history to see it here.',
    },
    slots: { default: '<a href="#/somewhere">Go to Import</a>' },
  })
  const status = wrapper.get('[role="status"]')
  expect(status.attributes()).toEqual(
    expect.objectContaining({ 'aria-live': 'polite', 'aria-atomic': 'true' }),
  )
  expect(wrapper.get('.empty-icon').attributes('aria-hidden')).toBe('true')
  expect(wrapper.find('.empty-icon svg.lucide-text-align-start').exists()).toBe(true)
  expect(wrapper.get('h2').text()).toBe('No Warp History Yet')
  expect(wrapper.get('p').text()).toBe('Import your history to see it here.')
  expect(wrapper.get('a').text()).toBe('Go to Import')
})

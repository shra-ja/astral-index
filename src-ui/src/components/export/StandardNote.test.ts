import { mount } from '@vue/test-utils'
import { expect, test } from 'vitest'
import StandardNote from './StandardNote.vue'

test('says exports follow UIGF v4.2, and asks for the standard with an event', async () => {
  const wrapper = mount(StandardNote, { props: { failure: null } })
  expect(wrapper.get('p').text()).toBe(
    'Exports follow UIGF v4.2, a shared format for gacha records.',
  )
  const button = wrapper.get('button')
  expect(button.text()).toBe('Read the standard')
  expect(button.attributes('aria-label')).toBe('Read the standard, in your browser')
  expect(wrapper.get('[role="status"]').text()).toBe('')
  await button.trigger('click')
  expect(wrapper.emitted('open')).toHaveLength(1)
})

test('a failed opening says so', () => {
  const wrapper = mount(StandardNote, { props: { failure: 'The standard couldn’t be opened.' } })
  expect(wrapper.get('[role="status"]').text()).toBe('The standard couldn’t be opened.')
})

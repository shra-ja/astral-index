import { mount } from '@vue/test-utils'
import { afterEach, expect, test } from 'vitest'
import ScreenIntro from './ScreenIntro.vue'

let wrapper: ReturnType<typeof mount>
afterEach(() => wrapper.unmount())

test('titles the screen and says what it is for, leaving focus where it was', () => {
  wrapper = mount(ScreenIntro, {
    props: { title: 'Export Warp History', text: 'Save your saved history as a file.' },
    attachTo: document.body,
  })
  const heading = wrapper.get('h2')
  expect(heading.text()).toBe('Export Warp History')
  expect(heading.attributes('id')).toBeUndefined()
  expect(heading.attributes('tabindex')).toBeUndefined()
  expect(wrapper.get('p').text()).toBe('Save your saved history as a file.')
  expect(document.activeElement).toBe(document.body)
})

test('a step that appears names its section by the heading and focuses it, so it is announced', () => {
  wrapper = mount(ScreenIntro, {
    props: {
      title: 'Choose an Account',
      text: 'The file holds 2 accounts.',
      id: 'step',
      autofocus: true,
    },
    attachTo: document.body,
  })
  const heading = wrapper.get('h2')
  expect(heading.attributes('id')).toBe('step')
  expect(document.activeElement).toBe(heading.element)
})

import { afterEach, describe, expect, it } from 'vitest'

import BaseSegmented from '~/components/ui/BaseSegmented.vue'
import { mountTracked, unmountAll } from '~~/test/mount'

const OPTIONS = [
  { value: '', label: 'All' },
  { value: 'true', label: 'Yes' },
  { value: 'false', label: 'No' },
]

function segmented(props: Record<string, unknown> = {}) {
  return mountTracked(BaseSegmented, {
    props: { id: 'active', label: 'Active', options: OPTIONS, modelValue: '', ...props } as never,
    attachTo: document.body,
  })
}

type TSegmented = Awaited<ReturnType<typeof segmented>>

const radios = (wrapper: TSegmented) => wrapper.findAll('[role="radio"]')
const lastModel = (wrapper: TSegmented) => wrapper.emitted('update:modelValue')?.at(-1)?.[0]

describe('BaseSegmented', () => {
  afterEach(unmountAll)

  it('is still a radiogroup named by its label when given no id', async () => {
    const wrapper = await segmented({ id: undefined })
    const group = wrapper.get('[role="radiogroup"]')

    expect(document.getElementById(group.attributes('aria-labelledby')!)?.textContent).toContain(
      'Active',
    )
  })

  it('is a radiogroup named by its label', async () => {
    const wrapper = await segmented()
    const group = wrapper.get('[role="radiogroup"]')

    expect(group.attributes('aria-labelledby')).toBe('active-label')
    expect(wrapper.get('#active-label').text()).toBe('Active')
    expect(radios(wrapper).map((radio) => radio.text())).toEqual(['All', 'Yes', 'No'])
  })

  it('shows an error and points the group at it', async () => {
    const wrapper = await segmented({ error: 'Active is required' })
    const group = wrapper.get('[role="radiogroup"]')

    expect(wrapper.get('#active-error').text()).toBe('Active is required')
    expect(group.attributes('aria-invalid')).toBe('true')
    expect(group.attributes('aria-describedby')).toBe('active-error')
  })

  it('is not marked invalid without an error', async () => {
    const group = (await segmented()).get('[role="radiogroup"]')

    expect(group.attributes('aria-invalid')).toBeUndefined()
    expect(group.attributes('aria-describedby')).toBeUndefined()
  })

  it('marks exactly the chosen segment checked', async () => {
    const wrapper = await segmented({ modelValue: 'true' })

    expect(radios(wrapper).map((radio) => radio.attributes('aria-checked'))).toEqual([
      'false',
      'true',
      'false',
    ])
  })

  it('puts the only tab stop on the chosen segment', async () => {
    const wrapper = await segmented({ modelValue: 'false' })

    expect(radios(wrapper).map((radio) => radio.attributes('tabindex'))).toEqual(['-1', '-1', '0'])
  })

  it('chooses on click, with no Apply', async () => {
    const wrapper = await segmented()

    await radios(wrapper)[1]!.trigger('click')

    expect(lastModel(wrapper)).toBe('true')
  })

  it('emits nothing for the segment already chosen', async () => {
    const wrapper = await segmented({ modelValue: 'true' })

    await radios(wrapper)[1]!.trigger('click')

    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
  })

  it('moves and chooses with the arrows, wrapping at the ends', async () => {
    const wrapper = await segmented()
    const group = wrapper.get('[role="radiogroup"]')

    await group.trigger('keydown', { key: 'ArrowLeft' })
    expect(lastModel(wrapper)).toBe('false')
    expect(document.activeElement).toBe(radios(wrapper)[2]!.element)

    await wrapper.setProps({ modelValue: 'false' })
    await group.trigger('keydown', { key: 'ArrowRight' })
    expect(lastModel(wrapper)).toBe('')
  })

  it('jumps with Home and End', async () => {
    const wrapper = await segmented({ modelValue: 'true' })
    const group = wrapper.get('[role="radiogroup"]')

    await group.trigger('keydown', { key: 'End' })
    expect(lastModel(wrapper)).toBe('false')

    await group.trigger('keydown', { key: 'Home' })
    expect(lastModel(wrapper)).toBe('')
  })

  it('leads a segment with its icon, hidden, so the label alone names it', async () => {
    const wrapper = await segmented({
      options: [
        { value: 'table', label: 'Table', icon: 'material-symbols:table-outline-rounded' },
        { value: 'board', label: 'Kanban' },
      ],
      modelValue: 'table',
    })
    const [withIcon, withoutIcon] = radios(wrapper)

    expect(withIcon!.find('.base-segmented__icon').attributes('aria-hidden')).toBe('true')
    expect(withIcon!.text()).toBe('Table')
    expect(withoutIcon!.find('.base-segmented__icon').exists()).toBe(false)
  })

  it('is a named navigation of links when given links instead of options', async () => {
    const wrapper = await mountTracked(BaseSegmented, {
      props: {
        ariaLabel: 'Log in or register',
        links: [
          { label: 'Log in', to: '/auth/login' },
          { label: 'Register', to: '/auth/register' },
        ],
      },
    })

    expect(wrapper.element.tagName).toBe('NAV')
    expect(wrapper.attributes('aria-label')).toBe('Log in or register')
    expect(wrapper.findAll('a').map((link) => link.attributes('href'))).toEqual([
      '/auth/login',
      '/auth/register',
    ])
    expect(wrapper.find('[role="radiogroup"]').exists()).toBe(false)
  })

  it('shows only the icons when icon-only, each segment still named by its label', async () => {
    const wrapper = await segmented({
      iconOnly: true,
      options: [
        { value: 'TABLE', label: 'Table', icon: 'material-symbols:table-outline-rounded' },
        { value: 'NONE', label: 'No icon' },
      ],
      modelValue: 'TABLE',
    })
    const [withIcon, withoutIcon] = radios(wrapper)

    expect(withIcon!.text()).toBe('Table')
    expect(withIcon!.attributes('title')).toBe('Table')
    expect(withIcon!.get('span.g-visually-hidden').text()).toBe('Table')
    expect(withoutIcon!.find('.g-visually-hidden').exists()).toBe(false)
    expect(withoutIcon!.attributes('title')).toBeUndefined()
  })
})

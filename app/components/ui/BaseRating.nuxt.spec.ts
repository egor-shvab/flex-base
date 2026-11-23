import { afterEach, describe, expect, it } from 'vitest'
import BaseRating from '~/components/ui/BaseRating.vue'
import { mountTracked, unmountAll } from '~~/test/mount'

function rating(props: Record<string, unknown> = {}) {
  return mountTracked(BaseRating, {
    props: { id: 'score', label: 'Score', modelValue: null, ...props } as never,
    attachTo: document.body,
  })
}

type TRating = Awaited<ReturnType<typeof rating>>

const stars = (wrapper: TRating) => wrapper.findAll('[role="radio"]')
const lastModel = (wrapper: TRating) => wrapper.emitted('update:modelValue')?.at(-1)?.[0]

describe('BaseRating', () => {
  afterEach(unmountAll)

  it('is a radiogroup of one star per score, each named out of the highest', async () => {
    const wrapper = await rating({ max: 7 })
    const group = wrapper.get('[role="radiogroup"]')

    expect(document.getElementById(group.attributes('aria-labelledby')!)?.textContent).toContain(
      'Score',
    )
    expect(stars(wrapper).map((star) => star.attributes('aria-label'))).toEqual([
      '1 of 7',
      '2 of 7',
      '3 of 7',
      '4 of 7',
      '5 of 7',
      '6 of 7',
      '7 of 7',
    ])
  })

  it('is still a labelled radiogroup when given no id', async () => {
    const wrapper = await rating({ id: undefined })
    const group = wrapper.get('[role="radiogroup"]')

    expect(document.getElementById(group.attributes('aria-labelledby')!)?.textContent).toContain(
      'Score',
    )
  })

  it('checks the chosen score and puts the only tab stop on it', async () => {
    const wrapper = await rating({ modelValue: 3 })

    expect(stars(wrapper).map((star) => star.attributes('aria-checked'))).toEqual([
      'false',
      'false',
      'true',
      'false',
      'false',
    ])
    expect(stars(wrapper).map((star) => star.attributes('tabindex'))).toEqual([
      '-1',
      '-1',
      '0',
      '-1',
      '-1',
    ])
  })

  it('puts the tab stop on the first star while unrated, choosing nothing', async () => {
    const wrapper = await rating()

    expect(stars(wrapper)[0]?.attributes('tabindex')).toBe('0')
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
  })

  it('chooses on click, and clears on a click of the chosen star', async () => {
    const wrapper = await rating({ modelValue: 2 })

    await stars(wrapper)[3]?.trigger('click')
    expect(lastModel(wrapper)).toBe(4)

    await wrapper.setProps({ modelValue: 4 })
    await stars(wrapper)[3]?.trigger('click')
    expect(lastModel(wrapper)).toBeNull()
  })

  it('moves with the arrows, stopping at either end, and follows with focus', async () => {
    const wrapper = await rating({ modelValue: 5 })
    const group = wrapper.get('[role="radiogroup"]')

    await group.trigger('keydown', { key: 'ArrowRight' })
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()

    await group.trigger('keydown', { key: 'ArrowLeft' })
    expect(lastModel(wrapper)).toBe(4)
    expect(document.activeElement).toBe(stars(wrapper)[3]?.element)
  })

  it('starts an unrated group at one star', async () => {
    const wrapper = await rating()

    await wrapper.get('[role="radiogroup"]').trigger('keydown', { key: 'ArrowUp' })

    expect(lastModel(wrapper)).toBe(1)
  })

  it('jumps with Home and End, and clears with Delete or Backspace', async () => {
    const wrapper = await rating({ modelValue: 3 })
    const group = wrapper.get('[role="radiogroup"]')

    await group.trigger('keydown', { key: 'End' })
    expect(lastModel(wrapper)).toBe(5)

    await group.trigger('keydown', { key: 'Home' })
    expect(lastModel(wrapper)).toBe(1)

    await group.trigger('keydown', { key: 'Delete' })
    expect(lastModel(wrapper)).toBeNull()

    await wrapper.setProps({ modelValue: 2 })
    await group.trigger('keydown', { key: 'Backspace' })
    expect(lastModel(wrapper)).toBeNull()
  })

  it('shows an error and points the group at it', async () => {
    const wrapper = await rating({ error: 'Score is required' })
    const group = wrapper.get('[role="radiogroup"]')

    expect(group.attributes('aria-invalid')).toBe('true')
    expect(document.getElementById(group.attributes('aria-describedby')!)?.textContent).toContain(
      'Score is required',
    )
  })

  it('reads as one image of the score when read-only', async () => {
    const wrapper = await rating({ readonly: true, modelValue: 4 })

    expect(wrapper.find('[role="radiogroup"]').exists()).toBe(false)
    expect(wrapper.get('[role="img"]').attributes('aria-label')).toBe('4 of 5')
    expect(wrapper.findAll('.base-rating__star--filled')).toHaveLength(4)
  })
})

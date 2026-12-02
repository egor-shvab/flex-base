import { afterEach, describe, expect, it } from 'vitest'

import BaseTextarea from '~/components/ui/BaseTextarea.vue'
import { mountTracked, unmountAll } from '~~/test/mount'

function textarea(props: Record<string, unknown> = {}) {
  return mountTracked(BaseTextarea, { props: { id: 'notes', modelValue: '', ...props } as never })
}

type TTextarea = Awaited<ReturnType<typeof textarea>>

const field = (wrapper: TTextarea) => wrapper.get('textarea')
const lastModel = (wrapper: TTextarea) => wrapper.emitted('update:modelValue')?.at(-1)?.[0]

async function type(wrapper: TTextarea, value: string) {
  field(wrapper).element.value = value
  await field(wrapper).trigger('input')
}

describe('BaseTextarea', () => {
  afterEach(unmountAll)

  it('pairs its label with the textarea', async () => {
    const wrapper = await textarea({ label: 'Notes' })

    expect(wrapper.get('label').attributes('for')).toBe('notes')
    expect(field(wrapper).attributes('id')).toBe('notes')
  })

  it('shows the model, line breaks included', async () => {
    const wrapper = await textarea({ modelValue: 'First\nSecond' })

    expect(field(wrapper).element.value).toBe('First\nSecond')
  })

  it('emits what is typed, line breaks included', async () => {
    const wrapper = await textarea()

    await type(wrapper, 'First\nSecond')

    expect(lastModel(wrapper)).toBe('First\nSecond')
  })

  it('trims the emitted value when asked, keeping inner line breaks', async () => {
    const wrapper = await textarea({ trim: true })

    await type(wrapper, '  First\nSecond\n')

    expect(lastModel(wrapper)).toBe('First\nSecond')
  })

  it('sets machine-read text in the mono face, unchecked for spelling', async () => {
    const wrapper = await textarea({ mono: true })

    expect(field(wrapper).classes()).toContain('base-textarea__input--mono')
    expect(field(wrapper).attributes('spellcheck')).toBe('false')
  })

  it('leaves spellcheck to the browser otherwise', async () => {
    const wrapper = await textarea()

    expect(field(wrapper).attributes('spellcheck')).toBeUndefined()
  })

  it('shows an error and points the textarea at it', async () => {
    const wrapper = await textarea({ error: 'Too long' })

    expect(wrapper.get('#notes-error').text()).toBe('Too long')
    expect(field(wrapper).attributes('aria-invalid')).toBe('true')
    expect(field(wrapper).attributes('aria-describedby')).toBe('notes-error')
  })

  it('takes a row count', async () => {
    expect(field(await textarea()).attributes('rows')).toBe('4')
    expect(field(await textarea({ rows: 2 })).attributes('rows')).toBe('2')
  })
})

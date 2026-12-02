import { afterEach, describe, expect, it, vi } from 'vitest'

import { nextTick } from 'vue'
import BaseInput from '~/components/ui/BaseInput.vue'
import { mountTracked, unmountAll } from '~~/test/mount'

function input(props: Record<string, unknown> = {}) {
  return mountTracked(BaseInput, { props: { id: 'company', modelValue: '', ...props } as never })
}

type TInput = Awaited<ReturnType<typeof input>>

const field = (wrapper: TInput) => wrapper.get('input')
const lastModel = (wrapper: TInput) => wrapper.emitted('update:modelValue')?.at(-1)?.[0]

async function type(wrapper: TInput, value: string) {
  const element = field(wrapper).element
  element.value = value
  await field(wrapper).trigger('input')
}

describe('BaseInput', () => {
  afterEach(unmountAll)

  afterEach(() => vi.useRealTimers())

  describe('structure', () => {
    it('pairs its label with the input', async () => {
      const wrapper = await input({ label: 'Company' })

      expect(wrapper.get('label').attributes('for')).toBe('company')
      expect(wrapper.get('label').text()).toBe('Company')
      expect(field(wrapper).attributes('id')).toBe('company')
    })

    it('renders no label when it has none', async () => {
      const wrapper = await input()

      expect(wrapper.find('label').exists()).toBe(false)
    })

    it('takes an aria-label instead', async () => {
      const wrapper = await input({ ariaLabel: 'From' })

      expect(field(wrapper).attributes('aria-label')).toBe('From')
    })

    it('defaults to a text input and honours the type it is given', async () => {
      expect(field(await input()).attributes('type')).toBe('text')
      expect(field(await input({ type: 'number' })).attributes('type')).toBe('number')
      expect(field(await input({ type: 'date' })).attributes('type')).toBe('date')
      expect(field(await input({ type: 'month' })).attributes('type')).toBe('month')
    })

    it('forwards placeholder and autocomplete', async () => {
      const wrapper = await input({ placeholder: 'Contains…', autocomplete: 'email' })

      expect(field(wrapper).attributes('placeholder')).toBe('Contains…')
      expect(field(wrapper).attributes('autocomplete')).toBe('email')
    })

    it('renders a decorative leading icon', async () => {
      const wrapper = await input({ icon: 'material-symbols:search-rounded' })

      const icon = wrapper.get('.base-input__icon')
      expect(icon.attributes('aria-hidden')).toBe('true')
      expect(field(wrapper).classes()).toContain('base-input__input--with-icon')
    })
  })

  describe('validity', () => {
    it('shows an error and points the input at it', async () => {
      const wrapper = await input({ error: 'Company is required' })

      expect(wrapper.get('#company-error').text()).toBe('Company is required')
      expect(field(wrapper).attributes('aria-invalid')).toBe('true')
      expect(field(wrapper).attributes('aria-describedby')).toBe('company-error')
    })

    it('marks itself invalid without a message when the group owns one', async () => {
      const wrapper = await input({ invalid: true })

      expect(field(wrapper).attributes('aria-invalid')).toBe('true')
      expect(field(wrapper).classes()).toContain('base-input__input--invalid')
      expect(field(wrapper).attributes('aria-describedby')).toBeUndefined()
      expect(wrapper.find('#company-error').exists()).toBe(false)
    })

    it('claims nothing when it is valid', async () => {
      const wrapper = await input()

      expect(field(wrapper).attributes('aria-invalid')).toBeUndefined()
      expect(field(wrapper).classes()).not.toContain('base-input__input--invalid')
    })
  })

  describe('the hint line', () => {
    it('shows a hint and describes the input by it', async () => {
      const wrapper = await input({ hint: 'Net of VAT' })

      expect(wrapper.get('#company-hint').text()).toBe('Net of VAT')
      expect(field(wrapper).attributes('aria-describedby')).toBe('company-hint')
    })

    it('gives the line to an error, and describes the input by that instead', async () => {
      const wrapper = await input({ hint: 'Net of VAT', error: 'Enter a number' })

      expect(wrapper.find('#company-hint').exists()).toBe(false)
      expect(wrapper.get('#company-error').text()).toBe('Enter a number')
      expect(field(wrapper).attributes('aria-describedby')).toBe('company-error')
    })
  })

  describe('writing out', () => {
    it('emits what was typed', async () => {
      const wrapper = await input()

      await type(wrapper, 'Acme')

      expect(lastModel(wrapper)).toBe('Acme')
    })

    it('shows a value the model arrived with', async () => {
      const wrapper = await input({ modelValue: 'Acme' })

      expect(field(wrapper).element.value).toBe('Acme')
    })

    it('takes an outside change', async () => {
      const wrapper = await input({ modelValue: 'Acme' })

      await wrapper.setProps({ modelValue: 'Globex' })

      expect(field(wrapper).element.value).toBe('Globex')
    })

    it('keeps what is being typed when the model comes back rewritten, until blur', async () => {
      const wrapper = await mountTracked(BaseInput, {
        props: { id: 'estimate', modelValue: '' },
        attachTo: document.body,
      })

      field(wrapper).element.focus()
      await type(wrapper, '90')
      await wrapper.setProps({ modelValue: '1h 30m' })

      expect(field(wrapper).element.value).toBe('90')

      field(wrapper).element.blur()
      await nextTick()

      expect(field(wrapper).element.value).toBe('1h 30m')
    })

    it('trims on the way to the model', async () => {
      const wrapper = await input({ trim: true })

      await type(wrapper, '  Acme  ')

      expect(lastModel(wrapper)).toBe('Acme')
      expect(field(wrapper).element.value).toBe('Acme')
    })

    it('writes nothing for whitespace either side of the current value', async () => {
      const wrapper = await input({ trim: true, modelValue: 'Acme' })

      await type(wrapper, 'Acme  ')

      expect(wrapper.emitted('update:modelValue')).toBeUndefined()
    })

    it('leaves whitespace alone without trim', async () => {
      const wrapper = await input()

      await type(wrapper, '  Acme  ')

      expect(lastModel(wrapper)).toBe('  Acme  ')
    })

    it('holds a keystroke for its debounce', async () => {
      const wrapper = await input({ debounce: 300 })
      vi.useFakeTimers()

      await type(wrapper, 'Acm')
      expect(wrapper.emitted('update:modelValue')).toBeUndefined()

      vi.advanceTimersByTime(300)
      await nextTick()

      expect(lastModel(wrapper)).toBe('Acm')
    })

    it('writes through immediately with no debounce', async () => {
      const wrapper = await input()

      await type(wrapper, 'A')

      expect(lastModel(wrapper)).toBe('A')
    })
  })

  describe('the hand-rolled composition guard', () => {
    it('writes nothing while a composition is in flight', async () => {
      const wrapper = await input()

      await field(wrapper).trigger('compositionstart')
      await type(wrapper, 'にほ')

      expect(wrapper.emitted('update:modelValue')).toBeUndefined()
    })

    it('commits once the composition ends', async () => {
      const wrapper = await input()

      await field(wrapper).trigger('compositionstart')
      await type(wrapper, 'にほんご')

      field(wrapper).element.value = 'にほんご'
      await field(wrapper).trigger('compositionend')

      expect(lastModel(wrapper)).toBe('にほんご')
    })

    it('resumes writing normally after a composition', async () => {
      const wrapper = await input()

      await field(wrapper).trigger('compositionstart')
      field(wrapper).element.value = 'にほんご'
      await field(wrapper).trigger('compositionend')

      await type(wrapper, 'にほんご!')

      expect(lastModel(wrapper)).toBe('にほんご!')
    })
  })
})

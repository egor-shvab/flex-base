import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { mockNuxtImport, registerEndpoint } from '@nuxt/test-utils/runtime'
import { useNuxtApp } from '#imports'
import { setActivePinia } from 'pinia'
import type { Pinia } from 'pinia'
import { nextTick } from 'vue'
import { BADGE_COLOR_LABELS, DEFAULT_BADGE_COLOR } from '#shared/constants/color'
import type { IField } from '#shared/types/field'
import { createError } from 'h3'
import FieldFormModal from '~/components/features/fields/FieldFormModal.vue'
import { useTablesStore } from '~/stores/tables'
import {
  asMultiple,
  authorField,
  booleanField,
  numberField,
  ratingField,
  relationField,
  selectField,
  textField,
} from '~~/test/fixtures'
import { mountTracked, unmountAll } from '~~/test/mount'

mockNuxtImport('useRoute', () => () => ({ params: { workspaceAddress: 'k3f9x2m8qa' }, query: {} }))

const TABLES = [
  { id: 'tbl_deals', name: 'Deals', _count: { fields: 2, records: 3 } },
  { id: 'tbl_people', name: 'People', _count: { fields: 1, records: 2 } },
]

let targetFields: IField[] = []

let shouldTablesFail = false
let shouldTargetFieldsFail = false

let tablesRequests = 0

function refuse(): never {
  throw createError({ statusCode: 500, statusMessage: 'Nope' })
}

registerEndpoint('/api/workspaces/k3f9x2m8qa/tables', () => {
  tablesRequests += 1
  if (shouldTablesFail) refuse()

  return { tables: TABLES }
})
registerEndpoint('/api/workspaces/k3f9x2m8qa/tables/tbl_people/fields', () => {
  if (shouldTargetFieldsFail) refuse()

  return { fields: targetFields }
})
registerEndpoint('/api/workspaces/k3f9x2m8qa/tables/tbl_deals/fields', () => ({ fields: [] }))

const dialog = () => document.querySelector<HTMLElement>('[role="dialog"]')
const text = () => dialog()?.textContent ?? ''

const labelled = (label: string) =>
  [...(dialog()?.querySelectorAll('label') ?? [])].find(
    (element) => element.textContent?.trim() === label,
  )

const controlFor = (label: string) => {
  const element = labelled(label)
  const id = element?.getAttribute('for')

  return id
    ? dialog()?.querySelector<HTMLInputElement>(`#${CSS.escape(id)}`)
    : (element?.querySelector<HTMLInputElement>('input') ?? undefined)
}

const choiceInputs = () => [
  ...(dialog()?.querySelectorAll<HTMLInputElement>(
    '.select-choices-editor__choice input[type="text"]',
  ) ?? []),
]

const button = (name: string) =>
  [...(dialog()?.querySelectorAll('button') ?? [])].find((element) =>
    element.textContent?.trim().startsWith(name),
  )

const iconButton = (label: string) =>
  [...(dialog()?.querySelectorAll<HTMLButtonElement>('button') ?? [])].filter(
    (element) => element.getAttribute('aria-label') === label,
  )

function mountForm(props: Record<string, unknown> = {}) {
  return mountTracked(FieldFormModal, {
    props: { mode: 'create', submitHandler: vi.fn(async () => {}), ...props } as never,
  })
}

describe('FieldFormModal', () => {
  afterEach(unmountAll)

  beforeEach(() => {
    setActivePinia(useNuxtApp().$pinia as Pinia)
    targetFields = []
    shouldTablesFail = false
    shouldTargetFieldsFail = false
    tablesRequests = 0

    const tables = useTablesStore()
    tables.tables = []
    tables.status = 'idle'

    const root = document.createElement('div')
    root.id = '__nuxt'
    document.body.appendChild(root)
  })

  afterEach(() => {
    document.body.innerHTML = ''
  })

  describe('what the form offers for a type', () => {
    it('shows the choices editor only for SELECT', async () => {
      const wrapper = await mountForm({ mode: 'edit', field: textField() })
      expect(dialog()?.querySelector('.select-choices-editor')).toBeNull()
      wrapper.unmount()
      document.body.innerHTML = ''

      await mountForm({ mode: 'edit', field: selectField() })
      expect(dialog()?.querySelector('.select-choices-editor')).not.toBeNull()
    })

    it('offers “Allow multiple values” only where the type has a list form', async () => {
      const single = await mountForm({ mode: 'edit', field: textField() })
      expect(labelled('Allow multiple values')).toBeUndefined()
      single.unmount()
      document.body.innerHTML = ''

      await mountForm({ mode: 'edit', field: selectField() })
      expect(labelled('Allow multiple values')).toBeDefined()
    })

    it('locks the type of a field that already exists', async () => {
      await mountForm({ mode: 'edit', field: textField() })

      expect(controlFor('Type')?.hasAttribute('disabled')).toBe(true)
    })
  })

  describe('the multi-value lock', () => {
    it('stays open while the saved field is still single-value', async () => {
      await mountForm({ mode: 'edit', field: selectField() })

      const checkbox = controlFor('Allow multiple values')
      expect(checkbox?.disabled).toBe(false)
      expect(text()).not.toContain('cannot be changed back')
    })

    it('closes once the field is saved as multi-value, and says why', async () => {
      await mountForm({ mode: 'edit', field: asMultiple(selectField()) })

      expect(controlFor('Allow multiple values')?.disabled).toBe(true)
      expect(text()).toContain('cannot be changed back to a single value')
    })

    it('does not lock the moment the box is ticked in this session', async () => {
      await mountForm({ mode: 'edit', field: selectField() })

      const checkbox = controlFor('Allow multiple values')!
      checkbox.checked = true
      checkbox.dispatchEvent(new Event('change', { bubbles: true }))
      await nextTick()

      expect(controlFor('Allow multiple values')?.disabled).toBe(false)
    })
  })

  describe('a type’s own option controls', () => {
    it('shows only the controls of the type chosen', async () => {
      await mountForm({ mode: 'edit', field: textField() })

      expect(labelled('Multiple lines')).toBeDefined()
      expect(text()).not.toContain('Show as')
      expect(text()).not.toContain('Allow “Not set”')
    })

    it('fills each control from what the field stores', async () => {
      await mountForm({
        mode: 'edit',
        field: booleanField('signed', { options: { canBeUnset: true } }),
      })

      expect(controlFor('Allow “Not set”')?.checked).toBe(true)
    })

    it('shows the currency only once the format asks for one', async () => {
      await mountForm({ mode: 'edit', field: numberField() })
      expect(text()).not.toContain('Currency ')

      const currency = [...dialog()!.querySelectorAll('[role="radio"]')].find(
        (radio) => radio.textContent?.trim() === 'Currency',
      ) as HTMLElement
      currency.click()
      await nextTick()

      expect(dialog()?.querySelector('[role="radio"][aria-checked="true"]')?.textContent).toContain(
        'Currency',
      )
      expect(
        [...dialog()!.querySelectorAll('.base-field__label')].map((label) =>
          label.textContent?.trim(),
        ),
      ).toContain('Currency')
    })

    it('locks “Multiple lines” once saved that way, and says why', async () => {
      await mountForm({ mode: 'edit', field: textField('notes', { options: { multiline: true } }) })

      expect(controlFor('Multiple lines')?.disabled).toBe(true)
      expect(text()).toContain('cannot be changed back to a single line')
    })

    it('offers a rating’s highest score from the stored one up, and submits it as a number', async () => {
      const submitHandler = vi.fn(async () => {})
      await mountForm({
        mode: 'edit',
        field: ratingField('score', { options: { ratingMax: 7 } }),
        submitHandler,
      })

      const labelId = [...dialog()!.querySelectorAll('[id]')].find(
        (element) => element.textContent?.trim() === 'Highest score',
      )!.id
      const trigger = dialog()!.querySelector<HTMLElement>(
        `[aria-haspopup="listbox"][aria-labelledby^="${labelId} "]`,
      )!
      const valueId = trigger.getAttribute('aria-labelledby')!.split(' ')[1]!
      expect(document.getElementById(valueId)?.textContent).toContain('7 stars')

      trigger.click()
      await nextTick()
      const offered = [...document.querySelectorAll<HTMLElement>('[role="option"]')]

      expect(offered.map((option) => option.textContent?.trim())).toEqual([
        '7 stars',
        '8 stars',
        '9 stars',
        '10 stars',
      ])

      offered[2]!.click()
      await nextTick()
      dialog()!.querySelector('form')!.dispatchEvent(new Event('submit'))
      await vi.waitFor(() => expect(submitHandler).toHaveBeenCalled())

      expect(submitHandler).toHaveBeenCalledWith(expect.objectContaining({ ratingMax: 9 }))
    })

    it('offers no Required for a field that fills itself in', async () => {
      await mountForm({ mode: 'edit', field: authorField() })

      expect(labelled('Required')).toBeUndefined()
      expect(text()).toContain('Shows')
    })

    it('submits the option with the rest of the form', async () => {
      const submitHandler = vi.fn(async () => {})
      await mountForm({ mode: 'edit', field: textField(), submitHandler })

      const checkbox = controlFor('Multiple lines')!
      checkbox.checked = true
      checkbox.dispatchEvent(new Event('change', { bubbles: true }))
      await nextTick()
      dialog()!.querySelector('form')!.dispatchEvent(new Event('submit'))
      await vi.waitFor(() => expect(submitHandler).toHaveBeenCalled())

      expect(submitHandler).toHaveBeenCalledWith(expect.objectContaining({ multiline: true }))
    })
  })

  describe('the choices editor', () => {
    it('adds a blank choice in the default colour', async () => {
      await mountForm({ mode: 'edit', field: selectField(['Won']) })
      expect(choiceInputs()).toHaveLength(1)

      button('Add choice')?.click()
      await nextTick()

      const inputs = choiceInputs()
      expect(inputs).toHaveLength(2)
      expect(inputs[1]?.value).toBe('')

      const pickers = [...(dialog()?.querySelectorAll('.base-color-picker__trigger') ?? [])]
      expect(pickers).toHaveLength(2)
      expect(pickers[1]?.getAttribute('aria-label')).toContain(
        BADGE_COLOR_LABELS[DEFAULT_BADGE_COLOR],
      )
    })

    it('removes the row asked for, leaving the others intact', async () => {
      await mountForm({
        mode: 'edit',
        field: selectField(['Won', 'Lost', 'Open']),
      })
      expect(choiceInputs().map((input) => input.value)).toEqual(['Won', 'Lost', 'Open'])

      iconButton('Remove choice')[1]?.click()
      await nextTick()

      expect(choiceInputs().map((input) => input.value)).toEqual(['Won', 'Open'])
    })

    it('is a group named by its label and described by its error', async () => {
      await mountForm({ mode: 'edit', field: selectField(['Won', 'Won']) })

      const group = dialog()?.querySelector('.select-choices-editor')
      expect(group?.getAttribute('role')).toBe('group')
      const labelId = group?.getAttribute('aria-labelledby')
      expect(document.getElementById(labelId ?? '')?.textContent?.trim()).toBe('Choices')

      dialog()
        ?.querySelector('form')
        ?.dispatchEvent(new Event('submit', { bubbles: true }))

      await expect
        .poll(
          () => document.getElementById(group?.getAttribute('aria-describedby') ?? '')?.textContent,
        )
        .toContain('Choices must be unique')
    })

    it('never writes through to the field it was opened with', async () => {
      const field = selectField([{ value: 'Won', color: 'green' }])
      await mountForm({ mode: 'edit', field })

      const input = choiceInputs()[0]!
      input.value = 'Renamed'
      input.dispatchEvent(new Event('input', { bubbles: true }))
      await nextTick()

      expect(field.options?.choices?.[0]?.value).toBe('Won')
    })
  })

  describe('a relation’s label field', () => {
    it('offers the target’s labellable fields once it is chosen', async () => {
      targetFields = [
        textField('full_name', { name: 'Full name' }),
        relationField({}, { key: 'manager', name: 'Manager' }),
        asMultiple(selectField(['a'], { key: 'tags', name: 'Tags' })),
      ]

      await mountForm({
        mode: 'edit',
        field: relationField({ targetTableId: 'tbl_people', labelFieldKey: 'full_name' }),
      })
      await nextTick()

      const labelSelect = dialog()?.querySelector('.base-select__value, .base-select__input')
      expect(labelSelect).not.toBeNull()
      await expect.poll(() => text()).toContain('Full name')
    })

    it('keeps a label choice the target still has', async () => {
      targetFields = [
        textField('full_name', { name: 'Full name' }),
        textField('email', { name: 'Email' }),
      ]

      await mountForm({
        mode: 'edit',
        field: relationField({ targetTableId: 'tbl_people', labelFieldKey: 'email' }),
      })

      await expect.poll(() => text()).toContain('Email')
    })
  })

  describe('when an option list cannot be loaded', () => {
    const loadError = () => dialog()?.querySelector('[role="alert"]')?.textContent ?? ''

    const relation = () =>
      mountForm({
        mode: 'edit',
        field: relationField({ targetTableId: 'tbl_people', labelFieldKey: 'full_name' }),
      })

    it('says the table list failed rather than that there are no tables', async () => {
      shouldTablesFail = true

      await relation()

      await expect.poll(loadError).toContain('Couldn’t load your tables')
      expect(text()).not.toContain('No other tables yet')
    })

    it('reloads the table list from its own Try again', async () => {
      shouldTablesFail = true
      await relation()
      await expect.poll(loadError).toContain('Couldn’t load your tables')

      shouldTablesFail = false
      button('Try again')?.click()

      // Waited on what the retry produces: the message clears the instant the request starts
      await expect.poll(() => useTablesStore().tables).toHaveLength(TABLES.length)
      expect(loadError()).toBe('')
    })

    it('says the field list failed rather than that the table has no fields', async () => {
      shouldTargetFieldsFail = true

      await relation()

      await expect.poll(loadError).toContain('Couldn’t load that table’s fields')
      expect(text()).not.toContain('That table has no fields to label by')
    })

    it('reloads the field list from its own Try again', async () => {
      shouldTargetFieldsFail = true
      await relation()
      await expect.poll(loadError).toContain('Couldn’t load that table’s fields')

      shouldTargetFieldsFail = false
      targetFields = [textField('full_name', { name: 'Full name' })]
      button('Try again')?.click()

      await expect.poll(() => text()).toContain('Full name')
      expect(loadError()).toBe('')
    })

    it('does not ask for the table list for a type that cannot link', async () => {
      await mountForm({ mode: 'edit', field: textField() })
      await nextTick()

      expect(tablesRequests).toBe(0)
    })
  })

  it('surfaces a refusal from the server as an alert', async () => {
    await mountForm({
      mode: 'create',
      submitHandler: vi.fn(async () => {
        throw { data: { statusMessage: 'A field with that key already exists' } }
      }),
    })

    const name = controlFor('Field name')!
    name.value = 'Company'
    name.dispatchEvent(new Event('input', { bubbles: true }))
    await nextTick()

    dialog()
      ?.querySelector('form')
      ?.dispatchEvent(new Event('submit', { bubbles: true }))

    await expect
      .poll(() => document.querySelector('[role="alert"]')?.textContent)
      .toContain('A field with that key already exists')
  })
})

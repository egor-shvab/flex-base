import { afterEach, describe, expect, it } from 'vitest'
import { nextTick } from 'vue'
import RecordsBoardCardPanel from '~/components/features/records/RecordsBoardCardPanel.vue'
import { chooseLabel, labels, openWithin } from '~/components/ui/BaseSelect/select-harness'
import { BOARD_CARD_FIELDS_MAX } from '#shared/constants/table-view'
import type { IField } from '#shared/types/field'
import { asMultiple, dateField, numberField, selectField, textField } from '~~/test/fixtures'
import { mountTracked, unmountAll } from '~~/test/mount'

const COMPANY = textField('company', { name: 'Company' })
const VALUE = numberField('value', { name: 'Value' })
const SIGNED = dateField('signed_on', { name: 'Signed on' })
const STAGE = selectField(['Won'], { key: 'stage', name: 'Stage' })
const TAGS = asMultiple(selectField(['A'], { key: 'tags', name: 'Tags' }))
const FIELDS = [COMPANY, VALUE, SIGNED, STAGE, TAGS]

interface IPanelProps {
  fields?: IField[]
  chosenTitleField?: IField
  cardFields?: IField[]
  storedCardFieldKeys?: string[] | null
  isAutomatic?: boolean
}

async function panel(props: IPanelProps = {}) {
  const wrapper = await mountTracked(RecordsBoardCardPanel, {
    attachTo: document.body,
    props: {
      fields: props.fields ?? FIELDS,
      groupField: STAGE,
      chosenTitleField: props.chosenTitleField,
      titleField: props.chosenTitleField ?? COMPANY,
      automaticTitleField: COMPANY,
      cardFields: props.cardFields ?? [VALUE],
      storedCardFieldKeys: props.storedCardFieldKeys ?? null,
      isAutomatic: props.isAutomatic ?? true,
    },
  })
  await nextTick()
  return wrapper
}

const dialog = () => document.querySelector<HTMLElement>('[role="dialog"]')!
const checkbox = (name: string) =>
  [...dialog().querySelectorAll<HTMLLabelElement>('label')]
    .find((label) => label.textContent?.trim() === name)
    ?.querySelector('input')
const button = (name: string) =>
  [...dialog().querySelectorAll<HTMLButtonElement>('button')].find(
    (candidate) =>
      candidate.getAttribute('aria-label') === name || candidate.textContent?.trim() === name,
  )

describe('RecordsBoardCardPanel', () => {
  afterEach(unmountAll)

  it('lists the shown fields first, then the rest, never the grouping field or the title', async () => {
    await panel({ cardFields: [SIGNED, VALUE] })

    const listed = [...dialog().querySelectorAll('.base-reorder-list label')].map((label) =>
      label.textContent?.trim(),
    )
    expect(listed).toEqual(['Signed on', 'Value', 'Tags', 'Created at', 'Updated at'])
    expect(checkbox('Signed on')!.checked).toBe(true)
    expect(checkbox('Tags')!.checked).toBe(false)
  })

  it('offers Automatic, naming its field, and every field that can name records', async () => {
    await panel()

    await openWithin(dialog())

    expect(labels()).toEqual(['Automatic (Company)', 'Company', 'Value', 'Signed on', 'Stage'])
  })

  it('emits the chosen title, and none for Automatic', async () => {
    const wrapper = await panel({ chosenTitleField: VALUE, isAutomatic: false })

    await openWithin(dialog())
    await chooseLabel('Automatic (Company)')

    expect(wrapper.emitted('update:titleFieldKey')).toEqual([[null]])
  })

  it('adds a field after the shown ones and takes one away', async () => {
    const wrapper = await panel({ cardFields: [VALUE] })

    checkbox('Signed on')!.click()
    checkbox('Value')!.click()

    expect(wrapper.emitted('update:cardFieldKeys')).toEqual([[['value', 'signed_on']], [[]]])
  })

  it('reorders the shown fields only', async () => {
    const wrapper = await panel({ cardFields: [VALUE, SIGNED] })

    button('Move Value down')!.click()

    expect(wrapper.emitted('update:cardFieldKeys')).toEqual([[['signed_on', 'value']]])
    expect(button('Move Tags up')).toBeUndefined()
  })

  it('keeps the stored keys the card leaves off through an edit, in their places', async () => {
    const wrapper = await panel({
      cardFields: [VALUE, SIGNED],
      storedCardFieldKeys: ['value', 'stage', 'signed_on'],
      isAutomatic: false,
    })

    button('Move Value down')!.click()
    checkbox('Tags')!.click()

    expect(wrapper.emitted('update:cardFieldKeys')).toEqual([
      [['signed_on', 'stage', 'value']],
      [['value', 'stage', 'signed_on', 'tags']],
    ])
  })

  it('takes no more fields once the most are shown', async () => {
    const many = Array.from({ length: BOARD_CARD_FIELDS_MAX }, (_, index) =>
      textField(`field_${index}`, { name: `Field ${index}` }),
    )
    await panel({ fields: [...FIELDS, ...many], cardFields: many })

    expect(checkbox('Value')!.disabled).toBe(true)
    expect(checkbox('Field 0')!.disabled).toBe(false)
  })

  it('resets to automatic only once something was chosen', async () => {
    await panel()
    expect(button('Reset to automatic')).toBeUndefined()
    unmountAll()

    const wrapper = await panel({ cardFields: [SIGNED], isAutomatic: false })
    button('Reset to automatic')!.click()

    expect(wrapper.emitted('reset')).toHaveLength(1)
  })

  it('opens as a side drawer, closed from Done and on Escape', async () => {
    const wrapper = await panel()

    expect(document.querySelector('.base-modal--drawer')).not.toBeNull()
    button('Done')!.click()
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))

    expect(wrapper.emitted('close')).toHaveLength(2)
  })
})

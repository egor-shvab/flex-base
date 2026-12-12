import { describe, expect, it } from 'vitest'
import {
  AUTO_TITLE_KEY,
  buildTitleOptions,
  toTitleFieldKey,
  toTitleSelectValue,
} from '~/utils/record-title'
import { FIELD_KEY_PATTERN } from '#shared/constants/field'
import { asMultiple, relationField, selectField, textField } from '~~/test/fixtures'

describe('buildTitleOptions', () => {
  const company = textField('company', { name: 'Company' })
  const stage = selectField(['Won'], { key: 'stage', name: 'Stage' })
  const tags = asMultiple(selectField(['A'], { key: 'tags', name: 'Tags' }))

  it('offers Automatic, naming its field, then every field that can name records', () => {
    expect(buildTitleOptions([company, relationField(), stage, tags], company)).toEqual([
      { value: AUTO_TITLE_KEY, label: 'Automatic (Company)' },
      { value: 'company', label: 'Company' },
      { value: 'stage', label: 'Stage' },
    ])
  })

  it('says Automatic stands for none when nothing shown can name a record', () => {
    expect(buildTitleOptions([], undefined)).toEqual([
      { value: AUTO_TITLE_KEY, label: 'Automatic (none)' },
    ])
  })

  it('keeps Automatic apart from any field key', () => {
    expect(FIELD_KEY_PATTERN.test(AUTO_TITLE_KEY)).toBe(false)
  })
})

describe('toTitleSelectValue and toTitleFieldKey', () => {
  it('maps none to Automatic and back, and a field to its key', () => {
    expect(toTitleSelectValue(undefined)).toBe(AUTO_TITLE_KEY)
    expect(toTitleFieldKey(AUTO_TITLE_KEY)).toBeNull()
    expect(toTitleSelectValue(textField('company'))).toBe('company')
    expect(toTitleFieldKey('company')).toBe('company')
  })
})

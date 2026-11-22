import { describe, expect, it } from 'vitest'
import BaseInput from '~/components/ui/BaseInput.vue'
import BaseRange from '~/components/ui/BaseRange.vue'
import BaseSegmented from '~/components/ui/BaseSegmented.vue'
import BaseSelect from '~/components/ui/BaseSelect/BaseSelect.vue'
import { FIELD_TYPES, FILTER_VALUE_BY_TYPE } from '#shared/field-types/registry'
import type { TFieldType } from '#shared/types/field'
import MemberFieldSelect from '~/field-types/member/MemberFieldSelect.vue'
import RelationFieldSelect from '~/field-types/relation/RelationFieldSelect.vue'
import { FIELD_FILTERS, filterFor } from '~/field-types/registry'
import { QUERY_DEBOUNCE_MS } from '~/composables/useDebouncedModel'
import { shouldSearch } from '~/utils/select'
import {
  ALL_TYPE_FIELDS,
  asMultiple,
  booleanField,
  dateField,
  durationField,
  fileField,
  numberField,
  relationField,
  selectField,
  textField,
} from '~~/test/fixtures'

const FILTERED_TYPES = FIELD_TYPES.filter((type) => FILTER_VALUE_BY_TYPE[type] !== null)

describe('FIELD_FILTERS', () => {
  it.each([
    ['TEXT', BaseInput],
    ['EMAIL', BaseInput],
    ['PHONE', BaseInput],
    ['URL', BaseInput],
    ['JSON', BaseInput],
    ['BARCODE', BaseInput],
    ['NUMBER', BaseRange],
    ['RATING', BaseRange],
    ['DURATION', BaseRange],
    ['BOOLEAN', BaseSegmented],
    ['DATE', BaseRange],
    ['DATETIME', BaseRange],
    ['TIME', BaseRange],
    ['SELECT', BaseSelect],
    ['RELATION', RelationFieldSelect],
    ['MEMBER', MemberFieldSelect],
    ['AUTHOR', MemberFieldSelect],
  ] as const)('filters a %s with the right control', (type, component) => {
    expect(filterFor(ALL_TYPE_FIELDS[type as TFieldType]).component).toBe(component)
  })

  it('gives no control an operator to choose from', () => {
    for (const type of FILTERED_TYPES) {
      const field = ALL_TYPE_FIELDS[type]
      const props = filterFor(field).props(field)

      expect(props.operator).toBeUndefined()
      expect(props.operators).toBeUndefined()
    }
  })
})

describe('filterFor', () => {
  it('gives a multi RELATION its own list control', () => {
    const single = relationField()
    const multi = asMultiple(relationField())

    expect(filterFor(multi)).not.toBe(FIELD_FILTERS.RELATION)
    expect(filterFor(multi).props(multi).multiple).toBe(true)
    expect(filterFor(single).props(single).multiple).toBeUndefined()
  })

  it('serves a multi SELECT from the flat entry, unlike the input side', () => {
    const multi = asMultiple(selectField())

    expect(filterFor(multi)).toBe(FIELD_FILTERS.SELECT)
    expect(filterFor(selectField()).props(selectField()).multiple).toBe(true)
  })

  it('ignores multiple on a type that cannot hold several', () => {
    const field = asMultiple(textField())

    expect(filterFor(field)).toBe(FIELD_FILTERS.TEXT)
  })

  it('leaves every other type on its flat entry when widened', () => {
    for (const type of ['TEXT', 'NUMBER', 'BOOLEAN', 'DATE', 'SELECT'] as const) {
      const field = ALL_TYPE_FIELDS[type]

      expect(filterFor(asMultiple(field))).toBe(filterFor(field))
    }
  })
})

describe('adapters', () => {
  it.each(['TEXT', 'NUMBER', 'DATE', 'SELECT', 'RELATION'] as const)(
    'leaves %s unadapted, because its model is already the filter value',
    (type) => {
      const control = filterFor(ALL_TYPE_FIELDS[type])

      expect(control.toControl).toBeUndefined()
      expect(control.fromControl).toBeUndefined()
    },
  )

  it('adapts BOOLEAN, the one control whose model is a different shape', () => {
    expect(filterFor(booleanField()).toControl).toBeTypeOf('function')
    expect(filterFor(booleanField()).fromControl).toBeTypeOf('function')
  })

  describe('BOOLEAN', () => {
    const { toControl, fromControl } = filterFor(booleanField())

    it('shows a filtered value as the control’s string', () => {
      expect(toControl!(true)).toBe('true')
      expect(toControl!(false)).toBe('false')
    })

    it('shows no choice at all for an unfiltered field', () => {
      expect(toControl!(null)).toBe('')
    })

    it('reads a choice back as a boolean', () => {
      expect(fromControl!('true')).toBe(true)
      expect(fromControl!('false')).toBe(false)
    })

    it('reads a cleared control back as All', () => {
      expect(fromControl!('')).toBeNull()
      expect(fromControl!(null)).toBeNull()
      expect(fromControl!('anything else')).toBeNull()
    })

    it('round-trips every state it can be in', () => {
      for (const value of [true, false, null] as const) {
        expect(fromControl!(toControl!(value))).toBe(value)
      }
    })
  })
})

describe('DATE by precision', () => {
  const monthField = dateField('billed_in', { options: { datePrecision: 'month' } })
  const yearField = dateField('founded', { options: { datePrecision: 'year' } })

  it('ranges a month field by month and a year field by number', () => {
    expect(filterFor(monthField).props(monthField).type).toBe('month')
    expect(filterFor(yearField).props(yearField).type).toBe('number')
  })

  it('shows the stored bounds as the period they fall in', () => {
    const range = { from: '2024-03-01', to: '2024-05-31' }

    expect(filterFor(monthField).toControl!(range)).toEqual({ from: '2024-03', to: '2024-05' })
    expect(filterFor(yearField).toControl!(range)).toEqual({ from: 2024, to: 2024 })
  })

  it('runs a range from the first day of its first period to the last of its last', () => {
    expect(filterFor(monthField).fromControl!({ from: '2024-02', to: '2024-02' })).toEqual({
      from: '2024-02-01',
      to: '2024-02-29',
    })
    expect(filterFor(yearField).fromControl!({ from: 2023, to: 2024 })).toEqual({
      from: '2023-01-01',
      to: '2024-12-31',
    })
  })

  it('drops a bound that names no period rather than send it', () => {
    expect(filterFor(monthField).fromControl!({ from: '2024-13', to: '2024-0' })).toEqual({
      from: null,
      to: null,
    })
    expect(filterFor(yearField).fromControl!({ from: 24, to: null })).toEqual({
      from: null,
      to: null,
    })
  })
})

describe('a type nothing filters by', () => {
  it('has no filter control to ask for', () => {
    expect(FIELD_FILTERS.FILE).toBeNull()
    expect(() => filterFor(fileField())).toThrow('FILE fields are not filtered')
  })
})

describe('the props each control is handed', () => {
  it('always labels the control with the field name', () => {
    for (const type of FILTERED_TYPES) {
      const field = ALL_TYPE_FIELDS[type]

      expect(filterFor(field).props(field).label).toBe(field.name)
    }
  })

  it.each([selectField(), relationField()])('placeholders a clearable filter with All', (field) => {
    expect(filterFor(field).props(field).placeholder).toBe('All')
    expect(filterFor(field).props(field).clearable).toBe(true)
  })

  it.each([textField(), numberField(), dateField()])('debounces a typed filter', (field) => {
    expect(filterFor(field).props(field).debounce).toBe(QUERY_DEBOUNCE_MS)
  })

  it('leaves a picker undebounced, since a choice is not typed', () => {
    for (const field of [booleanField(), selectField(), relationField()]) {
      expect(filterFor(field).props(field).debounce).toBeUndefined()
    }
  })

  it('says what a TEXT filter does', () => {
    const field = textField()

    expect(filterFor(field).props(field).placeholder).toBe('Contains…')
    expect(filterFor(field).props(field).trim).toBe(true)
  })

  it('gives the two range filters their bound type', () => {
    expect(filterFor(numberField()).props(numberField()).type).toBe('number')
    expect(filterFor(dateField()).props(dateField()).type).toBe('date')
  })

  it('offers a BOOLEAN All plus the same two words the cell uses', () => {
    const field = booleanField()

    expect(filterFor(field).props(field).options).toEqual([
      { value: '', label: 'All' },
      { value: 'true', label: 'Yes' },
      { value: 'false', label: 'No' },
    ])
  })

  it('hands a SELECT its choices, colours and all', () => {
    const field = selectField([
      { value: 'Won', color: 'green' },
      { value: 'Lost', color: 'red' },
    ])

    expect(filterFor(field).props(field).options).toEqual([
      { value: 'Won', label: 'Won', color: 'green' },
      { value: 'Lost', label: 'Lost', color: 'red' },
    ])
  })

  it('decides a SELECT’s search box by consulting shouldSearch', () => {
    const few = selectField(['a', 'b', 'c'])
    expect(filterFor(few).props(few).searchable).toBe(shouldSearch(3))

    const many = selectField(Array.from({ length: 20 }, (_, index) => `choice ${index}`))
    expect(filterFor(many).props(many).searchable).toBe(shouldSearch(20))
  })

  it('addresses a RELATION by its field id', () => {
    const field = relationField()

    expect(filterFor(field).props(field).fieldId).toBe(field.id)
  })
})

describe('the DURATION filter', () => {
  const control = filterFor(durationField())

  it('types its bounds as text and keeps seconds in the URL', () => {
    expect(control.props(durationField()).type).toBe('text')
    expect(control.toControl?.({ from: 5400, to: null })).toEqual({ from: '1h 30m', to: null })
    expect(control.fromControl?.({ from: '90m', to: '2h' })).toEqual({ from: 5400, to: 7200 })
  })

  it('drops a bound it cannot read', () => {
    expect(control.fromControl?.({ from: 'soon', to: '' })).toEqual({ from: null, to: null })
  })
})

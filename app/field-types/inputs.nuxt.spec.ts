import { describe, expect, it } from 'vitest'
import BaseCheckbox from '~/components/ui/BaseCheckbox.vue'
import BaseInput from '~/components/ui/BaseInput.vue'
import BaseRating from '~/components/ui/BaseRating.vue'
import BaseSegmented from '~/components/ui/BaseSegmented.vue'
import BaseTextarea from '~/components/ui/BaseTextarea.vue'
import BaseSelect from '~/components/ui/BaseSelect/BaseSelect.vue'
import { isComputedField } from '#shared/field-types/computed'
import { FIELD_TYPES, MULTI_VALUE_BY_TYPE } from '#shared/field-types/registry'
import type { TFieldType } from '#shared/types/field'
import type { TFilterValue } from '#shared/types/filter'
import FileFieldInput from '~/field-types/file/FileFieldInput.vue'
import MemberFieldSelect from '~/field-types/member/MemberFieldSelect.vue'
import RelationFieldSelect from '~/field-types/relation/RelationFieldSelect.vue'
import { inputFor } from '~/field-types/registry'
import { shouldSearch } from '~/utils/select'
import {
  ALL_TYPE_FIELDS,
  asMultiple,
  authorField,
  barcodeField,
  booleanField,
  dateField,
  dateTimeField,
  durationField,
  emailField,
  fileField,
  imageField,
  jsonField,
  numberField,
  phoneField,
  ratingField,
  relationField,
  selectField,
  textField,
  timeField,
  urlField,
} from '~~/test/fixtures'

/** The types a form edits: a computed one has no input. */
const EDITED_TYPES = FIELD_TYPES.filter((type) => !isComputedField({ type }))

describe('inputFor by type', () => {
  it.each([
    ['TEXT', BaseInput],
    ['EMAIL', BaseInput],
    ['PHONE', BaseInput],
    ['URL', BaseInput],
    ['JSON', BaseTextarea],
    ['BARCODE', BaseInput],
    ['NUMBER', BaseInput],
    ['RATING', BaseRating],
    ['DURATION', BaseInput],
    ['BOOLEAN', BaseCheckbox],
    ['DATE', BaseInput],
    ['DATETIME', BaseInput],
    ['TIME', BaseInput],
    ['SELECT', BaseSelect],
    ['RELATION', RelationFieldSelect],
    ['MEMBER', MemberFieldSelect],
    ['FILE', FileFieldInput],
    ['IMAGE', FileFieldInput],
  ] as const)('edits a %s with the right control', (type, component) => {
    expect(inputFor(ALL_TYPE_FIELDS[type as TFieldType]).component).toBe(component)
  })
})

describe('inputFor', () => {
  it('keeps the same control but swaps the adapter for a multi SELECT', () => {
    const single = inputFor(selectField())
    const multi = inputFor(asMultiple(selectField()))

    expect(multi.component).toBe(single.component)
    expect(multi.fromControl).not.toBe(single.fromControl)
  })

  it('marks a multi control as multiple, and a single one not', () => {
    expect(inputFor(asMultiple(selectField())).props(asMultiple(selectField())).multiple).toBe(true)
    expect(inputFor(selectField()).props(selectField()).multiple).toBeUndefined()

    const relation = asMultiple(relationField())
    expect(inputFor(relation).props(relation).multiple).toBe(true)
  })

  it('refuses a computed type, which no form edits', () => {
    expect(() => inputFor(authorField())).toThrow('AUTHOR fields are not edited')
  })

  it('ignores multiple on a type that cannot hold several', () => {
    const field = asMultiple(textField())

    expect(inputFor(field)).toBe(inputFor(textField()))
    expect(inputFor(field).props(field).multiple).toBeUndefined()
  })

  /**
   * `MULTI_INPUTS` must be non-null exactly where `MULTI_VALUE_BY_TYPE` is true, or a multi-value
   * field falls back to the scalar input and silently drops every value but the first.
   */
  it('offers a list control for exactly the types that may hold a list', () => {
    for (const type of EDITED_TYPES) {
      const field = asMultiple(ALL_TYPE_FIELDS[type])
      const isDifferent = inputFor(field) !== inputFor(ALL_TYPE_FIELDS[type])

      expect(isDifferent).toBe(MULTI_VALUE_BY_TYPE[type])
    }
  })
})

describe('controls picked by the field’s options', () => {
  it('edits a multi-line TEXT in a textarea, trimmed like the single line', () => {
    const field = textField('notes', { options: { multiline: true } })

    expect(inputFor(field).component).toBe(BaseTextarea)
    expect(inputFor(field).props(field).trim).toBe(true)
  })

  it('hints a NUMBER’s currency or percent next to the bare number', () => {
    const price = numberField('price', { options: { numberFormat: 'currency', currency: 'EUR' } })
    const share = numberField('share', { options: { numberFormat: 'percent' } })

    expect(inputFor(price).props(price).hint).toBe('In EUR')
    expect(inputFor(share).props(share).hint).toBe('In percent: 15 means 15%')
    expect(inputFor(numberField()).props(numberField()).hint).toBeUndefined()
  })

  describe('DATE by precision', () => {
    const monthField = dateField('billed_in', { options: { datePrecision: 'month' } })
    const yearField = dateField('founded', { options: { datePrecision: 'year' } })

    it('enters a month as a month and a year as a number', () => {
      expect(inputFor(monthField).props(monthField).type).toBe('month')
      expect(inputFor(yearField).props(yearField).type).toBe('number')
    })

    it('shows a stored day as the period it falls in', () => {
      expect(inputFor(monthField).toControl('2024-03-15')).toBe('2024-03')
      expect(inputFor(yearField).toControl('2024-03-15')).toBe('2024')
      expect(inputFor(monthField).toControl(null)).toBe('')
    })

    it('stores a period as the day it starts on', () => {
      expect(inputFor(monthField).fromControl('2024-03')).toBe('2024-03-01')
      expect(inputFor(yearField).fromControl('2024')).toBe('2024-01-01')
      expect(inputFor(yearField).fromControl('')).toBeNull()
    })

    it('keeps what names no period, so the schema reports it', () => {
      expect(inputFor(monthField).fromControl('2024-3')).toBe('2024-3')
      expect(inputFor(yearField).fromControl('24')).toBe('24')
    })
  })

  describe('BOOLEAN that can be unset', () => {
    const field = booleanField('signed', { options: { canBeUnset: true } })
    const { toControl, fromControl } = inputFor(field)

    it('answers Yes, No or Not set on a segmented control', () => {
      expect(inputFor(field).component).toBe(BaseSegmented)
      expect(inputFor(field).props(field).options).toEqual([
        { value: 'true', label: 'Yes' },
        { value: 'false', label: 'No' },
        { value: '', label: 'Not set' },
      ])
    })

    it('round-trips each of the three answers', () => {
      for (const value of [true, false, null] as const) {
        expect(fromControl(toControl(value))).toBe(value)
      }
    })
  })
})

describe('the props each control is handed', () => {
  it('always labels the control with the field name', () => {
    for (const type of EDITED_TYPES) {
      const field = ALL_TYPE_FIELDS[type]

      expect(inputFor(field).props(field).label).toBe(field.name)
    }
  })

  it('gives each BaseInput variant its native type', () => {
    expect(inputFor(numberField()).props(numberField()).type).toBe('number')
    expect(inputFor(dateField()).props(dateField()).type).toBe('date')
    expect(inputFor(emailField()).props(emailField()).type).toBe('email')
    expect(inputFor(phoneField()).props(phoneField()).type).toBe('tel')
    expect(inputFor(urlField()).props(urlField()).type).toBe('url')
    expect(inputFor(dateTimeField()).props(dateTimeField()).type).toBe('datetime-local')
    expect(inputFor(timeField()).props(timeField()).type).toBe('time')
    expect(inputFor(textField()).props(textField()).type).toBeUndefined()
  })

  it('trims every type stored as typed text', () => {
    for (const field of [textField(), emailField(), phoneField(), urlField()]) {
      expect(inputFor(field).props(field).trim).toBe(true)
    }
  })

  it('keeps an email, phone or address as typed, a blank stored as null', () => {
    for (const field of [emailField(), phoneField(), urlField()]) {
      const control = inputFor(field)

      expect(control.fromControl('Anna@Example.com')).toBe('Anna@Example.com')
      expect(control.fromControl('')).toBeNull()
    }
  })

  it('hands a SELECT its choices, colours and all', () => {
    const field = selectField([
      { value: 'Won', color: 'green' },
      { value: 'Lost', color: 'red' },
    ])

    expect(inputFor(field).props(field).options).toEqual([
      { value: 'Won', label: 'Won', color: 'green' },
      { value: 'Lost', label: 'Lost', color: 'red' },
    ])
  })

  it('decides a SELECT’s search box by consulting shouldSearch', () => {
    const few = selectField(['a', 'b', 'c'])
    expect(inputFor(few).props(few).searchable).toBe(shouldSearch(3))

    const many = selectField(Array.from({ length: 20 }, (_, index) => `choice ${index}`))
    expect(inputFor(many).props(many).searchable).toBe(shouldSearch(20))
  })

  it('offers a SELECT copy for a field with no choices at all', () => {
    const field = selectField([])

    expect(inputFor(field).props(field).options).toEqual([])
    expect(inputFor(field).props(field).emptyLabel).toBe('No choices defined')
  })

  it('addresses a RELATION by its field id rather than its metadata', () => {
    const field = relationField()

    expect(inputFor(field).props(field).fieldId).toBe(field.id)
  })

  it('lets a value be taken back where a blank is meaningful', () => {
    for (const field of [selectField(), relationField()]) {
      expect(inputFor(field).props(field).clearable).toBe(true)
    }
  })
})

describe('the adapters', () => {
  describe('FILE and IMAGE', () => {
    it('hold one file id, or a list of them when the field holds several', () => {
      const single = inputFor(fileField())
      const multi = inputFor(asMultiple(fileField()))

      expect(single.fromControl('fil_1')).toBe('fil_1')
      expect(single.fromControl('')).toBeNull()
      expect(multi.toControl('fil_1')).toEqual(['fil_1'])
      expect(multi.props(asMultiple(fileField())).multiple).toBe(true)
    })

    it('cap an image at its own size, and offer only image formats', () => {
      const props = inputFor(imageField()).props(imageField())

      expect(props.maxBytes).toBeLessThan(
        inputFor(fileField()).props(fileField()).maxBytes as number,
      )
      expect(props.accept).toBe('image/png,image/jpeg,image/gif,image/webp')
    })
  })

  describe('JSON', () => {
    const control = inputFor(jsonField())

    it('is edited in the machine face', () => {
      expect(control.props(jsonField()).mono).toBe(true)
    })

    it('stores what parses indented two spaces, and keeps the rest for the schema', () => {
      expect(control.fromControl('{"seats":12,"tags":["a"]}')).toBe(
        JSON.stringify({ seats: 12, tags: ['a'] }, null, 2),
      )
      expect(control.fromControl('{seats: 12}')).toBe('{seats: 12}')
      expect(control.fromControl('  ')).toBeNull()
    })
  })

  describe('BARCODE', () => {
    it('hints at what its format takes', () => {
      const ean = barcodeField('asset_tag', { options: { barcodeFormat: 'ean13' } })

      expect(inputFor(ean).props(ean).hint).toBe('13 digits, the last one a check digit.')
      expect(inputFor(barcodeField()).props(barcodeField()).hint).toBeUndefined()
    })
  })

  describe('RATING', () => {
    const control = inputFor(ratingField())

    it('passes a score through and reads anything else as unrated', () => {
      expect(control.toControl(4)).toBe(4)
      expect(control.toControl('4')).toBeNull()
      expect(control.fromControl(4)).toBe(4)
      expect(control.fromControl(null)).toBeNull()
    })

    it('draws as many stars as the field’s highest score', () => {
      const field = ratingField('score', { options: { ratingMax: 10 } })

      expect(inputFor(field).props(field).max).toBe(10)
    })
  })

  describe('DURATION', () => {
    const control = inputFor(durationField())

    it('shows stored seconds as hours and minutes', () => {
      expect(control.toControl(9000)).toBe('2h 30m')
      expect(control.toControl(null)).toBe('')
    })

    it('stores what was typed as seconds', () => {
      expect(control.fromControl('90')).toBe(5400)
      expect(control.fromControl('2:30')).toBe(9000)
      expect(control.fromControl('  ')).toBeNull()
    })

    it('keeps unparseable input, and shows it back, so the schema can reject it', () => {
      expect(control.fromControl('soon')).toBe('soon')
      expect(control.toControl('soon')).toBe('soon')
    })
  })

  describe('blankIsNull, shared by TEXT, DATE and SELECT', () => {
    it.each([textField(), dateField(), selectField()])('reads a stored value in', (field) => {
      const { toControl } = inputFor(field)

      expect(toControl('stored')).toBe('stored')
      expect(toControl(null)).toBe('')
      expect(toControl(42)).toBe('')
      expect(toControl(['a'])).toBe('')
    })

    it.each([textField(), dateField(), selectField()])('writes a blank back as null', (field) => {
      const { fromControl } = inputFor(field)

      expect(fromControl('typed')).toBe('typed')
      expect(fromControl('')).toBeNull()
      expect(fromControl(null)).toBeNull()
    })
  })

  describe('NUMBER', () => {
    const { toControl, fromControl } = inputFor(numberField())

    it('shows a stored number as text', () => {
      expect(toControl(42)).toBe('42')
      expect(toControl(0)).toBe('0')
      expect(toControl(-4.5)).toBe('-4.5')
    })

    it('shows nothing for a value it cannot render', () => {
      expect(toControl(null)).toBe('')
      expect(toControl(['a'])).toBe('')
    })

    it('parses what the user typed', () => {
      expect(fromControl('42')).toBe(42)
      expect(fromControl('4.5')).toBe(4.5)
      expect(fromControl('-7')).toBe(-7)
      expect(fromControl('  42  ')).toBe(42)
    })

    it('treats an empty or whitespace-only field as no value', () => {
      expect(fromControl('')).toBeNull()
      expect(fromControl('   ')).toBeNull()
      expect(fromControl(null)).toBeNull()
    })

    it('keeps unparseable input so the schema can reject it', () => {
      expect(fromControl('abc')).toBe('abc')
      expect(fromControl('12abc')).toBe('12abc')
    })
  })

  describe('BOOLEAN', () => {
    const { toControl, fromControl } = inputFor(booleanField())

    it('is true only for a strict true, in both directions', () => {
      expect(toControl(true)).toBe(true)
      expect(fromControl(true)).toBe(true)

      for (const value of [false, null, '', 'true', 1] as const) {
        expect(toControl(value)).toBe(false)
        expect(fromControl(value)).toBe(false)
      }
    })
  })

  describe('listValue, shared by every multi-value control', () => {
    const { toControl, fromControl } = inputFor(asMultiple(selectField()))

    it('passes a stored list straight through', () => {
      expect(toControl(['a', 'b'])).toEqual(['a', 'b'])
      expect(fromControl(['a', 'b'])).toEqual(['a', 'b'])
    })

    it('wraps a bare string left over from before the field was widened', () => {
      expect(toControl('a')).toEqual(['a'])
      expect(fromControl('a')).toEqual(['a'])
    })

    it('reads a blank as an empty list', () => {
      for (const value of ['', null] as const) {
        expect(toControl(value)).toEqual([])
        expect(fromControl(value)).toEqual([])
      }
    })

    it('is symmetric, so a round trip changes nothing', () => {
      const stored: TFilterValue[] = [['a', 'b'], 'a', '', null]

      for (const value of stored) {
        expect(fromControl(toControl(value))).toEqual(fromControl(value))
      }
    })
  })
})

import { describe, expect, it } from 'vitest'
import { buildRecordSchema } from '#shared/validation/record'
import { asMultiple, memberField } from '~~/test/fixtures'

describe('a MEMBER value', () => {
  it('is a user id, or several when the field holds several', () => {
    expect(buildRecordSchema([memberField()]).safeParse({ lead: 'usr_anna' }).success).toBe(true)
    expect(
      buildRecordSchema([asMultiple(memberField())]).safeParse({ lead: ['usr_anna', 'usr_bo'] })
        .success,
    ).toBe(true)
  })

  it('may be left blank, unless required', () => {
    expect(buildRecordSchema([memberField()]).safeParse({ lead: '' }).data).toEqual({ lead: null })
    expect(
      buildRecordSchema([memberField('lead', { name: 'Lead', required: true })]).safeParse({
        lead: '',
      }).error?.issues[0]?.message,
    ).toBe('Lead is required')
  })
})

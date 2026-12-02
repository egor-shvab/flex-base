import { describe, expect, it } from 'vitest'
import { URL_MAX_LENGTH } from '#shared/field-types/url'
import { buildRecordSchema } from '#shared/validation/record'
import { urlField } from '~~/test/fixtures'

const schema = buildRecordSchema([urlField()])

const parse = (website: unknown) => schema.safeParse({ website })

describe('a URL value', () => {
  it('takes an http or https address, stored as typed', () => {
    expect(parse(' https://acme.example/pricing?plan=team ').data).toEqual({
      website: 'https://acme.example/pricing?plan=team',
    })
    expect(parse('http://localhost:3000').success).toBe(true)
  })

  it('refuses every other scheme, since the value becomes a link', () => {
    for (const website of [
      'javascript:alert(1)',
      'JavaScript:alert(1)',
      'data:text/html,<script>alert(1)</script>',
      'ftp://files.acme.example',
      'mailto:anna@acme.example',
    ]) {
      expect(parse(website).error?.issues[0]?.message).toBe(
        'Enter a web address starting with http:// or https://',
      )
    }
  })

  it('refuses an address with no scheme rather than guessing one', () => {
    expect(parse('acme.example').success).toBe(false)
  })

  it('is held to its length', () => {
    expect(parse(`https://acme.example/${'a'.repeat(URL_MAX_LENGTH)}`).success).toBe(false)
  })
})

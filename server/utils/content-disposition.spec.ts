import { describe, expect, it } from 'vitest'
import { buildContentDisposition } from '#server/utils/content-disposition'

describe('buildContentDisposition', () => {
  it('names a plain file as given, inline or as an attachment', () => {
    expect(buildContentDisposition('report.pdf', false)).toBe(
      `attachment; filename="report.pdf"; filename*=UTF-8''report.pdf`,
    )
    expect(buildContentDisposition('photo.png', true)).toMatch(/^inline; /)
  })

  it('keeps quotes and backslashes out of the quoted name, and in the encoded one', () => {
    expect(buildContentDisposition('a"b\\c.txt', false)).toBe(
      `attachment; filename="a_b_c.txt"; filename*=UTF-8''a%22b%5Cc.txt`,
    )
  })

  it('carries a name in any script through the encoded form alone', () => {
    expect(buildContentDisposition('отчёт.pdf', false)).toBe(
      `attachment; filename="_____.pdf"; filename*=UTF-8''%D0%BE%D1%82%D1%87%D1%91%D1%82.pdf`,
    )
  })

  it('can be broken by no line break, and encodes what RFC 5987 reserves', () => {
    const header = buildContentDisposition("it's (1)*\r\nSet-Cookie: x", false)

    expect(header).not.toMatch(/[\r\n]/)
    expect(header).toContain(`filename*=UTF-8''it%27s%20%281%29%2A%0D%0ASet-Cookie%3A%20x`)
  })
})

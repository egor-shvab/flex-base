import { describe, expect, it } from 'vitest'
import { findImageType } from '#server/utils/image-type'

const bytes = (...values: (number | string)[]) =>
  new Uint8Array(
    values.flatMap((value) =>
      typeof value === 'string' ? [...value].map((character) => character.charCodeAt(0)) : [value],
    ),
  )

describe('findImageType', () => {
  it('reads each accepted format from its own signature', () => {
    expect(findImageType(bytes(0x89, 'PNG', 0x0d, 0x0a, 0x1a, 0x0a, 0))).toBe('image/png')
    expect(findImageType(bytes(0xff, 0xd8, 0xff, 0xe0))).toBe('image/jpeg')
    expect(findImageType(bytes('GIF89a', 1))).toBe('image/gif')
    expect(findImageType(bytes('GIF87a'))).toBe('image/gif')
    expect(findImageType(bytes('RIFF', 0, 0, 0, 0, 'WEBPVP8 '))).toBe('image/webp')
  })

  it('refuses SVG, which is text and can carry script, whatever it claims', () => {
    expect(findImageType(bytes('<svg xmlns="http://www.w3.org/2000/svg">'))).toBeUndefined()
    expect(findImageType(bytes('<?xml version="1.0"?><svg/>'))).toBeUndefined()
  })

  it('refuses anything else, an empty file included', () => {
    expect(findImageType(bytes('%PDF-1.7'))).toBeUndefined()
    expect(findImageType(bytes('RIFF', 0, 0, 0, 0, 'WAVE'))).toBeUndefined()
    expect(findImageType(new Uint8Array())).toBeUndefined()
  })
})

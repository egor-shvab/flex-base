import { describe, expect, it } from 'vitest'
import { formatWebAddress, isWebAddress, toPhoneHref } from '~/utils/links'

describe('toPhoneHref', () => {
  it('keeps the digits and a leading plus', () => {
    expect(toPhoneHref('+44 (20) 7946-0018')).toBe('tel:+442079460018')
    expect(toPhoneHref('020.7946.0018')).toBe('tel:02079460018')
  })
})

describe('isWebAddress', () => {
  it('holds for http and https only', () => {
    expect(isWebAddress('https://acme.example')).toBe(true)
    expect(isWebAddress('HTTP://acme.example')).toBe(true)
    expect(isWebAddress('javascript:alert(1)')).toBe(false)
    expect(isWebAddress('data:text/html,x')).toBe(false)
    expect(isWebAddress('acme.example')).toBe(false)
  })
})

describe('formatWebAddress', () => {
  it('shows the host and the path, never the scheme', () => {
    expect(formatWebAddress('https://acme.example/pricing?plan=team#faq')).toBe(
      'acme.example/pricing?plan=team#faq',
    )
  })

  it('drops a bare root path and keeps a port', () => {
    expect(formatWebAddress('https://acme.example/')).toBe('acme.example')
    expect(formatWebAddress('http://localhost:3000')).toBe('localhost:3000')
  })

  it('shows anything else as it is', () => {
    expect(formatWebAddress('javascript:alert(1)')).toBe('javascript:alert(1)')
  })
})

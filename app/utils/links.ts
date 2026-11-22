import { WEB_ADDRESS_PROTOCOL } from '#shared/field-types/url'

/** A dialler takes digits and a leading `+`; the spaces and brackets are for people. */
export function toPhoneHref(phone: string): string {
  return `tel:${phone.replace(/[^\d+]/g, '')}`
}

function findWebUrl(address: string): URL | undefined {
  const url = URL.canParse(address) ? new URL(address) : undefined

  return url !== undefined && WEB_ADDRESS_PROTOCOL.test(url.protocol.slice(0, -1)) ? url : undefined
}

export function isWebAddress(address: string): boolean {
  return findWebUrl(address) !== undefined
}

/** Host and path, the part a reader recognises; the scheme and a bare `/` say nothing. */
export function formatWebAddress(address: string): string {
  const url = findWebUrl(address)
  if (url === undefined) return address

  const path = `${url.pathname}${url.search}${url.hash}`

  return path === '/' ? url.host : `${url.host}${path}`
}

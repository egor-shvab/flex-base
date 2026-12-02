import { IncomingMessage, ServerResponse } from 'node:http'
import { Socket } from 'node:net'
import { createEvent, type H3Event } from 'h3'
import { describe, expect, it } from 'vitest'
import { assertBodyWithin, isUploadPath } from '#server/utils/request-body'

function eventWith(headers: Record<string, string>): H3Event {
  const request = new IncomingMessage(new Socket())
  request.method = 'POST'
  Object.assign(request.headers, headers)
  return createEvent(request, new ServerResponse(request))
}

const check = (headers: Record<string, string>) => () =>
  assertBodyWithin(eventWith(headers), 100, 'Too large')

describe('assertBodyWithin', () => {
  it('lets a body up to the cap through', () => {
    expect(check({ 'content-length': '100' })).not.toThrow()
  })

  it('refuses a declared length past the cap with a 413, before reading anything', () => {
    expect(check({ 'content-length': '101' })).toThrow(
      expect.objectContaining({ statusCode: 413, statusMessage: 'Too large' }),
    )
  })

  it('refuses chunked encoding, which declares no length to cap', () => {
    expect(check({ 'transfer-encoding': 'chunked' })).toThrow(
      expect.objectContaining({ statusCode: 411 }),
    )
  })

  it('lets a request with no body at all through', () => {
    expect(check({})).not.toThrow()
  })
})

describe('assertBodyWithin, where a length is required', () => {
  it('refuses a body that declares none with a 411, chunked or not', () => {
    expect(() => assertBodyWithin(eventWith({}), 100, 'Too large', true)).toThrow(
      expect.objectContaining({ statusCode: 411 }),
    )
  })

  it('still caps the declared length', () => {
    expect(() =>
      assertBodyWithin(eventWith({ 'content-length': '101' }), 100, 'Too large', true),
    ).toThrow(expect.objectContaining({ statusCode: 413 }))
  })
})

describe('isUploadPath', () => {
  it('matches a field’s upload path and nothing beside it', () => {
    expect(isUploadPath('/api/workspaces/k3f/tables/1/fields/fld_1/files')).toBe(true)
    expect(isUploadPath('/api/workspaces/k3f/tables/1/fields/fld_1/files?x=1')).toBe(true)
    expect(isUploadPath('/api/workspaces/k3f/tables/1/fields/fld_1/files/extra')).toBe(false)
    expect(isUploadPath('/api/workspaces/k3f/tables/1/records')).toBe(false)
  })
})

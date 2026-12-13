import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { defineComponent, h, nextTick } from 'vue'
import { useCookieFlag } from '~/composables/useCookieFlag'
import { useDenseView } from '~/composables/useDenseView'
import { useNavRail } from '~/composables/useNavRail'
import { mountTracked, unmountAll } from '~~/test/mount'

const COOKIE_NAMES = ['fb-test-flag', 'fb-nav-rail', 'fb-dense-view']

function clearCookies() {
  for (const name of COOKIE_NAMES) document.cookie = `${name}=; Max-Age=0; path=/`
}

async function host<T>(use: () => T): Promise<T> {
  let used!: T

  await mountTracked(
    defineComponent({
      setup() {
        used = use()
        return () => h('div')
      },
    }),
  )

  return used
}

describe('useCookieFlag', () => {
  beforeEach(clearCookies)

  afterEach(() => {
    unmountAll()
    clearCookies()
  })

  it('starts off when no choice was stored', async () => {
    const { isEnabled } = await host(() => useCookieFlag('fb-test-flag'))

    expect(isEnabled.value).toBe(false)
  })

  it('reads back a choice made on an earlier visit', async () => {
    document.cookie = 'fb-test-flag=true; path=/'

    const { isEnabled } = await host(() => useCookieFlag('fb-test-flag'))

    expect(isEnabled.value).toBe(true)
  })

  it('turns on and off, storing each choice in the cookie', async () => {
    const { isEnabled, toggle } = await host(() => useCookieFlag('fb-test-flag'))

    toggle()
    await nextTick()
    expect(isEnabled.value).toBe(true)
    expect(document.cookie).toContain('fb-test-flag=true')

    toggle()
    await nextTick()
    expect(isEnabled.value).toBe(false)
    expect(document.cookie).toContain('fb-test-flag=false')
  })

  it.each([
    ['the sidebar rail', 'fb-nav-rail', () => useNavRail().toggleNavRail],
    ['the compact view', 'fb-dense-view', () => useDenseView().toggleDenseView],
  ])('keeps %s in a cookie of its own', async (_label, cookieName, useToggle) => {
    const toggle = await host(useToggle)

    toggle()
    await nextTick()

    expect(document.cookie).toContain(`${cookieName}=true`)
  })
})

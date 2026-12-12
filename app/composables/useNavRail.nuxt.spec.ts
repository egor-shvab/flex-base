import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { defineComponent, h, nextTick } from 'vue'
import { useNavRail } from '~/composables/useNavRail'
import { mountTracked, unmountAll } from '~~/test/mount'

function clearNavRailCookie() {
  document.cookie = 'fb-nav-rail=; Max-Age=0; path=/'
}

async function hostNavRail() {
  let navRail!: ReturnType<typeof useNavRail>

  await mountTracked(
    defineComponent({
      setup() {
        navRail = useNavRail()
        return () => h('div')
      },
    }),
  )

  return navRail
}

describe('useNavRail', () => {
  beforeEach(clearNavRailCookie)

  afterEach(() => {
    unmountAll()
    clearNavRailCookie()
  })

  it('starts docked wide when no choice was stored', async () => {
    const { isNavRail } = await hostNavRail()

    expect(isNavRail.value).toBe(false)
  })

  it('reads back a rail chosen on an earlier visit', async () => {
    document.cookie = 'fb-nav-rail=true; path=/'

    const { isNavRail } = await hostNavRail()

    expect(isNavRail.value).toBe(true)
  })

  it('folds and unfolds, storing each choice in the cookie', async () => {
    const { isNavRail, toggleNavRail } = await hostNavRail()

    toggleNavRail()
    await nextTick()
    expect(isNavRail.value).toBe(true)
    expect(document.cookie).toContain('fb-nav-rail=true')

    toggleNavRail()
    await nextTick()
    expect(isNavRail.value).toBe(false)
    expect(document.cookie).toContain('fb-nav-rail=false')
  })
})

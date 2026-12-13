import { afterEach, describe, expect, it } from 'vitest'
import { defineComponent, h, ref } from 'vue'
import { provideShellNav, useShellNav } from '~/composables/useShellNav'
import type { IShellNav } from '~/composables/useShellNav'
import { mountTracked, unmountAll } from '~~/test/mount'

async function hostShellNav(provided: IShellNav | null) {
  let shellNav: IShellNav | undefined

  const Page = defineComponent({
    setup() {
      shellNav = useShellNav()
      return () => h('div')
    },
  })

  await mountTracked(
    defineComponent({
      setup() {
        if (provided) provideShellNav(provided)
        return () => h(Page)
      },
    }),
  )

  return shellNav
}

describe('useShellNav', () => {
  afterEach(unmountAll)

  it('hands a page the sidebar the shell provides', async () => {
    const isNavOpen = ref(false)
    const toggleNav = () => (isNavOpen.value = !isNavOpen.value)

    const shellNav = await hostShellNav({ isNavOpen, toggleNav })
    shellNav?.toggleNav()

    expect(shellNav?.isNavOpen.value).toBe(true)
  })

  it('is absent outside the shell', async () => {
    expect(await hostShellNav(null)).toBeUndefined()
  })
})

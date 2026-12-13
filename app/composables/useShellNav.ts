import { inject, provide } from 'vue'
import type { InjectionKey, Ref } from 'vue'

export interface IShellNav {
  isNavOpen: Readonly<Ref<boolean>>
  toggleNav: () => void
}

const SHELL_NAV_KEY: InjectionKey<IShellNav> = Symbol('shell-nav')

/** The shell's off-canvas sidebar, for a page whose own bar stands in for the shell's header. */
export function provideShellNav(shellNav: IShellNav) {
  provide(SHELL_NAV_KEY, shellNav)
}

/** `undefined` outside the shell, where there is no sidebar to open. */
export function useShellNav(): IShellNav | undefined {
  return inject(SHELL_NAV_KEY, undefined)
}

import { useCookieFlag } from '~/composables/useCookieFlag'

/** Whether the caller folded the sidebar into its rail. */
export function useNavRail() {
  const { isEnabled, toggle } = useCookieFlag('fb-nav-rail')
  return { isNavRail: isEnabled, toggleNavRail: toggle }
}

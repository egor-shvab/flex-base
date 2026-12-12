import { computed } from 'vue'
import { useCookie } from '#imports'

const NAV_RAIL_COOKIE = 'fb-nav-rail'
const NAV_RAIL_MAX_AGE_SECONDS = 60 * 60 * 24 * 365

/**
 * Whether the caller folded the sidebar into its rail. A cookie, so the server renders the width
 * the caller left: stored in the browser, a folded sidebar would open wide and then jump.
 */
export function useNavRail() {
  const cookie = useCookie<boolean>(NAV_RAIL_COOKIE, {
    default: () => false,
    maxAge: NAV_RAIL_MAX_AGE_SECONDS,
    sameSite: 'lax',
  })

  const isNavRail = computed(() => cookie.value === true)

  function toggleNavRail() {
    cookie.value = !isNavRail.value
  }

  return { isNavRail, toggleNavRail }
}

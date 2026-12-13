import { computed } from 'vue'
import { useCookie } from '#imports'

const COOKIE_FLAG_MAX_AGE_SECONDS = 60 * 60 * 24 * 365

/**
 * A presentation choice the caller made on this browser, off until they make it. A cookie, so the
 * server renders what they left: stored in the browser alone, the page would draw the default and
 * then jump.
 */
export function useCookieFlag(cookieName: string) {
  const cookie = useCookie<boolean>(cookieName, {
    default: () => false,
    maxAge: COOKIE_FLAG_MAX_AGE_SECONDS,
    sameSite: 'lax',
  })

  const isEnabled = computed(() => cookie.value === true)

  function toggle() {
    cookie.value = !isEnabled.value
  }

  return { isEnabled, toggle }
}

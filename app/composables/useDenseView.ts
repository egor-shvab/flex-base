import { useCookieFlag } from '~/composables/useCookieFlag'

/**
 * Whether the caller chose the records page's compact view: one row of smaller controls, the rest
 * of the window for the view. Kept on this browser only, unlike the view itself.
 */
export function useDenseView() {
  const { isEnabled, toggle } = useCookieFlag('fb-dense-view')
  return { isDenseView: isEnabled, toggleDenseView: toggle }
}

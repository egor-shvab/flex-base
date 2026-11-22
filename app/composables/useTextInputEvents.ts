import type { Ref } from 'vue'

interface ITextInputEvents {
  onInput: (event: Event) => void
  onCompositionStart: () => void
  onCompositionEnd: (event: Event) => void
}

/**
 * A text control's listeners, writing what is typed to `draft`. Not `v-model`, which would rewrite
 * `1.50` as `1.5` mid-typing; its guard against writing a half-composed IME string is kept here.
 */
export function useTextInputEvents(draft: Ref<string>): ITextInputEvents {
  let isComposing = false

  function onInput(event: Event) {
    if (isComposing) return
    draft.value = (event.target as HTMLInputElement | HTMLTextAreaElement).value
  }

  return {
    onInput,
    onCompositionStart: () => (isComposing = true),
    onCompositionEnd: (event) => {
      isComposing = false
      onInput(event)
    },
  }
}

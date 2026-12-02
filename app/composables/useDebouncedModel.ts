import { ref, watch, type Ref } from 'vue'

export const QUERY_DEBOUNCE_MS = 300

interface IDebouncedModelOptions<TValue> {
  delay?: number
  normalize?: (value: TValue) => TValue
  /**
   * The control the draft is typed into. While it has focus the draft is the user's: a model
   * arriving then — a parsed `90m` echoing back as `1h 30m` — waits for its blur.
   */
  editedIn?: Ref<HTMLElement | null>
}

interface IDebouncedWrite {
  schedule: () => void
  flush: () => boolean
}

function debounce(callback: () => void, delay: number): IDebouncedWrite {
  let timer: ReturnType<typeof setTimeout> | undefined

  return {
    schedule: () => {
      clearTimeout(timer)
      timer = setTimeout(() => {
        timer = undefined
        callback()
      }, delay)
    },
    flush: () => {
      if (timer === undefined) return false

      clearTimeout(timer)
      timer = undefined
      callback()
      return true
    },
  }
}

export function useDebouncedModel<TValue>(
  model: Ref<TValue>,
  options: IDebouncedModelOptions<TValue> = {},
): Ref<TValue> {
  const { delay = QUERY_DEBOUNCE_MS, normalize, editedIn } = options

  const draft = ref(model.value) as Ref<TValue>
  let hasDeferredModel = false

  const isEditing = () =>
    editedIn?.value != null && editedIn.value === editedIn.value.ownerDocument.activeElement

  watch(model, (value) => {
    if (isEditing()) {
      hasDeferredModel = true
      return
    }
    draft.value = value
  })

  const write = () => {
    model.value = normalize ? normalize(draft.value) : draft.value
  }

  // Deferring a zero delay by a tick would lag every undebounced consumer by a frame
  const pending = delay > 0 ? debounce(write, delay) : undefined

  watch(draft, (value) => {
    // A draft agreeing with the model is an outside change echoing back
    if ((normalize ? normalize(value) : value) === model.value) return

    if (pending) pending.schedule()
    else write()
  })

  /** A write still pending goes now, and its echo lands unblocked; else a deferred model shows. */
  function settle() {
    if (pending?.flush()) {
      hasDeferredModel = false
      return
    }
    if (!hasDeferredModel) return

    hasDeferredModel = false
    draft.value = model.value
  }

  if (editedIn) {
    watch(
      editedIn,
      (element, _previous, onCleanup) => {
        element?.addEventListener('blur', settle)
        onCleanup(() => element?.removeEventListener('blur', settle))
      },
      { immediate: true },
    )
  }

  return draft
}

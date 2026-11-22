import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { effectScope, nextTick, ref } from 'vue'
import type { Ref } from 'vue'
import { QUERY_DEBOUNCE_MS, useDebouncedModel } from '~/composables/useDebouncedModel'

interface IOptions {
  delay?: number
  normalize?: (value: string) => string
}

async function withModel(
  initial: string,
  options: IOptions,
  run: (model: Ref<string>, draft: Ref<string>) => Promise<void>,
) {
  const scope = effectScope()
  const model = ref(initial)

  try {
    const draft = scope.run(() => useDebouncedModel(model, options))!
    await run(model, draft)
  } finally {
    scope.stop()
  }
}

describe('useDebouncedModel', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  it('starts as a copy of the model', async () => {
    await withModel('initial', {}, async (model, draft) => {
      expect(draft.value).toBe('initial')
      expect(model.value).toBe('initial')
    })
  })

  it('collapses a burst of edits into a single write', async () => {
    await withModel('', {}, async (model, draft) => {
      for (const value of ['a', 'ab', 'abc']) {
        draft.value = value
        await nextTick()
        vi.advanceTimersByTime(100)
      }

      expect(model.value).toBe('')

      vi.advanceTimersByTime(QUERY_DEBOUNCE_MS)
      expect(model.value).toBe('abc')
    })
  })

  it('defaults to the house query delay', async () => {
    await withModel('', {}, async (model, draft) => {
      draft.value = 'typed'
      await nextTick()

      vi.advanceTimersByTime(QUERY_DEBOUNCE_MS - 1)
      expect(model.value).toBe('')

      vi.advanceTimersByTime(1)
      expect(model.value).toBe('typed')
    })
  })

  it('honours a custom delay', async () => {
    await withModel('', { delay: 50 }, async (model, draft) => {
      draft.value = 'typed'
      await nextTick()

      vi.advanceTimersByTime(50)
      expect(model.value).toBe('typed')
    })
  })

  it('writes through without a timer when the delay is 0', async () => {
    await withModel('', { delay: 0 }, async (model, draft) => {
      draft.value = 'typed'
      await nextTick()

      expect(model.value).toBe('typed')
    })
  })

  it('applies normalize on the way to the model but leaves the draft alone', async () => {
    await withModel('', { normalize: (value) => value.trim() }, async (model, draft) => {
      draft.value = '  spaced  '
      await nextTick()
      vi.advanceTimersByTime(300)

      expect(model.value).toBe('spaced')
      expect(draft.value).toBe('  spaced  ')
    })
  })

  it('pushes an outside model change into the draft', async () => {
    await withModel('initial', {}, async (model, draft) => {
      model.value = 'from elsewhere'
      await nextTick()

      expect(draft.value).toBe('from elsewhere')
    })
  })

  it('does not re-schedule a write when the model pushed the value in', async () => {
    await withModel('initial', {}, async (model, draft) => {
      model.value = 'from elsewhere'
      await nextTick()
      expect(draft.value).toBe('from elsewhere')

      model.value = 'newer still'
      await nextTick()
      vi.advanceTimersByTime(300)

      expect(model.value).toBe('newer still')
    })
  })

  it('writes nothing when the draft normalizes back to the model value', async () => {
    await withModel('word', { normalize: (value) => value.trim() }, async (model, draft) => {
      draft.value = 'word '
      await nextTick()
      vi.advanceTimersByTime(300)

      expect(model.value).toBe('word')
      expect(draft.value).toBe('word ')
    })
  })

  it('stops tracking the model once its scope is disposed', async () => {
    const scope = effectScope()
    const model = ref('initial')
    const draft = scope.run(() => useDebouncedModel(model))!

    scope.stop()

    model.value = 'from elsewhere'
    await nextTick()

    expect(draft.value).toBe('initial')
  })
})

describe('useDebouncedModel — while the control has focus', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  /** The two things the composable asks of the control: who has focus, and its blur. */
  class FakeControl extends EventTarget {
    ownerDocument: { activeElement: unknown } = { activeElement: null }

    focus() {
      this.ownerDocument.activeElement = this
    }

    blur() {
      this.ownerDocument.activeElement = null
      this.dispatchEvent(new Event('blur'))
    }
  }

  async function withControl(
    delay: number,
    run: (model: Ref<string>, draft: Ref<string>, control: FakeControl) => Promise<void>,
  ) {
    const scope = effectScope()
    const model = ref('')
    const control = new FakeControl()
    const editedIn = ref(control as unknown as HTMLElement)

    try {
      const draft = scope.run(() => useDebouncedModel(model, { delay, editedIn }))!
      await nextTick()
      await run(model, draft, control)
    } finally {
      scope.stop()
    }
  }

  it('holds a model arriving mid-typing until blur, then shows it', async () => {
    await withControl(0, async (model, draft, control) => {
      control.focus()
      draft.value = '90'
      await nextTick()
      model.value = '1h 30m'
      await nextTick()

      expect(draft.value).toBe('90')

      control.blur()
      expect(draft.value).toBe('1h 30m')
    })
  })

  it('sends a debounced write on blur, and takes its echo once unfocused', async () => {
    await withControl(QUERY_DEBOUNCE_MS, async (model, draft, control) => {
      control.focus()
      draft.value = '90'
      await nextTick()

      control.blur()
      expect(model.value).toBe('90')

      model.value = '1h 30m'
      await nextTick()
      expect(draft.value).toBe('1h 30m')

      vi.advanceTimersByTime(QUERY_DEBOUNCE_MS)
      expect(model.value).toBe('1h 30m')
    })
  })

  it('takes an outside change at once when the control is not focused', async () => {
    await withControl(0, async (model, draft) => {
      model.value = 'from elsewhere'
      await nextTick()

      expect(draft.value).toBe('from elsewhere')
    })
  })

  it('stops listening to a control that is replaced', async () => {
    const scope = effectScope()
    const model = ref('')
    const first = new FakeControl()
    const editedIn = ref<HTMLElement | null>(first as unknown as HTMLElement)

    try {
      const draft = scope.run(() => useDebouncedModel(model, { delay: 0, editedIn }))!
      editedIn.value = null
      await nextTick()

      first.focus()
      model.value = 'arrived'
      await nextTick()
      first.blur()

      expect(draft.value).toBe('arrived')
    } finally {
      scope.stop()
    }
  })
})

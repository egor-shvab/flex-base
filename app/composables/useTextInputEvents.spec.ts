import { describe, expect, it } from 'vitest'
import { ref } from 'vue'
import { useTextInputEvents } from '~/composables/useTextInputEvents'

function inputEvent(value: string): Event {
  return { target: { value } } as unknown as Event
}

describe('useTextInputEvents', () => {
  it('writes what is typed to the draft', () => {
    const draft = ref('')
    const events = useTextInputEvents(draft)

    events.onInput(inputEvent('Acme'))

    expect(draft.value).toBe('Acme')
  })

  it('holds back a half-composed string and writes the composed one', () => {
    const draft = ref('')
    const events = useTextInputEvents(draft)

    events.onCompositionStart()
    events.onInput(inputEvent('n'))
    expect(draft.value).toBe('')

    events.onCompositionEnd(inputEvent('日本'))
    expect(draft.value).toBe('日本')

    events.onInput(inputEvent('日本語'))
    expect(draft.value).toBe('日本語')
  })
})

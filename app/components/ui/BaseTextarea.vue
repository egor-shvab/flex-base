<template>
  <BaseField
    :id="id"
    v-slot="{ describedBy }"
    class="base-textarea"
    :label="label"
    :label-for="id"
    :error="error"
    :hint="hint"
  >
    <textarea
      :id="id"
      ref="inputRef"
      :value="draft"
      class="base-textarea__input"
      :class="{ 'base-textarea__input--invalid': error }"
      :rows="rows"
      :placeholder="placeholder"
      :aria-invalid="error ? true : undefined"
      :aria-describedby="describedBy"
      @input="onInput"
      @compositionstart="onCompositionStart"
      @compositionend="onCompositionEnd"
    />
  </BaseField>
</template>

<script setup lang="ts">
import { useTemplateRef } from 'vue'
import { useDebouncedModel } from '~/composables/useDebouncedModel'
import { useTextInputEvents } from '~/composables/useTextInputEvents'

const props = withDefaults(
  defineProps<{
    id: string
    label?: string
    placeholder?: string
    error?: string
    hint?: string
    rows?: number
    trim?: boolean
  }>(),
  {
    label: undefined,
    placeholder: undefined,
    error: undefined,
    hint: undefined,
    rows: 4,
    trim: false,
  },
)

const model = defineModel<string>({ default: '' })

const inputRef = useTemplateRef<HTMLTextAreaElement>('inputRef')

const draft = useDebouncedModel(model, {
  delay: 0,
  editedIn: inputRef,
  normalize: (value) => (props.trim ? value.trim() : value),
})

const { onInput, onCompositionStart, onCompositionEnd } = useTextInputEvents(draft)
</script>

<style lang="scss" scoped>
.base-textarea {
  &__input {
    @include form-control;

    display: block;
    width: 100%;
    min-height: rem(88);
    line-height: var(--line-height-base);
    resize: vertical;
  }
}
</style>

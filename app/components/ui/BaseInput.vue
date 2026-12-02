<template>
  <BaseField
    :id="id"
    v-slot="{ describedBy }"
    class="base-input"
    :label="label"
    :label-for="id"
    :error="error"
    :hint="hint"
  >
    <div class="base-input__control">
      <Icon v-if="icon" :name="icon" class="base-input__icon" aria-hidden="true" />
      <input
        :id="id"
        ref="inputRef"
        :value="draft"
        class="base-input__input"
        :class="{
          'base-input__input--invalid': error || invalid,
          'base-input__input--with-icon': icon,
        }"
        :type="type"
        :autocomplete="autocomplete"
        :placeholder="placeholder"
        :autofocus="autofocus"
        :aria-label="ariaLabel"
        :aria-invalid="error || invalid ? true : undefined"
        :aria-describedby="describedBy"
        @input="onInput"
        @compositionstart="onCompositionStart"
        @compositionend="onCompositionEnd"
      />
    </div>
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
    type?:
      | 'text'
      | 'email'
      | 'tel'
      | 'url'
      | 'password'
      | 'number'
      | 'date'
      | 'month'
      | 'time'
      | 'datetime-local'
    autocomplete?: string
    placeholder?: string
    error?: string
    hint?: string
    autofocus?: boolean
    ariaLabel?: string
    invalid?: boolean
    debounce?: number
    trim?: boolean
    icon?: string
  }>(),
  {
    label: undefined,
    type: 'text',
    autocomplete: undefined,
    placeholder: undefined,
    error: undefined,
    hint: undefined,
    autofocus: false,
    ariaLabel: undefined,
    invalid: false,
    debounce: 0,
    trim: false,
    icon: undefined,
  },
)

const [model, modifiers] = defineModel<string>({ default: '' })

const inputRef = useTemplateRef<HTMLInputElement>('inputRef')

const draft = useDebouncedModel(model, {
  delay: props.debounce,
  editedIn: inputRef,
  normalize: (value) => (props.trim || modifiers.trim ? value.trim() : value),
})

const { onInput, onCompositionStart, onCompositionEnd } = useTextInputEvents(draft)
</script>

<style lang="scss" scoped>
.base-input {
  &__control {
    position: relative;
  }

  &__icon {
    position: absolute;
    top: 50%;
    left: rem(12);
    transform: translateY(-50%);
    font-size: rem(18);
    color: var(--color-text-subtle);
    pointer-events: none;
  }

  &__input {
    @include form-control;

    width: 100%;

    &--with-icon {
      padding-left: rem(38);
    }
  }
}
</style>

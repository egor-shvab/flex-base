<template>
  <span
    v-if="readonly"
    class="base-rating base-rating--readonly"
    role="img"
    :aria-label="model === null ? 'Not rated' : `${model} of ${max}`"
  >
    <Icon
      v-for="star in stars"
      :key="star"
      :name="isFilled(star) ? FILLED_ICON : EMPTY_ICON"
      class="base-rating__star"
      :class="{ 'base-rating__star--filled': isFilled(star) }"
      aria-hidden="true"
    />
  </span>

  <BaseField
    v-else
    :id="controlId"
    v-slot="{ labelId, describedBy }"
    class="base-rating"
    :label="label"
    :error="error"
    :hint="hint"
  >
    <div
      :id="controlId"
      class="base-rating__track"
      role="radiogroup"
      :aria-labelledby="labelId"
      :aria-label="labelId ? undefined : ariaLabel"
      :aria-invalid="error ? true : undefined"
      :aria-describedby="describedBy"
      @keydown="onKeydown"
    >
      <button
        v-for="star in stars"
        :key="star"
        :ref="(el) => setStar(el, star)"
        type="button"
        role="radio"
        class="base-rating__option"
        :aria-label="`${star} of ${max}`"
        :aria-checked="star === model"
        :tabindex="star === tabStop ? 0 : -1"
        @click="choose(star === model ? null : star)"
      >
        <Icon
          :name="isFilled(star) ? FILLED_ICON : EMPTY_ICON"
          class="base-rating__star"
          :class="{ 'base-rating__star--filled': isFilled(star) }"
          aria-hidden="true"
        />
      </button>
    </div>
  </BaseField>
</template>

<script setup lang="ts">
import { computed, useId } from 'vue'
import type { ComponentPublicInstance } from 'vue'

const FILLED_ICON = 'material-symbols:star-rounded'
const EMPTY_ICON = 'material-symbols:star-outline-rounded'

/**
 * Stars 1…`max` as a radiogroup; choosing the current star again, Delete or Backspace clears it.
 * `readonly` draws the same stars as one image named "4 of 5".
 */
const props = withDefaults(
  defineProps<{
    id?: string
    max?: number
    label?: string
    ariaLabel?: string
    error?: string
    hint?: string
    readonly?: boolean
  }>(),
  {
    id: undefined,
    max: 5,
    label: undefined,
    ariaLabel: undefined,
    error: undefined,
    hint: undefined,
    readonly: false,
  },
)

const fallbackId = useId()
const controlId = computed(() => props.id ?? fallbackId)

const model = defineModel<number | null>({ default: null })

const stars = computed(() => Array.from({ length: props.max }, (_, index) => index + 1))

const tabStop = computed(() => model.value ?? 1)

function isFilled(star: number): boolean {
  return model.value !== null && star <= model.value
}

const starElements: HTMLButtonElement[] = []

function setStar(el: Element | ComponentPublicInstance | null, star: number) {
  if (el instanceof HTMLButtonElement) starElements[star] = el
}

function choose(star: number | null) {
  if (star !== model.value) model.value = star
}

function moveTo(star: number) {
  const next = Math.min(Math.max(star, 1), props.max)
  choose(next)
  starElements[next]?.focus()
}

function onKeydown(event: KeyboardEvent) {
  const current = model.value ?? 0
  const keys: Record<string, () => void> = {
    ArrowLeft: () => moveTo(current - 1),
    ArrowDown: () => moveTo(current - 1),
    ArrowRight: () => moveTo(current + 1),
    ArrowUp: () => moveTo(current + 1),
    Home: () => moveTo(1),
    End: () => moveTo(props.max),
    Delete: () => choose(null),
    Backspace: () => choose(null),
  }

  const action = keys[event.key]
  if (!action) return

  event.preventDefault()
  action()
}
</script>

<style lang="scss" scoped>
.base-rating {
  &--readonly {
    display: inline-flex;
    gap: rem(2);
    vertical-align: middle;
  }

  &__track {
    display: flex;
    flex-wrap: wrap;
  }

  &__option {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: var(--control-height);
    height: var(--control-height);
    padding: 0;
    border: none;
    border-radius: var(--radius-sm);
    background: none;
    cursor: pointer;

    @include focus-ring;

    @include hover {
      background: var(--color-surface-muted);
    }
  }

  &__star {
    width: rem(20);
    height: rem(20);
    color: var(--color-border-control);

    .base-rating--readonly & {
      width: rem(16);
      height: rem(16);
    }

    &--filled {
      color: var(--color-accent);
    }
  }
}
</style>

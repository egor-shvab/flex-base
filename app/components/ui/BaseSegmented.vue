<template>
  <nav v-if="links" class="base-segmented base-segmented__track" :aria-label="ariaLabel">
    <NuxtLink v-for="link in links" :key="link.to" :to="link.to" class="base-segmented__segment">
      {{ link.label }}
    </NuxtLink>
  </nav>

  <BaseField
    v-else
    :id="controlId"
    v-slot="{ labelId, describedBy }"
    class="base-segmented"
    :label="label"
    :error="error"
  >
    <div
      :id="controlId"
      class="base-segmented__track"
      :class="{ 'base-segmented__track--invalid': error }"
      role="radiogroup"
      :aria-labelledby="labelId"
      :aria-label="labelId ? undefined : ariaLabel"
      :aria-invalid="error ? true : undefined"
      :aria-describedby="describedBy"
      @keydown="onKeydown"
    >
      <button
        v-for="(option, index) in options"
        :key="option.value"
        :ref="(el) => setSegment(el, index)"
        type="button"
        role="radio"
        class="base-segmented__segment"
        :class="{ 'base-segmented__segment--icon-only': iconOnly && option.icon }"
        :title="iconOnly && option.icon ? option.label : undefined"
        :aria-checked="option.value === model"
        :tabindex="index === tabStop ? 0 : -1"
        @click="choose(index)"
      >
        <Icon
          v-if="option.icon"
          :name="option.icon"
          class="base-segmented__icon"
          aria-hidden="true"
        />
        <span :class="{ 'g-visually-hidden': iconOnly && option.icon }">{{ option.label }}</span>
      </button>
    </div>
  </BaseField>
</template>

<script setup lang="ts">
import { computed, useId } from 'vue'
import type { ComponentPublicInstance } from 'vue'
import type { INavLink } from '~/types/nav-link'
import type { ISegmentedOption } from '~/types/select'

/**
 * A radiogroup over `options` bound by `v-model`, or, given `links`, a navigation whose current
 * page is the chosen segment.
 */
const props = withDefaults(
  defineProps<{
    id?: string
    options?: ISegmentedOption[]
    links?: INavLink[]
    label?: string
    ariaLabel?: string
    error?: string
    /** Each option with an icon shows only it; its label still names it, and is its tooltip. */
    iconOnly?: boolean
  }>(),
  {
    id: undefined,
    options: () => [],
    links: undefined,
    label: undefined,
    ariaLabel: undefined,
    error: undefined,
    iconOnly: false,
  },
)

const fallbackId = useId()
const controlId = computed(() => props.id ?? fallbackId)

const model = defineModel<string>()

const segments: HTMLButtonElement[] = []

function setSegment(el: Element | ComponentPublicInstance | null, index: number) {
  if (el instanceof HTMLButtonElement) segments[index] = el
}

const tabStop = computed(() =>
  Math.max(
    props.options.findIndex((o) => o.value === model.value),
    0,
  ),
)

function choose(index: number) {
  const option = props.options[index]
  if (option && option.value !== model.value) model.value = option.value
}

function moveTo(index: number) {
  const count = props.options.length
  const next = (index + count) % count
  choose(next)
  segments[next]?.focus()
}

function onKeydown(event: KeyboardEvent) {
  const keys: Record<string, () => void> = {
    ArrowLeft: () => moveTo(tabStop.value - 1),
    ArrowUp: () => moveTo(tabStop.value - 1),
    ArrowRight: () => moveTo(tabStop.value + 1),
    ArrowDown: () => moveTo(tabStop.value + 1),
    Home: () => moveTo(0),
    End: () => moveTo(props.options.length - 1),
  }

  const action = keys[event.key]
  if (!action) return

  event.preventDefault()
  action()
}
</script>

<style lang="scss" scoped>
// Thins as the control height falls, so a segment never drops under SC 2.5.8's 24px
$track-inset: clamp(1px, calc((var(--control-height) - 2px - #{rem(24)}) / 2), #{rem(3)});

.base-segmented {
  &__track {
    display: flex;
    gap: rem(2);
    min-height: var(--control-height);
    padding: $track-inset;
    border: 1px solid var(--color-border);
    border-radius: var(--radius-md);
    background: var(--color-surface-muted);

    &--invalid {
      border-color: var(--color-danger);
    }
  }

  &__segment {
    display: inline-flex;
    flex: 1 1 0;
    align-items: center;
    justify-content: center;
    gap: rem(6);
    // The track's own height less its padding and border, so the track stays a control's height
    min-height: calc(var(--control-height) - 2px - 2 * #{$track-inset});
    padding: 0 rem(12);
    border: 1px solid transparent;
    border-radius: var(--radius-sm);
    background: none;
    font-size: var(--font-size-sm);
    font-weight: 500;
    color: var(--color-text-secondary);
    text-decoration: none;
    white-space: nowrap;
    cursor: pointer;

    @include focus-ring;

    @include hover {
      color: var(--color-text);
    }

    &[aria-checked='true'],
    &[aria-current='page'] {
      border-color: var(--color-border-control-hover);
      background: var(--color-surface);
      box-shadow: var(--shadow-sm);
      font-weight: 600;
      color: var(--color-accent);
    }
  }

  &__segment--icon-only {
    position: relative;
    padding: 0 rem(6);
  }

  &__icon {
    flex: none;
    font-size: rem(18);
  }
}
</style>

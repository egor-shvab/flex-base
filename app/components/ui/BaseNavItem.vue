<template>
  <component
    :is="to ? NuxtLink : 'button'"
    ref="rootRef"
    :to="to"
    :type="to ? undefined : 'button'"
    class="base-nav-item"
    :class="[`base-nav-item--${tone}`, { 'base-nav-item--active': active }]"
  >
    <span v-if="$slots.mark" class="base-nav-item__mark" aria-hidden="true">
      <slot name="mark" />
    </span>
    <Icon
      v-if="icon"
      :name="icon"
      class="base-nav-item__icon"
      :class="{ 'base-nav-item__icon--marked': $slots.mark }"
      aria-hidden="true"
    />
    <span ref="labelRef" class="base-nav-item__label"><slot /></span>
    <span v-if="$slots.trailing" class="base-nav-item__trailing"><slot name="trailing" /></span>

    <BaseTooltip :anchor="rootElement" :should-show="isLabelCut">
      <slot />
      <template v-if="$slots.trailing"> · <slot name="trailing" /></template>
    </BaseTooltip>
  </component>
</template>

<script setup lang="ts">
import { computed, useTemplateRef } from 'vue'
import type { ComponentPublicInstance } from 'vue'
import { NuxtLink } from '#components'

/**
 * A link in a vertical navigation, or a button beside its links. The current page is marked by
 * `NuxtLink`'s own `aria-current`; `active` covers a section that spans several routes.
 *
 * Inside a `nav-rail` container too narrow for its label it keeps only its `#mark` (or its icon),
 * and a tooltip writes out what was cut — as it does for a label truncated at any width.
 */
withDefaults(
  defineProps<{
    to?: string
    icon?: string
    tone?: 'default' | 'accent' | 'danger'
    active?: boolean
  }>(),
  { to: undefined, icon: undefined, tone: 'default', active: false },
)

const rootRef = useTemplateRef<HTMLElement | ComponentPublicInstance>('rootRef')
const labelRef = useTemplateRef<HTMLElement>('labelRef')

// No `instanceof HTMLElement`: it runs during server render, which has no DOM classes
const rootElement = computed(() => {
  const root = rootRef.value
  if (!root) return undefined
  return ('$el' in root ? root.$el : root) as HTMLElement
})

function isLabelCut() {
  const label = labelRef.value
  return label !== null && label !== undefined && label.scrollWidth > label.clientWidth
}
</script>

<style lang="scss" scoped>
.base-nav-item {
  display: flex;
  align-items: center;
  gap: rem(10);
  min-height: var(--control-height);
  padding: 0 rem(10);
  border: none;
  border-radius: var(--radius-md);
  background: none;
  font: inherit;
  font-size: var(--font-size-md);
  color: var(--color-text);
  text-align: left;
  text-decoration: none;
  cursor: pointer;

  @include focus-ring;

  @include hover {
    background: var(--color-surface-hover);
  }

  &--accent {
    font-weight: 600;
    color: var(--color-accent);

    @include hover {
      background: var(--color-accent-tint);
    }
  }

  &--danger {
    color: var(--color-danger);
  }

  &--active,
  &[aria-current='page'] {
    background: var(--color-accent-tint);
    font-weight: 600;
    color: var(--color-accent);
  }

  &__icon {
    flex: none;
    font-size: rem(18);
    color: var(--color-text-secondary);
  }

  &--accent &__icon,
  &--danger &__icon,
  &--active &__icon,
  &[aria-current='page'] &__icon {
    color: inherit;
  }

  &__label {
    @include truncate;

    flex: 1;
    min-width: 0;
  }

  // Shown only in the rail, where it stands in for the label
  &__mark {
    display: none;
    flex: none;
    place-items: center;
    width: rem(20);
    height: rem(20);
    border: 1px solid var(--color-border-strong);
    border-radius: var(--radius-xs);
    background: var(--color-surface);
    font-size: var(--font-size-2xs);
    font-weight: 600;
    line-height: 1;
    color: var(--color-text-secondary);
  }

  &--active &__mark,
  &[aria-current='page'] &__mark {
    border-color: var(--color-accent-underline);
    color: inherit;
  }

  &__trailing {
    flex: none;
    font-family: var(--font-mono);
    font-size: var(--font-size-xs);
    color: var(--color-text-secondary);
  }

  &--active &__trailing,
  &[aria-current='page'] &__trailing {
    color: inherit;
  }

  @include in-nav-rail {
    justify-content: center;
    padding: 0;

    &__label,
    &__trailing {
      @include visually-hidden;
    }

    &__mark {
      display: grid;
    }

    &__icon--marked {
      display: none;
    }
  }
}
</style>

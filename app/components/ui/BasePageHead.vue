<template>
  <div class="base-page-head" :class="{ 'base-page-head--dense': dense }">
    <div v-if="$slots.leading" class="base-page-head__leading">
      <slot name="leading" />
    </div>

    <div
      v-if="crumbs"
      class="base-page-head__crumbs"
      :class="{
        'base-page-head__crumbs--current-only':
          !crumbs.some((crumb) => crumb.to) && !$slots['crumbs-actions'],
      }"
    >
      <!-- Below compact the trail shrinks to its step back; with none, the row would stand empty -->
      <BaseBreadcrumbs class="base-page-head__trail" :items="crumbs" />
      <div v-if="$slots['crumbs-actions']" class="base-page-head__crumbs-actions">
        <slot name="crumbs-actions" />
      </div>
    </div>

    <div class="base-page-head__heading">
      <div class="base-page-head__title-row">
        <h1 :id="titleId" class="base-page-head__title">{{ title }}</h1>
        <div v-if="$slots.actions" class="base-page-head__actions">
          <slot name="actions" />
        </div>
      </div>

      <p v-if="$slots.default" class="base-page-head__description"><slot /></p>
    </div>

    <div v-if="$slots.toolbar" class="base-page-head__toolbar">
      <slot name="toolbar" />
    </div>
  </div>
</template>

<script setup lang="ts">
import type { IBreadcrumb } from '~/types/breadcrumb'

withDefaults(
  defineProps<{
    title: string
    crumbs?: IBreadcrumb[]
    titleId?: string
    /**
     * Above compact, one row: the trail, whose current step stands for the title, then the
     * toolbar and every action. Below compact it changes nothing.
     */
    dense?: boolean
  }>(),
  { crumbs: undefined, titleId: undefined, dense: false },
)
</script>

<style lang="scss" scoped>
.base-page-head {
  @include stack(14);

  &__crumbs {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: rem(12);
    min-height: var(--control-height);
  }

  &__heading {
    @include stack(4);
  }

  &__title-row {
    @include cluster(14);

    min-width: 0;
  }

  &__title {
    @include truncate;

    min-width: 0;
    margin: 0;
    font-size: var(--font-size-2xl);
    font-weight: 600;
    letter-spacing: var(--letter-spacing-display);
  }

  &__crumbs-actions,
  &__actions {
    @include cluster(8);

    flex: none;
    margin-left: auto;
  }

  &__description {
    max-width: 72ch;
    margin: 0;
    font-size: var(--font-size-md);
    color: var(--color-text-secondary);
  }

  // The trail's current step is the visible title; the heading stays for assistive technology
  @include above-compact {
    &--dense {
      flex-direction: row;
      flex-wrap: wrap;
      align-items: center;
      gap: rem(6) rem(8);
    }

    &--dense &__crumbs,
    &--dense &__heading,
    &--dense &__title-row {
      display: contents;
    }

    &--dense &__title,
    &--dense &__description {
      @include visually-hidden;
    }

    &--dense &__trail {
      flex: none;
      max-width: rem(280);
      margin-right: rem(8);
    }

    &--dense &__toolbar {
      flex: 1 1 rem(480);
      order: 1;
      min-width: 0;
    }

    // Where the row wraps, the actions keep to its end
    &--dense &__crumbs-actions {
      order: 2;
      margin-left: auto;
    }

    &--dense &__actions {
      order: 3;
      margin-left: 0;
    }
  }

  // One row, as a phone's navigation bar: the step back, the title, then every action. The
  // wrappers dissolve so their children land in the grid; the DOM order stays crumbs → heading.
  @include below-compact {
    display: grid;
    grid-template-columns: auto auto minmax(0, 1fr) auto auto;
    align-items: center;
    // Spacing by margin, not column gap: an absent trail or action would still leave its gap
    gap: rem(4) 0;

    &__crumbs,
    &__heading,
    &__title-row {
      display: contents;
    }

    &__crumbs--current-only {
      display: none;
    }

    &__leading,
    &__trail,
    &__title,
    &__crumbs-actions,
    &__actions {
      grid-row: 1;
    }

    &__leading {
      grid-column: 1;
      margin-right: rem(4);
    }

    &__trail {
      grid-column: 2;
      margin-right: rem(4);
    }

    &__title {
      grid-column: 3;
      font-size: var(--font-size-xl);
    }

    &__crumbs-actions {
      grid-column: 4;
      margin-left: rem(8);
    }

    &__actions {
      grid-column: 5;
      margin-left: rem(8);
    }

    &__description,
    &__toolbar {
      grid-column: 1 / -1;
    }

    &__toolbar {
      margin-top: rem(6);
    }
  }
}
</style>

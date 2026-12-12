<template>
  <span class="multi-value-cell" :class="{ 'multi-value-cell--wrapped': layout !== 'row' }">
    <component
      :is="FIELD_CELLS[field.type]"
      v-for="entry in value"
      :key="entry"
      :field="field"
      :value="entry"
    />
  </span>
</template>

<script setup lang="ts">
import { FIELD_CELLS } from '~/field-types/registry'
import type { IMultiValueCellProps } from '~/field-types/types'

withDefaults(defineProps<IMultiValueCellProps>(), { layout: 'row' })
</script>

<style lang="scss" scoped>
// `inline`, never `inline-flex`: an atomic inline box is what `text-overflow: ellipsis` cannot
// reach inside, so an over-full list would be hard-clipped with nothing to say values are missing
.multi-value-cell {
  display: inline;

  > * + * {
    margin-left: rem(8);
  }

  // Each value a whole item on as many lines as it takes; one wider than its line is truncated
  &--wrapped {
    display: flex;
    flex-wrap: wrap;
    gap: rem(6) rem(8);
    min-width: 0;

    > * {
      max-width: 100%;

      @include truncate;
    }

    > * + * {
      margin-left: 0;
    }
  }
}
</style>

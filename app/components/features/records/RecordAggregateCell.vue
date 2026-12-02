<template>
  <BaseMenu
    v-if="canSet && choices.length > 0"
    class="record-aggregate-cell"
    :class="{ 'record-aggregate-cell--end': align === 'end' }"
    :label="`Calculation for ${field.name}`"
    :initial-item-index="checkedIndex"
  >
    <template #trigger="{ triggerAttrs, setTriggerRef, toggle }">
      <button
        :ref="setTriggerRef"
        v-bind="triggerAttrs"
        type="button"
        class="record-aggregate-cell__content record-aggregate-cell__trigger"
        @click="toggle"
      >
        <template v-if="field.aggregate">
          <span class="g-eyebrow record-aggregate-cell__label">{{
            AGGREGATE_LABELS[field.aggregate].cell
          }}</span>
          {{ ' ' }}<span class="record-aggregate-cell__value">{{ displayedValue }}</span>
        </template>
        <span v-else class="g-eyebrow record-aggregate-cell__label">Calculate</span>
        <!-- After the result, never before: a name opening with the field's would answer for its header -->
        <span class="g-visually-hidden"> for {{ field.name }}</span>
      </button>
    </template>

    <BaseMenuItem
      v-for="aggregate in choices"
      :key="aggregate"
      :checked="field.aggregate === aggregate"
      @click="emit('set', aggregate)"
    >
      {{ AGGREGATE_LABELS[aggregate].menu }}
    </BaseMenuItem>
    <BaseMenuSeparator />
    <BaseMenuItem :checked="field.aggregate === null" @click="emit('set', null)">None</BaseMenuItem>
  </BaseMenu>

  <span
    v-else-if="field.aggregate"
    class="record-aggregate-cell"
    :class="{ 'record-aggregate-cell--end': align === 'end' }"
  >
    <span class="record-aggregate-cell__content">
      <span class="g-eyebrow record-aggregate-cell__label">{{
        AGGREGATE_LABELS[field.aggregate].cell
      }}</span>
      {{ ' ' }}<span class="record-aggregate-cell__value">{{ displayedValue }}</span>
    </span>
  </span>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { aggregatesFor } from '#shared/field-types/aggregate'
import type { IField, TFieldAggregate } from '#shared/types/field'
import type { TAggregateResult } from '#shared/types/record'
import { AGGREGATE_LABELS, summariseAggregate } from '~/field-types/aggregates'
import type { TCellAlign } from '~/field-types/types'
import type { TLoadStatus } from '~/types/load-status'

const props = defineProps<{
  field: IField
  /** Absent while the footer is fetched, or after it failed — `status` says which. */
  result: TAggregateResult | undefined
  status: TLoadStatus
  canSet: boolean
  align: TCellAlign
}>()

const emit = defineEmits<{ set: [aggregate: TFieldAggregate | null] }>()

const choices = computed(() => aggregatesFor(props.field))

/** The radio group lands on what is checked: `None`, after the choices, when nothing is. */
const checkedIndex = computed(() => {
  const index = props.field.aggregate === null ? -1 : choices.value.indexOf(props.field.aggregate)
  return index === -1 ? choices.value.length : index
})

/** A result for an aggregate the field no longer shows answers another question. */
const currentResult = computed(() =>
  props.result?.aggregate === props.field.aggregate ? props.result : undefined,
)

const displayedValue = computed(() => {
  if (currentResult.value) return summariseAggregate(currentResult.value, props.field)
  return props.status === 'failed' ? '—' : '…'
})
</script>

<style lang="scss" scoped>
.record-aggregate-cell {
  display: flex;

  &__content {
    display: flex;
    flex: 1;
    align-items: center;
    gap: rem(7);
    min-width: 0;
    min-height: var(--control-height);
    padding: 0 rem(16);
  }

  &--end &__content {
    justify-content: flex-end;
  }

  &__trigger {
    border: none;
    background: none;
    font: inherit;
    color: inherit;
    text-align: left;
    cursor: pointer;

    @include focus-ring;

    @include hover {
      .record-aggregate-cell__label {
        color: var(--color-accent);
      }
    }
  }

  &__label {
    flex: none;
  }

  &__value {
    min-width: 0;
    font-family: var(--font-mono);
    font-size: var(--font-size-sm);
    font-variant-numeric: tabular-nums;
    color: var(--color-text);

    @include truncate;
  }
}
</style>

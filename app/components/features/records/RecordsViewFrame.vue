<template>
  <BaseCard
    class="records-view-frame"
    :class="{ 'records-view-frame--led': chosenField && $slots.leading }"
  >
    <template v-if="chosenField" #header>
      <div class="records-view-frame__toolbar">
        <slot name="leading" :field="chosenField" />
        <span class="records-view-frame__label" aria-hidden="true">
          {{ fieldLabel }}
        </span>
        <BaseSelect
          :id="id"
          class="records-view-frame__select"
          :aria-label="fieldLabel"
          :options="fieldOptions"
          :model-value="chosenField.key"
          @update:model-value="emit('update:fieldKey', $event)"
        />
        <slot name="toolbar" :field="chosenField" />
      </div>
    </template>

    <slot v-if="chosenField" :field="chosenField" />

    <BaseEmptyState v-else class="records-view-frame__prompt" :title="promptTitle" :icon="icon">
      {{ promptMessage }} Only you see this choice.
      <template #action>
        <BaseSelect
          :id="id"
          class="records-view-frame__select"
          :aria-label="fieldLabel"
          :options="fieldOptions"
          model-value=""
          placeholder="Choose a field"
          @update:model-value="emit('update:fieldKey', $event)"
        />
      </template>
    </BaseEmptyState>
  </BaseCard>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import type { ISelectOption } from '~/types/select'
import type { IField } from '#shared/types/field'

/**
 * A calendar's or a board's card: the field it is drawn by, chosen in its toolbar, or a prompt to
 * choose one while none is chosen or the chosen one stopped qualifying.
 */
const props = defineProps<{
  id: string
  /** Names the field select, visibly in the toolbar and to assistive technology everywhere. */
  fieldLabel: string
  /** The fields this view may be drawn by. */
  fields: IField[]
  fieldKey: string | null
  icon: string
  promptTitle: string
  promptMessage: string
}>()

const emit = defineEmits<{
  'update:fieldKey': [fieldKey: string]
}>()

defineSlots<{
  default?: (props: { field: IField }) => unknown
  /** Before the field select, which then moves to the toolbar's end. */
  leading?: (props: { field: IField }) => unknown
  toolbar?: (props: { field: IField }) => unknown
}>()

const fieldOptions = computed<ISelectOption[]>(() =>
  props.fields.map((field) => ({ value: field.key, label: field.name })),
)

const chosenField = computed(() => props.fields.find((field) => field.key === props.fieldKey))
</script>

<style lang="scss" scoped>
.records-view-frame {
  display: flex;
  flex-direction: column;
  flex: 1;
  min-height: 0;

  // The select still names itself; below compact the row is the toolbar's, as in the reference
  &__label {
    font-size: var(--font-size-sm);
    white-space: nowrap;
    color: var(--color-text-secondary);

    @include below-compact {
      display: none;
    }
  }

  &__select {
    flex: none;
    width: rem(220);
    max-width: 100%;

    @include below-compact {
      width: rem(150);
    }
  }

  &__prompt {
    margin-block: auto;
  }

  &__toolbar {
    @include cluster(10);

    flex: 1;
    min-width: 0;
  }

  // The view's own controls lead; where the selects no longer fit beside them they wrap to a row
  // of their own, kept at the right — below compact always, halves each
  &--led &__toolbar {
    flex-wrap: wrap;
  }

  &--led &__label {
    margin-left: auto;
  }

  &--led &__select {
    flex: 1 1 rem(140);
    max-width: rem(220);

    @include below-compact {
      flex: 1 1 0;
      max-width: none;
      min-width: 0;
    }
  }
}
</style>

<template>
  <BaseCard
    class="records-view-frame"
    :class="{ 'records-view-frame--led': field && $slots.leading }"
  >
    <template v-if="field" #header>
      <div class="records-view-frame__toolbar">
        <slot name="leading" :field="field" />
        <div class="records-view-frame__options">
          <RecordsViewOption
            :id="id"
            :label="fieldLabel"
            :options="fieldOptions"
            :model-value="field.key"
            @update:model-value="emit('update:fieldKey', $event)"
          />
          <slot name="toolbar" :field="field" />
        </div>
      </div>
    </template>

    <slot v-if="field" :field="field" />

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
  /** The field chosen, while it still qualifies; none draws the prompt. */
  field: IField | undefined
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
</script>

<style lang="scss" scoped>
.records-view-frame {
  display: flex;
  flex-direction: column;
  flex: 1;
  min-height: 0;

  // `BaseCard`'s header, this card's own
  @include in-dense {
    :deep(.base-card__header) {
      padding: rem(6) rem(10);
    }
  }

  &__select {
    width: rem(220);
    max-width: 100%;
  }

  &__prompt {
    margin-block: auto;
  }

  &__toolbar {
    @include cluster(10);

    flex: 1;
    min-width: 0;
  }

  // Below compact each setting's label stands over it, so the row's other controls meet the selects
  &__options {
    display: flex;
    flex: 1 1 auto;
    align-items: center;
    gap: rem(10);
    min-width: 0;

    @include below-compact {
      align-items: flex-end;

      :deep(.records-view-option) {
        flex: 1 1 0;
      }
    }
  }

  // The view's own controls lead; where the settings no longer fit beside them they wrap together to
  // a row of their own, kept at the right — below compact always, sharing it equally
  &--led &__toolbar {
    flex-wrap: wrap;
  }

  &--led &__options {
    flex: 0 1 auto;
    margin-left: auto;

    @include below-compact {
      flex: 1 1 100%;
      margin-left: 0;
    }
  }
}
</style>

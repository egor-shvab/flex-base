<template>
  <BaseCard v-if="groupFields.length === 0" class="records-board-view">
    <BaseEmptyState
      class="records-board-view__empty"
      title="No single-select field to group by"
      icon="material-symbols:view-kanban-outline-rounded"
    >
      A board turns each option of a single-select field into a column.
      {{
        settingsTo ? 'Add one in table settings.' : 'Someone who manages this table can add one.'
      }}
      <template v-if="settingsTo" #action>
        <BaseButton variant="secondary" :to="settingsTo">Open table settings</BaseButton>
      </template>
    </BaseEmptyState>
  </BaseCard>

  <RecordsViewFrame
    v-else
    id="board-field"
    field-label="Group by"
    :fields="groupFields"
    :field-key="viewSettingsStore.settings.board.fieldKey"
    icon="material-symbols:view-kanban-outline-rounded"
    prompt-title="Choose a field to group by"
    prompt-message="Each option of a single-select field becomes a column."
    @update:field-key="viewSettingsStore.setBoardField"
  />
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useFieldsStore } from '~/stores/fields'
import { useViewSettingsStore } from '~/stores/view-settings'
import { canGroupRecords } from '#shared/field-types/table-view'

/** The records page's board: a column per choice of the single-select field it groups by. */
defineProps<{
  /** Where the table's fields are managed; `null` for a member who may not manage them. */
  settingsTo: string | null
}>()

const fieldsStore = useFieldsStore()
const viewSettingsStore = useViewSettingsStore()

const groupFields = computed(() => fieldsStore.fields.filter(canGroupRecords))
</script>

<style lang="scss" scoped>
.records-board-view {
  display: flex;
  flex-direction: column;
  flex: 1;
  min-height: 0;

  &__empty {
    margin-block: auto;
  }
}
</style>

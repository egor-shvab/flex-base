<template>
  <div class="relation-target-editor">
    <BaseSelect
      :id="targetId"
      :model-value="form.targetTableId"
      label="Links to table"
      :options="targetOptions"
      searchable
      placeholder="Select a table"
      clearable
      :empty-label="targetEmptyLabel"
      :error="errors.targetTableId"
      :disabled="isEditing"
      @update:model-value="emit('update', { targetTableId: $event })"
    />
    <BaseFieldMessage
      v-if="tablesStatus === 'failed'"
      error="Couldn’t load your tables."
      role="alert"
    >
      <template #action>
        <BaseButton variant="link" @click="loadTables">Try again</BaseButton>
      </template>
    </BaseFieldMessage>
  </div>

  <div class="relation-target-editor">
    <BaseSelect
      :id="labelId"
      :model-value="form.labelFieldKey"
      label="Show which field"
      :options="labelOptions"
      searchable
      placeholder="Select a field"
      clearable
      :empty-label="labelEmptyLabel"
      :error="errors.labelFieldKey"
      @update:model-value="emit('update', { labelFieldKey: $event })"
    />
    <BaseFieldMessage
      v-if="targetFieldsStatus === 'failed'"
      error="Couldn’t load that table’s fields."
      role="alert"
    >
      <template #action>
        <BaseButton variant="link" @click="retryTargetFields">Try again</BaseButton>
      </template>
    </BaseFieldMessage>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, shallowRef, useId, watch } from 'vue'
import { useFieldsApi } from '~/api/fields'
import { useActiveWorkspace } from '~/composables/useActiveWorkspace'
import type { IFieldConfigEditorEmits, IFieldConfigEditorProps } from '~/field-types/types'
import { useTablesStore } from '~/stores/tables'
import type { TLoadStatus } from '~/types/load-status'
import type { IField } from '#shared/types/field'
import { canLabelRecords } from '#shared/utils/record-label'

const props = defineProps<IFieldConfigEditorProps>()
const emit = defineEmits<IFieldConfigEditorEmits>()

const targetId = useId()
const labelId = useId()

const fieldsApi = useFieldsApi()
const tablesStore = useTablesStore()
const { workspaceAddress } = useActiveWorkspace()

const tablesStatus = ref<TLoadStatus>('idle')

async function loadTables() {
  tablesStatus.value = 'loading'

  try {
    await tablesStore.fetchTables(workspaceAddress.value)
    tablesStatus.value = 'ready'
  } catch {
    tablesStatus.value = 'failed'
  }
}

void loadTables()

// `searchable` unconditionally rather than `shouldSearch`: these lists arrive after mount, so a
// derived value would swap the focused element when the fetch lands
const targetOptions = computed(() =>
  tablesStore.tables.map((table) => ({ value: table.id, label: table.name })),
)

/** Not through the fields store, which holds the table being edited. */
const targetFields = shallowRef<IField[]>([])

const labelCandidates = computed(() => targetFields.value.filter(canLabelRecords))

const labelOptions = computed(() =>
  labelCandidates.value.map((field) => ({ value: field.key, label: field.name })),
)

const targetFieldsStatus = ref<TLoadStatus>('idle')

/** Monotonic, so a slow answer for a target already left cannot overwrite the current one. */
let targetFieldsRequestId = 0

async function loadTargetFields(targetTableId: string) {
  const requestId = (targetFieldsRequestId += 1)

  targetFields.value = []

  if (targetTableId === '') {
    targetFieldsStatus.value = 'idle'
    return
  }

  targetFieldsStatus.value = 'loading'

  try {
    const response = await fieldsApi.list(workspaceAddress.value, targetTableId)
    if (requestId !== targetFieldsRequestId) return

    targetFields.value = response.fields
    targetFieldsStatus.value = 'ready'

    if (!labelCandidates.value.some((field) => field.key === props.form.labelFieldKey)) {
      emit('update', { labelFieldKey: labelCandidates.value[0]?.key ?? '' })
    }
  } catch {
    if (requestId !== targetFieldsRequestId) return
    targetFieldsStatus.value = 'failed'
  }
}

function retryTargetFields() {
  void loadTargetFields(props.form.targetTableId)
}

watch(
  () => props.form.targetTableId,
  (targetTableId) => void loadTargetFields(targetTableId),
  { immediate: true },
)

const targetEmptyLabel = computed(() => {
  if (tablesStatus.value === 'loading') return 'Loading your tables…'
  if (tablesStatus.value === 'failed') return 'Couldn’t load your tables'
  return 'No other tables yet'
})

const labelEmptyLabel = computed(() => {
  if (props.form.targetTableId === '') return 'Choose a table to link to first'
  if (targetFieldsStatus.value === 'loading') return 'Loading that table’s fields…'
  if (targetFieldsStatus.value === 'failed') return 'Couldn’t load that table’s fields'
  return 'That table has no fields to label by'
})
</script>

<style lang="scss" scoped>
.relation-target-editor {
  @include stack(4);
}
</style>

<template>
  <BaseSegmented
    v-if="viewSettingsStore.status === 'ready'"
    id="records-view"
    class="records-view-switcher"
    aria-label="View"
    :options="VIEW_OPTIONS"
    :icon-only="iconOnly"
    :model-value="viewSettingsStore.settings.view"
    @update:model-value="chooseView"
  />
</template>

<script setup lang="ts">
import { useViewSettingsStore } from '~/stores/view-settings'
import type { ISegmentedOption } from '~/types/select'
import type { TTableViewKind } from '#shared/types/view-settings'

defineProps<{
  /** Each view shows only its icon, its name still naming it. */
  iconOnly?: boolean
}>()

const VIEW_OPTIONS: ISegmentedOption<TTableViewKind>[] = [
  { value: 'TABLE', label: 'Table', icon: 'material-symbols:table-outline-rounded' },
  {
    value: 'CALENDAR',
    label: 'Calendar',
    icon: 'material-symbols:calendar-month-outline-rounded',
  },
  { value: 'BOARD', label: 'Kanban', icon: 'material-symbols:view-kanban-outline-rounded' },
]

/** Absent until the caller's settings load: a choice made before then could not be kept. */
const viewSettingsStore = useViewSettingsStore()

function chooseView(value: string | undefined) {
  const option = VIEW_OPTIONS.find((candidate) => candidate.value === value)
  if (option) void viewSettingsStore.setView(option.value)
}
</script>

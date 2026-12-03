<template>
  <RecordsViewFrame
    id="calendar-field"
    field-label="Dated by"
    :fields="calendarColumns"
    :field-key="viewSettingsStore.settings.calendar.fieldKey"
    icon="material-symbols:calendar-month-outline-rounded"
    prompt-title="Choose a date field"
    prompt-message="Pick the date that places each record on the calendar."
    @update:field-key="viewSettingsStore.setCalendarField"
  />
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useFieldsStore } from '~/stores/fields'
import { useViewSettingsStore } from '~/stores/view-settings'
import { toCalendarColumns } from '#shared/utils/table-view'

/** The records page's month calendar. Created and Updated always qualify, so a field can always be chosen. */
const fieldsStore = useFieldsStore()
const viewSettingsStore = useViewSettingsStore()

const calendarColumns = computed(() => toCalendarColumns(fieldsStore.fields))
</script>

<template>
  <RecordsViewFrame
    :id="FIELD_SELECT_ID"
    class="records-calendar-view"
    field-label="Dated by"
    :fields="calendarColumns"
    :field="dateField"
    icon="material-symbols:calendar-month-outline-rounded"
    prompt-title="Choose a date field"
    prompt-message="Pick the date that places each record on the calendar."
    @update:field-key="viewSettingsStore.setCalendarField"
  >
    <template #leading>
      <div v-if="grid" class="records-calendar-view__lead">
        <BaseButton
          class="records-calendar-view__step"
          variant="icon"
          prepend-icon="material-symbols:chevron-left-rounded"
          label="Previous month"
          @click="emit('navigate', toOffsetMonth(grid.month.from, -1))"
        />
        <BaseButton
          class="records-calendar-view__step records-calendar-view__step--next"
          variant="icon"
          prepend-icon="material-symbols:chevron-right-rounded"
          label="Next month"
          @click="emit('navigate', toOffsetMonth(grid.month.from, 1))"
        />
        <BaseButton class="records-calendar-view__today" variant="secondary" @click="goToToday">
          Today
        </BaseButton>
        <h2 class="records-calendar-view__title">{{ monthTitle }}</h2>
        <span v-if="isCalendarReady && counts" class="records-calendar-view__summary">
          {{ summariseCalendarMonth(counts) }}
        </span>
      </div>
      <BaseSkeleton v-else class="records-calendar-view__title-skeleton" />
    </template>

    <template #toolbar>
      <BaseSelect
        :id="TITLE_SELECT_ID"
        class="records-calendar-view__option records-calendar-view__option--first"
        aria-label="Title"
        :options="titleOptions"
        :model-value="toTitleSelectValue(viewSettingsStore.calendarTitleField)"
        @update:model-value="setTitleField"
      />
      <BaseSelect
        :id="COLOUR_SELECT_ID"
        class="records-calendar-view__option"
        aria-label="Colour"
        :options="colourOptions"
        :model-value="colourField?.key ?? NO_COLOUR_KEY"
        @update:model-value="setColourField"
      />
    </template>

    <template #default="{ field }">
      <div class="records-calendar-view__body">
        <div v-if="calendarStore.status === 'failed'" class="records-calendar-view__state">
          <BaseErrorBanner>
            Couldn’t load the calendar. Check your connection and try again.
            <BaseButton variant="link" @click="retry(field)">Try again</BaseButton>
          </BaseErrorBanner>
        </div>

        <template v-else-if="grid">
          <span v-if="isSkeletonShown" class="g-visually-hidden" role="status">
            Loading the calendar…
          </span>

          <div class="records-calendar-view__desktop" :aria-busy="isCalendarLoading">
            <div class="records-calendar-view__scroller">
              <BaseMonthGrid
                :label="monthTitle"
                :weeks="grid.weeks"
                :today-date="todayDate"
                :day-label="formatDayLabel"
                @activate="openDay(field, $event)"
                @navigate="emit('navigate', $event)"
              >
                <template #day="{ day, isActive }">
                  <div v-if="isSkeletonShown" class="records-calendar-view__chips">
                    <BaseSkeleton
                      v-for="line in toSkeletonLineCount(day.dayOfMonth)"
                      :key="line"
                      class="records-calendar-view__chip-skeleton"
                    />
                  </div>
                  <div v-else-if="findDay(day.date)" class="records-calendar-view__chips">
                    <NuxtLink
                      v-for="record in findDay(day.date)!.records"
                      :key="record.id"
                      class="records-calendar-view__chip"
                      :class="{
                        'records-calendar-view__chip--tinted': toChipColor(record) !== null,
                      }"
                      :style="buildChipTint(record)"
                      :to="buildRecordLink(record)"
                      :tabindex="isActive ? 0 : -1"
                    >
                      <BaseDot v-if="toChipColor(record) !== null" :color="toChipColor(record)" />
                      <!-- One line of text, so the space survives into the link's name -->
                      <span class="records-calendar-view__chip-label"
                        ><span class="records-calendar-view__chip-number">#{{ record.number }}</span
                        >&#32;{{ toChipLabel(record) }}</span
                      >
                    </NuxtLink>
                    <BaseButton
                      v-if="toHiddenCount(day.date) > 0"
                      class="records-calendar-view__more"
                      variant="link"
                      aria-haspopup="dialog"
                      :tabindex="isActive ? 0 : -1"
                      @click="openDay(field, day.date)"
                    >
                      +{{ toHiddenCount(day.date) }} more<span class="g-visually-hidden">
                        records on {{ day.label }}</span
                      >
                    </BaseButton>
                  </div>
                  <!-- After the day's records in the tab order, though it sits in the corner -->
                  <BaseButton
                    v-if="canCreateOnDay"
                    class="records-calendar-view__add"
                    variant="icon"
                    size="sm"
                    prepend-icon="material-symbols:add-rounded"
                    :label="`New record on ${day.label}`"
                    :tabindex="isActive ? 0 : -1"
                    @click="createOnDay(field, day.date)"
                  />
                </template>
              </BaseMonthGrid>
            </div>

            <footer v-if="isCalendarReady && counts" class="records-calendar-view__foot">
              <span class="g-eyebrow">Outside this month</span>
              <span class="records-calendar-view__outside">
                {{ summariseOutsideMonth(counts) }} ·
                {{ formatCappedNumber(counts.undatedCount, counts.undatedCapped) }} without a date
              </span>
            </footer>
          </div>

          <div class="records-calendar-view__compact">
            <BaseMonthGrid
              class="records-calendar-view__compact-grid"
              compact
              :label="monthTitle"
              :weeks="grid.weeks"
              :today-date="todayDate"
              :selected-date="selectedDate"
              :day-label="formatDayLabel"
              @activate="chosenDate = $event"
              @navigate="emit('navigate', $event)"
            >
              <template #day="{ day }">
                <span class="records-calendar-view__dots" aria-hidden="true">
                  <BaseDot
                    v-for="record in findDay(day.date)?.records ?? []"
                    :key="record.id"
                    :color="toChipColor(record)"
                  />
                </span>
              </template>
            </BaseMonthGrid>

            <p v-if="isCalendarReady && counts" class="records-calendar-view__outside-line">
              {{ formatCappedNumber(counts.outsideCount, counts.outsideCapped) }} outside this month
              · {{ formatCappedNumber(counts.undatedCount, counts.undatedCapped) }} without a date
            </p>

            <section
              v-if="selectedDate"
              class="records-calendar-view__day"
              aria-labelledby="calendar-selected-day"
            >
              <header class="records-calendar-view__day-head">
                <h3 id="calendar-selected-day" class="records-calendar-view__day-title">
                  {{ formatDayTitle(selectedDate) }}
                </h3>
                <span v-if="isCalendarReady" class="records-calendar-view__day-count">
                  {{ formatCount(findDay(selectedDate)?.count ?? 0, 'record') }}
                </span>
                <BaseButton
                  v-if="canCreateOnDay"
                  class="records-calendar-view__day-add"
                  variant="icon"
                  prepend-icon="material-symbols:add-rounded"
                  :label="`New record on ${formatDayTitle(selectedDate)}`"
                  @click="createOnDay(field, selectedDate)"
                />
              </header>
              <RecordsCalendarDayList
                v-if="isCalendarReady"
                :records="toDayRecords(selectedDate)"
                :next-count="toNextCount(selectedDate)"
                :status="toDayStatus(selectedDate)"
                :table-number="tableNumber"
                :title-field="titleField"
                :colour-field="colourField"
                @more="showMoreRecords(field, selectedDate)"
              />
            </section>
          </div>
        </template>

        <div v-else class="records-calendar-view__state" aria-busy="true">
          <span class="g-visually-hidden" role="status">Loading the calendar…</span>
          <BaseSkeleton class="records-calendar-view__grid-skeleton" />
        </div>
      </div>

      <LazyBaseModal
        v-if="openDate"
        :title="formatDayTitle(openDate)"
        :subtitle="formatCount(findDay(openDate)?.count ?? 0, 'record')"
        size="sm"
        @close="openDate = null"
      >
        <RecordsCalendarDayList
          :records="toDayRecords(openDate)"
          :next-count="toNextCount(openDate)"
          :status="toDayStatus(openDate)"
          :table-number="tableNumber"
          :title-field="titleField"
          :colour-field="colourField"
          @more="showMoreRecords(field, openDate)"
          @open="openDate = null"
        />
        <template v-if="canCreateOnDay" #footer>
          <BaseButton
            variant="secondary"
            prepend-icon="material-symbols:add-rounded"
            @click="createOnDay(field, openDate)"
          >
            New record
          </BaseButton>
        </template>
      </LazyBaseModal>
    </template>
  </RecordsViewFrame>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useDelayedFlag } from '~/composables/useDelayedFlag'
import { useDetailLink } from '~/composables/useDetailLink'
import { useFieldsStore } from '~/stores/fields'
import { useRecordCalendarStore } from '~/stores/record-calendar'
import { useViewSettingsStore } from '~/stores/view-settings'
import type { IMonthGridDay } from '~/types/month-grid'
import type { ISelectOption } from '~/types/select'
import { buildBadgeTint } from '~/utils/badge-tint'
import { buildMonthGrid, formatDayTitle, formatMonthTitle, toOffsetMonth } from '~/utils/calendar'
import { findTitleField, toShownFields, type ILayoutColumn } from '~/utils/column-layout'
import { formatCount } from '~/utils/format'
import {
  NO_COLOUR_KEY,
  formatCappedNumber,
  summariseCalendarMonth,
  summariseOutsideMonth,
  toRecordColor,
} from '~/utils/record-calendar'
import { buildTitleOptions, toTitleFieldKey, toTitleSelectValue } from '~/utils/record-title'
import { RECORD_PAGE_SIZE } from '#shared/constants/record'
import { canColourRecords, toCalendarDayValue } from '#shared/field-types/table-view'
import type { TBadgeColor } from '#shared/types/color'
import type { IField } from '#shared/types/field'
import type {
  IRecord,
  IRecordCalendarDay,
  IRecordQueryState,
  TRecordData,
} from '#shared/types/record'
import { buildRecordLabel } from '#shared/utils/record-label'
import { toRecordQueryKey } from '#shared/utils/record-query'
import { toCalendarColumns } from '#shared/utils/table-view'
import type { TLoadStatus } from '~/types/load-status'

/**
 * The records page's month calendar: up to three chips a day and `+N more` for the day's full
 * list, or below compact a grid of day buttons over the chosen day's list. The page loads it; this
 * view moves between months (`navigate`) and reads a day's full list.
 */
const props = defineProps<{
  workspaceAddress: string
  tableAddress: string
  tableNumber: number
  query: IRecordQueryState
  /** A day of the month shown: `calendarDate`, else today; `null` until the browser says which. */
  anchorDate: string | null
  /** `null` until mounted: only the browser knows what day it is. */
  todayDate: string | null
  layoutColumns: ILayoutColumn[]
  canCreate: boolean
}>()

const emit = defineEmits<{
  /** A day of the month to show; `null` for today's. */
  navigate: [date: string | null]
  create: [initialData: TRecordData]
}>()

const FIELD_SELECT_ID = 'calendar-field'
const COLOUR_SELECT_ID = 'calendar-colour'
const TITLE_SELECT_ID = 'calendar-title'
/** Fixed, never the records': mid-navigation those belong to the month being left. */
const SKELETON_LINES = [1, 0, 2, 0, 1, 3, 0]

const fieldsStore = useFieldsStore()
const calendarStore = useRecordCalendarStore()
const viewSettingsStore = useViewSettingsStore()
const detailTo = useDetailLink()

const calendarColumns = computed(() => toCalendarColumns(fieldsStore.fields))
const colourFields = computed(() => fieldsStore.fields.filter(canColourRecords))

const colourField = computed(() => viewSettingsStore.calendarColourField)

const colourOptions = computed<ISelectOption[]>(() => [
  { value: NO_COLOUR_KEY, label: 'None' },
  ...colourFields.value.map((field) => ({ value: field.key, label: field.name })),
])

function setColourField(key: string) {
  void viewSettingsStore.setCalendarColourField(key === NO_COLOUR_KEY ? null : key)
}

const grid = computed(() => (props.anchorDate ? buildMonthGrid(props.anchorDate) : null))
const monthTitle = computed(() => (grid.value ? formatMonthTitle(grid.value.month.from) : ''))

/** Counts a refetch is about to replace are not shown: they describe the view being left. */
const isCalendarReady = computed(() => calendarStore.status === 'ready')
const isCalendarLoading = computed(
  () => calendarStore.status !== 'ready' && calendarStore.status !== 'failed',
)
const isSkeletonShown = useDelayedFlag(
  computed(() => isCalendarLoading.value && calendarStore.days.length === 0),
)

const counts = computed(() => calendarStore.counts)

const dayByDate = computed(
  () => new Map<string, IRecordCalendarDay>(calendarStore.days.map((day) => [day.date, day])),
)

function findDay(date: string): IRecordCalendarDay | undefined {
  return dayByDate.value.get(date)
}

function toHiddenCount(date: string): number {
  const day = findDay(date)
  return day ? day.count - day.records.length : 0
}

function toSkeletonLineCount(dayOfMonth: number): number {
  return SKELETON_LINES[dayOfMonth % SKELETON_LINES.length]!
}

/** A day read aloud with how many records it holds, once that is known. */
function formatDayLabel(day: IMonthGridDay): string {
  if (!isCalendarReady.value) return day.label
  const count = findDay(day.date)?.count ?? 0
  return `${day.label}, ${count === 0 ? 'no records' : formatCount(count, 'record')}`
}

const dateField = computed(() => viewSettingsStore.calendarDateField)

/** What titles chips with nothing chosen: the first shown column that can. */
const automaticTitleField = computed(() =>
  dateField.value
    ? findTitleField(toShownFields(props.layoutColumns, dateField.value.key), fieldsStore.fields)
    : undefined,
)

const titleField = computed(() => viewSettingsStore.calendarTitleField ?? automaticTitleField.value)

const titleOptions = computed<ISelectOption[]>(() =>
  buildTitleOptions(fieldsStore.fields, automaticTitleField.value),
)

function setTitleField(key: string) {
  void viewSettingsStore.setCalendarTitleField(toTitleFieldKey(key))
}

/**
 * A record made on a day starts on it: only where the date is a field the member may write, never
 * Created or Updated, which the record's writes set.
 */
const canCreateOnDay = computed(() => {
  const field = dateField.value
  return (
    props.canCreate &&
    field !== undefined &&
    fieldsStore.fields.some((tableField) => tableField.id === field.id) &&
    !fieldsStore.readOnlyFieldIds.has(field.id)
  )
})

function createOnDay(field: IField, date: string) {
  openDate.value = null
  emit('create', { [field.key]: toCalendarDayValue(field, date) })
}

function toChipLabel(record: IRecord): string {
  return buildRecordLabel(record, titleField.value?.key) ?? 'Untitled'
}

function toChipColor(record: IRecord): TBadgeColor | null {
  return toRecordColor(record, colourField.value)
}

function buildChipTint(record: IRecord) {
  const color = toChipColor(record)
  return color === null ? undefined : buildBadgeTint(color)
}

function buildRecordLink(record: IRecord) {
  return detailTo({
    tableAddress: String(props.tableNumber),
    recordAddress: String(record.number),
  })
}

function toSource(field: IField) {
  return {
    workspaceAddress: props.workspaceAddress,
    tableAddress: props.tableAddress,
    dateFieldKey: field.key,
  }
}

function retry(field: IField) {
  if (!grid.value) return
  return calendarStore.fetchCalendar(toSource(field), props.query, grid.value.window)
}

function goToToday() {
  emit('navigate', null)
}

/** The day list read for `date`, if the one held is that day's. */
function findDayList(date: string) {
  const list = calendarStore.dayList
  return list?.date === date ? list : null
}

/** What the day's list shows: the pages read, else the calendar's own first records. */
function toDayRecords(date: string): IRecord[] {
  const list = findDayList(date)
  return list && list.page > 0 ? list.records : (findDay(date)?.records ?? [])
}

function toDayStatus(date: string): TLoadStatus {
  return findDayList(date)?.status ?? 'ready'
}

/** How many more the next page brings: page 1 replaces the calendar's first records. */
function toNextCount(date: string): number {
  const list = findDayList(date)
  const total = list && list.page > 0 ? list.total : (findDay(date)?.count ?? 0)
  const shown = toDayRecords(date).length
  const shownNext = list && list.page > 0 ? shown + RECORD_PAGE_SIZE : RECORD_PAGE_SIZE
  return Math.max(Math.min(total, shownNext) - shown, 0)
}

function showMoreRecords(field: IField, date: string) {
  const page = (findDayList(date)?.page ?? 0) + 1
  void calendarStore.fetchDay(toSource(field), props.query, field, date, page)
}

/** The desktop's open day dialog. */
const openDate = ref<string | null>(null)

function openDay(field: IField, date: string) {
  openDate.value = date
  if (toHiddenCount(date) > 0) showMoreRecords(field, date)
}

/** A phone's chosen day. Local: it is where the member is looking, not a setting. */
const chosenDate = ref<string | null>(null)

/** The chosen day while its month is shown, else today there, else the day the month opened at. */
const selectedDate = computed(() => {
  const month = grid.value?.month
  if (!month) return null
  const isInMonth = (date: string | null): date is string =>
    date !== null && date >= month.from && date <= month.to
  if (isInMonth(chosenDate.value)) return chosenDate.value
  if (isInMonth(props.todayDate)) return props.todayDate
  return isInMonth(props.anchorDate) ? props.anchorDate : month.from
})

/** Another month, field or view drops the day list read for the last one. */
watch(
  () => [grid.value?.month.from, dateField.value?.key, toRecordQueryKey(props.query)],
  () => calendarStore.clearDayList(),
)
</script>

<style lang="scss" scoped>
.records-calendar-view {
  // Never narrower than its controls and the month's name: past that the selects wrap instead
  &__lead {
    display: flex;
    flex: 1 1 auto;
    align-items: center;
    gap: rem(10);

    @include below-compact {
      flex: 1 1 100%;
      gap: rem(4);
    }
  }

  &__step {
    @include below-compact {
      &--next {
        order: 2;
      }
    }
  }

  &__today {
    @include below-compact {
      order: 3;
      margin-left: auto;
    }
  }

  &__title {
    margin: 0 0 0 rem(6);
    font-size: rem(17);
    font-weight: 600;
    letter-spacing: -0.01em;
    white-space: nowrap;

    @include below-compact {
      order: 1;
      margin: 0;
      font-size: var(--font-size-body);
    }
  }

  &__title-skeleton {
    width: rem(240);
    height: rem(20);
  }

  // Zero width so it adds nothing to the lead's minimum: the summary gives way before anything wraps
  &__summary {
    flex: 1 1 0;
    width: 0;
    min-width: 0;
    font-family: var(--font-mono);
    font-size: var(--font-size-2xs);
    color: var(--color-text-secondary);

    @include truncate;

    @include below-compact {
      display: none;
    }
  }

  &__option {
    flex: 1 1 rem(120);
    max-width: rem(180);

    @include below-compact {
      flex: 1 1 0;
      max-width: none;
      min-width: 0;
    }

    &--first {
      margin-left: auto;

      @include below-compact {
        margin-left: 0;
      }
    }
  }

  &__body {
    display: flex;
    flex-direction: column;
    flex: 1;
    min-height: 0;
  }

  &__state {
    padding: rem(16);
  }

  &__grid-skeleton {
    height: rem(400);
  }

  &__desktop {
    display: flex;
    flex-direction: column;
    flex: 1;
    min-height: 0;

    @include below-compact {
      display: none;
    }
  }

  &__scroller {
    flex: 1;
    min-height: 0;
    overflow: auto;
  }

  // Shown where a pointer rests or focus is, and always where nothing can hover
  &__add {
    position: absolute;
    top: rem(5);
    right: rem(5);
    opacity: 0;

    :deep(.base-month-grid__day:hover) &,
    :deep(.base-month-grid__day:focus-within) & {
      opacity: 1;
    }

    @media (hover: none) {
      opacity: 1;
    }
  }

  &__day-add {
    margin-left: auto;
  }

  &__chips {
    display: flex;
    flex-direction: column;
    gap: rem(4);
    min-width: 0;
  }

  &__chip {
    display: flex;
    align-items: center;
    gap: rem(6);
    height: rem(24);
    padding: 0 rem(8);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-sm);
    background: var(--color-surface);
    font-size: var(--font-size-xs);
    font-weight: 500;
    color: var(--color-text);
    text-decoration: none;

    @include focus-ring;

    &--tinted {
      border-color: var(--badge-bg);
      background: var(--badge-bg);
      color: var(--badge-fg);
    }
  }

  // Inherits the chip's ink, so a tinted chip keeps its contrast
  &__chip-number {
    font-family: var(--font-mono);
    font-weight: 400;
  }

  &__chip-label {
    min-width: 0;

    @include truncate;
  }

  &__chip-skeleton {
    height: rem(24);
  }

  &__more {
    align-self: flex-start;
    font-size: var(--font-size-xs);
  }

  &__foot {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: rem(10);
    padding: rem(10) rem(12);
    border-top: 1px solid var(--color-border);
    border-radius: 0 0 var(--radius-lg) var(--radius-lg);
    background: var(--color-canvas);
  }

  &__outside {
    font-size: var(--font-size-xs);
  }

  &__compact {
    display: none;

    @include below-compact {
      display: flex;
      flex-direction: column;
      flex: 1;
      min-height: 0;
      padding-top: rem(8);
    }
  }

  // A collapsed table takes no padding
  &__compact-grid {
    width: calc(100% - #{rem(16)});
    margin-inline: auto;
  }

  &__dots {
    display: flex;
    justify-content: center;
    gap: rem(2);
    height: rem(4);
    margin-top: rem(3);
  }

  &__outside-line {
    margin: 0;
    padding: rem(4) rem(12) rem(8);
    font-size: var(--font-size-xs);
    color: var(--color-text-secondary);
  }

  &__day {
    display: flex;
    flex-direction: column;
    flex: 1;
    min-height: 0;
    border-top: 1px solid var(--color-border);
  }

  &__day-head {
    display: flex;
    align-items: baseline;
    gap: rem(8);
    padding: rem(10) rem(12);
    border-bottom: 1px solid var(--color-border-subtle);
    background: var(--color-surface-raised);
  }

  &__day-title {
    margin: 0;
    font-size: var(--font-size-md);
    font-weight: 600;
  }

  &__day-count {
    font-family: var(--font-mono);
    font-size: var(--font-size-2xs);
    color: var(--color-text-subtle);
  }
}
</style>

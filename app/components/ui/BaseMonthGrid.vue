<template>
  <table
    ref="gridRef"
    class="base-month-grid"
    :class="{ 'base-month-grid--compact': compact }"
    role="grid"
    :aria-label="label"
  >
    <thead>
      <tr>
        <th
          v-for="weekday in WEEKDAYS"
          :key="weekday"
          class="base-month-grid__weekday"
          scope="col"
          :abbr="weekday"
        >
          <span aria-hidden="true">{{ compact ? weekday[0] : weekday.slice(0, 3) }}</span>
          <span class="g-visually-hidden">{{ weekday }}</span>
        </th>
      </tr>
    </thead>
    <tbody>
      <tr v-for="week in weeks" :key="week[0]?.date">
        <td
          v-for="day in week"
          :key="day.date"
          class="base-month-grid__day"
          :class="{
            'base-month-grid__day--outside': !day.isInMonth,
            'base-month-grid__day--weekend': day.isWeekend,
            'base-month-grid__day--today': day.date === todayDate,
            'base-month-grid__day--selected': day.date === selectedDate,
          }"
          :tabindex="day.date === activeDate ? 0 : -1"
          :aria-label="dayLabel ? dayLabel(day) : day.label"
          :aria-current="day.date === todayDate ? 'date' : undefined"
          :aria-selected="selectedDate === undefined ? undefined : day.date === selectedDate"
          :data-date="day.date"
          @keydown="onDayKeydown($event, day)"
          @focusin="activeDate = day.date"
          @click="onDayClick(day)"
        >
          <span class="base-month-grid__number" aria-hidden="true">{{ day.dayOfMonth }}</span>
          <slot
            name="day"
            :day="day"
            :is-today="day.date === todayDate"
            :is-selected="day.date === selectedDate"
            :is-active="day.date === activeDate"
          />
        </td>
      </tr>
    </tbody>
  </table>
</template>

<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import type { IMonthGridDay } from '~/types/month-grid'
import { toOffsetMonthDay } from '~/utils/calendar'
import { toOffsetDay } from '#shared/utils/calendar-day'

/**
 * A month as a grid of days, Monday first: one tab stop, the arrows, Home/End and PageUp/PageDown
 * moving between days. A key that leaves the weeks shown asks for another month (`navigate`) and
 * focus lands on that day once it arrives. Enter or Space on a day — or, `compact`, a click — is
 * `activate`. Content inside a day reaches the tab order through the slot's `isActive`: only the
 * active day's controls should be tabbable, the rest `tabindex="-1"`.
 */
const props = defineProps<{
  /** Names the grid: the month it shows. */
  label: string
  weeks: IMonthGridDay[][]
  /** Day buttons of a phone instead of the desktop's cells holding content. */
  compact?: boolean
  /** `null` until known: only the browser knows what day it is. */
  todayDate?: string | null
  /** Given, even as `null`, the grid is a choice of one day and says which is chosen. */
  selectedDate?: string | null
  /** The day's accessible name; its full date by default. */
  dayLabel?: (day: IMonthGridDay) => string
}>()

const emit = defineEmits<{
  activate: [date: string]
  navigate: [date: string]
}>()

defineSlots<{
  day?: (props: {
    day: IMonthGridDay
    isToday: boolean
    isSelected: boolean
    isActive: boolean
  }) => unknown
}>()

const WEEKDAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']

const gridRef = ref<HTMLTableElement>()

const shownDates = computed(() => new Set(props.weeks.flat().map((day) => day.date)))

function findDefaultDate(): string {
  for (const date of [props.selectedDate, props.todayDate]) {
    if (date && shownDates.value.has(date)) return date
  }
  return props.weeks.flat().find((day) => day.isInMonth)?.date ?? ''
}

/** The day holding the grid's one tab stop. */
const activeDate = ref(findDefaultDate())
/** A key asked for another month: focus follows into it once its weeks arrive. */
let shouldFocusArrival = false

function focusActiveDay() {
  gridRef.value
    ?.querySelector<HTMLElement>(`[data-date="${activeDate.value}"]`)
    ?.focus({ preventScroll: false })
}

watch(
  () => props.weeks,
  async () => {
    if (!shownDates.value.has(activeDate.value)) activeDate.value = findDefaultDate()
    if (!shouldFocusArrival) return
    shouldFocusArrival = false
    await nextTick()
    focusActiveDay()
  },
)

watch(
  () => [props.selectedDate, props.todayDate],
  () => {
    if (props.selectedDate && shownDates.value.has(props.selectedDate)) {
      activeDate.value = props.selectedDate
    } else if (!shownDates.value.has(activeDate.value)) {
      activeDate.value = findDefaultDate()
    }
  },
)

function findWeek(date: string): IMonthGridDay[] | undefined {
  return props.weeks.find((week) => week.some((day) => day.date === date))
}

function toTargetDate(key: string, date: string): string | undefined {
  switch (key) {
    case 'ArrowLeft':
      return toOffsetDay(date, -1)
    case 'ArrowRight':
      return toOffsetDay(date, 1)
    case 'ArrowUp':
      return toOffsetDay(date, -7)
    case 'ArrowDown':
      return toOffsetDay(date, 7)
    case 'Home':
      return findWeek(date)?.[0]?.date
    case 'End':
      return findWeek(date)?.at(-1)?.date
    case 'PageUp':
      return toOffsetMonthDay(date, -1)
    case 'PageDown':
      return toOffsetMonthDay(date, 1)
    default:
      return undefined
  }
}

async function moveTo(date: string) {
  activeDate.value = date
  if (shownDates.value.has(date)) {
    await nextTick()
    focusActiveDay()
    return
  }
  shouldFocusArrival = true
  emit('navigate', date)
}

/** Only keys on the day itself: Enter on a link inside it is the link's. */
function onDayKeydown(event: KeyboardEvent, day: IMonthGridDay) {
  if (event.target !== event.currentTarget) return

  if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault()
    emit('activate', day.date)
    return
  }

  const target = toTargetDate(event.key, day.date)
  if (target === undefined) return
  event.preventDefault()
  void moveTo(target)
}

function onDayClick(day: IMonthGridDay) {
  if (props.compact) emit('activate', day.date)
}
</script>

<style lang="scss" scoped>
.base-month-grid {
  width: 100%;
  table-layout: fixed;
  border-collapse: collapse;

  &__weekday {
    padding: rem(7) rem(9);
    border-bottom: 1px solid var(--color-border);
    background: var(--color-surface-raised);
    font-family: var(--font-mono);
    font-size: var(--font-size-2xs);
    font-weight: 400;
    letter-spacing: 0.1em;
    text-align: left;
    text-transform: uppercase;
    color: var(--color-text-subtle);
  }

  // Relative so a day's own controls can sit in its corner
  &__day {
    position: relative;
    height: rem(112);
    padding: rem(6) rem(6) rem(7);
    border: 1px solid var(--color-border-subtle);
    vertical-align: top;
    background: var(--color-surface);

    &:first-child {
      border-left: 0;
    }

    &:last-child {
      border-right: 0;
    }

    // Inside the cell: its neighbours would paint over an outline set outside it
    @include focus-ring(calc(var(--focus-ring-width) * -1));

    &--weekend {
      background: var(--color-canvas);
    }

    &--outside {
      background: var(--color-surface-raised);
    }
  }

  tbody tr:last-child &__day {
    border-bottom: 0;
  }

  &__number {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-width: rem(22);
    height: rem(22);
    margin-bottom: rem(4);
    padding: 0 rem(2);
    border-radius: var(--radius-pill);
    font-family: var(--font-mono);
    font-size: var(--font-size-xs);
    color: var(--color-text-secondary);
  }

  &__day--outside &__number {
    color: var(--color-text-subtle);
  }

  &__day--today &__number {
    background: var(--color-accent);
    color: var(--color-text-on-accent);
  }

  &--compact &__weekday {
    height: rem(20);
    padding: 0;
    border-bottom: 0;
    background: none;
    letter-spacing: 0;
    text-align: center;
  }

  &--compact &__day {
    height: rem(44);
    padding: 0;
    border: 0;
    border-radius: var(--radius-md);
    vertical-align: middle;
    text-align: center;
    background: none;
    cursor: pointer;
  }

  &--compact &__number {
    width: rem(30);
    height: rem(30);
    margin: 0 auto;
    padding: 0;
    font-size: var(--font-size-sm);
    color: var(--color-text);
  }

  &--compact &__day--outside &__number {
    color: var(--color-text-subtle);
  }

  &--compact &__day--today &__number {
    background: none;
    box-shadow: inset 0 0 0 1px var(--color-accent);
    color: var(--color-accent);
  }

  &--compact &__day--selected &__number {
    background: var(--color-accent);
    box-shadow: none;
    color: var(--color-text-on-accent);
  }
}
</style>

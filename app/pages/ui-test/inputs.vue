<template>
  <UiTestPage title="Inputs">
    <template #lede>
      The controls that edit a value. Every one is 36px tall; a text field shows focus by
      recolouring its own border, never with a ring.
    </template>

    <UiTestSection title="Text field" component="BaseInput">
      <template #description>
        <code>BaseInput</code> has no <code>disabled</code> prop, so no disabled state is shown.
      </template>
      <UiTestSpecimen label="label + placeholder">
        <BaseInput id="input-empty" v-model="text.empty" label="Company" placeholder="Acme Inc." />
      </UiTestSpecimen>
      <UiTestSpecimen label="filled">
        <BaseInput id="input-filled" v-model="text.filled" label="Company" />
      </UiTestSpecimen>
      <UiTestSpecimen label="hint">
        <BaseInput
          id="input-hint"
          v-model="text.hint"
          label="Field key"
          hint="Lowercase letters, digits and underscores."
        />
      </UiTestSpecimen>
      <UiTestSpecimen label="error (replaces the hint)">
        <BaseInput
          id="input-error"
          v-model="text.error"
          label="Field key"
          hint="Lowercase letters, digits and underscores."
          error="A field with this key already exists."
        />
      </UiTestSpecimen>
      <UiTestSpecimen label="invalid, no message">
        <BaseInput id="input-invalid" v-model="text.invalid" label="Amount" invalid />
      </UiTestSpecimen>
      <UiTestSpecimen label="leading icon">
        <BaseInput
          id="input-icon"
          v-model="text.search"
          icon="material-symbols:search-rounded"
          aria-label="Search this table"
          placeholder="Search this table"
        />
      </UiTestSpecimen>
      <UiTestSpecimen label="type · email">
        <BaseInput
          id="input-email"
          v-model="text.email"
          type="email"
          label="Email"
          autocomplete="off"
          placeholder="you@example.com"
        />
      </UiTestSpecimen>
      <UiTestSpecimen label="type · password">
        <BaseInput
          id="input-password"
          v-model="text.password"
          type="password"
          label="Password"
          autocomplete="off"
        />
      </UiTestSpecimen>
      <UiTestSpecimen label="type · number">
        <BaseInput id="input-number" v-model="text.number" type="number" label="Contract value" />
        <template #readout>{{ JSON.stringify(text.number) }}</template>
      </UiTestSpecimen>
      <UiTestSpecimen label="type · date">
        <BaseInput id="input-date" v-model="text.date" type="date" label="Signed on" />
        <template #readout>{{ JSON.stringify(text.date) }}</template>
      </UiTestSpecimen>
      <UiTestSpecimen label="type · month">
        <BaseInput id="input-month" v-model="text.month" type="month" label="Billing month" />
        <template #readout>{{ JSON.stringify(text.month) }}</template>
      </UiTestSpecimen>
      <UiTestSpecimen label="type · time">
        <BaseInput id="input-time" v-model="text.time" type="time" label="Opens at" />
        <template #readout>{{ JSON.stringify(text.time) }}</template>
      </UiTestSpecimen>
      <UiTestSpecimen label="type · datetime-local">
        <BaseInput
          id="input-datetime"
          v-model="text.datetime"
          type="datetime-local"
          label="Kickoff at"
        />
        <template #readout>{{ JSON.stringify(text.datetime) }}</template>
      </UiTestSpecimen>
      <UiTestSpecimen label="type · tel">
        <BaseInput id="input-tel" v-model="text.tel" type="tel" label="Phone" />
        <template #readout>{{ JSON.stringify(text.tel) }}</template>
      </UiTestSpecimen>
      <UiTestSpecimen label="type · url">
        <BaseInput
          id="input-url"
          v-model="text.url"
          type="url"
          label="Website"
          placeholder="https://"
        />
        <template #readout>{{ JSON.stringify(text.url) }}</template>
      </UiTestSpecimen>
      <UiTestSpecimen label="no visible label (aria-label)">
        <BaseInput
          id="input-aria"
          v-model="text.aria"
          aria-label="Unlabelled field"
          placeholder="Named by aria-label"
        />
      </UiTestSpecimen>
      <UiTestSpecimen label="long value">
        <BaseInput id="input-long" v-model="text.long" label="Notes" />
      </UiTestSpecimen>
      <UiTestSpecimen label="debounce 500ms">
        <BaseInput id="input-debounce" v-model="text.debounced" label="Debounced" :debounce="500" />
        <template #readout>model: {{ JSON.stringify(text.debounced) }}</template>
      </UiTestSpecimen>
      <UiTestSpecimen label="trim">
        <BaseInput id="input-trim" v-model="text.trimmed" label="Trimmed" trim />
        <template #readout>model: {{ JSON.stringify(text.trimmed) }}</template>
      </UiTestSpecimen>
    </UiTestSection>

    <UiTestSection title="Text area" component="BaseTextarea">
      <UiTestSpecimen label="label + placeholder">
        <BaseTextarea
          id="textarea-empty"
          v-model="longText.empty"
          label="Notes"
          placeholder="Anything worth remembering"
        />
      </UiTestSpecimen>
      <UiTestSpecimen label="filled · several lines">
        <BaseTextarea id="textarea-filled" v-model="longText.filled" label="Notes" />
        <template #readout>{{ JSON.stringify(longText.filled) }}</template>
      </UiTestSpecimen>
      <UiTestSpecimen label="hint">
        <BaseTextarea
          id="textarea-hint"
          v-model="longText.hint"
          label="Notes"
          hint="Line breaks are kept."
        />
      </UiTestSpecimen>
      <UiTestSpecimen label="error (replaces the hint)">
        <BaseTextarea
          id="textarea-error"
          v-model="longText.error"
          label="Notes"
          hint="Line breaks are kept."
          error="Must be at most 10000 characters"
        />
      </UiTestSpecimen>
      <UiTestSpecimen label="mono (JSON)">
        <BaseTextarea id="textarea-mono" v-model="longText.mono" label="Payload" mono />
      </UiTestSpecimen>
      <UiTestSpecimen label="rows · 2">
        <BaseTextarea id="textarea-rows" v-model="longText.rows" label="Summary" :rows="2" />
      </UiTestSpecimen>
      <UiTestSpecimen label="trim">
        <BaseTextarea id="textarea-trim" v-model="longText.trimmed" label="Trimmed" trim />
        <template #readout>model: {{ JSON.stringify(longText.trimmed) }}</template>
      </UiTestSpecimen>
    </UiTestSection>

    <UiTestSection title="Checkbox" component="BaseCheckbox">
      <UiTestSpecimen label="unchecked">
        <BaseCheckbox id="checkbox-off" v-model="checks.off" label="Required" />
      </UiTestSpecimen>
      <UiTestSpecimen label="checked">
        <BaseCheckbox id="checkbox-on" v-model="checks.on" label="Required" />
      </UiTestSpecimen>
      <UiTestSpecimen label="hint">
        <BaseCheckbox
          id="checkbox-hint"
          v-model="checks.hint"
          label="Allow several values"
          hint="Each record can then link to more than one."
        />
      </UiTestSpecimen>
      <UiTestSpecimen label="error · unchecked">
        <BaseCheckbox
          id="checkbox-error-off"
          v-model="checks.errorOff"
          label="I understand"
          error="Tick this to continue."
        />
      </UiTestSpecimen>
      <UiTestSpecimen label="error · checked">
        <BaseCheckbox
          id="checkbox-error-on"
          v-model="checks.errorOn"
          label="I understand"
          error="Tick this to continue."
        />
      </UiTestSpecimen>
      <UiTestSpecimen label="disabled · unchecked">
        <BaseCheckbox
          id="checkbox-disabled-off"
          v-model="checks.disabledOff"
          label="Locked off"
          disabled
        />
      </UiTestSpecimen>
      <UiTestSpecimen label="disabled · checked">
        <BaseCheckbox
          id="checkbox-disabled-on"
          v-model="checks.disabledOn"
          label="Locked on"
          disabled
        />
      </UiTestSpecimen>
      <UiTestSpecimen label="long label">
        <BaseCheckbox
          id="checkbox-long"
          v-model="checks.long"
          label="Index this field so filtering and sorting on it stay fast as the table grows past thousands of records"
        />
      </UiTestSpecimen>
    </UiTestSection>

    <UiTestSection title="Range" component="BaseRange">
      <UiTestSpecimen label="number · empty">
        <BaseRange
          id="range-number-empty"
          v-model="ranges.numberEmpty"
          type="number"
          label="Contract value"
        />
        <template #readout>{{ JSON.stringify(ranges.numberEmpty) }}</template>
      </UiTestSpecimen>
      <UiTestSpecimen label="number · filled">
        <BaseRange
          id="range-number-filled"
          v-model="ranges.numberFilled"
          type="number"
          label="Contract value"
        />
        <template #readout>{{ JSON.stringify(ranges.numberFilled) }}</template>
      </UiTestSpecimen>
      <UiTestSpecimen label="date · one bound">
        <BaseRange id="range-date" v-model="ranges.date" type="date" label="Signed on" />
        <template #readout>{{ JSON.stringify(ranges.date) }}</template>
      </UiTestSpecimen>
      <UiTestSpecimen label="month">
        <BaseRange id="range-month" v-model="ranges.month" type="month" label="Billing month" />
        <template #readout>{{ JSON.stringify(ranges.month) }}</template>
      </UiTestSpecimen>
      <UiTestSpecimen label="time">
        <BaseRange id="range-time" v-model="ranges.time" type="time" label="Opens at" />
        <template #readout>{{ JSON.stringify(ranges.time) }}</template>
      </UiTestSpecimen>
      <UiTestSpecimen label="datetime-local">
        <BaseRange
          id="range-datetime"
          v-model="ranges.datetime"
          type="datetime-local"
          label="Kickoff at"
        />
        <template #readout>{{ JSON.stringify(ranges.datetime) }}</template>
      </UiTestSpecimen>
      <UiTestSpecimen label="text (a caller parses the bounds)">
        <BaseRange id="range-text" v-model="ranges.text" type="text" label="Time spent" />
        <template #readout>{{ JSON.stringify(ranges.text) }}</template>
      </UiTestSpecimen>
      <UiTestSpecimen label="no label">
        <BaseRange id="range-unlabelled" v-model="ranges.unlabelled" type="number" />
        <template #readout>{{ JSON.stringify(ranges.unlabelled) }}</template>
      </UiTestSpecimen>
    </UiTestSection>

    <UiTestSection title="File drop" component="BaseFileDrop">
      <template #description>
        Picks files by its button or a drop, and hands them on; where they go is the caller’s.
      </template>
      <UiTestSpecimen label="one file">
        <BaseFileDrop
          button-label="Add file"
          @select="pickedFiles = $event.map((file) => file.name)"
        />
        <template #readout>{{ JSON.stringify(pickedFiles) }}</template>
      </UiTestSpecimen>
      <UiTestSpecimen label="several, images only">
        <BaseFileDrop
          button-label="Add images"
          accept="image/png,image/jpeg"
          multiple
          @select="pickedFiles = $event.map((file) => file.name)"
        />
      </UiTestSpecimen>
      <UiTestSpecimen label="busy">
        <BaseFileDrop button-label="Add files" busy />
      </UiTestSpecimen>
      <UiTestSpecimen label="disabled">
        <BaseFileDrop button-label="Add files" disabled />
      </UiTestSpecimen>
    </UiTestSection>

    <UiTestSection title="Rating" component="BaseRating">
      <template #description>
        Arrows move the score, Home and End jump, Delete or Backspace clears; choosing the current
        star again clears it too.
      </template>
      <UiTestSpecimen label="unrated · five stars">
        <BaseRating id="rating-empty" v-model="ratings.empty" label="Score" />
        <template #readout>{{ JSON.stringify(ratings.empty) }}</template>
      </UiTestSpecimen>
      <UiTestSpecimen label="rated · ten stars">
        <BaseRating id="rating-ten" v-model="ratings.ten" :max="10" label="Score" />
        <template #readout>{{ JSON.stringify(ratings.ten) }}</template>
      </UiTestSpecimen>
      <UiTestSpecimen label="error">
        <BaseRating
          id="rating-error"
          v-model="ratings.error"
          label="Score"
          error="Score is required"
        />
      </UiTestSpecimen>
      <UiTestSpecimen label="read-only (a table cell)">
        <BaseRating :model-value="4" readonly />
      </UiTestSpecimen>
    </UiTestSection>

    <UiTestSection title="Segmented" component="BaseSegmented">
      <UiTestSpecimen label="two options · label">
        <BaseSegmented
          id="segmented-two"
          v-model="segments.two"
          label="Match"
          :options="TWO_OPTIONS"
        />
        <template #readout>{{ segments.two }}</template>
      </UiTestSpecimen>
      <UiTestSpecimen label="three options · aria-label">
        <BaseSegmented
          id="segmented-three"
          v-model="segments.three"
          aria-label="Sort direction"
          :options="THREE_OPTIONS"
        />
        <template #readout>{{ segments.three }}</template>
      </UiTestSpecimen>
      <UiTestSpecimen label="five options">
        <BaseSegmented
          id="segmented-five"
          v-model="segments.five"
          label="Priority"
          :options="FIVE_OPTIONS"
        />
        <template #readout>{{ segments.five }}</template>
      </UiTestSpecimen>
      <UiTestSpecimen label="icons · aria-label">
        <BaseSegmented
          id="segmented-icons"
          v-model="segments.icons"
          aria-label="View"
          :options="ICON_OPTIONS"
        />
        <template #readout>{{ segments.icons }}</template>
      </UiTestSpecimen>
      <UiTestSpecimen label="icons only · labels as tooltips">
        <BaseSegmented
          id="segmented-icon-only"
          v-model="segments.icons"
          aria-label="View"
          :options="ICON_OPTIONS"
          icon-only
        />
        <template #readout>{{ segments.icons }}</template>
      </UiTestSpecimen>
      <UiTestSpecimen label="model matches no option">
        <BaseSegmented
          id="segmented-none"
          v-model="segments.none"
          label="Match"
          :options="TWO_OPTIONS"
        />
        <template #readout>{{ JSON.stringify(segments.none) }}</template>
      </UiTestSpecimen>
      <UiTestSpecimen label="error">
        <BaseSegmented
          id="segmented-error"
          v-model="segments.error"
          label="Signed"
          :options="UNSET_OPTIONS"
          error="Signed is required"
        />
        <template #readout>{{ JSON.stringify(segments.error) }}</template>
      </UiTestSpecimen>
      <UiTestSpecimen label="links · current page chosen">
        <BaseSegmented
          aria-label="Showcase pages"
          :links="[
            { label: 'Inputs', to: '/ui-test/inputs' },
            { label: 'Select', to: '/ui-test/select' },
          ]"
        />
      </UiTestSpecimen>
    </UiTestSection>

    <UiTestSection title="Reorder list" component="BaseReorderList">
      <template #description>
        Rows to pick from and put in order with the keyboard: a checkbox, the row's own controls,
        then Move up and Move down. A row moves only past another movable one, and a row with no
        place in the order has no moves; a row that is off may be kept from being turned on.
      </template>
      <UiTestSpecimen label="chosen rows move · the rest wait · at most three" wide>
        <BaseReorderList
          id-prefix="reorder-demo"
          :items="reorderItems"
          @toggle="toggleReorderItem"
          @move="moveReorderItem"
        />
        <template #readout>{{ reorderChosen.join(', ') || 'none' }}</template>
      </UiTestSpecimen>
      <UiTestSpecimen label="a control per row" wide>
        <BaseReorderList
          id-prefix="reorder-controls"
          :items="reorderControlItems"
          @toggle="toggleReorderItem"
          @move="moveReorderItem"
        >
          <template #controls="{ item }">
            <BaseBadge>{{ item.key }}</BaseBadge>
          </template>
        </BaseReorderList>
      </UiTestSpecimen>
    </UiTestSection>

    <UiTestSection title="Field message" component="BaseFieldMessage">
      <template #description>
        The line under a field: the error replaces the hint on the same line. Without an
        <code>id</code> it stands alone, as a failed load's alert with its retry.
      </template>
      <UiTestSpecimen label="hint">
        <BaseFieldMessage id="message-hint" hint="At least 8 characters." />
      </UiTestSpecimen>
      <UiTestSpecimen label="error replaces the hint">
        <BaseFieldMessage
          id="message-error"
          hint="At least 8 characters."
          error="Password is too short."
        />
      </UiTestSpecimen>
      <UiTestSpecimen label="standalone · retry action">
        <BaseFieldMessage error="Couldn’t load your tables.">
          <template #action>
            <BaseButton variant="link" @click="retryCount += 1">Try again</BaseButton>
          </template>
        </BaseFieldMessage>
        <template #readout>retried {{ retryCount }}×</template>
      </UiTestSpecimen>
    </UiTestSection>

    <UiTestSection title="Colour picker" component="BaseColorPicker">
      <UiTestSpecimen label="each starting colour" wide>
        <div class="swatch-row">
          <BaseColorPicker
            v-for="color in BADGE_COLORS"
            :key="color"
            v-model="pickerColors[color]"
            :label="`Starts ${BADGE_COLOR_LABELS[color]}`"
          />
        </div>
        <template #readout>{{ Object.values(pickerColors).join(', ') }}</template>
      </UiTestSpecimen>
      <UiTestSpecimen label="disabled">
        <BaseColorPicker v-model="disabledColor" label="Locked colour" disabled />
      </UiTestSpecimen>
    </UiTestSection>
  </UiTestPage>
</template>

<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import { useSeoMeta } from '#imports'
import type { IReorderItem } from '~/types/reorder-list'
import type { ISegmentedOption, ISelectOption } from '~/types/select'
import { BADGE_COLORS, BADGE_COLOR_LABELS } from '#shared/constants/color'
import type { TBadgeColor } from '#shared/types/color'
import type { IDateRange, INumberRange } from '#shared/types/range'

useSeoMeta({ title: 'Inputs · Component showcase' })

const REORDER_FIELDS = ['Company', 'Value', 'Signed on', 'Owner', 'Notes']
const REORDER_MAX = 3
const reorderChosen = ref(['Value', 'Signed on'])

function toReorderItems(isFullAllowed: boolean): IReorderItem[] {
  const isFull = isFullAllowed && reorderChosen.value.length >= REORDER_MAX
  const others = REORDER_FIELDS.filter((name) => !reorderChosen.value.includes(name))
  return [
    ...reorderChosen.value.map((name) => ({
      key: name,
      label: name,
      isChecked: true,
      isCheckable: true,
      isMovable: true,
    })),
    ...others.map((name) => ({
      key: name,
      label: name,
      isChecked: false,
      isCheckable: !isFull,
      isMovable: false,
    })),
  ]
}

const reorderItems = computed(() => toReorderItems(true))
const reorderControlItems = computed(() => toReorderItems(false))

function toggleReorderItem(item: IReorderItem, isChecked: boolean) {
  reorderChosen.value = isChecked
    ? [...reorderChosen.value, item.key]
    : reorderChosen.value.filter((name) => name !== item.key)
}

function moveReorderItem(item: IReorderItem, index: number) {
  const names = reorderChosen.value.filter((name) => name !== item.key)
  names.splice(index, 0, item.key)
  reorderChosen.value = names
}

const text = reactive({
  empty: '',
  filled: 'Acme Inc.',
  hint: 'contract_value',
  error: 'company',
  invalid: '-12',
  search: '',
  email: '',
  password: 'hunter2',
  number: '1250.50',
  date: '2026-09-30',
  month: '2026-09',
  time: '09:30',
  datetime: '2026-03-10T09:30',
  tel: '',
  url: '',
  aria: '',
  long: 'Renewal pending legal review; the customer asked for a revised quote covering three additional regions and a longer support window.',
  debounced: '',
  trimmed: '',
})

const longText = reactive({
  empty: '',
  filled:
    'Renewal pending legal review.\nThe customer asked for a revised quote covering three regions.',
  hint: '',
  error: '',
  rows: '',
  mono: JSON.stringify({ seats: 12, regions: ['EU', 'UK'] }, null, 2),
  trimmed: '',
})

const checks = reactive({
  off: false,
  on: true,
  hint: false,
  errorOff: false,
  errorOn: true,
  disabledOff: false,
  disabledOn: true,
  long: false,
})

const ranges = reactive<{
  numberEmpty: INumberRange
  numberFilled: INumberRange
  date: IDateRange
  month: IDateRange
  time: IDateRange
  datetime: IDateRange
  text: IDateRange
  unlabelled: INumberRange
}>({
  numberEmpty: { from: null, to: null },
  numberFilled: { from: 100, to: 2500.5 },
  date: { from: '2026-01-01', to: null },
  month: { from: '2026-01', to: '2026-03' },
  time: { from: '09:00', to: '17:30' },
  datetime: { from: '2026-03-10T09:00', to: null },
  text: { from: '1h 30m', to: null },
  unlabelled: { from: null, to: 10 },
})

const pickedFiles = ref<string[]>([])

const ratings = reactive<Record<'empty' | 'ten' | 'error', number | null>>({
  empty: null,
  ten: 7,
  error: null,
})

const TWO_OPTIONS: ISelectOption[] = [
  { value: 'all', label: 'All' },
  { value: 'any', label: 'Any' },
]
const THREE_OPTIONS: ISelectOption[] = [
  { value: 'asc', label: 'Ascending' },
  { value: 'desc', label: 'Descending' },
  { value: 'none', label: 'None' },
]
const FIVE_OPTIONS: ISelectOption[] = [
  { value: '1', label: 'P1' },
  { value: '2', label: 'P2' },
  { value: '3', label: 'P3' },
  { value: '4', label: 'P4' },
  { value: '5', label: 'P5' },
]

const ICON_OPTIONS: ISegmentedOption[] = [
  { value: 'table', label: 'Table', icon: 'material-symbols:table-outline-rounded' },
  { value: 'calendar', label: 'Calendar', icon: 'material-symbols:calendar-month-outline-rounded' },
  { value: 'board', label: 'Kanban', icon: 'material-symbols:view-kanban-outline-rounded' },
]

const UNSET_OPTIONS: ISelectOption[] = [
  { value: 'true', label: 'Yes' },
  { value: 'false', label: 'No' },
  { value: '', label: 'Not set' },
]

const segments = reactive({
  two: 'all',
  three: 'desc',
  five: '3',
  icons: 'table',
  none: 'missing',
  error: '',
})

const retryCount = ref(0)

const pickerColors = reactive(
  Object.fromEntries(BADGE_COLORS.map((color) => [color, color])) as Record<
    TBadgeColor,
    TBadgeColor
  >,
)
const disabledColor = ref<TBadgeColor>('blue')
</script>

<style lang="scss" scoped>
.swatch-row {
  display: flex;
  flex-wrap: wrap;
  gap: rem(8);
}
</style>

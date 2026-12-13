<template>
  <BaseModal title="Card" variant="drawer" @close="emit('close')">
    <div class="records-board-card-panel">
      <p class="g-note">Only you see what cards show.</p>

      <BaseSelect
        :id="`${panelId}-title`"
        label="Title"
        :options="titleOptions"
        :model-value="toTitleSelectValue(chosenTitleField)"
        @update:model-value="setTitleField"
      />

      <div class="records-board-card-panel__fields">
        <span :id="fieldsHeadingId" class="records-board-card-panel__fields-heading"> Fields </span>
        <span class="g-note"> Up to {{ BOARD_CARD_FIELDS_MAX }}, in the order shown. </span>
      </div>
      <BaseReorderList
        ref="listRef"
        class="records-board-card-panel__list"
        :id-prefix="`${panelId}-field`"
        :aria-labelledby="fieldsHeadingId"
        :items="items"
        @toggle="toggleField"
        @move="moveField"
      />
    </div>

    <template #footer>
      <span class="g-note records-board-card-panel__summary">
        {{ formatCount(cardFields.length, 'field') }} under the title
      </span>
      <BaseButton v-if="!isAutomatic" variant="secondary" @click="reset">
        Reset to automatic
      </BaseButton>
      <BaseButton @click="emit('close')">Done</BaseButton>
    </template>
  </BaseModal>
</template>

<script setup lang="ts">
import { computed, nextTick, ref, useId } from 'vue'
import type { IReorderItem } from '~/types/reorder-list'
import { formatCount } from '~/utils/format'
import { buildTitleOptions, toTitleFieldKey, toTitleSelectValue } from '~/utils/record-title'
import { BOARD_CARD_FIELDS_MAX } from '#shared/constants/table-view'
import type { IField } from '#shared/types/field'
import { toCardColumns } from '#shared/utils/table-view'

/**
 * What the board's «Card» button opens: the field titling each card, and the fields under it,
 * chosen and ordered. Until the member chooses, both follow their column layout.
 */
const props = defineProps<{
  /** Every field the member sees; Created and Updated join them in the list. */
  fields: IField[]
  groupField: IField
  /** The title the member chose; `undefined` while automatic. */
  chosenTitleField: IField | undefined
  /** What titles a card now, chosen or not. */
  titleField: IField | undefined
  automaticTitleField: IField | undefined
  /** The fields a card shows under its title now, chosen or not, in order. */
  cardFields: IField[]
  /**
   * What is stored, which may hold keys the card leaves off — the grouping field, the title —
   * kept so they come back; `null` while automatic.
   */
  storedCardFieldKeys: string[] | null
  isAutomatic: boolean
}>()

const emit = defineEmits<{
  'update:titleFieldKey': [key: string | null]
  'update:cardFieldKeys': [keys: string[]]
  reset: []
  close: []
}>()

const panelId = useId()
const fieldsHeadingId = useId()
/** `BaseReorderList`'s exposed API; a generic component has no `InstanceType`. */
const listRef = ref<{ focusFirst: () => void }>()

const titleOptions = computed(() => buildTitleOptions(props.fields, props.automaticTitleField))

const cardFieldKeys = computed(() => props.cardFields.map((field) => field.key))

/** What an edit starts from: the stored keys, or the fields shown while automatic. */
const baseKeys = computed(() => props.storedCardFieldKeys ?? cardFieldKeys.value)

/** Shown fields first, in their order; then the rest as the table orders them, to add. */
const items = computed<IReorderItem[]>(() => {
  const isFull = baseKeys.value.length >= BOARD_CARD_FIELDS_MAX
  const others = toCardColumns(props.fields).filter(
    (field) =>
      field.key !== props.groupField.key &&
      field.key !== props.titleField?.key &&
      !cardFieldKeys.value.includes(field.key),
  )

  return [
    ...props.cardFields.map((field) => ({
      key: field.key,
      label: field.name,
      isChecked: true,
      isCheckable: true,
      isMovable: true,
    })),
    ...others.map((field) => ({
      key: field.key,
      label: field.name,
      isChecked: false,
      isCheckable: !isFull,
      isMovable: false,
    })),
  ]
})

function setTitleField(value: string) {
  emit('update:titleFieldKey', toTitleFieldKey(value))
}

function toggleField(item: IReorderItem, isChecked: boolean) {
  emit(
    'update:cardFieldKeys',
    isChecked ? [...baseKeys.value, item.key] : baseKeys.value.filter((key) => key !== item.key),
  )
}

/** The shown fields take their new order in the places they held; the keys left off stay put. */
function moveField(item: IReorderItem, index: number) {
  const shownKeys = cardFieldKeys.value.filter((key) => key !== item.key)
  shownKeys.splice(index, 0, item.key)
  const nextShown = shownKeys.values()
  emit(
    'update:cardFieldKeys',
    baseKeys.value.map((key) =>
      cardFieldKeys.value.includes(key) ? nextShown.next().value! : key,
    ),
  )
}

/** The reset button leaves with the choice, so focus moves to the list it reset. */
function reset() {
  emit('reset')
  void nextTick(() => listRef.value?.focusFirst())
}
</script>

<style lang="scss" scoped>
.records-board-card-panel {
  @include stack(12);

  &__fields {
    @include stack(2);
  }

  &__fields-heading {
    font-size: var(--font-size-md);
    font-weight: 500;
  }

  // The checkboxes' own padding lines their labels up with the select's
  &__list {
    margin-inline: rem(-8);
  }

  &__summary {
    flex: 1;
    min-width: 0;
  }
}
</style>

<template>
  <!--
    Two branches because `BaseSelect` ties `multiple` to its model's type on purpose; `multiple` is
    fixed for this control's lifetime, so the branch never swaps the focused element.
  -->
  <BaseSelect v-if="multiple" v-bind="selectProps" v-model="listModel" :multiple="true" />
  <BaseSelect v-else v-bind="selectProps" v-model="singleModel" />
</template>

<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { UNKNOWN_USER_LABEL } from '#shared/constants/record'
import type { IUserRef } from '#shared/types/auth'
import { useReferencedUsersStore } from '~/stores/referenced-users'
import type { ISelectOption } from '~/types/select'
import { toValueList } from '~/utils/value-shape'

const props = withDefaults(
  defineProps<{
    id: string
    label: string
    fieldId: string
    multiple?: boolean
    placeholder?: string
    clearable?: boolean
    error?: string
  }>(),
  { multiple: false, placeholder: undefined, clearable: false, error: undefined },
)

const model = defineModel<string | string[]>({ required: true })

const users = useReferencedUsersStore()

onMounted(() => void users.ensureOptions(props.fieldId))

/** Until the options answer, "no members" would be a claim about data nobody has seen yet. */
const emptyLabel = computed(() => {
  const status = users.findOptionStatus(props.fieldId)
  if (status === 'idle' || status === 'loading') return 'Loading members…'
  if (status === 'failed') return 'Could not load members. Type to search instead.'
  return 'No members match'
})

const chosenIds = computed<string[]>(() => toValueList(model.value))

const listModel = computed<string[]>({
  get: () => chosenIds.value,
  set: (value) => (model.value = value),
})

const singleModel = computed<string>({
  get: () => (typeof model.value === 'string' ? model.value : (model.value[0] ?? '')),
  set: (value) => (model.value = value),
})

function toOption(user: IUserRef): ISelectOption {
  return { value: user.id, label: user.name }
}

const options = computed<ISelectOption[]>(() => {
  const candidates = users.optionsFor(props.fieldId)
  const offered = new Set(candidates.map((candidate) => candidate.id))

  // A member who has left is still shown, or saving the form would silently drop them
  const unlisted = chosenIds.value.filter((id) => !offered.has(id))

  return [
    ...candidates.map(toOption),
    ...unlisted.map((id) => ({ value: id, label: users.findUser(id)?.name ?? UNKNOWN_USER_LABEL })),
  ]
})

const selectProps = computed(() => ({
  id: props.id,
  label: props.label,
  options: options.value,
  searchable: true,
  loadOptions: search,
  placeholder: props.placeholder,
  clearable: props.clearable,
  error: props.error,
  emptyLabel: emptyLabel.value,
}))

function search(term: string, signal: AbortSignal): Promise<ISelectOption[]> {
  return users.searchOptions(props.fieldId, term, signal).then((rows) => rows.map(toOption))
}
</script>

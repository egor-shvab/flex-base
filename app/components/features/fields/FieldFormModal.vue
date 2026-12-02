<template>
  <BaseModal :title="mode === 'create' ? 'New field' : 'Edit field'" @close="emit('close')">
    <form :id="formId" class="field-form" novalidate @submit.prevent="submit">
      <BaseErrorBanner :message="serverError" />

      <BaseInput
        :id="nameId"
        v-model.trim="form.name"
        label="Field name"
        placeholder="e.g. First name"
        autofocus
        :error="errors.name"
      />

      <BaseSelect
        :id="typeId"
        v-model="form.type"
        label="Type"
        :options="typeOptions"
        :error="errors.type"
        :disabled="mode === 'edit'"
      />

      <BaseCheckbox v-if="!isComputedField(form)" v-model="form.required" label="Required" />

      <BaseCheckbox
        v-model="form.indexed"
        label="Speed up sorting and filtering"
        hint="Worth it for fields you sort or filter by often. Saving records gets a little slower."
      />

      <BaseCheckbox
        v-if="MULTI_VALUE_BY_TYPE[form.type]"
        v-model="form.multiple"
        label="Allow multiple values"
        :hint="
          isMultipleLocked
            ? 'A multi-value field cannot be changed back to a single value.'
            : undefined
        "
        :disabled="isMultipleLocked"
      />

      <template v-for="control in configControls" :key="control.key">
        <component
          :is="control.component"
          v-if="control.isVisible?.(configContext) ?? true"
          :id="`${formId}-${control.key}`"
          v-bind="control.props(configContext)"
          :error="errors[control.key]"
          :model-value="readConfigModel(control)"
          @update:model-value="applyConfigModel(control, $event)"
        />
      </template>

      <component
        :is="configEditor"
        v-if="configEditor"
        :form="form"
        :errors="errors"
        :is-editing="mode === 'edit'"
        @update="applyConfigChange"
      />
    </form>

    <template #footer>
      <BaseButton variant="secondary" :busy="isSubmitting" @click="emit('close')"
        >Cancel</BaseButton
      >
      <BaseButton type="submit" :form="formId" :loading="isSubmitting">
        {{ mode === 'create' ? 'Create field' : 'Save' }}
      </BaseButton>
    </template>
  </BaseModal>
</template>

<script setup lang="ts">
import { computed, useId, watch } from 'vue'
import { useForm } from '~/composables/useForm'
import { FIELD_CONFIG_CONTROLS, FIELD_CONFIG_EDITORS } from '~/field-types/registry'
import type { IFieldConfigContext, IFieldConfigControl } from '~/field-types/types'
import { isComputedField } from '#shared/field-types/computed'
import { toFieldOptionsInput } from '#shared/field-types/options'
import { FIELD_TYPES, FIELD_TYPE_LABELS, MULTI_VALUE_BY_TYPE } from '#shared/field-types/registry'
import { fieldInputSchema, type TFieldInput } from '#shared/validation/field'
import type { IField, TFieldType } from '#shared/types/field'

const props = withDefaults(
  defineProps<{
    mode: 'create' | 'edit'
    field?: IField
    submitHandler: (input: TFieldInput) => Promise<void>
  }>(),
  { field: undefined },
)

const emit = defineEmits<{ saved: []; close: [] }>()

const formId = useId()
const nameId = useId()
const typeId = useId()

const typeOptions: { value: TFieldType; label: string }[] = FIELD_TYPES.map((type) => ({
  value: type,
  label: FIELD_TYPE_LABELS[type],
}))

const { form, errors, serverError, isSubmitting, submit } = useForm({
  schema: fieldInputSchema,
  initial: {
    name: props.field?.name ?? '',
    type: (props.field?.type ?? 'TEXT') as TFieldType,
    required: props.field?.required ?? false,
    ...toFieldOptionsInput(props.field?.options ?? null),
    multiple: props.field?.options?.multiple ?? false,
    indexed: props.field?.indexed ?? false,
  },
  onSubmit: async (values) => {
    await props.submitHandler(values)
    emit('saved')
  },
})

const isMultipleLocked = computed(() => props.field?.options?.multiple === true)

// A computed type fills itself in: a Required ticked for the type before it would be refused
watch(
  () => form.type,
  (type) => {
    if (isComputedField({ type })) form.required = false
  },
)

const configControls = computed(() => FIELD_CONFIG_CONTROLS[form.type])

const configContext = computed<IFieldConfigContext>(() => ({ form, field: props.field }))

const configEditor = computed(() => FIELD_CONFIG_EDITORS[form.type])

function applyConfigChange(change: Partial<TFieldInput>) {
  Object.assign(form, change)
}

function readConfigModel(control: IFieldConfigControl): unknown {
  const value = form[control.key]
  return control.toControl ? control.toControl(value) : value
}

function applyConfigModel(control: IFieldConfigControl, model: unknown) {
  applyConfigChange({ [control.key]: control.fromControl ? control.fromControl(model) : model })
}
</script>

<style lang="scss" scoped>
.field-form {
  @include stack;
}
</style>

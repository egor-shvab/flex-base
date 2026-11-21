<template>
  <BaseField
    :id="choicesId"
    v-slot="{ labelId, describedBy }"
    label="Choices"
    :error="errors.choices"
  >
    <div
      class="select-choices-editor"
      role="group"
      :aria-labelledby="labelId"
      :aria-describedby="describedBy"
    >
      <div v-if="form.choices.length > 0" class="select-choices-editor__list">
        <div
          v-for="(choice, index) in form.choices"
          :key="rowIds[index]"
          class="select-choices-editor__choice"
        >
          <BaseColorPicker
            :model-value="choice.color"
            :label="`Colour for choice ${index + 1}`"
            @update:model-value="updateChoice(index, { color: $event })"
          />
          <BaseInput
            :id="`${choicesId}-${index}`"
            :model-value="choice.value"
            trim
            @update:model-value="updateChoice(index, { value: $event })"
          />
          <BaseButton
            variant="icon"
            prepend-icon="material-symbols:delete-outline-rounded"
            label="Remove choice"
            tone="danger"
            @click="removeChoice(index)"
          />
        </div>
      </div>
      <BaseButton
        variant="ghost"
        prepend-icon="material-symbols:add-rounded"
        class="select-choices-editor__add"
        @click="addChoice"
      >
        Add choice
      </BaseButton>
    </div>
  </BaseField>
</template>

<script setup lang="ts">
import { ref, useId } from 'vue'
import type { IFieldConfigEditorEmits, IFieldConfigEditorProps } from '~/field-types/types'
import { DEFAULT_BADGE_COLOR } from '#shared/constants/color'
import type { IFieldChoice } from '#shared/types/field'

const props = defineProps<IFieldConfigEditorProps>()
const emit = defineEmits<IFieldConfigEditorEmits>()

const choicesId = useId()

let nextRowId = 0
const rowIds = ref(props.form.choices.map(() => nextRowId++))

function updateChoice(index: number, change: Partial<IFieldChoice>) {
  emit('update', {
    choices: props.form.choices.map((choice, at) =>
      at === index ? { ...choice, ...change } : choice,
    ),
  })
}

function addChoice() {
  emit('update', { choices: [...props.form.choices, { value: '', color: DEFAULT_BADGE_COLOR }] })
  rowIds.value.push(nextRowId++)
}

function removeChoice(index: number) {
  emit('update', { choices: props.form.choices.filter((_, at) => at !== index) })
  rowIds.value.splice(index, 1)
}
</script>

<style lang="scss" scoped>
.select-choices-editor {
  @include stack(8);

  &__list {
    @include stack(8);

    max-height: rem(200);
    overflow-y: auto;
    // Room for focus states, which `overflow-y: auto` would clip (it computes `overflow-x` to
    // `auto` too); `overflow-clip-margin` applies only to `clip`
    padding: rem(4);
    margin: rem(-4);
  }

  &__choice {
    display: flex;
    align-items: center;
    gap: rem(8);

    :deep(.base-input) {
      flex: 1;
    }
  }

  &__add {
    align-self: flex-start;
  }
}
</style>

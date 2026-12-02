<template>
  <BaseField
    :id="id"
    v-slot="{ labelId, describedBy }"
    :label="label"
    :error="error ?? uploadError"
    :hint="hint"
  >
    <div class="file-field-input" role="group" :aria-labelledby="labelId">
      <ul v-if="attachedIds.length > 0" ref="listRef" class="file-field-input__list">
        <li v-for="(fileId, index) in attachedIds" :key="fileId" class="file-field-input__file">
          <Icon :name="FILE_ICON" class="file-field-input__icon" aria-hidden="true" />
          <span class="file-field-input__name">{{ nameOf(fileId) }}</span>
          <span v-if="sizeOf(fileId)" class="file-field-input__size">{{ sizeOf(fileId) }}</span>
          <BaseButton
            variant="icon"
            size="sm"
            prepend-icon="material-symbols:close-rounded"
            :label="`Remove ${nameOf(fileId)}`"
            @click="remove(fileId, index)"
          />
        </li>
      </ul>
      <BaseFileDrop
        v-if="canUpload"
        ref="dropRef"
        :button-label="buttonLabel"
        :accept="accept"
        :multiple="multiple"
        :busy="uploadingCount > 0"
        :described-by="describedBy"
        @select="upload"
      />
      <span class="g-visually-hidden" role="status">{{ uploadStatus }}</span>
      <span v-if="uploadingCount > 0" class="file-field-input__status" aria-hidden="true">
        {{ uploadStatus }}
      </span>
    </div>
  </BaseField>
</template>

<script setup lang="ts">
import { computed, nextTick, ref, useTemplateRef, watch } from 'vue'
import { UNKNOWN_FILE_LABEL } from '#shared/constants/record'
import type BaseFileDrop from '~/components/ui/BaseFileDrop.vue'
import { useReferencedFilesStore } from '~/stores/referenced-files'
import { useRelationsStore } from '~/stores/relations'
import { getApiErrorMessage } from '~/utils/api-error'
import { formatFileSize } from '~/utils/format'
import { toValueList } from '~/utils/value-shape'

/**
 * Uploads each chosen file to the field at once and holds the ids it gets back; the record keeps
 * them only once saved. A component of its type's folder because it talks to the server.
 */
const props = withDefaults(
  defineProps<{
    id: string
    label: string
    fieldId: string
    maxBytes: number
    multiple?: boolean
    accept?: string
    buttonLabel?: string
    hint?: string
    error?: string
  }>(),
  {
    multiple: false,
    accept: undefined,
    buttonLabel: 'Add file',
    hint: undefined,
    error: undefined,
  },
)

const model = defineModel<string | string[]>({ required: true })

const FILE_ICON = 'material-symbols:draft-outline-rounded'

const files = useReferencedFilesStore()
const relations = useRelationsStore()

const dropRef = useTemplateRef<InstanceType<typeof BaseFileDrop>>('dropRef')
const listRef = useTemplateRef<HTMLUListElement>('listRef')

const uploadingCount = ref(0)
const uploadError = ref<string | undefined>()

const attachedIds = computed<string[]>(() => toValueList(model.value))

// What was last written to the model, until the parent passes it back: an upload finishing before
// then, or a removal, builds on it rather than on a value that is about to be replaced
let attachedDraft: string[] | null = null
watch(model, () => {
  attachedDraft = null
})

function readCurrentIds(): string[] {
  return attachedDraft ?? attachedIds.value
}

/** Uploads go to the table whose page is open; with none, there is nowhere to send a file. */
const canUpload = computed(() => relations.optionSource !== null)

const uploadStatus = computed(() => {
  if (uploadingCount.value === 0) return ''
  return uploadingCount.value === 1
    ? 'Uploading 1 file…'
    : `Uploading ${uploadingCount.value} files…`
})

function nameOf(fileId: string): string {
  return files.findFile(fileId)?.name ?? UNKNOWN_FILE_LABEL
}

function sizeOf(fileId: string): string | undefined {
  const file = files.findFile(fileId)
  return file && formatFileSize(file.size)
}

function setAttached(ids: string[]) {
  attachedDraft = ids
  model.value = props.multiple ? ids : (ids.at(-1) ?? '')
}

/**
 * One request per file, in turn: a batch that fails part-way keeps what made it, and a batch chosen
 * while another runs adds to it.
 */
async function upload(chosen: File[]) {
  const source = relations.optionSource
  if (source === null) return

  uploadError.value = undefined
  const tooLarge = chosen.filter((file) => file.size > props.maxBytes)
  const accepted = chosen.filter((file) => file.size <= props.maxBytes)
  if (tooLarge.length > 0) {
    uploadError.value = `${tooLarge.map((file) => file.name).join(', ')}: larger than ${formatFileSize(props.maxBytes)}`
  }

  uploadingCount.value += accepted.length
  for (const file of accepted) {
    try {
      const uploaded = await files.uploadFile(source, props.fieldId, file)
      setAttached([...readCurrentIds(), uploaded.id])
    } catch (error) {
      uploadError.value = `${file.name}: ${getApiErrorMessage(error)}`
    } finally {
      uploadingCount.value -= 1
    }
  }
}

/** Focus moves to the next file, or to the button once none is left. */
async function remove(fileId: string, index: number) {
  setAttached(readCurrentIds().filter((id) => id !== fileId))
  await nextTick()

  const buttons = listRef.value?.querySelectorAll<HTMLButtonElement>('button') ?? []
  const next = buttons[Math.min(index, buttons.length - 1)]
  if (next) next.focus()
  else dropRef.value?.focus()
}
</script>

<style lang="scss" scoped>
.file-field-input {
  @include stack(8);

  &__list {
    @include stack(4);

    margin: 0;
    padding: 0;
    list-style: none;
  }

  &__file {
    display: flex;
    align-items: center;
    gap: rem(8);
    min-width: 0;
  }

  &__icon {
    flex: none;
    width: rem(18);
    height: rem(18);
    color: var(--color-text-secondary);
  }

  &__name {
    flex: 1;
    min-width: 0;
    font-size: var(--font-size-sm);

    @include truncate;
  }

  &__size,
  &__status {
    font-size: var(--font-size-xs);
    color: var(--color-text-secondary);
  }

  &__size {
    font-family: var(--font-mono);
  }
}
</style>

<template>
  <div
    class="base-file-drop"
    :class="{ 'base-file-drop--over': isOver }"
    @dragenter.prevent="onZoneDragenter"
    @dragover.prevent
    @dragleave="onZoneDragleave"
    @drop.prevent="onZoneDrop"
  >
    <BaseButton
      ref="buttonRef"
      variant="secondary"
      size="sm"
      prepend-icon="material-symbols:upload-rounded"
      :disabled="disabled"
      :busy="busy"
      :aria-describedby="describedBy"
      @click="inputRef?.click()"
    >
      {{ buttonLabel }}
    </BaseButton>
    <span class="base-file-drop__prompt" aria-hidden="true"
      >or drop {{ multiple ? 'them' : 'it' }} here</span
    >
    <input
      ref="inputRef"
      type="file"
      hidden
      :accept="accept"
      :multiple="multiple"
      :disabled="disabled"
      @change="onInputChange"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, useTemplateRef } from 'vue'
import type { ComponentPublicInstance } from 'vue'

/**
 * Picks files by its button — the keyboard's way — or by a drop onto it, and hands them on; it
 * knows nothing of where they go. The native input is `hidden` — out of the tab order, the tree and
 * the layout — and opened by the button, which names the action; a script may still click it.
 */
const props = withDefaults(
  defineProps<{
    buttonLabel: string
    accept?: string
    multiple?: boolean
    disabled?: boolean
    busy?: boolean
    describedBy?: string
  }>(),
  { accept: undefined, multiple: false, disabled: false, busy: false, describedBy: undefined },
)

const emit = defineEmits<{ select: [files: File[]] }>()

const inputRef = useTemplateRef<HTMLInputElement>('inputRef')
const buttonRef = useTemplateRef<ComponentPublicInstance>('buttonRef')
const isOver = ref(false)

// Counted, not flagged: entering a child fires `dragleave` on the zone before `dragenter` on it
let dragDepth = 0

function selectFiles(list: FileList | null | undefined) {
  const files = [...(list ?? [])]
  if (files.length === 0 || props.disabled) return

  emit('select', props.multiple ? files : files.slice(0, 1))
}

function onInputChange() {
  selectFiles(inputRef.value?.files)
  // Cleared, or choosing the same file again would fire no `change`
  if (inputRef.value) inputRef.value.value = ''
}

function onZoneDragenter() {
  dragDepth += 1
  isOver.value = !props.disabled
}

function onZoneDragleave() {
  dragDepth = Math.max(dragDepth - 1, 0)
  if (dragDepth === 0) isOver.value = false
}

function onZoneDrop(event: DragEvent) {
  dragDepth = 0
  isOver.value = false
  selectFiles(event.dataTransfer?.files)
}

function focus() {
  ;(buttonRef.value?.$el as HTMLElement | undefined)?.focus()
}

defineExpose({ focus })
</script>

<style lang="scss" scoped>
.base-file-drop {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: rem(10);
  padding: rem(10) rem(12);
  border: 1px dashed var(--color-border-control);
  border-radius: var(--radius-md);

  &--over {
    border-style: solid;
    border-color: var(--color-accent);
    background: var(--color-surface-muted);
  }

  &__prompt {
    font-size: var(--font-size-sm);
    color: var(--color-text-secondary);
  }
}
</style>

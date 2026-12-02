<template>
  <span
    ref="handleRef"
    class="records-column-resizer"
    :class="{ 'records-column-resizer--dragging': isDragging }"
    role="separator"
    aria-orientation="vertical"
    :aria-label="`Resize ${name}`"
    :aria-valuemin="COLUMN_WIDTH_MIN"
    :aria-valuemax="COLUMN_WIDTH_MAX"
    :aria-valuenow="width ?? measuredWidth"
    :aria-valuetext="width === null ? `Auto, ${measuredWidth} pixels` : `${width} pixels`"
    tabindex="0"
    @pointerdown="onHandlePointerdown"
    @pointermove="onHandlePointermove"
    @pointerup="onHandlePointerup"
    @pointercancel="onHandlePointerup"
    @keydown.left.prevent="stepWidth(-1)"
    @keydown.right.prevent="stepWidth(1)"
    @dblclick="emit('resize', null)"
  />
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { COLUMN_WIDTH_MAX, COLUMN_WIDTH_MIN } from '#shared/constants/column-layout'
import { toColumnWidth } from '~/utils/column-layout'

const props = defineProps<{
  name: string
  /** The stored width; `null` while the column is content-sized. */
  width: number | null
}>()

const emit = defineEmits<{ resize: [width: number | null] }>()

const WIDTH_STEP = 16

const handleRef = ref<HTMLElement>()
/** The header cell as rendered: what a step starts from while the column is content-sized. */
const measuredWidth = ref(COLUMN_WIDTH_MIN)
const isDragging = ref(false)

let dragStart = { pointerX: 0, width: 0 }
let resizeObserver: ResizeObserver | undefined

function readHeadWidth(): number {
  return handleRef.value?.parentElement?.getBoundingClientRect().width ?? COLUMN_WIDTH_MIN
}

function onHandlePointerdown(event: PointerEvent) {
  if (event.button !== 0) return
  event.preventDefault()
  handleRef.value?.setPointerCapture(event.pointerId)
  dragStart = { pointerX: event.clientX, width: readHeadWidth() }
  isDragging.value = true
}

function onHandlePointermove(event: PointerEvent) {
  if (!isDragging.value) return
  emit('resize', toColumnWidth(dragStart.width + event.clientX - dragStart.pointerX))
}

function onHandlePointerup() {
  isDragging.value = false
}

function stepWidth(direction: 1 | -1) {
  emit('resize', toColumnWidth((props.width ?? readHeadWidth()) + direction * WIDTH_STEP))
}

onMounted(() => {
  const head = handleRef.value?.parentElement
  if (!head) return

  measuredWidth.value = Math.round(readHeadWidth())
  resizeObserver = new ResizeObserver(() => {
    measuredWidth.value = Math.round(readHeadWidth())
  })
  resizeObserver.observe(head)
})

onBeforeUnmount(() => resizeObserver?.disconnect())
</script>

<style lang="scss" scoped>
.records-column-resizer {
  position: absolute;
  top: 0;
  right: 0;
  width: rem(24);
  height: 100%;
  border-radius: var(--radius-xs);
  box-shadow: inset -1px 0 0 var(--color-border-subtle);
  cursor: col-resize;
  touch-action: none;

  // Inset: the next header cell paints over anything drawn past this one's edge
  @include focus-ring(rem(-2));

  @include hover {
    box-shadow: inset -2px 0 0 var(--color-border-strong);
  }

  &:focus-visible,
  &--dragging {
    box-shadow: inset -2px 0 0 var(--color-accent);
  }
}
</style>

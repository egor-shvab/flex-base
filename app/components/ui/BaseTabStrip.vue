<template>
  <div class="base-tab-strip">
    <div
      ref="listRef"
      class="base-tab-strip__list"
      role="tablist"
      :aria-label="label"
      @keydown="onListKeydown"
    >
      <button
        v-for="(tab, index) in tabs"
        :id="tabId(index)"
        :key="tab.key"
        type="button"
        role="tab"
        class="base-tab-strip__tab"
        :aria-selected="index === selectedIndex"
        :aria-controls="panelId"
        :tabindex="index === selectedIndex ? 0 : -1"
        @click="select(index)"
      >
        <BaseDot v-if="tab.color !== undefined" :color="tab.color" />
        <span class="base-tab-strip__label">{{ tab.label }}</span>
        <span v-if="tab.count !== undefined" class="base-tab-strip__count">{{ tab.count }}</span>
      </button>
    </div>

    <div
      :id="panelId"
      class="base-tab-strip__panel"
      role="tabpanel"
      :aria-labelledby="selectedIndex === -1 ? undefined : tabId(selectedIndex)"
      tabindex="0"
    >
      <slot />
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import type { ITabStripTab } from '~/types/select'

/**
 * Tabs over one panel, bound by `v-model` to a tab's `key`. The arrows, Home and End move the
 * selection with focus, as the panel's content is already at hand; the strip scrolls sideways and
 * keeps the selected tab in view.
 */
const props = defineProps<{
  id: string
  /** Names the tablist. */
  label: string
  tabs: ITabStripTab[]
}>()

const model = defineModel<string>({ required: true })

defineSlots<{ default?: () => unknown }>()

const listRef = ref<HTMLElement>()

const panelId = computed(() => `${props.id}-panel`)
const selectedIndex = computed(() => props.tabs.findIndex((tab) => tab.key === model.value))

/** By position: a key is the caller's text, and may not be a valid id. */
function tabId(index: number): string {
  return `${props.id}-tab-${index}`
}

function findTab(index: number): HTMLElement | undefined {
  return listRef.value?.querySelectorAll<HTMLElement>('[role="tab"]')[index]
}

function select(index: number) {
  const tab = props.tabs[index]
  if (tab && tab.key !== model.value) model.value = tab.key
}

function moveTo(index: number) {
  const count = props.tabs.length
  if (count === 0) return
  const next = (index + count) % count
  select(next)
  findTab(next)?.focus()
}

/** From the focused tab, which a click or the selection would otherwise leave behind. */
function findFocusedIndex(): number {
  const tabs = [...(listRef.value?.querySelectorAll('[role="tab"]') ?? [])]
  const focused = tabs.findIndex((tab) => tab === document.activeElement)
  return focused === -1 ? Math.max(selectedIndex.value, 0) : focused
}

function onListKeydown(event: KeyboardEvent) {
  const from = findFocusedIndex()
  const keys: Record<string, () => void> = {
    ArrowLeft: () => moveTo(from - 1),
    ArrowRight: () => moveTo(from + 1),
    Home: () => moveTo(0),
    End: () => moveTo(props.tabs.length - 1),
  }

  const action = keys[event.key]
  if (!action) return

  event.preventDefault()
  action()
}

/** `nearest`, so a tab already in view does not move, and the page around it never scrolls. */
function revealSelected() {
  findTab(selectedIndex.value)?.scrollIntoView?.({ block: 'nearest', inline: 'nearest' })
}

watch(selectedIndex, () => nextTick(revealSelected))
onMounted(revealSelected)
</script>

<style lang="scss" scoped>
.base-tab-strip {
  display: flex;
  flex-direction: column;
  min-height: 0;

  &__list {
    display: flex;
    flex: none;
    align-items: center;
    gap: rem(6);
    padding: rem(8) rem(12);
    overflow-x: auto;
    border-bottom: 1px solid var(--color-border);
    background: var(--color-surface-raised);
    // The ring of a tab at either end needs room the scroller would otherwise clip
    scroll-padding-inline: rem(12);
  }

  &__tab {
    display: inline-flex;
    flex: none;
    align-items: center;
    gap: rem(6);
    height: var(--control-height);
    padding: 0 rem(10);
    border: 1px solid var(--color-border-control);
    border-radius: var(--radius-md);
    background: var(--color-surface);
    font-size: var(--font-size-sm);
    color: var(--color-text-secondary);
    white-space: nowrap;
    cursor: pointer;

    @include focus-ring;

    @include hover {
      color: var(--color-text);
    }

    &[aria-selected='true'] {
      border-color: var(--color-accent);
      background: var(--color-accent-tint);
      font-weight: 600;
      color: var(--color-accent);
    }
  }

  &__count {
    font-family: var(--font-mono);
    font-size: var(--font-size-xs);
    font-weight: 400;
  }

  &__panel {
    flex: 1;
    min-height: 0;
    overflow-y: auto;

    @include focus-ring(calc(-1 * var(--focus-ring-width)));
  }
}
</style>

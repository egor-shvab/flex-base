<template>
  <UiTestPage title="Overlays">
    <template #lede>
      One dialog at a time. Each opens over an inert page, returns focus to its button on close, and
      arrives as a bottom sheet below 640px.
    </template>

    <UiTestSection title="Dialog" component="BaseModal">
      <UiTestSpecimen v-for="group in DEMO_GROUPS" :key="group.label" :label="group.label">
        <div class="demo-row">
          <BaseButton
            v-for="demo in group.demos"
            :key="demo"
            variant="secondary"
            @click="openDemo = demo"
          >
            {{ DEMO_LABELS[demo] }}
          </BaseButton>
        </div>
      </UiTestSpecimen>
    </UiTestSection>

    <UiTestSection title="Confirm dialog" component="ConfirmModal">
      <template #description>
        A question before an action. One that cannot be undone asks for a phrase to be typed first.
      </template>
      <UiTestSpecimen label="plain · danger with a phrase">
        <div class="demo-row">
          <BaseButton variant="secondary" @click="openConfirm = 'plain'">Plain confirm</BaseButton>
          <BaseButton variant="secondary" @click="openConfirm = 'danger'"
            >Danger confirm</BaseButton
          >
        </div>
        <template #readout>last result: {{ confirmResult }}</template>
      </UiTestSpecimen>
    </UiTestSection>

    <UiTestSection title="Popover" component="BasePopover">
      <template #description>
        A non-modal panel anchored to its button. Escape or a click outside closes it, and a select
        opened inside it does not. Below 640px it rises as a bottom sheet over a scrim.
      </template>
      <UiTestSpecimen label="controls inside">
        <BasePopover label="Display options">
          <template #trigger="{ triggerAttrs, setTriggerRef, toggle }">
            <BaseButton
              :ref="setTriggerRef"
              v-bind="triggerAttrs"
              variant="secondary"
              prepend-icon="material-symbols:tune-rounded"
              @click="toggle"
            >
              Display options
            </BaseButton>
          </template>
          <template #default="{ dismiss }">
            <div class="popover-demo">
              <BaseCheckbox
                id="popover-compact"
                v-model="popoverForm.compact"
                label="Compact rows"
              />
              <BaseSelect
                id="popover-stage"
                v-model="popoverForm.stage"
                label="Group by"
                :options="STAGES"
              />
              <BaseButton variant="secondary" @click="dismiss">Done</BaseButton>
            </div>
          </template>
        </BasePopover>
        <template #readout>
          compact: {{ popoverForm.compact }} · group by: {{ popoverForm.stage || 'none' }}
        </template>
      </UiTestSpecimen>
    </UiTestSection>

    <UiTestSection title="Popover panel" component="BasePopoverPanel">
      <template #description>
        What a popover opens to: a heading, an optional hint and a close button, the content, then
        an optional footer. Only the content scrolls; the width is the caller's.
      </template>
      <UiTestSpecimen label="heading + hint · footer">
        <BasePopover label="Card">
          <template #trigger="{ triggerAttrs, setTriggerRef, toggle }">
            <BaseButton
              :ref="setTriggerRef"
              v-bind="triggerAttrs"
              variant="secondary"
              prepend-icon="material-symbols:id-card-outline-rounded"
              @click="toggle"
            >
              Card
            </BaseButton>
          </template>
          <template #default="{ dismiss }">
            <BasePopoverPanel
              class="popover-panel-demo"
              heading="Card"
              hint="Only you see what cards show."
              @close="dismiss"
            >
              <p class="popover-panel-demo__body">The panel's own content goes here.</p>
              <template #footer>
                <BaseButton variant="secondary" @click="dismiss">Done</BaseButton>
              </template>
            </BasePopoverPanel>
          </template>
        </BasePopover>
      </UiTestSpecimen>
      <UiTestSpecimen label="heading only · no footer">
        <BasePopover label="Columns on this board">
          <template #trigger="{ triggerAttrs, setTriggerRef, toggle }">
            <BaseButton
              :ref="setTriggerRef"
              v-bind="triggerAttrs"
              variant="secondary"
              @click="toggle"
            >
              Columns
            </BaseButton>
          </template>
          <template #default="{ dismiss }">
            <BasePopoverPanel
              class="popover-panel-demo"
              heading="Columns on this board"
              @close="dismiss"
            >
              <p class="popover-panel-demo__body">No footer: the content ends the panel.</p>
            </BasePopoverPanel>
          </template>
        </BasePopover>
      </UiTestSpecimen>
    </UiTestSection>

    <UiTestSection title="Tooltip" component="BaseTooltip">
      <template #description>
        Writes out a name the anchor does not show, beside it, after a pause on hover or on focus.
        The pointer can move onto it; Escape hides it. Hidden from assistive tech, so the anchor
        keeps its own name.
      </template>
      <UiTestSpecimen label="on an icon button">
        <BaseButton
          ref="tooltipAnchor"
          variant="icon"
          prepend-icon="material-symbols:left-panel-close-outline-rounded"
          label="Collapse sidebar"
        />
        <BaseTooltip :anchor="tooltipAnchorElement">Collapse sidebar</BaseTooltip>
      </UiTestSpecimen>
    </UiTestSection>

    <LazyConfirmModal
      v-if="openConfirm === 'plain'"
      title="Leave workspace"
      confirm-label="Leave workspace"
      @confirm="closeConfirm('confirmed')"
      @close="closeConfirm('cancelled')"
    >
      Leave “Demo workspace”? You lose access right away.
    </LazyConfirmModal>

    <LazyConfirmModal
      v-if="openConfirm === 'danger'"
      title="Delete workspace"
      danger
      confirm-label="Delete workspace"
      confirm-phrase="Demo workspace"
      @confirm="closeConfirm('confirmed')"
      @close="closeConfirm('cancelled')"
    >
      “Demo workspace” and everything in it will be deleted for every member.
    </LazyConfirmModal>

    <LazyBaseModal
      v-if="openDemo"
      :title="modal.title"
      :size="modal.size"
      :variant="modal.variant"
      :subtitle="modal.subtitle"
      @close="openDemo = null"
    >
      <template v-if="openDemo === 'leading'" #leading>
        <span class="warning-tile" aria-hidden="true">
          <Icon name="material-symbols:warning-outline-rounded" />
        </span>
      </template>

      <div v-if="openDemo === 'overflow'" class="body-stack">
        <p v-for="n in 30" :key="n" class="body-text">
          Paragraph {{ n }} of 30. Only the body scrolls; the header and footer stay put.
        </p>
      </div>

      <div v-else-if="openDemo === 'controls'" class="body-stack">
        <BaseInput id="modal-name" v-model="form.name" label="Name" autofocus />
        <BaseSelect
          id="modal-stage"
          v-model="form.stage"
          label="Stage"
          :options="STAGES"
          clearable
        />
        <BaseSelect
          id="modal-tags"
          v-model="form.tags"
          label="Tags"
          :options="TAGS"
          searchable
          multiple
          clearable
        />
        <div class="colour-row">
          <span class="body-text">Colour</span>
          <BaseColorPicker v-model="form.color" label="Choice colour" />
        </div>
        <BaseCheckbox id="modal-required" v-model="form.required" label="Required" />
      </div>

      <p v-else class="body-text">{{ modal.body }}</p>

      <template v-if="modal.footer !== 'none'" #footer>
        <BaseButton
          v-if="modal.footer === 'destructive'"
          variant="link"
          tone="danger"
          class="footer-destructive"
          @click="openDemo = null"
        >
          Delete
        </BaseButton>
        <BaseButton variant="secondary" @click="openDemo = null">Cancel</BaseButton>
        <BaseButton
          :variant="openDemo === 'leading' ? 'danger' : 'primary'"
          @click="openDemo = null"
        >
          {{ openDemo === 'leading' ? 'Delete' : 'Save' }}
        </BaseButton>
      </template>
    </LazyBaseModal>
  </UiTestPage>
</template>

<script setup lang="ts">
import { computed, reactive, ref, useTemplateRef } from 'vue'
import type { ComponentPublicInstance } from 'vue'
import { useSeoMeta } from '#imports'
import type { ISelectOption } from '~/types/select'
import type { TBadgeColor } from '#shared/types/color'

useSeoMeta({ title: 'Overlays · Component showcase' })

const tooltipAnchor = useTemplateRef<ComponentPublicInstance>('tooltipAnchor')
const tooltipAnchorElement = computed(() => tooltipAnchor.value?.$el as HTMLElement | undefined)

const popoverForm = reactive({ compact: false, stage: '' })

const openConfirm = ref<'plain' | 'danger' | null>(null)
const confirmResult = ref('none')

function closeConfirm(result: 'confirmed' | 'cancelled') {
  confirmResult.value = result
  openConfirm.value = null
}

type TDemo =
  | 'sm'
  | 'md'
  | 'lg'
  | 'subtitle'
  | 'leading'
  | 'no-footer'
  | 'destructive'
  | 'long-title'
  | 'overflow'
  | 'drawer'
  | 'controls'

interface IModalDemo {
  title: string
  size: 'sm' | 'md' | 'lg'
  variant: 'dialog' | 'drawer'
  subtitle?: string
  body: string
  footer: 'actions' | 'destructive' | 'none'
}

const DEMO_LABELS: Record<TDemo, string> = {
  sm: 'Small (400)',
  md: 'Medium (480)',
  lg: 'Large (640)',
  subtitle: 'With subtitle',
  leading: 'Leading glyph',
  'no-footer': 'No footer',
  destructive: 'Destructive action',
  'long-title': 'Long title',
  overflow: 'Overflowing body',
  drawer: 'Drawer',
  controls: 'Controls inside',
}

const DEMO_GROUPS: { label: string; demos: TDemo[] }[] = [
  { label: 'sizes', demos: ['sm', 'md', 'lg'] },
  { label: 'header', demos: ['subtitle', 'leading', 'long-title'] },
  { label: 'footer', demos: ['no-footer', 'destructive'] },
  { label: 'content', demos: ['overflow', 'controls'] },
  { label: 'variant · drawer', demos: ['drawer'] },
]

const DEFAULT_BODY = 'A short body. Escape, the close button and a click on the scrim all close it.'

const MODAL_DEMOS: Record<TDemo, IModalDemo> = {
  sm: {
    title: 'Small dialog',
    size: 'sm',
    variant: 'dialog',
    body: DEFAULT_BODY,
    footer: 'actions',
  },
  md: {
    title: 'Medium dialog',
    size: 'md',
    variant: 'dialog',
    body: DEFAULT_BODY,
    footer: 'actions',
  },
  lg: {
    title: 'Large dialog',
    size: 'lg',
    variant: 'dialog',
    body: DEFAULT_BODY,
    footer: 'actions',
  },
  subtitle: {
    title: 'Edit record',
    size: 'md',
    variant: 'dialog',
    subtitle: 'Deals · #1042',
    body: DEFAULT_BODY,
    footer: 'actions',
  },
  leading: {
    title: 'Delete table',
    size: 'sm',
    variant: 'dialog',
    body: 'Delete Deals? All of its fields and records will be permanently removed.',
    footer: 'actions',
  },
  'no-footer': {
    title: 'No footer',
    size: 'md',
    variant: 'dialog',
    body: 'Only the header’s close button dismisses this one.',
    footer: 'none',
  },
  destructive: {
    title: 'Edit field',
    size: 'md',
    variant: 'dialog',
    body: 'A destructive action sits at the far left, away from the primary.',
    footer: 'destructive',
  },
  'long-title': {
    title:
      'A title long enough that it cannot fit on one line and has to truncate before the close button',
    size: 'sm',
    variant: 'dialog',
    subtitle: 'Enterprise renewals pipeline 2026 · #10428 · a subtitle that truncates as well',
    body: DEFAULT_BODY,
    footer: 'actions',
  },
  overflow: {
    title: 'Overflowing body',
    size: 'md',
    variant: 'dialog',
    body: '',
    footer: 'actions',
  },
  drawer: {
    title: 'Filters',
    size: 'md',
    variant: 'drawer',
    body: 'A side sheet: full height, anchored right, the body scrolls.',
    footer: 'actions',
  },
  controls: {
    title: 'Controls inside',
    size: 'md',
    variant: 'dialog',
    subtitle: 'Popovers in a dialog · one Escape closes one thing',
    body: '',
    footer: 'actions',
  },
}

const openDemo = ref<TDemo | null>(null)

const modal = computed(() => MODAL_DEMOS[openDemo.value ?? 'sm'])

const STAGES: ISelectOption[] = [
  { value: 'lead', label: 'Lead', color: 'gray' },
  { value: 'won', label: 'Won', color: 'green' },
  { value: 'lost', label: 'Lost', color: 'red' },
]

const TAGS: ISelectOption[] = [
  { value: 'enterprise', label: 'Enterprise' },
  { value: 'smb', label: 'SMB' },
  { value: 'renewal', label: 'Renewal' },
  { value: 'upsell', label: 'Upsell' },
]

const form = reactive<{
  name: string
  stage: string
  tags: string[]
  color: TBadgeColor
  required: boolean
}>({ name: '', stage: 'won', tags: ['renewal'], color: 'teal', required: false })
</script>

<style lang="scss" scoped>
.popover-panel-demo {
  width: rem(300);

  @include below-compact {
    width: auto;
  }

  &__body {
    margin: 0;
    padding: rem(16);
    font-size: var(--font-size-md);
  }
}

.popover-demo {
  @include stack(12);

  width: rem(280);
  max-width: 100%;
  padding: rem(16);

  @include below-compact {
    width: auto;
  }
}

.demo-row {
  display: flex;
  flex-wrap: wrap;
  gap: rem(8);
}

.body-stack {
  @include stack(14);
}

.body-text {
  margin: 0;
  font-size: var(--font-size-md);
}

.colour-row {
  @include cluster(12);
}

.footer-destructive {
  margin-right: auto;
}

.warning-tile {
  display: grid;
  flex: none;
  place-items: center;
  width: rem(32);
  height: rem(32);
  border-radius: var(--radius-md);
  background: var(--color-danger-tint);
  font-size: rem(20);
  color: var(--color-danger);
}
</style>

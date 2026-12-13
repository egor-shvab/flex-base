<template>
  <div class="workspace-switcher">
    <BaseMenu
      label="Workspaces"
      match-width
      :min-width="RAIL_MENU_MIN_WIDTH"
      :max-height="360"
      :initial-item-index="activeIndex"
    >
      <template #trigger="{ triggerAttrs, setTriggerRef, triggerElement, toggle, open }">
        <button
          :ref="setTriggerRef"
          v-bind="triggerAttrs"
          type="button"
          class="workspace-switcher__trigger"
          @click="toggle"
          @keydown.down.prevent="open"
        >
          <BaseAvatar :initials="activeInitials" />
          <BaseIdentity
            ref="identityRef"
            class="workspace-switcher__identity"
            :name="activeName"
            :caption="activeMembership ? formatMemberRole(activeMembership) : undefined"
          />
          <BaseCount v-if="invitationCount > 0" class="workspace-switcher__count">
            <span aria-hidden="true">{{ invitationCount }}</span>
            <span class="g-visually-hidden">{{ invitationSummary }}</span>
          </BaseCount>
          <Icon
            name="material-symbols:unfold-more-rounded"
            class="workspace-switcher__chevron"
            aria-hidden="true"
          />
        </button>
        <BaseTooltip :anchor="triggerElement" :should-show="isTriggerFolded">
          {{ activeName }}
        </BaseTooltip>
      </template>

      <BaseMenuItem
        v-for="membership in workspacesStore.memberships"
        :key="membership.workspace.id"
        :to="pagePath.workspace(membership.workspace.publicId)"
        :checked="membership.workspace.publicId === workspaceAddress"
      >
        <BaseAvatar :initials="toInitials(membership.workspace.name)" />
        <BaseIdentity :name="membership.workspace.name" :caption="formatMemberRole(membership)" />
        <Icon
          v-if="membership.workspace.publicId === workspaceAddress"
          name="material-symbols:check-rounded"
          class="workspace-switcher__check"
          aria-hidden="true"
        />
      </BaseMenuItem>

      <BaseMenuItem
        v-if="workspacesStore.status === 'failed'"
        tone="accent"
        icon="material-symbols:refresh-rounded"
        keep-open
        @click="workspacesStore.ensureWorkspaces()"
      >
        Couldn't load your workspaces. Try again
      </BaseMenuItem>

      <BaseMenuSeparator v-if="workspacesStore.memberships.length > 0" />

      <BaseMenuItem
        v-if="invitationCount > 0"
        :to="pagePath.invitations"
        tone="accent"
        icon="material-symbols:mail-outline-rounded"
      >
        <span class="workspace-switcher__fill">Invitations</span>
        <BaseCount>{{ invitationCount }}</BaseCount>
      </BaseMenuItem>

      <BaseMenuItem tone="accent" icon="material-symbols:add-rounded" @click="isCreateOpen = true">
        Create workspace
      </BaseMenuItem>
    </BaseMenu>

    <LazyWorkspaceFormModal
      v-if="isCreateOpen"
      @saved="isCreateOpen = false"
      @close="isCreateOpen = false"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, ref, useTemplateRef } from 'vue'
import type { ComponentPublicInstance } from 'vue'
import { useActiveWorkspace } from '~/composables/useActiveWorkspace'
import { useInvitationsStore } from '~/stores/invitations'
import { useWorkspacesStore } from '~/stores/workspaces'
import { formatCount } from '~/utils/format'
import { toInitials } from '~/utils/initials'
import { pagePath } from '~/utils/page-path'
import { formatMemberRole } from '~/utils/workspace-permissions'

/** The trigger's width in the wide sidebar, kept when the rail leaves it an avatar. */
const RAIL_MENU_MIN_WIDTH = 224

const workspacesStore = useWorkspacesStore()
const invitationsStore = useInvitationsStore()
const { workspaceAddress, membership: activeMembership } = useActiveWorkspace()

const isCreateOpen = ref(false)

const invitationCount = computed(() => invitationsStore.incoming.length)
const invitationSummary = computed(
  () => `${formatCount(invitationCount.value, 'invitation')} waiting`,
)

const identityRef = useTemplateRef<ComponentPublicInstance>('identityRef')

const activeName = computed(() => activeMembership.value?.workspace.name ?? 'Choose a workspace')

/** When the name is cut: folded to the rail, or truncated in the wide sidebar. */
function isTriggerFolded() {
  const identity: unknown = identityRef.value?.$el
  return identity instanceof HTMLElement && identity.scrollWidth > identity.clientWidth
}

const activeInitials = computed(() =>
  activeMembership.value ? toInitials(activeMembership.value.workspace.name) : '',
)

/** Lands on the current workspace, as a radio group does, or on the first item. */
const activeIndex = computed(() =>
  Math.max(
    workspacesStore.memberships.findIndex(
      (membership) => membership.workspace.publicId === workspaceAddress.value,
    ),
    0,
  ),
)
</script>

<style lang="scss" scoped>
.workspace-switcher {
  &__trigger {
    display: flex;
    align-items: center;
    gap: rem(10);
    width: 100%;
    min-height: rem(44);
    padding: rem(4) rem(10) rem(4) rem(6);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-md);
    background: var(--color-surface);
    font: inherit;
    color: var(--color-text);
    text-align: left;
    cursor: pointer;

    @include focus-ring;

    @include hover {
      border-color: var(--color-border-strong);
    }
  }

  &__fill {
    flex: 1;
  }

  &__chevron,
  &__check {
    flex: none;
    font-size: rem(18);
  }

  &__chevron {
    color: var(--color-text-secondary);
  }

  // The rail keeps the avatar, the invitation count pinned to its corner
  @include in-nav-rail {
    &__trigger {
      position: relative;
      justify-content: center;
      padding: rem(3);
    }

    &__identity {
      @include visually-hidden;
    }

    &__count {
      position: absolute;
      top: rem(-6);
      right: rem(-6);
    }

    &__chevron {
      display: none;
    }
  }

  &__check {
    color: var(--color-accent);
  }
}
</style>

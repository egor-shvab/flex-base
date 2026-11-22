<template>
  <span v-if="user" class="member-cell">
    <BaseAvatar :initials="toInitials(user.name)" shape="round" />
    <span class="member-cell__name">{{ user.name }}</span>
  </span>
  <span v-else class="member-cell member-cell--unknown">{{ UNKNOWN_USER_LABEL }}</span>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { UNKNOWN_USER_LABEL } from '#shared/constants/record'
import type { IFieldCellProps } from '~/field-types/types'
import { useReferencedUsersStore } from '~/stores/referenced-users'
import { toInitials } from '~/utils/initials'

const props = defineProps<IFieldCellProps>()

const users = useReferencedUsersStore()

const user = computed(() =>
  typeof props.value === 'string' ? users.findUser(props.value) : undefined,
)
</script>

<style lang="scss" scoped>
.member-cell {
  display: inline-flex;
  align-items: center;
  gap: rem(8);
  max-width: 100%;
  vertical-align: middle;

  &__name {
    @include truncate;
  }

  &--unknown {
    color: var(--color-text-secondary);
  }
}
</style>

<template>
  <a
    class="value-link"
    :href="href"
    :title="title"
    :target="external ? '_blank' : undefined"
    :rel="external ? 'noopener noreferrer nofollow' : undefined"
    ><slot
  /></a>
</template>

<script setup lang="ts">
withDefaults(defineProps<{ href: string; title?: string; external?: boolean }>(), {
  title: undefined,
  external: false,
})
</script>

<style lang="scss" scoped>
.value-link {
  display: inline-block;
  min-width: rem(24);
  max-width: 100%;
  min-height: rem(24);
  border-radius: var(--radius-xs);
  color: inherit;
  line-height: rem(24);
  text-decoration: underline;
  text-decoration-color: var(--color-border-strong);
  text-underline-offset: rem(3);
  vertical-align: middle;

  @include truncate;
  @include focus-ring;

  @include hover {
    text-decoration-color: currentcolor;
  }
}
</style>

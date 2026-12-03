<template>
  <UiTestPage title="Display">
    <template #lede>
      What shows a value or a condition rather than editing one. Badge colours are the user’s
      palette; the chrome around them stays neutral.
    </template>

    <UiTestSection title="Badge" component="BaseBadge">
      <UiTestSpecimen label="chip · every colour" wide>
        <div class="inline-row">
          <BaseBadge v-for="color in BADGE_COLORS" :key="color" :color="color">
            {{ BADGE_COLOR_LABELS[color] }}
          </BaseBadge>
        </div>
      </UiTestSpecimen>
      <UiTestSpecimen label="chip · uncoloured (no dot)">
        <div class="inline-row">
          <BaseBadge>Renamed choice</BaseBadge>
        </div>
      </UiTestSpecimen>
      <UiTestSpecimen label="label variant">
        <div class="inline-row">
          <BaseBadge variant="label">Required</BaseBadge>
          <BaseBadge variant="label">Indexed</BaseBadge>
        </div>
      </UiTestSpecimen>
      <UiTestSpecimen label="label + color (colour is inert)">
        <div class="inline-row">
          <BaseBadge variant="label" color="red">Required</BaseBadge>
        </div>
      </UiTestSpecimen>
      <UiTestSpecimen label="long text in a bounded box">
        <div class="bounded">
          <BaseBadge color="purple"
            >Awaiting countersignature from the customer’s legal team</BaseBadge
          >
          <BaseBadge>Awaiting countersignature from the customer’s legal team</BaseBadge>
        </div>
      </UiTestSpecimen>
    </UiTestSection>

    <UiTestSection title="Linked record" component="BaseLinkedRecord">
      <UiTestSpecimen label="number + label">
        <span class="text"><BaseLinkedRecord :number="3" label="Acme renewal" /></span>
      </UiTestSpecimen>
      <UiTestSpecimen label="number only">
        <span class="text"><BaseLinkedRecord :number="3" /></span>
      </UiTestSpecimen>
      <UiTestSpecimen label="five-digit number">
        <span class="text"><BaseLinkedRecord :number="10428" label="Wayne Enterprises" /></span>
      </UiTestSpecimen>
      <UiTestSpecimen label="long label in a truncating box">
        <span class="text truncating">
          <BaseLinkedRecord
            :number="1042"
            label="Wayne Enterprises — multi-year agreement covering every subsidiary"
          />
        </span>
      </UiTestSpecimen>
    </UiTestSection>

    <UiTestSection title="Value link" component="BaseValueLink">
      <template #description>
        A stored value that is also an address. Never under 24px, so it stands alone in a cell.
      </template>
      <UiTestSpecimen label="in the tab">
        <span class="text"
          ><BaseValueLink href="mailto:anna@acme.example">anna@acme.example</BaseValueLink></span
        >
      </UiTestSpecimen>
      <UiTestSpecimen label="external (new tab)">
        <span class="text"
          ><BaseValueLink
            href="https://acme.example/pricing"
            title="https://acme.example/pricing"
            external
            >acme.example/pricing</BaseValueLink
          ></span
        >
      </UiTestSpecimen>
      <UiTestSpecimen label="long address in a truncating box">
        <span class="text truncating">
          <BaseValueLink href="https://acme.example/" external
            >acme.example/customers/enterprise/renewals/2026/terms-and-conditions</BaseValueLink
          >
        </span>
      </UiTestSpecimen>
    </UiTestSection>

    <UiTestSection title="Avatar" component="BaseAvatar">
      <template #description>
        Decorative: the name it stands for is always written beside it. Round for a person, square
        for a workspace.
      </template>
      <UiTestSpecimen label="sm · md × round · square">
        <div class="inline-row">
          <BaseAvatar initials="DU" shape="round" />
          <BaseAvatar initials="DW" />
          <BaseAvatar initials="DU" size="md" shape="round" />
          <BaseAvatar initials="DW" size="md" />
        </div>
      </UiTestSpecimen>
      <UiTestSpecimen label="icon">
        <div class="inline-row">
          <BaseAvatar icon="material-symbols:table-outline-rounded" />
          <BaseAvatar icon="material-symbols:table-outline-rounded" size="md" />
        </div>
      </UiTestSpecimen>
    </UiTestSection>

    <UiTestSection title="Identity" component="BaseIdentity">
      <UiTestSpecimen label="name · caption, beside an avatar">
        <div class="identity-row">
          <BaseAvatar initials="DW" />
          <BaseIdentity name="Demo workspace" caption="Owner" />
        </div>
      </UiTestSpecimen>
      <UiTestSpecimen label="no caption">
        <div class="identity-row">
          <BaseIdentity name="Choose a workspace" />
        </div>
      </UiTestSpecimen>
      <UiTestSpecimen label="long text in a bounded box">
        <div class="identity-row bounded-row">
          <BaseAvatar initials="AL" shape="round" />
          <BaseIdentity
            name="Augusta Ada King, Countess of Lovelace"
            caption="ada.lovelace@analytical-engine.example"
          />
        </div>
      </UiTestSpecimen>
    </UiTestSection>

    <UiTestSection title="Dot" component="BaseDot">
      <template #description>
        A choice's hue beside its name, decorative: the name carries the meaning.
        <code>null</code> is the neutral one.
      </template>
      <UiTestSpecimen label="neutral · every hue">
        <div class="inline-row">
          <BaseDot :color="null" />
          <BaseDot v-for="color in BADGE_COLORS" :key="color" :color="color" />
        </div>
      </UiTestSpecimen>
    </UiTestSection>

    <UiTestSection title="Count" component="BaseCount">
      <UiTestSpecimen label="one · two · three digits">
        <div class="inline-row">
          <BaseCount>1</BaseCount>
          <BaseCount>12</BaseCount>
          <BaseCount>128</BaseCount>
        </div>
      </UiTestSpecimen>
      <UiTestSpecimen label="inside a button">
        <div class="inline-row">
          <BaseButton variant="ghost" prepend-icon="material-symbols:filter-list-rounded" selected>
            Filters
            <BaseCount>2</BaseCount>
          </BaseButton>
        </div>
      </UiTestSpecimen>
    </UiTestSection>

    <UiTestSection title="Skeleton" component="BaseSkeleton">
      <UiTestSpecimen label="md · sm">
        <div class="skeletons">
          <BaseSkeleton />
          <BaseSkeleton size="sm" />
        </div>
      </UiTestSpecimen>
    </UiTestSection>

    <UiTestSection title="Error banner" component="BaseErrorBanner">
      <UiTestSpecimen label="message">
        <BaseErrorBanner message="Could not load records." />
      </UiTestSpecimen>
      <UiTestSpecimen label="long message wraps">
        <BaseErrorBanner
          message="This table cannot be deleted because another table links to it. Remove the relation field in that table first, then try again."
        />
      </UiTestSpecimen>
      <UiTestSpecimen label="slot with an inline link">
        <BaseErrorBanner>
          Could not load this view.
          <NuxtLink to="/ui-test" class="g-text-link">Reset the filters</NuxtLink>
          or try again later.
        </BaseErrorBanner>
      </UiTestSpecimen>
      <UiTestSpecimen label="message=null → renders nothing">
        <div class="empty-frame">
          <BaseErrorBanner :message="null" />
        </div>
      </UiTestSpecimen>
    </UiTestSection>

    <UiTestSection title="Empty state" component="BaseEmptyState">
      <UiTestSpecimen label="icon + message">
        <BaseEmptyState icon="material-symbols:search-off-rounded">
          No records match this search.
        </BaseEmptyState>
      </UiTestSpecimen>
      <UiTestSpecimen label="with title">
        <BaseEmptyState icon="material-symbols:table-outline-rounded" title="No tables yet">
          Create a table to start collecting records.
        </BaseEmptyState>
      </UiTestSpecimen>
      <UiTestSpecimen label="with one action">
        <BaseEmptyState icon="material-symbols:table-outline-rounded" title="No records yet">
          Add the first record to this table.
          <template #action>
            <BaseButton prepend-icon="material-symbols:add-rounded">Add record</BaseButton>
          </template>
        </BaseEmptyState>
      </UiTestSpecimen>
      <UiTestSpecimen label="with two actions">
        <BaseEmptyState icon="material-symbols:view-column-outline-rounded" title="No fields yet">
          A table needs at least one field before it can hold records.
          <template #action>
            <BaseButton variant="secondary">Learn more</BaseButton>
            <BaseButton prepend-icon="material-symbols:add-rounded">Add field</BaseButton>
          </template>
        </BaseEmptyState>
      </UiTestSpecimen>
      <UiTestSpecimen label="message with an inline link">
        <BaseEmptyState icon="material-symbols:filter-list-off-rounded">
          No records match these filters.
          <NuxtLink to="/ui-test" class="g-text-link">Clear all filters</NuxtLink>
          to see every record.
        </BaseEmptyState>
      </UiTestSpecimen>
    </UiTestSection>
  </UiTestPage>
</template>

<script setup lang="ts">
import { useSeoMeta } from '#imports'
import { BADGE_COLORS, BADGE_COLOR_LABELS } from '#shared/constants/color'

useSeoMeta({ title: 'Display · Component showcase' })
</script>

<style lang="scss" scoped>
.inline-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: rem(6);
}

.identity-row {
  display: flex;
  align-items: center;
  gap: rem(10);
}

.bounded-row {
  max-width: rem(220);
}

.skeletons {
  @include stack(8);

  width: rem(180);
}

.bounded {
  @include stack(6);

  align-items: flex-start;
  max-width: rem(180);
}

.text {
  font-size: var(--font-size-md);
}

.truncating {
  display: block;
  max-width: rem(200);

  @include truncate;
}

.empty-frame {
  min-height: rem(44);
  border: 1px dashed var(--color-border-strong);
  border-radius: var(--radius-lg);
}
</style>

<template>
  <UiTestPage title="Navigation">
    <template #lede>
      Wayfinding and paging. Below 640px the breadcrumb trail collapses to one step back to the
      parent, an icon button named by its hidden label — resize the window to check it.
    </template>

    <UiTestSection title="Breadcrumbs" component="BaseBreadcrumbs">
      <UiTestSpecimen label="one step (current only)">
        <BaseBreadcrumbs :items="[{ label: 'Home' }]" />
      </UiTestSpecimen>
      <UiTestSpecimen label="two steps">
        <BaseBreadcrumbs :items="[{ label: 'Home', to: '/ui-test' }, { label: 'Deals' }]" />
      </UiTestSpecimen>
      <UiTestSpecimen label="three steps">
        <BaseBreadcrumbs
          :items="[
            { label: 'Home', to: '/ui-test' },
            { label: 'Deals', to: '/ui-test/navigation' },
            { label: 'Settings' },
          ]"
        />
      </UiTestSpecimen>
      <UiTestSpecimen label="long steps cut at their cap">
        <BaseBreadcrumbs
          :items="[
            { label: 'Home', to: '/ui-test' },
            { label: 'Enterprise renewals pipeline 2026', to: '/ui-test/navigation' },
            { label: 'Settings for the renewals pipeline' },
          ]"
        />
      </UiTestSpecimen>
    </UiTestSection>

    <UiTestSection title="Pagination" component="BasePagination">
      <template #description>
        Figures are derived from <code>page</code>, <code>pageSize</code> and <code>total</code>; a
        capped total draws a trailing gap instead of a last page it cannot know.
      </template>
      <UiTestSpecimen label="interactive · 500 records, 50 per page" wide>
        <BasePagination
          :page="interactivePage"
          :page-count="10"
          :page-size="50"
          :total="500"
          :total-capped="false"
          :has-next="interactivePage < 10"
          @update:page="interactivePage = $event"
        />
        <template #readout>page {{ interactivePage }}</template>
      </UiTestSpecimen>
      <UiTestSpecimen
        v-for="specimen in PAGER_SPECIMENS"
        :key="specimen.label"
        :label="specimen.label"
        wide
      >
        <BasePagination v-bind="specimen.props" />
      </UiTestSpecimen>
      <UiTestSpecimen label="g-dense · compact view, cells at 24px above 640px" wide>
        <div class="g-dense">
          <BasePagination
            :page="interactivePage"
            :page-count="10"
            :page-size="50"
            :total="500"
            :total-capped="false"
            :has-next="interactivePage < 10"
            @update:page="interactivePage = $event"
          />
        </div>
        <template #readout>page {{ interactivePage }}</template>
      </UiTestSpecimen>
    </UiTestSection>

    <UiTestSection title="Tab strip" component="BaseTabStrip">
      <template #description>
        Tabs over one panel. The arrows, Home and End move the selection with focus; the strip
        scrolls sideways and keeps the selected tab in view. A tab may carry a count and a hue's dot
        — <code>null</code> draws the neutral one.
      </template>
      <UiTestSpecimen label="interactive · dots and counts, more tabs than fit" wide>
        <div class="tab-strip-demo">
          <BaseTabStrip
            id="ui-test-tabs"
            v-model="selectedTab"
            label="Demo columns"
            :tabs="TAB_SPECIMENS"
          >
            <p class="tab-strip-demo__panel">The {{ selectedTab }} panel</p>
          </BaseTabStrip>
        </div>
        <template #readout>selected: {{ selectedTab }}</template>
      </UiTestSpecimen>
      <UiTestSpecimen label="labels only">
        <div class="tab-strip-demo">
          <BaseTabStrip
            id="ui-test-plain-tabs"
            v-model="selectedPlainTab"
            label="Demo sections"
            :tabs="PLAIN_TAB_SPECIMENS"
          >
            <p class="tab-strip-demo__panel">The {{ selectedPlainTab }} panel</p>
          </BaseTabStrip>
        </div>
      </UiTestSpecimen>
    </UiTestSection>

    <UiTestSection title="Month grid" component="BaseMonthGrid">
      <template #description>
        A month from Monday, one tab stop: the arrows, Home/End and PageUp/PageDown move between
        days, and a key past the weeks shown asks for another month. Enter or Space activates a day;
        compact, a tap does too. Only the active day’s own controls are tabbable.
      </template>
      <UiTestSpecimen label="desktop · content in each day, today marked" wide>
        <div class="month-grid-demo">
          <BaseMonthGrid
            :label="formatMonthTitle(gridMonth)"
            :weeks="monthGrid.weeks"
            :today-date="GRID_TODAY"
            @activate="gridActivated = $event"
            @navigate="gridMonth = $event"
          >
            <template #day="{ day, isActive }">
              <button
                v-if="day.dayOfMonth % 4 === 1"
                type="button"
                class="month-grid-demo__chip"
                :tabindex="isActive ? 0 : -1"
                @click="gridActivated = `chip on ${day.date}`"
              >
                Renewal call
              </button>
            </template>
          </BaseMonthGrid>
        </div>
        <template #readout>activated: {{ gridActivated }}</template>
      </UiTestSpecimen>
      <UiTestSpecimen label="compact · a choice of one day">
        <div class="month-grid-demo month-grid-demo--compact">
          <BaseMonthGrid
            compact
            :label="formatMonthTitle(gridMonth)"
            :weeks="monthGrid.weeks"
            :today-date="GRID_TODAY"
            :selected-date="gridSelected"
            @activate="gridSelected = $event"
            @navigate="gridMonth = $event"
          />
        </div>
        <template #readout>selected: {{ gridSelected ?? 'none' }}</template>
      </UiTestSpecimen>
    </UiTestSection>

    <UiTestSection title="Navigation item" component="BaseNavItem">
      <template #description>
        A row of a vertical navigation. The current page is marked by the link itself;
        <code>active</code> covers a section spanning several routes. Without <code>to</code> it is
        a button beside the links. In a <code>nav-rail</code> container too narrow for its label it
        keeps its <code>#mark</code> or icon, and a tooltip writes out what was cut.
      </template>
      <UiTestSpecimen label="every state">
        <nav class="nav-demo" aria-label="Demo navigation">
          <BaseNavItem to="/ui-test/navigation" icon="material-symbols:home-outline-rounded">
            Current page
          </BaseNavItem>
          <BaseNavItem to="/ui-test" icon="material-symbols:table-outline-rounded" active>
            Active section
          </BaseNavItem>
          <BaseNavItem to="/ui-test" icon="material-symbols:table-outline-rounded">
            With a count
            <template #trailing>212</template>
          </BaseNavItem>
          <BaseNavItem to="/ui-test" icon="material-symbols:table-outline-rounded">
            A table whose name is far too long for the column
          </BaseNavItem>
          <BaseNavItem to="/ui-test" icon="material-symbols:warning-outline-rounded" tone="danger">
            Danger zone
          </BaseNavItem>
          <BaseNavItem
            icon="material-symbols:add-rounded"
            tone="accent"
            @click="navActionCount += 1"
          >
            Add a table
          </BaseNavItem>
        </nav>
        <template #readout>Add a table pressed {{ navActionCount }}×</template>
      </UiTestSpecimen>
      <UiTestSpecimen label="folded into a rail">
        <nav class="nav-demo nav-demo--rail" aria-label="Demo rail">
          <BaseNavItem to="/ui-test/navigation" icon="material-symbols:home-outline-rounded">
            Current page
          </BaseNavItem>
          <BaseNavItem to="/ui-test" icon="material-symbols:table-outline-rounded">
            <template #mark>CL</template>
            Clients
            <template #trailing>212</template>
          </BaseNavItem>
          <BaseNavItem to="/ui-test" icon="material-symbols:table-outline-rounded" active>
            <template #mark>AS</template>
            Active section
          </BaseNavItem>
          <BaseNavItem
            icon="material-symbols:add-rounded"
            tone="accent"
            @click="navActionCount += 1"
          >
            Add a table
          </BaseNavItem>
        </nav>
      </UiTestSpecimen>
    </UiTestSection>

    <UiTestSection title="Menu" component="BaseMenu">
      <template #description>
        A <code>role="menu"</code> popover: arrows move, Home and End jump, Escape and Tab close it
        and return focus. Choosing an item closes it unless the item is <code>keep-open</code>.
      </template>
      <UiTestSpecimen label="radio items · separator · tones" wide>
        <div>
          <BaseMenu label="Demo menu" :initial-item-index="checkedIndex">
            <template #trigger="{ triggerAttrs, setTriggerRef, toggle }">
              <BaseButton
                :ref="setTriggerRef"
                v-bind="triggerAttrs"
                variant="secondary"
                append-icon="material-symbols:expand-more-rounded"
                @click="toggle"
              >
                Open the menu
              </BaseButton>
            </template>

            <BaseMenuItem
              v-for="(view, index) in MENU_VIEWS"
              :key="view"
              :checked="index === checkedIndex"
              @click="choose(`view: ${view}`, index)"
            >
              {{ view }}
            </BaseMenuItem>
            <BaseMenuSeparator />
            <BaseMenuItem icon="material-symbols:edit-outline-rounded" @click="choose('rename')">
              Rename
            </BaseMenuItem>
            <BaseMenuItem
              icon="material-symbols:refresh-rounded"
              tone="accent"
              keep-open
              @click="choose('retry (menu stays open)')"
            >
              Try again
            </BaseMenuItem>
            <BaseMenuItem
              icon="material-symbols:delete-outline-rounded"
              tone="danger"
              @click="choose('delete')"
            >
              Delete
            </BaseMenuItem>
          </BaseMenu>
        </div>
        <template #readout>last choice: {{ lastChoice }}</template>
      </UiTestSpecimen>
    </UiTestSection>
  </UiTestPage>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { useSeoMeta } from '#imports'
import type { ITabStripTab } from '~/types/select'
import { buildMonthGrid, formatMonthTitle } from '~/utils/calendar'

useSeoMeta({ title: 'Navigation · Component showcase' })

const navActionCount = ref(0)

const MENU_VIEWS = ['Grid', 'List']
const checkedIndex = ref(0)
const lastChoice = ref('none')

function choose(choice: string, viewIndex?: number) {
  lastChoice.value = choice
  if (viewIndex !== undefined) checkedIndex.value = viewIndex
}

/** Fixed, never the clock: the page renders on the server too. */
const GRID_TODAY = '2026-09-06'
const gridMonth = ref(GRID_TODAY)
const monthGrid = computed(() => buildMonthGrid(gridMonth.value))
const gridSelected = ref<string | null>(null)
const gridActivated = ref('none')

const interactivePage = ref(1)

const TAB_SPECIMENS: ITabStripTab[] = [
  { key: 'none', label: 'No Stage', count: 0, color: null },
  { key: 'lead', label: 'Lead', count: 12, color: 'blue' },
  { key: 'qualified', label: 'Qualified', count: 7, color: 'teal' },
  { key: 'proposal', label: 'Proposal sent', count: 128, color: 'purple' },
  { key: 'won', label: 'Won', count: 31, color: 'green' },
  { key: 'lost', label: 'Lost', count: 4, color: 'red' },
]
const selectedTab = ref('lead')

const PLAIN_TAB_SPECIMENS: ITabStripTab[] = [
  { key: 'details', label: 'Details' },
  { key: 'history', label: 'History' },
]
const selectedPlainTab = ref('details')

interface IPagerSpecimen {
  label: string
  props: {
    page: number
    pageCount: number
    pageSize: number
    total: number
    totalCapped: boolean
    hasNext: boolean
  }
}

const PAGER_SPECIMENS: IPagerSpecimen[] = [
  {
    label: 'first page',
    props: { page: 1, pageCount: 20, pageSize: 50, total: 1000, totalCapped: false, hasNext: true },
  },
  {
    label: 'middle page · gaps both sides',
    props: {
      page: 10,
      pageCount: 20,
      pageSize: 50,
      total: 1000,
      totalCapped: false,
      hasNext: true,
    },
  },
  {
    label: 'last page · partial',
    props: {
      page: 20,
      pageCount: 20,
      pageSize: 50,
      total: 993,
      totalCapped: false,
      hasNext: false,
    },
  },
  {
    label: 'single page',
    props: { page: 1, pageCount: 1, pageSize: 50, total: 12, totalCapped: false, hasNext: false },
  },
  {
    label: 'no records',
    props: { page: 1, pageCount: 1, pageSize: 50, total: 0, totalCapped: false, hasNext: false },
  },
  {
    label: 'capped total · trailing gap',
    props: {
      page: 3,
      pageCount: 200,
      pageSize: 50,
      total: 10000,
      totalCapped: true,
      hasNext: true,
    },
  },
]
</script>

<style lang="scss" scoped>
.month-grid-demo {
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  overflow: hidden;

  &--compact {
    max-width: rem(360);
    padding: rem(8);
  }

  &__chip {
    width: 100%;
    height: rem(24);
    padding: 0 rem(8);
    border: 1px solid var(--color-border);
    border-radius: var(--radius-sm);
    background: var(--color-surface);
    font: inherit;
    font-size: var(--font-size-xs);
    text-align: left;
    cursor: pointer;

    @include focus-ring;
  }
}

.tab-strip-demo {
  display: flex;
  flex-direction: column;
  max-width: rem(420);
  height: rem(160);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  overflow: hidden;

  > * {
    flex: 1;
  }

  &__panel {
    margin: 0;
    padding: rem(12);
    font-size: var(--font-size-md);
  }
}

.nav-demo {
  display: flex;
  flex-direction: column;
  gap: rem(2);
  max-width: rem(240);

  &--rail {
    @include nav-rail-container;

    width: rem(36);
  }
}
</style>

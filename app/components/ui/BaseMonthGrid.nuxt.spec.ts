import { afterEach, describe, expect, it } from 'vitest'
import { h, nextTick } from 'vue'
import BaseMonthGrid from '~/components/ui/BaseMonthGrid.vue'
import { buildMonthGrid } from '~/utils/calendar'
import { mountTracked, unmountAll } from '~~/test/mount'

let wrapper: Awaited<ReturnType<typeof mountTracked<typeof BaseMonthGrid>>>
let activated: string[] = []
let navigated: string[] = []

async function grid(props: Record<string, unknown> = {}, month = '2026-09-17') {
  activated = []
  navigated = []
  wrapper = await mountTracked(BaseMonthGrid, {
    props: {
      label: 'September 2026',
      weeks: buildMonthGrid(month).weeks,
      onActivate: (date: string) => activated.push(date),
      onNavigate: (date: string) => navigated.push(date),
      ...props,
    },
    slots: {
      day: ({ day, isActive }: { day: { date: string }; isActive: boolean }) =>
        day.date === '2026-09-10'
          ? h('a', { href: '#chip', tabindex: isActive ? 0 : -1 }, 'Chip')
          : null,
    },
    attachTo: document.body,
  })
}

const cell = (date: string) => wrapper.get(`[data-date="${date}"]`)
const tabStops = () => wrapper.findAll('td[tabindex="0"]').map((td) => td.attributes('data-date'))
const focusedDate = () => (document.activeElement as HTMLElement | null)?.dataset.date

async function press(date: string, key: string) {
  ;(cell(date).element as HTMLElement).focus()
  await cell(date).trigger('keydown', { key })
  await nextTick()
}

describe('BaseMonthGrid', () => {
  afterEach(unmountAll)

  it('is a named grid of weeks from Monday, each day named in full', async () => {
    await grid()

    expect(wrapper.get('[role="grid"]').attributes('aria-label')).toBe('September 2026')
    expect(wrapper.findAll('th').map((th) => th.attributes('abbr'))[0]).toBe('Monday')
    expect(wrapper.findAll('tbody tr')).toHaveLength(5)
    expect(cell('2026-09-06').attributes('aria-label')).toBe('Sunday, 6 September')
  })

  it('holds one tab stop: today’s day where shown, else the month’s first', async () => {
    await grid({ todayDate: '2026-09-17' })
    expect(tabStops()).toEqual(['2026-09-17'])
    expect(cell('2026-09-17').attributes('aria-current')).toBe('date')
    unmountAll()

    await grid({ todayDate: null })
    expect(tabStops()).toEqual(['2026-09-01'])
    expect(wrapper.find('[aria-current]').exists()).toBe(false)
  })

  it('moves by day, by week and to the week’s ends, focus following', async () => {
    await grid({ todayDate: '2026-09-17' })

    await press('2026-09-17', 'ArrowRight')
    expect(focusedDate()).toBe('2026-09-18')
    await press('2026-09-18', 'ArrowUp')
    expect(focusedDate()).toBe('2026-09-11')
    await press('2026-09-11', 'Home')
    expect(focusedDate()).toBe('2026-09-07')
    await press('2026-09-07', 'End')
    expect(focusedDate()).toBe('2026-09-13')
    expect(tabStops()).toEqual(['2026-09-13'])
  })

  it('asks for another month past the weeks shown, and focuses the day once it arrives', async () => {
    await grid({ todayDate: '2026-09-17' })

    await press('2026-09-17', 'PageDown')
    expect(navigated).toEqual(['2026-10-17'])

    await wrapper.setProps({ weeks: buildMonthGrid('2026-10-17').weeks })
    await nextTick()
    expect(focusedDate()).toBe('2026-10-17')

    await press('2026-09-28', 'ArrowUp')
    expect(navigated).toEqual(['2026-10-17', '2026-09-21'])
  })

  it('activates a day by Enter or Space, but leaves Enter on a control inside it alone', async () => {
    await grid()

    await press('2026-09-10', 'Enter')
    await press('2026-09-11', ' ')
    await wrapper.get('a').trigger('keydown', { key: 'Enter' })

    expect(activated).toEqual(['2026-09-10', '2026-09-11'])
  })

  it('makes only the active day’s own controls tabbable, and takes the day of one focused', async () => {
    await grid({ todayDate: '2026-09-17' })
    expect(wrapper.get('a').attributes('tabindex')).toBe('-1')

    ;(wrapper.get('a').element as HTMLElement).focus()
    await nextTick()

    expect(tabStops()).toEqual(['2026-09-10'])
    expect(wrapper.get('a').attributes('tabindex')).toBe('0')
  })

  it('compact, is a choice of one day that a click activates', async () => {
    await grid({ compact: true, selectedDate: '2026-09-09' })

    expect(cell('2026-09-09').attributes('aria-selected')).toBe('true')
    expect(cell('2026-09-10').attributes('aria-selected')).toBe('false')
    expect(tabStops()).toEqual(['2026-09-09'])

    await cell('2026-09-12').trigger('click')
    expect(activated).toEqual(['2026-09-12'])
  })

  it('says nothing of selection where nothing is chosen, and ignores a click', async () => {
    await grid()

    expect(cell('2026-09-09').attributes('aria-selected')).toBeUndefined()
    await cell('2026-09-12').trigger('click')
    expect(activated).toEqual([])
  })
})

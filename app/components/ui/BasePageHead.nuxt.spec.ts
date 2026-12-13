import { afterEach, describe, expect, it } from 'vitest'

import { h } from 'vue'
import BasePageHead from '~/components/ui/BasePageHead.vue'
import { mountTracked, unmountAll } from '~~/test/mount'

describe('BasePageHead', () => {
  afterEach(unmountAll)

  it('renders only the page title when given nothing else', async () => {
    const wrapper = await mountTracked(BasePageHead, { props: { title: 'Invitations' } })

    expect(wrapper.find('h1').text()).toBe('Invitations')
    expect(wrapper.find('nav').exists()).toBe(false)
    expect(wrapper.find('.base-page-head__actions').exists()).toBe(false)
    expect(wrapper.find('.base-page-head__description').exists()).toBe(false)
  })

  it('puts the title id on the heading for the page to label itself by', async () => {
    const wrapper = await mountTracked(BasePageHead, {
      props: { title: 'Invitations', titleId: 'page-title' },
    })

    expect(wrapper.find('h1').attributes('id')).toBe('page-title')
  })

  it('renders the crumbs with their action, the title action and the description', async () => {
    const wrapper = await mountTracked(BasePageHead, {
      props: { title: 'Projects', crumbs: [{ label: 'Home', to: '/' }, { label: 'Projects' }] },
      slots: {
        'crumbs-actions': () => h('a', { href: '/settings' }, 'Settings'),
        actions: () => h('button', 'Add record'),
        default: () => '2 tables',
      },
    })

    expect(wrapper.find('.base-page-head__crumbs nav').exists()).toBe(true)
    expect(wrapper.find('.base-page-head__crumbs a[href="/settings"]').text()).toBe('Settings')
    expect(wrapper.find('.base-page-head__actions button').text()).toBe('Add record')
    expect(wrapper.find('.base-page-head__description').text()).toBe('2 tables')
    expect(wrapper.find('.base-page-head__crumbs--current-only').exists()).toBe(false)
  })

  it('marks a trail with no step back, which would stand empty when it shrinks', async () => {
    const wrapper = await mountTracked(BasePageHead, {
      props: { title: 'Your tables', crumbs: [{ label: 'Home' }] },
    })

    expect(wrapper.find('.base-page-head__crumbs--current-only').exists()).toBe(true)
  })

  it('renders the leading control and the toolbar, and marks the dense row', async () => {
    const wrapper = await mountTracked(BasePageHead, {
      props: {
        title: 'Tasks',
        crumbs: [{ label: 'Home', to: '/' }, { label: 'Tasks' }],
        dense: true,
      },
      slots: {
        leading: () => h('button', 'Show tables'),
        toolbar: () => h('input', { 'aria-label': 'Search this table' }),
      },
    })

    expect(wrapper.classes()).toContain('base-page-head--dense')
    expect(wrapper.get('.base-page-head__leading button').text()).toBe('Show tables')
    expect(wrapper.find('.base-page-head__toolbar input').exists()).toBe(true)
    expect(wrapper.get('h1').text()).toBe('Tasks')
  })

  it('leaves out the leading and toolbar boxes when given neither', async () => {
    const wrapper = await mountTracked(BasePageHead, { props: { title: 'Tasks' } })

    expect(wrapper.classes()).not.toContain('base-page-head--dense')
    expect(wrapper.find('.base-page-head__leading').exists()).toBe(false)
    expect(wrapper.find('.base-page-head__toolbar').exists()).toBe(false)
  })
})

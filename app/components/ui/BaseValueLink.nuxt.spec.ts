import { afterEach, describe, expect, it } from 'vitest'
import BaseValueLink from '~/components/ui/BaseValueLink.vue'
import { mountTracked, unmountAll } from '~~/test/mount'

const link = (props: { href: string; title?: string; external?: boolean }) =>
  mountTracked(BaseValueLink, { props, slots: { default: () => 'acme.example' } })

describe('BaseValueLink', () => {
  afterEach(unmountAll)

  it('links the value it shows', async () => {
    const wrapper = await link({ href: 'mailto:anna@acme.example' })

    expect(wrapper.get('a').attributes('href')).toBe('mailto:anna@acme.example')
    expect(wrapper.text()).toBe('acme.example')
  })

  it('stays in the tab unless external', async () => {
    const wrapper = await link({ href: 'tel:+4420' })

    expect(wrapper.get('a').attributes('target')).toBeUndefined()
    expect(wrapper.get('a').attributes('rel')).toBeUndefined()
  })

  it('opens an external address in a new tab that cannot reach back', async () => {
    const wrapper = await link({
      href: 'https://acme.example/',
      title: 'https://acme.example/',
      external: true,
    })

    expect(wrapper.get('a').attributes()).toMatchObject({
      target: '_blank',
      rel: 'noopener noreferrer nofollow',
      title: 'https://acme.example/',
    })
  })
})

import { describe, expect, it } from 'vitest'
import { createWriteQueue } from '~/utils/write-queue'

function deferred() {
  let resolve!: () => void
  let reject!: (error: Error) => void
  const promise = new Promise<void>((done, fail) => {
    resolve = done
    reject = fail
  })
  return { promise, resolve, reject }
}

describe('createWriteQueue', () => {
  it('sends one write at a time, in order', async () => {
    const queue = createWriteQueue(() => 'table')
    const first = deferred()
    const sent: string[] = []

    const one = queue.enqueue('table', async () => {
      sent.push('first')
      await first.promise
    })
    const two = queue.enqueue('table', async () => {
      sent.push('second')
    })
    await Promise.resolve()

    expect(sent).toEqual(['first'])
    first.resolve()
    await Promise.all([one.run, two.run])
    expect(sent).toEqual(['first', 'second'])
  })

  it('goes on after a failed write, which still rejects its own run', async () => {
    const queue = createWriteQueue(() => 'table')
    const failing = queue.enqueue('table', () => Promise.reject(new Error('Boom')))
    const next = queue.enqueue('table', () => Promise.resolve())

    await expect(failing.run).rejects.toThrow('Boom')
    await expect(next.run).resolves.toBeUndefined()
  })

  it('counts only the newest write, on the target still open, as current', () => {
    let target = 'one'
    const queue = createWriteQueue(() => target)
    const older = queue.enqueue('one', () => Promise.resolve())
    const newer = queue.enqueue('one', () => Promise.resolve())

    expect(older.isCurrent()).toBe(false)
    expect(newer.isCurrent()).toBe(true)
    target = 'two'
    expect(newer.isCurrent()).toBe(false)
  })
})

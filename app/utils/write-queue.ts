export interface IQueuedWrite {
  run: Promise<void>
  /** Only the newest write, on the target still open, may change what is shown. */
  isCurrent: () => boolean
}

export interface IWriteQueue<TTarget> {
  enqueue: (sentTo: TTarget, send: () => Promise<void>) => IQueuedWrite
}

/**
 * Writes go one at a time, in order, and are never aborted: an aborted request can still reach
 * the server after a newer one, and the older state would win. A failed write does not stop the
 * ones behind it. `readTarget` is what is open now, compared by identity with what a write was
 * sent to.
 */
export function createWriteQueue<TTarget>(readTarget: () => TTarget): IWriteQueue<TTarget> {
  let queue: Promise<void> = Promise.resolve()
  let latestWriteId = 0

  return {
    enqueue(sentTo, send) {
      const writeId = ++latestWriteId
      const run = queue.then(send)
      queue = run.catch(() => undefined)

      return { run, isCurrent: () => writeId === latestWriteId && readTarget() === sentTo }
    },
  }
}

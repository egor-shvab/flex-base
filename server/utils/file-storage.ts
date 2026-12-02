import { mkdir, open, rm, writeFile } from 'node:fs/promises'
import { randomUUID } from 'node:crypto'
import { isAbsolute, join, resolve } from 'node:path'
import type { Readable } from 'node:stream'
import { useRuntimeConfig } from 'nitropack/runtime'

/** Where uploaded bytes live, behind a key the user never chose. One driver: the local disk. */
export interface IFileStorage {
  put: (data: Uint8Array) => Promise<string>
  /** `null` when the bytes are gone; opened before anything is sent, so a miss is still a 404. */
  openRead: (storageKey: string) => Promise<Readable | null>
  remove: (storageKey: string) => Promise<void>
}

const STORAGE_KEY_PATTERN = /^[0-9a-f-]{36}$/

/**
 * A key is a UUID the server made, so a user's file name never reaches a path; one that is not a
 * UUID is refused before it can climb out of the directory.
 */
function toPath(directory: string, storageKey: string): string {
  if (!STORAGE_KEY_PATTERN.test(storageKey)) throw new Error('Malformed storage key')
  return join(directory, storageKey)
}

export function createFileStorage(directory: string): IFileStorage {
  const root = isAbsolute(directory) ? directory : resolve(directory)

  return {
    async put(data) {
      const storageKey = randomUUID()
      await mkdir(root, { recursive: true })
      await writeFile(toPath(root, storageKey), data, { flag: 'wx' })
      return storageKey
    },
    async openRead(storageKey) {
      const path = toPath(root, storageKey)
      try {
        return (await open(path, 'r')).createReadStream()
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code === 'ENOENT') return null
        throw error
      }
    },
    async remove(storageKey) {
      await rm(toPath(root, storageKey), { force: true })
    },
  }
}

let configuredStorage: { directory: string; storage: IFileStorage } | undefined

/** The storage `NUXT_FILE_STORAGE_DIR` names, made once per directory. */
export function useFileStorage(): IFileStorage {
  const directory = useRuntimeConfig().fileStorageDir
  if (configuredStorage?.directory !== directory) {
    configuredStorage = { directory, storage: createFileStorage(directory) }
  }
  return configuredStorage.storage
}

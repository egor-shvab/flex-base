import { defineNitroPlugin } from 'nitropack/runtime'
import { FileService } from '#server/services/files'
import { recordBackgroundFailure } from '#server/utils/error-log-file'
import { useFileStorage } from '#server/utils/file-storage'

const REAP_INTERVAL_MS = 60 * 60 * 1000

/**
 * At start, then hourly; not awaited, and a failure reaches the error log while the rows wait for
 * the next pass. The timer does not hold the process open.
 */
export default defineNitroPlugin(() => {
  const reap = () => void FileService.reapFiles(useFileStorage()).catch(recordBackgroundFailure)

  reap()
  setInterval(reap, REAP_INTERVAL_MS).unref()
})

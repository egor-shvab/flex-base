/**
 * `nitropack/runtime` cannot be imported outside a Nitro build. Provides only `useRuntimeConfig`,
 * mapped exactly as `nuxt.config.ts` declares it.
 */
export function useRuntimeConfig(): { jwtSecret: string; fileStorageDir: string } {
  return {
    jwtSecret: process.env.NUXT_JWT_SECRET ?? '',
    fileStorageDir: process.env.NUXT_FILE_STORAGE_DIR ?? '',
  }
}

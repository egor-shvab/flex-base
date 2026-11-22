import type { IMAGE_MIME_TYPES } from '#shared/constants/file'

type TImageMimeType = (typeof IMAGE_MIME_TYPES)[number]

const startsWith = (data: Uint8Array, bytes: readonly number[], offset = 0) =>
  bytes.every((byte, index) => data[offset + index] === byte)

const ascii = (text: string) => [...text].map((character) => character.charCodeAt(0))

/**
 * The image format a file's own bytes declare, never the client's word for it; `undefined` for
 * anything else — SVG among it, which is text and can carry script.
 */
export function findImageType(data: Uint8Array): TImageMimeType | undefined {
  if (startsWith(data, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return 'image/png'
  if (startsWith(data, [0xff, 0xd8, 0xff])) return 'image/jpeg'
  if (startsWith(data, ascii('GIF87a')) || startsWith(data, ascii('GIF89a'))) return 'image/gif'
  if (startsWith(data, ascii('RIFF')) && startsWith(data, ascii('WEBP'), 8)) return 'image/webp'
  return undefined
}

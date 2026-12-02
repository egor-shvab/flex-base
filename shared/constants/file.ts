/** What one upload may weigh: a FILE field's, and the tighter cap an IMAGE field sets. */
export const FILE_MAX_BYTES = 10 * 1024 * 1024

export const IMAGE_MAX_BYTES = 5 * 1024 * 1024

export const FILE_NAME_MAX_LENGTH = 255

/** The formats an IMAGE field takes, told apart by their bytes — never SVG, which can carry script. */
export const IMAGE_MIME_TYPES = ['image/png', 'image/jpeg', 'image/gif', 'image/webp'] as const

/** The multipart part an upload sends its one file as. */
export const FILE_FORM_FIELD = 'file'

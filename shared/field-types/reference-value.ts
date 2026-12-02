import { z } from 'zod'

/**
 * The schema of a stored id — a record's, a user's or a file's: any non-blank string, since
 * whether it names one the caller may use is the server's to check.
 */
export function buildReferenceSchema(message: string): () => z.ZodType<string> {
  return () => z.string().min(1, message)
}

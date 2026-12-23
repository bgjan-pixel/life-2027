import { z } from 'zod'

export interface SupabaseConfig {
  url: string
  publishableKey: string
}

export class SupabaseConfigurationError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'SupabaseConfigurationError'
  }
}

const environmentSchema = z
  .object({
    VITE_SUPABASE_URL: z
      .string()
      .trim()
      .url('VITE_SUPABASE_URL ist keine gültige URL.')
      .refine((value) => {
        try {
          const url = new URL(value)
          return (
            url.protocol === 'https:' ||
            (url.protocol === 'http:' &&
              ['localhost', '127.0.0.1'].includes(url.hostname))
          )
        } catch {
          return false
        }
      }, 'VITE_SUPABASE_URL muss HTTPS oder eine lokale HTTP-Adresse sein.'),
    VITE_SUPABASE_PUBLISHABLE_KEY: z
      .string()
      .trim()
      .min(20, 'VITE_SUPABASE_PUBLISHABLE_KEY ist nicht gesetzt.')
      .startsWith(
        'sb_publishable_',
        'VITE_SUPABASE_PUBLISHABLE_KEY muss ein öffentlicher Publishable Key sein.',
      ),
  })
  .strict()

export function validateSupabaseEnvironment(
  input: Record<string, unknown>,
): SupabaseConfig {
  const parsed = environmentSchema.safeParse(input)
  if (!parsed.success) {
    throw new SupabaseConfigurationError(
      parsed.error.issues.map((issue) => issue.message).join(' '),
    )
  }

  return {
    url: parsed.data.VITE_SUPABASE_URL,
    publishableKey: parsed.data.VITE_SUPABASE_PUBLISHABLE_KEY,
  }
}

export function getSupabaseEnvironment(): Record<string, unknown> {
  return {
    VITE_SUPABASE_URL: import.meta.env.VITE_SUPABASE_URL,
    VITE_SUPABASE_PUBLISHABLE_KEY:
      import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
  }
}

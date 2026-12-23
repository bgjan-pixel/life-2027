import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import type { Database } from '../../types/database'
import {
  getSupabaseEnvironment,
  SupabaseConfigurationError,
  validateSupabaseEnvironment,
} from './config'

export interface SupabaseClientResult {
  client: SupabaseClient<Database> | null
  error: SupabaseConfigurationError | null
}

export function createConfiguredSupabaseClient(
  environment: Record<string, unknown>,
): SupabaseClientResult {
  try {
    const config = validateSupabaseEnvironment(environment)
    return {
      client: createClient<Database>(
        config.url,
        config.publishableKey,
        {
          auth: {
            persistSession: true,
            autoRefreshToken: true,
            detectSessionInUrl: false,
            flowType: 'pkce',
          },
        },
      ),
      error: null,
    }
  } catch (error) {
    return {
      client: null,
      error:
        error instanceof SupabaseConfigurationError
          ? error
          : new SupabaseConfigurationError(
              'Die Supabase-Konfiguration konnte nicht geladen werden.',
            ),
    }
  }
}

export const supabaseClientResult =
  createConfiguredSupabaseClient(getSupabaseEnvironment())

export const supabase = supabaseClientResult.client

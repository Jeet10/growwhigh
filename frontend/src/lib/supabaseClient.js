import { createClient } from '@supabase/supabase-js'
import { isNativeApp } from './platform'

export const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  // The app receives auth redirects as deep links (see NativeBridge). PKCE keeps those
  // links useless to any other app that might intercept them.
  isNativeApp ? { auth: { flowType: 'pkce', detectSessionInUrl: false } } : undefined
)

import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || 'https://placeholder.supabase.co';
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || 'placeholder-anon-key';

export const isSupabaseConfigured = Boolean(
  import.meta.env.VITE_SUPABASE_URL &&
  import.meta.env.VITE_SUPABASE_ANON_KEY &&
  !import.meta.env.VITE_SUPABASE_URL.includes('your-supabase-url') &&
  !import.meta.env.VITE_SUPABASE_URL.includes('placeholder') &&
  (
    import.meta.env.VITE_SUPABASE_ANON_KEY.startsWith('eyJ') ||
    import.meta.env.VITE_SUPABASE_ANON_KEY.length > 100
  )
);

if (!isSupabaseConfigured) {
  console.warn(
    '⚠️ Supabase not configured properly.\n' +
    '  - Check VITE_SUPABASE_URL in .env (should be https://xxx.supabase.co)\n' +
    '  - Check VITE_SUPABASE_ANON_KEY in .env (should start with eyJ... — get it from Supabase Dashboard > Project Settings > API > anon public)'
  );
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  },
});


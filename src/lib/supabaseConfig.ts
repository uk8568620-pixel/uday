export interface SupabaseConfigStatus {
  isConfigured: boolean;
  mode: 'supabase' | 'local';
  missingKeys: string[];
  schemaPath: string;
}

/**
 * Checks whether public Supabase client environment variables are configured.
 * Never embeds credentials or service-role keys.
 */
export function getSupabaseStatus(): SupabaseConfigStatus {
  const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
  const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;
  const missingKeys: string[] = [];

  if (!url || url.trim() === '') missingKeys.push('VITE_SUPABASE_URL');
  if (!anonKey || anonKey.trim() === '') missingKeys.push('VITE_SUPABASE_ANON_KEY');

  const isConfigured = missingKeys.length === 0;
  return {
    isConfigured,
    mode: isConfigured ? 'supabase' : 'local',
    missingKeys,
    schemaPath: 'supabase/schema.sql',
  };
}

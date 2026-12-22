import { createClient, type SupabaseClient } from '@supabase/supabase-js';

/**
 * Creates a local-only Supabase admin client using SUPABASE_SERVICE_ROLE_KEY.
 * NEVER import this module from src/ or ship the service role key to production.
 */
export function createSupabaseAdmin(): SupabaseClient {
	const url = (process.env.PUBLIC_SUPABASE_URL ?? process.env.SUPABASE_URL ?? '').trim();
	const serviceKey = (process.env.SUPABASE_SERVICE_ROLE_KEY ?? '').trim();

	if (!url || !serviceKey) {
		console.error(
			'Missing local Supabase admin credentials.\n' +
				'Set PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in your local .env.local file.'
		);
		process.exit(1);
	}

	return createClient(url, serviceKey, {
		auth: {
			persistSession: false,
			autoRefreshToken: false
		}
	});
}

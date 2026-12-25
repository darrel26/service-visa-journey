import { createClient, type SupabaseClient } from '@supabase/supabase-js';

/**
 * Creates a local-only Supabase admin client using SUPABASE_SECRET_KEY.
 * NEVER import this module from src/ or ship the secret key to production.
 */
export function createSupabaseAdmin(): SupabaseClient {
	const url = (process.env.SUPABASE_URL ?? process.env.PUBLIC_SUPABASE_URL ?? '').trim();
	const serviceKey = (process.env.SUPABASE_SECRET_KEY ?? '').trim();

	if (!url || !serviceKey) {
		console.error(
			'Missing local Supabase admin credentials.\n' +
				'Set SUPABASE_URL (or PUBLIC_SUPABASE_URL) and SUPABASE_SECRET_KEY in your local .env.local file.'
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

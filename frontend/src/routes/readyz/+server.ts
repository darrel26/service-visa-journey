import { json } from '@sveltejs/kit';
import { getPublicSupabaseConfig } from '#lib/supabase/config.ts';

export function GET() {
	const { configured } = getPublicSupabaseConfig();
	if (!configured) {
		return json(
			{ status: 'not_ready', service: 'service-visa-journey', reason: 'Supabase config missing' },
			{ status: 503 }
		);
	}
	return json({ status: 'ok', service: 'service-visa-journey' });
}

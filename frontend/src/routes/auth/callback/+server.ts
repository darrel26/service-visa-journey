import { redirect } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { sanitizeRedirectTarget } from '#lib/supabase/config.ts';

export const GET: RequestHandler = async ({ url, locals }) => {
	const code = url.searchParams.get('code');
	const next = sanitizeRedirectTarget(url.searchParams.get('next'));

	if (code && locals.supabase) {
		const { error } = await locals.supabase.auth.exchangeCodeForSession(code);
		if (error) {
			console.error('[auth/callback] exchangeCodeForSession failed:', error.message);
			throw redirect(303, '/login');
		}
	}

	throw redirect(303, next);
};

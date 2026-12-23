import { redirect } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { sanitizeRedirectTarget } from '$lib/supabase/config';

export const GET: RequestHandler = async ({ url, locals }) => {
	const code = url.searchParams.get('code');
	const next = sanitizeRedirectTarget(url.searchParams.get('next'));

	if (code && locals.supabase) {
		await locals.supabase.auth.exchangeCodeForSession(code);
	}

	throw redirect(303, next);
};

import { fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { sanitizeRedirectTarget } from '#lib/supabase/config.ts';
import { clearFailures, isLimited, recordFailure } from '#lib/server/rate-limit.ts';

const WINDOW_MS = 10 * 60 * 1000;
const MAX_PER_ACCOUNT = 5;
const MAX_PER_IP = 20;

export const load: PageServerLoad = async ({ url, locals }) => {
	return {
		redirectTo: sanitizeRedirectTarget(url.searchParams.get('redirectTo')),
		supabaseConfigured: locals.supabaseConfigured
	};
};

export const actions: Actions = {
	default: async ({ request, locals, getClientAddress }) => {
		const formData = await request.formData();
		const email = String(formData.get('email') ?? '').trim();
		const password = String(formData.get('password') ?? '');
		const redirectTo = sanitizeRedirectTarget(String(formData.get('redirectTo') ?? '/'));

		if (!locals.supabase || !locals.supabaseConfigured) {
			console.error('[login] Supabase is not configured (PUBLIC_SUPABASE_URL / PUBLIC_SUPABASE_PUBLISHABLE_KEY)');
			return fail(503, {
				email,
				error: 'Sign-in is not available right now. Contact the workspace admin.'
			});
		}

		if (!email || !password) {
			return fail(400, {
				email,
				error: 'Enter both your email address and password.'
			});
		}

		let ip = 'unknown';
		try {
			ip = getClientAddress();
		} catch {
			// Address unavailable (e.g. missing ADDRESS_HEADER behind a proxy); fall back to a shared bucket.
		}
		const ipKey = `ip:${ip}`;
		const accountKey = `acct:${ip}:${email.toLowerCase()}`;
		const wait = Math.max(isLimited(ipKey, MAX_PER_IP), isLimited(accountKey, MAX_PER_ACCOUNT));
		if (wait > 0) {
			return fail(429, {
				email,
				error: `Too many attempts. Try again in ${Math.ceil(wait / 60)} minute${wait > 60 ? 's' : ''}.`
			});
		}

		let authError: { status?: number; name?: string } | null = null;
		try {
			const result = await locals.supabase.auth.signInWithPassword({ email, password });
			authError = result.error;
		} catch (err) {
			console.error('[login] sign-in request failed', err);
			return fail(503, {
				email,
				error: 'Sign-in is temporarily unavailable. Check your connection and try again.'
			});
		}

		if (authError) {
			const status = authError.status ?? 0;
			// supabase-js reports network failures as AuthRetryableFetchError with status 0.
			if (status === 0 || authError.name === 'AuthRetryableFetchError') {
				return fail(503, {
					email,
					error: 'Sign-in is temporarily unavailable. Check your connection and try again.'
				});
			}
			if (status === 429) {
				return fail(429, {
					email,
					error: 'Too many attempts. Wait a minute, then try again.'
				});
			}
			if (status >= 500) {
				return fail(503, {
					email,
					error: 'Sign-in is temporarily unavailable. Try again in a moment.'
				});
			}
			recordFailure(ipKey, WINDOW_MS);
			recordFailure(accountKey, WINDOW_MS);
			return fail(401, {
				email,
				error: 'Invalid email or password. Contact the workspace admin if you need an invite.'
			});
		}

		clearFailures(accountKey);
		throw redirect(303, redirectTo);
	}
};

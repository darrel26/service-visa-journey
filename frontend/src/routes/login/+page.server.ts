import { fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { sanitizeRedirectTarget } from '$lib/supabase/config';

export const load: PageServerLoad = async ({ url, locals }) => {
	return {
		redirectTo: sanitizeRedirectTarget(url.searchParams.get('redirectTo')),
		supabaseConfigured: locals.supabaseConfigured
	};
};

export const actions: Actions = {
	default: async ({ request, locals }) => {
		const formData = await request.formData();
		const email = String(formData.get('email') ?? '').trim();
		const password = String(formData.get('password') ?? '');
		const redirectTo = sanitizeRedirectTarget(String(formData.get('redirectTo') ?? '/'));

		if (!locals.supabase || !locals.supabaseConfigured) {
			return fail(503, {
				email,
				error:
					'Supabase authentication is not configured. Set PUBLIC_SUPABASE_URL and PUBLIC_SUPABASE_PUBLISHABLE_KEY in your environment.'
			});
		}

		if (!email || !password) {
			return fail(400, {
				email,
				error: 'Enter both your email address and password.'
			});
		}

		const { error } = await locals.supabase.auth.signInWithPassword({
			email,
			password
		});

		if (error) {
			return fail(401, {
				email,
				error: 'Invalid email or password. Contact the workspace admin if you need an invite.'
			});
		}

		throw redirect(303, redirectTo);
	}
};

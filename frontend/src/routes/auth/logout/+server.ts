import { redirect } from '@sveltejs/kit';
import type { RequestHandler } from './$types';

export const POST: RequestHandler = async ({ locals, cookies }) => {
	if (locals.supabase) {
		try {
			// Local scope ends this browser's session only; the default 'global' signs out every device.
			await locals.supabase.auth.signOut({ scope: 'local' });
		} catch (err) {
			console.error('[logout] signOut failed', err);
		}
	}
	// Clear Supabase cookies even if the network call failed, so the user is signed out here.
	for (const { name } of cookies.getAll()) {
		if (name.startsWith('sb-')) cookies.delete(name, { path: '/' });
	}
	throw redirect(303, '/login');
};

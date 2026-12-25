import { dev } from '$app/env';
import { createServerClient } from '@supabase/ssr';
import { json, redirect } from '@sveltejs/kit';
import { sequence, type Handle } from '@sveltejs/kit/hooks';
import { getPublicSupabaseConfig, sanitizeRedirectTarget } from '#lib/supabase/config.ts';

const PUBLIC_PATHS = ['/healthz', '/readyz', '/login', '/auth/callback', '/auth/logout'];

function isPublicPath(pathname: string): boolean {
	return PUBLIC_PATHS.some((p) => pathname === p || pathname.startsWith(`${p}/`));
}

const supabaseHandle: Handle = async ({ event, resolve }) => {
	const { url, publishableKey, configured } = getPublicSupabaseConfig();
	event.locals.supabaseConfigured = configured;

	if (!configured) {
		event.locals.supabase = null;
		event.locals.safeGetSession = async () => ({ session: null, user: null });
		event.locals.user = null;
		return resolve(event);
	}

	event.locals.supabase = createServerClient(url, publishableKey, {
		cookies: {
			getAll: () => event.cookies.getAll(),
			setAll: (cookiesToSet) => {
				cookiesToSet.forEach(({ name, value, options }) => {
					// No browser Supabase client exists, so the session cookies never need JS access.
					event.cookies.set(name, value, {
						...options,
						path: '/',
						httpOnly: true,
						sameSite: 'lax',
						secure: event.url.protocol === 'https:' || !dev
					});
				});
			}
		}
	});

	event.locals.safeGetSession = async () => {
		const supabase = event.locals.supabase;
		if (!supabase) return { session: null, user: null };

		const {
			data: { user },
			error
		} = await supabase.auth.getUser();

		if (error || !user) {
			return { session: null, user: null };
		}

		return { session: null, user };
	};

	return resolve(event, {
		filterSerializedResponseHeaders(name) {
			return name === 'content-range' || name === 'x-supabase-api-version';
		}
	});
};

const authGuardHandle: Handle = async ({ event, resolve }) => {
	const { pathname, search } = event.url;

	// Never block /healthz or /readyz probe endpoints
	if (pathname === '/healthz' || pathname === '/readyz') {
		return resolve(event);
	}

	const { user } = await event.locals.safeGetSession();
	event.locals.user = user;

	if (isPublicPath(pathname)) {
		if (pathname === '/login' && user) {
			const target = sanitizeRedirectTarget(event.url.searchParams.get('redirectTo'));
			throw redirect(303, target);
		}
		return resolve(event);
	}

	if (!user) {
		if (pathname.startsWith('/api/')) {
			return json({ error: 'Unauthorized' }, { status: 401 });
		}
		const redirectTo = sanitizeRedirectTarget(`${pathname}${search}`);
		const loginUrl =
			redirectTo === '/'
				? '/login'
				: `/login?redirectTo=${encodeURIComponent(redirectTo)}`;
		throw redirect(303, loginUrl);
	}

	return resolve(event);
};

const securityHeadersHandle: Handle = async ({ event, resolve }) => {
	const response = await resolve(event);
	response.headers.set('X-Frame-Options', 'DENY');
	response.headers.set('X-Content-Type-Options', 'nosniff');
	response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
	return response;
};

export const handle: Handle = sequence(securityHeadersHandle, supabaseHandle, authGuardHandle);

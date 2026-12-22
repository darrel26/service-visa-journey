import { env } from '$env/dynamic/public';

export function getPublicSupabaseConfig(): {
	url: string;
	anonKey: string;
	configured: boolean;
} {
	const url = (env.PUBLIC_SUPABASE_URL ?? '').trim();
	const anonKey = (env.PUBLIC_SUPABASE_ANON_KEY ?? '').trim();
	return {
		url,
		anonKey,
		configured: Boolean(url && anonKey)
	};
}

export function sanitizeRedirectTarget(raw: string | null | undefined): string {
	if (!raw) return '/';
	const trimmed = raw.trim();
	if (!trimmed.startsWith('/') || trimmed.startsWith('//') || trimmed.startsWith('/login')) {
		return '/';
	}
	return trimmed;
}

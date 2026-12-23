import { env } from '$env/dynamic/public';

export function getPublicSupabaseConfig(): {
	url: string;
	publishableKey: string;
	configured: boolean;
} {
	const url = (env.PUBLIC_SUPABASE_URL ?? '').trim();
	const publishableKey = (env.PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? '').trim();
	return {
		url,
		publishableKey,
		configured: Boolean(url && publishableKey)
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

import { PUBLIC_SUPABASE_PUBLISHABLE_KEY, PUBLIC_SUPABASE_URL } from '$app/env/public';

export function getPublicSupabaseConfig(): {
	url: string;
	publishableKey: string;
	configured: boolean;
} {
	const url = (PUBLIC_SUPABASE_URL ?? '').trim();
	const publishableKey = (PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? '').trim();
	return {
		url,
		publishableKey,
		configured: Boolean(url && publishableKey)
	};
}

export function sanitizeRedirectTarget(raw: string | null | undefined): string {
	if (!raw) return '/';
	const trimmed = raw.trim();
	if (
		!trimmed.startsWith('/') ||
		trimmed.startsWith('//') ||
		trimmed.startsWith('/login') ||
		// Backslashes and control characters are normalised to "/" or stripped by browsers,
		// which turns "/\\evil.com" into a protocol-relative URL.
		/[\\\u0000-\u001f\u007f]/.test(trimmed)
	) {
		return '/';
	}
	return trimmed;
}

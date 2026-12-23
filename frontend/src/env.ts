import { defineEnvVars } from '@sveltejs/kit/env';

// Optional at start-up: the app shows "not configured" on /login instead of crashing.
const optional = (value: string | undefined) => value?.trim() || undefined;

export const variables = defineEnvVars({
	PUBLIC_SUPABASE_URL: { public: true, schema: optional },
	PUBLIC_SUPABASE_PUBLISHABLE_KEY: { public: true, schema: optional }
});

import type { PageServerLoad } from './$types';
import { createSupabaseFlashcardStore, loadDeckList } from '#lib/server/flashcards.ts';

export const load: PageServerLoad = async ({ locals, url }) => {
	const raw = url.searchParams.get('track');
	const track = raw === 'academic' || raw === 'general' ? raw : undefined;
	if (!locals.supabase || !locals.user) {
		return { decks: [], loadError: null as string | null, track: track ?? null };
	}
	const data = await loadDeckList(
		createSupabaseFlashcardStore(locals.supabase),
		locals.user.id,
		new Date(),
		track
	);
	return { ...data, track: track ?? null };
};

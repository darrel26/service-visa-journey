import { error, fail } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import {
	createSupabaseFlashcardStore,
	loadStudySession,
	reviewCard
} from '#lib/server/flashcards.ts';

export const load: PageServerLoad = async ({ locals, params }) => {
	if (!locals.supabase || !locals.user) error(401, 'Sign in to study flashcards.');
	const result = await loadStudySession(
		createSupabaseFlashcardStore(locals.supabase),
		locals.user.id,
		params.deckId,
		new Date()
	);
	if (result.status === 'not_found') error(404, 'Deck not found.');
	if (result.status === 'error') error(500, result.error);
	return {
		deck: result.deck,
		current: result.queue[0] ?? null,
		currentSrs: result.currentSrs,
		remaining: result.queue.length,
		nextDueAt: result.nextDueAt
	};
};

export const actions: Actions = {
	// Only card id and rating are read; ease/interval/due are computed server-side.
	review: async ({ request, locals, params }) => {
		if (!locals.supabase || !locals.user) return fail(401, { error: 'Sign in to study.' });
		const form = await request.formData();
		const res = await reviewCard(
			createSupabaseFlashcardStore(locals.supabase),
			locals.user.id,
			params.deckId,
			form.get('card_id'),
			form.get('rating'),
			new Date()
		);
		if (!res.ok) return fail(res.status, { error: res.error });
		return { reviewed: true };
	}
};

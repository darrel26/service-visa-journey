import type { SupabaseClient } from '@supabase/supabase-js';
import { validateVocabCards } from '#lib/ielts/flashcards/vocab.ts';
import type { VocabCardInput } from '#lib/ielts/flashcards/types.ts';

export type VocabSkill = 'reading' | 'writing' | 'listening';

const SKILL_TITLE: Record<VocabSkill, string> = {
	reading: 'Reading',
	writing: 'Writing',
	listening: 'Listening'
};

/** Pure validation used by `publish-review.ts` (dry-run and live). */
export function validateReviewVocab(
	parsed: unknown,
	privateKeyPhrases: string[] = []
): { ok: boolean; errors: string[]; cards: VocabCardInput[] } {
	const raw = parsed && typeof parsed === 'object' ? (parsed as Record<string, unknown>) : {};
	if (raw.vocab_cards === undefined) return { ok: true, errors: [], cards: [] };
	return validateVocabCards(raw.vocab_cards, { forbiddenSources: privateKeyPhrases });
}

export interface VocabCardRow {
	deck_id: string;
	position: number;
	front: string;
	back: string;
	example: string;
	ipa: string | null;
	part_of_speech: string;
	usage_note: string | null;
	source_submission_id: string;
	source_ref: string | null;
}

interface DbResult<T> {
	data: T;
	error: string | null;
}

/** Narrow store so the publish logic is testable without Supabase. */
export interface VocabPublishStore {
	findPersonalDeck(userId: string, skill: VocabSkill): Promise<DbResult<{ id: string } | null>>;
	createPersonalDeck(deck: {
		slug: string;
		title: string;
		description: string;
		owner_user_id: string;
		skill: VocabSkill;
	}): Promise<DbResult<{ id: string } | null>>;
	listDeckTerms(deckId: string): Promise<DbResult<{ front: string; position: number }[]>>;
	insertCards(rows: VocabCardRow[]): Promise<string | null>;
}

export interface PublishVocabResult {
	deckId: string;
	inserted: number;
	skipped: number;
}

/**
 * Idempotent: cards are matched by lower-cased term within the personal deck. Existing
 * cards are never updated or deleted, so SM-2 progress is preserved on re-publish.
 */
export async function publishVocabCards(
	store: VocabPublishStore,
	args: { userId: string; submissionId: string; skill: VocabSkill; cards: VocabCardInput[] }
): Promise<PublishVocabResult> {
	const { userId, submissionId, skill, cards } = args;

	let deck = await store.findPersonalDeck(userId, skill);
	if (deck.error) throw new Error(`Deck lookup failed: ${deck.error}`);
	if (!deck.data) {
		deck = await store.createPersonalDeck({
			slug: `weak-${skill}-${userId}`,
			title: `My ${SKILL_TITLE[skill]} weaknesses`,
			description: `Words from your ${SKILL_TITLE[skill]} attempts that cost you marks.`,
			owner_user_id: userId,
			skill
		});
		if (deck.error || !deck.data) {
			throw new Error(`Deck create failed: ${deck.error ?? 'no row returned'}`);
		}
	}
	const deckId = deck.data.id;

	const existing = await store.listDeckTerms(deckId);
	if (existing.error) throw new Error(`Card lookup failed: ${existing.error}`);
	const known = new Set(existing.data.map((c) => c.front.trim().toLowerCase()));
	let position = existing.data.reduce((max, c) => Math.max(max, c.position), -1) + 1;

	const rows: VocabCardRow[] = [];
	for (const card of cards) {
		const key = card.term.trim().toLowerCase();
		if (known.has(key)) continue;
		known.add(key);
		rows.push({
			deck_id: deckId,
			position: position++,
			front: card.term,
			back: card.meaning,
			example: card.example,
			ipa: card.ipa ?? null,
			part_of_speech: card.partOfSpeech,
			usage_note: card.usageNote ?? null,
			source_submission_id: submissionId,
			source_ref: card.sourceRef ?? null
		});
	}

	if (rows.length > 0) {
		const err = await store.insertCards(rows);
		if (err) throw new Error(`Card insert failed: ${err}`);
	}
	return { deckId, inserted: rows.length, skipped: cards.length - rows.length };
}

export function createSupabaseVocabStore(supabase: SupabaseClient): VocabPublishStore {
	return {
		async findPersonalDeck(userId, skill) {
			const { data, error } = await supabase
				.from('ielts_flashcard_decks')
				.select('id')
				.eq('owner_user_id', userId)
				.eq('skill', skill)
				.maybeSingle();
			return { data: data ?? null, error: error?.message ?? null };
		},
		async createPersonalDeck(deck) {
			const { data, error } = await supabase
				.from('ielts_flashcard_decks')
				.upsert({ ...deck, track: 'both' }, { onConflict: 'slug' })
				.select('id')
				.single();
			return { data: data ?? null, error: error?.message ?? null };
		},
		async listDeckTerms(deckId) {
			const { data, error } = await supabase
				.from('ielts_flashcards')
				.select('front, position')
				.eq('deck_id', deckId);
			return { data: data ?? [], error: error?.message ?? null };
		},
		async insertCards(rows) {
			const { error } = await supabase.from('ielts_flashcards').insert(rows);
			return error?.message ?? null;
		}
	};
}

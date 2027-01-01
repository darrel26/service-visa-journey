import type { SupabaseClient } from '@supabase/supabase-js';
import type { FlashcardTrack, SrsState } from '#lib/ielts/flashcards/types.ts';
import { initialState, schedule } from '#lib/ielts/flashcards/srs.ts';
import { isFlashcardRating } from '#lib/ielts/flashcards/validation.ts';

export interface DeckRow {
	id: string;
	slug: string;
	title: string;
	track: FlashcardTrack;
	description: string;
	/** Set for personal weakness decks, null for shared decks. */
	owner_user_id?: string | null;
	skill?: 'reading' | 'writing' | 'listening' | null;
}

export interface CardRef {
	id: string;
	deck_id: string;
}

export interface ProgressRef {
	card_id: string;
	due_at: string;
}

export interface CardRow extends CardRef {
	position: number;
	front: string;
	back: string;
	example: string | null;
	ipa?: string | null;
	part_of_speech?: string | null;
	usage_note?: string | null;
	source_ref?: string | null;
}

export interface ProgressRow extends ProgressRef {
	ease: number;
	interval_days: number;
	repetitions: number;
	last_reviewed_at: string | null;
}

interface Result<T> {
	data: T[];
	error: string | null;
}

export interface FlashcardStore {
	listDecks(): Promise<Result<DeckRow>>;
	listCardRefs(): Promise<Result<CardRef>>;
	listProgress(userId: string): Promise<Result<ProgressRef>>;
	getDeck(deckId: string): Promise<{ data: DeckRow | null; error: string | null }>;
	listDeckCards(deckId: string): Promise<Result<CardRow>>;
	listDeckProgress(userId: string, cardIds: string[]): Promise<Result<ProgressRow>>;
	getCard(cardId: string): Promise<{ data: CardRef | null; error: string | null }>;
	getProgress(userId: string, cardId: string): Promise<{ data: ProgressRow | null; error: string | null }>;
	saveProgress(userId: string, cardId: string, state: SrsState, exists: boolean): Promise<string | null>;
}

export interface DeckSummary extends DeckRow {
	totalCards: number;
	dueCards: number;
	nextDueAt: string | null;
}

export interface DeckListData {
	decks: DeckSummary[];
	loadError: string | null;
}

export function createSupabaseFlashcardStore(supabase: SupabaseClient): FlashcardStore {
	return {
		async listDecks() {
			const { data, error } = await supabase
				.from('ielts_flashcard_decks')
				.select('id, slug, title, track, description, owner_user_id, skill')
				.order('title', { ascending: true });
			return { data: (data ?? []) as DeckRow[], error: error?.message ?? null };
		},
		async listCardRefs() {
			const { data, error } = await supabase.from('ielts_flashcards').select('id, deck_id');
			return { data: (data ?? []) as CardRef[], error: error?.message ?? null };
		},
		async listProgress(userId) {
			const { data, error } = await supabase
				.from('ielts_flashcard_progress')
				.select('card_id, due_at')
				.eq('user_id', userId);
			return { data: (data ?? []) as ProgressRef[], error: error?.message ?? null };
		},
		async getDeck(deckId) {
			const { data, error } = await supabase
				.from('ielts_flashcard_decks')
				.select('id, slug, title, track, description, owner_user_id, skill')
				.eq('id', deckId)
				.maybeSingle();
			return { data: (data ?? null) as DeckRow | null, error: error?.message ?? null };
		},
		async listDeckCards(deckId) {
			const { data, error } = await supabase
				.from('ielts_flashcards')
				.select('id, deck_id, position, front, back, example, ipa, part_of_speech, usage_note, source_ref')
				.eq('deck_id', deckId)
				.order('position', { ascending: true });
			return { data: (data ?? []) as CardRow[], error: error?.message ?? null };
		},
		async listDeckProgress(userId, cardIds) {
			if (cardIds.length === 0) return { data: [], error: null };
			const { data, error } = await supabase
				.from('ielts_flashcard_progress')
				.select('card_id, due_at, ease, interval_days, repetitions, last_reviewed_at')
				.eq('user_id', userId)
				.in('card_id', cardIds);
			return { data: (data ?? []) as ProgressRow[], error: error?.message ?? null };
		},
		async getCard(cardId) {
			const { data, error } = await supabase
				.from('ielts_flashcards')
				.select('id, deck_id')
				.eq('id', cardId)
				.maybeSingle();
			return { data: (data ?? null) as CardRef | null, error: error?.message ?? null };
		},
		async getProgress(userId, cardId) {
			const { data, error } = await supabase
				.from('ielts_flashcard_progress')
				.select('card_id, due_at, ease, interval_days, repetitions, last_reviewed_at')
				.eq('user_id', userId)
				.eq('card_id', cardId)
				.maybeSingle();
			return { data: (data ?? null) as ProgressRow | null, error: error?.message ?? null };
		},
		// Insert or update separately: an upsert would also write user_id/card_id,
		// which authenticated users have no UPDATE grant for (see migration 0005).
		async saveProgress(userId, cardId, state, exists) {
			const values = {
				ease: state.ease,
				interval_days: state.intervalDays,
				repetitions: state.repetitions,
				due_at: state.dueAt,
				last_reviewed_at: state.lastReviewedAt
			};
			const update = () =>
				supabase
					.from('ielts_flashcard_progress')
					.update(values)
					.eq('user_id', userId)
					.eq('card_id', cardId);
			if (exists) return (await update()).error?.message ?? null;
			const { error } = await supabase
				.from('ielts_flashcard_progress')
				.insert({ user_id: userId, card_id: cardId, ...values });
			// 23505: a concurrent request (double-click, second tab) inserted first.
			if (error?.code === '23505') return (await update()).error?.message ?? null;
			return error?.message ?? null;
		}
	};
}

/** Decks with total and due counts. Never-reviewed cards count as due. */
export async function loadDeckList(
	store: FlashcardStore,
	userId: string,
	now: Date,
	track?: 'academic' | 'general'
): Promise<DeckListData> {
	const [decks, cards, progress] = await Promise.all([
		store.listDecks(),
		store.listCardRefs(),
		store.listProgress(userId)
	]);
	if (decks.error || cards.error || progress.error) {
		console.error('[flashcards] loadDeckList failed:', decks.error ?? cards.error ?? progress.error);
		return { decks: [], loadError: 'Could not load flashcards.' };
	}

	const dueByCard = new Map(progress.data.map((p) => [p.card_id, p.due_at]));
	const nowMs = now.getTime();

	const summaries = decks.data
		.filter((d) => !track || d.track === 'both' || d.track === track)
		.map((deck): DeckSummary => {
			const deckCards = cards.data.filter((c) => c.deck_id === deck.id);
			let due = 0;
			let nextDueAt: string | null = null;
			for (const card of deckCards) {
				const dueAt = dueByCard.get(card.id);
				if (dueAt === undefined || new Date(dueAt).getTime() <= nowMs) {
					due++;
				} else if (nextDueAt === null || dueAt < nextDueAt) {
					nextDueAt = dueAt;
				}
			}
			return { ...deck, totalCards: deckCards.length, dueCards: due, nextDueAt };
		});

	// Personal weakness decks first; the sort is stable so the title order is kept inside each group.
	summaries.sort((a, b) => Number(!!b.owner_user_id) - Number(!!a.owner_user_id));

	return { decks: summaries, loadError: null };
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isUuid(value: unknown): value is string {
	return typeof value === 'string' && UUID_RE.test(value);
}

export const SESSION_MAX_CARDS = 20;
export const SESSION_MAX_NEW = 10;

/** Overdue cards first (oldest due first), then new cards in deck order; capped. */
export function buildQueue(
	cards: CardRow[],
	progress: ProgressRef[],
	now: Date
): { queue: CardRow[]; nextDueAt: string | null } {
	const dueByCard = new Map(progress.map((p) => [p.card_id, p.due_at]));
	const nowMs = now.getTime();
	const overdue: { card: CardRow; dueAt: string }[] = [];
	const fresh: CardRow[] = [];
	let nextDueAt: string | null = null;

	for (const card of cards) {
		const dueAt = dueByCard.get(card.id);
		if (dueAt === undefined) fresh.push(card);
		else if (new Date(dueAt).getTime() <= nowMs) overdue.push({ card, dueAt });
		else if (nextDueAt === null || dueAt < nextDueAt) nextDueAt = dueAt;
	}

	overdue.sort((a, b) => a.dueAt.localeCompare(b.dueAt));
	fresh.sort((a, b) => a.position - b.position);
	const queue = [
		...overdue.map((o) => o.card),
		...fresh.slice(0, SESSION_MAX_NEW)
	].slice(0, SESSION_MAX_CARDS);
	return { queue, nextDueAt };
}

export type StudySessionResult =
	| { status: 'not_found' }
	| { status: 'error'; error: string }
	| {
			status: 'ok';
			deck: DeckRow;
			queue: CardRow[];
			nextDueAt: string | null;
			currentSrs: SrsState | null;
	  };

export async function loadStudySession(
	store: FlashcardStore,
	userId: string,
	deckId: string,
	now: Date
): Promise<StudySessionResult> {
	if (!isUuid(deckId)) return { status: 'not_found' };
	const [deck, cards] = await Promise.all([store.getDeck(deckId), store.listDeckCards(deckId)]);
	if (deck.error || cards.error) {
		console.error('[flashcards] loadStudySession failed:', deck.error ?? cards.error);
		return { status: 'error', error: 'Could not load this deck.' };
	}
	if (!deck.data) return { status: 'not_found' };
	const progress = await store.listDeckProgress(
		userId,
		cards.data.map((c) => c.id)
	);
	if (progress.error) {
		console.error('[flashcards] loadStudySession progress failed:', progress.error);
		return { status: 'error', error: 'Could not load this deck.' };
	}
	const { queue, nextDueAt } = buildQueue(cards.data, progress.data, now);
	const first = queue[0];
	const firstProgress = first ? progress.data.find((p) => p.card_id === first.id) : undefined;
	const currentSrs: SrsState | null = firstProgress
		? {
				ease: Number(firstProgress.ease),
				intervalDays: firstProgress.interval_days,
				repetitions: firstProgress.repetitions,
				dueAt: firstProgress.due_at,
				lastReviewedAt: firstProgress.last_reviewed_at
			}
		: null;
	return { status: 'ok', deck: deck.data, queue, nextDueAt, currentSrs };
}

export type ReviewResult = { ok: true } | { ok: false; status: 400 | 404 | 500; error: string };

/** Only card id and rating are read from the client; scheduling is computed here. */
export async function reviewCard(
	store: FlashcardStore,
	userId: string,
	deckId: string,
	cardIdRaw: unknown,
	ratingRaw: unknown,
	now: Date
): Promise<ReviewResult> {
	if (!isUuid(cardIdRaw)) return { ok: false, status: 400, error: 'Missing card.' };
	if (!isUuid(deckId)) return { ok: false, status: 404, error: 'Card not found.' };
	if (!isFlashcardRating(ratingRaw)) return { ok: false, status: 400, error: 'Invalid rating.' };

	const card = await store.getCard(cardIdRaw);
	if (card.error) return { ok: false, status: 500, error: 'Could not save your review.' };
	if (!card.data || card.data.deck_id !== deckId) {
		return { ok: false, status: 404, error: 'Card not found.' };
	}

	const existing = await store.getProgress(userId, cardIdRaw);
	if (existing.error) return { ok: false, status: 500, error: 'Could not save your review.' };

	const current: SrsState = existing.data
		? {
				ease: Number(existing.data.ease),
				intervalDays: existing.data.interval_days,
				repetitions: existing.data.repetitions,
				dueAt: existing.data.due_at,
				lastReviewedAt: existing.data.last_reviewed_at
			}
		: initialState(now);

	const next = schedule(current, ratingRaw, now);
	const err = await store.saveProgress(userId, cardIdRaw, next, existing.data !== null);
	if (err) {
		console.error('[flashcards] saveProgress failed:', err);
		return { ok: false, status: 500, error: 'Could not save your review.' };
	}
	return { ok: true };
}

import { describe, expect, test } from 'bun:test';
import type { SrsState } from '#lib/ielts/flashcards/types.ts';
import {
	buildQueue,
	loadDeckList,
	loadStudySession,
	reviewCard,
	type CardRow,
	type FlashcardStore,
	type ProgressRow
} from './flashcards';

const NOW = new Date('2026-12-28T00:00:00Z');

function store(overrides: Partial<FlashcardStore> = {}): FlashcardStore {
	return {
		async listDecks() {
			return {
				data: [
					{ id: 'd1', slug: 'academic', title: 'Academic', track: 'academic', description: '' },
					{ id: 'd2', slug: 'general', title: 'General', track: 'general', description: '' },
					{ id: 'd3', slug: 'shared', title: 'Shared', track: 'both', description: '' }
				],
				error: null
			};
		},
		async listCardRefs() {
			return {
				data: [
					{ id: 'c1', deck_id: 'd1' },
					{ id: 'c2', deck_id: 'd1' },
					{ id: 'c3', deck_id: 'd1' },
					{ id: 'c4', deck_id: 'd2' },
					{ id: 'c5', deck_id: 'd3' }
				],
				error: null
			};
		},
		async listProgress() {
			return {
				data: [
					{ card_id: 'c1', due_at: '2026-12-27T00:00:00Z' }, // overdue -> due
					{ card_id: 'c2', due_at: '2026-12-30T00:00:00Z' } // future -> not due
				],
				error: null
			};
		},
		async getDeck() {
			return { data: null, error: null };
		},
		async listDeckCards() {
			return { data: [], error: null };
		},
		async listDeckProgress() {
			return { data: [], error: null };
		},
		async getCard() {
			return { data: null, error: null };
		},
		async getProgress() {
			return { data: null, error: null };
		},
		async saveProgress() {
			return null;
		},
		...overrides
	};
}

describe('loadDeckList', () => {
	test('lists personal weakness decks before shared decks', async () => {
		const r = await loadDeckList(
			store({
				async listDecks() {
					return {
						data: [
							{ id: 'd3', slug: 'shared', title: 'Academic', track: 'both', description: '' },
							{
								id: 'd9',
								slug: 'weak-reading-u1',
								title: 'My Reading weaknesses',
								track: 'both',
								description: '',
								owner_user_id: 'u1',
								skill: 'reading'
							}
						],
						error: null
					};
				}
			}),
			'u1',
			NOW
		);
		expect(r.decks.map((d) => d.id)).toEqual(['d9', 'd3']);
		expect(r.decks[0].skill).toBe('reading');
	});

	test('counts never-reviewed cards and overdue cards as due', async () => {
		const r = await loadDeckList(store(), 'u1', NOW);
		const d1 = r.decks.find((d) => d.slug === 'academic')!;
		expect(d1.totalCards).toBe(3);
		expect(d1.dueCards).toBe(2); // c1 overdue + c3 new
		expect(d1.nextDueAt).toBe('2026-12-30T00:00:00Z');
	});

	test('card due exactly now counts as due', async () => {
		const r = await loadDeckList(
			store({
				async listProgress() {
					return { data: [{ card_id: 'c1', due_at: NOW.toISOString() }], error: null };
				}
			}),
			'u1',
			NOW
		);
		expect(r.decks.find((d) => d.slug === 'academic')!.dueCards).toBe(3);
	});

	test('track filter keeps matching and both decks', async () => {
		const r = await loadDeckList(store(), 'u1', NOW, 'general');
		expect(r.decks.map((d) => d.slug)).toEqual(['general', 'shared']);
	});

	test('no track filter returns all decks', async () => {
		const r = await loadDeckList(store(), 'u1', NOW);
		expect(r.decks).toHaveLength(3);
	});

	test('reports load error and empty decks', async () => {
		const r = await loadDeckList(
			store({
				async listDecks() {
					return { data: [], error: 'boom' };
				}
			}),
			'u1',
			NOW
		);
		expect(r.decks).toEqual([]);
		expect(r.loadError).toBe('Could not load flashcards.');
	});
});

function card(i: number): CardRow {
	return { id: `c${i}`, deck_id: 'd1', position: i, front: `f${i}`, back: `b${i}`, example: null };
}

describe('buildQueue', () => {
	test('caps at 20 cards with at most 10 new, overdue first by due_at', () => {
		const cards = Array.from({ length: 40 }, (_, i) => card(i));
		const overdue = cards.slice(0, 15).map((c, i) => ({
			card_id: c.id,
			due_at: new Date(NOW.getTime() - (i + 1) * 3_600_000).toISOString()
		}));
		const { queue } = buildQueue(cards, overdue, NOW);
		expect(queue).toHaveLength(20);
		expect(queue[0].id).toBe('c14'); // oldest due first
		expect(queue.slice(15).every((c) => c.position >= 15)).toBe(true);
		const newCount = queue.filter((c) => !overdue.some((o) => o.card_id === c.id)).length;
		expect(newCount).toBe(5);
	});

	test('limits new cards to 10 when nothing is overdue', () => {
		const cards = Array.from({ length: 30 }, (_, i) => card(i));
		expect(buildQueue(cards, [], NOW).queue).toHaveLength(10);
	});

	test('nothing due reports next due date', () => {
		const cards = [card(0), card(1)];
		const progress = [
			{ card_id: 'c0', due_at: '2026-12-31T00:00:00Z' },
			{ card_id: 'c1', due_at: '2026-12-30T00:00:00Z' }
		];
		const r = buildQueue(cards, progress, NOW);
		expect(r.queue).toEqual([]);
		expect(r.nextDueAt).toBe('2026-12-30T00:00:00Z');
	});
});

describe('vocabulary card fields', () => {
	test('study queue carries ipa, part of speech, usage note and source ref', async () => {
		const deckId = '11111111-1111-4111-8111-111111111111';
		const card: CardRow = {
			id: 'c1',
			deck_id: deckId,
			position: 0,
			front: 'mitigate',
			back: 'make less severe',
			example: 'Trees mitigate heat.',
			ipa: '/ˈmɪtɪɡeɪt/',
			part_of_speech: 'verb',
			usage_note: 'Often used with risk.',
			source_ref: 'Q14'
		};
		const r = await loadStudySession(
			store({
				async getDeck() {
					return {
						data: { id: deckId, slug: 's', title: 'T', track: 'both', description: '' },
						error: null
					};
				},
				async listDeckCards() {
					return { data: [card], error: null };
				}
			}),
			'u1',
			deckId,
			NOW
		);
		expect(r.status).toBe('ok');
		if (r.status === 'ok') expect(r.queue[0]).toMatchObject({ ipa: '/ˈmɪtɪɡeɪt/', source_ref: 'Q14' });
	});
});

describe('loadStudySession', () => {
	test('not_found when deck is missing', async () => {
		expect((await loadStudySession(store(), 'u1', '33333333-3333-4333-8333-333333333333', NOW)).status).toBe('not_found');
	});

	test('returns queue for an existing deck', async () => {
		const r = await loadStudySession(
			store({
				async getDeck() {
					return { data: { id: 'd1', slug: 's', title: 'T', track: 'both', description: '' }, error: null };
				},
				async listDeckCards() {
					return { data: [card(0), card(1)], error: null };
				}
			}),
			'u1',
			'11111111-1111-4111-8111-111111111111',
			NOW
		);
		expect(r.status === 'ok' && r.queue.length).toBe(2);
	});
});

const D = '11111111-1111-4111-8111-111111111111';
const C = '22222222-2222-4222-8222-222222222222';

describe('reviewCard', () => {
	function reviewStore(existing: ProgressRow | null) {
		const saved: { state?: SrsState; exists?: boolean } = {};
		const s = store({
			async getCard() {
				return { data: { id: 'c1', deck_id: '11111111-1111-4111-8111-111111111111' }, error: null };
			},
			async getProgress() {
				return { data: existing, error: null };
			},
			async saveProgress(_u, _c, state, exists) {
				saved.state = state;
				saved.exists = exists;
				return null;
			}
		});
		return { s, saved };
	}

	test('new card rated good is inserted with 1 day interval', async () => {
		const { s, saved } = reviewStore(null);
		const r = await reviewCard(s, 'u1', '11111111-1111-4111-8111-111111111111', '22222222-2222-4222-8222-222222222222', 'good', NOW);
		expect(r.ok).toBe(true);
		expect(saved.exists).toBe(false);
		expect(saved.state?.intervalDays).toBe(1);
		expect(saved.state?.repetitions).toBe(1);
	});

	test('existing progress is updated using stored state', async () => {
		const { s, saved } = reviewStore({
			card_id: '22222222-2222-4222-8222-222222222222',
			due_at: '2026-12-27T00:00:00Z',
			ease: 2.5,
			interval_days: 1,
			repetitions: 1,
			last_reviewed_at: '2026-12-26T00:00:00Z'
		});
		await reviewCard(s, 'u1', '11111111-1111-4111-8111-111111111111', '22222222-2222-4222-8222-222222222222', 'good', NOW);
		expect(saved.exists).toBe(true);
		expect(saved.state?.intervalDays).toBe(6);
	});

	test('rejects invalid rating and card from another deck', async () => {
		const { s } = reviewStore(null);
		expect(await reviewCard(s, 'u1', '11111111-1111-4111-8111-111111111111', '22222222-2222-4222-8222-222222222222', 'perfect', NOW)).toMatchObject({ status: 400 });
		expect(await reviewCard(s, 'u1', '44444444-4444-4444-8444-444444444444', '22222222-2222-4222-8222-222222222222', 'good', NOW)).toMatchObject({ status: 404 });
	});

	test('malformed ids are rejected without touching the store', async () => {
		const { s } = reviewStore(null);
		expect(await reviewCard(s, 'u1', D, 'not-a-uuid', 'good', NOW)).toMatchObject({ status: 400 });
		expect(await reviewCard(s, 'u1', 'bad', C, 'good', NOW)).toMatchObject({ status: 404 });
		expect((await loadStudySession(s, 'u1', 'bad', NOW)).status).toBe('not_found');
	});

	test('scheduling values come only from the rating (extra args do not exist)', () => {
		expect(reviewCard.length).toBe(6);
	});
});

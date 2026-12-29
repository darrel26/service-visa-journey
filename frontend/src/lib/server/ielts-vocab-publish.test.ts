import { describe, expect, test } from 'bun:test';
import type { VocabCardInput } from '#lib/ielts/flashcards/types.ts';
import {
	publishVocabCards,
	validateReviewVocab,
	type VocabCardRow,
	type VocabPublishStore
} from './ielts-vocab-publish';

const card = (term: string): VocabCardInput => ({
	term,
	partOfSpeech: 'verb',
	meaning: 'to make less severe',
	example: `We should ${term} the risk.`,
	ipa: '/ˈmɪtɪɡeɪt/',
	sourceRef: 'Q14'
});

function fakeStore(seed: { deck?: boolean; terms?: { front: string; position: number }[] } = {}) {
	const state = {
		deck: seed.deck ? { id: 'deck1' } : null,
		cards: [...(seed.terms ?? [])] as { front: string; position: number }[],
		inserted: [] as VocabCardRow[],
		created: 0
	};
	const store: VocabPublishStore = {
		async findPersonalDeck() {
			return { data: state.deck, error: null };
		},
		async createPersonalDeck() {
			state.created++;
			state.deck = { id: 'deck1' };
			return { data: state.deck, error: null };
		},
		async listDeckTerms() {
			return { data: state.cards, error: null };
		},
		async insertCards(rows: VocabCardRow[]) {
			state.inserted.push(...rows);
			state.cards.push(...rows.map((r) => ({ front: r.front, position: r.position })));
			return null;
		}
	};
	return { store, state };
}

const args = (cards: VocabCardInput[]) => ({
	userId: 'u1',
	submissionId: 's1',
	skill: 'reading' as const,
	cards
});

describe('publishVocabCards', () => {
	test('creates the personal deck and inserts cards with source and next position', async () => {
		const { store, state } = fakeStore();
		const r = await publishVocabCards(store, args([card('mitigate'), card('curb')]));
		expect(state.created).toBe(1);
		expect(r).toEqual({ deckId: 'deck1', inserted: 2, skipped: 0 });
		expect(state.inserted[0]).toMatchObject({
			deck_id: 'deck1',
			position: 0,
			front: 'mitigate',
			back: 'to make less severe',
			source_submission_id: 's1',
			source_ref: 'Q14'
		});
		expect(state.inserted[1].position).toBe(1);
	});

	test('appends after existing positions in an existing deck', async () => {
		const { store, state } = fakeStore({ deck: true, terms: [{ front: 'old', position: 4 }] });
		await publishVocabCards(store, args([card('mitigate')]));
		expect(state.created).toBe(0);
		expect(state.inserted[0].position).toBe(5);
	});

	test('re-publishing creates no duplicates', async () => {
		const { store, state } = fakeStore();
		await publishVocabCards(store, args([card('mitigate')]));
		const again = await publishVocabCards(store, args([card('Mitigate')]));
		expect(again).toMatchObject({ inserted: 0, skipped: 1 });
		expect(state.inserted).toHaveLength(1);
	});

	test('surfaces store errors', async () => {
		const { store } = fakeStore({ deck: true });
		store.insertCards = async () => 'boom';
		let message = '';
		try {
			await publishVocabCards(store, args([card('mitigate')]));
		} catch (e) {
			message = (e as Error).message;
		}
		expect(message).toContain('boom');
	});
});

describe('validateReviewVocab', () => {
	const review = (extra: object) => ({ submission_id: 's1', ...extra });

	test('reviews without vocab_cards are valid and produce no cards', () => {
		expect(validateReviewVocab(review({}))).toEqual({ ok: true, errors: [], cards: [] });
	});

	test('reports all card errors together', () => {
		const r = validateReviewVocab(
			review({ vocab_cards: [{ term: 'x' }, { term: 'mitigate', example: 'no match' }] })
		);
		expect(r.ok).toBe(false);
		expect(r.errors.length).toBeGreaterThan(2);
	});

	test('private key phrases are scanned in card text', () => {
		const good = {
			term: 'mitigate',
			part_of_speech: 'verb',
			meaning: 'to make something less severe',
			example: 'We should mitigate the risk.'
		};
		expect(validateReviewVocab(review({ vocab_cards: [good] })).ok).toBe(true);
		const leaked = validateReviewVocab(review({ vocab_cards: [good] }), [
			'to make something less severe'
		]);
		expect(leaked.ok).toBe(false);
	});
});

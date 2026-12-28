import { describe, expect, test } from 'bun:test';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { validateFlashcardDeck } from '../../src/lib/ielts/flashcards/validation';
import { publishDeck, type FlashcardPublishDb } from './publish-flashcards';

/** In-memory fake honouring onConflict keys, so double publish can be checked. */
function fakeDb() {
	const decks = new Map<string, { id: string; [k: string]: unknown }>();
	const cards = new Map<string, Record<string, unknown>>();
	let n = 0;
	const db: FlashcardPublishDb = {
		from(table: string) {
			return {
				upsert(rows: Record<string, unknown> | Record<string, unknown>[]) {
					const list = Array.isArray(rows) ? rows : [rows];
					if (table === 'ielts_flashcard_decks') {
						const row = list[0];
						const existing = decks.get(row.slug as string);
						const saved = { ...row, id: existing?.id ?? `deck-${++n}` };
						decks.set(row.slug as string, saved);
						return {
							select: () => ({ single: async () => ({ data: { id: saved.id }, error: null }) }),
							then: (r: (v: { error: null }) => unknown) => r({ error: null })
						} as never;
					}
					for (const row of list) cards.set(`${row.deck_id}:${row.position}`, row);
					return {
						select: () => ({ single: async () => ({ data: null, error: null }) }),
						then: (r: (v: { error: null }) => unknown) => r({ error: null })
					} as never;
				}
			};
		}
	};
	return { db, decks, cards };
}

const deck = {
	slug: 'demo',
	title: 'Demo',
	track: 'both' as const,
	description: '',
	cards: [
		{ position: 0, front: 'a', back: 'b' },
		{ position: 1, front: 'c', back: 'd', example: 'e' }
	]
};

describe('publishDeck', () => {
	test('publishing twice creates no duplicates', async () => {
		const { db, decks, cards } = fakeDb();
		const first = await publishDeck(db, deck);
		const second = await publishDeck(db, { ...deck, title: 'Demo v2' });
		expect(first.deckId).toBe(second.deckId);
		expect(decks.size).toBe(1);
		expect(cards.size).toBe(2);
		expect(decks.get('demo')!.title).toBe('Demo v2');
	});

	test('maps missing example to null', async () => {
		const { db, cards } = fakeDb();
		const { deckId } = await publishDeck(db, deck);
		expect(cards.get(`${deckId}:0`)!.example).toBeNull();
	});
});

describe('starter decks', () => {
	const dir = fileURLToPath(new URL('./flashcard-decks', import.meta.url));
	const files = readdirSync(dir).filter((f) => f.endsWith('.json'));

	test('three starter decks exist', () => {
		expect(files.length).toBe(3);
	});

	for (const f of files) {
		test(`${f} is valid`, () => {
			const r = validateFlashcardDeck(JSON.parse(readFileSync(join(dir, f), 'utf8')));
			expect(r.errors).toEqual([]);
			expect(r.ok).toBe(true);
		});
	}
});

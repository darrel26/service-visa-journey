import { describe, expect, test } from 'bun:test';
import { isFlashcardRating, validateFlashcardDeck } from './validation';

const good = () => ({
	slug: 'academic-word-list',
	title: 'Academic words',
	track: 'academic',
	description: 'Core academic vocabulary',
	cards: [
		{ position: 0, front: 'mitigate', back: 'make less severe', example: 'Trees mitigate heat.' },
		{ position: 1, front: 'robust', back: 'strong and reliable' }
	]
});

describe('validateFlashcardDeck', () => {
	test('accepts a valid deck', () => {
		const r = validateFlashcardDeck(good());
		expect(r.ok).toBe(true);
		expect(r.deck?.cards).toHaveLength(2);
	});

	test('rejects empty front/back', () => {
		const d = good();
		d.cards[0].front = '  ';
		d.cards[1].back = '';
		const r = validateFlashcardDeck(d);
		expect(r.ok).toBe(false);
		expect(r.errors.join()).toContain('cards[0].front');
		expect(r.errors.join()).toContain('cards[1].back');
	});

	test('rejects oversize text', () => {
		const d = good();
		d.cards[0].front = 'x'.repeat(501);
		expect(validateFlashcardDeck(d).ok).toBe(false);
	});

	test('rejects duplicate positions', () => {
		const d = good();
		d.cards[1].position = 0;
		expect(validateFlashcardDeck(d).errors.join()).toContain('duplicated');
	});

	test('rejects bad track, slug, empty cards and raw HTML', () => {
		expect(validateFlashcardDeck({ ...good(), track: 'speaking' }).ok).toBe(false);
		expect(validateFlashcardDeck({ ...good(), slug: 'Bad Slug' }).ok).toBe(false);
		expect(validateFlashcardDeck({ ...good(), cards: [] }).ok).toBe(false);
		const d = good();
		d.cards[0].back = '<script>x</script>';
		expect(validateFlashcardDeck(d).ok).toBe(false);
		expect(validateFlashcardDeck(null).ok).toBe(false);
	});
});

describe('isFlashcardRating', () => {
	test('accepts only the four ratings', () => {
		for (const r of ['again', 'hard', 'good', 'easy']) expect(isFlashcardRating(r)).toBe(true);
		expect(isFlashcardRating('perfect')).toBe(false);
		expect(isFlashcardRating(4)).toBe(false);
	});
});

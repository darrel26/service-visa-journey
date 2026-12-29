import { describe, expect, test } from 'bun:test';
import { highlightTerm, validateVocabCards } from './vocab';

const card = () => ({
	term: 'mitigate',
	part_of_speech: 'verb',
	meaning: 'to make something less severe',
	example: 'Trees can mitigate the heat in cities.',
	ipa: '/ˈmɪtɪɡeɪt/',
	usage_note: 'Often used with risk, impact or effects.',
	source_ref: 'Q14'
});

describe('validateVocabCards', () => {
	test('accepts a valid card and maps to camelCase', () => {
		const r = validateVocabCards([card()]);
		expect(r.ok).toBe(true);
		expect(r.cards[0]).toMatchObject({ term: 'mitigate', partOfSpeech: 'verb', sourceRef: 'Q14' });
	});

	test('optional fields can be omitted', () => {
		const { ipa: _i, usage_note: _u, source_ref: _s, ...min } = card();
		expect(validateVocabCards([min]).ok).toBe(true);
	});

	test('rejects empty term, meaning and example', () => {
		const r = validateVocabCards([{ ...card(), term: ' ', meaning: '', example: undefined }]);
		expect(r.ok).toBe(false);
		const e = r.errors.join();
		expect(e).toContain('term');
		expect(e).toContain('meaning');
		expect(e).toContain('example');
	});

	test('rejects an example that lacks the term', () => {
		const r = validateVocabCards([{ ...card(), example: 'Cities are hot.' }]);
		expect(r.errors.join()).toContain('must contain the term');
	});

	test('accepts an inflected term in the example', () => {
		expect(
			validateVocabCards([{ ...card(), example: 'The scheme mitigated flood damage.' }]).ok
		).toBe(true);
	});

	test('rejects malformed IPA', () => {
		expect(validateVocabCards([{ ...card(), ipa: 'mitigate' }]).ok).toBe(false);
	});

	test('rejects HTML and angle-bracket placeholders', () => {
		expect(validateVocabCards([{ ...card(), meaning: '<b>less</b>' }]).ok).toBe(false);
		expect(validateVocabCards([{ ...card(), usage_note: 'use with <noun>' }]).ok).toBe(false);
	});

	test('rejects more than 8 cards', () => {
		const many = Array.from({ length: 9 }, (_, i) => ({
			...card(),
			term: `mitigate${i}`,
			example: `We mitigate${i} it.`
		}));
		expect(validateVocabCards(many).errors.join()).toContain('at most 8');
	});

	test('rejects duplicate terms', () => {
		expect(validateVocabCards([card(), card()]).errors.join()).toContain('duplicated');
	});

	test('rejects non-array input', () => {
		expect(validateVocabCards({}).ok).toBe(false);
	});

	test('rejects a >=16-char private key copy', () => {
		const r = validateVocabCards([card()], {
			forbiddenSources: ['to make something less severe']
		});
		expect(r.errors.join()).toContain('private answer-key');
	});

	test('ignores short forbidden strings', () => {
		expect(validateVocabCards([card()], { forbiddenSources: ['verb'] }).ok).toBe(true);
	});
});

describe('highlightTerm', () => {
	test('flags the term as a plain-text segment', () => {
		expect(highlightTerm('Trees can mitigate the heat.', 'mitigate')).toEqual([
			{ text: 'Trees can ', match: false },
			{ text: 'mitigate', match: true },
			{ text: ' the heat.', match: false }
		]);
	});

	test('matches inflections and multi-word terms', () => {
		const segs = highlightTerm('He was playing a key role.', 'play a key role');
		expect(segs.find((s) => s.match)?.text).toBe('playing a key role');
	});

	test('returns the whole text when there is no match', () => {
		expect(highlightTerm('Nothing here.', 'mitigate')).toEqual([
			{ text: 'Nothing here.', match: false }
		]);
	});

	test('never emits HTML', () => {
		const segs = highlightTerm('a <b> mitigate', 'mitigate');
		expect(segs.every((s) => !s.text.includes('<mark'))).toBe(true);
	});
});

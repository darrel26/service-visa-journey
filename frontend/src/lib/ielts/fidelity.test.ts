import { describe, expect, test } from 'bun:test';
import { checkFidelity, shingles, type StyleProfile } from './fidelity';
import type { IeltsExamPayload } from './types';

const words = (n: number, w = 'alpha') => Array.from({ length: n }, (_, i) => `${w}${i}`).join(' ');
const q = (id: number, kind = 'short_answer' as const) => ({ id: `q${id}`, number: id, kind, prompt: `Question ${id} about topic${id}` });

function readingPayload(wordsPerPassage = 800, perPassage = [13, 13, 14]): IeltsExamPayload {
	let n = 0;
	return {
		kind: 'reading',
		instructions: 'Read the passages and answer all questions.',
		passages: perPassage.map((count, i) => ({
			id: `p${i + 1}`,
			label: `Passage ${i + 1}`,
			title: `Title ${i + 1}`,
			paragraphs: [words(wordsPerPassage, `p${i}w`)],
			questions: Array.from({ length: count }, () => q(++n))
		}))
	};
}

const profile: StyleProfile = {
	skill: 'reading',
	track: 'academic',
	built_on: '2026-01-01',
	queries: ['q'],
	sources: [{ url: 'https://example.org', retrieved: '2026-01-01' }],
	structure: {
		total_questions: { min: 40, max: 40 },
		text_count: { min: 3, max: 3 },
		words_per_text: { min: 700, max: 900 },
		questions_per_text: { min: 12, max: 14 },
		question_kinds: { short_answer: { min: 10, max: 40 }, matching: { min: 0, max: 8 } },
		instruction_phrases: ['answer all questions']
	}
};
const bundle = (payload: IeltsExamPayload) => ({ skill: 'reading', track: 'academic', payload });

describe('checkFidelity', () => {
	test('a conforming bundle passes', () => {
		const r = checkFidelity(bundle(readingPayload()), profile);
		expect(r.errors).toEqual([]);
		expect(r.ok).toBe(true);
	});

	test('wrong question counts and short passages fail', () => {
		const r = checkFidelity(bundle(readingPayload(500, [10, 10, 10])), profile);
		expect(r.ok).toBe(false);
		expect(r.errors.some((e) => e.includes('total questions'))).toBe(true);
		expect(r.errors.some((e) => e.includes('words outside'))).toBe(true);
	});

	test('total text length outside the range fails', () => {
		const r = checkFidelity(bundle(readingPayload(800)), { ...profile, structure: { ...profile.structure, total_words: { min: 2150, max: 2375 } } });
		expect(r.errors.some((e) => e.includes('total text length 2400'))).toBe(true);
	});

	test('question kind outside its range fails', () => {
		const payload = readingPayload();
		if (payload.kind === 'reading') payload.passages[0].questions[0] = { ...q(1), kind: 'matching' };
		const r = checkFidelity(bundle(payload), { ...profile, structure: { ...profile.structure, question_kinds: { matching: { min: 2, max: 8 } } } });
		expect(r.errors.some((e) => e.includes('matching'))).toBe(true);
	});

	test('missing instruction phrase is only a warning', () => {
		const r = checkFidelity(bundle(readingPayload()), { ...profile, structure: { ...profile.structure, instruction_phrases: ['no such phrase'] } });
		expect(r.ok).toBe(true);
		expect(r.warnings.length).toBe(1);
	});
});

describe('copy guard', () => {
	const source = 'the quick brown fox jumps over the lazy dog while the farmer watches carefully from the hill';
	test('a copied sentence fails', () => {
		const payload = readingPayload();
		if (payload.kind === 'reading') payload.passages[0].paragraphs.push('Intro. ' + source + ' end.');
		const r = checkFidelity(bundle(payload), profile, [source]);
		expect(r.ok).toBe(false);
		expect(r.errors.some((e) => e.includes('shared with cached sources'))).toBe(true);
	});
	test('original text passes', () => {
		const r = checkFidelity(bundle(readingPayload()), profile, [source]);
		expect(r.overlap.sharedShingles).toBe(0);
	});
	test('instruction wording is not compared', () => {
		const payload = readingPayload();
		if (payload.kind === 'reading') payload.passages[0].questions[0].instruction = source;
		const r = checkFidelity(bundle(payload), profile, [source]);
		expect(r.overlap.sharedShingles).toBe(0);
	});
	test('shingles ignore case and punctuation', () => {
		expect(shingles('Alpha, beta! gamma delta epsilon zeta eta theta').has('alpha beta gamma delta epsilon zeta eta theta')).toBe(true);
	});
});

describe('writing profile', () => {
	const wprofile: StyleProfile = {
		skill: 'writing', track: 'general', built_on: '2026-01-01', queries: [], sources: [],
		structure: { writing: { task1_min_words: 150, task2_min_words: 250, task1_bullet_points: 3 } }
	};
	const task = (id: 'task1' | 'task2', minWords: number, extra = {}) => ({
		id, title: id, recommendedMinutes: 20, minWords, weightNote: '', prompt: 'Write.', antiTemplateReminder: 'x', ...extra
	});
	test('passes with 3 bullets and minimums', () => {
		const r = checkFidelity({ skill: 'writing', track: 'general', payload: { kind: 'writing', instructions: '', tasks: [task('task1', 150, { bulletPoints: ['a', 'b', 'c'] }), task('task2', 250)] } }, wprofile);
		expect(r.ok).toBe(true);
	});
	test('fails with wrong bullets and low minimum', () => {
		const r = checkFidelity({ skill: 'writing', track: 'general', payload: { kind: 'writing', instructions: '', tasks: [task('task1', 100, { bulletPoints: ['a'] }), task('task2', 250)] } }, wprofile);
		expect(r.ok).toBe(false);
		expect(r.errors.length).toBe(2);
	});
	test('validates structureSuggestion theme and steps when provided', () => {
		const validSteps = [
			{ label: 'Salutation', detail: 'Dear Mr Patel,' },
			{ label: 'Opening', detail: 'State why you are writing.' },
			{ label: 'Body paragraphs', detail: 'One paragraph per bullet.' }
		];
		const okRes = checkFidelity(
			{
				skill: 'writing',
				track: 'general',
				payload: {
					kind: 'writing',
					instructions: '',
					tasks: [
						task('task1', 150, {
							bulletPoints: ['a', 'b', 'c'],
							structureSuggestion: { theme: 'letter_semi_formal', steps: validSteps }
						}),
						task('task2', 250, {
							structureSuggestion: { theme: 'essay_opinion', steps: validSteps }
						})
					]
				}
			},
			wprofile
		);
		expect(okRes.ok).toBe(true);
		expect(okRes.warnings).toEqual([]);

		const badRes = checkFidelity(
			{
				skill: 'writing',
				track: 'general',
				payload: {
					kind: 'writing',
					instructions: '',
					tasks: [
						task('task1', 150, {
							bulletPoints: ['a', 'b', 'c'],
							structureSuggestion: { theme: 'academic_data', steps: [] }
						}),
						task('task2', 250)
					]
				}
			},
			wprofile
		);
		expect(badRes.ok).toBe(false);
		expect(badRes.errors.some((e) => e.includes('task1.structureSuggestion.theme'))).toBe(true);
		expect(badRes.errors.some((e) => e.includes('task1.structureSuggestion.steps'))).toBe(true);
	});
});

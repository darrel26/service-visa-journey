import { describe, expect, test } from 'bun:test';
import { formatDifficulty, parseTargetBand, validateDifficulty, validatePublishExamBundle } from './validation';

const baseBundle = () => ({
	slug: 'a-valid-slug',
	topic_fingerprint: 'valid-fingerprint',
	title: 'A title',
	skill: 'reading',
	track: 'academic',
	duration_minutes: 60,
	difficulty: { min: 6.0, max: 7.0 },
	rubric_notes: { difficulty_rationale: 'Long analytical passages with close distractors.' },
	payload: { kind: 'reading', instructions: '', passages: [{ id: 'p1' }] },
	answer_key: { answers: {} }
});

describe('validateDifficulty', () => {
	test('accepts a valid range', () => {
		expect(validateDifficulty({ min: 5.5, max: 6.5 })).toBeNull();
		expect(validateDifficulty({ min: 4.0, max: 9.0 })).toBeNull();
		expect(validateDifficulty({ min: 6.0, max: 6.0 })).toBeNull();
	});
	test('rejects missing or non-object', () => {
		expect(validateDifficulty(undefined)).toContain('difficulty');
		expect(validateDifficulty('5.5-6.5')).toContain('difficulty');
	});
	test('rejects reversed range', () => {
		expect(validateDifficulty({ min: 7.0, max: 5.5 })).toContain('min must not be greater');
	});
	test('rejects off-step values', () => {
		expect(validateDifficulty({ min: 6.2, max: 7.0 })).toContain('0.5 steps');
	});
	test('rejects out-of-bounds values and non-numbers', () => {
		expect(validateDifficulty({ min: 3.5, max: 6.0 })).toContain('between');
		expect(validateDifficulty({ min: 5.0, max: 9.5 })).toContain('between');
		expect(validateDifficulty({ min: '5', max: 6 })).toContain('must be a number');
	});
});

describe('validatePublishExamBundle difficulty', () => {
	test('passes with a valid tag', () => {
		expect(validatePublishExamBundle(baseBundle()).ok).toBe(true);
	});
	test('fails naming the difficulty field when missing', () => {
		const b: Record<string, unknown> = baseBundle();
		delete b.difficulty;
		const r = validatePublishExamBundle(b);
		expect(r.ok).toBe(false);
		expect(r.errors.some((e) => e.includes('difficulty'))).toBe(true);
	});
	test('fails when the rationale is missing', () => {
		const b: Record<string, unknown> = baseBundle();
		b.rubric_notes = {};
		const r = validatePublishExamBundle(b);
		expect(r.ok).toBe(false);
		expect(r.errors.some((e) => e.includes('difficulty_rationale'))).toBe(true);
	});
	test('fails for a reversed range', () => {
		const r = validatePublishExamBundle({ ...baseBundle(), difficulty: { min: 7.0, max: 5.5 } });
		expect(r.ok).toBe(false);
	});
});

describe('parseTargetBand', () => {
	test('accepts valid targets', () => {
		expect(parseTargetBand('6.5')).toEqual({ band: 6.5 });
		expect(parseTargetBand(7)).toEqual({ band: 7 });
	});
	test('rejects blank, off-step and out-of-range', () => {
		for (const bad of ['', '  ', 'abc', '6.3', '3.5', '9.5']) {
			expect('error' in parseTargetBand(bad)).toBe(true);
		}
	});
});

describe('formatDifficulty', () => {
	test('formats a range, single band, or null', () => {
		expect(formatDifficulty(5.5, 6.5)).toBe('Band 5.5-6.5');
		expect(formatDifficulty(6, 6)).toBe('Band 6.0');
		expect(formatDifficulty(undefined, null)).toBeNull();
	});
});

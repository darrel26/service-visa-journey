import { describe, expect, test } from 'bun:test';
import { computeSkillTrends, groupMistakes, recommendNextExam } from './trends';
import type { AttemptRow } from './prediction';
import type { IeltsExamRow, ReviewItemFeedback } from './types';

function makeExam(overrides: Partial<IeltsExamRow>): IeltsExamRow {
	return {
		id: 'ex-1',
		slug: 'exam-1',
		topic_fingerprint: 'fp-1',
		title: 'Exam 1',
		summary: '',
		skill: 'reading',
		track: 'academic',
		exam_year_tag: '2026-2027',
		duration_minutes: 60,
		question_count: 40,
		difficulty_min: 6.0,
		difficulty_max: 7.0,
		payload: { kind: 'reading', instructions: '', passages: [] },
		is_published: true,
		created_at: '2026-12-01T00:00:00Z',
		...overrides
	};
}

describe('computeSkillTrends', () => {
	test('computes ordered band trajectory and delta per skill', () => {
		const attempts: AttemptRow[] = [
			{ skill: 'reading', track: 'academic', overall_band: 6.5, reviewed_at: '2026-12-10T00:00:00Z', difficulty_min: 6, difficulty_max: 7 },
			{ skill: 'reading', track: 'academic', overall_band: 6.0, reviewed_at: '2026-12-01T00:00:00Z', difficulty_min: 5.5, difficulty_max: 6.5 },
			{ skill: 'writing', track: 'academic', overall_band: 5.5, reviewed_at: '2026-12-05T00:00:00Z', difficulty_min: 6, difficulty_max: 7 }
		];
		const trends = computeSkillTrends(attempts);
		expect(trends.reading?.bands).toEqual([6.0, 6.5]);
		expect(trends.reading?.delta).toBe(0.5);
		expect(trends.writing?.latestBand).toBe(5.5);
		expect(trends.writing?.delta).toBeNull();
		expect(trends.listening).toBeNull();
	});
});

describe('groupMistakes', () => {
	test('groups missed items by questionKind and sorts top errorCause', () => {
		const items: ReviewItemFeedback[] = [
			{ questionId: 'q1', questionKind: 'true_false_ng', errorCause: 'false_vs_ng', userAnswer: 'FALSE', expectedAnswer: 'NOT GIVEN', isCorrect: false, note: '' },
			{ questionId: 'q2', questionKind: 'true_false_ng', errorCause: 'false_vs_ng', userAnswer: 'FALSE', expectedAnswer: 'NOT GIVEN', isCorrect: false, note: '' },
			{ questionId: 'q3', questionKind: 'completion', errorCause: 'spelling', userAnswer: 'enviroment', expectedAnswer: 'environment', isCorrect: false, note: '' },
			{ questionId: 'q4', questionKind: 'completion', userAnswer: 'water', expectedAnswer: 'water', isCorrect: true, note: '' }
		];
		const groups = groupMistakes(items);
		expect(groups).toHaveLength(2);
		expect(groups[0].questionKind).toBe('true_false_ng');
		expect(groups[0].missedCount).toBe(2);
		expect(groups[0].topCauses[0]).toEqual({ cause: 'false_vs_ng', count: 2 });
		expect(groups[1].questionKind).toBe('completion');
		expect(groups[1].missedCount).toBe(1);
	});
});

describe('recommendNextExam', () => {
	test('recommends an untaken exam for the weakest skill near current band + 0.5', () => {
		const exams = [
			makeExam({ id: 'r1', skill: 'reading', difficulty_min: 6.5, difficulty_max: 7.5 }),
			makeExam({ id: 'w1', skill: 'writing', difficulty_min: 5.5, difficulty_max: 6.5 }),
			makeExam({ id: 'w2', skill: 'writing', difficulty_min: 7.5, difficulty_max: 8.5 })
		];
		const attempts: AttemptRow[] = [
			{ skill: 'reading', track: 'academic', overall_band: 7.0, reviewed_at: '2026-12-10T00:00:00Z', difficulty_min: 6, difficulty_max: 7 },
			{ skill: 'writing', track: 'academic', overall_band: 5.5, reviewed_at: '2026-12-11T00:00:00Z', difficulty_min: 6, difficulty_max: 7 }
		];
		const rec = recommendNextExam({ exams, takenExamIds: new Set(), attempts, targetBand: 7.0 });
		expect(rec?.focusSkill).toBe('writing');
		expect(rec?.exam.id).toBe('w1');
	});
});

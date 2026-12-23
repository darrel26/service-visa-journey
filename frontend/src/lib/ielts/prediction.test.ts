import { describe, expect, test } from 'bun:test';
import { computePrediction, type AttemptRow } from './prediction';

let n = 0;
const at = (skill: AttemptRow['skill'], band: number, over: Partial<AttemptRow> = {}): AttemptRow => ({
	skill,
	track: 'academic',
	overall_band: band,
	reviewed_at: new Date(2026, 0, 1, 0, 0, ++n).toISOString(),
	difficulty_min: 5.5,
	difficulty_max: 6.5,
	...over
});

describe('per-skill estimates', () => {
	test('no attempts: none, no overall', () => {
		const p = computePrediction({ attempts: [], track: 'academic' });
		expect(p.skills.reading.state).toBe('none');
		expect(p.skills.reading.estimate).toBeNull();
		expect(p.overall).toBeNull();
		expect(p.reviewedSkills).toBe(0);
		expect(p.totalSkills).toBe(3);
	});

	test('one attempt: provisional with range +/-1.0', () => {
		const p = computePrediction({ attempts: [at('reading', 6.0)], track: 'academic' });
		const r = p.skills.reading;
		expect(r.state).toBe('provisional');
		expect(r.estimate).toBe(6.0);
		expect([r.low, r.high]).toEqual([5.0, 7.0]);
		expect(r.caveat).toBeNull();
	});

	test('three attempts: established, range no wider than provisional', () => {
		const one = computePrediction({ attempts: [at('reading', 6.0)], track: 'academic' }).skills.reading;
		const three = computePrediction({
			attempts: [at('reading', 6.0), at('reading', 6.0), at('reading', 6.0)],
			track: 'academic'
		}).skills.reading;
		expect(three.state).toBe('established');
		expect([three.low, three.high]).toEqual([5.5, 6.5]);
		expect((three.high as number) - (three.low as number)).toBeLessThanOrEqual((one.high as number) - (one.low as number));
	});

	test('recent attempts weigh more', () => {
		const p = computePrediction({
			attempts: [at('writing', 5.0), at('writing', 5.0), at('writing', 7.0)],
			track: 'academic'
		});
		expect(p.skills.writing.estimate).toBe(6.0);
	});

	test('only the 5 most recent attempts count', () => {
		const rows = Array.from({ length: 7 }, () => at('listening', 6.0));
		expect(computePrediction({ attempts: rows, track: 'academic' }).skills.listening.attempts).toBe(5);
	});

	test('result above the exam range widens the range and warns of overstatement', () => {
		const inRange = computePrediction({ attempts: [at('reading', 6.0)], track: 'academic' }).skills.reading;
		const far = computePrediction({
			attempts: [at('reading', 7.5, { difficulty_min: 5.0, difficulty_max: 6.0 })],
			track: 'academic'
		}).skills.reading;
		expect((far.high as number) - (far.low as number)).toBeGreaterThan((inRange.high as number) - (inRange.low as number));
		expect(far.caveat).toContain('overstate');
	});

	test('result below the exam range warns of understatement', () => {
		const far = computePrediction({
			attempts: [at('reading', 4.5, { difficulty_min: 6.0, difficulty_max: 7.0 })],
			track: 'academic'
		}).skills.reading;
		expect(far.caveat).toContain('understate');
	});

	test('range is clamped to 0-9', () => {
		const r = computePrediction({ attempts: [at('reading', 8.5)], track: 'academic' }).skills.reading;
		expect(r.high).toBe(9);
	});
});

describe('pending review and placement', () => {
	test('submitted attempt with no review is none but pending', () => {
		const p = computePrediction({
			attempts: [],
			pending: [{ skill: 'listening', track: 'academic', stage: 'submitted' }],
			track: 'academic'
		});
		expect(p.skills.listening.state).toBe('none');
		expect(p.skills.listening.pendingReview).toBe(true);
		expect(p.skills.reading.pendingReview).toBe(false);
	});

	test('a draft is not pending review', () => {
		const p = computePrediction({
			attempts: [],
			pending: [{ skill: 'listening', track: 'academic', stage: 'draft' }],
			track: 'academic'
		});
		expect(p.skills.listening.pendingReview).toBe(false);
	});

	test('any exam counts toward placement', () => {
		const p = computePrediction({ attempts: [at('writing', 6.5, { difficulty_min: 4.5, difficulty_max: 5.5 })], track: 'academic' });
		expect(p.reviewedSkills).toBe(1);
	});
});

describe('tracks', () => {
	const rows = [
		at('reading', 7.0),
		at('writing', 7.0),
		at('listening', 7.0)
	];
	test('switching track resets Reading and Writing but keeps Listening', () => {
		const p = computePrediction({ attempts: rows, track: 'general' });
		expect(p.skills.reading.state).toBe('none');
		expect(p.skills.writing.state).toBe('none');
		expect(p.skills.listening.state).toBe('provisional');
		expect(p.overall).toBeNull();
	});
	test('same track keeps everything', () => {
		const p = computePrediction({ attempts: rows, track: 'academic' });
		expect(p.skills.reading.state).toBe('provisional');
	});
});

describe('overall band and target', () => {
	const three = [at('reading', 6.0), at('writing', 6.0), at('listening', 6.0)];
	test('three skills, Speaking missing: provisional overall', () => {
		const p = computePrediction({ attempts: three, track: 'academic' });
		expect(p.overall?.band).toBe(6.0);
		expect(p.overall?.provisional).toBe(true);
		expect(p.speaking).toBe('coming_soon');
	});
	test('a missing skill hides the overall band', () => {
		const p = computePrediction({ attempts: three.slice(0, 2), track: 'academic' });
		expect(p.overall).toBeNull();
	});
	test('overall is the mean rounded to 0.5', () => {
		const p = computePrediction({ attempts: [at('reading', 6.5), at('writing', 6.0), at('listening', 6.5)], track: 'academic' });
		expect(p.overall?.band).toBe(6.5);
	});
	test('gap with a target above prediction', () => {
		const p = computePrediction({ attempts: three, track: 'academic', target: 7.0 });
		expect(p.gap).toBe(1.0);
	});
	test('gap is negative when ahead of target', () => {
		const p = computePrediction({ attempts: three, track: 'academic', target: 5.5 });
		expect(p.gap).toBe(-0.5);
	});
	test('no target: no gap', () => {
		const p = computePrediction({ attempts: three, track: 'academic' });
		expect(p.gap).toBeNull();
		expect(p.target).toBeNull();
	});
	test('target without overall: no gap', () => {
		const p = computePrediction({ attempts: [], track: 'academic', target: 7.0 });
		expect(p.gap).toBeNull();
	});
});

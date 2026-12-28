import { describe, expect, test } from 'bun:test';
import { initialState, schedule, EASE_MIN, EASE_MAX, INTERVAL_MAX_DAYS } from './srs';

const NOW = new Date('2026-12-28T00:00:00Z');
const DAY = 86_400_000;

describe('schedule', () => {
	test('new card rated good: repetitions 1, interval 1 day, due in one day', () => {
		const s = schedule(initialState(NOW), 'good', NOW);
		expect(s.repetitions).toBe(1);
		expect(s.intervalDays).toBe(1);
		expect(s.dueAt).toBe(new Date(NOW.getTime() + DAY).toISOString());
		expect(s.lastReviewedAt).toBe(NOW.toISOString());
		expect(s.ease).toBe(2.5);
	});

	test('second good review gives 6 days, then grows by ease', () => {
		const a = schedule(initialState(NOW), 'good', NOW);
		const b = schedule(a, 'good', NOW);
		expect(b.intervalDays).toBe(6);
		const c = schedule(b, 'good', NOW);
		expect(c.intervalDays).toBe(15);
		expect(c.repetitions).toBe(3);
	});

	test('again resets repetitions and interval, lowers ease, due now', () => {
		const a = schedule(schedule(initialState(NOW), 'good', NOW), 'good', NOW);
		const s = schedule(a, 'again', NOW);
		expect(s.repetitions).toBe(0);
		expect(s.intervalDays).toBe(0);
		expect(s.ease).toBeLessThan(a.ease);
		expect(s.dueAt).toBe(NOW.toISOString());
	});

	test('hard lowers ease, easy raises it, good keeps it', () => {
		const base = initialState(NOW);
		expect(schedule(base, 'hard', NOW).ease).toBeLessThan(base.ease);
		expect(schedule(base, 'easy', NOW).ease).toBeGreaterThan(base.ease);
		expect(schedule(base, 'good', NOW).ease).toBe(base.ease);
	});

	test('easy yields a longer interval than good once past the first reviews', () => {
		let g = initialState(NOW);
		let e = initialState(NOW);
		for (let i = 0; i < 3; i++) {
			g = schedule(g, 'good', NOW);
			e = schedule(e, 'easy', NOW);
		}
		expect(e.intervalDays).toBeGreaterThan(g.intervalDays);
	});

	test('ease never drops below 1.3 or exceeds 3.0', () => {
		let s = initialState(NOW);
		for (let i = 0; i < 20; i++) s = schedule(s, 'again', NOW);
		expect(s.ease).toBe(EASE_MIN);
		for (let i = 0; i < 40; i++) s = schedule(s, 'easy', NOW);
		expect(s.ease).toBe(EASE_MAX);
	});

	test('interval is capped', () => {
		let s = initialState(NOW);
		for (let i = 0; i < 40; i++) s = schedule(s, 'easy', NOW);
		expect(s.intervalDays).toBe(INTERVAL_MAX_DAYS);
	});

	test('does not mutate input state', () => {
		const base = initialState(NOW);
		const copy = { ...base };
		schedule(base, 'good', NOW);
		expect(base).toEqual(copy);
	});
});

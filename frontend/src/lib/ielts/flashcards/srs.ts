import type { FlashcardRating, SrsState } from './types';

export const EASE_MIN = 1.3;
export const EASE_MAX = 3.0;
export const EASE_DEFAULT = 2.5;
export const INTERVAL_MAX_DAYS = 3650;

const DAY_MS = 86_400_000;
const EASE_DELTA: Record<FlashcardRating, number> = {
	again: -0.2,
	hard: -0.14,
	good: 0,
	easy: 0.1
};
const EASY_BONUS = 1.3;

function round2(n: number): number {
	return Math.round(n * 100) / 100;
}

function clamp(n: number, lo: number, hi: number): number {
	return Math.min(hi, Math.max(lo, n));
}

/** State for a card the user has never reviewed (due immediately). */
export function initialState(now: Date): SrsState {
	return {
		ease: EASE_DEFAULT,
		intervalDays: 0,
		repetitions: 0,
		dueAt: now.toISOString(),
		lastReviewedAt: null
	};
}

/** Pure SM-2 step. Returns a new state; never mutates `state`. */
export function schedule(state: SrsState, rating: FlashcardRating, now: Date): SrsState {
	const ease = round2(clamp(state.ease + EASE_DELTA[rating], EASE_MIN, EASE_MAX));

	if (rating === 'again') {
		return {
			ease,
			intervalDays: 0,
			repetitions: 0,
			dueAt: now.toISOString(),
			lastReviewedAt: now.toISOString()
		};
	}

	const repetitions = state.repetitions + 1;
	let interval: number;
	if (repetitions === 1) interval = 1;
	else if (repetitions === 2) interval = 6;
	else interval = state.intervalDays * ease * (rating === 'easy' ? EASY_BONUS : 1);

	const intervalDays = clamp(Math.round(interval), 1, INTERVAL_MAX_DAYS);
	return {
		ease,
		intervalDays,
		repetitions,
		dueAt: new Date(now.getTime() + intervalDays * DAY_MS).toISOString(),
		lastReviewedAt: now.toISOString()
	};
}

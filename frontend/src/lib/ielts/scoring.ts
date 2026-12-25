import type { IeltsTrack } from './types';

export type ObjectiveSkill = 'reading' | 'listening';

interface BandCutoff {
	minRaw: number;
	band: number;
}

/**
 * Official indicative IELTS Listening raw-to-band table (out of 40).
 * Shared across Academic and General Training tracks.
 */
const LISTENING_CUTOFFS: readonly BandCutoff[] = [
	{ minRaw: 39, band: 9.0 },
	{ minRaw: 37, band: 8.5 },
	{ minRaw: 35, band: 8.0 },
	{ minRaw: 32, band: 7.5 },
	{ minRaw: 30, band: 7.0 },
	{ minRaw: 26, band: 6.5 },
	{ minRaw: 23, band: 6.0 },
	{ minRaw: 18, band: 5.5 },
	{ minRaw: 16, band: 5.0 },
	{ minRaw: 13, band: 4.5 },
	{ minRaw: 10, band: 4.0 },
	{ minRaw: 8, band: 3.5 },
	{ minRaw: 6, band: 3.0 },
	{ minRaw: 4, band: 2.5 },
	{ minRaw: 2, band: 2.0 },
	{ minRaw: 1, band: 1.0 },
	{ minRaw: 0, band: 0.0 }
];

/**
 * Official indicative IELTS Academic Reading raw-to-band table (out of 40).
 */
const ACADEMIC_READING_CUTOFFS: readonly BandCutoff[] = [
	{ minRaw: 39, band: 9.0 },
	{ minRaw: 37, band: 8.5 },
	{ minRaw: 35, band: 8.0 },
	{ minRaw: 33, band: 7.5 },
	{ minRaw: 30, band: 7.0 },
	{ minRaw: 27, band: 6.5 },
	{ minRaw: 23, band: 6.0 },
	{ minRaw: 19, band: 5.5 },
	{ minRaw: 15, band: 5.0 },
	{ minRaw: 13, band: 4.5 },
	{ minRaw: 10, band: 4.0 },
	{ minRaw: 8, band: 3.5 },
	{ minRaw: 6, band: 3.0 },
	{ minRaw: 4, band: 2.5 },
	{ minRaw: 2, band: 2.0 },
	{ minRaw: 1, band: 1.0 },
	{ minRaw: 0, band: 0.0 }
];

/**
 * Official indicative IELTS General Training Reading raw-to-band table (out of 40).
 */
const GENERAL_READING_CUTOFFS: readonly BandCutoff[] = [
	{ minRaw: 40, band: 9.0 },
	{ minRaw: 39, band: 8.5 },
	{ minRaw: 37, band: 8.0 },
	{ minRaw: 36, band: 7.5 },
	{ minRaw: 34, band: 7.0 },
	{ minRaw: 32, band: 6.5 },
	{ minRaw: 30, band: 6.0 },
	{ minRaw: 27, band: 5.5 },
	{ minRaw: 23, band: 5.0 },
	{ minRaw: 19, band: 4.5 },
	{ minRaw: 15, band: 4.0 },
	{ minRaw: 12, band: 3.5 },
	{ minRaw: 9, band: 3.0 },
	{ minRaw: 6, band: 2.5 },
	{ minRaw: 3, band: 2.0 },
	{ minRaw: 1, band: 1.0 },
	{ minRaw: 0, band: 0.0 }
];

/**
 * Converts an objective raw score (0..maxScore) to an IELTS band (0.0..9.0 in 0.5 steps).
 * Uses separate tables for Listening, Academic Reading, and General Training Reading.
 */
export function rawToBand(
	raw: number,
	skill: ObjectiveSkill,
	track: IeltsTrack = 'academic',
	maxScore = 40
): number {
	if (!Number.isFinite(raw) || !Number.isFinite(maxScore) || maxScore <= 0) {
		throw new Error('raw and maxScore must be finite numbers with maxScore > 0');
	}
	const clampedRaw = Math.max(0, Math.min(raw, maxScore));
	const normalized = maxScore === 40 ? Math.round(clampedRaw) : Math.round((clampedRaw / maxScore) * 40);

	const table =
		skill === 'listening'
			? LISTENING_CUTOFFS
			: track === 'general'
				? GENERAL_READING_CUTOFFS
				: ACADEMIC_READING_CUTOFFS;

	for (const row of table) {
		if (normalized >= row.minRaw) return row.band;
	}
	return 0.0;
}

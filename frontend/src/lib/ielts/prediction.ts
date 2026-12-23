import type { IeltsSkill, IeltsTrack } from './types';

/** Skills that can be scored today. Speaking is shown as "Coming soon". */
export const PREDICTION_SKILLS = ['reading', 'writing', 'listening'] as const satisfies readonly IeltsSkill[];
export type PredictionSkill = (typeof PREDICTION_SKILLS)[number];

/** Flip when Speaking exams and scoring ship; the overall band then stops being provisional. */
export const SPEAKING_AVAILABLE = false;

/** Reading and Writing differ by track; Listening is shared. */
const TRACK_SPECIFIC: Record<PredictionSkill, boolean> = { reading: true, writing: true, listening: false };

export const MAX_ATTEMPTS_USED = 5;
const WEIGHTS = [1.0, 0.8, 0.6, 0.4, 0.2];
const OUT_OF_RANGE_EXTRA_WIDTH = 0.5;

export interface AttemptRow {
	skill: IeltsSkill;
	track: IeltsTrack;
	overall_band: number;
	reviewed_at: string;
	difficulty_min: number | null;
	difficulty_max: number | null;
}

export interface PendingSubmission {
	skill: IeltsSkill;
	track: IeltsTrack;
	stage: string;
}

export type EstimateState = 'none' | 'provisional' | 'established';

export interface SkillEstimate {
	skill: PredictionSkill;
	state: EstimateState;
	estimate: number | null;
	low: number | null;
	high: number | null;
	attempts: number;
	pendingReview: boolean;
	caveat: string | null;
}

export interface OverallEstimate {
	band: number;
	low: number;
	high: number;
	provisional: boolean;
}

export interface Prediction {
	track: IeltsTrack;
	skills: Record<PredictionSkill, SkillEstimate>;
	reviewedSkills: number;
	totalSkills: number;
	overall: OverallEstimate | null;
	speaking: 'coming_soon' | 'available';
	target: number | null;
	/** target minus overall band; positive means the user is below target. Null without both values. */
	gap: number | null;
}

const clamp = (n: number) => Math.min(9, Math.max(0, n));
export const roundHalf = (n: number) => clamp(Math.round(n * 2) / 2);
const floorHalf = (n: number) => clamp(Math.floor(n * 2) / 2);
const ceilHalf = (n: number) => clamp(Math.ceil(n * 2) / 2);

function halfWidth(attempts: number): number {
	if (attempts <= 1) return 1.0;
	if (attempts === 2) return 0.75;
	return 0.5;
}

function estimateSkill(skill: PredictionSkill, rows: AttemptRow[], pending: PendingSubmission[], track: IeltsTrack): SkillEstimate {
	const matches = (r: { skill: IeltsSkill; track: IeltsTrack }) =>
		r.skill === skill && (!TRACK_SPECIFIC[skill] || r.track === track);

	const used = rows
		.filter(matches)
		.sort((a, b) => Date.parse(b.reviewed_at) - Date.parse(a.reviewed_at))
		.slice(0, MAX_ATTEMPTS_USED);
	const pendingReview = pending.some((p) => matches(p) && (p.stage === 'submitted' || p.stage === 'reviewing'));

	if (used.length === 0) {
		return { skill, state: 'none', estimate: null, low: null, high: null, attempts: 0, pendingReview, caveat: null };
	}

	let weighted = 0;
	let totalWeight = 0;
	used.forEach((r, i) => {
		weighted += Number(r.overall_band) * WEIGHTS[i];
		totalWeight += WEIGHTS[i];
	});
	const mean = weighted / totalWeight;
	const estimate = roundHalf(mean);

	let above = false;
	let below = false;
	for (const r of used) {
		const band = Number(r.overall_band);
		if (r.difficulty_max != null && band > Number(r.difficulty_max)) above = true;
		if (r.difficulty_min != null && band < Number(r.difficulty_min)) below = true;
	}
	const width = halfWidth(used.length) + (above || below ? OUT_OF_RANGE_EXTRA_WIDTH : 0);

	let caveat: string | null = null;
	if (above) caveat = 'Some results came from exams easier than your score, so this may overstate your level.';
	else if (below) caveat = 'Some results came from exams harder than your score, so this may understate your level.';

	return {
		skill,
		state: used.length >= 3 ? 'established' : 'provisional',
		estimate,
		low: floorHalf(mean - width),
		high: ceilHalf(mean + width),
		attempts: used.length,
		pendingReview,
		caveat
	};
}

export function computePrediction(input: {
	attempts: AttemptRow[];
	pending?: PendingSubmission[];
	track: IeltsTrack;
	target?: number | null;
}): Prediction {
	const pending = input.pending ?? [];
	const skills = {} as Record<PredictionSkill, SkillEstimate>;
	for (const skill of PREDICTION_SKILLS) {
		skills[skill] = estimateSkill(skill, input.attempts, pending, input.track);
	}

	const estimated = PREDICTION_SKILLS.map((s) => skills[s]).filter((s) => s.estimate !== null);
	let overall: OverallEstimate | null = null;
	if (estimated.length === PREDICTION_SKILLS.length) {
		const avg = (pick: (s: SkillEstimate) => number) => estimated.reduce((sum, s) => sum + pick(s), 0) / estimated.length;
		overall = {
			band: roundHalf(avg((s) => s.estimate as number)),
			low: floorHalf(avg((s) => s.low as number)),
			high: ceilHalf(avg((s) => s.high as number)),
			provisional: !SPEAKING_AVAILABLE
		};
	}

	const target = input.target ?? null;
	return {
		track: input.track,
		skills,
		reviewedSkills: estimated.length,
		totalSkills: PREDICTION_SKILLS.length,
		overall,
		speaking: SPEAKING_AVAILABLE ? 'available' : 'coming_soon',
		target,
		gap: target !== null && overall ? Math.round((target - overall.band) * 2) / 2 : null
	};
}

import type { AttemptRow } from './prediction';
import type { ErrorCause, IeltsExamRow, IeltsSkill, IeltsTrack, ReviewItemFeedback } from './types';

export interface SkillTrend {
	skill: IeltsSkill;
	count: number;
	latestBand: number;
	previousBand: number | null;
	delta: number | null;
	bands: number[];
}

export interface MistakeGroup {
	questionKind: string;
	missedCount: number;
	topCauses: Array<{ cause: ErrorCause; count: number }>;
	items: ReviewItemFeedback[];
}

export interface NextExamRecommendation {
	exam: IeltsExamRow;
	reason: string;
	focusSkill: IeltsSkill;
}

const SKILLS: readonly IeltsSkill[] = ['reading', 'writing', 'listening'];

/**
 * Computes per-skill band trajectories ordered oldest -> newest.
 * When `track` is provided, Reading and Writing are scoped to that track while Listening is shared.
 */
export function computeSkillTrends(
	attempts: AttemptRow[],
	track?: IeltsTrack
): Record<IeltsSkill, SkillTrend | null> {
	const result: Record<IeltsSkill, SkillTrend | null> = {
		reading: null,
		writing: null,
		listening: null
	};

	for (const skill of SKILLS) {
		const filtered = attempts
			.filter((a) => {
				if (a.skill !== skill) return false;
				if (track && skill !== 'listening' && a.track !== track) return false;
				return true;
			})
			.sort((a, b) => new Date(a.reviewed_at).getTime() - new Date(b.reviewed_at).getTime());

		if (filtered.length === 0) continue;

		const bands = filtered.map((a) => a.overall_band);
		const latestBand = bands[bands.length - 1];
		const previousBand = bands.length >= 2 ? bands[bands.length - 2] : null;
		const delta = previousBand !== null ? Number((latestBand - previousBand).toFixed(1)) : null;

		result[skill] = {
			skill,
			count: filtered.length,
			latestBand,
			previousBand,
			delta,
			bands
		};
	}

	return result;
}

/**
 * Aggregates incorrect objective items by questionKind and top errorCause.
 */
export function groupMistakes(itemFeedback: ReviewItemFeedback[]): MistakeGroup[] {
	const missed = itemFeedback.filter((item) => item.isCorrect === false);
	if (missed.length === 0) return [];

	const byKind = new Map<string, ReviewItemFeedback[]>();
	for (const item of missed) {
		const kind = item.questionKind ?? 'other';
		const list = byKind.get(kind) ?? [];
		list.push(item);
		byKind.set(kind, list);
	}

	const groups: MistakeGroup[] = [];
	for (const [questionKind, items] of byKind.entries()) {
		const causeCounts = new Map<ErrorCause, number>();
		for (const item of items) {
			const cause: ErrorCause = item.errorCause ?? 'other';
			causeCounts.set(cause, (causeCounts.get(cause) ?? 0) + 1);
		}
		const topCauses = Array.from(causeCounts.entries())
			.map(([cause, count]) => ({ cause, count }))
			.sort((a, b) => b.count - a.count);

		groups.push({
			questionKind,
			missedCount: items.length,
			topCauses,
			items
		});
	}

	return groups.sort((a, b) => b.missedCount - a.missedCount);
}

/**
 * Recommends one untaken published exam targeting the user's weakest skill
 * and aligned with their current band (or target band).
 */
export function recommendNextExam(params: {
	exams: IeltsExamRow[];
	takenExamIds: Set<string>;
	attempts: AttemptRow[];
	track?: IeltsTrack;
	targetBand?: number | null;
}): NextExamRecommendation | null {
	const untaken = params.exams.filter((e) => {
		if (!e.is_published || params.takenExamIds.has(e.id)) return false;
		if (params.track && e.track !== 'shared' && e.track !== params.track) return false;
		return true;
	});
	if (untaken.length === 0) return null;

	const trends = computeSkillTrends(params.attempts, params.track);
	const referenceTarget = params.targetBand ?? 7.0;

	// Pick skill with available untaken exams that has the lowest latest band (or unattempted skill if all attempted are above target)
	const candidateSkills = SKILLS.filter((skill) => untaken.some((e) => e.skill === skill));
	if (candidateSkills.length === 0) return null;

	let focusSkill: IeltsSkill = candidateSkills[0];
	let bestScore = Number.POSITIVE_INFINITY;

	for (const skill of candidateSkills) {
		const trend = trends[skill];
		const score = trend ? trend.latestBand : referenceTarget - 0.25;
		if (score < bestScore) {
			bestScore = score;
			focusSkill = skill;
		}
	}

	const skillTrend = trends[focusSkill];
	const desiredBand = skillTrend ? Math.min(9.0, skillTrend.latestBand + 0.5) : referenceTarget;

	const skillExams = untaken.filter((e) => e.skill === focusSkill);
	skillExams.sort((a, b) => {
		const midA = (a.difficulty_min + a.difficulty_max) / 2;
		const midB = (b.difficulty_min + b.difficulty_max) / 2;
		return Math.abs(midA - desiredBand) - Math.abs(midB - desiredBand);
	});

	const chosen = skillExams[0];
	const reason = skillTrend
		? `Targets your lowest recent skill (${focusSkill}, Band ${skillTrend.latestBand.toFixed(1)}) at Band ${chosen.difficulty_min.toFixed(1)}–${chosen.difficulty_max.toFixed(1)}.`
		: `Starts your ${focusSkill} baseline at Band ${chosen.difficulty_min.toFixed(1)}–${chosen.difficulty_max.toFixed(1)}.`;

	return { exam: chosen, reason, focusSkill };
}

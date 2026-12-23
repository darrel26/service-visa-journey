import { fail } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { parseTargetBand } from '#lib/ielts/validation.ts';
import type { IeltsExamRow, IeltsReviewRow, IeltsSubmissionRow } from '#lib/ielts/types.ts';
import type { AttemptRow, PendingSubmission } from '#lib/ielts/prediction.ts';

export interface SubmissionSummaryItem {
	submission: IeltsSubmissionRow;
	examTitle: string;
	examSlug: string;
	reviewBand: number | null;
}

export const load: PageServerLoad = async ({ locals }) => {
	const supabase = locals.supabase;
	const user = locals.user;

	if (!supabase || !user) {
		return {
			exams: [] as IeltsExamRow[],
			submissions: [] as SubmissionSummaryItem[],
			attempts: [] as AttemptRow[],
			pending: [] as PendingSubmission[],
			target: null as number | null,
			loadError: null as string | null
		};
	}

	const [examsRes, submissionsRes, reviewsRes, attemptsRes, pendingRes, targetRes] = await Promise.all([
		supabase
			.from('ielts_exams')
			.select(
				'id, slug, topic_fingerprint, title, summary, skill, track, exam_year_tag, duration_minutes, question_count, difficulty_min, difficulty_max, payload, is_published, created_at'
			)
			.eq('is_published', true)
			.order('created_at', { ascending: false }),
		supabase
			.from('ielts_submissions')
			.select('*')
			.eq('user_id', user.id)
			.order('updated_at', { ascending: false })
			.limit(30),
		supabase
			.from('ielts_reviews')
			.select('submission_id, overall_band')
			.eq('user_id', user.id),
		supabase
			.from('ielts_user_attempts')
			.select('skill, track, overall_band, reviewed_at, difficulty_min, difficulty_max')
			.eq('user_id', user.id),
		supabase
			.from('ielts_submissions')
			.select('skill, track, stage')
			.eq('user_id', user.id)
			.in('stage', ['submitted', 'reviewing']),
		supabase.from('ielts_user_targets').select('target_band').eq('user_id', user.id).maybeSingle()
	]);

	if (examsRes.error || submissionsRes.error) {
		return {
			exams: [] as IeltsExamRow[],
			submissions: [] as SubmissionSummaryItem[],
			attempts: [] as AttemptRow[],
			pending: [] as PendingSubmission[],
			target: null as number | null,
			loadError:
				examsRes.error?.message ??
				submissionsRes.error?.message ??
				'Failed to load IELTS workspace data. Ensure migrations 0001_ielts_core.sql and 0002_ielts_difficulty_prediction.sql have been applied.'
		};
	}

	const exams = (examsRes.data ?? []) as IeltsExamRow[];
	const examMap = new Map(exams.map((e) => [e.id, e]));
	const reviewBandMap = new Map<string, number>();
	for (const r of (reviewsRes.data ?? []) as Pick<IeltsReviewRow, 'submission_id' | 'overall_band'>[]) {
		reviewBandMap.set(r.submission_id, Number(r.overall_band));
	}

	const submissions: SubmissionSummaryItem[] = ((submissionsRes.data ?? []) as IeltsSubmissionRow[]).map(
		(sub) => {
			const exam = examMap.get(sub.exam_id);
			return {
				submission: sub,
				examTitle: exam?.title ?? 'IELTS Exam',
				examSlug: exam?.slug ?? sub.exam_id,
				reviewBand: reviewBandMap.get(sub.id) ?? null
			};
		}
	);

	// Prediction data is optional: a failure here must not hide the exam list.
	const attempts = (attemptsRes.error ? [] : (attemptsRes.data ?? [])).map((a) => ({
		...a,
		overall_band: Number(a.overall_band),
		difficulty_min: a.difficulty_min === null ? null : Number(a.difficulty_min),
		difficulty_max: a.difficulty_max === null ? null : Number(a.difficulty_max)
	})) as AttemptRow[];
	const pending = (pendingRes.error ? [] : (pendingRes.data ?? [])) as PendingSubmission[];
	const target = targetRes.error || !targetRes.data ? null : Number(targetRes.data.target_band);

	return {
		exams,
		submissions,
		attempts,
		pending,
		target,
		loadError: null as string | null
	};
};

export const actions: Actions = {
	setTarget: async ({ request, locals }) => {
		if (!locals.supabase || !locals.user) return fail(401, { targetError: 'Sign in to set a target.' });
		const form = await request.formData();
		const parsed = parseTargetBand(form.get('target'));
		if ('error' in parsed) return fail(400, { targetError: parsed.error });
		const { error } = await locals.supabase
			.from('ielts_user_targets')
			.upsert({ user_id: locals.user.id, target_band: parsed.band }, { onConflict: 'user_id' });
		if (error) return fail(500, { targetError: 'Could not save your target. Try again.' });
		return { targetSaved: true };
	},
	clearTarget: async ({ locals }) => {
		if (!locals.supabase || !locals.user) return fail(401, { targetError: 'Sign in to change your target.' });
		const { error } = await locals.supabase.from('ielts_user_targets').delete().eq('user_id', locals.user.id);
		if (error) return fail(500, { targetError: 'Could not clear your target. Try again.' });
		return { targetSaved: true };
	}
};

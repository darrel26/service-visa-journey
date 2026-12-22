import type { PageServerLoad } from './$types';
import type { IeltsExamRow, IeltsReviewRow, IeltsSubmissionRow } from '$lib/ielts/types';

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
			loadError: null as string | null
		};
	}

	const [examsRes, submissionsRes, reviewsRes] = await Promise.all([
		supabase
			.from('ielts_exams')
			.select(
				'id, slug, topic_fingerprint, title, summary, skill, track, exam_year_tag, duration_minutes, question_count, payload, is_published, created_at'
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
			.eq('user_id', user.id)
	]);

	if (examsRes.error || submissionsRes.error) {
		return {
			exams: [] as IeltsExamRow[],
			submissions: [] as SubmissionSummaryItem[],
			loadError:
				examsRes.error?.message ??
				submissionsRes.error?.message ??
				'Failed to load IELTS workspace data. Ensure supabase/migrations/0001_ielts_core.sql has been applied.'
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

	return {
		exams,
		submissions,
		loadError: null as string | null
	};
};

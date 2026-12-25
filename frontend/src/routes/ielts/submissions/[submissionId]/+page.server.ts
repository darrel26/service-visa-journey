import { error, redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { createSupabaseIeltsStore, loadSubmissionDetail } from '#lib/server/ielts.ts';
import { computeSkillTrends, recommendNextExam } from '#lib/ielts/trends.ts';

export const load: PageServerLoad = async ({ params, locals }) => {
	if (!locals.supabase || !locals.user) {
		throw redirect(303, '/login');
	}

	const store = createSupabaseIeltsStore(locals.supabase);
	const [detail, attempts, examsRes, submissionsRes, targetBand] = await Promise.all([
		loadSubmissionDetail(store, locals.user.id, params.submissionId),
		store.listUserAttempts(locals.user.id),
		store.listPublishedExams(),
		store.listUserSubmissions(locals.user.id, 50),
		store.getUserTargetBand(locals.user.id)
	]);

	if (!detail) {
		throw error(404, 'Submission not found.');
	}

	const takenExamIds = new Set(submissionsRes.data.map((s) => s.exam_id));
	const trends = computeSkillTrends(attempts, detail.submission.track);
	const recommendedExam = recommendNextExam({
		exams: examsRes.data,
		takenExamIds,
		attempts,
		track: detail.submission.track,
		targetBand
	});

	return {
		...detail,
		trends,
		recommendedExam
	};
};

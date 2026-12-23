import { error, redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import type { IeltsExamRow, IeltsReviewRow, IeltsSubmissionRow } from '#lib/ielts/types.ts';

export const load: PageServerLoad = async ({ params, locals }) => {
	const supabase = locals.supabase;
	const user = locals.user;
	if (!supabase || !user) {
		throw redirect(303, '/login');
	}

	const { data: subData, error: subErr } = await supabase
		.from('ielts_submissions')
		.select('*')
		.eq('id', params.submissionId)
		.eq('user_id', user.id)
		.maybeSingle();

	if (subErr || !subData) {
		throw error(404, 'Submission not found.');
	}

	const submission = subData as IeltsSubmissionRow;

	const [examRes, reviewRes] = await Promise.all([
		supabase.from('ielts_exams').select('*').eq('id', submission.exam_id).maybeSingle(),
		supabase
			.from('ielts_reviews')
			.select('*')
			.eq('submission_id', submission.id)
			.eq('user_id', user.id)
			.maybeSingle()
	]);

	return {
		submission,
		exam: (examRes.data ?? null) as IeltsExamRow | null,
		review: (reviewRes.data ?? null) as IeltsReviewRow | null
	};
};

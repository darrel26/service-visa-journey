import { error, redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { createSupabaseIeltsStore, loadSubmissionDetail } from '#lib/server/ielts.ts';

export const load: PageServerLoad = async ({ params, locals }) => {
	if (!locals.supabase || !locals.user) {
		throw redirect(303, '/login');
	}

	const detail = await loadSubmissionDetail(
		createSupabaseIeltsStore(locals.supabase),
		locals.user.id,
		params.submissionId
	);
	if (!detail) {
		throw error(404, 'Submission not found.');
	}

	return detail;
};

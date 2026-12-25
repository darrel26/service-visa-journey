import { error, fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { createSupabaseIeltsStore, loadExamSession, persistExamSubmission } from '#lib/server/ielts.ts';

export const load: PageServerLoad = async ({ params, url, locals }) => {
	if (!locals.supabase || !locals.user) {
		throw redirect(303, '/login');
	}

	const session = await loadExamSession(
		createSupabaseIeltsStore(locals.supabase),
		locals.user.id,
		params.examId,
		url.searchParams.get('track'),
		url.searchParams.get('submission')
	);

	if (session.status === 'not_found') {
		throw error(404, 'IELTS exam not found or not published.');
	}
	if (session.status === 'redirect_submission') {
		throw redirect(303, `/ielts/submissions/${session.redirectSubmissionId}`);
	}

	return {
		userId: locals.user.id,
		exam: session.exam!,
		track: session.track!,
		draftSubmission: session.draftSubmission ?? null
	};
};

async function handlePersist(
	locals: App.Locals,
	examId: string,
	formData: FormData,
	targetStage: 'draft' | 'submitted'
) {
	if (!locals.supabase || !locals.user) {
		return fail(401, { error: 'You must be signed in.' });
	}

	const result = await persistExamSubmission(createSupabaseIeltsStore(locals.supabase), {
		userId: locals.user.id,
		examId,
		submissionId: String(formData.get('submissionId') ?? '').trim(),
		requestedTrack: String(formData.get('track') ?? 'academic'),
		elapsedSecondsRaw: formData.get('elapsedSeconds'),
		answersJsonRaw: String(formData.get('answersJson') ?? '{}'),
		targetStage
	});

	if (!result.ok) {
		return fail(result.status, { error: result.error });
	}
	if (result.stage === 'submitted') {
		throw redirect(303, `/ielts/submissions/${result.submissionId}`);
	}

	return {
		saved: true,
		submissionId: result.submissionId,
		savedAt: result.savedAt
	};
}

export const actions: Actions = {
	saveDraft: async ({ request, params, locals }) => {
		return handlePersist(locals, params.examId, await request.formData(), 'draft');
	},
	submitSolution: async ({ request, params, locals }) => {
		return handlePersist(locals, params.examId, await request.formData(), 'submitted');
	}
};

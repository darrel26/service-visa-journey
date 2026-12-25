import { fail } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import {
	createSupabaseIeltsStore,
	loadIeltsWorkspace,
	removeUserTargetBand,
	saveUserTargetBand,
	type ExamAttemptStatus,
	type SubmissionSummaryItem
} from '#lib/server/ielts.ts';

export type { SubmissionSummaryItem };

export const load: PageServerLoad = async ({ locals }) => {
	if (!locals.supabase || !locals.user) {
		return {
			exams: [],
			submissions: [] as SubmissionSummaryItem[],
			examStatusById: {} as Record<string, ExamAttemptStatus>,
			attempts: [],
			pending: [],
			target: null as number | null,
			loadError: null as string | null
		};
	}

	const store = createSupabaseIeltsStore(locals.supabase);
	return loadIeltsWorkspace(store, locals.user.id);
};

export const actions: Actions = {
	setTarget: async ({ request, locals }) => {
		if (!locals.supabase || !locals.user) return fail(401, { targetError: 'Sign in to set a target.' });
		const form = await request.formData();
		const res = await saveUserTargetBand(createSupabaseIeltsStore(locals.supabase), locals.user.id, form.get('target'));
		if (!res.ok) return fail(res.status, { targetError: res.error });
		return { targetSaved: true };
	},
	clearTarget: async ({ locals }) => {
		if (!locals.supabase || !locals.user) return fail(401, { targetError: 'Sign in to change your target.' });
		const res = await removeUserTargetBand(createSupabaseIeltsStore(locals.supabase), locals.user.id);
		if (!res.ok) return fail(res.status, { targetError: res.error });
		return { targetSaved: true };
	}
};

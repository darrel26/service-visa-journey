import { error, fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import type { IeltsExamRow, IeltsSubmissionRow, IeltsTrack } from '#lib/ielts/types.ts';
import { countWords } from '#lib/ielts/validation.ts';

function resolveTrack(examTrack: IeltsExamRow['track'], requested: string | null): IeltsTrack {
	if (examTrack === 'academic' || examTrack === 'general') return examTrack;
	return requested === 'general' ? 'general' : 'academic';
}

export const load: PageServerLoad = async ({ params, url, locals }) => {
	const supabase = locals.supabase;
	const user = locals.user;
	if (!supabase || !user) {
		throw redirect(303, '/login');
	}

	const { data: examData, error: examErr } = await supabase
		.from('ielts_exams')
		.select('*')
		.eq('id', params.examId)
		.eq('is_published', true)
		.maybeSingle();

	if (examErr || !examData) {
		throw error(404, 'IELTS exam not found or not published.');
	}

	const exam = examData as IeltsExamRow;
	const track = resolveTrack(exam.track, url.searchParams.get('track'));
	const requestedSubId = url.searchParams.get('submission');

	let draftSubmission: IeltsSubmissionRow | null = null;

	if (requestedSubId) {
		const { data: sub } = await supabase
			.from('ielts_submissions')
			.select('*')
			.eq('id', requestedSubId)
			.eq('user_id', user.id)
			.eq('exam_id', exam.id)
			.maybeSingle();

		if (sub) {
			const typedSub = sub as IeltsSubmissionRow;
			if (typedSub.stage !== 'draft') {
				throw redirect(303, `/ielts/submissions/${typedSub.id}`);
			}
			draftSubmission = typedSub;
		}
	} else {
		const { data: latestDraft } = await supabase
			.from('ielts_submissions')
			.select('*')
			.eq('user_id', user.id)
			.eq('exam_id', exam.id)
			.eq('stage', 'draft')
			.order('updated_at', { ascending: false })
			.limit(1)
			.maybeSingle();

		if (latestDraft) {
			draftSubmission = latestDraft as IeltsSubmissionRow;
		}
	}

	return {
		exam,
		track,
		draftSubmission
	};
};

async function persistSubmission(
	locals: App.Locals,
	examId: string,
	formData: FormData,
	targetStage: 'draft' | 'submitted'
) {
	const supabase = locals.supabase;
	const user = locals.user;
	if (!supabase || !user) {
		return fail(401, { error: 'You must be signed in.' });
	}

	const { data: examData, error: examErr } = await supabase
		.from('ielts_exams')
		.select('id, skill, track')
		.eq('id', examId)
		.eq('is_published', true)
		.maybeSingle();

	if (examErr || !examData) {
		return fail(404, { error: 'Exam not found.' });
	}

	const submissionId = String(formData.get('submissionId') ?? '').trim();
	const rawTrack = String(formData.get('track') ?? 'academic');
	const track: IeltsTrack =
		examData.track === 'academic' || examData.track === 'general'
			? examData.track
			: rawTrack === 'general'
				? 'general'
				: 'academic';

	const elapsedRaw = Number(formData.get('elapsedSeconds') ?? 0);
	const elapsedSeconds = Number.isFinite(elapsedRaw) && elapsedRaw >= 0 ? Math.floor(elapsedRaw) : 0;

	let answers: Record<string, string> = {};
	try {
		const parsed = JSON.parse(String(formData.get('answersJson') ?? '{}'));
		if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
			for (const [k, v] of Object.entries(parsed)) {
				answers[String(k)] = typeof v === 'string' ? v : String(v ?? '');
			}
		}
	} catch {
		return fail(400, { error: 'Invalid answers payload.' });
	}

	const wordCounts: Record<string, number> = {};
	if (examData.skill === 'writing') {
		for (const [k, v] of Object.entries(answers)) {
			wordCounts[k] = countWords(v);
		}
	}

	const submittedAt = targetStage === 'submitted' ? new Date().toISOString() : null;

	if (submissionId) {
		const { data: updated, error: updErr } = await supabase
			.from('ielts_submissions')
			.update({
				answers,
				word_counts: wordCounts,
				elapsed_seconds: elapsedSeconds,
				stage: targetStage,
				...(submittedAt ? { submitted_at: submittedAt } : {})
			})
			.eq('id', submissionId)
			.eq('user_id', user.id)
			.eq('stage', 'draft')
			.select('id')
			.maybeSingle();

		if (updErr || !updated) {
			return fail(409, {
				error:
					updErr?.message ??
					'Could not update submission. It may already have been submitted and locked.'
			});
		}

		if (targetStage === 'submitted') {
			throw redirect(303, `/ielts/submissions/${updated.id}`);
		}

		return {
			saved: true,
			submissionId: updated.id,
			savedAt: new Date().toISOString()
		};
	}

	const { data: inserted, error: insErr } = await supabase
		.from('ielts_submissions')
		.insert({
			user_id: user.id,
			exam_id: examData.id,
			skill: examData.skill,
			track,
			stage: targetStage,
			answers,
			word_counts: wordCounts,
			elapsed_seconds: elapsedSeconds,
			submitted_at: submittedAt
		})
		.select('id')
		.single();

	if (insErr || !inserted) {
		return fail(500, { error: insErr?.message ?? 'Failed to save submission.' });
	}

	if (targetStage === 'submitted') {
		throw redirect(303, `/ielts/submissions/${inserted.id}`);
	}

	return {
		saved: true,
		submissionId: inserted.id,
		savedAt: new Date().toISOString()
	};
}

export const actions: Actions = {
	saveDraft: async ({ request, params, locals }) => {
		const formData = await request.formData();
		return persistSubmission(locals, params.examId, formData, 'draft');
	},
	submitSolution: async ({ request, params, locals }) => {
		const formData = await request.formData();
		return persistSubmission(locals, params.examId, formData, 'submitted');
	}
};

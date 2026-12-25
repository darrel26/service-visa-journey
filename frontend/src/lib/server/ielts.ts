import type { SupabaseClient } from '@supabase/supabase-js';
import type {
	IeltsExamRow,
	IeltsReviewRow,
	IeltsSubmissionRow,
	IeltsTrack,
	SubmissionStage
} from '#lib/ielts/types.ts';
import type { AttemptRow, PendingSubmission } from '#lib/ielts/prediction.ts';
import { countWords, parseTargetBand } from '#lib/ielts/validation.ts';

const MAX_ANSWERS_JSON_BYTES = 200_000;

export interface ExamAttemptStatus {
	stage: SubmissionStage;
	submissionId: string;
}

export interface SubmissionSummaryItem {
	submission: IeltsSubmissionRow;
	examTitle: string;
	examSlug: string;
	reviewBand: number | null;
}

export interface IeltsWorkspaceData {
	exams: IeltsExamRow[];
	submissions: SubmissionSummaryItem[];
	examStatusById: Record<string, ExamAttemptStatus>;
	attempts: AttemptRow[];
	pending: PendingSubmission[];
	target: number | null;
	loadError: string | null;
}

export interface ExamSessionResult {
	status: 'ok' | 'not_found' | 'redirect_submission';
	exam?: IeltsExamRow;
	track?: IeltsTrack;
	draftSubmission?: IeltsSubmissionRow | null;
	redirectSubmissionId?: string;
}

export interface PersistSubmissionInput {
	userId: string;
	examId: string;
	submissionId: string;
	requestedTrack: string;
	elapsedSecondsRaw: unknown;
	answersJsonRaw: string;
	targetStage: 'draft' | 'submitted';
}

export type PersistSubmissionResult =
	| { ok: true; submissionId: string; stage: 'draft' | 'submitted'; savedAt: string }
	| { ok: false; status: 400 | 404 | 409 | 500; error: string };

export interface SubmissionDetailResult {
	submission: IeltsSubmissionRow;
	exam: IeltsExamRow | null;
	review: IeltsReviewRow | null;
}

/**
 * Minimal persistence seam for IELTS server workflows.
 * Two adapters justify the seam: Supabase in production, in-memory in tests.
 */
export interface IeltsStore {
	listPublishedExams(): Promise<{ data: IeltsExamRow[]; error: string | null }>;
	listUserSubmissions(userId: string, limit: number): Promise<{ data: IeltsSubmissionRow[]; error: string | null }>;
	listUserReviewBands(userId: string): Promise<Array<Pick<IeltsReviewRow, 'submission_id' | 'overall_band'>>>;
	listUserAttempts(userId: string): Promise<AttemptRow[]>;
	listUserPending(userId: string): Promise<PendingSubmission[]>;
	getUserTargetBand(userId: string): Promise<number | null>;
	setUserTargetBand(userId: string, band: number): Promise<string | null>;
	clearUserTargetBand(userId: string): Promise<string | null>;

	getPublishedExamById(examId: string): Promise<IeltsExamRow | null>;
	getExamById(examId: string): Promise<IeltsExamRow | null>;
	getUserSubmissionById(userId: string, submissionId: string, examId?: string): Promise<IeltsSubmissionRow | null>;
	getLatestDraftSubmission(userId: string, examId: string): Promise<IeltsSubmissionRow | null>;
	getActiveSubmission(userId: string, examId: string): Promise<IeltsSubmissionRow | null>;
	getReviewForSubmission(userId: string, submissionId: string): Promise<IeltsReviewRow | null>;
	createSignedAudioUrl?(objectPath: string): Promise<string | null>;

	updateDraftSubmission(params: {
		submissionId: string;
		userId: string;
		answers: Record<string, string>;
		wordCounts: Record<string, number>;
		elapsedSeconds: number;
		targetStage: 'draft' | 'submitted';
		submittedAt: string | null;
	}): Promise<{ id: string | null; error: string | null }>;

	insertSubmission(params: {
		userId: string;
		examId: string;
		skill: IeltsExamRow['skill'];
		track: IeltsTrack;
		stage: 'draft' | 'submitted';
		answers: Record<string, string>;
		wordCounts: Record<string, number>;
		elapsedSeconds: number;
		submittedAt: string | null;
	}): Promise<{ id: string | null; error: string | null }>;
}

export function createSupabaseIeltsStore(supabase: SupabaseClient): IeltsStore {
	return {
		async listPublishedExams() {
			const { data, error } = await supabase
				.from('ielts_exams')
				.select(
					'id, slug, topic_fingerprint, title, summary, skill, track, exam_year_tag, duration_minutes, question_count, difficulty_min, difficulty_max, payload, is_published, created_at'
				)
				.eq('is_published', true)
				.order('created_at', { ascending: false });
			return { data: (data ?? []) as IeltsExamRow[], error: error?.message ?? null };
		},

		async listUserSubmissions(userId, limit) {
			const { data, error } = await supabase
				.from('ielts_submissions')
				.select('*')
				.eq('user_id', userId)
				.order('updated_at', { ascending: false })
				.limit(limit);
			return { data: (data ?? []) as IeltsSubmissionRow[], error: error?.message ?? null };
		},

		async listUserReviewBands(userId) {
			const { data, error } = await supabase
				.from('ielts_reviews')
				.select('submission_id, overall_band')
				.eq('user_id', userId);
			if (error) {
				console.error('[ielts] listUserReviewBands failed:', error.message);
				return [];
			}
			return ((data ?? []) as Array<Pick<IeltsReviewRow, 'submission_id' | 'overall_band'>>).map((r) => ({
				submission_id: r.submission_id,
				overall_band: Number(r.overall_band)
			}));
		},

		async listUserAttempts(userId) {
			const { data, error } = await supabase
				.from('ielts_user_attempts')
				.select('skill, track, overall_band, reviewed_at, difficulty_min, difficulty_max')
				.eq('user_id', userId);
			if (error) {
				console.error('[ielts] listUserAttempts failed:', error.message);
				return [];
			}
			if (!data) return [];
			return data.map((a) => ({
				...a,
				overall_band: Number(a.overall_band),
				difficulty_min: a.difficulty_min === null ? null : Number(a.difficulty_min),
				difficulty_max: a.difficulty_max === null ? null : Number(a.difficulty_max)
			})) as AttemptRow[];
		},

		async listUserPending(userId) {
			const { data, error } = await supabase
				.from('ielts_submissions')
				.select('skill, track, stage')
				.eq('user_id', userId)
				.in('stage', ['submitted', 'reviewing']);
			if (error) {
				console.error('[ielts] listUserPending failed:', error.message);
				return [];
			}
			return (data ?? []) as PendingSubmission[];
		},

		async getUserTargetBand(userId) {
			const { data, error } = await supabase
				.from('ielts_user_targets')
				.select('target_band')
				.eq('user_id', userId)
				.maybeSingle();
			if (error) {
				console.error('[ielts] getUserTargetBand failed:', error.message);
				return null;
			}
			if (!data) return null;
			return Number(data.target_band);
		},

		async setUserTargetBand(userId, band) {
			const { error } = await supabase
				.from('ielts_user_targets')
				.upsert({ user_id: userId, target_band: band }, { onConflict: 'user_id' });
			return error?.message ?? null;
		},

		async clearUserTargetBand(userId) {
			const { error } = await supabase.from('ielts_user_targets').delete().eq('user_id', userId);
			return error?.message ?? null;
		},

		async getPublishedExamById(examId) {
			const { data, error } = await supabase
				.from('ielts_exams')
				.select('*')
				.eq('id', examId)
				.eq('is_published', true)
				.maybeSingle();
			return error || !data ? null : (data as IeltsExamRow);
		},

		async getExamById(examId) {
			const { data, error } = await supabase.from('ielts_exams').select('*').eq('id', examId).maybeSingle();
			if (error) console.error('[ielts] getExamById failed:', error.message);
			return (data ?? null) as IeltsExamRow | null;
		},

		async getUserSubmissionById(userId, submissionId, examId) {
			let query = supabase
				.from('ielts_submissions')
				.select('*')
				.eq('id', submissionId)
				.eq('user_id', userId);
			if (examId) {
				query = query.eq('exam_id', examId);
			}
			const { data, error } = await query.maybeSingle();
			if (error) console.error('[ielts] getUserSubmissionById failed:', error.message);
			return error || !data ? null : (data as IeltsSubmissionRow);
		},

		async getLatestDraftSubmission(userId, examId) {
			const { data, error } = await supabase
				.from('ielts_submissions')
				.select('*')
				.eq('user_id', userId)
				.eq('exam_id', examId)
				.eq('stage', 'draft')
				.order('updated_at', { ascending: false })
				.limit(1)
				.maybeSingle();
			if (error) console.error('[ielts] getLatestDraftSubmission failed:', error.message);
			return (data ?? null) as IeltsSubmissionRow | null;
		},

		async getActiveSubmission(userId, examId) {
			const { data, error } = await supabase
				.from('ielts_submissions')
				.select('*')
				.eq('user_id', userId)
				.eq('exam_id', examId)
				.in('stage', ['submitted', 'reviewing'])
				.order('updated_at', { ascending: false })
				.limit(1)
				.maybeSingle();
			if (error) console.error('[ielts] getActiveSubmission failed:', error.message);
			return (data ?? null) as IeltsSubmissionRow | null;
		},

		async getReviewForSubmission(userId, submissionId) {
			const { data, error } = await supabase
				.from('ielts_reviews')
				.select('*')
				.eq('submission_id', submissionId)
				.eq('user_id', userId)
				.maybeSingle();
			if (error) console.error('[ielts] getReviewForSubmission failed:', error.message);
			if (!data) return null;
			const row = data as IeltsReviewRow;
			return {
				...row,
				overall_band: Number(row.overall_band),
				suggestions: Array.isArray(row.suggestions) ? row.suggestions : []
			};
		},

		async createSignedAudioUrl(objectPath) {
			const { data, error } = await supabase.storage
				.from('ielts-audio')
				.createSignedUrl(objectPath, 7200);
			if (error) {
				console.error('[ielts] createSignedAudioUrl failed:', error.message);
				return null;
			}
			return data?.signedUrl ?? null;
		},

		async updateDraftSubmission(params) {
			const { data, error } = await supabase
				.from('ielts_submissions')
				.update({
					answers: params.answers,
					word_counts: params.wordCounts,
					elapsed_seconds: params.elapsedSeconds,
					stage: params.targetStage,
					...(params.submittedAt ? { submitted_at: params.submittedAt } : {})
				})
				.eq('id', params.submissionId)
				.eq('user_id', params.userId)
				.eq('stage', 'draft')
				.select('id')
				.maybeSingle();
			return { id: data?.id ?? null, error: error?.message ?? null };
		},

		async insertSubmission(params) {
			const { data, error } = await supabase
				.from('ielts_submissions')
				.insert({
					user_id: params.userId,
					exam_id: params.examId,
					skill: params.skill,
					track: params.track,
					stage: params.stage,
					answers: params.answers,
					word_counts: params.wordCounts,
					elapsed_seconds: params.elapsedSeconds,
					submitted_at: params.submittedAt
				})
				.select('id')
				.single();
			return { id: data?.id ?? null, error: error?.message ?? null };
		}
	};
}

export function resolveExamTrack(examTrack: IeltsExamRow['track'], requested: string | null): IeltsTrack {
	if (examTrack === 'academic' || examTrack === 'general') return examTrack;
	return requested === 'general' ? 'general' : 'academic';
}

export function getValidAnswerKeys(exam: IeltsExamRow): Set<string> {
	const keys = new Set<string>();
	if (exam.payload.kind === 'reading') {
		for (const p of exam.payload.passages) {
			for (const q of p.questions) keys.add(q.id);
		}
	} else if (exam.payload.kind === 'listening') {
		for (const p of exam.payload.parts) {
			for (const q of p.questions) keys.add(q.id);
		}
	} else if (exam.payload.kind === 'writing') {
		for (const t of exam.payload.tasks) keys.add(t.id);
	}
	return keys;
}

const STAGE_PRIORITY: Record<SubmissionStage, number> = {
	reviewing: 4,
	submitted: 3,
	draft: 2,
	reviewed: 1
};

export async function loadIeltsWorkspace(store: IeltsStore, userId: string): Promise<IeltsWorkspaceData> {
	const [examsRes, submissionsRes, reviewBands, attempts, pending, target] = await Promise.all([
		store.listPublishedExams(),
		store.listUserSubmissions(userId, 100),
		store.listUserReviewBands(userId),
		store.listUserAttempts(userId),
		store.listUserPending(userId),
		store.getUserTargetBand(userId)
	]);

	if (examsRes.error || submissionsRes.error) {
		return {
			exams: [],
			submissions: [],
			examStatusById: {},
			attempts: [],
			pending: [],
			target: null,
			loadError:
				examsRes.error ??
				submissionsRes.error ??
				'Failed to load IELTS workspace data. Verify Supabase migrations have been applied.'
		};
	}

	const examMap = new Map(examsRes.data.map((e) => [e.id, e]));
	const reviewBandMap = new Map(reviewBands.map((r) => [r.submission_id, Number(r.overall_band)]));
	const examStatusById: Record<string, ExamAttemptStatus> = {};

	for (const sub of submissionsRes.data) {
		const prev = examStatusById[sub.exam_id];
		if (!prev || STAGE_PRIORITY[sub.stage] > STAGE_PRIORITY[prev.stage]) {
			examStatusById[sub.exam_id] = { stage: sub.stage, submissionId: sub.id };
		}
	}

	const submissions: SubmissionSummaryItem[] = submissionsRes.data.slice(0, 30).map((sub) => {
		const exam = examMap.get(sub.exam_id);
		return {
			submission: sub,
			examTitle: exam?.title ?? 'IELTS Exam',
			examSlug: exam?.slug ?? sub.exam_id,
			reviewBand: reviewBandMap.get(sub.id) ?? null
		};
	});

	return {
		exams: examsRes.data,
		submissions,
		examStatusById,
		attempts,
		pending,
		target,
		loadError: null
	};
}

export async function loadExamSession(
	store: IeltsStore,
	userId: string,
	examId: string,
	requestedTrack: string | null,
	requestedSubmissionId: string | null
): Promise<ExamSessionResult> {
	const exam = await store.getPublishedExamById(examId);
	if (!exam) return { status: 'not_found' };

	const track = resolveExamTrack(exam.track, requestedTrack);
	let draftSubmission: IeltsSubmissionRow | null = null;

	if (requestedSubmissionId) {
		const sub = await store.getUserSubmissionById(userId, requestedSubmissionId, exam.id);
		if (sub) {
			if (sub.stage !== 'draft') {
				return { status: 'redirect_submission', redirectSubmissionId: sub.id };
			}
			draftSubmission = sub;
		}
	} else {
		const activeSubmission = await store.getActiveSubmission(userId, exam.id);
		if (activeSubmission) {
			return { status: 'redirect_submission', redirectSubmissionId: activeSubmission.id };
		}
		draftSubmission = await store.getLatestDraftSubmission(userId, exam.id);
	}

	let resolvedExam = exam;
	if (exam.payload.kind === 'listening' && store.createSignedAudioUrl) {
		const parts = await Promise.all(
			exam.payload.parts.map(async (part) => {
				if (part.audioUrl?.startsWith('storage://ielts-audio/')) {
					const objectPath = part.audioUrl.slice('storage://ielts-audio/'.length);
					const signed = await store.createSignedAudioUrl!(objectPath);
					return { ...part, audioUrl: signed ?? undefined };
				}
				return part;
			})
		);
		resolvedExam = { ...exam, payload: { ...exam.payload, parts } };
	}

	return { status: 'ok', exam: resolvedExam, track, draftSubmission };
}

export async function persistExamSubmission(
	store: IeltsStore,
	input: PersistSubmissionInput
): Promise<PersistSubmissionResult> {
	const exam = await store.getPublishedExamById(input.examId);
	if (!exam) {
		return { ok: false, status: 404, error: 'Exam not found.' };
	}

	if ((input.answersJsonRaw?.length ?? 0) > MAX_ANSWERS_JSON_BYTES) {
		return { ok: false, status: 400, error: 'Answers payload exceeds maximum allowed size.' };
	}

	const activeSubmission = await store.getActiveSubmission(input.userId, exam.id);
	if (activeSubmission) {
		return {
			ok: false,
			status: 409,
			error: 'An active submission for this exam is already queued or under review.'
		};
	}

	const track = resolveExamTrack(exam.track, input.requestedTrack);
	const elapsedNum = Number(input.elapsedSecondsRaw ?? 0);
	const elapsedSeconds = Number.isFinite(elapsedNum) && elapsedNum >= 0 ? Math.floor(elapsedNum) : 0;

	const validKeys = getValidAnswerKeys(exam);
	const answers: Record<string, string> = {};
	try {
		const parsed = JSON.parse(input.answersJsonRaw || '{}');
		if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
			for (const [k, v] of Object.entries(parsed)) {
				const key = String(k);
				if (validKeys.size > 0 && !validKeys.has(key)) continue;
				answers[key] = typeof v === 'string' ? v : String(v ?? '');
			}
		}
	} catch {
		return { ok: false, status: 400, error: 'Invalid answers payload.' };
	}

	const wordCounts: Record<string, number> = {};
	if (exam.skill === 'writing') {
		for (const [k, v] of Object.entries(answers)) {
			wordCounts[k] = countWords(v);
		}
	}

	const nowIso = new Date().toISOString();
	const submittedAt = input.targetStage === 'submitted' ? nowIso : null;

	let targetSubmissionId = input.submissionId;
	if (!targetSubmissionId) {
		const existingDraft = await store.getLatestDraftSubmission(input.userId, exam.id);
		if (existingDraft) {
			targetSubmissionId = existingDraft.id;
		}
	}

	if (targetSubmissionId) {
		const updated = await store.updateDraftSubmission({
			submissionId: targetSubmissionId,
			userId: input.userId,
			answers,
			wordCounts,
			elapsedSeconds,
			targetStage: input.targetStage,
			submittedAt
		});
		if (updated.error || !updated.id) {
			return {
				ok: false,
				status: 409,
				error:
					updated.error ??
					'Could not update submission. It may already have been submitted and locked.'
			};
		}
		return { ok: true, submissionId: updated.id, stage: input.targetStage, savedAt: nowIso };
	}

	const inserted = await store.insertSubmission({
		userId: input.userId,
		examId: exam.id,
		skill: exam.skill,
		track,
		stage: input.targetStage,
		answers,
		wordCounts,
		elapsedSeconds,
		submittedAt
	});
	if (inserted.error || !inserted.id) {
		return { ok: false, status: 500, error: inserted.error ?? 'Failed to save submission.' };
	}
	return { ok: true, submissionId: inserted.id, stage: input.targetStage, savedAt: nowIso };
}

export async function loadSubmissionDetail(
	store: IeltsStore,
	userId: string,
	submissionId: string
): Promise<SubmissionDetailResult | null> {
	const submission = await store.getUserSubmissionById(userId, submissionId);
	if (!submission) return null;
	const [exam, review] = await Promise.all([
		store.getExamById(submission.exam_id),
		store.getReviewForSubmission(userId, submission.id)
	]);
	return { submission, exam, review };
}

export async function saveUserTargetBand(
	store: IeltsStore,
	userId: string,
	rawTarget: unknown
): Promise<{ ok: true } | { ok: false; status: 400 | 500; error: string }> {
	const parsed = parseTargetBand(rawTarget);
	if ('error' in parsed) return { ok: false, status: 400, error: parsed.error };
	const err = await store.setUserTargetBand(userId, parsed.band);
	if (err) return { ok: false, status: 500, error: 'Could not save your target. Try again.' };
	return { ok: true };
}

export async function removeUserTargetBand(
	store: IeltsStore,
	userId: string
): Promise<{ ok: true } | { ok: false; status: 500; error: string }> {
	const err = await store.clearUserTargetBand(userId);
	if (err) return { ok: false, status: 500, error: 'Could not clear your target. Try again.' };
	return { ok: true };
}

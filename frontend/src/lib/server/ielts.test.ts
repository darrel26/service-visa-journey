import { describe, expect, test } from 'bun:test';
import type { IeltsExamRow, IeltsReviewRow, IeltsSubmissionRow } from '#lib/ielts/types.ts';
import {
	loadExamSession,
	loadIeltsWorkspace,
	loadSubmissionDetail,
	persistExamSubmission,
	saveUserTargetBand,
	type IeltsStore
} from './ielts';

function makeExam(overrides: Partial<IeltsExamRow> = {}): IeltsExamRow {
	return {
		id: 'exam-1',
		slug: 'writing-city-transit',
		topic_fingerprint: 'writing-transit-2026',
		title: 'Urban Transit Essay',
		summary: 'Writing practice',
		skill: 'writing',
		track: 'shared',
		exam_year_tag: '2026',
		duration_minutes: 60,
		question_count: 2,
		difficulty_min: 5.5,
		difficulty_max: 6.5,
		payload: {
			kind: 'writing',
			instructions: 'Complete both tasks.',
			tasks: [
				{
					id: 'task1',
					title: 'Task 1',
					recommendedMinutes: 20,
					minWords: 150,
					weightNote: '1/3 of score',
					prompt: 'Summarize the chart.'
				},
				{
					id: 'task2',
					title: 'Task 2',
					recommendedMinutes: 40,
					minWords: 250,
					weightNote: '2/3 of score',
					prompt: 'Discuss urban transit.'
				}
			]
		},
		is_published: true,
		created_at: '2026-01-01T00:00:00Z',
		...overrides
	};
}

function createMemoryIeltsStore(initialExams: IeltsExamRow[] = [makeExam()]): IeltsStore {
	const exams = new Map(initialExams.map((e) => [e.id, e]));
	const submissions = new Map<string, IeltsSubmissionRow>();
	const reviews = new Map<string, IeltsReviewRow>();
	const targets = new Map<string, number>();
	let seq = 1;

	return {
		async listPublishedExams() {
			return { data: [...exams.values()].filter((e) => e.is_published), error: null };
		},
		async listUserSubmissions(userId, limit) {
			const rows = [...submissions.values()].filter((s) => s.user_id === userId).slice(0, limit);
			return { data: rows, error: null };
		},
		async listUserReviewBands(userId) {
			return [...reviews.values()]
				.filter((r) => r.user_id === userId)
				.map((r) => ({ submission_id: r.submission_id, overall_band: r.overall_band }));
		},
		async listUserAttempts() {
			return [];
		},
		async listUserPending(userId) {
			return [...submissions.values()]
				.filter((s) => s.user_id === userId && (s.stage === 'submitted' || s.stage === 'reviewing'))
				.map((s) => ({ skill: s.skill, track: s.track, stage: s.stage as 'submitted' | 'reviewing' }));
		},
		async getUserTargetBand(userId) {
			return targets.get(userId) ?? null;
		},
		async setUserTargetBand(userId, band) {
			targets.set(userId, band);
			return null;
		},
		async clearUserTargetBand(userId) {
			targets.delete(userId);
			return null;
		},
		async getPublishedExamById(examId) {
			const e = exams.get(examId);
			return e?.is_published ? e : null;
		},
		async getExamById(examId) {
			return exams.get(examId) ?? null;
		},
		async getUserSubmissionById(userId, submissionId, examId) {
			const s = submissions.get(submissionId);
			if (!s || s.user_id !== userId) return null;
			if (examId && s.exam_id !== examId) return null;
			return s;
		},
		async getLatestDraftSubmission(userId, examId) {
			return (
				[...submissions.values()].find(
					(s) => s.user_id === userId && s.exam_id === examId && s.stage === 'draft'
				) ?? null
			);
		},
		async getActiveSubmission(userId, examId) {
			return (
				[...submissions.values()].find(
					(s) =>
						s.user_id === userId &&
						s.exam_id === examId &&
						(s.stage === 'submitted' || s.stage === 'reviewing')
				) ?? null
			);
		},
		async getReviewForSubmission(userId, submissionId) {
			return (
				[...reviews.values()].find((r) => r.user_id === userId && r.submission_id === submissionId) ??
				null
			);
		},
		async updateDraftSubmission(params) {
			const existing = submissions.get(params.submissionId);
			if (!existing || existing.user_id !== params.userId || existing.stage !== 'draft') {
				return { id: null, error: null };
			}
			submissions.set(params.submissionId, {
				...existing,
				answers: params.answers,
				word_counts: params.wordCounts,
				elapsed_seconds: params.elapsedSeconds,
				stage: params.targetStage,
				submitted_at: params.submittedAt ?? existing.submitted_at,
				updated_at: new Date().toISOString()
			});
			return { id: params.submissionId, error: null };
		},
		async insertSubmission(params) {
			const id = `sub-${seq++}`;
			const now = new Date().toISOString();
			submissions.set(id, {
				id,
				user_id: params.userId,
				exam_id: params.examId,
				skill: params.skill,
				track: params.track,
				stage: params.stage,
				answers: params.answers,
				word_counts: params.wordCounts,
				elapsed_seconds: params.elapsedSeconds,
				started_at: now,
				submitted_at: params.submittedAt,
				claimed_at: null,
				reviewed_at: null,
				updated_at: now
			});
			return { id, error: null };
		}
	};
}

describe('lib/server/ielts', () => {
	test('persists writing draft with word counts, then submits and locks against further edits', async () => {
		const store = createMemoryIeltsStore();

		const draft = await persistExamSubmission(store, {
			userId: 'user-1',
			examId: 'exam-1',
			submissionId: '',
			requestedTrack: 'general',
			elapsedSecondsRaw: '120',
			answersJsonRaw: JSON.stringify({ task1: 'Public buses reduce traffic.' }),
			targetStage: 'draft'
		});
		expect(draft.ok).toBe(true);
		if (!draft.ok) return;

		const detailDraft = await loadSubmissionDetail(store, 'user-1', draft.submissionId);
		expect(detailDraft?.submission.word_counts).toEqual({ task1: 4 });
		expect(detailDraft?.submission.track).toBe('general');

		const submitted = await persistExamSubmission(store, {
			userId: 'user-1',
			examId: 'exam-1',
			submissionId: draft.submissionId,
			requestedTrack: 'general',
			elapsedSecondsRaw: '300',
			answersJsonRaw: JSON.stringify({ task1: 'Public buses reduce city traffic significantly.' }),
			targetStage: 'submitted'
		});
		expect(submitted.ok).toBe(true);

		// Attempting to overwrite a submitted exam returns 409 conflict
		const locked = await persistExamSubmission(store, {
			userId: 'user-1',
			examId: 'exam-1',
			submissionId: draft.submissionId,
			requestedTrack: 'general',
			elapsedSecondsRaw: '310',
			answersJsonRaw: JSON.stringify({ task1: 'late edit' }),
			targetStage: 'draft'
		});
		expect(locked.ok).toBe(false);
		if (!locked.ok) expect(locked.status).toBe(409);

		// Loading session with a submitted submission ID redirects to submission view
		const session = await loadExamSession(store, 'user-1', 'exam-1', null, draft.submissionId);
		expect(session.status).toBe('redirect_submission');
		expect(session.redirectSubmissionId).toBe(draft.submissionId);
	});

	test('rejects malformed answers JSON with 400', async () => {
		const store = createMemoryIeltsStore();
		const res = await persistExamSubmission(store, {
			userId: 'user-1',
			examId: 'exam-1',
			submissionId: '',
			requestedTrack: 'academic',
			elapsedSecondsRaw: '0',
			answersJsonRaw: '{not-valid-json',
			targetStage: 'draft'
		});
		expect(res.ok).toBe(false);
		if (!res.ok) expect(res.status).toBe(400);
	});

	test('loads workspace summary and validates target band', async () => {
		const store = createMemoryIeltsStore();
		expect((await saveUserTargetBand(store, 'user-1', '7.2')).ok).toBe(false);
		expect((await saveUserTargetBand(store, 'user-1', '7.5')).ok).toBe(true);

		const ws = await loadIeltsWorkspace(store, 'user-1');
		expect(ws.loadError).toBeNull();
		expect(ws.exams).toHaveLength(1);
		expect(ws.target).toBe(7.5);
	});

	test('prevents duplicate drafts and blocks new submissions while an attempt is queued', async () => {
		const store = createMemoryIeltsStore();

		const firstDraft = await persistExamSubmission(store, {
			userId: 'user-1',
			examId: 'exam-1',
			submissionId: '',
			requestedTrack: 'academic',
			elapsedSecondsRaw: '30',
			answersJsonRaw: JSON.stringify({ task1: 'Initial draft', bogusKey: 'dropped' }),
			targetStage: 'draft'
		});
		expect(firstDraft.ok).toBe(true);
		if (!firstDraft.ok) return;

		// Second save with empty submissionId reuses existing draft instead of inserting duplicate
		const secondDraft = await persistExamSubmission(store, {
			userId: 'user-1',
			examId: 'exam-1',
			submissionId: '',
			requestedTrack: 'academic',
			elapsedSecondsRaw: '60',
			answersJsonRaw: JSON.stringify({ task1: 'Updated draft' }),
			targetStage: 'draft'
		});
		expect(secondDraft.ok).toBe(true);
		if (!secondDraft.ok) return;
		expect(secondDraft.submissionId).toBe(firstDraft.submissionId);

		// Submit the draft
		const submitted = await persistExamSubmission(store, {
			userId: 'user-1',
			examId: 'exam-1',
			submissionId: firstDraft.submissionId,
			requestedTrack: 'academic',
			elapsedSecondsRaw: '90',
			answersJsonRaw: JSON.stringify({ task1: 'Final answer' }),
			targetStage: 'submitted'
		});
		expect(submitted.ok).toBe(true);

		// Workspace reports exam status as submitted
		const ws = await loadIeltsWorkspace(store, 'user-1');
		expect(ws.examStatusById['exam-1']?.stage).toBe('submitted');

		// Loading exam session without submissionId redirects to the active submitted attempt
		const session = await loadExamSession(store, 'user-1', 'exam-1', 'academic', null);
		expect(session.status).toBe('redirect_submission');
		expect(session.redirectSubmissionId).toBe(firstDraft.submissionId);

		// Attempting to insert a brand-new submission while queued returns 409
		const dup = await persistExamSubmission(store, {
			userId: 'user-1',
			examId: 'exam-1',
			submissionId: '',
			requestedTrack: 'academic',
			elapsedSecondsRaw: '10',
			answersJsonRaw: JSON.stringify({ task1: 'Duplicate attempt' }),
			targetStage: 'submitted'
		});
		expect(dup.ok).toBe(false);
		if (!dup.ok) expect(dup.status).toBe(409);
	});

	test('rejects oversized answers payloads with 400', async () => {
		const store = createMemoryIeltsStore();
		const res = await persistExamSubmission(store, {
			userId: 'user-1',
			examId: 'exam-1',
			submissionId: '',
			requestedTrack: 'academic',
			elapsedSecondsRaw: '0',
			answersJsonRaw: JSON.stringify({ task1: 'x'.repeat(210_000) }),
			targetStage: 'draft'
		});
		expect(res.ok).toBe(false);
		if (!res.ok) expect(res.status).toBe(400);
	});
});

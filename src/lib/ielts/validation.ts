import type {
	IeltsExamPayload,
	IeltsExamTrack,
	IeltsSkill,
	PublishExamBundle,
	PublishReviewInput,
	SubmissionStage
} from './types';

const VALID_SKILLS = new Set<IeltsSkill>(['reading', 'writing', 'listening']);
const VALID_EXAM_TRACKS = new Set<IeltsExamTrack>(['academic', 'general', 'shared']);
const VALID_STAGES = new Set<SubmissionStage>(['draft', 'submitted', 'reviewing', 'reviewed']);

export function isValidSkill(value: unknown): value is IeltsSkill {
	return typeof value === 'string' && VALID_SKILLS.has(value as IeltsSkill);
}

export function isValidExamTrack(value: unknown): value is IeltsExamTrack {
	return typeof value === 'string' && VALID_EXAM_TRACKS.has(value as IeltsExamTrack);
}

export function isValidStage(value: unknown): value is SubmissionStage {
	return typeof value === 'string' && VALID_STAGES.has(value as SubmissionStage);
}

export function isValidBandScore(value: unknown): value is number {
	if (typeof value !== 'number' || !Number.isFinite(value)) return false;
	if (value < 0 || value > 9) return false;
	// Must be in 0.5 increments
	return Math.round(value * 2) === value * 2;
}

export function countWords(text: string): number {
	const trimmed = text.trim();
	if (!trimmed) return 0;
	return trimmed.split(/\s+/).length;
}

export function computeQuestionCount(payload: IeltsExamPayload): number {
	if (payload.kind === 'reading') {
		return payload.passages.reduce((sum, p) => sum + p.questions.length, 0);
	}
	if (payload.kind === 'listening') {
		return payload.parts.reduce((sum, p) => sum + p.questions.length, 0);
	}
	return payload.tasks.length;
}

export function validatePublishExamBundle(input: unknown): {
	ok: boolean;
	errors: string[];
	bundle?: PublishExamBundle;
} {
	const errors: string[] = [];
	if (!input || typeof input !== 'object') {
		return { ok: false, errors: ['Exam bundle must be a JSON object'] };
	}

	const raw = input as Record<string, unknown>;
	if (typeof raw.slug !== 'string' || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(raw.slug.trim())) {
		errors.push('slug must be a non-empty kebab-case string');
	}
	if (typeof raw.topic_fingerprint !== 'string' || raw.topic_fingerprint.trim().length < 6) {
		errors.push('topic_fingerprint must be a string of at least 6 characters');
	}
	if (typeof raw.title !== 'string' || raw.title.trim().length < 4) {
		errors.push('title must be a non-empty string');
	}
	if (!isValidSkill(raw.skill)) {
		errors.push('skill must be one of: reading, writing, listening');
	}
	if (!isValidExamTrack(raw.track)) {
		errors.push('track must be one of: academic, general, shared');
	}
	if (
		typeof raw.duration_minutes !== 'number' ||
		!Number.isInteger(raw.duration_minutes) ||
		raw.duration_minutes <= 0 ||
		raw.duration_minutes > 180
	) {
		errors.push('duration_minutes must be an integer between 1 and 180');
	}

	const payload = raw.payload as Record<string, unknown> | undefined;
	if (!payload || typeof payload !== 'object') {
		errors.push('payload must be an object');
	} else if (payload.kind !== raw.skill) {
		errors.push('payload.kind must match top-level skill');
	} else if (payload.kind === 'reading') {
		if (!Array.isArray(payload.passages) || payload.passages.length === 0) {
			errors.push('reading payload must include at least one passage');
		}
	} else if (payload.kind === 'writing') {
		if (!Array.isArray(payload.tasks) || payload.tasks.length !== 2) {
			errors.push('writing payload must include exactly 2 tasks (task1 and task2)');
		}
	} else if (payload.kind === 'listening') {
		if (!Array.isArray(payload.parts) || payload.parts.length === 0) {
			errors.push('listening payload must include at least one part');
		}
	}

	const answerKey = raw.answer_key as Record<string, unknown> | undefined;
	if (!answerKey || typeof answerKey !== 'object' || typeof answerKey.answers !== 'object') {
		errors.push('answer_key must be an object containing an answers map');
	}

	if (errors.length > 0) {
		return { ok: false, errors };
	}

	return { ok: true, errors: [], bundle: raw as unknown as PublishExamBundle };
}

export function validatePublishReviewInput(input: unknown): {
	ok: boolean;
	errors: string[];
	review?: PublishReviewInput;
} {
	const errors: string[] = [];
	if (!input || typeof input !== 'object') {
		return { ok: false, errors: ['Review payload must be a JSON object'] };
	}

	const raw = input as Record<string, unknown>;
	if (typeof raw.submission_id !== 'string' || raw.submission_id.trim().length < 8) {
		errors.push('submission_id must be a valid UUID string');
	}
	if (!isValidBandScore(raw.overall_band)) {
		errors.push('overall_band must be a number between 0.0 and 9.0 in 0.5 increments');
	}
	if (typeof raw.summary !== 'string' || raw.summary.trim().length < 10) {
		errors.push('summary must be a non-empty string (at least 10 characters)');
	}
	if (!Array.isArray(raw.strengths)) {
		errors.push('strengths must be an array of strings');
	}
	if (!Array.isArray(raw.improvements) || raw.improvements.length === 0) {
		errors.push('improvements must be a non-empty array of actionable strings');
	}
	if (raw.criteria_scores !== undefined) {
		if (!raw.criteria_scores || typeof raw.criteria_scores !== 'object') {
			errors.push('criteria_scores must be an object');
		} else {
			for (const [k, v] of Object.entries(raw.criteria_scores as Record<string, unknown>)) {
				const entry = v as Record<string, unknown> | null;
				if (!entry || !isValidBandScore(entry.band) || typeof entry.comment !== 'string') {
					errors.push(`criteria_scores.${k} must have a valid 0.5-step band and comment`);
				}
			}
		}
	}

	if (errors.length > 0) {
		return { ok: false, errors };
	}

	return { ok: true, errors: [], review: raw as unknown as PublishReviewInput };
}

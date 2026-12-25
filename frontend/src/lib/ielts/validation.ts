import { rawToBand } from './scoring';
import type {
	IeltsExamPayload,
	IeltsExamTrack,
	IeltsSkill,
	IeltsTrack,
	PublishExamBundle,
	PublishReviewInput,
	SubmissionStage
} from './types';

const RAW_HTML_PATTERN = /<\s*\/?\s*[a-z][a-z0-9-]*\b[^>]*>|<\s*script\b/i;

export function containsRawHtml(value: string): boolean {
	return RAW_HTML_PATTERN.test(value);
}

const VALID_SKILLS = new Set<IeltsSkill>(['reading', 'writing', 'listening']);
const VALID_EXAM_TRACKS = new Set<IeltsExamTrack>(['academic', 'general', 'shared']);
const VALID_STAGES = new Set<SubmissionStage>(['draft', 'submitted', 'reviewing', 'reviewed']);
const VALID_PRIORITIES = new Set(['high', 'medium', 'low']);
const VALID_ERROR_CAUSES = new Set([
	'paraphrase',
	'false_vs_ng',
	'spelling',
	'word_limit',
	'distractor',
	'blank',
	'other'
]);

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

export const MIN_DIFFICULTY_BAND = 4.0;
export const MAX_DIFFICULTY_BAND = 9.0;

/** Formats a difficulty range for display, e.g. "Band 5.5-6.5" or "Band 6.0" when min equals max. */
export function formatDifficulty(min: number | null | undefined, max: number | null | undefined): string | null {
	if (typeof min !== 'number' || typeof max !== 'number') return null;
	const f = (n: number) => n.toFixed(1);
	return min === max ? `Band ${f(min)}` : `Band ${f(min)}-${f(max)}`;
}

/** Returns an error message, or null when `value` is a valid { min, max } band range in 0.5 steps. */
export function validateDifficulty(value: unknown): string | null {
	if (!value || typeof value !== 'object') {
		return 'difficulty must be an object like { "min": 5.5, "max": 6.5 }';
	}
	const { min, max } = value as Record<string, unknown>;
	for (const [name, v] of [['min', min], ['max', max]] as const) {
		if (typeof v !== 'number' || !Number.isFinite(v)) return `difficulty.${name} must be a number`;
		if (v < MIN_DIFFICULTY_BAND || v > MAX_DIFFICULTY_BAND) {
			return `difficulty.${name} must be between ${MIN_DIFFICULTY_BAND} and ${MAX_DIFFICULTY_BAND}`;
		}
		if (Math.round(v * 2) !== v * 2) return `difficulty.${name} must be in 0.5 steps`;
	}
	if ((min as number) > (max as number)) return 'difficulty.min must not be greater than difficulty.max';
	return null;
}

/** Parses a user-entered target band. Returns the band, or an error message. */
export function parseTargetBand(raw: unknown): { band: number } | { error: string } {
	const n = typeof raw === 'number' ? raw : Number(String(raw ?? '').trim());
	if (!Number.isFinite(n) || String(raw ?? '').trim() === '') return { error: 'Enter a band between 4.0 and 9.0.' };
	if (n < MIN_DIFFICULTY_BAND || n > MAX_DIFFICULTY_BAND) return { error: 'Target must be between 4.0 and 9.0.' };
	if (Math.round(n * 2) !== n * 2) return { error: 'Target must be in 0.5 steps, for example 6.5.' };
	return { band: n };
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

	const difficultyError = validateDifficulty(raw.difficulty);
	if (difficultyError) errors.push(difficultyError);
	const rubric = raw.rubric_notes as Record<string, unknown> | undefined;
	const rationale = rubric?.difficulty_rationale;
	if (typeof rationale !== 'string' || rationale.trim().length < 10) {
		errors.push('rubric_notes.difficulty_rationale must explain the difficulty range (at least 10 characters)');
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

export interface ReviewValidationContext {
	skill?: IeltsSkill;
	track?: IeltsTrack;
	privateKeyPhrases?: string[];
}

export function validatePublishReviewInput(
	input: unknown,
	context?: ReviewValidationContext
): {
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
	} else if (containsRawHtml(raw.summary)) {
		errors.push('summary must not contain raw HTML tags');
	}
	if (!Array.isArray(raw.strengths)) {
		errors.push('strengths must be an array of strings');
	} else {
		for (let i = 0; i < raw.strengths.length; i++) {
			const s = raw.strengths[i];
			if (typeof s !== 'string' || containsRawHtml(s)) {
				errors.push(`strengths[${i}] must be plain text without raw HTML`);
			}
		}
	}
	if (!Array.isArray(raw.improvements) || raw.improvements.length === 0) {
		errors.push('improvements must be a non-empty array of actionable strings');
	} else {
		for (let i = 0; i < raw.improvements.length; i++) {
			const imp = raw.improvements[i];
			if (typeof imp !== 'string' || imp.trim().length === 0 || containsRawHtml(imp)) {
				errors.push(`improvements[${i}] must be non-empty plain text without raw HTML`);
			}
		}
	}
	if (raw.criteria_scores !== undefined) {
		if (!raw.criteria_scores || typeof raw.criteria_scores !== 'object') {
			errors.push('criteria_scores must be an object');
		} else {
			for (const [k, v] of Object.entries(raw.criteria_scores as Record<string, unknown>)) {
				const entry = v as Record<string, unknown> | null;
				if (!entry || !isValidBandScore(entry.band) || typeof entry.comment !== 'string') {
					errors.push(`criteria_scores.${k} must have a valid 0.5-step band and comment`);
				} else if (containsRawHtml(entry.comment)) {
					errors.push(`criteria_scores.${k}.comment must not contain raw HTML`);
				}
			}
		}
	}
	if (Array.isArray(raw.item_feedback)) {
		const seenIds = new Set<string>();
		for (let i = 0; i < raw.item_feedback.length; i++) {
			const item = raw.item_feedback[i] as Record<string, unknown> | null;
			const qid = typeof item?.questionId === 'string' ? item.questionId.trim() : '';
			if (!qid) {
				errors.push(`item_feedback[${i}].questionId must be a non-empty string`);
			} else if (seenIds.has(qid)) {
				errors.push(`item_feedback[${i}].questionId "${qid}" is duplicated`);
			} else {
				seenIds.add(qid);
			}
			if (item && typeof item.note === 'string' && containsRawHtml(item.note)) {
				errors.push(`item_feedback[${i}].note must not contain raw HTML`);
			}
			if (item?.errorCause !== undefined && !VALID_ERROR_CAUSES.has(String(item.errorCause))) {
				errors.push(`item_feedback[${i}].errorCause is not a recognized error cause`);
			}
		}
	}
	if (raw.suggestions !== undefined) {
		if (!Array.isArray(raw.suggestions)) {
			errors.push('suggestions must be an array');
		} else {
			for (let i = 0; i < raw.suggestions.length; i++) {
				const s = raw.suggestions[i] as Record<string, unknown> | null;
				if (!s || typeof s !== 'object') {
					errors.push(`suggestions[${i}] must be an object`);
					continue;
				}
				if (!VALID_PRIORITIES.has(String(s.priority))) {
					errors.push(`suggestions[${i}].priority must be high, medium, or low`);
				}
				for (const field of ['target', 'original', 'rewrite', 'reason', 'practiceTask'] as const) {
					const val = s[field];
					if (typeof val !== 'string' || val.trim().length === 0) {
						errors.push(`suggestions[${i}].${field} must be a non-empty string`);
					} else if (containsRawHtml(val)) {
						errors.push(`suggestions[${i}].${field} must not contain raw HTML`);
					}
				}
				if (s.taskId !== undefined && s.taskId !== 'task1' && s.taskId !== 'task2') {
					errors.push(`suggestions[${i}].taskId must be task1 or task2`);
				}
			}
		}
	}

	// Deterministic raw-to-band cross-check for objective Reading & Listening reviews
	if (
		context?.skill &&
		(context.skill === 'reading' || context.skill === 'listening') &&
		typeof raw.raw_score === 'number' &&
		Number.isFinite(raw.raw_score) &&
		isValidBandScore(raw.overall_band)
	) {
		const maxScore = typeof raw.max_score === 'number' && raw.max_score > 0 ? raw.max_score : 40;
		const expected = rawToBand(raw.raw_score, context.skill, context.track ?? 'academic', maxScore);
		if (raw.overall_band !== expected) {
			errors.push(
				`overall_band (${raw.overall_band}) does not match deterministic ${context.skill} (${context.track ?? 'academic'}) band ${expected} for raw_score ${raw.raw_score}/${maxScore}`
			);
		}
	}

	// Optional private-key leak check across all student-visible review fields
	if (context?.privateKeyPhrases && context.privateKeyPhrases.length > 0) {
		const parts: string[] = [];
		if (typeof raw.summary === 'string') parts.push(raw.summary);
		if (Array.isArray(raw.strengths)) {
			for (const s of raw.strengths) if (typeof s === 'string') parts.push(s);
		}
		if (Array.isArray(raw.improvements)) {
			for (const s of raw.improvements) if (typeof s === 'string') parts.push(s);
		}
		if (raw.criteria_scores && typeof raw.criteria_scores === 'object') {
			for (const v of Object.values(raw.criteria_scores as Record<string, unknown>)) {
				const comment = (v as { comment?: unknown } | null)?.comment;
				if (typeof comment === 'string') parts.push(comment);
			}
		}
		if (Array.isArray(raw.item_feedback)) {
			for (const item of raw.item_feedback) {
				const note = (item as { note?: unknown } | null)?.note;
				if (typeof note === 'string') parts.push(note);
			}
		}
		if (Array.isArray(raw.suggestions)) {
			for (const s of raw.suggestions) {
				if (!s || typeof s !== 'object') continue;
				const rec = s as Record<string, unknown>;
				for (const f of ['target', 'original', 'rewrite', 'reason', 'practiceTask']) {
					if (typeof rec[f] === 'string') parts.push(rec[f] as string);
				}
			}
		}
		const studentVisible = parts.join('\n').toLowerCase();
		for (const phrase of context.privateKeyPhrases) {
			const clean = phrase.trim().toLowerCase();
			if (clean.length >= 16 && studentVisible.includes(clean)) {
				errors.push('student-visible review fields must not leak private rubric notes or answer keys');
				break;
			}
		}
	}

	if (errors.length > 0) {
		return { ok: false, errors };
	}

	return { ok: true, errors: [], review: raw as unknown as PublishReviewInput };
}

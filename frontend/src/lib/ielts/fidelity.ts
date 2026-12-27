import type { IeltsExamPayload, IeltsTrack, QuestionKind } from './types';
import { getWritingStructuresForTask } from './writing-structures';

export interface Range {
	min: number;
	max: number;
}

export interface StyleProfile {
	skill: 'reading' | 'writing' | 'listening';
	track: 'academic' | 'general' | 'shared';
	built_on: string; // YYYY-MM-DD
	queries: string[];
	sources: { url: string; title?: string; retrieved: string }[];
	structure: {
		total_questions?: Range;
		text_count?: Range;
		/** Combined length of all texts (reading passages or listening scripts). */
		total_words?: Range;
		/** Words per passage (reading) or per part script (listening). */
		words_per_text?: Range;
		questions_per_text?: Range;
		/** Allowed count of each question kind across the exam. Kinds not listed are unrestricted. */
		question_kinds?: Partial<Record<QuestionKind, Range>>;
		/** Instruction phrases typical of the real test. Missing phrases only produce warnings. */
		instruction_phrases?: string[];
		/** Writing only. */
		writing?: {
			task1_min_words: number;
			task2_min_words: number;
			task1_needs_visual?: boolean;
			task1_bullet_points?: number;
		};
	};
}

export interface FidelityResult {
	ok: boolean;
	errors: string[];
	warnings: string[];
	overlap: { sharedShingles: number; examples: string[] };
}

export const SHINGLE_SIZE = 8;
export const MAX_SHARED_SHINGLES = 2;
export const PROFILE_MAX_AGE_DAYS = 90;

const wordsOf = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;
const inRange = (n: number, r: Range) => n >= r.min && n <= r.max;

export function profileAgeDays(profile: Pick<StyleProfile, 'built_on'>, now = new Date()): number {
	return Math.floor((now.getTime() - Date.parse(profile.built_on)) / 86_400_000);
}

export function normalizeWords(text: string): string[] {
	return text
		.toLowerCase()
		.replace(/[^\p{L}\p{N}\s'-]/gu, ' ')
		.split(/\s+/)
		.filter(Boolean);
}

export function shingles(text: string, size = SHINGLE_SIZE): Set<string> {
	const w = normalizeWords(text);
	const out = new Set<string>();
	for (let i = 0; i + size <= w.length; i++) out.add(w.slice(i, i + size).join(' '));
	return out;
}

/** Content text that must be original. Instruction wording is excluded on purpose. */
export function contentTexts(payload: IeltsExamPayload): string[] {
	const out: string[] = [];
	if (payload.kind === 'reading') {
		for (const p of payload.passages) {
			out.push(p.title, ...p.paragraphs);
			for (const q of p.questions) out.push(q.prompt, ...(q.options ?? []));
		}
	} else if (payload.kind === 'listening') {
		for (const part of payload.parts) {
			out.push(...part.scriptSegments.map((s) => s.text));
			for (const q of part.questions) out.push(q.prompt, ...(q.options ?? []));
		}
	} else {
		for (const t of payload.tasks) out.push(t.prompt, t.visualDataSummary ?? '', ...(t.bulletPoints ?? []));
	}
	return out.filter(Boolean);
}

export function checkOverlap(payload: IeltsExamPayload, sourceTexts: string[]) {
	const source = new Set<string>();
	for (const t of sourceTexts) for (const s of shingles(t)) source.add(s);
	const shared: string[] = [];
	for (const text of contentTexts(payload)) {
		for (const s of shingles(text)) if (source.has(s)) shared.push(s);
	}
	return { sharedShingles: shared.length, examples: shared.slice(0, 3) };
}

export function checkFidelity(
	bundle: { skill: string; track: string; payload: IeltsExamPayload },
	profile: StyleProfile,
	sourceTexts: string[] = []
): FidelityResult {
	const errors: string[] = [];
	const warnings: string[] = [];
	const st = profile.structure;
	const payload = bundle.payload;

	if (bundle.skill !== profile.skill) errors.push(`bundle skill ${bundle.skill} does not match profile skill ${profile.skill}`);
	if (profile.track !== 'shared' && bundle.track !== profile.track) {
		errors.push(`bundle track ${bundle.track} does not match profile track ${profile.track}`);
	}

	if (payload.kind === 'reading' || payload.kind === 'listening') {
		const units =
			payload.kind === 'reading'
				? payload.passages.map((p) => ({ id: p.id, words: p.paragraphs.reduce((a, s) => a + wordsOf(s), 0), questions: p.questions }))
				: payload.parts.map((p) => ({ id: p.id, words: p.scriptSegments.reduce((a, s) => a + wordsOf(s.text), 0), questions: p.questions }));
		const total = units.reduce((a, u) => a + u.questions.length, 0);
		const totalWords = units.reduce((a, u) => a + u.words, 0);

		if (st.total_questions && !inRange(total, st.total_questions)) {
			errors.push(`total questions ${total} outside ${st.total_questions.min}-${st.total_questions.max}`);
		}
		if (st.total_words && !inRange(totalWords, st.total_words)) {
			errors.push(`total text length ${totalWords} words outside ${st.total_words.min}-${st.total_words.max}`);
		}
		if (st.text_count && !inRange(units.length, st.text_count)) {
			errors.push(`text count ${units.length} outside ${st.text_count.min}-${st.text_count.max}`);
		}
		for (const u of units) {
			if (st.words_per_text && !inRange(u.words, st.words_per_text)) {
				errors.push(`${u.id}: ${u.words} words outside ${st.words_per_text.min}-${st.words_per_text.max}`);
			}
			if (st.questions_per_text && !inRange(u.questions.length, st.questions_per_text)) {
				errors.push(`${u.id}: ${u.questions.length} questions outside ${st.questions_per_text.min}-${st.questions_per_text.max}`);
			}
		}
		const kindCounts: Record<string, number> = {};
		for (const u of units) for (const q of u.questions) kindCounts[q.kind] = (kindCounts[q.kind] ?? 0) + 1;
		for (const [kind, range] of Object.entries(st.question_kinds ?? {}) as [QuestionKind, Range][]) {
			const n = kindCounts[kind] ?? 0;
			if (!inRange(n, range)) errors.push(`${kind} questions: ${n} outside ${range.min}-${range.max}`);
		}
		const instructionText = [
			payload.instructions,
			...units.flatMap((u) => u.questions.map((q) => `${q.instruction ?? ''} ${q.wordLimit ?? ''}`))
		]
			.join(' ')
			.toLowerCase();
		for (const phrase of st.instruction_phrases ?? []) {
			if (!instructionText.includes(phrase.toLowerCase())) warnings.push(`instruction phrase not found: "${phrase}"`);
		}
	} else if (st.writing) {
		const [t1, t2] = payload.tasks;
		if (t1.minWords < st.writing.task1_min_words) errors.push(`task1 minWords ${t1.minWords} below ${st.writing.task1_min_words}`);
		if (t2.minWords < st.writing.task2_min_words) errors.push(`task2 minWords ${t2.minWords} below ${st.writing.task2_min_words}`);
		if (st.writing.task1_needs_visual && !t1.visualDataSummary) errors.push('task1 needs visualDataSummary');
		if (st.writing.task1_bullet_points && (t1.bulletPoints?.length ?? 0) !== st.writing.task1_bullet_points) {
			errors.push(`task1 needs exactly ${st.writing.task1_bullet_points} bullet points`);
		}
		if (!t1.antiTemplateReminder || !t2.antiTemplateReminder) errors.push('both tasks need antiTemplateReminder');
		const track: IeltsTrack = bundle.track === 'general' ? 'general' : 'academic';
		for (const t of payload.tasks) {
			if (!t.structureSuggestion) {
				warnings.push(`${t.id} has no structureSuggestion; UI will fall back to heuristic theme detection`);
				continue;
			}
			const allowedThemes = getWritingStructuresForTask(t, track).map((g) => g.id);
			if (!allowedThemes.includes(t.structureSuggestion.theme)) {
				errors.push(
					`${t.id}.structureSuggestion.theme "${t.structureSuggestion.theme}" is not valid for ${track} ${t.id} (expected: ${allowedThemes.join(', ')})`
				);
			}
			const validSteps =
				Array.isArray(t.structureSuggestion.steps) &&
				t.structureSuggestion.steps.length >= 3 &&
				t.structureSuggestion.steps.every(
					(s) =>
						s &&
						typeof s.label === 'string' &&
						s.label.trim().length > 0 &&
						typeof s.detail === 'string' &&
						s.detail.trim().length > 0
				);
			if (!validSteps) {
				errors.push(`${t.id}.structureSuggestion.steps must include at least 3 non-empty { label, detail } items`);
			}
		}
	} else {
		warnings.push('profile has no writing structure to check');
	}

	const overlap = checkOverlap(payload, sourceTexts);
	if (overlap.sharedShingles > MAX_SHARED_SHINGLES) {
		errors.push(
			`${overlap.sharedShingles} ${SHINGLE_SIZE}-word sequences are shared with cached sources (limit ${MAX_SHARED_SHINGLES}); rewrite the copied text. Example: "${overlap.examples[0]}"`
		);
	}

	return { ok: errors.length === 0, errors, warnings, overlap };
}

export const HIGH_BAND_TRAITS = new Set([
	'cross_paragraph_inference',
	'heavy_paraphrase',
	'close_distractor',
	'writer_attitude',
	'negation_trap'
]);

/**
 * Enforces Band 7.0-9.0 cognitive-trait authoring criteria in rubric_notes.
 */
export function checkHighBandTraits(bundle: {
	skill: string;
	difficulty?: { min: number; max: number };
	rubric_notes?: Record<string, unknown>;
}): string[] {
	if (!bundle.difficulty || bundle.difficulty.min < 7.0) return [];
	const traits = bundle.rubric_notes?.difficulty_traits;
	const errors: string[] = [];
	if (!traits || typeof traits !== 'object') {
		errors.push('Band 7.0-9.0 exams must declare rubric_notes.difficulty_traits');
		return errors;
	}
	const entries = Object.entries(traits as Record<string, unknown>).filter(([, v]) =>
		Array.isArray(v)
			? v.some((t) => HIGH_BAND_TRAITS.has(String(t)))
			: HIGH_BAND_TRAITS.has(String(v))
	);
	const minRequired = bundle.skill === 'writing' ? 2 : 4;
	if (entries.length < minRequired) {
		errors.push(
			`Band 7.0-9.0 ${bundle.skill} exam requires at least ${minRequired} items/tasks tagged with high-band cognitive traits (found ${entries.length})`
		);
	}
	return errors;
}

/**
 * Checks a draft exam against already-published exams for lexical shingle overlap
 * and topic-keyword Jaccard similarity.
 */
export function checkCrossExamSimilarity(
	draft: { slug: string; topic_fingerprint: string; payload: IeltsExamPayload },
	published: Array<{ slug: string; topic_fingerprint: string; payload?: IeltsExamPayload }>
): { errors: string[]; warnings: string[] } {
	const errors: string[] = [];
	const warnings: string[] = [];
	const draftTokens = new Set(normalizeWords(draft.topic_fingerprint));

	for (const ex of published) {
		if (ex.slug === draft.slug) continue;
		const otherTokens = new Set(normalizeWords(ex.topic_fingerprint));
		const intersection = [...draftTokens].filter((t) => otherTokens.has(t)).length;
		const union = new Set([...draftTokens, ...otherTokens]).size;
		const jaccard = union > 0 ? intersection / union : 0;
		if (jaccard >= 0.65) {
			errors.push(`topic_fingerprint too similar (${Math.round(jaccard * 100)}%) to published exam "${ex.slug}"`);
		}
		if (ex.payload) {
			const overlap = checkOverlap(draft.payload, contentTexts(ex.payload));
			if (overlap.sharedShingles > MAX_SHARED_SHINGLES) {
				errors.push(
					`shares ${overlap.sharedShingles} ${SHINGLE_SIZE}-word shingles with published exam "${ex.slug}"`
				);
			}
		}
	}

	return { errors, warnings };
}

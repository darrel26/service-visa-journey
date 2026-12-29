import { containsRawHtml } from '#lib/ielts/validation.ts';
import { MAX_VOCAB_CARDS, type VocabCardInput } from './types';

const IPA = /^\/[^/<>]{1,80}\/$/;

function escapeRegExp(value: string): string {
	return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function stem(word: string): string {
	return word.length > 4 ? word.replace(/(ing|ed|es|s|e|y)$/, '') : word;
}

/** Matches the term and its common inflections (mitigate -> mitigating). */
function termPattern(term: string): RegExp | null {
	const words = term.toLowerCase().match(/[a-z0-9'-]+/g);
	if (!words || words.length === 0) return null;
	const source = words.map((w) => `${escapeRegExp(stem(w))}[a-z0-9'-]*`).join('[^a-z0-9]+');
	return new RegExp(source, 'i');
}

export interface HighlightSegment {
	text: string;
	match: boolean;
}

/** Splits `example` into plain-text segments, flagging the term. Never returns HTML. */
export function highlightTerm(example: string, term: string): HighlightSegment[] {
	const pattern = termPattern(term);
	const m = pattern ? pattern.exec(example) : null;
	if (!m) return [{ text: example, match: false }];
	const out: HighlightSegment[] = [];
	if (m.index > 0) out.push({ text: example.slice(0, m.index), match: false });
	out.push({ text: m[0], match: true });
	const end = m.index + m[0].length;
	if (end < example.length) out.push({ text: example.slice(end), match: false });
	return out;
}

export interface VocabValidationOptions {
	/** Private answer-key strings; any >=16-char string found in card text is a leak. */
	forbiddenSources?: string[];
}

function field(
	errors: string[],
	label: string,
	value: unknown,
	max: number,
	required: boolean
): string | undefined {
	if (value === undefined || value === null || value === '') {
		if (required) errors.push(`${label} is required`);
		return undefined;
	}
	if (typeof value !== 'string') {
		errors.push(`${label} must be a non-empty string`);
		return undefined;
	}
	const trimmed = value.trim();
	if (trimmed.length === 0) {
		errors.push(`${label} must be a non-empty string`);
		return undefined;
	}
	if (trimmed.length > max) errors.push(`${label} must be at most ${max} characters`);
	if (containsRawHtml(trimmed)) errors.push(`${label} must not contain raw HTML tags`);
	return trimmed;
}

export function validateVocabCards(
	input: unknown,
	options: VocabValidationOptions = {}
): { ok: boolean; errors: string[]; cards: VocabCardInput[] } {
	const errors: string[] = [];
	const cards: VocabCardInput[] = [];
	if (!Array.isArray(input)) {
		return { ok: false, errors: ['vocab_cards must be an array'], cards };
	}
	if (input.length > MAX_VOCAB_CARDS) {
		errors.push(`vocab_cards must have at most ${MAX_VOCAB_CARDS} items`);
	}
	const forbidden = (options.forbiddenSources ?? [])
		.map((s) => s.trim().toLowerCase())
		.filter((s) => s.length >= 16);
	const seen = new Set<string>();

	input.forEach((c, i) => {
		const label = `vocab_cards[${i}]`;
		if (!c || typeof c !== 'object') {
			errors.push(`${label} must be an object`);
			return;
		}
		const raw = c as Record<string, unknown>;
		const term = field(errors, `${label}.term`, raw.term, 60, true);
		const partOfSpeech = field(errors, `${label}.part_of_speech`, raw.part_of_speech, 40, true);
		const meaning = field(errors, `${label}.meaning`, raw.meaning, 200, true);
		const example = field(errors, `${label}.example`, raw.example, 240, true);
		const ipa = field(errors, `${label}.ipa`, raw.ipa, 82, false);
		const usageNote = field(errors, `${label}.usage_note`, raw.usage_note, 300, false);
		const sourceRef = field(errors, `${label}.source_ref`, raw.source_ref, 60, false);

		if (ipa !== undefined && !IPA.test(ipa)) {
			errors.push(`${label}.ipa must be wrapped in slashes, e.g. /ˈmɪtɪɡeɪt/`);
		}
		if (term !== undefined) {
			const key = term.trim().toLowerCase();
			if (seen.has(key)) errors.push(`${label}.term "${term}" is duplicated`);
			seen.add(key);
			if (example !== undefined) {
				const pattern = termPattern(term);
				if (!pattern || !pattern.test(example)) {
					errors.push(`${label}.example must contain the term "${term}"`);
				}
			}
		}
		const visible = [term, partOfSpeech, meaning, example, ipa, usageNote, sourceRef]
			.filter((v): v is string => typeof v === 'string')
			.join('\n')
			.toLowerCase();
		for (const f of forbidden) {
			if (visible.includes(f)) {
				errors.push(`${label} must not copy private answer-key text`);
				break;
			}
		}
		if (term && partOfSpeech && meaning && example) {
			cards.push({
				term,
				partOfSpeech,
				meaning,
				example,
				...(ipa !== undefined ? { ipa } : {}),
				...(usageNote !== undefined ? { usageNote } : {}),
				...(sourceRef !== undefined ? { sourceRef } : {})
			});
		}
	});

	return errors.length > 0 ? { ok: false, errors, cards: [] } : { ok: true, errors: [], cards };
}

import { containsRawHtml } from '../validation';
import type { FlashcardDeckInput, FlashcardInput, FlashcardRating, FlashcardTrack } from './types';
import { FLASHCARD_RATINGS } from './types';

const TRACKS = new Set<FlashcardTrack>(['academic', 'general', 'both']);
const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const IPA = /^\/[^/<>]{1,80}\/$/;

export function isFlashcardRating(value: unknown): value is FlashcardRating {
	return typeof value === 'string' && (FLASHCARD_RATINGS as readonly string[]).includes(value);
}

function text(
	errors: string[],
	label: string,
	value: unknown,
	max: number,
	required: boolean
): string | undefined {
	if (value === undefined || value === null) {
		if (required) errors.push(`${label} is required`);
		return undefined;
	}
	if (typeof value !== 'string' || (required && value.trim().length === 0)) {
		errors.push(`${label} must be a non-empty string`);
		return undefined;
	}
	if (value.length > max) errors.push(`${label} must be at most ${max} characters`);
	if (containsRawHtml(value)) errors.push(`${label} must not contain raw HTML tags`);
	return value;
}

export function validateFlashcardDeck(input: unknown): {
	ok: boolean;
	errors: string[];
	deck?: FlashcardDeckInput;
} {
	const errors: string[] = [];
	if (!input || typeof input !== 'object') {
		return { ok: false, errors: ['Deck payload must be a JSON object'] };
	}
	const raw = input as Record<string, unknown>;

	if (typeof raw.slug !== 'string' || !SLUG.test(raw.slug) || raw.slug.length > 80) {
		errors.push('slug must be lowercase kebab-case (max 80 characters)');
	}
	const title = text(errors, 'title', raw.title, 120, true);
	const description = text(errors, 'description', raw.description ?? '', 500, false) ?? '';
	if (typeof raw.track !== 'string' || !TRACKS.has(raw.track as FlashcardTrack)) {
		errors.push('track must be academic, general or both');
	}

	const cards: FlashcardInput[] = [];
	if (!Array.isArray(raw.cards) || raw.cards.length === 0) {
		errors.push('cards must be a non-empty array');
	} else {
		const seen = new Set<number>();
		raw.cards.forEach((c, i) => {
			const label = `cards[${i}]`;
			if (!c || typeof c !== 'object') {
				errors.push(`${label} must be an object`);
				return;
			}
			const card = c as Record<string, unknown>;
			if (!Number.isInteger(card.position) || (card.position as number) < 0) {
				errors.push(`${label}.position must be a non-negative integer`);
			} else if (seen.has(card.position as number)) {
				errors.push(`${label}.position ${card.position} is duplicated`);
			} else {
				seen.add(card.position as number);
			}
			const front = text(errors, `${label}.front`, card.front, 500, true);
			const back = text(errors, `${label}.back`, card.back, 1000, true);
			const example = text(errors, `${label}.example`, card.example, 500, false);
			const ipa = text(errors, `${label}.ipa`, card.ipa, 82, false);
			const partOfSpeech = text(
				errors,
				`${label}.partOfSpeech`,
				card.partOfSpeech ?? card.part_of_speech,
				40,
				false
			);
			const usageNote = text(
				errors,
				`${label}.usageNote`,
				card.usageNote ?? card.usage_note,
				300,
				false
			);
			const sourceRef = text(
				errors,
				`${label}.sourceRef`,
				card.sourceRef ?? card.source_ref,
				60,
				false
			);
			if (ipa !== undefined && !IPA.test(ipa)) {
				errors.push(`${label}.ipa must be wrapped in slashes, e.g. /ˈmɪtɪɡeɪt/`);
			}
			if (front !== undefined && back !== undefined) {
				cards.push({
					position: card.position as number,
					front,
					back,
					...(example !== undefined ? { example } : {}),
					...(ipa !== undefined ? { ipa } : {}),
					...(partOfSpeech !== undefined ? { partOfSpeech } : {}),
					...(usageNote !== undefined ? { usageNote } : {}),
					...(sourceRef !== undefined ? { sourceRef } : {})
				});
			}
		});
	}

	if (errors.length > 0) return { ok: false, errors };
	return {
		ok: true,
		errors: [],
		deck: {
			slug: raw.slug as string,
			title: title as string,
			track: raw.track as FlashcardTrack,
			description,
			cards
		}
	};
}

export type FlashcardTrack = 'academic' | 'general' | 'both';
export type FlashcardRating = 'again' | 'hard' | 'good' | 'easy';

export const FLASHCARD_RATINGS: readonly FlashcardRating[] = ['again', 'hard', 'good', 'easy'];

export interface FlashcardInput {
	position: number;
	front: string;
	back: string;
	example?: string;
	/** Pronunciation in IPA, wrapped in slashes (vocabulary cards). */
	ipa?: string;
	partOfSpeech?: string;
	usageNote?: string;
	sourceRef?: string;
}

/** Weakness vocabulary card emitted by the reviewer in `vocab_cards`. */
export interface VocabCardInput {
	term: string;
	partOfSpeech: string;
	meaning: string;
	example: string;
	ipa?: string;
	usageNote?: string;
	sourceRef?: string;
}

export const MAX_VOCAB_CARDS = 8;

export interface FlashcardDeckInput {
	slug: string;
	title: string;
	track: FlashcardTrack;
	description: string;
	cards: FlashcardInput[];
}

/** Per-user SM-2 state (mirrors ielts_flashcard_progress). */
export interface SrsState {
	ease: number;
	intervalDays: number;
	repetitions: number;
	dueAt: string;
	lastReviewedAt: string | null;
}

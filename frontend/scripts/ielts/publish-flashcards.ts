#!/usr/bin/env bun
import { readFile } from 'node:fs/promises';
import { validateFlashcardDeck } from '../../src/lib/ielts/flashcards/validation';
import type { FlashcardDeckInput } from '../../src/lib/ielts/flashcards/types';

/** Minimal slice of the Supabase client used here (keeps the core testable). */
type DbError = { message: string } | null;

type UpsertBuilder = PromiseLike<{ error: DbError }> & {
	select(cols: string): {
		single(): PromiseLike<{ data: { id: string } | null; error: DbError }>;
	};
};

export interface FlashcardPublishDb {
	from(table: string): {
		upsert(
			rows: Record<string, unknown> | Record<string, unknown>[],
			opts: { onConflict: string }
		): UpsertBuilder;
	};
}

/**
 * Idempotent publish: deck upserted by slug, cards by (deck_id, position).
 * Cards are never deleted, so user progress is preserved on re-publish.
 */
export async function publishDeck(
	db: FlashcardPublishDb,
	deck: FlashcardDeckInput
): Promise<{ deckId: string; cards: number }> {
	const deckRes = await db
		.from('ielts_flashcard_decks')
		.upsert(
			{ slug: deck.slug, title: deck.title, track: deck.track, description: deck.description },
			{ onConflict: 'slug' }
		)
		.select('id')
		.single();
	if (deckRes.error || !deckRes.data) {
		throw new Error(`Deck upsert failed: ${deckRes.error?.message ?? 'no row returned'}`);
	}
	const deckId = deckRes.data.id;

	const rows = deck.cards.map((c) => ({
		deck_id: deckId,
		position: c.position,
		front: c.front,
		back: c.back,
		example: c.example ?? null,
		ipa: c.ipa ?? null,
		part_of_speech: c.partOfSpeech ?? null,
		usage_note: c.usageNote ?? null,
		source_ref: c.sourceRef ?? null
	}));
	const { error } = await db
		.from('ielts_flashcards')
		.upsert(rows, { onConflict: 'deck_id,position' });
	if (error) throw new Error(`Card upsert failed: ${error.message}`);
	return { deckId, cards: rows.length };
}

async function main() {
	const args = process.argv.slice(2);
	if (args.length === 0 || args.includes('--help') || args.includes('-h')) {
		console.log(`Usage: bun run scripts/ielts/publish-flashcards.ts <deck.json> [--dry-run]

Validates a flashcard deck and upserts it into ielts_flashcard_decks / ielts_flashcards.
Re-publishing is idempotent and keeps user progress. Needs SUPABASE_SECRET_KEY locally.`);
		process.exit(0);
	}
	const dryRun = args.includes('--dry-run');
	const filePath = args.find((a) => !a.startsWith('-'));
	if (!filePath) {
		console.error('Missing path to deck JSON.');
		process.exit(1);
	}

	let parsed: unknown;
	try {
		parsed = JSON.parse(await readFile(filePath, 'utf8'));
	} catch (err) {
		console.error(`Failed to read/parse JSON at ${filePath}:`, err);
		process.exit(1);
	}

	const validation = validateFlashcardDeck(parsed);
	if (!validation.ok || !validation.deck) {
		console.error('Deck validation failed:');
		for (const e of validation.errors) console.error(`  - ${e}`);
		process.exit(1);
	}
	const deck = validation.deck;

	if (dryRun) {
		console.log(
			JSON.stringify(
				{ ok: true, dryRun: true, slug: deck.slug, track: deck.track, cards: deck.cards.length },
				null,
				2
			)
		);
		return;
	}

	const { createSupabaseAdmin } = await import('./supabase-admin');
	const result = await publishDeck(createSupabaseAdmin() as unknown as FlashcardPublishDb, deck);
	console.log(JSON.stringify({ ok: true, slug: deck.slug, ...result }, null, 2));
}

if (import.meta.main) {
	await main();
}

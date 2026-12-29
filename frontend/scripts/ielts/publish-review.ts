#!/usr/bin/env bun
import { readFile } from 'node:fs/promises';
import { validatePublishReviewInput } from '#lib/ielts/validation.ts';
import {
	createSupabaseVocabStore,
	publishVocabCards,
	validateReviewVocab
} from '#lib/server/ielts-vocab-publish.ts';
import { createSupabaseAdmin } from './supabase-admin';

const args = process.argv.slice(2);
if (args.length === 0 || args.includes('--help') || args.includes('-h')) {
	console.log(`Usage: bun run scripts/ielts/publish-review.ts <review.json> [--dry-run]

Validates a structured IELTS review JSON (0.5-step band scores, criteria/item feedback,
strengths, improvements, optional vocab_cards), upserts into ielts_reviews, and marks the parent
ielts_submissions row as stage = 'reviewed'. Valid vocab_cards are added idempotently to the
student's personal weakness deck for the submission's skill.`);
	process.exit(0);
}

const dryRun = args.includes('--dry-run');
const filePath = args.find((a) => !a.startsWith('-'));
if (!filePath) {
	console.error('Missing path to review JSON.');
	process.exit(1);
}

let parsed: unknown;
try {
	const rawText = await readFile(filePath, 'utf8');
	parsed = JSON.parse(rawText);
} catch (err) {
	console.error(`Failed to read/parse JSON at ${filePath}:`, err);
	process.exit(1);
}

const validation = validatePublishReviewInput(parsed);
if (!validation.ok || !validation.review) {
	console.error('Review JSON validation failed:');
	for (const e of validation.errors) {
		console.error(`  - ${e}`);
	}
	process.exit(1);
}

const review = validation.review;

const vocab = validateReviewVocab(parsed);
if (!vocab.ok) {
	console.error('Review JSON validation failed:');
	for (const e of vocab.errors) {
		console.error(`  - ${e}`);
	}
	process.exit(1);
}

if (dryRun) {
	console.log(
		JSON.stringify(
			{
				ok: true,
				dryRun: true,
				submission_id: review.submission_id,
				overall_band: review.overall_band,
				vocab_cards: vocab.cards.length
			},
			null,
			2
		)
	);
	process.exit(0);
}

const supabase = createSupabaseAdmin();

const { data: sub, error: subErr } = await supabase
	.from('ielts_submissions')
	.select('id, user_id, exam_id, stage, skill, track')
	.eq('id', review.submission_id)
	.maybeSingle();

if (subErr || !sub) {
	console.error('Submission not found:', subErr?.message ?? review.submission_id);
	process.exit(1);
}

const { data: keyRow } = await supabase
	.from('ielts_exam_keys')
	.select('answer_key, rubric_notes')
	.eq('exam_id', sub.exam_id)
	.maybeSingle();

const privateKeyPhrases: string[] = [];
const collectStrings = (obj: unknown) => {
	if (typeof obj === 'string' && obj.trim().length >= 16) {
		privateKeyPhrases.push(obj.trim());
	} else if (Array.isArray(obj)) {
		for (const item of obj) collectStrings(item);
	} else if (obj && typeof obj === 'object') {
		for (const val of Object.values(obj as Record<string, unknown>)) collectStrings(val);
	}
};
if (keyRow?.rubric_notes) collectStrings(keyRow.rubric_notes);
if (keyRow?.answer_key?.modelResponses) collectStrings(keyRow.answer_key.modelResponses);

const contextValidation = validatePublishReviewInput(parsed, {
	skill: sub.skill,
	track: sub.track,
	privateKeyPhrases
});
if (!contextValidation.ok) {
	console.error('Review cross-check failed:');
	for (const e of contextValidation.errors) {
		console.error(`  - ${e}`);
	}
	process.exit(1);
}

const contextVocab = validateReviewVocab(parsed, privateKeyPhrases);
if (!contextVocab.ok) {
	console.error('Vocab cards cross-check failed:');
	for (const e of contextVocab.errors) {
		console.error(`  - ${e}`);
	}
	process.exit(1);
}

if (sub.stage !== 'reviewing' && sub.stage !== 'submitted') {
	console.error(
		`Refusing to publish review: submission ${sub.id} is in stage '${sub.stage}' (expected 'reviewing' or 'submitted').`
	);
	process.exit(1);
}

// Cards go first: re-running after a later failure is safe because publishing is idempotent
// and the stage guard above would otherwise block a retry once the review is saved.
let vocabResult: { inserted: number; skipped: number } | null = null;
if (contextVocab.cards.length > 0) {
	try {
		vocabResult = await publishVocabCards(createSupabaseVocabStore(supabase), {
			userId: sub.user_id,
			submissionId: sub.id,
			skill: sub.skill,
			cards: contextVocab.cards
		});
	} catch (err) {
		console.error('Failed to publish vocab cards:', err instanceof Error ? err.message : err);
		process.exit(1);
	}
}

const { data: savedReview, error: revErr } = await supabase
	.from('ielts_reviews')
	.upsert(
		{
			submission_id: sub.id,
			user_id: sub.user_id,
			overall_band: review.overall_band,
			raw_score: review.raw_score ?? null,
			max_score: review.max_score ?? null,
			criteria_scores: review.criteria_scores ?? {},
			item_feedback: review.item_feedback ?? [],
			strengths: review.strengths,
			improvements: review.improvements,
			suggestions: review.suggestions ?? [],
			summary: review.summary.trim(),
			reviewer_meta: {
				...(review.reviewer_meta ?? {}),
				published_via: 'scripts/ielts/publish-review.ts',
				published_at: new Date().toISOString()
			}
		},
		{ onConflict: 'submission_id' }
	)
	.select('id, submission_id, overall_band')
	.single();

if (revErr || !savedReview) {
	console.error('Failed to upsert ielts_reviews:', revErr?.message);
	process.exit(1);
}

const { error: stageErr } = await supabase
	.from('ielts_submissions')
	.update({
		stage: 'reviewed',
		reviewed_at: new Date().toISOString()
	})
	.eq('id', sub.id)
	.in('stage', ['submitted', 'reviewing']);

if (stageErr) {
	console.error('Review saved, but failed to update submission stage to reviewed:', stageErr.message);
	process.exit(1);
}

console.log(
	JSON.stringify(
		{
			ok: true,
			review_id: savedReview.id,
			submission_id: savedReview.submission_id,
			overall_band: savedReview.overall_band,
			stage: 'reviewed',
			...(vocabResult ? { vocab_cards: vocabResult } : {})
		},
		null,
		2
	)
);

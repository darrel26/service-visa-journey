#!/usr/bin/env bun
import { readFile } from 'node:fs/promises';
import { computeQuestionCount, validatePublishExamBundle } from '../../src/lib/ielts/validation';
import { createSupabaseAdmin } from './supabase-admin';

const args = process.argv.slice(2);
if (args.length === 0 || args.includes('--help') || args.includes('-h')) {
	console.log(`Usage: bun run scripts/ielts/publish-exam.ts <exam-bundle.json> [--dry-run]

Validates a unique IELTS exam bundle (public payload + private answer_key), checks
slug & topic_fingerprint uniqueness in Supabase, and inserts into ielts_exams and ielts_exam_keys.`);
	process.exit(0);
}

const dryRun = args.includes('--dry-run');
const filePath = args.find((a) => !a.startsWith('-'));
if (!filePath) {
	console.error('Missing path to exam bundle JSON.');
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

const validation = validatePublishExamBundle(parsed);
if (!validation.ok || !validation.bundle) {
	console.error('Exam bundle validation failed:');
	for (const e of validation.errors) {
		console.error(`  - ${e}`);
	}
	process.exit(1);
}

const bundle = validation.bundle;
const questionCount = bundle.question_count ?? computeQuestionCount(bundle.payload);

if (dryRun) {
	console.log(
		JSON.stringify(
			{
				ok: true,
				dryRun: true,
				slug: bundle.slug,
				topic_fingerprint: bundle.topic_fingerprint,
				skill: bundle.skill,
				track: bundle.track,
				difficulty: bundle.difficulty,
				question_count: questionCount
			},
			null,
			2
		)
	);
	process.exit(0);
}

const supabase = createSupabaseAdmin();

// Enforce uniqueness against existing exams (parameterized queries; no raw .or() interpolation)
const [slugRes, fpRes] = await Promise.all([
	supabase.from('ielts_exams').select('id, slug, topic_fingerprint').eq('slug', bundle.slug),
	supabase
		.from('ielts_exams')
		.select('id, slug, topic_fingerprint')
		.eq('topic_fingerprint', bundle.topic_fingerprint)
]);

const checkErr = slugRes.error ?? fpRes.error;
if (checkErr) {
	console.error('Failed to check exam uniqueness:', checkErr.message);
	process.exit(1);
}

const existing = [...(slugRes.data ?? []), ...(fpRes.data ?? [])];
if (existing.length > 0) {
	console.error('Duplicate exam detected! Existing record(s):', JSON.stringify(existing, null, 2));
	process.exit(1);
}

const { data: insertedExam, error: examErr } = await supabase
	.from('ielts_exams')
	.insert({
		slug: bundle.slug.trim(),
		topic_fingerprint: bundle.topic_fingerprint.trim(),
		title: bundle.title.trim(),
		summary: bundle.summary?.trim() ?? '',
		skill: bundle.skill,
		track: bundle.track,
		exam_year_tag: bundle.exam_year_tag ?? '2026-2027',
		duration_minutes: bundle.duration_minutes,
		question_count: questionCount,
		difficulty_min: bundle.difficulty.min,
		difficulty_max: bundle.difficulty.max,
		payload: bundle.payload,
		is_published: bundle.is_published ?? true
	})
	.select('id, slug, skill, track')
	.single();

if (examErr || !insertedExam) {
	console.error('Failed to insert ielts_exams:', examErr?.message);
	process.exit(1);
}

const { error: keyErr } = await supabase.from('ielts_exam_keys').insert({
	exam_id: insertedExam.id,
	answer_key: bundle.answer_key,
	rubric_notes: bundle.rubric_notes ?? {}
});

if (keyErr) {
	// Roll back exam insert so no exam exists without its private key
	await supabase.from('ielts_exams').delete().eq('id', insertedExam.id);
	console.error('Failed to insert ielts_exam_keys (rolled back exam):', keyErr.message);
	process.exit(1);
}

console.log(
	JSON.stringify(
		{
			ok: true,
			exam_id: insertedExam.id,
			slug: insertedExam.slug,
			skill: insertedExam.skill,
			track: insertedExam.track,
			question_count: questionCount
		},
		null,
		2
	)
);

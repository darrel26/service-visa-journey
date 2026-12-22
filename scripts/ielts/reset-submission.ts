#!/usr/bin/env bun
import { createSupabaseAdmin } from './supabase-admin';

const args = process.argv.slice(2);
if (args.length === 0 || args.includes('--help') || args.includes('-h')) {
	console.log(`Usage: bun run scripts/ielts/reset-submission.ts <submissionId>

Safely resets a stuck submission from stage = 'reviewing' back to stage = 'submitted'
so it can be scanned and reviewed again without losing user answers.`);
	process.exit(0);
}

const submissionId = args.find((a) => !a.startsWith('-'));
if (!submissionId) {
	console.error('Missing <submissionId>.');
	process.exit(1);
}

const supabase = createSupabaseAdmin();

const { data, error } = await supabase
	.from('ielts_submissions')
	.update({
		stage: 'submitted',
		claimed_at: null
	})
	.eq('id', submissionId)
	.eq('stage', 'reviewing')
	.select('id, stage')
	.maybeSingle();

if (error) {
	console.error('Failed to reset submission:', error.message);
	process.exit(1);
}

if (!data) {
	console.error(
		`Submission ${submissionId} was not reset (either not found or not currently in stage 'reviewing').`
	);
	process.exit(1);
}

console.log(JSON.stringify({ ok: true, submission_id: data.id, stage: data.stage }, null, 2));

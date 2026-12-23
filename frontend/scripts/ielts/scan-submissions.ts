#!/usr/bin/env bun
import { createSupabaseAdmin } from './supabase-admin';

if (process.argv.includes('--help') || process.argv.includes('-h')) {
	console.log(`Usage: bun run scripts/ielts/scan-submissions.ts [--skill reading|writing|listening] [--limit 20]

Scans Supabase strictly for IELTS submissions in stage = 'submitted' (oldest first).
Ignores draft, reviewing, and reviewed rows.`);
	process.exit(0);
}

function getFlag(name: string): string | undefined {
	const idx = process.argv.indexOf(name);
	return idx >= 0 ? process.argv[idx + 1] : undefined;
}

const skill = getFlag('--skill');
const limitRaw = Number(getFlag('--limit') ?? 20);
const limit = Number.isFinite(limitRaw) && limitRaw > 0 ? Math.min(limitRaw, 100) : 20;

const supabase = createSupabaseAdmin();
let query = supabase
	.from('ielts_submissions')
	.select('id, user_id, exam_id, skill, track, stage, word_counts, elapsed_seconds, submitted_at')
	.eq('stage', 'submitted')
	.order('submitted_at', { ascending: true })
	.limit(limit);

if (skill) query = query.eq('skill', skill);

const { data, error } = await query;
if (error) {
	console.error('Failed to scan submitted attempts:', error.message);
	process.exit(1);
}

console.log(JSON.stringify({ count: data?.length ?? 0, submitted: data ?? [] }, null, 2));

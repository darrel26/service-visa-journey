#!/usr/bin/env bun
import { createSupabaseAdmin } from './supabase-admin';

if (process.argv.includes('--help') || process.argv.includes('-h')) {
	console.log(`Usage: bun run scripts/ielts/scan-submissions.ts [--skill reading|writing|listening] [--limit 20] [--stale-minutes 30] [--reclaim-stale]

Scans Supabase for IELTS submissions in stage = 'submitted' (oldest first).
Also detects rows stuck in stage = 'reviewing' older than --stale-minutes (default 30).
Pass --reclaim-stale to atomically reset stale reviewing rows back to stage = 'submitted'.`);
	process.exit(0);
}

function getFlag(name: string): string | undefined {
	const idx = process.argv.indexOf(name);
	return idx >= 0 ? process.argv[idx + 1] : undefined;
}

const skill = getFlag('--skill');
const limitRaw = Number(getFlag('--limit') ?? 20);
const limit = Number.isFinite(limitRaw) && limitRaw > 0 ? Math.min(limitRaw, 100) : 20;
const staleMinutesRaw = Number(getFlag('--stale-minutes') ?? 30);
const staleMinutes = Number.isFinite(staleMinutesRaw) && staleMinutesRaw > 0 ? staleMinutesRaw : 30;
const reclaimStale = process.argv.includes('--reclaim-stale');

const supabase = createSupabaseAdmin();
const staleCutoff = new Date(Date.now() - staleMinutes * 60_000).toISOString();

let staleQuery = supabase
	.from('ielts_submissions')
	.select('id, user_id, exam_id, skill, track, stage, claimed_at, submitted_at')
	.eq('stage', 'reviewing')
	.lt('claimed_at', staleCutoff)
	.order('claimed_at', { ascending: true })
	.limit(limit);

if (skill) staleQuery = staleQuery.eq('skill', skill);

const { data: staleRows, error: staleErr } = await staleQuery;
if (staleErr) {
	console.error('Failed to scan stale reviewing rows:', staleErr.message);
	process.exit(1);
}

const reclaimed: string[] = [];
if (reclaimStale && staleRows && staleRows.length > 0) {
	for (const row of staleRows) {
		const { data: updated, error: reclaimErr } = await supabase
			.from('ielts_submissions')
			.update({ stage: 'submitted', claimed_at: null })
			.eq('id', row.id)
			.eq('stage', 'reviewing')
			.lt('claimed_at', staleCutoff)
			.select('id')
			.maybeSingle();
		if (reclaimErr) {
			console.error(`Failed to reclaim stale submission ${row.id}:`, reclaimErr.message);
		} else if (updated) {
			reclaimed.push(updated.id);
		}
	}
}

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

console.log(
	JSON.stringify(
		{
			count: data?.length ?? 0,
			submitted: data ?? [],
			stale_threshold_minutes: staleMinutes,
			stale_reviewing: reclaimStale ? [] : (staleRows ?? []),
			reclaimed
		},
		null,
		2
	)
);

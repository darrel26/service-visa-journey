#!/usr/bin/env bun
import { createSupabaseAdmin } from './supabase-admin';

const args = process.argv.slice(2);
if (args.includes('--help') || args.includes('-h')) {
	console.log(`Usage: bun run scripts/ielts/calibrate-difficulty.ts [--min-attempts 15]

Read-only empirical difficulty recalibration report.
Computes per-exam median achieved band, p25/p75 spread, and flags exams whose
empirical median diverges from their authored difficulty range by >= 1.0 band.
Never mutates difficulty_min or difficulty_max automatically.`);
	process.exit(0);
}

const minIdx = args.indexOf('--min-attempts');
const minAttempts = minIdx >= 0 ? Math.max(1, Number(args[minIdx + 1] ?? 15)) : 15;

function percentile(sorted: number[], p: number): number {
	if (sorted.length === 0) return 0;
	const idx = (sorted.length - 1) * p;
	const lo = Math.floor(idx);
	const hi = Math.ceil(idx);
	if (lo === hi) return sorted[lo];
	return Number((sorted[lo] + (sorted[hi] - sorted[lo]) * (idx - lo)).toFixed(2));
}

const supabase = createSupabaseAdmin();
const [examsRes, reviewsRes] = await Promise.all([
	supabase.from('ielts_exams').select('id, slug, skill, track, difficulty_min, difficulty_max'),
	supabase.from('ielts_reviews').select('overall_band, submission_id, ielts_submissions!inner(exam_id)')
]);

if (examsRes.error || reviewsRes.error) {
	console.error('Failed to load calibration data:', examsRes.error?.message ?? reviewsRes.error?.message);
	process.exit(1);
}

const bandsByExam = new Map<string, number[]>();
for (const row of (reviewsRes.data ?? []) as Array<{ overall_band: number; ielts_submissions: { exam_id: string } | Array<{ exam_id: string }> }>) {
	const sub = Array.isArray(row.ielts_submissions) ? row.ielts_submissions[0] : row.ielts_submissions;
	if (!sub?.exam_id) continue;
	const list = bandsByExam.get(sub.exam_id) ?? [];
	list.push(Number(row.overall_band));
	bandsByExam.set(sub.exam_id, list);
}

const report = [];
for (const ex of examsRes.data ?? []) {
	const bands = (bandsByExam.get(ex.id) ?? []).sort((a, b) => a - b);
	if (bands.length < minAttempts) continue;
	const median = percentile(bands, 0.5);
	const p25 = percentile(bands, 0.25);
	const p75 = percentile(bands, 0.75);
	const authoredMid = (Number(ex.difficulty_min) + Number(ex.difficulty_max)) / 2;
	const drift = Number((median - authoredMid).toFixed(2));
	const flagged = Math.abs(drift) >= 1.0;
	report.push({
		slug: ex.slug,
		skill: ex.skill,
		track: ex.track,
		attempts: bands.length,
		authored: `${ex.difficulty_min}-${ex.difficulty_max}`,
		empirical_median: median,
		p25,
		p75,
		drift,
		flagged
	});
}

console.log(JSON.stringify({ min_attempts: minAttempts, evaluated_exams: report.length, report }, null, 2));

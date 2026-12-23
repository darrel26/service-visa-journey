#!/usr/bin/env bun
import { createSupabaseAdmin } from './supabase-admin';

if (process.argv.includes('--help') || process.argv.includes('-h')) {
	console.log(`Usage: bun run scripts/ielts/list-exams.ts [--skill reading|writing|listening] [--track academic|general|shared]

Lists existing IELTS exams (slug, topic_fingerprint, title, skill, track, difficulty_min/max) from Supabase
so the exam builder can guarantee every newly generated exam is unique.`);
	process.exit(0);
}

function getFlag(name: string): string | undefined {
	const idx = process.argv.indexOf(name);
	return idx >= 0 ? process.argv[idx + 1] : undefined;
}

const skill = getFlag('--skill');
const track = getFlag('--track');

const supabase = createSupabaseAdmin();
let query = supabase
	.from('ielts_exams')
	.select('id, slug, topic_fingerprint, title, skill, track, exam_year_tag, difficulty_min, difficulty_max, is_published, created_at')
	.order('created_at', { ascending: false });

if (skill) query = query.eq('skill', skill);
if (track) query = query.eq('track', track);

const { data, error } = await query;
if (error) {
	console.error('Failed to list exams:', error.message);
	process.exit(1);
}

console.log(JSON.stringify({ count: data?.length ?? 0, exams: data ?? [] }, null, 2));

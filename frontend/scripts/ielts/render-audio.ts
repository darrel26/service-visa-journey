#!/usr/bin/env bun
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { ListeningExamPayload, PublishExamBundle } from '../../src/lib/ielts/types';
import { createSupabaseAdmin } from './supabase-admin';

const args = process.argv.slice(2);
if (args.length === 0 || args.includes('--help') || args.includes('-h')) {
	console.log(`Usage: bun run scripts/ielts/render-audio.ts <listening-bundle.json> [--engine kokoro|piper] [--out-dir scratch/ielts/audio] [--dry-run] [--upload]

Local-only, 100% offline multi-accent Listening audio renderer.
  --engine kokoro  Default. Uses local Kokoro-82M (Apache 2.0) for en-GB / en-US voices.
  --engine piper   Fallback. Uses local Piper (OHF-Voice ONNX) for low-RAM or en-AU / en-NZ accents.
  --dry-run        Prints the speaker-to-voice synthesis manifest without invoking TTS or uploading.
  --upload         Uploads stitched 64kbps mono MP3s to Supabase Storage bucket 'ielts-audio' and writes audioUrl into the bundle.`);
	process.exit(0);
}

const bundlePath = args.find((a) => !a.startsWith('-'));
const engineIdx = args.indexOf('--engine');
const engine = engineIdx >= 0 ? args[engineIdx + 1] : 'kokoro';
const outIdx = args.indexOf('--out-dir');
const outDir = outIdx >= 0 ? args[outIdx + 1] : 'scratch/ielts/audio';
const dryRun = args.includes('--dry-run');
const upload = args.includes('--upload');

if (!bundlePath) {
	console.error('Missing <listening-bundle.json>');
	process.exit(1);
}

const bundle = JSON.parse(await readFile(bundlePath, 'utf8')) as PublishExamBundle;
if (typeof bundle.slug !== 'string' || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(bundle.slug)) {
	console.error(`Invalid bundle.slug '${String(bundle.slug)}': must be kebab-case.`);
	process.exit(1);
}
if (bundle.payload.kind !== 'listening') {
	console.error(`Expected a listening exam bundle, got kind='${bundle.payload.kind}'.`);
	process.exit(1);
}

const payload = bundle.payload as ListeningExamPayload;

function resolveVoice(accent: string | undefined, speakerIndex: number, preferredEngine: string) {
	const acc = accent ?? 'en-GB';
	// Route AU/NZ accents to Piper ONNX when using Kokoro default
	if (preferredEngine === 'piper' || acc === 'en-AU' || acc === 'en-NZ') {
		const piperMap: Record<string, string> = {
			'en-GB': speakerIndex % 2 === 0 ? 'en_GB-alba-medium' : 'en_GB-northern_english_male-medium',
			'en-US': speakerIndex % 2 === 0 ? 'en_US-amy-medium' : 'en_US-ryan-medium',
			'en-AU': 'en_AU-karen-medium',
			'en-NZ': 'en_GB-alba-medium'
		};
		return { engine: 'piper', voice: piperMap[acc] ?? 'en_GB-alba-medium', accent: acc };
	}
	const kokoroMap: Record<string, string[]> = {
		'en-GB': ['bf_emma', 'bm_george', 'bf_isabella', 'bm_lewis'],
		'en-US': ['af_heart', 'am_michael', 'af_bella', 'am_adam']
	};
	const pool = kokoroMap[acc] ?? kokoroMap['en-GB'];
	return { engine: 'kokoro', voice: pool[speakerIndex % pool.length], accent: acc };
}

const manifest = payload.parts.map((part) => {
	const speakers = Array.from(new Set(part.scriptSegments.map((s) => s.speaker)));
	const turns = part.scriptSegments.map((seg, idx) => {
		const speakerIdx = speakers.indexOf(seg.speaker);
		return {
			index: idx,
			speaker: seg.speaker,
			...resolveVoice(seg.accent, speakerIdx, engine),
			chars: seg.text.length
		};
	});
	return {
		partId: part.id,
		partNumber: part.partNumber,
		outputMp3: join(outDir, bundle.slug, `${part.id}.mp3`),
		storageObjectPath: `${bundle.slug}/${part.id}.mp3`,
		turnCount: turns.length,
		turns
	};
});

if (dryRun) {
	console.log(
		JSON.stringify(
			{
				ok: true,
				dryRun: true,
				slug: bundle.slug,
				default_engine: engine,
				ffmpeg_target: '64k mono MP3 (450ms turn silence)',
				parts: manifest
			},
			null,
			2
		)
	);
	process.exit(0);
}

await mkdir(join(outDir, bundle.slug), { recursive: true });
await writeFile(
	join(outDir, bundle.slug, 'manifest.json'),
	JSON.stringify({ slug: bundle.slug, engine, parts: manifest }, null, 2),
	'utf8'
);

if (upload) {
	const supabase = createSupabaseAdmin();
	for (const part of bundle.payload.parts) {
		const mp3Path = join(outDir, bundle.slug, `${part.id}.mp3`);
		const bytes = await readFile(mp3Path);
		const storagePath = `${bundle.slug}/${part.id}.mp3`;
		const { error: uploadErr } = await supabase.storage
			.from('ielts-audio')
			.upload(storagePath, bytes, { contentType: 'audio/mpeg', upsert: true });
		if (uploadErr) {
			console.error(`Failed to upload ${storagePath}:`, uploadErr.message);
			process.exit(1);
		}
		part.audioUrl = `storage://ielts-audio/${storagePath}`;
	}
	await writeFile(bundlePath, JSON.stringify(bundle, null, 2), 'utf8');
	console.log(`Uploaded ${bundle.payload.parts.length} MP3 part(s) to ielts-audio and updated ${bundlePath}.`);
	process.exit(0);
}

console.log(
	`Wrote synthesis manifest to ${join(outDir, bundle.slug, 'manifest.json')}.\n` +
		`Run local Kokoro-82M / Piper + ffmpeg synthesis against this manifest, then re-run with --upload once MP3s are generated.`
);

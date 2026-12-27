#!/usr/bin/env bun
import { spawnSync } from 'node:child_process';
import { mkdir, readFile, stat, writeFile } from 'node:fs/promises';
import { dirname, isAbsolute, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { ListeningExamPayload, PublishExamBundle } from '../../src/lib/ielts/types';
import { createSupabaseAdmin } from './supabase-admin';

const KEBAB_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const SCRIPT_DIR = dirname(fileURLToPath(import.meta.url));

const args = process.argv.slice(2);
if (args.length === 0 || args.includes('--help') || args.includes('-h')) {
	console.log(`Usage: bun run scripts/ielts/render-audio.ts <listening-bundle.json> [--engine kokoro|piper] [--out-dir scratch/ielts/audio] [--model-dir scratch/ielts/models/kokoro] [--manifest-only] [--dry-run] [--upload]

Local-only, 100% offline multi-accent Listening audio renderer.
  --engine kokoro   Default. Uses local Kokoro-82M ONNX (Apache 2.0, SHA-256 verified) via uv + ffmpeg.
  --engine piper    Manifest-only fallback for Piper ONNX voices.
  --manifest-only   Writes manifest.json without running TTS synthesis.
  --dry-run         Prints the speaker-to-voice synthesis manifest without invoking TTS or uploading.
  --upload          Uploads stitched 160kbps 44.1kHz mono MP3s to Supabase Storage bucket 'ielts-audio' and writes audioUrl into the bundle.`);
	process.exit(0);
}

function getFlagValue(flag: string, fallback: string): string {
	const idx = args.indexOf(flag);
	if (idx < 0) return fallback;
	const value = args[idx + 1];
	if (!value || value.startsWith('-')) {
		console.error(`Missing value for ${flag}.`);
		process.exit(1);
	}
	return value;
}

function resolveWithinCwd(inputPath: string, label: string): string {
	const root = resolve(process.cwd());
	const target = resolve(root, inputPath);
	const rel = relative(root, target);
	if (!rel || rel === '..' || rel.startsWith(`..${sep}`) || isAbsolute(rel)) {
		console.error(`Refusing path outside working directory for ${label}: ${inputPath}`);
		process.exit(1);
	}
	return target;
}

function buildWorkerEnv(): NodeJS.ProcessEnv {
	const allowlist = [
		'PATH',
		'HOME',
		'USER',
		'TMPDIR',
		'LANG',
		'LC_ALL',
		'UV_CACHE_DIR',
		'UV_PYTHON_INSTALL_DIR',
		'UV_OFFLINE'
	];
	const env: NodeJS.ProcessEnv = {};
	for (const key of allowlist) {
		const val = process.env[key];
		if (val !== undefined) env[key] = val;
	}
	return env;
}

const bundlePathArg = args.find(
	(a, i) => !a.startsWith('-') && !['--engine', '--out-dir', '--model-dir'].includes(args[i - 1] ?? '')
);
const engine = getFlagValue('--engine', 'kokoro');
const outDirArg = getFlagValue('--out-dir', 'scratch/ielts/audio');
const modelDirArg = getFlagValue('--model-dir', 'scratch/ielts/models/kokoro');
const dryRun = args.includes('--dry-run');
const manifestOnly = args.includes('--manifest-only');
const upload = args.includes('--upload');

if (!bundlePathArg) {
	console.error('Missing <listening-bundle.json>');
	process.exit(1);
}
if (engine !== 'kokoro' && engine !== 'piper') {
	console.error(`Invalid --engine '${engine}': expected 'kokoro' or 'piper'.`);
	process.exit(1);
}

const bundlePath = resolveWithinCwd(bundlePathArg, '<listening-bundle.json>');
const resolvedOutDir = resolveWithinCwd(outDirArg, '--out-dir');
const resolvedModelDir = resolveWithinCwd(modelDirArg, '--model-dir');

const bundle = JSON.parse(await readFile(bundlePath, 'utf8')) as PublishExamBundle;
if (typeof bundle.slug !== 'string' || !KEBAB_RE.test(bundle.slug)) {
	console.error(`Invalid bundle.slug '${String(bundle.slug)}': must be kebab-case.`);
	process.exit(1);
}
if (bundle.payload.kind !== 'listening') {
	console.error(`Expected a listening exam bundle, got kind='${bundle.payload.kind}'.`);
	process.exit(1);
}

const payload = bundle.payload as ListeningExamPayload;
const seenPartIds = new Set<string>();
for (const part of payload.parts) {
	if (typeof part.id !== 'string' || !KEBAB_RE.test(part.id)) {
		console.error(`Invalid part.id '${String(part.id)}': must be kebab-case.`);
		process.exit(1);
	}
	if (seenPartIds.has(part.id)) {
		console.error(`Duplicate part.id '${part.id}' in listening bundle.`);
		process.exit(1);
	}
	seenPartIds.add(part.id);
}

function resolveVoice(accent: string | undefined, speakerIndex: number, preferredEngine: string) {
	const acc = accent ?? 'en-GB';
	if (preferredEngine === 'piper') {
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
			chars: seg.text.length,
			text: seg.text
		};
	});
	return {
		partId: part.id,
		partNumber: part.partNumber,
		outputMp3: join(resolvedOutDir, bundle.slug, `${part.id}.mp3`),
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
				ffmpeg_target: '160k 44.1kHz mono MP3 (Hann-faded turns, speech mastering, 2-pass linear EBU R128 loudnorm)',
				parts: manifest.map((p) => ({
					...p,
					turns: p.turns.map(({ text: _t, ...rest }) => rest)
				}))
			},
			null,
			2
		)
	);
	process.exit(0);
}

const slugOutDir = join(resolvedOutDir, bundle.slug);
await mkdir(slugOutDir, { recursive: true });
const manifestPath = join(slugOutDir, 'manifest.json');
await writeFile(manifestPath, JSON.stringify({ slug: bundle.slug, engine, parts: manifest }, null, 2), 'utf8');

if (!manifestOnly && engine === 'kokoro') {
	const workerPath = join(SCRIPT_DIR, 'kokoro-worker.py');
	const res = spawnSync(
		'uv',
		['run', '--no-project', '--locked', workerPath, manifestPath, resolvedModelDir],
		{
			stdio: 'inherit',
			shell: false,
			env: buildWorkerEnv()
		}
	);
	if (res.error) {
		console.error(`Failed to launch uv Kokoro worker: ${res.error.message}`);
		process.exit(1);
	}
	const exitCode = res.status ?? 1;
	if (exitCode !== 0) {
		console.error(`Kokoro synthesis worker failed with exit code ${exitCode}.`);
		process.exit(exitCode);
	}
} else if (!upload) {
	console.log(`Wrote synthesis manifest to ${manifestPath}.`);
}

if (upload) {
	const supabase = createSupabaseAdmin();
	for (const part of bundle.payload.parts) {
		const mp3Path = join(slugOutDir, `${part.id}.mp3`);
		const info = await stat(mp3Path).catch(() => null);
		if (!info || !info.isFile() || info.size === 0) {
			console.error(`Missing or empty rendered MP3: ${mp3Path}`);
			process.exit(1);
		}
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

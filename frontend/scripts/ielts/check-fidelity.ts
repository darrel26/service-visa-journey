#!/usr/bin/env bun
import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import {
	checkCrossExamSimilarity,
	checkFidelity,
	checkHighBandTraits,
	PROFILE_MAX_AGE_DAYS,
	profileAgeDays,
	type StyleProfile
} from '../../src/lib/ielts/fidelity';

const args = process.argv.slice(2);
if (args.length < 2 || args.includes('--help') || args.includes('-h')) {
	console.log(`Usage: bun run scripts/ielts/check-fidelity.ts <exam-bundle.json> <style-profile.json> [--cache <dir>]

Compares a drafted exam bundle with a style profile (question counts, text lengths,
question-kind mix, writing minimums) and fails if it shares more than a few 8-word
sequences with the cached source pages in --cache (default scratch/ielts/research).
Run it before publish-exam.ts --dry-run.`);
	process.exit(args.length < 2 ? 1 : 0);
}

const [bundlePath, profilePath] = args.filter((a, i) => !a.startsWith('-') && args[i - 1] !== '--cache');
const cacheIdx = args.indexOf('--cache');
const cacheDir = cacheIdx >= 0 ? args[cacheIdx + 1] : 'scratch/ielts/research';

const bundle = JSON.parse(await readFile(bundlePath, 'utf8'));
const profile = JSON.parse(await readFile(profilePath, 'utf8')) as StyleProfile;

const sourceTexts: string[] = [];
try {
	for (const f of await readdir(cacheDir)) {
		if (/\.(md|txt|html|json)$/i.test(f)) sourceTexts.push(await readFile(join(cacheDir, f), 'utf8'));
	}
} catch {
	// No cache directory: the overlap check has nothing to compare against.
}

const result = checkFidelity(bundle, profile, sourceTexts);
const traitErrors = checkHighBandTraits(bundle);
result.errors.push(...traitErrors);

const corpusIdx = args.indexOf('--corpus');
if (corpusIdx >= 0 && args[corpusIdx + 1]) {
	const corpus = JSON.parse(await readFile(args[corpusIdx + 1], 'utf8'));
	if (Array.isArray(corpus)) {
		const sim = checkCrossExamSimilarity(bundle, corpus);
		result.errors.push(...sim.errors);
		result.warnings.push(...sim.warnings);
	}
}

result.ok = result.errors.length === 0;
const age = profileAgeDays(profile);
if (age > PROFILE_MAX_AGE_DAYS) result.warnings.push(`profile is ${age} days old (refresh after ${PROFILE_MAX_AGE_DAYS})`);
if (sourceTexts.length === 0) result.warnings.push(`no cached sources in ${cacheDir}; overlap check compared nothing`);

console.log(JSON.stringify({ ...result, profile_age_days: age, cached_sources: sourceTexts.length }, null, 2));
process.exit(result.ok ? 0 : 1);

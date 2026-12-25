#!/usr/bin/env bun
import { readFile, writeFile } from 'node:fs/promises';

const args = process.argv.slice(2);
if (args.length === 0 || args.includes('--help') || args.includes('-h')) {
	console.log(`Usage:
  bun run scripts/ielts/verify-exam.ts --export <bundle.json> --out <blind-draft.json>
  bun run scripts/ielts/verify-exam.ts --diff <bundle.json> <solver-answers.json>

Blind-solver verification helper:
  --export  Strips answer_key and rubric_notes from a draft bundle for a fresh solver agent.
  --diff    Compares solver answers against bundle.answer_key.answers and reports mismatches with evidence.`);
	process.exit(0);
}

function normalizeAnswer(val: string): string {
	return val.trim().toLowerCase().replace(/\s+/g, ' ');
}

if (args.includes('--export')) {
	const bundlePath = args[args.indexOf('--export') + 1];
	const outPath = args.includes('--out') ? args[args.indexOf('--out') + 1] : undefined;
	if (!bundlePath) {
		console.error('Missing <bundle.json> after --export');
		process.exit(1);
	}
	const bundle = JSON.parse(await readFile(bundlePath, 'utf8')) as Record<string, unknown>;
	const { answer_key: _ak, rubric_notes: _rn, ...blind } = bundle;
	const serialized = JSON.stringify(blind, null, 2);
	if (outPath) {
		await writeFile(outPath, serialized, 'utf8');
		console.log(`Exported blind exam bundle to ${outPath}`);
	} else {
		console.log(serialized);
	}
	process.exit(0);
}

if (args.includes('--diff')) {
	const idx = args.indexOf('--diff');
	const bundlePath = args[idx + 1];
	const solverPath = args[idx + 2];
	if (!bundlePath || !solverPath) {
		console.error('Usage: --diff <bundle.json> <solver-answers.json>');
		process.exit(1);
	}
	const bundle = JSON.parse(await readFile(bundlePath, 'utf8')) as {
		answer_key?: {
			answers?: Record<string, string | string[]>;
			evidence?: Record<string, { ref: string; quote: string }>;
		};
	};
	const solver = JSON.parse(await readFile(solverPath, 'utf8')) as Record<string, string>;
	const answers = bundle.answer_key?.answers ?? {};
	const evidence = bundle.answer_key?.evidence ?? {};

	const mismatches: Array<{
		questionId: string;
		solverAnswer: string;
		expected: string | string[];
		evidence?: { ref: string; quote: string };
	}> = [];

	for (const [qId, expected] of Object.entries(answers)) {
		const rawSolver = solver[qId] ?? '';
		const normSolver = normalizeAnswer(rawSolver);
		const accepted = Array.isArray(expected) ? expected : [expected];
		const matched = accepted.some((a) => normalizeAnswer(String(a)) === normSolver);
		if (!matched) {
			mismatches.push({
				questionId: qId,
				solverAnswer: rawSolver,
				expected,
				evidence: evidence[qId]
			});
		}
	}

	console.log(
		JSON.stringify(
			{
				ok: mismatches.length === 0,
				total: Object.keys(answers).length,
				matched: Object.keys(answers).length - mismatches.length,
				mismatches
			},
			null,
			2
		)
	);
	process.exit(mismatches.length === 0 ? 0 : 1);
}

console.error('Specify --export or --diff. Run with --help for usage.');
process.exit(1);

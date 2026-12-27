#!/usr/bin/env bun
import { existsSync } from 'node:fs';
import { readFile, writeFile } from 'node:fs/promises';
import { checkFidelity, type StyleProfile } from '../../src/lib/ielts/fidelity';
import type { WritingExamPayload, WritingTaskStructureSuggestion } from '../../src/lib/ielts/types';
import { createSupabaseAdmin } from './supabase-admin';

const apply = process.argv.includes('--apply');

const TAILORED_STRUCTURES: Record<
	string,
	{ task1: WritingTaskStructureSuggestion; task2: WritingTaskStructureSuggestion }
> = {
	'writing-general-community-hall-historic-buildings': {
		task1: {
			theme: 'letter_semi_formal',
			heading: 'Task 1: Semi-formal Letter to the Centre Coordinator',
			overview:
				'Respond in polite, natural connected prose covering all three bullet points (no street addresses at the top, no bulleted notes).',
			steps: [
				{
					label: 'Salutation',
					detail: 'Start with the given greeting: "Dear Ms Patel,".'
				},
				{
					label: 'Opening (1 paragraph)',
					detail:
						'State clearly why you are writing—following up on your recent weekend charity fundraising booking at the community arts centre.'
				},
				{
					label: 'Body 1 (~40–60 words)',
					detail:
						'Cover bullet 1: explain how the event went overall and thank the staff for one specific way they helped.'
				},
				{
					label: 'Body 2 (~40–60 words)',
					detail:
						'Cover bullet 2: describe the specific room or equipment problem you noticed during the booking.'
				},
				{
					label: 'Body 3 (~40–60 words)',
					detail:
						'Cover bullet 3: suggest one practical, realistic improvement the centre could make for future groups.'
				},
				{
					label: 'Sign-off',
					detail:
						'Close courteously and sign off with "Kind regards," or "Yours sincerely," followed by your name.'
				}
			],
			checkNote:
				'Tone check: Keep a respectful, constructive semi-formal tone—appreciative first, then objective about the issue; avoid slang.'
		},
		task2: {
			theme: 'essay_discussion',
			heading: 'Task 2: Discussion + Opinion Essay (4 Paragraphs)',
			overview:
				'Discuss both preserving historic buildings and replacing them with affordable housing, making your own opinion clear from the introduction.',
			steps: [
				{
					label: 'Paragraph 1 — Introduction (2–3 sentences)',
					detail:
						'Paraphrase the debate between funding historic preservation vs modern affordable housing, and clearly state your position.'
				},
				{
					label: 'Paragraph 2 — Body 1 (First view)',
					detail:
						'Explain why one side argues for preserving old buildings (e.g. cultural identity, tourism, architectural heritage) with a concrete example.'
				},
				{
					label: 'Paragraph 3 — Body 2 (Second view + your stance)',
					detail:
						'Explain the case for modern affordable housing (e.g. urban shortages, lower living costs) with an example, and clarify why your preferred stance is stronger.'
				},
				{
					label: 'Paragraph 4 — Conclusion (1–2 sentences)',
					detail:
						'Summarize both viewpoints briefly and restate your final opinion without adding new ideas.'
				}
			],
			checkNote:
				'Paragraph rule: Stick to 4 well-developed paragraphs; give both sides fair coverage while keeping your own opinion unmistakable.'
		}
	},
	'writing-general-friend-visit-letter-young-adults-at-home': {
		task1: {
			theme: 'letter_informal',
			heading: 'Task 1: Personal Letter to a Visiting Friend',
			overview:
				'Write in warm, natural connected prose addressing all three bullet points (no street addresses at the top, no bulleted notes).',
			steps: [
				{
					label: 'Salutation',
					detail: 'Start warmly with "Dear [First name]," or "Hi [First name],".'
				},
				{
					label: 'Opening (1 paragraph)',
					detail:
						"Express excitement about your friend's week-long visit next month and explain you are sharing what to expect."
				},
				{
					label: 'Body 1 (~40–60 words)',
					detail:
						'Cover bullet 1: recommend 2–3 specific places to visit during their stay and why they are worth seeing.'
				},
				{
					label: 'Body 2 (~40–60 words)',
					detail:
						"Cover bullet 2: advise what clothes to pack, linking each item to next month's expected weather or planned outings."
				},
				{
					label: 'Body 3 (~40–60 words)',
					detail:
						'Cover bullet 3: offer to arrange one activity together and explain why you chose it for them.'
				},
				{
					label: 'Sign-off',
					detail:
						'Wrap up warmly and sign off with "Best wishes," or "All the best," followed by your first name.'
				}
			],
			checkNote:
				'Tone check: Contractions and friendly everyday phrasing are natural here; keep each bullet in its own clear paragraph.'
		},
		task2: {
			theme: 'essay_two_part',
			heading: 'Task 2: Two-Part Question Essay (4 Paragraphs)',
			overview:
				'Give equal weight to both questions—dedicate Body 1 to why young adults stay with parents longer, and Body 2 to whether this trend is positive or negative.',
			steps: [
				{
					label: 'Paragraph 1 — Introduction (2 sentences)',
					detail:
						'Paraphrase the trend of young adults living at home into their late twenties and briefly signal your answer to both questions.'
				},
				{
					label: 'Paragraph 2 — Body 1 (Answer Question 1 — Reasons)',
					detail:
						'Explain 1–2 main causes (e.g. rising housing costs, longer education, delayed career stability) with clear examples.'
				},
				{
					label: 'Paragraph 3 — Body 2 (Answer Question 2 — Positive or Negative)',
					detail:
						'State clearly whether you view this as mostly positive, negative, or mixed, and support your judgement with concrete effects and an example.'
				},
				{
					label: 'Paragraph 4 — Conclusion (1–2 sentences)',
					detail: 'Summarize the main causes and restate your overall evaluation concisely.'
				}
			],
			checkNote:
				'Task check: Answer both questions fully—under-developing either the reasons or the positive/negative evaluation caps Task Response.'
		}
	},
	'writing-academic-internet-access-table-free-museums': {
		task1: {
			theme: 'academic_data',
			heading: 'Task 1: Table Report — Household Internet Access (4 Paragraphs)',
			overview:
				'Summarize the 2000–2020 table objectively in connected prose. Select and compare key trends across Norvia, Delmar, and Kastra—do not list every figure.',
			steps: [
				{
					label: 'Paragraph 1 — Introduction (1–2 sentences)',
					detail:
						'Paraphrase the prompt: what is measured (share of households with internet access), the three countries, and the 2000–2020 timeframe.'
				},
				{
					label: 'Paragraph 2 — Overview (2–3 sentences)',
					detail:
						'Highlight the main overall trends without specific figures: rapid growth in all three countries, Norvia remaining highest throughout, and Delmar nearly catching up while Kastra grew steeply from a very low base.'
				},
				{
					label: 'Paragraph 3 — Body 1 (Leading & fast-converging countries)',
					detail:
						'Report key figures and comparisons for Norvia (38% to 96%) and Delmar (12% to 88%), noting how the gap narrowed by 2020.'
				},
				{
					label: 'Paragraph 4 — Body 2 (Lower-base rapid growth & contrasts)',
					detail:
						"Report Kastra's trajectory (3% to 58%), highlighting the sharp acceleration after 2010 and comparing its 2020 level to Norvia's earlier figures."
				}
			],
			checkNote:
				'Style check: Use past simple tense (2000–2020), neutral academic register, and no personal opinions or separate conclusion.'
		},
		task2: {
			theme: 'essay_discussion',
			heading: 'Task 2: Discussion + Opinion Essay (4 Paragraphs)',
			overview:
				'Examine both free museum entry and paid admission fairly, while making your own view clear from the introduction.',
			steps: [
				{
					label: 'Paragraph 1 — Introduction (2–3 sentences)',
					detail:
						'Paraphrase the debate over free vs paid entry to museums and art galleries, and state your own opinion clearly.'
				},
				{
					label: 'Paragraph 2 — Body 1 (First view)',
					detail:
						'Explain why one side favours free entry (e.g. equal cultural access, educational value for students and low-income families) with an example.'
				},
				{
					label: 'Paragraph 3 — Body 2 (Second view + your stance)',
					detail:
						'Explain the case for admission fees (e.g. funding maintenance, exhibitions, reducing tax burden) with an example, and clarify why your chosen position is more persuasive.'
				},
				{
					label: 'Paragraph 4 — Conclusion (1–2 sentences)',
					detail:
						'Summarize both perspectives briefly and reaffirm your final opinion without new arguments.'
				}
			],
			checkNote:
				'Paragraph rule: Keep to 4 well-developed paragraphs so both sides and your own stance are clearly supported.'
		}
	},
	'writing-general-noisy-building-work-cooking-in-schools': {
		task1: {
			theme: 'letter_semi_formal',
			heading: 'Task 1: Semi-formal Letter to Your Landlord',
			overview:
				'Write a polite but firm letter in connected prose covering all three bullet points (no street addresses at the top, no bulleted notes).',
			steps: [
				{
					label: 'Salutation',
					detail: 'Address your landlord by surname: "Dear Mr Hargreaves,".'
				},
				{
					label: 'Opening (1 paragraph)',
					detail:
						'State clearly why you are writing—to report ongoing noise from building work next door to your rented flat.'
				},
				{
					label: 'Body 1 (~40–60 words)',
					detail:
						'Cover bullet 1: describe the type of building noise and the exact days/hours when it occurs.'
				},
				{
					label: 'Body 2 (~40–60 words)',
					detail:
						'Cover bullet 2: explain specifically how the noise is affecting your daily life (e.g. sleep, remote work, or study).'
				},
				{
					label: 'Body 3 (~40–60 words)',
					detail:
						'Cover bullet 3: state clearly and reasonably what action you would like Mr Hargreaves to take.'
				},
				{
					label: 'Sign-off',
					detail:
						'Close with a polite request for a reply and sign off with "Yours sincerely," or "Kind regards," followed by your full name.'
				}
			],
			checkNote:
				'Tone check: Stay polite, factual, and constructive—avoid angry language or slang; light contractions are acceptable in a semi-formal letter.'
		},
		task2: {
			theme: 'essay_discussion',
			heading: 'Task 2: Discussion + Opinion Essay (4 Paragraphs)',
			overview:
				'Discuss both teaching cooking in schools and leaving it to parents, while stating your own opinion clearly.',
			steps: [
				{
					label: 'Paragraph 1 — Introduction (2–3 sentences)',
					detail:
						'Paraphrase the debate over whether schools or parents should teach children to cook, and state your position.'
				},
				{
					label: 'Paragraph 2 — Body 1 (First view)',
					detail:
						'Explain why some believe schools should teach cooking (e.g. universal life skill, nutrition education, supporting children from busy households) with an example.'
				},
				{
					label: 'Paragraph 3 — Body 2 (Second view + your stance)',
					detail:
						"Explain why others see it as parents' responsibility (e.g. cultural food habits, limited school budgets/curriculum time) with an example, and clarify which view you support."
				},
				{
					label: 'Paragraph 4 — Conclusion (1–2 sentences)',
					detail: 'Summarize both sides briefly and reaffirm your final opinion.'
				}
			],
			checkNote:
				'Paragraph rule: Stick to 4 well-developed paragraphs; make sure both sides are explained before concluding with your stance.'
		}
	},
	'writing-academic-commuting-table-community-service': {
		task1: {
			theme: 'academic_data',
			heading: 'Task 1: Table Report — Commuting Modes in Two Cities (4 Paragraphs)',
			overview:
				'Summarize the 2005 vs 2025 commuting table for Lindport and Harwick objectively in connected prose, grouping and comparing the biggest shifts.',
			steps: [
				{
					label: 'Paragraph 1 — Introduction (1–2 sentences)',
					detail:
						'Paraphrase the prompt: the share of commuters using five travel modes in Lindport and Harwick in 2005 and 2025.'
				},
				{
					label: 'Paragraph 2 — Overview (2–3 sentences)',
					detail:
						'State the big picture without exact figures: cars remained the dominant mode in both cities despite declining, while public transport, cycling, and working from home rose—especially in Lindport.'
				},
				{
					label: 'Paragraph 3 — Body 1 (Car vs Public Transport)',
					detail:
						'Compare the drop in car use (Lindport 62% to 41%; Harwick 71% to 63%) alongside gains in public transport (24% to 31% vs 17% to 19%).'
				},
				{
					label: 'Paragraph 4 — Body 2 (Cycling, Walking, and Working from Home)',
					detail:
						'Contrast the strong growth in cycling (4% to 12% in Lindport; 2% to 5% in Harwick) and remote work (1% to 8%; 2% to 6%) with the slight dip in walking in both cities.'
				}
			],
			checkNote:
				'Style check: Group by transport mode or city for clean comparisons; use past simple tense and skip a separate conclusion.'
		},
		task2: {
			theme: 'essay_opinion',
			heading: 'Task 2: Opinion Essay — Compulsory Community Service (4 Paragraphs)',
			overview:
				'Take a clear stance on whether unpaid community service should be mandatory for university students, and defend it across 4 structured paragraphs.',
			steps: [
				{
					label: 'Paragraph 1 — Introduction (2 sentences)',
					detail:
						'Paraphrase the proposal for mandatory unpaid community service in university degrees + clear thesis stating to what extent you agree or disagree.'
				},
				{
					label: 'Paragraph 2 — Body 1 (Main Reason 1)',
					detail:
						'Develop your strongest reason supporting your stance (e.g. civic empathy and practical skills, or academic/financial pressure on students) with explanation and a concrete example.'
				},
				{
					label: 'Paragraph 3 — Body 2 (Main Reason 2 or Balanced Concession)',
					detail:
						'Develop a second distinct reason (or acknowledge the opposing argument and explain why your position still holds) with an example.'
				},
				{
					label: 'Paragraph 4 — Conclusion (1–2 sentences)',
					detail:
						'Summarize your two main points and restate your opinion in fresh words—no new ideas.'
				}
			],
			checkNote:
				'Paragraph rule: Keep to 4 well-developed paragraphs and maintain one consistent position from thesis to conclusion.'
		}
	}
};

const profiles: Record<'academic' | 'general', StyleProfile> = {
	academic: JSON.parse(
		await readFile(
			'../.agents/skills/ielts-exam-builder/references/style-profiles/writing-academic.json',
			'utf8'
		)
	),
	general: JSON.parse(
		await readFile(
			'../.agents/skills/ielts-exam-builder/references/style-profiles/writing-general.json',
			'utf8'
		)
	)
};

const supabase = createSupabaseAdmin();
const { data: exams, error } = await supabase
	.from('ielts_exams')
	.select('id, slug, skill, track, payload')
	.eq('skill', 'writing')
	.order('created_at', { ascending: false });

if (error || !exams) {
	console.error('Failed to fetch writing exams:', error?.message);
	process.exit(1);
}

const summary: Array<{
	slug: string;
	track: string;
	task1Theme: string;
	task2Theme: string;
	fidelityOk: boolean;
	updatedSupabase: boolean;
	updatedLocalScratch: boolean;
}> = [];

for (const row of exams) {
	const tailored = TAILORED_STRUCTURES[row.slug];
	if (!tailored) {
		console.error(`No tailored structure defined for slug: ${row.slug}`);
		process.exit(1);
	}

	const payload = structuredClone(row.payload) as WritingExamPayload;
	payload.tasks = [
		{ ...payload.tasks[0], structureSuggestion: tailored.task1 },
		{ ...payload.tasks[1], structureSuggestion: tailored.task2 }
	];

	const track = row.track === 'general' ? 'general' : 'academic';
	const fidelity = checkFidelity(
		{ skill: 'writing', track, payload },
		profiles[track]
	);
	if (!fidelity.ok || fidelity.warnings.length > 0) {
		console.error(`Fidelity check failed for ${row.slug}:`, fidelity);
		process.exit(1);
	}

	let updatedSupabase = false;
	let updatedLocalScratch = false;

	if (apply) {
		const { error: updateErr } = await supabase
			.from('ielts_exams')
			.update({ payload })
			.eq('id', row.id);
		if (updateErr) {
			console.error(`Failed to update ${row.slug} in Supabase:`, updateErr.message);
			process.exit(1);
		}
		updatedSupabase = true;

		const localPath = `scratch/ielts/${row.slug}.json`;
		if (existsSync(localPath)) {
			const localJson = JSON.parse(await readFile(localPath, 'utf8'));
			localJson.payload = payload;
			await writeFile(localPath, `${JSON.stringify(localJson, null, 2)}\n`, 'utf8');
			updatedLocalScratch = true;
		}
	}

	summary.push({
		slug: row.slug,
		track,
		task1Theme: tailored.task1.theme,
		task2Theme: tailored.task2.theme,
		fidelityOk: fidelity.ok,
		updatedSupabase,
		updatedLocalScratch
	});
}

console.log(JSON.stringify({ mode: apply ? 'apply' : 'dry-run', count: summary.length, summary }, null, 2));

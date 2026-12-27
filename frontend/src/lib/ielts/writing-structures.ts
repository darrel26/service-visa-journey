import type {
	IeltsTrack,
	WritingStructureStep,
	WritingTaskPrompt,
	WritingThemeId
} from './types';

export type { WritingThemeId };

export type WritingStructureItem = WritingStructureStep;

export interface WritingStructureGuide {
	id: WritingThemeId;
	shortLabel: string;
	heading: string;
	timingNote: string;
	whenToUse: string;
	overview: string;
	steps: WritingStructureItem[];
	checkNote: string;
}

export interface WritingStructureReference {
	label: string;
	url: string;
}

export const WRITING_STRUCTURE_REFERENCES: WritingStructureReference[] = [
	{
		label: 'IELTS.org Writing format',
		url: 'https://ielts.org/take-a-test/test-types/ielts-academic-test/ielts-academic-format-writing'
	},
	{
		label: 'IELTS Liz paragraph guide',
		url: 'https://ieltsliz.com/how-many-paragraphs-for-an-ielts-essay/'
	}
];

export const GENERAL_TASK1_STRUCTURES: WritingStructureGuide[] = [
	{
		id: 'letter_formal',
		shortLabel: 'Formal letter',
		heading: 'Task 1: Formal Letter',
		timingNote: '~20 minutes · 150+ words',
		whenToUse:
			'Writing to someone you do not know by name or an official body (company, council, hotel, airline, newspaper editor, agency).',
		overview:
			'Respond to the situation by addressing all three bullet points in connected prose (no street addresses at the top, no bulleted notes).',
		steps: [
			{
				label: 'Salutation',
				detail: 'Use "Dear Sir or Madam," (name unknown) or "Dear Mr/Ms [Surname]," (named formal recipient).'
			},
			{
				label: 'Opening (1 paragraph)',
				detail: 'State clearly why you are writing in your own words.'
			},
			{
				label: 'Body paragraphs (usually 3, ~40–60 words each)',
				detail: 'Dedicate one clear paragraph to each bullet point, backing it up with brief details or examples.'
			},
			{
				label: 'Sign-off',
				detail: 'Close with a polite action line, then "Yours faithfully," (with Sir/Madam) or "Yours sincerely," (with a named recipient).'
			}
		],
		checkNote:
			'Tone check: Keep formal letters free of contractions (write "I am", not "I\'m"), slang, and casual idioms.'
	},
	{
		id: 'letter_semi_formal',
		shortLabel: 'Semi-formal letter',
		heading: 'Task 1: Semi-formal Letter',
		timingNote: '~20 minutes · 150+ words',
		whenToUse:
			'Writing to someone you know in a professional or everyday context (landlord, neighbour, colleague, manager, club organiser, tutor).',
		overview:
			'Address all three bullet points in polite, natural connected prose (no street addresses at the top, no bulleted notes).',
		steps: [
			{
				label: 'Salutation',
				detail: 'Use "Dear Mr/Ms [Surname]," or "Dear [First name]," depending on how closely you know them.'
			},
			{
				label: 'Opening (1 paragraph)',
				detail: 'Open courteously and state why you are writing in your own words.'
			},
			{
				label: 'Body paragraphs (usually 3, ~40–60 words each)',
				detail: 'Dedicate one clear paragraph to each bullet point with practical details or examples.'
			},
			{
				label: 'Sign-off',
				detail: 'End with a polite closing line and "Kind regards," / "Best regards," / "Yours sincerely,".'
			}
		],
		checkNote:
			'Tone check: Polite and approachable—light contractions are acceptable, but avoid slang or overly casual phrasing.'
	},
	{
		id: 'letter_informal',
		shortLabel: 'Personal letter',
		heading: 'Task 1: Personal / Informal Letter',
		timingNote: '~20 minutes · 150+ words',
		whenToUse:
			'Writing to a friend, family member, or close classmate/flatmate about an everyday personal situation.',
		overview:
			'Address all three bullet points in warm, natural connected prose (no street addresses at the top, no bulleted notes).',
		steps: [
			{
				label: 'Salutation',
				detail: 'Use "Dear [First name]," or "Hi [First name],".'
			},
			{
				label: 'Opening (1 paragraph)',
				detail: 'Start with a warm greeting and briefly state why you are writing.'
			},
			{
				label: 'Body paragraphs (usually 3, ~40–60 words each)',
				detail: 'Dedicate one clear paragraph to each bullet point, adding personal details or examples.'
			},
			{
				label: 'Sign-off',
				detail: 'Close warmly and sign off with "Best wishes," / "All the best," / "Warmly," followed by your first name.'
			}
		],
		checkNote:
			'Tone check: Contractions and everyday expressions feel natural here—just keep your paragraphs well-organised and clear.'
	}
];

export const ACADEMIC_TASK1_STRUCTURES: WritingStructureGuide[] = [
	{
		id: 'academic_data',
		shortLabel: 'Chart / Graph / Table',
		heading: 'Task 1: Data Report (Chart, Graph, or Table)',
		timingNote: '~20 minutes · 150+ words · 4 paragraphs',
		whenToUse:
			'Summarizing trends over time or comparing figures across categories in a bar chart, line graph, pie chart, or table.',
		overview:
			'Write an objective, academic summary in connected prose. Select and compare key features—do not list every number or give personal opinions.',
		steps: [
			{
				label: 'Paragraph 1 — Introduction (1–2 sentences)',
				detail: 'Paraphrase the prompt: state what is shown, the categories/places, and the time period.'
			},
			{
				label: 'Paragraph 2 — Overview (2–3 sentences)',
				detail: 'Summarize the 2–3 biggest trends, highs/lows, or contrasts without specific numbers. Essential for Band 6+.'
			},
			{
				label: 'Paragraph 3 — Body 1 (Key Group A)',
				detail: 'Report specific figures and comparisons for the first logical group (e.g. rising categories or leading items).'
			},
			{
				label: 'Paragraph 4 — Body 2 (Key Group B)',
				detail: 'Report the remaining data, highlighting explicit comparisons and contrasts with Body 1.'
			}
		],
		checkNote:
			'Style check: No conclusion paragraph is needed—your Overview already covers the big picture. Keep register academic and neutral.'
	},
	{
		id: 'academic_process',
		shortLabel: 'Process diagram',
		heading: 'Task 1: Process Diagram Report',
		timingNote: '~20 minutes · 150+ words · 4 paragraphs',
		whenToUse:
			'Explaining how something is manufactured, works, or cycles through stages (man-made or natural process).',
		overview:
			'Describe every key stage in logical order using connected prose and clear sequencing linkers (no bulleted lists).',
		steps: [
			{
				label: 'Paragraph 1 — Introduction (1 sentence)',
				detail: 'Paraphrase what the diagram illustrates in your own words.'
			},
			{
				label: 'Paragraph 2 — Overview (1–2 sentences)',
				detail: 'State the total number of stages, where the process starts and finishes, and whether it is linear or cyclical.'
			},
			{
				label: 'Paragraph 3 — Body 1 (First half of stages)',
				detail: 'Walk through the opening stages in sequence ("First,", "Next,", "Once this is complete,").'
			},
			{
				label: 'Paragraph 4 — Body 2 (Second half of stages)',
				detail: 'Describe the remaining stages through to the final product or cycle reset.'
			}
		],
		checkNote:
			'Grammar check: Use present simple throughout—passive voice for man-made steps ("are sorted", "is heated") and active voice for natural cycles.'
	},
	{
		id: 'academic_map',
		shortLabel: 'Map comparison',
		heading: 'Task 1: Map Comparison Report',
		timingNote: '~20 minutes · 150+ words · 4 paragraphs',
		whenToUse:
			'Describing how a town, campus, building, or area changed between two time periods or is planned to change.',
		overview:
			'Summarize the overall transformation first, then group specific additions, removals, and replacements logically.',
		steps: [
			{
				label: 'Paragraph 1 — Introduction (1 sentence)',
				detail: 'Paraphrase what the maps depict and the time periods compared.'
			},
			{
				label: 'Paragraph 2 — Overview (2 sentences)',
				detail: 'State the main overall shift (e.g. more urbanised, pedestrianised, greener) and any major feature that stayed unchanged.'
			},
			{
				label: 'Paragraph 3 — Body 1 (Zone A or major changes)',
				detail: 'Group changes by compass area (e.g. north/west) or theme (housing, transport), noting what replaced what.'
			},
			{
				label: 'Paragraph 4 — Body 2 (Zone B or remaining changes)',
				detail: 'Cover the remaining areas clearly using location phrases ("to the east of", "adjacent to", "in place of").'
			}
		],
		checkNote:
			'Tense check: Past simple for past-to-past maps, present perfect for past-to-present, and planned/future passive for proposed maps.'
	}
];

export const TASK2_ESSAY_STRUCTURES: WritingStructureGuide[] = [
	{
		id: 'essay_opinion',
		shortLabel: 'Opinion (Agree / Disagree)',
		heading: 'Task 2: Opinion Essay',
		timingNote: '~40 minutes · 250+ words · 4 paragraphs',
		whenToUse:
			'Prompt asks "To what extent do you agree or disagree?" or "Do you agree or disagree?"',
		overview:
			'Take a clear, consistent position from introduction to conclusion using the standard 4-paragraph IELTS structure.',
		steps: [
			{
				label: 'Paragraph 1 — Introduction (2 sentences)',
				detail: 'Paraphrase the topic + write a clear thesis statement giving your opinion (agree, disagree, or partially agree).'
			},
			{
				label: 'Paragraph 2 — Body 1 (Main Reason 1)',
				detail: 'Topic sentence for your first reason → explain why → concrete example or result supporting your stance.'
			},
			{
				label: 'Paragraph 3 — Body 2 (Main Reason 2)',
				detail: 'Second distinct reason (or a balanced concession if partially agreeing) → explanation → relevant example.'
			},
			{
				label: 'Paragraph 4 — Conclusion (1–2 sentences)',
				detail: 'Summarize your two main points and restate your opinion in fresh words—do not introduce new ideas.'
			}
		],
		checkNote:
			'Paragraph rule: Stick to 4 well-developed paragraphs; 5–6 short paragraphs often leave ideas under-developed.'
	},
	{
		id: 'essay_discussion',
		shortLabel: 'Discussion (Both views)',
		heading: 'Task 2: Discussion + Opinion Essay',
		timingNote: '~40 minutes · 250+ words · 4 paragraphs',
		whenToUse:
			'Prompt says "Discuss both views and give your own opinion."',
		overview:
			'Examine both perspectives fairly while keeping your own opinion clear throughout—not hidden until the last sentence.',
		steps: [
			{
				label: 'Paragraph 1 — Introduction (2–3 sentences)',
				detail: 'Paraphrase both viewpoints + clearly state which side you support.'
			},
			{
				label: 'Paragraph 2 — Body 1 (First view)',
				detail: 'Explain why some people hold the first view (often the side you disagree with) with reasoning and an example.'
			},
			{
				label: 'Paragraph 3 — Body 2 (Second view + your stance)',
				detail: 'Explain the other view in depth with an example, making clear why you find this side more convincing.'
			},
			{
				label: 'Paragraph 4 — Conclusion (1–2 sentences)',
				detail: 'Briefly summarize both sides and reaffirm your final opinion.'
			}
		],
		checkNote:
			'Paragraph rule: 4 paragraphs keeps both sides balanced; only add a brief 3rd body paragraph if you hold a distinct middle-ground view.'
	},
	{
		id: 'essay_advantages',
		shortLabel: 'Advantages & Disadvantages',
		heading: 'Task 2: Advantages & Disadvantages Essay',
		timingNote: '~40 minutes · 250+ words · 4 paragraphs',
		whenToUse:
			'Prompt asks "What are the advantages and disadvantages?" or "Do the advantages outweigh the disadvantages?"',
		overview:
			'Group all benefits in Body 1 and all drawbacks in Body 2 so your argument stays easy to follow.',
		steps: [
			{
				label: 'Paragraph 1 — Introduction (2 sentences)',
				detail: 'Paraphrase the topic + outline statement (if asked "outweigh?", explicitly state which side is heavier).'
			},
			{
				label: 'Paragraph 2 — Body 1 (Advantages)',
				detail: 'Develop 1–2 key advantages with clear explanation and a real-world example.'
			},
			{
				label: 'Paragraph 3 — Body 2 (Disadvantages)',
				detail: 'Develop 1–2 key disadvantages with explanation and an example (show why one side matters more if asked "outweigh?").'
			},
			{
				label: 'Paragraph 4 — Conclusion (1–2 sentences)',
				detail: 'Summarize both sides and restate your overall judgement if the prompt asks for it.'
			}
		],
		checkNote:
			'Task check: Only declare which side "outweighs" the other when the prompt asks for your judgement; otherwise stay balanced.'
	},
	{
		id: 'essay_problem_solution',
		shortLabel: 'Problem / Cause & Solution',
		heading: 'Task 2: Problem & Solution Essay',
		timingNote: '~40 minutes · 250+ words · 4 paragraphs',
		whenToUse:
			'Prompt asks for the causes or problems of an issue and what solutions or measures can address it.',
		overview:
			'Present focused causes/problems in Body 1 and pair them with practical, matching solutions in Body 2.',
		steps: [
			{
				label: 'Paragraph 1 — Introduction (2 sentences)',
				detail: 'Paraphrase the issue + outline that you will examine the main causes/problems and realistic solutions.'
			},
			{
				label: 'Paragraph 2 — Body 1 (Causes or Problems)',
				detail: 'Explain 1–2 primary causes or problems, how they arise, and support with a brief example.'
			},
			{
				label: 'Paragraph 3 — Body 2 (Solutions)',
				detail: 'Propose 1–2 concrete solutions (who should act and how) that directly tackle the points in Body 1.'
			},
			{
				label: 'Paragraph 4 — Conclusion (1–2 sentences)',
				detail: 'Summarize the core issue and the main measures needed to resolve it.'
			}
		],
		checkNote:
			'Coherence check: Make sure each solution directly links back to a cause or problem you raised in Body 1.'
	},
	{
		id: 'essay_two_part',
		shortLabel: 'Two-part / Direct questions',
		heading: 'Task 2: Two-Part Question Essay',
		timingNote: '~40 minutes · 250+ words · 4 paragraphs',
		whenToUse:
			'Prompt asks two separate direct questions (e.g. "Why is this happening? Is it a positive or negative development?").',
		overview:
			'Give equal weight to both questions by dedicating Body 1 to Question 1 and Body 2 to Question 2.',
		steps: [
			{
				label: 'Paragraph 1 — Introduction (2 sentences)',
				detail: 'Paraphrase the situation + briefly signal your direct answer to both questions.'
			},
			{
				label: 'Paragraph 2 — Body 1 (Answer Question 1)',
				detail: 'Direct topic sentence answering the first question → explanation → supporting example.'
			},
			{
				label: 'Paragraph 3 — Body 2 (Answer Question 2)',
				detail: 'Direct topic sentence answering the second question → explanation → supporting example.'
			},
			{
				label: 'Paragraph 4 — Conclusion (1–2 sentences)',
				detail: 'Wrap up your answers to both questions concisely without adding new arguments.'
			}
		],
		checkNote:
			'Task check: Answer both questions fully—under-developing either question caps your Task Response score.'
	}
];

export function getWritingStructuresForTask(
	task: Pick<WritingTaskPrompt, 'id' | 'visual' | 'bulletPoints'>,
	track: IeltsTrack
): WritingStructureGuide[] {
	if (task.id === 'task2') {
		return TASK2_ESSAY_STRUCTURES;
	}
	const isLetterTask =
		track === 'general' || (!task.visual && Array.isArray(task.bulletPoints) && task.bulletPoints.length > 0);
	return isLetterTask ? GENERAL_TASK1_STRUCTURES : ACADEMIC_TASK1_STRUCTURES;
}

export function getDetectedStructureLabel(
	task: Pick<WritingTaskPrompt, 'id' | 'prompt' | 'visual' | 'bulletPoints' | 'structureSuggestion'>,
	track: IeltsTrack
): string {
	const structures = getWritingStructuresForTask(task, track);
	const themeId = detectWritingTheme(task, track);
	return structures.find((g) => g.id === themeId)?.shortLabel ?? structures[0].shortLabel;
}

export function detectWritingTheme(
	task: Pick<WritingTaskPrompt, 'id' | 'prompt' | 'visual' | 'bulletPoints' | 'structureSuggestion'>,
	track: IeltsTrack
): WritingThemeId {
	const allowed = getWritingStructuresForTask(task, track);
	if (
		task.structureSuggestion?.theme &&
		allowed.some((guide) => guide.id === task.structureSuggestion?.theme)
	) {
		return task.structureSuggestion.theme;
	}

	const text = task.prompt.toLowerCase();

	if (task.id === 'task1') {
		const isLetterTask =
			track === 'general' ||
			(!task.visual && Array.isArray(task.bulletPoints) && task.bulletPoints.length > 0);

		if (isLetterTask) {
			if (
				/\b(friend|pen\s?pal|relative|cousin|brother|sister|parents?|family|classmate|flatmate|roommate)\b/.test(
					text
				)
			) {
				return 'letter_informal';
			}
			if (
				/\b(colleague|co-?worker|neighbou?r|landlord|club|tutor|teacher|professor|your manager|team)\b/.test(
					text
				)
			) {
				return 'letter_semi_formal';
			}
			return 'letter_formal';
		}

		if (task.visual?.kind === 'process' || /\b(process|diagram|stages?|how .+ is made|cycle)\b/.test(text)) {
			return 'academic_process';
		}
		if (task.visual?.kind === 'map' || /\b(maps?|floor\s?plan|layout)\b/.test(text)) {
			return 'academic_map';
		}
		return 'academic_data';
	}

	// Task 2 essay detection
	if (/\b(discuss both|both views|both sides|both of these views)\b/.test(text)) {
		return 'essay_discussion';
	}
	if (/\b(advantages?|disadvantages?|outweigh|benefits and drawbacks)\b/.test(text)) {
		return 'essay_advantages';
	}
	if (
		/\b(solutions?|measures|how can this be solved|what can be done)\b/.test(text) ||
		(/\b(causes?|problems?)\b/.test(text) && /\b(solve|address|tackle|reduce|prevent)\b/.test(text))
	) {
		return 'essay_problem_solution';
	}

	const questionMarks = (task.prompt.match(/\?/g) ?? []).length;
	if (questionMarks >= 2) {
		return 'essay_two_part';
	}

	return 'essay_opinion';
}

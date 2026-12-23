import type { IeltsExamTrack, IeltsSkill } from './types';

export interface IeltsUpdateNote {
	id: string;
	title: string;
	badge: string;
	summary: string;
	sourceUrl: string;
	sourceLabel: string;
}

export interface IeltsResourceLink {
	id: string;
	title: string;
	provider: string;
	description: string;
	url: string;
	skill: IeltsSkill | 'speaking' | 'all';
	track: IeltsExamTrack;
	format: 'Interactive Sim' | 'Official PDF' | 'Practice Hub' | 'Rubric';
}

export const IELTS_2026_2027_UPDATES: IeltsUpdateNote[] = [
	{
		id: 'computer-delivered-default',
		title: 'Computer-Delivered Is Now the Global Standard (Mid-2026+)',
		badge: '2026–2027 Delivery',
		summary:
			'Traditional paper-based IELTS has been phased out globally from mid-2026. Listening, Reading, and Writing are delivered on computer with faster results (1–5 days) and ~2 minutes digital review time after Listening instead of a 10-minute paper transfer.',
		sourceUrl: 'https://ielts.org/news-and-insights/updates-to-ielts-test-delivery',
		sourceLabel: 'ielts.org Delivery Update'
	},
	{
		id: 'writing-on-paper-hybrid',
		title: 'Optional "Writing on Paper" Hybrid Mode',
		badge: 'Selected Markets',
		summary:
			'In selected markets, candidates can take Listening and Reading on computer while handwriting Writing responses on paper. Scores remain directly comparable across modes.',
		sourceUrl: 'https://ielts.org/news-and-insights/updates-to-ielts-test-delivery',
		sourceLabel: 'ielts.org Delivery Update'
	},
	{
		id: 'osr-mode-matching',
		title: 'One Skill Retake (OSR) Within 60 Days — Mode-Matched',
		badge: 'Retake Rule',
		summary:
			'Eligible computer test takers can retake one skill within 60 days. OSR is also supported for Writing on Paper, but must be taken in the exact same delivery mode as the original full test.',
		sourceUrl: 'https://ielts.org/take-a-test/booking-your-test/one-skill-retake',
		sourceLabel: 'ielts.org One Skill Retake'
	},
	{
		id: 'ukvi-selt-digital',
		title: 'UKVI SELT Is Fully Digital Only & Strict Anti-Template Marking',
		badge: 'Compliance',
		summary:
			'UK Visas & Immigration (SELT) tests are digital-only. Examiners strictly penalize memorized generic Writing templates that fail to address the specific prompt.',
		sourceUrl: 'https://ielts.org/news-and-insights/updates-to-ielts-test-delivery',
		sourceLabel: 'ielts.org Official Notice'
	}
];

export const IELTS_OFFICIAL_RESOURCES: IeltsResourceLink[] = [
	{
		id: 'ielts-org-academic-samples',
		title: 'Official IELTS Academic Sample Questions & Transcripts',
		provider: 'IELTS.org',
		description:
			'Official Listening, Academic Reading, Academic Writing, and Speaking sample tasks with PDF answer keys and transcripts.',
		url: 'https://ielts.org/take-a-test/preparation-resources/sample-test-questions/academic-test',
		skill: 'all',
		track: 'academic',
		format: 'Practice Hub'
	},
	{
		id: 'ielts-org-general-samples',
		title: 'Official IELTS General Training Sample Questions',
		provider: 'IELTS.org',
		description:
			'Official General Training Reading, Letter & Essay Writing, Listening, and Speaking sample papers.',
		url: 'https://ielts.org/take-a-test/preparation-resources/sample-test-questions/general-training-test',
		skill: 'all',
		track: 'general',
		format: 'Practice Hub'
	},
	{
		id: 'inspera-listening-sim',
		title: 'Official Inspera Computer Listening Simulator (4 Parts, 40 Qs)',
		provider: 'IELTS / Inspera',
		description:
			'Practice on the exact computer-delivered exam interface with four recordings and 40 timed questions.',
		url: 'https://demo-ielts.inspera.com/player/?assessmentRunId=131012334&context=exam',
		skill: 'listening',
		track: 'shared',
		format: 'Interactive Sim'
	},
	{
		id: 'inspera-reading-sim',
		title: 'Official Inspera Computer Academic Reading Simulator (3 Texts)',
		provider: 'IELTS / Inspera',
		description:
			'Split-screen computer-delivered Reading simulation with highlighting, notes, and 40 official questions.',
		url: 'https://demo-ielts.inspera.com/player/?assessmentRunId=131013388&context=exam',
		skill: 'reading',
		track: 'academic',
		format: 'Interactive Sim'
	},
	{
		id: 'bc-familiarisation',
		title: 'IELTS on Computer Familiarisation Test',
		provider: 'British Council',
		description:
			'Free full familiarisation mock test to rehearse navigation, on-screen timers, and typing workflow.',
		url: 'https://takeielts.britishcouncil.org/prepare/ielts-free-practice-mock-tests/ielts-familiarisation-test',
		skill: 'all',
		track: 'shared',
		format: 'Interactive Sim'
	},
	{
		id: 'bc-academic-mocks',
		title: 'Free IELTS Academic Mock Tests with Answer Keys',
		provider: 'British Council',
		description:
			'Section-by-section Academic Listening, Reading, Writing, and Speaking mock tests updated for 2026.',
		url: 'https://takeielts.britishcouncil.org/prepare/ielts-free-practice-mock-tests/academic',
		skill: 'all',
		track: 'academic',
		format: 'Practice Hub'
	},
	{
		id: 'bc-general-mocks',
		title: 'Free IELTS General Training Mock Tests with Answer Keys',
		provider: 'British Council',
		description:
			'Everyday workplace/notice Reading passages, Task 1 letters, Task 2 essays, and shared Listening/Speaking mocks.',
		url: 'https://takeielts.britishcouncil.org/prepare/ielts-free-practice-mock-tests/general-training',
		skill: 'all',
		track: 'general',
		format: 'Practice Hub'
	},
	{
		id: 'ielts-writing-descriptors',
		title: 'Official IELTS Writing Band Score Descriptors (PDF)',
		provider: 'IELTS.org',
		description:
			'Exact official Band 0–9 grading rubric across Task Achievement/Response, Coherence & Cohesion, Lexical Resource, and Grammar.',
		url: 'https://ielts.org/cdn/ielts-downloadable-assets/ielts-guidance-and-support/ielts-guides/ielts-writing-band-descriptors.pdf',
		skill: 'writing',
		track: 'shared',
		format: 'Rubric'
	},
	{
		id: 'ielts-speaking-descriptors',
		title: 'Official IELTS Speaking Band Score Descriptors (PDF)',
		provider: 'IELTS.org',
		description:
			'Official rubric for Fluency & Coherence, Lexical Resource, Grammatical Range & Accuracy, and Pronunciation.',
		url: 'https://ielts.org/cdn/ielts-downloadable-assets/ielts-guidance-and-support/ielts-guides/ielts-speaking-band-descriptors.pdf',
		skill: 'speaking',
		track: 'shared',
		format: 'Rubric'
	},
	{
		id: 'magoosh-practice-tests',
		title: 'Magoosh Free IELTS Practice Tests (Academic & General PDFs + Videos)',
		provider: 'Magoosh',
		description:
			'Full-length Academic and General Training PDFs plus standalone timed video tests with detailed explanations.',
		url: 'https://magoosh.com/ielts/ielts-practice-test/',
		skill: 'all',
		track: 'shared',
		format: 'Practice Hub'
	}
];

export function recommendTrackForTemplate(templateId: string | undefined): 'academic' | 'general' {
	if (templateId === 'au-whv-462') return 'general';
	return 'academic';
}

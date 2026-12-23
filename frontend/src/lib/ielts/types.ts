export type IeltsSkill = 'reading' | 'writing' | 'listening';
export type IeltsTrack = 'academic' | 'general';
export type IeltsExamTrack = IeltsTrack | 'shared';
export type SubmissionStage = 'draft' | 'submitted' | 'reviewing' | 'reviewed';

export type QuestionKind =
	| 'multiple_choice'
	| 'true_false_ng'
	| 'yes_no_ng'
	| 'short_answer'
	| 'matching'
	| 'completion';

export interface IeltsQuestion {
	id: string;
	number: number;
	kind: QuestionKind;
	prompt: string;
	instruction?: string;
	options?: string[];
	wordLimit?: string;
}

export interface ReadingPassage {
	id: string;
	label: string;
	title: string;
	subtitle?: string;
	paragraphs: string[];
	questions: IeltsQuestion[];
}

export interface ReadingExamPayload {
	kind: 'reading';
	instructions: string;
	passages: ReadingPassage[];
}

export interface WritingTaskPrompt {
	id: 'task1' | 'task2';
	title: string;
	recommendedMinutes: number;
	minWords: number;
	weightNote: string;
	prompt: string;
	visualDataSummary?: string;
	bulletPoints?: string[];
	antiTemplateReminder?: string;
}

export interface WritingExamPayload {
	kind: 'writing';
	instructions: string;
	tasks: [WritingTaskPrompt, WritingTaskPrompt];
}

export interface ListeningScriptSegment {
	speaker: string;
	text: string;
}

export interface ListeningPart {
	id: string;
	partNumber: number;
	title: string;
	context: string;
	audioUrl?: string;
	scriptSegments: ListeningScriptSegment[];
	questions: IeltsQuestion[];
}

export interface ListeningExamPayload {
	kind: 'listening';
	instructions: string;
	reviewMinutesNote: string;
	parts: ListeningPart[];
}

export type IeltsExamPayload = ReadingExamPayload | WritingExamPayload | ListeningExamPayload;

export interface IeltsExamRow {
	id: string;
	slug: string;
	topic_fingerprint: string;
	title: string;
	summary: string;
	skill: IeltsSkill;
	track: IeltsExamTrack;
	exam_year_tag: string;
	duration_minutes: number;
	question_count: number;
	difficulty_min: number;
	difficulty_max: number;
	payload: IeltsExamPayload;
	is_published: boolean;
	created_at: string;
}

export interface IeltsExamKeyPayload {
	answers: Record<string, string | string[]>;
	explanations?: Record<string, string>;
	modelResponses?: Record<string, string>;
}

export interface IeltsSubmissionRow {
	id: string;
	user_id: string;
	exam_id: string;
	skill: IeltsSkill;
	track: IeltsTrack;
	stage: SubmissionStage;
	answers: Record<string, string>;
	word_counts: Record<string, number>;
	elapsed_seconds: number;
	started_at: string;
	submitted_at: string | null;
	claimed_at: string | null;
	reviewed_at: string | null;
	updated_at: string;
}

export interface ReviewCriterionScore {
	band: number;
	comment: string;
}

export interface ReviewItemFeedback {
	questionId: string;
	questionNumber?: number;
	userAnswer: string;
	expectedAnswer?: string;
	isCorrect?: boolean;
	note: string;
}

export interface IeltsReviewRow {
	id: string;
	submission_id: string;
	user_id: string;
	overall_band: number;
	raw_score: number | null;
	max_score: number | null;
	criteria_scores: Record<string, ReviewCriterionScore>;
	item_feedback: ReviewItemFeedback[];
	strengths: string[];
	improvements: string[];
	summary: string;
	reviewer_meta: Record<string, unknown>;
	created_at: string;
}

export interface ExamDifficulty {
	min: number;
	max: number;
}

export interface PublishExamBundle {
	slug: string;
	topic_fingerprint: string;
	title: string;
	summary: string;
	skill: IeltsSkill;
	track: IeltsExamTrack;
	exam_year_tag?: string;
	duration_minutes: number;
	question_count?: number;
	difficulty: ExamDifficulty;
	is_published?: boolean;
	payload: IeltsExamPayload;
	answer_key: IeltsExamKeyPayload;
	rubric_notes?: Record<string, unknown>;
}

export interface PublishReviewInput {
	submission_id: string;
	overall_band: number;
	raw_score?: number | null;
	max_score?: number | null;
	criteria_scores?: Record<string, ReviewCriterionScore>;
	item_feedback?: ReviewItemFeedback[];
	strengths: string[];
	improvements: string[];
	summary: string;
	reviewer_meta?: Record<string, unknown>;
}

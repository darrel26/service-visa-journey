export type TemplateCategory = 'visa' | 'scholarship' | 'study_abroad' | 'custom';

export type LifecycleMode = 'ballot_sprint' | 'staged_intake';

export type ItemStatus = 'not_started' | 'in_progress' | 'done';

export type TranslationStatus = 'not_needed' | 'required' | 'conditional';

export type VerificationStatus = 'official' | 'unverified' | 'assumed';

export type SourceMonitorStatus =
	| 'verified_live'
	| 'reviewed_manually'
	| 'changed'
	| 'manual_check'
	| 'error'
	| 'no_changes';

export interface GateMeta {
	id: string;
	label: string;
	dayRange: string;
	dayStart: number;
	dayEnd: number;
	summary: string;
}

export interface ChecklistItem {
	id: string;
	title: string;
	localTerm?: string;
	gate: string;
	status: ItemStatus;
	translationStatus: TranslationStatus;
	translationSummary: string;
	owner: string;
	sourceUrl: string;
	sourceLabel: string;
	verification: VerificationStatus;
	notes: string;
	custom?: boolean;
}

export interface OfficialSourcePage {
	id: string;
	title: string;
	url: string;
	lastCheckedLabel: string;
	status: SourceMonitorStatus;
	contentHash: string;
	summary: string;
}

export interface RuleVerificationItem {
	id: string;
	rule: string;
	detail: string;
	status: VerificationStatus;
	sourceUrl: string;
}

export interface PhaseMeta {
	id: string;
	label: string;
	heading: string;
	shortBadge: string;
	description: string;
	isSprintPhase?: boolean;
	isCompletedPhase?: boolean;
}

export interface MilestoneMeta {
	id: string;
	label: string;
	dateIso: string;
	timeNote?: string;
	detail?: string;
}

export interface OutcomeActionMeta {
	id: string;
	label: string;
	fromPhases: string[];
	targetPhase: string;
	variant: 'primary' | 'secondary' | 'muted';
	requiresTriggerDate?: boolean;
	triggerDatePrompt?: string;
	confirmLabel?: string;
}

export interface ReferenceCostItem {
	label: string;
	amountTarget: number;
	required: boolean;
}

export interface IdCheckDocumentMeta {
	id: string;
	label: string;
}

export interface IdCheckFieldMeta {
	key: string;
	label: string;
	placeholder: string;
}

export interface ClockDisplayConfig {
	agencyTzLabel: string;
	localTzLabel: string;
	localIanaTz: string;
	tzNote: string;
	cutoffTimeLocal: string;
	cutoffTimeAgency: string;
}

export interface ClockConfig extends ClockDisplayConfig {
	sprintDays: number;
	targetWindowStartDay: number;
	targetWindowEndDay: number;
	blockerAlertDay: number;
	defaultTriggerDateIso: string;
	defaultSimulatedTodayIso: string;
	unlockTriggerDatesByPhase?: Record<string, string>;
}

export interface MoneyTemplateConfig {
	targetCurrency: string;
	homeCurrency: string;
	defaultFxHomePerTarget: number;
	defaultBalanceTarget: number;
	defaultDailySavingsTarget: number;
	sampleBalanceTarget?: number;
	sampleDailySavingsTarget?: number;
	mandatoryMinTarget: number;
	bufferTarget: number;
	defaultTargetDateIso: string;
	complianceNote: string;
	referenceCosts: ReferenceCostItem[];
}

export interface TranslationGuideConfig {
	title: string;
	sourceUrl: string;
	rules: string[];
	showTranslationFilters: boolean;
}

export interface IdCheckTemplateConfig {
	subtitle: string;
	documents: IdCheckDocumentMeta[];
	fields: IdCheckFieldMeta[];
}

export interface PostGrantReminder {
	title: string;
	detail: string;
}

export interface JourneyTemplate {
	id: string;
	name: string;
	shortName: string;
	category: TemplateCategory;
	originLabel: string;
	destinationLabel: string;
	cycleLabel: string;
	summary: string;
	disclaimer: string;
	lifecycleMode: LifecycleMode;
	clock: ClockConfig;
	phases: PhaseMeta[];
	defaultPhaseId: string;
	milestones: MilestoneMeta[];
	outcomeBanner: {
		titleByPhase: Record<string, string>;
		subtitle: string;
	};
	outcomeActions: OutcomeActionMeta[];
	gates: GateMeta[];
	initialChecklist: ChecklistItem[];
	translationGuide: TranslationGuideConfig;
	money: MoneyTemplateConfig;
	idCheck: IdCheckTemplateConfig;
	officialSources: OfficialSourcePage[];
	ruleVerifications: RuleVerificationItem[];
	primarySourceUrl: string;
	primarySourceLabel: string;
	defaultKeyEventDateIso: string;
	keyEventLabel: string;
	postGrantReminders: PostGrantReminder[];
}

export interface JourneyMoneyState {
	targetCurrency: string;
	homeCurrency: string;
	currentBalance: number;
	fxHomePerTarget: number;
	dailySavings: number;
	mandatoryMin: number;
	bufferTarget: number;
	targetDateIso: string;
}

export interface JourneyInstance {
	id: string;
	templateId: string;
	title: string;
	cycleLabel: string;
	createdAtIso: string;
	phase: string;
	previousPhase: string | null;
	previousTriggerDateIso?: string | null;
	previousTargetDateIso?: string | null;
	triggerDateIso: string;
	useSimulatedToday: boolean;
	simulatedTodayIso: string;
	unlockControlsEarly: boolean;
	sprintDaysOverride?: number;
	clock: ClockDisplayConfig;
	milestones: MilestoneMeta[];
	referenceCosts: ReferenceCostItem[];
	idCheck: IdCheckTemplateConfig;
	checklist: ChecklistItem[];
	money: JourneyMoneyState;
	idVerification: {
		verifiedMatch: boolean;
		verifiedAtLabel: string | null;
	};
	notifications: {
		email: string;
		emailEnabled: boolean;
		remind7d: boolean;
		remind3d: boolean;
		remind1d: boolean;
		keyEventDateIso: string;
	};
	monitorPages: OfficialSourcePage[];
}

export interface MultiJourneyStoreState {
	version: 2;
	activeJourneyId: string | null;
	journeys: JourneyInstance[];
}

export interface CreateJourneyOptions {
	title?: string;
	cycleLabel?: string;
	targetCurrency?: string;
	homeCurrency?: string;
	fxHomePerTarget?: number;
	sprintDays?: number;
	startingBalance?: number;
}

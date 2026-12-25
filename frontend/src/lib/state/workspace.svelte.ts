import { browser } from '$app/env';
import { DEFAULT_TEMPLATE_ID, getTemplateById } from '#lib/templates/catalog.ts';
import {
	computeSprintWindow,
	daysBetweenIso,
	formatNowTimestamp,
	getTodayIso,
	type SprintWindowDates
} from '#lib/templates/format.ts';
import type {
	ChecklistItem,
	ClockDisplayConfig,
	CreateJourneyOptions,
	ItemStatus,
	JourneyInstance,
	JourneyTemplate,
	MilestoneMeta,
	MultiJourneyStoreState,
	OfficialSourcePage,
	PhaseMeta,
	ReferenceCostItem,
	TranslationStatus,
	VerificationStatus
} from '#lib/templates/types.ts';

export const STORAGE_KEY_V2 = 'journeys_workspace_v2';
export const LEGACY_STORAGE_KEY_V1 = 'whv462_workspace_v1';

interface LegacyV1Workspace {
	phase?: string;
	previousPhase?: string | null;
	selectionDateIso?: string;
	simulatedTodayIso?: string;
	unlockDrawControlsEarly?: boolean;
	checklist?: Array<
		Omit<ChecklistItem, 'localTerm'> & { indonesianTerm?: string; localTerm?: string }
	>;
	money?: {
		currentBalanceAud?: number;
		fxIdrPerAud?: number;
		dailySavingsAud?: number;
		mandatoryMinAud?: number;
		bufferTargetAud?: number;
		targetLodgeIso?: string;
	};
	idVerification?: {
		verifiedMatch?: boolean;
		verifiedAtWib?: string | null;
	};
	notifications?: {
		email?: string;
		emailEnabled?: boolean;
		remind7d?: boolean;
		remind3d?: boolean;
		remind1d?: boolean;
		englishTestDateIso?: string;
	};
	monitorPages?: Array<
		Omit<OfficialSourcePage, 'lastCheckedLabel'> & {
			lastCheckedWib?: string;
			lastCheckedLabel?: string;
		}
	>;
}

function defaultClockFromTemplate(template: JourneyTemplate): ClockDisplayConfig {
	return {
		agencyTzLabel: template.clock.agencyTzLabel,
		localTzLabel: template.clock.localTzLabel,
		localIanaTz: template.clock.localIanaTz,
		tzNote: template.clock.tzNote,
		cutoffTimeLocal: template.clock.cutoffTimeLocal,
		cutoffTimeAgency: template.clock.cutoffTimeAgency
	};
}

export function buildJourneyFromTemplate(
	template: JourneyTemplate,
	options: CreateJourneyOptions = {}
): JourneyInstance {
	const id = `journey-${template.id}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
	const title = options.title?.trim() || template.shortName;
	const cycleLabel = options.cycleLabel?.trim() || template.cycleLabel;
	const targetCurrency = (
		options.targetCurrency?.trim() || template.money.targetCurrency
	).toUpperCase();
	const homeCurrency = (options.homeCurrency?.trim() || template.money.homeCurrency).toUpperCase();
	const fxHomePerTarget =
		typeof options.fxHomePerTarget === 'number' && options.fxHomePerTarget > 0
			? options.fxHomePerTarget
			: template.money.defaultFxHomePerTarget;
	const startingBalance =
		typeof options.startingBalance === 'number' && options.startingBalance >= 0
			? options.startingBalance
			: template.money.defaultBalanceTarget;

	return {
		id,
		templateId: template.id,
		title,
		cycleLabel,
		createdAtIso: getTodayIso(template.clock.localIanaTz),
		phase: template.defaultPhaseId,
		previousPhase: null,
		previousTriggerDateIso: null,
		previousTargetDateIso: null,
		triggerDateIso: template.clock.defaultTriggerDateIso,
		useSimulatedToday: false,
		simulatedTodayIso: getTodayIso(template.clock.localIanaTz),
		unlockControlsEarly: false,
		sprintDaysOverride:
			typeof options.sprintDays === 'number' && options.sprintDays > 0
				? options.sprintDays
				: undefined,
		clock: defaultClockFromTemplate(template),
		milestones: structuredClone(template.milestones),
		referenceCosts: structuredClone(template.money.referenceCosts),
		idCheck: structuredClone(template.idCheck),
		checklist: structuredClone(template.initialChecklist),
		money: {
			targetCurrency,
			homeCurrency,
			currentBalance: startingBalance,
			fxHomePerTarget,
			dailySavings: template.money.defaultDailySavingsTarget,
			mandatoryMin: template.money.mandatoryMinTarget,
			bufferTarget: template.money.bufferTarget,
			targetDateIso: template.money.defaultTargetDateIso
		},
		idVerification: {
			verifiedMatch: false,
			verifiedAtLabel: null
		},
		notifications: {
			email: '',
			emailEnabled: false,
			remind7d: true,
			remind3d: true,
			remind1d: true,
			keyEventDateIso: template.defaultKeyEventDateIso
		},
		monitorPages: structuredClone(template.officialSources)
	};
}

export function sanitizeExternalUrl(raw: unknown, fallback = ''): string {
	if (typeof raw !== 'string') return fallback;
	const trimmed = raw.trim();
	if (!trimmed) return fallback;
	try {
		const parsed = new URL(trimmed);
		if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
			return parsed.toString();
		}
		return fallback;
	} catch {
		return fallback;
	}
}

function finiteOr(raw: unknown, fallback: number): number {
	return typeof raw === 'number' && Number.isFinite(raw) ? raw : fallback;
}

function isoDateOr(raw: unknown, fallback: string): string {
	return typeof raw === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(raw) ? raw : fallback;
}

function normalizeJourney(raw: Partial<JourneyInstance>): JourneyInstance {
	const template = getTemplateById(raw.templateId ?? DEFAULT_TEMPLATE_ID);
	const base = buildJourneyFromTemplate(template, {
		title: typeof raw.title === 'string' && raw.title.trim() ? raw.title : template.shortName,
		cycleLabel:
			typeof raw.cycleLabel === 'string' && raw.cycleLabel.trim()
				? raw.cycleLabel
				: template.cycleLabel
	});

	const rawMoney = raw.money ?? ({} as Partial<JourneyInstance['money']>);
	const rawChecklist = Array.isArray(raw.checklist)
		? raw.checklist
				.filter((item): item is ChecklistItem => Boolean(item && typeof item === 'object'))
				.map((item) => ({
					...item,
					sourceUrl: sanitizeExternalUrl(item.sourceUrl)
				}))
		: structuredClone(template.initialChecklist);

	const rawMonitorPages = Array.isArray(raw.monitorPages)
		? raw.monitorPages
				.filter((page): page is OfficialSourcePage => Boolean(page && typeof page === 'object'))
				.map((page) => ({
					...page,
					url: sanitizeExternalUrl(page.url, 'https://example.invalid')
				}))
		: structuredClone(template.officialSources);

	return {
		...base,
		...raw,
		triggerDateIso: isoDateOr(raw.triggerDateIso, base.triggerDateIso),
		simulatedTodayIso: isoDateOr(raw.simulatedTodayIso, base.simulatedTodayIso),
		clock: {
			...base.clock,
			...(raw.clock ?? {})
		},
		milestones:
			Array.isArray(raw.milestones) ? raw.milestones : structuredClone(template.milestones),
		referenceCosts:
			Array.isArray(raw.referenceCosts)
				? raw.referenceCosts
				: structuredClone(template.money.referenceCosts),
		idCheck:
			raw.idCheck &&
			Array.isArray(raw.idCheck.documents) &&
			Array.isArray(raw.idCheck.fields)
				? raw.idCheck
				: structuredClone(template.idCheck),
		checklist: rawChecklist,
		money: {
			...base.money,
			...rawMoney,
			fxHomePerTarget: Math.max(0.0001, finiteOr(rawMoney.fxHomePerTarget, base.money.fxHomePerTarget)),
			currentBalance: Math.max(0, finiteOr(rawMoney.currentBalance, base.money.currentBalance)),
			dailySavings: Math.max(0, finiteOr(rawMoney.dailySavings, base.money.dailySavings)),
			mandatoryMin: Math.max(0, finiteOr(rawMoney.mandatoryMin, base.money.mandatoryMin)),
			bufferTarget: Math.max(0, finiteOr(rawMoney.bufferTarget, base.money.bufferTarget)),
			targetDateIso: isoDateOr(rawMoney.targetDateIso, base.money.targetDateIso)
		},
		idVerification: {
			...base.idVerification,
			...(raw.idVerification ?? {})
		},
		notifications: {
			...base.notifications,
			...(raw.notifications ?? {})
		},
		monitorPages: rawMonitorPages,
		useSimulatedToday: Boolean(raw.useSimulatedToday)
	};
}

export function migrateLegacyV1ToJourney(legacy: LegacyV1Workspace): JourneyInstance {
	const template = getTemplateById(DEFAULT_TEMPLATE_ID);
	const base = buildJourneyFromTemplate(template, {
		title: template.shortName,
		cycleLabel: template.cycleLabel
	});

	const checklist: ChecklistItem[] =
		Array.isArray(legacy.checklist) && legacy.checklist.length > 0
			? legacy.checklist.map((item) => ({
					id: item.id,
					title: item.title,
					localTerm: item.localTerm ?? item.indonesianTerm,
					gate: item.gate,
					status: item.status,
					translationStatus: item.translationStatus,
					translationSummary: item.translationSummary,
					owner: item.owner,
					sourceUrl: item.sourceUrl,
					sourceLabel: item.sourceLabel,
					verification: item.verification,
					notes: item.notes,
					custom: item.custom
				}))
			: base.checklist;

	const monitorPages: OfficialSourcePage[] =
		Array.isArray(legacy.monitorPages) && legacy.monitorPages.length > 0
			? legacy.monitorPages.map((page) => ({
					id: page.id,
					title: page.title,
					url: page.url,
					lastCheckedLabel: page.lastCheckedLabel ?? page.lastCheckedWib ?? 'Not checked live yet',
					status: page.status,
					contentHash: page.contentHash,
					summary: page.summary
				}))
			: base.monitorPages;

	return {
		...base,
		phase: legacy.phase ?? base.phase,
		previousPhase: legacy.previousPhase ?? null,
		triggerDateIso: legacy.selectionDateIso ?? base.triggerDateIso,
		useSimulatedToday: false,
		simulatedTodayIso: legacy.simulatedTodayIso ?? base.simulatedTodayIso,
		unlockControlsEarly: legacy.unlockDrawControlsEarly ?? false,
		checklist,
		money: {
			...base.money,
			currentBalance: legacy.money?.currentBalanceAud ?? base.money.currentBalance,
			fxHomePerTarget: legacy.money?.fxIdrPerAud ?? base.money.fxHomePerTarget,
			dailySavings: legacy.money?.dailySavingsAud ?? base.money.dailySavings,
			mandatoryMin: legacy.money?.mandatoryMinAud ?? base.money.mandatoryMin,
			bufferTarget: legacy.money?.bufferTargetAud ?? base.money.bufferTarget,
			targetDateIso: legacy.money?.targetLodgeIso ?? base.money.targetDateIso
		},
		idVerification: {
			verifiedMatch: legacy.idVerification?.verifiedMatch ?? false,
			verifiedAtLabel: legacy.idVerification?.verifiedAtWib ?? null
		},
		notifications: {
			email: legacy.notifications?.email ?? base.notifications.email,
			emailEnabled: legacy.notifications?.emailEnabled ?? base.notifications.emailEnabled,
			remind7d: legacy.notifications?.remind7d ?? base.notifications.remind7d,
			remind3d: legacy.notifications?.remind3d ?? base.notifications.remind3d,
			remind1d: legacy.notifications?.remind1d ?? base.notifications.remind1d,
			keyEventDateIso: legacy.notifications?.englishTestDateIso ?? base.notifications.keyEventDateIso
		},
		monitorPages
	};
}

function defaultStoreState(): MultiJourneyStoreState {
	const defaultTemplate = getTemplateById(DEFAULT_TEMPLATE_ID);
	const initialJourney = buildJourneyFromTemplate(defaultTemplate);
	return {
		version: 2,
		activeJourneyId: initialJourney.id,
		journeys: [initialJourney]
	};
}

function loadStoreState(): MultiJourneyStoreState {
	if (!browser) return defaultStoreState();

	try {
		const rawV2 = localStorage.getItem(STORAGE_KEY_V2);
		if (rawV2) {
			const parsed = JSON.parse(rawV2) as Partial<MultiJourneyStoreState>;
			if (parsed && parsed.version === 2 && Array.isArray(parsed.journeys)) {
				const normalized = parsed.journeys.map((j) => normalizeJourney(j));
				const validActive = normalized.some((j) => j.id === parsed.activeJourneyId)
					? (parsed.activeJourneyId ?? null)
					: (normalized[0]?.id ?? null);
				return {
					version: 2,
					activeJourneyId: validActive,
					journeys: normalized
				};
			}
		}

		const rawV1 = localStorage.getItem(LEGACY_STORAGE_KEY_V1);
		if (rawV1) {
			const legacy = JSON.parse(rawV1) as LegacyV1Workspace;
			const migrated = migrateLegacyV1ToJourney(legacy);
			const nextState: MultiJourneyStoreState = {
				version: 2,
				activeJourneyId: migrated.id,
				journeys: [migrated]
			};
			localStorage.setItem(STORAGE_KEY_V2, JSON.stringify(nextState));
			return nextState;
		}
	} catch {
		// Fall through to default state on malformed storage
	}

	return defaultStoreState();
}

class WorkspaceStore {
	state = $state<MultiJourneyStoreState>(loadStoreState());
	private storageKey = STORAGE_KEY_V2;
	private persistTimer: ReturnType<typeof setTimeout> | null = null;

	setUserScope(userId: string | null): void {
		if (!browser) return;
		const nextKey = userId ? `${STORAGE_KEY_V2}:${userId}` : STORAGE_KEY_V2;
		if (nextKey === this.storageKey) return;
		if (userId && !localStorage.getItem(nextKey)) {
			const legacy = localStorage.getItem(STORAGE_KEY_V2);
			if (legacy) {
				try {
					localStorage.setItem(nextKey, legacy);
					localStorage.removeItem(STORAGE_KEY_V2);
				} catch {
					// Ignore quota errors during migration
				}
			}
		}
		this.storageKey = nextKey;
		try {
			const raw = localStorage.getItem(nextKey);
			if (raw) {
				const parsed = JSON.parse(raw) as Partial<MultiJourneyStoreState>;
				if (Array.isArray(parsed.journeys)) {
					const journeys = parsed.journeys.map((j) => normalizeJourney(j));
					this.state = {
						version: 2,
						activeJourneyId:
							parsed.activeJourneyId && journeys.some((j) => j.id === parsed.activeJourneyId)
								? parsed.activeJourneyId
								: (journeys[0]?.id ?? null),
						journeys
					};
					return;
				}
			}
		} catch {
			// Fall back to default state
		}
		this.state = defaultStoreState();
	}

	constructor() {
		if (browser) {
			const flush = () => {
				if (this.persistTimer !== null) {
					clearTimeout(this.persistTimer);
					this.persistTimer = null;
				}
				try {
					localStorage.setItem(this.storageKey, JSON.stringify(this.state));
				} catch {
					// Ignore storage quota issues
				}
			};

			window.addEventListener('pagehide', flush);
			window.addEventListener('beforeunload', flush);

			$effect.root(() => {
				$effect(() => {
					const snapshot = $state.snapshot(this.state);
					if (this.persistTimer !== null) {
						clearTimeout(this.persistTimer);
					}
					this.persistTimer = setTimeout(() => {
						this.persistTimer = null;
						try {
							localStorage.setItem(this.storageKey, JSON.stringify(snapshot));
						} catch {
							// Ignore storage quota issues
						}
					}, 250);
				});
			});
		}
	}

	get journeys(): JourneyInstance[] {
		return this.state.journeys;
	}

	get activeJourney(): JourneyInstance | null {
		if (!this.state.activeJourneyId) return null;
		return this.state.journeys.find((j) => j.id === this.state.activeJourneyId) ?? null;
	}

	get activeTemplate(): JourneyTemplate | null {
		const journey = this.activeJourney;
		if (!journey) return null;
		return getTemplateById(journey.templateId);
	}

	get activePhaseMeta(): PhaseMeta | null {
		const journey = this.activeJourney;
		const template = this.activeTemplate;
		if (!journey || !template) return null;
		return template.phases.find((p) => p.id === journey.phase) ?? template.phases[0] ?? null;
	}

	get effectiveTodayIso(): string {
		const journey = this.activeJourney;
		if (!journey) return getTodayIso();
		if (journey.useSimulatedToday && /^\d{4}-\d{2}-\d{2}$/.test(journey.simulatedTodayIso)) {
			return journey.simulatedTodayIso;
		}
		return getTodayIso(journey.clock.localIanaTz);
	}

	get isSprintActive(): boolean {
		return Boolean(this.activePhaseMeta?.isSprintPhase);
	}

	get isCompletedPhase(): boolean {
		return Boolean(this.activePhaseMeta?.isCompletedPhase);
	}

	get sprintDates(): SprintWindowDates | null {
		const journey = this.activeJourney;
		const template = this.activeTemplate;
		if (!journey || !template) return null;
		return computeSprintWindow(
			journey.triggerDateIso,
			template.clock,
			journey.sprintDaysOverride,
			journey.clock
		);
	}

	get controlsUnlocked(): boolean {
		const journey = this.activeJourney;
		const template = this.activeTemplate;
		if (!journey || !template) return false;

		const availableActions = template.outcomeActions.filter((a) =>
			a.fromPhases.includes(journey.phase)
		);
		if (availableActions.length === 0) return false;

		if (journey.unlockControlsEarly) return true;
		if (template.lifecycleMode === 'staged_intake') return true;

		const unlockDate = template.clock.unlockTriggerDatesByPhase?.[journey.phase];
		if (!unlockDate) return true;
		return this.effectiveTodayIso >= unlockDate;
	}

	get sprintDayNumber(): number {
		const journey = this.activeJourney;
		if (!journey) return 0;
		const diff = daysBetweenIso(journey.triggerDateIso, this.effectiveTodayIso);
		return Math.max(0, diff);
	}

	get daysToHardCutoff(): number {
		const sprint = this.sprintDates;
		if (!sprint) return 0;
		return daysBetweenIso(this.effectiveTodayIso, sprint.hardCutoffIso);
	}

	get nextMilestone(): MilestoneMeta | null {
		const journey = this.activeJourney;
		if (!journey || journey.milestones.length === 0) return null;
		const sorted = [...journey.milestones].sort((a, b) => a.dateIso.localeCompare(b.dateIso));
		const upcoming = sorted.find((m) => m.dateIso >= this.effectiveTodayIso);
		return upcoming ?? sorted[sorted.length - 1];
	}

	get daysToNextMilestone(): number {
		const milestone = this.nextMilestone;
		if (!milestone) return 0;
		return daysBetweenIso(this.effectiveTodayIso, milestone.dateIso);
	}

	get doneCount(): number {
		const journey = this.activeJourney;
		if (!journey) return 0;
		return journey.checklist.filter((i) => i.status === 'done').length;
	}

	get translationNeededCount(): number {
		const journey = this.activeJourney;
		if (!journey) return 0;
		return journey.checklist.filter(
			(i) => i.translationStatus === 'required' && i.status !== 'done'
		).length;
	}

	get readinessPercent(): number {
		const journey = this.activeJourney;
		if (!journey || journey.checklist.length === 0) return 0;
		return Math.round((this.doneCount / journey.checklist.length) * 100);
	}

	get hasLateBlockers(): boolean {
		const journey = this.activeJourney;
		const template = this.activeTemplate;
		if (!journey || !template || !this.isSprintActive) return false;
		const finalGateId = template.gates[template.gates.length - 1]?.id;
		const incompleteBlockers = journey.checklist.some(
			(i) => i.gate !== finalGateId && i.status !== 'done'
		);
		return this.sprintDayNumber >= template.clock.blockerAlertDay && incompleteBlockers;
	}

	get projectedBalance(): number {
		const journey = this.activeJourney;
		if (!journey) return 0;
		const daysLeft = Math.max(0, daysBetweenIso(this.effectiveTodayIso, journey.money.targetDateIso));
		return journey.money.currentBalance + daysLeft * Math.max(0, journey.money.dailySavings);
	}

	get mandatoryShortfall(): number {
		const journey = this.activeJourney;
		if (!journey) return 0;
		return Math.max(0, journey.money.mandatoryMin - this.projectedBalance);
	}

	get bufferShortfall(): number {
		const journey = this.activeJourney;
		if (!journey) return 0;
		return Math.max(0, journey.money.bufferTarget - this.projectedBalance);
	}

	createJourneyFromTemplate(
		templateId: string,
		options: CreateJourneyOptions = {}
	): JourneyInstance {
		const template = getTemplateById(templateId);
		const instance = buildJourneyFromTemplate(template, options);
		this.state.journeys = [instance, ...this.state.journeys];
		this.state.activeJourneyId = instance.id;
		return instance;
	}

	setActiveJourney(journeyId: string) {
		if (this.state.journeys.some((j) => j.id === journeyId)) {
			this.state.activeJourneyId = journeyId;
		}
	}

	renameJourney(journeyId: string, title: string, cycleLabel?: string) {
		const target = this.state.journeys.find((j) => j.id === journeyId);
		if (!target) return;
		target.title = title;
		if (cycleLabel !== undefined) {
			target.cycleLabel = cycleLabel;
		}
	}

	commitJourneyIdentity(journeyId: string) {
		const target = this.state.journeys.find((j) => j.id === journeyId);
		if (!target) return;
		const template = getTemplateById(target.templateId);
		target.title = target.title.trim() || template.shortName;
		target.cycleLabel = target.cycleLabel.trim();
	}

	deleteJourney(journeyId: string) {
		const remaining = this.state.journeys.filter((j) => j.id !== journeyId);
		this.state.journeys = remaining;
		if (this.state.activeJourneyId === journeyId) {
			this.state.activeJourneyId = remaining[0]?.id ?? null;
		}
	}

	resetActiveJourney() {
		const journey = this.activeJourney;
		const template = this.activeTemplate;
		if (!journey || !template) return;

		const fresh = buildJourneyFromTemplate(template, {
			title: journey.title,
			cycleLabel: journey.cycleLabel,
			targetCurrency: journey.money.targetCurrency,
			homeCurrency: journey.money.homeCurrency,
			fxHomePerTarget: journey.money.fxHomePerTarget,
			sprintDays: journey.sprintDaysOverride
		});
		fresh.id = journey.id;
		fresh.createdAtIso = journey.createdAtIso;

		this.state.journeys = this.state.journeys.map((j) => (j.id === journey.id ? fresh : j));
	}

	loadSampleDataForActiveJourney() {
		const journey = this.activeJourney;
		const template = this.activeTemplate;
		if (!journey || !template) return;
		journey.money.currentBalance =
			template.money.sampleBalanceTarget ?? Math.round(journey.money.mandatoryMin * 0.65);
		journey.money.dailySavings =
			template.money.sampleDailySavingsTarget ?? template.money.defaultDailySavingsTarget;
		if (journey.checklist.length >= 2) {
			journey.checklist[0].status = 'in_progress';
			journey.checklist[journey.checklist.length - 1].status = 'done';
		}
	}

	setPhase(nextPhase: string, triggerDateIso?: string) {
		const journey = this.activeJourney;
		const template = this.activeTemplate;
		if (!journey || !template) return;

		journey.previousPhase = journey.phase;
		journey.previousTriggerDateIso = journey.triggerDateIso;
		journey.previousTargetDateIso = journey.money.targetDateIso;
		journey.phase = nextPhase;
		if (triggerDateIso) {
			journey.triggerDateIso = triggerDateIso;
			const nextSprint = computeSprintWindow(
				triggerDateIso,
				template.clock,
				journey.sprintDaysOverride,
				journey.clock
			);
			journey.money.targetDateIso = nextSprint.targetStartIso;
		}
	}

	undoPhaseChange() {
		const journey = this.activeJourney;
		if (!journey || !journey.previousPhase) return;
		const prev = journey.previousPhase;
		journey.previousPhase = null;
		journey.phase = prev;
		if (journey.previousTriggerDateIso) {
			journey.triggerDateIso = journey.previousTriggerDateIso;
			journey.previousTriggerDateIso = null;
		}
		if (journey.previousTargetDateIso) {
			journey.money.targetDateIso = journey.previousTargetDateIso;
			journey.previousTargetDateIso = null;
		}
	}

	toggleItemDone(id: string) {
		const journey = this.activeJourney;
		if (!journey) return;
		const item = journey.checklist.find((c) => c.id === id);
		if (!item) return;
		item.status = item.status === 'done' ? 'not_started' : 'done';
	}

	cycleItemStatus(id: string) {
		const journey = this.activeJourney;
		if (!journey) return;
		const item = journey.checklist.find((c) => c.id === id);
		if (!item) return;
		const order: ItemStatus[] = ['not_started', 'in_progress', 'done'];
		item.status = order[(order.indexOf(item.status) + 1) % order.length];
	}

	setItemStatus(id: string, status: ItemStatus) {
		const journey = this.activeJourney;
		if (!journey) return;
		const item = journey.checklist.find((c) => c.id === id);
		if (item) item.status = status;
	}

	updateItemNotes(id: string, notes: string) {
		const journey = this.activeJourney;
		if (!journey) return;
		const item = journey.checklist.find((c) => c.id === id);
		if (item) item.notes = notes;
	}

	updateChecklistItem(
		id: string,
		patch: Partial<
			Pick<
				ChecklistItem,
				'title' | 'gate' | 'translationStatus' | 'sourceUrl' | 'sourceLabel' | 'verification' | 'notes'
			>
		>
	) {
		const journey = this.activeJourney;
		if (!journey) return;
		const item = journey.checklist.find((c) => c.id === id);
		if (!item) return;
		Object.assign(item, patch);
	}

	addCustomItem(input: {
		title: string;
		gate: string;
		translationStatus: TranslationStatus;
		notes: string;
		sourceUrl?: string;
		sourceLabel?: string;
		verification?: VerificationStatus;
	}) {
		const journey = this.activeJourney;
		const template = this.activeTemplate;
		if (!journey || !template) return;

		const id = `custom-${Date.now()}`;
		journey.checklist.push({
			id,
			title: input.title.trim(),
			gate: input.gate,
			status: 'not_started',
			translationStatus: input.translationStatus,
			translationSummary:
				input.translationStatus === 'required'
					? 'Official/sworn translation + original colour scan required.'
					: input.translationStatus === 'conditional'
						? 'Translate if document is not in the destination official language.'
						: 'No translation required.',
			owner: 'Applicant',
			sourceUrl: input.sourceUrl?.trim() || template.primarySourceUrl,
			sourceLabel: input.sourceLabel?.trim() || template.primarySourceLabel,
			verification: input.verification ?? 'unverified',
			notes: input.notes.trim(),
			custom: true
		});
	}

	removeCustomItem(id: string) {
		const journey = this.activeJourney;
		if (!journey) return;
		journey.checklist = journey.checklist.filter((item) => !(item.id === id && item.custom));
	}

	addMilestone(input: { label: string; dateIso: string; timeNote?: string }) {
		const journey = this.activeJourney;
		if (!journey || !input.label.trim() || !input.dateIso) return;
		journey.milestones.push({
			id: `ms-${Date.now()}`,
			label: input.label.trim(),
			dateIso: input.dateIso,
			timeNote: input.timeNote?.trim() || journey.clock.localTzLabel
		});
	}

	removeMilestone(id: string) {
		const journey = this.activeJourney;
		if (!journey) return;
		journey.milestones = journey.milestones.filter((m) => m.id !== id);
	}

	addReferenceCost(input: ReferenceCostItem) {
		const journey = this.activeJourney;
		if (!journey || !input.label.trim()) return;
		journey.referenceCosts.push({
			label: input.label.trim(),
			amountTarget: Math.max(0, Number(input.amountTarget) || 0),
			required: input.required
		});
	}

	removeReferenceCost(index: number) {
		const journey = this.activeJourney;
		if (!journey) return;
		journey.referenceCosts = journey.referenceCosts.filter((_, idx) => idx !== index);
	}

	updateCurrencies(targetCurrency: string, homeCurrency: string) {
		const journey = this.activeJourney;
		if (!journey) return;
		const t = targetCurrency.trim().toUpperCase().slice(0, 4);
		const h = homeCurrency.trim().toUpperCase().slice(0, 4);
		if (t) journey.money.targetCurrency = t;
		if (h) journey.money.homeCurrency = h;
	}

	updateClock(patch: Partial<ClockDisplayConfig>) {
		const journey = this.activeJourney;
		if (!journey) return;
		Object.assign(journey.clock, patch);
	}

	addIdCheckDocument(label: string) {
		const journey = this.activeJourney;
		if (!journey || !label.trim()) return;
		journey.idCheck.documents.push({
			id: `doc-${Date.now().toString(36)}`,
			label: label.trim()
		});
	}

	removeIdCheckDocument(id: string) {
		const journey = this.activeJourney;
		if (!journey || journey.idCheck.documents.length <= 2) return;
		journey.idCheck.documents = journey.idCheck.documents.filter((d) => d.id !== id);
	}

	addIdCheckField(label: string, placeholder: string) {
		const journey = this.activeJourney;
		if (!journey || !label.trim()) return;
		journey.idCheck.fields.push({
			key: `field_${Date.now().toString(36)}`,
			label: label.trim(),
			placeholder: placeholder.trim() || 'Enter value'
		});
	}

	removeIdCheckField(key: string) {
		const journey = this.activeJourney;
		if (!journey || journey.idCheck.fields.length <= 1) return;
		journey.idCheck.fields = journey.idCheck.fields.filter((f) => f.key !== key);
	}

	addOfficialSource(input: { title: string; url: string; summary: string }) {
		const journey = this.activeJourney;
		if (!journey || !input.title.trim() || !input.url.trim()) return;
		journey.monitorPages.push({
			id: `src-${Date.now().toString(36)}`,
			title: input.title.trim(),
			url: input.url.trim(),
			lastCheckedLabel: 'Not checked live yet',
			status: 'manual_check',
			contentHash: 'pending-live-check',
			summary: input.summary.trim() || 'Official reference page.'
		});
	}

	updateOfficialSource(id: string, patch: Partial<Pick<OfficialSourcePage, 'title' | 'url' | 'summary'>>) {
		const journey = this.activeJourney;
		if (!journey) return;
		const page = journey.monitorPages.find((p) => p.id === id);
		if (!page) return;
		Object.assign(page, patch);
	}

	removeOfficialSource(id: string) {
		const journey = this.activeJourney;
		if (!journey) return;
		journey.monitorPages = journey.monitorPages.filter((p) => p.id !== id);
	}

	markSourceReviewed(id: string) {
		const journey = this.activeJourney;
		if (!journey) return;
		const page = journey.monitorPages.find((p) => p.id === id);
		if (!page) return;
		page.lastCheckedLabel = formatNowTimestamp(
			journey.clock.localTzLabel,
			journey.clock.localIanaTz
		);
		page.status = 'reviewed_manually';
	}

	applyLivePolicyCheckResults(
		results: Array<{
			id: string;
			ok: boolean;
			hash?: string;
			changed?: boolean;
			error?: string;
		}>
	) {
		const journey = this.activeJourney;
		if (!journey) return;
		const nowLabel = formatNowTimestamp(journey.clock.localTzLabel, journey.clock.localIanaTz);
		for (const res of results) {
			const page = journey.monitorPages.find((p) => p.id === res.id);
			if (!page) continue;
			page.lastCheckedLabel = nowLabel;
			if (!res.ok) {
				page.status = 'error';
				continue;
			}
			const hadPreviousRealHash =
				page.contentHash.startsWith('sha256:') && !page.contentHash.includes('pending');
			const changed =
				res.changed ?? (hadPreviousRealHash && Boolean(res.hash) && res.hash !== page.contentHash);
			if (res.hash) {
				page.contentHash = res.hash;
			}
			page.status = changed ? 'changed' : 'verified_live';
		}
	}

	recordIdMatchVerified(verified: boolean) {
		const journey = this.activeJourney;
		if (!journey) return;
		journey.idVerification = {
			verifiedMatch: verified,
			verifiedAtLabel: verified
				? formatNowTimestamp(journey.clock.localTzLabel, journey.clock.localIanaTz)
				: null
		};
	}

	exportWorkspaceJson(): string {
		return JSON.stringify(this.state, null, 2);
	}

	importWorkspaceJson(rawJson: string): { ok: boolean; error?: string; count?: number } {
		try {
			const parsed = JSON.parse(rawJson) as Partial<MultiJourneyStoreState>;
			if (!parsed || parsed.version !== 2 || !Array.isArray(parsed.journeys)) {
				return { ok: false, error: 'Invalid backup file: expected version 2 workspace JSON.' };
			}
			const normalized = parsed.journeys.map((j) => normalizeJourney(j));
			const validActive = normalized.some((j) => j.id === parsed.activeJourneyId)
				? (parsed.activeJourneyId ?? null)
				: (normalized[0]?.id ?? null);
			this.state = {
				version: 2,
				activeJourneyId: validActive,
				journeys: normalized
			};
			return { ok: true, count: normalized.length };
		} catch {
			return { ok: false, error: 'Could not parse JSON file. Ensure it is a valid exported backup.' };
		}
	}
}

export const workspace = new WorkspaceStore();

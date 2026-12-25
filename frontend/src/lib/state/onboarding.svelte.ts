import { browser } from '$app/env';

export type TourId =
	| 'global'
	| 'overview'
	| 'checklist'
	| 'money'
	| 'id-check'
	| 'policy'
	| 'templates'
	| 'settings';

export interface TourStep {
	id: string;
	target: string; // CSS selector, e.g. '[data-tour="journey-switcher"]'
	title: string;
	body: string;
	route?: string; // optional route to navigate to for this step
	placement?: 'top' | 'bottom' | 'left' | 'right';
}

interface PersistedOnboarding {
	completedWelcome: boolean;
	seenGlobalTour: boolean;
	collapsedGuides: Record<string, boolean>;
}

const STORAGE_KEY = 'mobility_prep_onboarding_v1';

const DEFAULT_PERSISTED: PersistedOnboarding = {
	completedWelcome: false,
	seenGlobalTour: false,
	collapsedGuides: {}
};

function loadPersisted(): PersistedOnboarding {
	// Never render WelcomeFlow during SSR to avoid a full-page hydration flash
	if (!browser) return { ...DEFAULT_PERSISTED, completedWelcome: true, collapsedGuides: {} };
	try {
		const raw = localStorage.getItem(STORAGE_KEY);
		if (raw) {
			const parsed = JSON.parse(raw) as Partial<PersistedOnboarding>;
			return {
				completedWelcome: Boolean(parsed.completedWelcome),
				seenGlobalTour: Boolean(parsed.seenGlobalTour),
				collapsedGuides:
					parsed.collapsedGuides && typeof parsed.collapsedGuides === 'object'
						? parsed.collapsedGuides
						: {}
			};
		}
	} catch {
		// Ignore malformed storage
	}
	return { ...DEFAULT_PERSISTED, collapsedGuides: {} };
}

class OnboardingStore {
	persisted = $state<PersistedOnboarding>(loadPersisted());
	activeTour = $state<TourId | null>(null);
	stepIndex = $state<number>(0);

	constructor() {
		if (browser) {
			$effect.root(() => {
				$effect(() => {
					try {
						localStorage.setItem(STORAGE_KEY, JSON.stringify(this.persisted));
					} catch {
						// Ignore storage quota errors
					}
				});
			});
		}
	}

	get showWelcome(): boolean {
		return !this.persisted.completedWelcome;
	}

	completeWelcome(launchTour = true) {
		this.persisted.completedWelcome = true;
		if (launchTour && !this.persisted.seenGlobalTour) {
			this.startTour('global');
		}
	}

	reopenWelcome() {
		this.activeTour = null;
		this.persisted.completedWelcome = false;
	}

	isGuideOpen(pageKey: string): boolean {
		// Open by default until the user collapses it
		return this.persisted.collapsedGuides[pageKey] !== true;
	}

	toggleGuide(pageKey: string) {
		const currentlyOpen = this.isGuideOpen(pageKey);
		this.persisted.collapsedGuides = {
			...this.persisted.collapsedGuides,
			[pageKey]: currentlyOpen
		};
	}

	setGuideOpen(pageKey: string, open: boolean) {
		this.persisted.collapsedGuides = {
			...this.persisted.collapsedGuides,
			[pageKey]: !open
		};
	}

	expandAllGuides() {
		this.persisted.collapsedGuides = {};
	}

	startTour(tourId: TourId) {
		this.activeTour = tourId;
		this.stepIndex = 0;
	}

	nextStep(totalSteps: number) {
		if (this.stepIndex + 1 >= totalSteps) {
			this.endTour(true);
		} else {
			this.stepIndex += 1;
		}
	}

	prevStep() {
		if (this.stepIndex > 0) {
			this.stepIndex -= 1;
		}
	}

	endTour(completed = false) {
		if (this.activeTour === 'global' || completed) {
			this.persisted.seenGlobalTour = true;
		}
		this.activeTour = null;
		this.stepIndex = 0;
	}
}

export const onboarding = new OnboardingStore();

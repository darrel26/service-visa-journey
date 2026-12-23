<script lang="ts">
	import { tick } from 'svelte';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { onboarding, type TourId, type TourStep } from '#lib/state/onboarding.svelte.ts';
	import Button from '#lib/components/ui/button/Button.svelte';
	import { ArrowLeft, ArrowRight, Check, Sparkles, X } from '@lucide/svelte';

	const TOURS: Record<TourId, TourStep[]> = {
		global: [
			{
				id: 'g-switcher',
				target: '[data-tour="journey-switcher"]',
				title: 'Switch between Plan A & Plan B',
				body: 'Each visa or scholarship lives in its own isolated workspace. Click here anytime to switch journeys or start a new one.',
				route: '/'
			},
			{
				id: 'g-nav',
				target: '[data-tour="sidebar-nav"]',
				title: 'Your workspace is grouped by job',
				body: 'Track daily work under Your journey (Overview, Checklist, Money), double-check accuracy under Verify (ID Check, Official sources), and manage backups in Workspace.',
				route: '/'
			},
			{
				id: 'g-stages',
				target: '[data-tour="stage-strip"]',
				title: 'Always know which stage you’re in',
				body: 'This strip shows your entire application cycle from start to finish, highlighting your active stage and next key cutoff.',
				route: '/'
			},
			{
				id: 'g-next-step',
				target: '[data-tour="next-step-card"]',
				title: 'Start with the single most urgent task',
				body: 'Instead of guessing what to do first, Overview surfaces your top incomplete item here. Click the circle to mark progress or jump straight into the full checklist.',
				route: '/'
			},
			{
				id: 'g-milestones',
				target: '[data-tour="milestones-card"]',
				title: 'Edit key dates right beside your timeline',
				body: 'Add or remove ballot draws, test dates, and submission deadlines directly on Overview without hunting through Settings.',
				route: '/'
			},
			{
				id: 'g-help',
				target: '[data-tour="help-menu"]',
				title: 'Replay tours or page guides anytime',
				body: 'Every page has a collapsible "How this works" box and its own mini-tour. Click Guide & tour whenever you want a refresher.',
				route: '/'
			}
		],
		overview: [
			{
				id: 'ov-guide',
				target: '[data-tour="how-this-works"]',
				title: 'Page instructions on demand',
				body: 'Collapse this once you know the flow — your choice is remembered per page.',
				route: '/'
			},
			{
				id: 'ov-stages',
				target: '[data-tour="stage-strip"]',
				title: 'Track your cycle stage',
				body: 'See where you are in the timeline and update your draw or intake outcome when results arrive.',
				route: '/'
			},
			{
				id: 'ov-next',
				target: '[data-tour="next-step-card"]',
				title: 'Work through priority tasks',
				body: 'Cycle items from Not started → In progress → Done right from Overview, or open the full Checklist.',
				route: '/'
			}
		],
		checklist: [
			{
				id: 'cl-filters',
				target: '[data-tour="checklist-filters"]',
				title: 'Filter by sprint gate or translation',
				body: 'Narrow your list down to one gate window or see only documents that still need sworn translation.',
				route: '/checklist'
			},
			{
				id: 'cl-list',
				target: '[data-tour="checklist-groups"]',
				title: 'Click any row to open notes & official rules',
				body: 'Each item keeps a stable number (No. 01, No. 02…), its local Indonesian document term, and an official source link.',
				route: '/checklist'
			}
		],
		money: [
			{
				id: 'mn-runway',
				target: '[data-tour="money-summary"]',
				title: 'See your projected gap at a glance',
				body: 'We project your savings on your target submission date and flag any shortfall against the mandatory minimum.',
				route: '/money'
			},
			{
				id: 'mn-inputs',
				target: '[data-tour="money-inputs"]',
				title: 'Enter numbers in either currency',
				body: 'Toggle between target currency (e.g. AUD) and home currency (IDR) — everything recalculates deterministically.',
				route: '/money'
			}
		],
		'id-check': [
			{
				id: 'id-privacy',
				target: '[data-tour="id-privacy"]',
				title: 'Zero-PII memory-only guarantee',
				body: 'Nothing you type here is ever saved to localStorage or sent to a server. It wipes automatically when you switch journeys or close the tab.',
				route: '/id-check'
			},
			{
				id: 'id-matrix',
				target: '[data-tour="id-matrix"]',
				title: 'Catch spelling mismatches before lodging',
				body: 'Type names, dates, and passport numbers across your documents. Even a single extra space or letter difference is flagged immediately.',
				route: '/id-check'
			}
		],
		policy: [
			{
				id: 'po-sources',
				target: '[data-tour="policy-sources"]',
				title: 'Monitor official government pages',
				body: 'Run a live check on allowlisted pages or mark them manually reviewed. Changed pages stay highlighted until you review them.',
				route: '/policy'
			},
			{
				id: 'po-ledger',
				target: '[data-tour="policy-ledger"]',
				title: 'Verified Official vs. Assumed rules',
				body: 'We explicitly separate rules backed by official URLs from assumptions you should verify before applying.',
				route: '/policy'
			}
		],
		templates: [
			{
				id: 'tp-active',
				target: '[data-tour="active-journeys"]',
				title: 'Manage Plan A & Plan B side-by-side',
				body: 'Click any active journey to switch immediately without mixing checklists, budgets, or deadlines.',
				route: '/templates'
			},
			{
				id: 'tp-catalog',
				target: '[data-tour="template-catalog"]',
				title: 'Launch a new pathway from a template',
				body: 'Each template comes pre-loaded with gates, starter tasks, indicative costs, and official links.',
				route: '/templates'
			}
		],
		settings: [
			{
				id: 'st-identity',
				target: '[data-tour="settings-identity"]',
				title: 'Customize journey title, currencies & timezone',
				body: 'Rename your workspace, adjust sprint length, or enable What-if Date Preview to test future deadlines.',
				route: '/settings'
			},
			{
				id: 'st-backup',
				target: '[data-tour="settings-backup"]',
				title: 'Portable JSON backups',
				body: 'Export all journeys to a JSON file anytime to move devices or keep a safe local snapshot.',
				route: '/settings'
			}
		]
	};

	const steps = $derived(onboarding.activeTour ? (TOURS[onboarding.activeTour] ?? []) : []);
	const currentStep = $derived(steps[onboarding.stepIndex] ?? null);

	let targetRect = $state<{ top: number; left: number; width: number; height: number } | null>(null);
	let viewportW = $state(1280);
	let viewportH = $state(800);
	let card: HTMLDivElement | undefined = $state();
	// Element that had focus when the tour opened; focus goes back there when it closes.
	let returnFocus: HTMLElement | null = null;
	let wasOpen = false;

	async function measureTarget() {
		if (!currentStep) {
			targetRect = null;
			return;
		}
		if (currentStep.route && page.url.pathname !== currentStep.route) {
			await goto(currentStep.route);
		}
		await tick();
		// Wait a brief frame for layout/transitions to settle
		await new Promise((r) => setTimeout(r, 80));

		viewportW = window.innerWidth;
		viewportH = window.innerHeight;

		const el = document.querySelector(currentStep.target) as HTMLElement | null;
		if (!el) {
			targetRect = null;
			return;
		}
		const rect = el.getBoundingClientRect();
		if (rect.width === 0 && rect.height === 0) {
			targetRect = null;
			return;
		}
		// Smoothly scroll into view if outside visible area
		if (rect.top < 72 || rect.bottom > viewportH - 180) {
			el.scrollIntoView({ behavior: 'smooth', block: 'center' });
			await new Promise((r) => setTimeout(r, 260));
		}
		const updated = el.getBoundingClientRect();
		const pad = 8;
		targetRect = {
			top: Math.max(8, updated.top - pad),
			left: Math.max(8, updated.left - pad),
			width: Math.min(viewportW - 16, updated.width + pad * 2),
			height: Math.min(viewportH - 16, updated.height + pad * 2)
		};
	}

	$effect(() => {
		void onboarding.activeTour;
		void onboarding.stepIndex;
		void page.url.pathname;
		if (onboarding.activeTour) {
			if (!wasOpen) {
				wasOpen = true;
				returnFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
			}
			// Focus the card after measuring: a step that navigates resets focus to the body.
			measureTarget().then(() => card?.focus({ preventScroll: true }));
		} else {
			targetRect = null;
			if (wasOpen) {
				wasOpen = false;
				if (returnFocus?.isConnected) returnFocus.focus();
				returnFocus = null;
			}
		}
	});

	function trapTab(e: KeyboardEvent) {
		if (!card) return;
		const focusable = [...card.querySelectorAll<HTMLElement>('button:not([disabled]), a[href]')];
		if (focusable.length === 0) return;
		const first = focusable[0];
		const last = focusable[focusable.length - 1];
		const active = document.activeElement;
		if (e.shiftKey && (active === first || active === card)) {
			e.preventDefault();
			last.focus();
		} else if (!e.shiftKey && (active === last || !card.contains(active))) {
			e.preventDefault();
			first.focus();
		}
	}

	function handleKeydown(e: KeyboardEvent) {
		if (!onboarding.activeTour) return;
		if (e.key === 'Tab') {
			trapTab(e);
		} else if (e.key === 'Escape') {
			onboarding.endTour(false);
		} else if (e.key === 'ArrowRight') {
			e.preventDefault();
			onboarding.nextStep(steps.length);
		} else if (e.key === 'ArrowLeft') {
			e.preventDefault();
			onboarding.prevStep();
		}
	}

	const popoverStyle = $derived.by(() => {
		const cardW = Math.min(360, viewportW - 32);
		if (!targetRect || viewportW < 640) {
			return `left: 50%; bottom: 24px; transform: translateX(-50%); width: ${cardW}px;`;
		}
		// Prefer placing below target; if not enough room, place above; if tall sidebar, place to the right
		const spaceBelow = viewportH - (targetRect.top + targetRect.height);
		const spaceRight = viewportW - (targetRect.left + targetRect.width);

		if (targetRect.width < 320 && spaceRight > cardW + 28) {
			const top = Math.min(Math.max(20, targetRect.top), viewportH - 250);
			return `top: ${top}px; left: ${targetRect.left + targetRect.width + 18}px; width: ${cardW}px;`;
		}

		const centeredLeft = Math.min(
			Math.max(16, targetRect.left + targetRect.width / 2 - cardW / 2),
			viewportW - cardW - 16
		);

		if (spaceBelow >= 230) {
			return `top: ${targetRect.top + targetRect.height + 16}px; left: ${centeredLeft}px; width: ${cardW}px;`;
		}
		if (targetRect.top >= 240) {
			return `bottom: ${viewportH - targetRect.top + 16}px; left: ${centeredLeft}px; width: ${cardW}px;`;
		}
		return `left: 50%; bottom: 24px; transform: translateX(-50%); width: ${cardW}px;`;
	});
</script>

<svelte:window
	onkeydown={handleKeydown}
	onresize={() => onboarding.activeTour && measureTarget()}
/>

{#if onboarding.activeTour && currentStep}
	<div
		role="dialog"
		aria-modal="true"
		aria-labelledby="tour-step tour-title"
		aria-describedby="tour-body"
		class="fixed inset-0 z-50"
	>
		<!-- Dimmed backdrop with smooth cutout spotlight -->
		{#if targetRect}
			<div
				class="pointer-events-auto fixed inset-0 bg-foreground/45 backdrop-blur-[1.5px] transition-all duration-300"
				onclick={() => onboarding.endTour(false)}
				aria-hidden="true"
			></div>
			<div
				class="tour-spotlight-ring pointer-events-none fixed rounded-2xl bg-transparent transition-all duration-300"
				style="top: {targetRect.top}px; left: {targetRect.left}px; width: {targetRect.width}px; height: {targetRect.height}px; box-shadow: 0 0 0 9999px rgba(28, 25, 23, 0.48), 0 0 0 3px #0f766e;"
			></div>
		{:else}
			<div
				class="fixed inset-0 bg-foreground/45 backdrop-blur-[1.5px]"
				onclick={() => onboarding.endTour(false)}
				aria-hidden="true"
			></div>
		{/if}

		<!-- Animated Floating Popover Card -->
		<div
			bind:this={card}
			tabindex="-1"
			class="fixed z-50 rounded-2xl border border-border-strong bg-card p-5 shadow-xl transition-all duration-300 focus:outline-none"
			style={popoverStyle}
		>
			<div class="flex items-center justify-between gap-2">
				<span
					id="tour-step"
					class="inline-flex items-center gap-1.5 rounded-full bg-accent px-2.5 py-0.5 text-xs font-semibold text-accent-foreground"
				>
					<Sparkles size={12} strokeWidth={2} />
					Step {onboarding.stepIndex + 1} of {steps.length}
				</span>
				<button
					type="button"
					onclick={() => onboarding.endTour(false)}
					aria-label="Close product tour"
					class="rounded-lg p-1 text-muted-foreground hover:bg-secondary hover:text-foreground"
				>
					<X size={16} strokeWidth={2} />
				</button>
			</div>

			<h2 id="tour-title" class="mt-3 text-base font-bold tracking-tight text-foreground">{currentStep.title}</h2>
			<p id="tour-body" class="mt-1.5 text-pretty text-sm leading-relaxed text-muted-foreground">
				{currentStep.body}
			</p>

			<!-- Progress dots -->
			<div class="mt-4 flex items-center gap-1.5" aria-hidden="true">
				{#each steps as _, idx}
					<span
						class="h-1.5 rounded-full transition-all duration-300 {idx === onboarding.stepIndex
							? 'w-6 bg-primary'
							: idx < onboarding.stepIndex
								? 'w-2 bg-primary/50'
								: 'w-2 bg-border-strong'}"
					></span>
				{/each}
			</div>

			<div class="mt-4 flex items-center justify-between gap-2 border-t border-border pt-3.5">
				<button
					type="button"
					onclick={() => onboarding.endTour(false)}
					class="min-h-6 py-1 text-xs font-semibold text-muted-foreground hover:text-foreground"
				>
					Skip tour
				</button>

				<div class="flex items-center gap-2">
					{#if onboarding.stepIndex > 0}
						<Button variant="outline" size="sm" onclick={() => onboarding.prevStep()}>
							<ArrowLeft size={13} strokeWidth={2} />
							Back
						</Button>
					{/if}
					<Button size="sm" onclick={() => onboarding.nextStep(steps.length)}>
						{#if onboarding.stepIndex + 1 >= steps.length}
							<Check size={13} strokeWidth={2.5} />
							Finish
						{:else}
							Next
							<ArrowRight size={13} strokeWidth={2} />
						{/if}
					</Button>
				</div>
			</div>
		</div>
	</div>
{/if}

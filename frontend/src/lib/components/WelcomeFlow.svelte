<script lang="ts">
	import { goto } from '$app/navigation';
	import { TEMPLATE_CATALOG } from '#lib/templates/catalog.ts';
	import type { JourneyTemplate } from '#lib/templates/types.ts';
	import { workspace } from '#lib/state/workspace.svelte.ts';
	import { onboarding } from '#lib/state/onboarding.svelte.ts';
	import Button from '#lib/components/ui/button/Button.svelte';
	import Badge from '#lib/components/ui/badge/Badge.svelte';
	import Card from '#lib/components/ui/card/Card.svelte';
	import {
		ArrowLeft,
		ArrowRight,
		Check,
		Clock,
		Compass,
		Globe2,
		PlayCircle,
		Sparkles,
		Wallet
	} from '@lucide/svelte';

	let step = $state<1 | 2>(1);
	let selectedTemplate = $state<JourneyTemplate>(TEMPLATE_CATALOG[0]);
	let title = $state(TEMPLATE_CATALOG[0].shortName);
	let cycleLabel = $state(TEMPLATE_CATALOG[0].cycleLabel);
	let startingBalance = $state(0);
	let stepHeading: HTMLHeadingElement | undefined = $state();
	let stepChanged = false;

	// Move focus to the new step's heading so keyboard and screen reader users are not
	// left on a button that no longer exists.
	$effect(() => {
		void step;
		if (!stepChanged) {
			stepChanged = true;
			return;
		}
		stepHeading?.focus();
	});

	function pickTemplate(tpl: JourneyTemplate) {
		selectedTemplate = tpl;
		title = tpl.id === 'custom-blank' ? 'My Application' : tpl.shortName;
		cycleLabel = tpl.cycleLabel;
		startingBalance = 0;
		step = 2;
	}

	function launchWorkspace(withTour: boolean) {
		// If the user already has a single untouched default journey matching this template, update it;
		// otherwise create a fresh journey from their chosen template.
		const existing = workspace.journeys.find((j) => j.templateId === selectedTemplate.id);
		if (
			workspace.journeys.length === 1 &&
			existing &&
			existing.checklist.every((i) => i.status === 'not_started') &&
			existing.money.currentBalance === 0
		) {
			workspace.renameJourney(
				existing.id,
				title.trim() || selectedTemplate.shortName,
				cycleLabel.trim() || selectedTemplate.cycleLabel
			);
			existing.money.currentBalance = Math.max(0, Number(startingBalance) || 0);
			workspace.setActiveJourney(existing.id);
		} else {
			workspace.createJourneyFromTemplate(selectedTemplate.id, {
				title: title.trim() || selectedTemplate.shortName,
				cycleLabel: cycleLabel.trim() || selectedTemplate.cycleLabel,
				startingBalance: Math.max(0, Number(startingBalance) || 0)
			});
		}
		goto('/');
		onboarding.completeWelcome(withTour);
	}

	function skipToExisting() {
		goto('/');
		onboarding.completeWelcome(false);
	}
</script>

<main class="min-h-screen bg-background px-4 py-8 sm:px-6 lg:px-8">
	<div class="mx-auto max-w-4xl space-y-6">
		<!-- Top Brand + Skip -->
		<div class="flex items-center justify-between">
			<div class="flex items-center gap-2.5">
				<span
					class="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-primary-foreground"
				>
					<Compass size={18} strokeWidth={2} />
				</span>
				<div>
					<span class="block text-sm font-extrabold tracking-tight text-foreground">
						Mobility Prep
					</span>
					<span class="block text-xs text-muted-foreground">
						Personal visa &amp; scholarship planner
					</span>
				</div>
			</div>
			<Button variant="ghost" size="sm" onclick={skipToExisting}>
				Skip setup
				<ArrowRight size={14} strokeWidth={2} />
			</Button>
		</div>

		<!-- Step Indicator -->
		<ol aria-label="Setup steps" class="flex items-center gap-3 text-xs font-semibold">
			<li
				aria-current={step === 1 ? 'step' : undefined}
				class="inline-flex items-center gap-1.5 rounded-full px-3 py-1 {step === 1
					? 'bg-primary text-primary-foreground'
					: 'bg-ok-tint text-ok'}"
			>
				{#if step === 2}
					<Check size={13} strokeWidth={2.5} aria-hidden="true" />
					<span class="sr-only">Done:</span>
				{:else}
					<span class="tabular font-mono">1</span>
				{/if}
				Choose your pathway
			</li>
			<li aria-hidden="true" class="h-px w-6 bg-border-strong"></li>
			<li
				aria-current={step === 2 ? 'step' : undefined}
				class="inline-flex items-center gap-1.5 rounded-full px-3 py-1 {step === 2
					? 'bg-primary text-primary-foreground'
					: 'bg-secondary text-muted-foreground'}"
			>
				<span class="tabular font-mono">2</span>
				Quick 3-field setup
			</li>
		</ol>

		{#if step === 1}
			<div class="space-y-5">
				<div class="max-w-2xl">
					<h1
						bind:this={stepHeading}
						tabindex="-1"
						class="text-balance text-3xl font-extrabold tracking-tight text-foreground focus:outline-none">
						Let’s set up your application workspace
					</h1>
					<p class="mt-2 text-pretty text-sm leading-relaxed text-muted-foreground">
						Pick the visa or scholarship you’re preparing for. We’ll pre-load your document gates,
						key deadlines, savings tracker, and official links so you never start from a blank
						screen. You can add a Plan B anytime.
					</p>
				</div>

				<div class="grid grid-cols-1 gap-4 md:grid-cols-2">
					{#each TEMPLATE_CATALOG as tpl (tpl.id)}
						<button
							type="button"
							onclick={() => pickTemplate(tpl)}
							class="spring-press group flex flex-col justify-between rounded-2xl border border-border bg-card p-5 text-left hover:border-primary"
						>
							<div>
								<div class="flex items-center justify-between gap-2">
									<Badge variant={tpl.category === 'custom' ? 'secondary' : 'default'}>
										{#if tpl.category === 'custom'}
											<Sparkles size={12} strokeWidth={2} />
										{:else}
											<Globe2 size={12} strokeWidth={2} />
										{/if}
										{tpl.destinationLabel}
									</Badge>
									<span class="font-mono text-xs text-muted-foreground">
										{tpl.initialChecklist.length} starter tasks
									</span>
								</div>

								<span class="mt-3 block text-base font-bold tracking-tight text-foreground">
									{tpl.name}
								</span>
								<p class="mt-1.5 text-pretty text-xs leading-relaxed text-muted-foreground">
									{tpl.summary}
								</p>
							</div>

							<div
								class="mt-4 flex items-center justify-between border-t border-border pt-3 text-xs"
							>
								<span class="flex items-center gap-3 text-muted-foreground">
									<span class="inline-flex items-center gap-1 font-mono">
										<Wallet size={12} strokeWidth={1.75} />
										{tpl.money.targetCurrency}/{tpl.money.homeCurrency}
									</span>
									<span class="inline-flex items-center gap-1">
										<Clock size={12} strokeWidth={1.75} />
										{tpl.clock.sprintDays}d sprint
									</span>
								</span>
								<span
									class="inline-flex items-center gap-1 font-semibold text-primary group-hover:translate-x-0.5 transition-transform"
								>
									Select
									<ArrowRight size={14} strokeWidth={2} />
								</span>
							</div>
						</button>
					{/each}
				</div>
			</div>
		{:else}
			<Card class="space-y-6">
				<div class="flex flex-wrap items-start justify-between gap-3">
					<div>
						<Badge variant="default">{selectedTemplate.name}</Badge>
						<h1
							bind:this={stepHeading}
							tabindex="-1"
							class="mt-3 text-balance text-2xl font-extrabold tracking-tight text-foreground focus:outline-none">
							Three quick details to personalize your desk
						</h1>
						<p class="mt-1 text-pretty text-sm text-muted-foreground">
							Everything stays saved locally in your browser and can be changed anytime in Settings.
						</p>
					</div>
					<Button variant="ghost" size="sm" onclick={() => (step = 1)}>
						<ArrowLeft size={14} strokeWidth={2} />
						Change pathway
					</Button>
				</div>

				<form
					onsubmit={(e) => {
						e.preventDefault();
						launchWorkspace(true);
					}}
					class="space-y-5"
				>
					<div class="grid grid-cols-1 gap-4 sm:grid-cols-3">
						<div>
							<label for="welcome-title" class="block text-xs font-semibold text-foreground">
								1. Journey nickname
							</label>
							<input
								id="welcome-title"
								type="text"
								required
								bind:value={title}
								placeholder="e.g. WHV 462 — Plan A"
								class="mt-1.5 w-full rounded-xl border border-input bg-background px-3.5 py-2.5 text-sm text-foreground focus:border-primary"
							/>
							<p class="mt-1 text-xs text-muted-foreground">
								Helpful if you run a Plan A and Plan B.
							</p>
						</div>

						<div>
							<label for="welcome-cycle" class="block text-xs font-semibold text-foreground">
								2. Target cycle or intake
							</label>
							<input
								id="welcome-cycle"
								type="text"
								bind:value={cycleLabel}
								placeholder="e.g. 2026–27 Cycle"
								class="mt-1.5 w-full rounded-xl border border-input bg-background px-3.5 py-2.5 text-sm text-foreground focus:border-primary"
							/>
							<p class="mt-1 text-xs text-muted-foreground">
								Shown under your journey name in the sidebar.
							</p>
						</div>

						<div>
							<label for="welcome-balance" class="block text-xs font-semibold text-foreground">
								3. Savings so far ({selectedTemplate.money.targetCurrency})
							</label>
							<input
								id="welcome-balance"
								type="number"
								min="0"
								step="any"
								bind:value={startingBalance}
								class="tabular mt-1.5 w-full rounded-xl border border-input bg-background px-3.5 py-2.5 text-sm text-foreground focus:border-primary"
							/>
							<p class="mt-1 text-xs text-muted-foreground">
								Optional — leave 0 to fill in later on Money &amp; FX.
							</p>
						</div>
					</div>

					<div
						class="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-5"
					>
						<button
							type="button"
							onclick={() => launchWorkspace(false)}
							class="min-h-6 py-1 text-xs font-semibold text-muted-foreground hover:text-foreground"
						>
							Open workspace without tour
						</button>
						<Button type="submit" size="lg">
							<PlayCircle size={16} strokeWidth={2} />
							Open workspace &amp; start guided tour
						</Button>
					</div>
				</form>
			</Card>
		{/if}
	</div>
</main>

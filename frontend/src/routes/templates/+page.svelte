<script lang="ts">
	import { tick } from 'svelte';
	import { goto } from '$app/navigation';
	import { TEMPLATE_CATALOG } from '#lib/templates/catalog.ts';
	import type { JourneyTemplate, TemplateCategory } from '#lib/templates/types.ts';
	import { workspace } from '#lib/state/workspace.svelte.ts';
	import PageHeader from '#lib/components/PageHeader.svelte';
	import HowThisWorks from '#lib/components/HowThisWorks.svelte';
	import Button from '#lib/components/ui/button/Button.svelte';
	import Badge from '#lib/components/ui/badge/Badge.svelte';
	import Card from '#lib/components/ui/card/Card.svelte';
	import {
		ArrowRight,
		CheckCircle2,
		Clock,
		Compass,
		Globe2,
		Plus,
		Sparkles,
		Wallet
	} from '@lucide/svelte';

	let selectedCategory = $state<'all' | TemplateCategory>('all');
	let configuringTemplate = $state<JourneyTemplate | null>(null);
	let createFormSection: HTMLElement | undefined = $state();
	let titleInputEl: HTMLInputElement | undefined = $state();

	let customTitle = $state('');
	let customCycle = $state('');
	let customTargetCurrency = $state('USD');
	let customHomeCurrency = $state('IDR');
	let customFxRate = $state(16200);
	let customSprintDays = $state(30);
	let customStartingBalance = $state(0);

	const categories: { id: 'all' | TemplateCategory; label: string }[] = [
		{ id: 'all', label: 'All Templates' },
		{ id: 'visa', label: 'Visa' },
		{ id: 'scholarship', label: 'Scholarship' },
		{ id: 'study_abroad', label: 'Study Abroad' },
		{ id: 'custom', label: 'Custom' }
	];

	const filteredTemplates = $derived(
		selectedCategory === 'all'
			? TEMPLATE_CATALOG
			: TEMPLATE_CATALOG.filter((t) => t.category === selectedCategory)
	);

	function categoryLabel(cat: TemplateCategory): string {
		switch (cat) {
			case 'visa':
				return 'Visa';
			case 'scholarship':
				return 'Scholarship';
			case 'study_abroad':
				return 'Study Abroad';
			case 'custom':
				return 'Custom';
		}
	}

	async function openCreateFlow(template: JourneyTemplate) {
		configuringTemplate = template;
		customTitle = template.id === 'custom-blank' ? '' : template.shortName;
		customCycle = template.cycleLabel;
		customTargetCurrency = template.money.targetCurrency;
		customHomeCurrency = template.money.homeCurrency;
		customFxRate = template.money.defaultFxHomePerTarget;
		customSprintDays = template.clock.sprintDays;
		customStartingBalance = 0;

		await tick();
		createFormSection?.scrollIntoView({ behavior: 'smooth', block: 'start' });
		titleInputEl?.focus();
	}

	function handleCreate(e: SubmitEvent) {
		e.preventDefault();
		if (!configuringTemplate) return;
		workspace.createJourneyFromTemplate(configuringTemplate.id, {
			title: customTitle.trim() || configuringTemplate.shortName,
			cycleLabel: customCycle.trim() || configuringTemplate.cycleLabel,
			targetCurrency: customTargetCurrency.trim() || configuringTemplate.money.targetCurrency,
			homeCurrency: customHomeCurrency.trim() || configuringTemplate.money.homeCurrency,
			fxHomePerTarget:
				Number(customFxRate) > 0
					? Number(customFxRate)
					: configuringTemplate.money.defaultFxHomePerTarget,
			sprintDays:
				Number(customSprintDays) > 0
					? Number(customSprintDays)
					: configuringTemplate.clock.sprintDays,
			startingBalance: Math.max(0, Number(customStartingBalance) || 0)
		});
		configuringTemplate = null;
		goto('/');
	}

	function openExisting(id: string) {
		workspace.setActiveJourney(id);
		goto('/');
	}
</script>

<svelte:head>
	<title>Journeys — Mobility Prep</title>
</svelte:head>

<div class="space-y-6">
	<PageHeader
		title="Journeys & Templates"
		subtitle="Switch between your active applications or launch a new Plan B workspace for another visa, scholarship, or study-abroad pathway."
	/>

	<HowThisWorks
		pageKey="templates"
		tourId="templates"
		whenToUse="Visit Journeys whenever you want to add a parallel Plan B (like LPDP alongside WHV 462) or switch workspaces."
		steps={[
			{
				title: 'Switch active journeys at top',
				detail: 'Every journey keeps its own isolated checklist, milestones, currency, and official sources.'
			},
			{
				title: 'Pick a starter template',
				detail: 'Choose from curated templates or start from Custom Blank for any country.'
			},
			{
				title: 'Customize defaults once',
				detail: 'Set your nickname, cycle, and starting savings — you can tweak everything later in Settings.'
			}
		]}
	/>

	<!-- Active Journeys Quick Strip -->
	{#if workspace.journeys.length > 0}
		<section data-tour="active-journeys" class="space-y-3">
			<div class="flex flex-wrap items-center justify-between gap-2">
				<h2 class="text-sm font-bold text-foreground">
					Your Active Journeys ({workspace.journeys.length})
				</h2>
				<span class="text-xs text-muted-foreground">Click any card to switch immediately</span>
			</div>
			<div class="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
				{#each workspace.journeys as j (j.id)}
					<button
						type="button"
						aria-current={j.id === workspace.activeJourney?.id ? 'true' : undefined}
						onclick={() => openExisting(j.id)}
						class="spring-press flex items-start justify-between gap-3 rounded-2xl border p-4 text-left transition-colors {j.id ===
						workspace.activeJourney?.id
							? 'border-primary bg-accent/65'
							: 'border-border bg-card hover:border-border-strong'}"
					>
						<div class="min-w-0">
							<div class="flex items-center gap-1.5">
								<span class="truncate text-sm font-bold text-foreground">{j.title}</span>
								{#if j.id === workspace.activeJourney?.id}
									<CheckCircle2 size={15} strokeWidth={2} class="shrink-0 text-primary" />
								{/if}
							</div>
							<p class="mt-0.5 truncate text-xs text-muted-foreground">{j.cycleLabel}</p>
							<p class="tabular mt-2 text-xs font-medium text-foreground">
								{j.checklist.filter((c) => c.status === 'done').length}/{j.checklist.length}
								tasks · {j.money.targetCurrency}/{j.money.homeCurrency}
							</p>
						</div>
						<ArrowRight size={15} strokeWidth={2} class="mt-0.5 shrink-0 text-primary" />
					</button>
				{/each}
			</div>
		</section>
	{/if}

	<!-- Create Journey Drawer / Form -->
	{#if configuringTemplate}
		<section
			bind:this={createFormSection}
			class="scroll-mt-20 rounded-2xl border border-brand-border bg-accent/55 p-6"
		>
			<div class="flex flex-wrap items-start justify-between gap-2">
				<div>
					<h2 class="text-base font-bold text-foreground">
						Configure new journey: {configuringTemplate.name}
					</h2>
					<p class="mt-0.5 text-xs text-muted-foreground">
						Customize your workspace nickname and defaults before launching. Everything stays
						editable in Settings later.
					</p>
				</div>
				<Button variant="ghost" size="sm" onclick={() => (configuringTemplate = null)}>
					Cancel
				</Button>
			</div>

			<form
				onsubmit={handleCreate}
				class="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3"
			>
				<div>
					<label for="new-title" class="block text-xs font-semibold text-foreground">
						Journey title
					</label>
					<input
						bind:this={titleInputEl}
						id="new-title"
						type="text"
						required
						placeholder="e.g. Japan SSW 2027 or My LPDP Batch 1"
						bind:value={customTitle}
						class="mt-1.5 w-full rounded-xl border border-input bg-card px-3.5 py-2 text-sm text-foreground"
					/>
				</div>

				<div>
					<label for="new-cycle" class="block text-xs font-semibold text-foreground">
						Cycle / intake label
					</label>
					<input
						id="new-cycle"
						type="text"
						placeholder="e.g. 2027 Cycle"
						bind:value={customCycle}
						class="mt-1.5 w-full rounded-xl border border-input bg-card px-3.5 py-2 text-sm text-foreground"
					/>
				</div>

				<div>
					<label for="new-sprint" class="block text-xs font-semibold text-foreground">
						Sprint length (days)
					</label>
					<input
						id="new-sprint"
						type="number"
						min="7"
						max="120"
						bind:value={customSprintDays}
						class="tabular mt-1.5 w-full rounded-xl border border-input bg-card px-3.5 py-2 text-sm text-foreground"
					/>
				</div>

				<div>
					<label for="new-balance" class="block text-xs font-semibold text-foreground">
						Current savings ({customTargetCurrency || configuringTemplate.money.targetCurrency})
					</label>
					<input
						id="new-balance"
						type="number"
						min="0"
						step="any"
						bind:value={customStartingBalance}
						class="tabular mt-1.5 w-full rounded-xl border border-input bg-card px-3.5 py-2 text-sm text-foreground"
					/>
				</div>

				{#if configuringTemplate.id === 'custom-blank'}
					<div>
						<label for="new-target-ccy" class="block text-xs font-semibold text-foreground">
							Target currency code
						</label>
						<input
							id="new-target-ccy"
							type="text"
							maxlength="4"
							placeholder="e.g. JPY, EUR, USD"
							bind:value={customTargetCurrency}
							class="mt-1.5 w-full rounded-xl border border-input bg-card px-3.5 py-2 text-sm uppercase text-foreground"
						/>
					</div>

					<div>
						<label for="new-home-ccy" class="block text-xs font-semibold text-foreground">
							Home currency code
						</label>
						<input
							id="new-home-ccy"
							type="text"
							maxlength="4"
							placeholder="e.g. IDR"
							bind:value={customHomeCurrency}
							class="mt-1.5 w-full rounded-xl border border-input bg-card px-3.5 py-2 text-sm uppercase text-foreground"
						/>
					</div>

					<div>
						<label for="new-fx" class="block text-xs font-semibold text-foreground">
							FX rate ({customHomeCurrency || 'HOME'} per 1 {customTargetCurrency || 'TARGET'})
						</label>
						<input
							id="new-fx"
							type="number"
							min="0.01"
							step="any"
							bind:value={customFxRate}
							class="tabular mt-1.5 w-full rounded-xl border border-input bg-card px-3.5 py-2 text-sm text-foreground"
						/>
					</div>
				{/if}

				<div class="flex items-end gap-2 sm:col-span-2 lg:col-span-3">
					<Button type="submit" size="sm">
						<Plus size={14} strokeWidth={2.25} />
						Create &amp; open journey
					</Button>
					<Button variant="outline" size="sm" onclick={() => (configuringTemplate = null)}>
						Cancel
					</Button>
				</div>
			</form>
		</section>
	{/if}

	<!-- Category Filter Tabs -->
	<div class="flex flex-wrap items-center gap-2">
		{#each categories as cat}
			<button
				type="button"
				aria-pressed={selectedCategory === cat.id}
				onclick={() => (selectedCategory = cat.id)}
				class="spring-press rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors {selectedCategory ===
				cat.id
					? 'border-primary bg-primary text-primary-foreground'
					: 'border-border bg-card text-muted-foreground hover:bg-secondary hover:text-foreground'}"
			>
				{cat.label}
			</button>
		{/each}
	</div>

	<!-- Template Cards Grid -->
	<section data-tour="template-catalog" class="grid grid-cols-1 gap-4 md:grid-cols-2">
		{#each filteredTemplates as tpl (tpl.id)}
			<Card class="flex flex-col justify-between transition-colors hover:border-border-strong">
				<div>
					<div class="flex flex-wrap items-center justify-between gap-2">
						<Badge variant={tpl.category === 'custom' ? 'secondary' : 'default'}>
							{#if tpl.category === 'custom'}
								<Sparkles size={12} strokeWidth={2} />
							{:else}
								<Compass size={12} strokeWidth={2} />
							{/if}
							{categoryLabel(tpl.category)}
						</Badge>
						<span class="font-mono text-xs text-muted-foreground">
							{tpl.lifecycleMode === 'ballot_sprint' ? 'Ballot + Sprint' : 'Staged Intake'}
						</span>
					</div>

					<h2 class="mt-3 text-balance text-base font-bold tracking-tight text-foreground">
						{tpl.name}
					</h2>
					<p class="mt-1.5 text-pretty text-xs leading-relaxed text-muted-foreground">
						{tpl.summary}
					</p>

					<dl class="mt-4 grid grid-cols-3 gap-2 rounded-xl bg-background p-3 text-xs">
						<div>
							<dt class="flex items-center gap-1 text-muted-foreground">
								<Globe2 size={12} strokeWidth={2} />
								Route
							</dt>
							<dd class="mt-0.5 font-semibold text-foreground">{tpl.destinationLabel}</dd>
						</div>
						<div>
							<dt class="flex items-center gap-1 text-muted-foreground">
								<Wallet size={12} strokeWidth={2} />
								Currencies
							</dt>
							<dd class="mt-0.5 font-mono font-semibold text-foreground">
								{tpl.money.targetCurrency} / {tpl.money.homeCurrency}
							</dd>
						</div>
						<div>
							<dt class="flex items-center gap-1 text-muted-foreground">
								<Clock size={12} strokeWidth={2} />
								Sprint
							</dt>
							<dd class="mt-0.5 font-semibold text-foreground">{tpl.clock.sprintDays} days</dd>
						</div>
					</dl>
				</div>

				<div class="mt-4 flex items-center justify-between border-t border-border pt-3.5">
					<span class="text-xs text-muted-foreground">
						{tpl.initialChecklist.length} starter items · {tpl.officialSources.length} official URL{tpl
							.officialSources.length === 1
							? ''
							: 's'}
					</span>
					<Button size="sm" onclick={() => openCreateFlow(tpl)}>
						<Plus size={14} strokeWidth={2.25} />
						Start journey
					</Button>
				</div>
			</Card>
		{/each}
	</section>
</div>

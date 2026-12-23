<script lang="ts">
	import { workspace } from '#lib/state/workspace.svelte.ts';
	import { formatCurrency, formatShortDate, pluralizeDays } from '#lib/templates/format.ts';
	import type { OutcomeActionMeta } from '#lib/templates/types.ts';
	import PageHeader from '#lib/components/PageHeader.svelte';
	import HowThisWorks from '#lib/components/HowThisWorks.svelte';
	import StatusBadge from '#lib/components/StatusBadge.svelte';
	import NoActiveJourney from '#lib/components/NoActiveJourney.svelte';
	import Button from '#lib/components/ui/button/Button.svelte';
	import Card from '#lib/components/ui/card/Card.svelte';
	import Progress from '#lib/components/ui/progress/Progress.svelte';
	import {
		AlertTriangle,
		ArrowRight,
		CalendarClock,
		Check,
		CheckCircle2,
		Clock,
		Minus,
		Plus,
		ShieldCheck,
		Trash2,
		Undo2,
		Wallet
	} from '@lucide/svelte';

	let pendingDateAction = $state<OutcomeActionMeta | null>(null);
	let triggerDateDraft = $state('');

	// Inline milestone editor right beside the timeline
	let addingMilestone = $state(false);
	let newMsLabel = $state('');
	let newMsDate = $state('');
	let newMsNote = $state('');

	const journey = $derived(workspace.activeJourney);
	const template = $derived(workspace.activeTemplate);
	const phaseMeta = $derived(workspace.activePhaseMeta);
	const sprintDates = $derived(workspace.sprintDates);

	const phaseHeading = $derived(phaseMeta?.heading ?? 'Journey Overview');

	const availableActions = $derived.by(() => {
		if (!journey || !template) return [];
		return template.outcomeActions.filter((a) => a.fromPhases.includes(journey.phase));
	});

	const policyPillState = $derived.by(() => {
		if (!journey || journey.monitorPages.length === 0) {
			return { tone: 'warn' as const, label: 'Add official sources' };
		}
		const hasError = journey.monitorPages.some((p) => p.status === 'error');
		const hasChanged = journey.monitorPages.some((p) => p.status === 'changed');
		const allChecked = journey.monitorPages.every(
			(p) =>
				p.status === 'verified_live' ||
				p.status === 'reviewed_manually' ||
				p.status === 'no_changes'
		);
		if (hasError) return { tone: 'danger' as const, label: 'Source check needs attention' };
		if (hasChanged) return { tone: 'warn' as const, label: 'Official page changed — review' };
		if (allChecked) {
			return {
				tone: 'ok' as const,
				label: `Sources checked · ${journey.monitorPages[0]?.lastCheckedLabel}`
			};
		}
		return {
			tone: 'warn' as const,
			label: `Review ${journey.monitorPages.length} official source${journey.monitorPages.length === 1 ? '' : 's'}`
		};
	});

	// Map each checklist item to its stable 1-based sequence number (No. 01, No. 02...)
	const numberedItems = $derived.by(() => {
		if (!journey || !template) return [];
		const gateOrder = new Map(template.gates.map((g, idx) => [g.id, { gate: g, order: idx }]));
		return journey.checklist.map((item, idx) => ({
			item,
			number: String(idx + 1).padStart(2, '0'),
			gateLabel: gateOrder.get(item.gate)?.gate.label ?? item.gate,
			gateDayRange: gateOrder.get(item.gate)?.gate.dayRange ?? '',
			gateOrder: gateOrder.get(item.gate)?.order ?? 99
		}));
	});

	// Top single most urgent incomplete task
	const nextStepItem = $derived.by(() => {
		const incomplete = numberedItems
			.filter((n) => n.item.status !== 'done')
			.sort((a, b) => a.gateOrder - b.gateOrder);
		return incomplete[0] ?? null;
	});

	// Up to 5 upcoming items (excluding nextStepItem if shown above)
	const upNextItems = $derived.by(() => {
		const incomplete = numberedItems
			.filter((n) => n.item.status !== 'done' && n.item.id !== nextStepItem?.item.id)
			.sort((a, b) => a.gateOrder - b.gateOrder);
		const done = numberedItems.filter((n) => n.item.status === 'done');
		return [...incomplete, ...done].slice(0, 5);
	});

	const sortedMilestones = $derived.by(() => {
		if (!journey) return [];
		return [...journey.milestones].sort((a, b) => a.dateIso.localeCompare(b.dateIso));
	});

	const savingsPercent = $derived.by(() => {
		if (!journey || journey.money.bufferTarget <= 0) return 0;
		return Math.min(100, Math.round((journey.money.currentBalance / journey.money.bufferTarget) * 100));
	});

	const activePhaseIndex = $derived.by(() => {
		if (!journey || !template) return 0;
		const idx = template.phases.findIndex((p) => p.id === journey.phase);
		return idx >= 0 ? idx : 0;
	});

	function handleOutcomeClick(action: OutcomeActionMeta) {
		if (action.requiresTriggerDate) {
			if (pendingDateAction?.id === action.id) {
				pendingDateAction = null;
			} else {
				pendingDateAction = action;
				triggerDateDraft = journey?.triggerDateIso || template?.clock.defaultTriggerDateIso || '';
			}
			return;
		}
		pendingDateAction = null;
		workspace.setPhase(action.targetPhase);
	}

	function confirmDateAction() {
		if (!pendingDateAction) return;
		workspace.setPhase(
			pendingDateAction.targetPhase,
			triggerDateDraft || template?.clock.defaultTriggerDateIso
		);
		pendingDateAction = null;
	}

	function handleInlineMilestoneAdd(e: SubmitEvent) {
		e.preventDefault();
		if (!newMsLabel.trim() || !newMsDate) return;
		workspace.addMilestone({
			label: newMsLabel,
			dateIso: newMsDate,
			timeNote: newMsNote
		});
		newMsLabel = '';
		newMsDate = '';
		newMsNote = '';
		addingMilestone = false;
	}
</script>

<svelte:head>
	<title>{phaseHeading} — {journey ? journey.title : 'Mobility Prep'}</title>
</svelte:head>

{#if !journey || !template}
	<NoActiveJourney />
{:else}
	<div class="space-y-6">
		<PageHeader
			title={phaseHeading}
			subtitle="Your home base: see which stage you’re in, tackle the next urgent task, and check whether your savings and key dates are on track."
		>
			{#snippet actions()}
				{#if journey.previousPhase}
					<Button variant="outline" size="sm" onclick={() => workspace.undoPhaseChange()}>
						<Undo2 size={14} strokeWidth={2} />
						Undo stage change
					</Button>
				{/if}
				<a
					href="/policy"
					class="spring-press inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold {policyPillState.tone ===
					'ok'
						? 'border-ok-border bg-ok-tint text-ok'
						: policyPillState.tone === 'danger'
							? 'border-danger-border bg-danger-tint text-danger'
							: 'border-warn-border bg-warn-tint text-warn'}"
				>
					{#if policyPillState.tone === 'ok'}
						<CheckCircle2 size={14} strokeWidth={2} />
					{:else}
						<AlertTriangle size={14} strokeWidth={2} />
					{/if}
					<span>{policyPillState.label}</span>
				</a>
			{/snippet}
		</PageHeader>

		<HowThisWorks
			pageKey="overview"
			tourId="overview"
			whenToUse="Open Overview first each week to orient yourself before diving into documents or savings."
			steps={[
				{
					title: 'Check your cycle stage',
					detail: 'The stage strip shows where you are right now and when the next draw or cutoff hits.'
				},
				{
					title: 'Finish the Next Step first',
					detail: 'The top task is always your earliest unfinished gate item — click its circle to update progress.'
				},
				{
					title: 'Watch your gap & dates',
					detail: 'Keep an eye on your savings runway and add or adjust key dates directly in the Milestones card.'
				}
			]}
		/>

		<!-- What-if Date Preview Indicator -->
		{#if journey.useSimulatedToday}
			<div
				class="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-warn-border bg-warn-tint px-4 py-3 text-xs text-warn-ink"
			>
				<span>
					<strong>What-if date preview active:</strong> Countdowns are calculated using
					<span class="tabular font-mono font-semibold"
						>{formatShortDate(journey.simulatedTodayIso)}</span
					>
					instead of today.
				</span>
				<button
					type="button"
					onclick={() => (journey.useSimulatedToday = false)}
					class="font-semibold text-warn hover:underline"
				>
					Return to live today
				</button>
			</div>
		{/if}

		<!-- Late-Sprint Blocker Warning Banner -->
		{#if workspace.hasLateBlockers && sprintDates}
			<div
				role="alert"
				class="flex flex-wrap items-start justify-between gap-3 rounded-2xl border border-danger-border bg-danger-tint px-5 py-4 text-sm text-danger-ink"
			>
				<div class="flex items-start gap-2.5">
					<AlertTriangle size={18} strokeWidth={2} class="mt-0.5 shrink-0 text-danger" />
					<div>
						<p class="font-semibold">
							Day {workspace.sprintDayNumber} blocker warning — early-gate items are still open
						</p>
						<p class="mt-0.5 text-xs text-danger-ink">
							Aim to lodge between {formatShortDate(sprintDates.targetStartIso)} and {formatShortDate(
								sprintDates.targetEndIso
							)}. Hard cutoff: {sprintDates.localCutoffLabel} ({sprintDates.agencyCutoffLabel}).
						</p>
					</div>
				</div>
				<Button variant="outline" size="sm" href="/checklist">
					Resolve blockers
					<ArrowRight size={14} strokeWidth={2} />
				</Button>
			</div>
		{/if}

		<!-- Horizontal Cycle Stage Strip -->
		<section
			aria-label="Application stages"
			data-tour="stage-strip"
			class="overflow-hidden rounded-2xl border border-border bg-card"
		>
			<div class="flex flex-wrap items-center justify-between gap-2 border-b border-border px-5 py-3">
				<span class="text-xs font-semibold text-foreground">Application stage</span>
				<span class="tabular flex items-center gap-1.5 font-mono text-xs text-muted-foreground">
					<Clock size={13} strokeWidth={2} class="text-primary" />
					{#if workspace.isSprintActive && sprintDates}
						Day {workspace.sprintDayNumber} of {sprintDates.sprintDays} · {pluralizeDays(
							Math.max(0, workspace.daysToHardCutoff)
						)} to hard cutoff
					{:else if workspace.nextMilestone}
						{workspace.nextMilestone.label}:
						{workspace.daysToNextMilestone === 0
							? 'Today'
							: workspace.daysToNextMilestone > 0
								? `in ${pluralizeDays(workspace.daysToNextMilestone)}`
								: `${pluralizeDays(Math.abs(workspace.daysToNextMilestone))} ago`}
						({formatShortDate(workspace.nextMilestone.dateIso)})
					{:else}
						{phaseMeta?.shortBadge ?? 'PREP'}
					{/if}
				</span>
			</div>

			<div
				class="grid grid-cols-2 divide-y divide-border sm:grid-cols-4 sm:divide-x sm:divide-y-0"
			>
				{#each template.phases.slice(0, 4) as ph, idx (ph.id)}
					<div
						class="px-4 py-3.5 transition-colors {ph.id === journey.phase
							? 'bg-accent'
							: 'bg-card'}"
					>
						<div class="flex items-center justify-between gap-2">
							<span
								class="tabular font-mono text-[11px] font-semibold {ph.id === journey.phase
									? 'text-primary'
									: idx < activePhaseIndex
										? 'text-ok'
										: 'text-muted-foreground'}"
							>
								Stage {idx + 1}
							</span>
							{#if ph.id === journey.phase}
								<span
									class="rounded-full bg-primary px-2 py-0.5 text-[10px] font-bold text-primary-foreground"
								>
									Current
								</span>
							{:else if idx < activePhaseIndex}
								<CheckCircle2 size={14} strokeWidth={2} class="text-ok" />
							{/if}
						</div>
						<p
							class="mt-1 truncate text-sm font-bold {ph.id === journey.phase
								? 'text-accent-foreground'
								: 'text-foreground'}"
						>
							{ph.label}
						</p>
						<p class="mt-0.5 font-mono text-xs text-muted-foreground">{ph.shortBadge}</p>
					</div>
				{/each}
			</div>

			{#if workspace.controlsUnlocked && availableActions.length > 0}
				<div class="border-t border-border bg-background/70 px-5 py-4">
					<div class="flex flex-wrap items-center justify-between gap-3">
						<div>
							<p class="text-sm font-semibold text-foreground">
								{template.outcomeBanner.titleByPhase[journey.phase] ??
									'Ready to move to the next stage?'}
							</p>
							<p class="mt-0.5 text-xs text-muted-foreground">{template.outcomeBanner.subtitle}</p>
						</div>
						<div class="flex flex-wrap items-center gap-2">
							{#each availableActions as action (action.id)}
								<Button
									variant={action.variant === 'primary' ? 'default' : 'outline'}
									size="sm"
									onclick={() => handleOutcomeClick(action)}
								>
									{action.label}
								</Button>
							{/each}
						</div>
					</div>

					{#if pendingDateAction}
						<div class="mt-4 flex flex-wrap items-end gap-3 border-t border-border pt-3.5">
							<div>
								<label for="trigger-date" class="block text-xs font-semibold text-foreground">
									{pendingDateAction.triggerDatePrompt ?? 'Trigger / start date'}
								</label>
								<input
									id="trigger-date"
									type="date"
									bind:value={triggerDateDraft}
									class="tabular mt-1 rounded-xl border border-input bg-card px-3 py-1.5 text-sm text-foreground"
								/>
							</div>
							<Button size="sm" onclick={confirmDateAction}>
								{pendingDateAction.confirmLabel ?? 'Confirm'}
							</Button>
							<Button variant="ghost" size="sm" onclick={() => (pendingDateAction = null)}>
								Cancel
							</Button>
						</div>
					{/if}
				</div>
			{/if}
		</section>

		<!-- Post-Grant Reminders -->
		{#if workspace.isCompletedPhase && template.postGrantReminders.length > 0}
			<section class="rounded-2xl border border-ok-border bg-ok-tint p-5">
				<h2 class="text-sm font-bold text-ok-ink">Post-Approval Reminders</h2>
				<ul class="mt-3 divide-y divide-ok-border/70">
					{#each template.postGrantReminders as rem}
						<li class="py-2.5 first:pt-0 last:pb-0">
							<p class="text-xs font-semibold text-ok-ink">{rem.title}</p>
							<p class="mt-0.5 text-xs text-muted-foreground">{rem.detail}</p>
						</li>
					{/each}
				</ul>
			</section>
		{/if}

		<!-- Main Two-Column Working Area -->
		<section class="grid grid-cols-1 gap-6 lg:grid-cols-3">
			<!-- Left 2 Columns: Next Step + Up Next Tasks -->
			<div class="space-y-5 lg:col-span-2">
				<Card padded={false} data-tour="next-step-card" class="overflow-hidden">
					<!-- Highlighted Single Next Step -->
					{#if nextStepItem}
						<div class="border-b border-border bg-accent/55 px-5 py-5 sm:px-6">
							<div class="flex flex-wrap items-center justify-between gap-2">
								<span class="font-mono text-xs font-semibold text-primary">
									Next step · No. {nextStepItem.number} · {nextStepItem.gateDayRange}
								</span>
								<span class="tabular text-xs font-semibold text-muted-foreground">
									{workspace.doneCount} of {journey.checklist.length} done ({workspace.readinessPercent}%)
								</span>
							</div>

							<div class="mt-3 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
								<div class="flex items-start gap-3">
									<button
										type="button"
										onclick={() => workspace.cycleItemStatus(nextStepItem.item.id)}
										aria-label="Cycle status for {nextStepItem.item.title} (now {nextStepItem.item.status.replace('_', ' ')})"
										class="spring-press mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 transition-colors {nextStepItem
											.item.status === 'in_progress'
											? 'border-primary bg-primary text-primary-foreground'
											: 'border-primary bg-card text-transparent hover:bg-accent'}"
									>
										{#if nextStepItem.item.status === 'in_progress'}
											<Minus size={14} strokeWidth={2.5} />
										{/if}
									</button>
									<div>
										<h2 class="text-lg font-bold tracking-tight text-foreground">
											{nextStepItem.item.title}
										</h2>
										<p class="mt-0.5 text-xs text-muted-foreground">
											{nextStepItem.gateLabel}
											{#if nextStepItem.item.localTerm}
												· {nextStepItem.item.localTerm}
											{/if}
										</p>
									</div>
								</div>

								<Button href="/checklist" size="sm">
									Open checklist
									<ArrowRight size={14} strokeWidth={2} />
								</Button>
							</div>
						</div>
					{:else}
						<div class="border-b border-border bg-ok-tint px-6 py-5">
							<div class="flex items-center gap-2.5 text-ok">
								<CheckCircle2 size={20} strokeWidth={2} />
								<h2 class="text-base font-bold text-ok-ink">Every checklist item is done</h2>
							</div>
							<p class="mt-1 text-xs text-muted-foreground">
								Double-check your ID consistency and official sources before submitting.
							</p>
						</div>
					{/if}

					<!-- Progress Bar Strip -->
					<div class="border-b border-border px-5 py-3 sm:px-6">
						<Progress
							value={workspace.readinessPercent}
							label="Checklist readiness"
							tone={workspace.readinessPercent === 100 ? 'ok' : 'primary'}
						/>
					</div>

					<!-- Up Next List -->
					<div class="divide-y divide-border">
						{#each upNextItems as entry (entry.item.id)}
							<div
								class="flex flex-col gap-2 px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-6"
							>
								<div class="flex min-w-0 items-center gap-3">
									<button
										type="button"
										onclick={() => workspace.cycleItemStatus(entry.item.id)}
										aria-label="{entry.item.title} — status: {entry.item.status.replace('_', ' ')}. Activate to cycle status"
										class="-m-2 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
									>
										<span
											class="flex h-5 w-5 items-center justify-center rounded-full border-2 transition-colors {entry
												.item.status === 'done'
												? 'border-ok bg-ok text-white'
												: entry.item.status === 'in_progress'
													? 'border-primary bg-accent text-primary'
													: 'border-border-strong bg-card text-transparent hover:border-primary'}"
										>
											{#if entry.item.status === 'done'}
												<Check size={12} strokeWidth={2.5} />
											{:else if entry.item.status === 'in_progress'}
												<Minus size={12} strokeWidth={2.5} />
											{/if}
										</span>
									</button>
									<span class="tabular shrink-0 font-mono text-xs text-muted-foreground">
										No. {entry.number}
									</span>
									<div class="min-w-0">
										<p
											class="truncate text-sm font-medium {entry.item.status === 'done'
												? 'text-muted-foreground line-through'
												: 'text-foreground'}"
										>
											{entry.item.title}
										</p>
										{#if entry.item.localTerm}
											<p class="truncate text-xs text-muted-foreground">{entry.item.localTerm}</p>
										{/if}
									</div>
								</div>

								<div class="flex items-center gap-2 pl-8 sm:shrink-0 sm:pl-0">
									{#if entry.item.translationStatus === 'required' && entry.item.status !== 'done'}
										<StatusBadge kind="translation" value="required" />
									{:else}
										<StatusBadge kind="item" value={entry.item.status} />
									{/if}
								</div>
							</div>
						{/each}
					</div>

					<div class="flex items-center justify-between border-t border-border bg-background/60 px-5 py-3 text-xs sm:px-6">
						<span class="text-muted-foreground">
							{#if template.translationGuide.showTranslationFilters}
								{workspace.translationNeededCount} item{workspace.translationNeededCount === 1
									? ''
									: 's'} still need sworn translation
							{:else}
								{journey.checklist.length - workspace.doneCount} tasks remaining
							{/if}
						</span>
						<a href="/checklist" class="inline-flex items-center gap-1 font-semibold text-primary hover:underline">
							View all {journey.checklist.length} tasks
							<ArrowRight size={13} strokeWidth={2} />
						</a>
					</div>
				</Card>
			</div>

			<!-- Right 1 Column: Money Runway + Inline-Editable Milestones + ID Check -->
			<div class="space-y-5">
				<!-- Financial Runway Card -->
				<Card class="space-y-4">
					<div class="flex items-center justify-between">
						<h2 class="flex items-center gap-2 text-sm font-bold text-foreground">
							<Wallet size={16} strokeWidth={2} class="text-primary" />
							Financial Runway
						</h2>
						<a href="/money" class="text-xs font-semibold text-primary hover:underline">
							Edit savings
						</a>
					</div>

					<div>
						<div class="tabular text-2xl font-extrabold tracking-tight text-foreground">
							{formatCurrency(journey.money.currentBalance, journey.money.targetCurrency)}
						</div>
						<p class="tabular mt-0.5 text-xs text-muted-foreground">
							{formatCurrency(
								journey.money.currentBalance * Math.max(0, journey.money.fxHomePerTarget),
								journey.money.homeCurrency
							)} · {savingsPercent}% of buffer
						</p>
					</div>

					<Progress
						value={savingsPercent}
						label="Savings progress"
						tone={workspace.mandatoryShortfall > 0
							? 'danger'
							: workspace.bufferShortfall > 0
								? 'warn'
								: 'ok'}
					/>

					<div
						class="rounded-xl border px-3.5 py-2.5 text-xs font-semibold {workspace.mandatoryShortfall > 0
							? 'border-danger-border bg-danger-tint text-danger'
							: workspace.bufferShortfall > 0
								? 'border-warn-border bg-warn-tint text-warn'
								: 'border-ok-border bg-ok-tint text-ok'}"
					>
						{#if workspace.mandatoryShortfall > 0}
							Projected shortfall: {formatCurrency(
								workspace.mandatoryShortfall,
								journey.money.targetCurrency
							)}
						{:else if workspace.bufferShortfall > 0}
							Meets minimum · {formatCurrency(
								workspace.bufferShortfall,
								journey.money.targetCurrency
							)} to full buffer
						{:else}
							On track to beat your full buffer target
						{/if}
					</div>
				</Card>

				<!-- Inline-Editable Milestones Card -->
				<Card data-tour="milestones-card" class="space-y-4">
					<div class="flex items-center justify-between gap-2">
						<h2 class="flex items-center gap-2 text-sm font-bold text-foreground">
							<CalendarClock size={16} strokeWidth={2} class="text-primary" />
							Key Milestones
						</h2>
						<button
							type="button"
							aria-expanded={addingMilestone}
							onclick={() => (addingMilestone = !addingMilestone)}
							class="inline-flex items-center gap-1 rounded-full bg-accent px-2.5 py-1 text-xs font-semibold text-accent-foreground hover:bg-accent/80"
						>
							<Plus size={12} strokeWidth={2.25} />
							{addingMilestone ? 'Close' : 'Add date'}
						</button>
					</div>

					{#if addingMilestone}
						<form
							onsubmit={handleInlineMilestoneAdd}
							class="space-y-2.5 rounded-xl border border-border bg-background p-3.5 text-xs"
						>
							<input
								type="text"
								required
								aria-label="Milestone name"
								placeholder="e.g. IELTS exam or First draw"
								bind:value={newMsLabel}
								class="w-full rounded-lg border border-input bg-card px-3 py-1.5 text-xs text-foreground"
							/>
							<div class="grid grid-cols-2 gap-2">
								<input
									type="date"
									required
									aria-label="Milestone date"
									bind:value={newMsDate}
									class="tabular rounded-lg border border-input bg-card px-2.5 py-1.5 text-xs text-foreground"
								/>
								<input
									type="text"
									aria-label="Timezone or time note"
									placeholder="e.g. 21:00 WIB"
									bind:value={newMsNote}
									class="rounded-lg border border-input bg-card px-2.5 py-1.5 text-xs text-foreground"
								/>
							</div>
							<div class="flex justify-end gap-2">
								<Button variant="ghost" size="sm" onclick={() => (addingMilestone = false)}>
									Cancel
								</Button>
								<Button type="submit" size="sm">Save date</Button>
							</div>
						</form>
					{/if}

					{#if sortedMilestones.length === 0}
						<p class="text-xs text-muted-foreground">
							No dates added yet. Click <strong>Add date</strong> above to pin your draws or deadlines.
						</p>
					{:else}
						<ol class="divide-y divide-border">
							{#each sortedMilestones as ms (ms.id)}
								<li class="flex items-center justify-between gap-2 py-2.5 first:pt-0 last:pb-0">
									<div class="min-w-0">
										<p class="truncate text-xs font-semibold text-foreground">{ms.label}</p>
										{#if ms.timeNote}
											<p class="text-[11px] text-muted-foreground">{ms.timeNote}</p>
										{/if}
									</div>
									<div class="flex shrink-0 items-center gap-1.5">
										<span class="tabular font-mono text-xs text-foreground">
											{formatShortDate(ms.dateIso)}
										</span>
										<button
											type="button"
											onclick={() => workspace.removeMilestone(ms.id)}
											aria-label="Remove {ms.label}"
											class="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-muted-foreground hover:bg-secondary hover:text-danger"
										>
											<Trash2 size={12} strokeWidth={2} />
										</button>
									</div>
								</li>
							{/each}
						</ol>
					{/if}
				</Card>

				<!-- Zero-PII ID Check Card -->
				<Card class="space-y-2.5">
					<div class="flex items-center justify-between">
						<h2 class="flex items-center gap-2 text-sm font-bold text-foreground">
							<ShieldCheck size={16} strokeWidth={2} class="text-primary" />
							Zero-PII ID Check
						</h2>
						<span
							class="rounded-full px-2.5 py-0.5 text-xs font-semibold {journey.idVerification
								.verifiedMatch
								? 'bg-ok-tint text-ok'
								: 'bg-secondary text-muted-foreground'}"
						>
							{journey.idVerification.verifiedMatch ? 'Matched' : 'Pending'}
						</span>
					</div>
					<p class="text-xs leading-relaxed text-muted-foreground">
						{#if journey.idVerification.verifiedMatch && journey.idVerification.verifiedAtLabel}
							Verified character-for-character on {journey.idVerification.verifiedAtLabel}.
						{:else}
							Compare exact spelling across your {journey.idCheck.documents.length} key records
							in browser memory before submitting.
						{/if}
					</p>
					<a
						href="/id-check"
						class="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
					>
						Open ID Checker
						<ArrowRight size={13} strokeWidth={2} />
					</a>
				</Card>
			</div>
		</section>
	</div>
{/if}

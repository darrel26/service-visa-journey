<script lang="ts">
	import { goto } from '$app/navigation';
	import { workspace } from '#lib/state/workspace.svelte.ts';
	import { formatShortDate } from '#lib/templates/format.ts';
	import PageHeader from '#lib/components/PageHeader.svelte';
	import HowThisWorks from '#lib/components/HowThisWorks.svelte';
	import NoActiveJourney from '#lib/components/NoActiveJourney.svelte';
	import Button from '#lib/components/ui/button/Button.svelte';
	import Card from '#lib/components/ui/card/Card.svelte';
	import {
		CalendarClock,
		Download,
		Plus,
		RotateCcw,
		SlidersHorizontal,
		Sparkles,
		Trash2,
		Upload
	} from '@lucide/svelte';

	const journey = $derived(workspace.activeJourney);
	const template = $derived(workspace.activeTemplate);

	let confirmDelete = $state(false);
	let confirmReset = $state(false);
	let backupStatus = $state('');
	let newMsLabel = $state('');
	let newMsDate = $state('');
	let newMsNote = $state('');

	$effect(() => {
		void journey?.id;
		confirmDelete = false;
		confirmReset = false;
		backupStatus = '';
	});

	function handleDelete() {
		if (!journey) return;
		const wasLast = workspace.journeys.length <= 1;
		workspace.deleteJourney(journey.id);
		confirmDelete = false;
		if (wasLast) {
			goto('/templates');
		}
	}

	function handleReset() {
		workspace.resetActiveJourney();
		confirmReset = false;
	}

	function handleAddMilestone(e: SubmitEvent) {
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
	}

	function handleExport() {
		const jsonStr = workspace.exportWorkspaceJson();
		const blob = new Blob([jsonStr], { type: 'application/json' });
		const url = URL.createObjectURL(blob);
		const a = document.createElement('a');
		a.href = url;
		a.download = `mobility-prep-backup-${new Date().toISOString().slice(0, 10)}.json`;
		a.click();
		URL.revokeObjectURL(url);
		backupStatus = 'Exported all journeys to JSON backup file.';
	}

	async function handleImport(e: Event) {
		const input = e.currentTarget as HTMLInputElement;
		const file = input.files?.[0];
		if (!file) return;
		const text = await file.text();
		const res = workspace.importWorkspaceJson(text);
		backupStatus = res.ok
			? `Imported ${res.count} journey${res.count === 1 ? '' : 's'} successfully.`
			: (res.error ?? 'Import failed.');
		input.value = '';
	}
</script>

<svelte:head>
	<title>Settings — {journey ? journey.title : 'Mobility Prep'}</title>
</svelte:head>

{#if !journey || !template}
	<NoActiveJourney />
{:else}
	<div class="space-y-6">
		<PageHeader
			title="Journey Settings"
			subtitle="Adjust {template.name} identity, sprint clock, timezone labels, milestones, and portable JSON backups."
		/>

		<HowThisWorks
			pageKey="settings"
			tourId="settings"
			whenToUse="Come here to rename your journey, test future dates with What-if Preview, or back up your workspace."
			steps={[
				{
					title: 'Edit identity & currencies',
					detail: 'Changes save automatically to your browser — no Save button needed.'
				},
				{
					title: 'Preview future deadlines',
					detail: 'Turn on What-if Date Preview temporarily to see how sprint alerts look on draw day.'
				},
				{
					title: 'Export a JSON backup',
					detail: 'Download a snapshot anytime to transfer your journeys to another device.'
				}
			]}
		/>

		<div class="grid grid-cols-1 gap-6 lg:grid-cols-2">
			<!-- Left column -->
			<div class="space-y-5">
				<!-- Journey Identity & Currencies -->
				<Card data-tour="settings-identity" class="space-y-4">
					<h2 class="text-sm font-bold text-foreground">Journey Identity &amp; Currencies</h2>
					<div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
						<div>
							<label for="j-title" class="block text-xs font-semibold text-foreground">
								Journey title
							</label>
							<input
								id="j-title"
								type="text"
								value={journey.title}
								oninput={(e) =>
									workspace.renameJourney(journey.id, (e.currentTarget as HTMLInputElement).value)}
								onblur={() => workspace.commitJourneyIdentity(journey.id)}
								class="mt-1.5 w-full rounded-xl border border-input bg-background px-3.5 py-2 text-sm text-foreground"
							/>
						</div>
						<div>
							<label for="j-cycle" class="block text-xs font-semibold text-foreground">
								Cycle / intake label
							</label>
							<input
								id="j-cycle"
								type="text"
								value={journey.cycleLabel}
								oninput={(e) =>
									workspace.renameJourney(
										journey.id,
										journey.title,
										(e.currentTarget as HTMLInputElement).value
									)}
								onblur={() => workspace.commitJourneyIdentity(journey.id)}
								class="mt-1.5 w-full rounded-xl border border-input bg-background px-3.5 py-2 text-sm text-foreground"
							/>
						</div>
						<div>
							<label for="j-target-ccy" class="block text-xs font-semibold text-foreground">
								Target currency
							</label>
							<input
								id="j-target-ccy"
								type="text"
								maxlength="4"
								value={journey.money.targetCurrency}
								oninput={(e) =>
									workspace.updateCurrencies(
										(e.currentTarget as HTMLInputElement).value,
										journey.money.homeCurrency
									)}
								class="mt-1.5 w-full rounded-xl border border-input bg-background px-3.5 py-2 font-mono text-sm uppercase text-foreground"
							/>
						</div>
						<div>
							<label for="j-home-ccy" class="block text-xs font-semibold text-foreground">
								Home currency
							</label>
							<input
								id="j-home-ccy"
								type="text"
								maxlength="4"
								value={journey.money.homeCurrency}
								oninput={(e) =>
									workspace.updateCurrencies(
										journey.money.targetCurrency,
										(e.currentTarget as HTMLInputElement).value
									)}
								class="mt-1.5 w-full rounded-xl border border-input bg-background px-3.5 py-2 font-mono text-sm uppercase text-foreground"
							/>
						</div>
					</div>
				</Card>

				<!-- Phase & Sprint Controls -->
				<Card class="space-y-4">
					<div class="flex items-center gap-2">
						<SlidersHorizontal size={16} strokeWidth={2} class="text-primary" />
						<h2 class="text-sm font-bold text-foreground">Phase, Sprint &amp; Timezone</h2>
					</div>

					{#if template.lifecycleMode === 'ballot_sprint'}
						<label class="flex items-start gap-3 rounded-xl bg-background p-3.5 text-xs">
							<input type="checkbox" bind:checked={journey.unlockControlsEarly} class="mt-0.5" />
							<span>
								<strong class="block text-foreground">
									Unlock Draw Outcome buttons on Overview early
								</strong>
								<span class="text-muted-foreground">
									By default, draw outcome buttons unlock automatically on the scheduled draw date.
								</span>
							</span>
						</label>
					{/if}

					<div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
						<div>
							<label for="phase-select" class="block text-xs font-semibold text-foreground">
								Current journey stage
							</label>
							<select
								id="phase-select"
								value={journey.phase}
								onchange={(e) =>
									workspace.setPhase((e.currentTarget as HTMLSelectElement).value)}
								class="mt-1.5 w-full rounded-xl border border-input bg-background px-3 py-2 text-sm text-foreground"
							>
								{#each template.phases as p (p.id)}
									<option value={p.id}>{p.label}</option>
								{/each}
							</select>
						</div>

						<div>
							<label for="trigger-date" class="block text-xs font-semibold text-foreground">
								Sprint start / trigger date
							</label>
							<input
								id="trigger-date"
								type="date"
								bind:value={journey.triggerDateIso}
								class="tabular mt-1.5 w-full rounded-xl border border-input bg-background px-3 py-2 text-sm text-foreground"
							/>
						</div>

						<div>
							<label for="sprint-days" class="block text-xs font-semibold text-foreground">
								Sprint duration (days)
							</label>
							<input
								id="sprint-days"
								type="number"
								min="7"
								max="120"
								value={journey.sprintDaysOverride ?? template.clock.sprintDays}
								oninput={(e) => {
									const val = Number((e.currentTarget as HTMLInputElement).value);
									journey.sprintDaysOverride = val > 0 ? val : undefined;
								}}
								class="tabular mt-1.5 w-full rounded-xl border border-input bg-background px-3 py-2 text-sm text-foreground"
							/>
						</div>

						<div>
							<label for="local-tz" class="block text-xs font-semibold text-foreground">
								Local / Agency TZ labels
							</label>
							<div class="mt-1.5 grid grid-cols-2 gap-2">
								<input
									id="local-tz"
									type="text"
									aria-label="Local timezone label"
									value={journey.clock.localTzLabel}
									oninput={(e) =>
										workspace.updateClock({
											localTzLabel: (e.currentTarget as HTMLInputElement).value
										})}
									class="w-full rounded-xl border border-input bg-background px-2.5 py-2 text-xs text-foreground"
								/>
								<input
									type="text"
									aria-label="Agency timezone label"
									value={journey.clock.agencyTzLabel}
									oninput={(e) =>
										workspace.updateClock({
											agencyTzLabel: (e.currentTarget as HTMLInputElement).value
										})}
									class="w-full rounded-xl border border-input bg-background px-2.5 py-2 text-xs text-foreground"
								/>
							</div>
						</div>
					</div>

					<!-- Opt-in What-if Date Preview -->
					<div class="space-y-2.5 border-t border-border pt-4">
						<label class="flex items-start gap-2.5 text-xs">
							<input type="checkbox" bind:checked={journey.useSimulatedToday} class="mt-0.5" />
							<span>
								<strong class="block text-foreground">Enable What-if Date Preview</strong>
								<span class="text-muted-foreground">
									By default, countdowns use your real live date. Turn this on only to preview future
									sprint dates.
								</span>
							</span>
						</label>
						{#if journey.useSimulatedToday}
							<div>
								<label for="sim-today" class="block text-xs font-semibold text-foreground">
									Preview date
								</label>
								<input
									id="sim-today"
									type="date"
									bind:value={journey.simulatedTodayIso}
									class="tabular mt-1.5 w-full rounded-xl border border-input bg-background px-3 py-2 text-sm text-foreground sm:w-56"
								/>
							</div>
						{/if}
					</div>
				</Card>
			</div>

			<!-- Right column -->
			<div class="space-y-5">
				<!-- Editable Milestones -->
				<Card class="space-y-4">
					<div class="flex items-center gap-2">
						<CalendarClock size={16} strokeWidth={2} class="text-primary" />
						<h2 class="text-sm font-bold text-foreground">
							Cycle Milestones ({journey.milestones.length})
						</h2>
					</div>

					<div class="divide-y divide-border">
						{#each journey.milestones as ms (ms.id)}
							<div class="flex items-center justify-between gap-2 py-2.5 text-xs">
								<div class="min-w-0">
									<p class="font-semibold text-foreground">{ms.label}</p>
									<p class="tabular text-muted-foreground">
										{formatShortDate(ms.dateIso)}{ms.timeNote ? ` · ${ms.timeNote}` : ''}
									</p>
								</div>
								<button
									type="button"
									onclick={() => workspace.removeMilestone(ms.id)}
									aria-label="Remove {ms.label}"
									class="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-muted-foreground hover:bg-secondary hover:text-danger"
								>
									<Trash2 size={13} strokeWidth={2} />
								</button>
							</div>
						{/each}
					</div>

					<form
						onsubmit={handleAddMilestone}
						class="space-y-2.5 border-t border-border pt-3.5 text-xs"
					>
						<p class="font-bold text-foreground">Add milestone</p>
						<div class="grid grid-cols-1 gap-2 sm:grid-cols-2">
							<input
								type="text"
								required
								aria-label="Milestone label"
								placeholder="e.g. Application Deadline"
								bind:value={newMsLabel}
								class="rounded-xl border border-input bg-background px-3 py-1.5 text-xs text-foreground"
							/>
							<input
								type="date"
								required
								aria-label="Milestone date"
								bind:value={newMsDate}
								class="tabular rounded-xl border border-input bg-background px-3 py-1.5 text-xs text-foreground"
							/>
						</div>
						<div class="flex gap-2">
							<input
								type="text"
								aria-label="Milestone time note"
								placeholder="Optional time note (e.g. 21:00 WIB)"
								bind:value={newMsNote}
								class="min-w-0 flex-1 rounded-xl border border-input bg-background px-3 py-1.5 text-xs text-foreground"
							/>
							<Button type="submit" size="sm">
								<Plus size={13} strokeWidth={2.25} />
								Add
							</Button>
						</div>
					</form>
				</Card>

				<!-- Workspace Backup & Demo Data -->
				<Card data-tour="settings-backup" class="space-y-4">
					<h2 class="text-sm font-bold text-foreground">Backup, Restore &amp; Sample Data</h2>
					<p class="text-xs leading-relaxed text-muted-foreground">
						Your journeys are stored locally in browser <code class="font-mono">localStorage</code>.
						Export a JSON backup anytime to move across devices.
					</p>
					<div class="flex flex-wrap items-center gap-2.5">
						<Button variant="outline" size="sm" onclick={handleExport}>
							<Download size={14} strokeWidth={2} />
							Export JSON
						</Button>
						<label
							class="spring-press inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-border-strong bg-card px-3 text-xs font-semibold text-foreground hover:bg-secondary/70"
						>
							<Upload size={14} strokeWidth={2} />
							Import JSON
							<input
								type="file"
								accept="application/json"
								onchange={handleImport}
								class="sr-only"
							/>
						</label>
						<Button
							variant="secondary"
							size="sm"
							onclick={() => {
								workspace.loadSampleDataForActiveJourney();
								backupStatus = 'Loaded illustrative sample savings & progress for this journey.';
							}}
						>
							<Sparkles size={14} strokeWidth={2} />
							Load sample data
						</Button>
					</div>
					{#if backupStatus}
						<p role="status" aria-live="polite" class="text-xs font-semibold text-ok">
							{backupStatus}
						</p>
					{/if}
				</Card>

				<!-- Reset & Delete -->
				<Card class="space-y-4 border-danger-border/70">
					<h2 class="text-sm font-bold text-foreground">Reset or Delete Journey</h2>
					<p class="text-xs leading-relaxed text-muted-foreground">
						Resetting restores this journey’s checklist, stage, and money inputs to its clean
						template defaults without affecting your other journeys.
					</p>
					<div class="flex flex-wrap items-center gap-2.5">
						{#if !confirmReset}
							<Button variant="outline" size="sm" onclick={() => (confirmReset = true)}>
								<RotateCcw size={14} strokeWidth={2} />
								Reset to template defaults
							</Button>
						{:else}
							<Button size="sm" onclick={handleReset}>
								<RotateCcw size={14} strokeWidth={2} />
								Confirm reset
							</Button>
							<Button variant="ghost" size="sm" onclick={() => (confirmReset = false)}>
								Cancel
							</Button>
						{/if}

						{#if !confirmDelete}
							<button
								type="button"
								onclick={() => (confirmDelete = true)}
								class="spring-press inline-flex h-8 items-center gap-1.5 rounded-lg border border-danger-border bg-danger-tint px-3 text-xs font-semibold text-danger hover:opacity-90"
							>
								<Trash2 size={14} strokeWidth={2} />
								Delete this journey
							</button>
						{:else}
							<Button variant="destructive" size="sm" onclick={handleDelete}>
								<Trash2 size={14} strokeWidth={2} />
								Confirm permanent delete
							</Button>
							<Button variant="ghost" size="sm" onclick={() => (confirmDelete = false)}>
								Cancel
							</Button>
						{/if}
					</div>
				</Card>
			</div>
		</div>
	</div>
{/if}

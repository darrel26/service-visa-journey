<script lang="ts">
	import { workspace } from '#lib/state/workspace.svelte.ts';
	import {
		daysBetweenIso,
		formatCurrency,
		formatShortDate,
		pluralizeDays
	} from '#lib/templates/format.ts';
	import PageHeader from '#lib/components/PageHeader.svelte';
	import HowThisWorks from '#lib/components/HowThisWorks.svelte';
	import NoActiveJourney from '#lib/components/NoActiveJourney.svelte';
	import Button from '#lib/components/ui/button/Button.svelte';
	import Card from '#lib/components/ui/card/Card.svelte';
	import Progress from '#lib/components/ui/progress/Progress.svelte';
	import { AlertTriangle, CheckCircle2, Info, Plus, Trash2 } from '@lucide/svelte';

	let entryMode = $state<'target' | 'home'>('target');
	let showAddCost = $state(false);
	let newCostLabel = $state('');
	let newCostAmount = $state(0);
	let newCostRequired = $state(true);

	const journey = $derived(workspace.activeJourney);
	const template = $derived(workspace.activeTemplate);

	const fxValid = $derived(Boolean(journey && journey.money.fxHomePerTarget > 0));
	const activeCurrency = $derived(
		!journey
			? 'USD'
			: entryMode === 'target'
				? journey.money.targetCurrency
				: journey.money.homeCurrency
	);

	function toDisplay(targetAmount: number): number {
		if (!journey) return 0;
		if (entryMode === 'target') return Number(targetAmount.toFixed(2));
		return Math.round(targetAmount * Math.max(0, journey.money.fxHomePerTarget));
	}

	function fromDisplay(displayAmount: number): number {
		if (!journey) return 0;
		const safe = Math.max(0, Number(displayAmount) || 0);
		if (entryMode === 'target') return safe;
		if (journey.money.fxHomePerTarget <= 0) return 0;
		return Number((safe / journey.money.fxHomePerTarget).toFixed(2));
	}

	const daysRemaining = $derived(
		journey
			? Math.max(0, daysBetweenIso(workspace.effectiveTodayIso, journey.money.targetDateIso))
			: 0
	);

	const pctMin = $derived(
		journey && journey.money.mandatoryMin > 0
			? Math.min(100, Math.round((workspace.projectedBalance / journey.money.mandatoryMin) * 100))
			: 100
	);

	const pctBuffer = $derived(
		journey && journey.money.bufferTarget > 0
			? Math.min(100, Math.round((workspace.projectedBalance / journey.money.bufferTarget) * 100))
			: 100
	);

	function handleAddCost(e: SubmitEvent) {
		e.preventDefault();
		if (!newCostLabel.trim()) return;
		workspace.addReferenceCost({
			label: newCostLabel,
			amountTarget: fromDisplay(newCostAmount),
			required: newCostRequired
		});
		newCostLabel = '';
		newCostAmount = 0;
		newCostRequired = true;
		showAddCost = false;
	}
</script>

<svelte:head>
	<title>Money &amp; FX — {journey ? journey.title : 'Mobility Prep'}</title>
</svelte:head>

{#if !journey || !template}
	<NoActiveJourney />
{:else}
	<div class="space-y-6">
		<PageHeader
			title="Money & Shortfall Tracker"
			subtitle="Compare your current savings and daily pace in {journey.money.targetCurrency} or {journey.money.homeCurrency} against your mandatory proof-of-funds minimum and full buffer."
		/>

		<HowThisWorks
			pageKey="money"
			tourId="money"
			whenToUse="Update your balance after each payday or whenever the exchange rate shifts noticeably."
			steps={[
				{
					title: 'Pick your input currency',
					detail: `Switch between ${journey.money.targetCurrency} and ${journey.money.homeCurrency} — both stay synced using your manual FX rate.`
				},
				{
					title: 'Check your projected gap',
					detail: 'The status card calculates what you will have on your target date and flags any mandatory shortfall in red.'
				},
				{
					title: 'Customize your cost list',
					detail: 'Add or remove flights, medicals, or courier fees so your buffer reflects your real budget.'
				}
			]}
		/>

		<!-- Top 3 Summary Metrics -->
		<section data-tour="money-summary" class="grid grid-cols-1 gap-4 md:grid-cols-3">
			<Card>
				<span class="text-xs font-semibold text-muted-foreground">Current balance</span>
				<div class="tabular mt-2 text-2xl font-extrabold tracking-tight text-foreground">
					{formatCurrency(journey.money.currentBalance, journey.money.targetCurrency)}
				</div>
				<p class="tabular mt-1 text-xs text-muted-foreground">
					{formatCurrency(
						journey.money.currentBalance * Math.max(0, journey.money.fxHomePerTarget),
						journey.money.homeCurrency
					)}
				</p>
			</Card>

			<Card>
				<span class="text-xs font-semibold text-muted-foreground">
					Projected on {formatShortDate(journey.money.targetDateIso)}
				</span>
				<div class="tabular mt-2 text-2xl font-extrabold tracking-tight text-foreground">
					{formatCurrency(workspace.projectedBalance, journey.money.targetCurrency)}
				</div>
				<p class="tabular mt-1 text-xs text-muted-foreground">
					{pluralizeDays(daysRemaining)} × {formatCurrency(
						journey.money.dailySavings,
						journey.money.targetCurrency
					)}/day
				</p>
			</Card>

			<div
				class="rounded-2xl border p-5 sm:p-6 {workspace.mandatoryShortfall > 0
					? 'border-danger-border bg-danger-tint'
					: workspace.bufferShortfall > 0
						? 'border-warn-border bg-warn-tint'
						: 'border-ok-border bg-ok-tint'}"
			>
				<div class="flex items-center justify-between text-xs font-semibold">
					<span
						class={workspace.mandatoryShortfall > 0
							? 'text-danger'
							: workspace.bufferShortfall > 0
								? 'text-warn'
								: 'text-ok'}
					>
						{workspace.mandatoryShortfall > 0
							? 'Mandatory Minimum Shortfall'
							: workspace.bufferShortfall > 0
								? 'Buffer Target Gap'
								: 'Buffer Target Cleared'}
					</span>
					{#if workspace.mandatoryShortfall > 0}
						<AlertTriangle size={16} strokeWidth={2} class="text-danger" />
					{:else}
						<CheckCircle2
							size={16}
							strokeWidth={2}
							class={workspace.bufferShortfall > 0 ? 'text-warn' : 'text-ok'}
						/>
					{/if}
				</div>

				<div class="tabular mt-2 text-2xl font-extrabold tracking-tight text-foreground">
					{#if workspace.mandatoryShortfall > 0}
						-{formatCurrency(workspace.mandatoryShortfall, journey.money.targetCurrency)}
					{:else if workspace.bufferShortfall > 0}
						-{formatCurrency(workspace.bufferShortfall, journey.money.targetCurrency)}
					{:else}
						+{formatCurrency(
							workspace.projectedBalance - journey.money.bufferTarget,
							journey.money.targetCurrency
						)}
					{/if}
				</div>
				<p class="tabular mt-1 text-xs text-muted-foreground">
					{#if workspace.mandatoryShortfall > 0}
						{formatCurrency(
							workspace.mandatoryShortfall * Math.max(0, journey.money.fxHomePerTarget),
							journey.money.homeCurrency
						)} needed to hit minimum
					{:else if workspace.bufferShortfall > 0}
						Meets mandatory minimum ({formatCurrency(
							journey.money.mandatoryMin,
							journey.money.targetCurrency
						)})
					{:else}
						Above full buffer ({formatCurrency(
							journey.money.bufferTarget,
							journey.money.targetCurrency
						)})
					{/if}
				</p>
			</div>
		</section>

		<!-- Progress Bars + Editable Inputs -->
		<section class="grid grid-cols-1 gap-6 lg:grid-cols-2">
			<Card data-tour="money-inputs" class="space-y-5">
				<div class="flex flex-wrap items-center justify-between gap-2">
					<h2 class="text-sm font-bold text-foreground">Savings &amp; FX Inputs</h2>
					<div
						role="group"
						aria-label="Input entry currency"
						class="inline-flex rounded-full border border-border bg-background p-0.5 text-xs"
					>
						<button
							type="button"
							aria-pressed={entryMode === 'target'}
							onclick={() => (entryMode = 'target')}
							class="rounded-full px-3 py-1 font-semibold transition-colors {entryMode === 'target'
								? 'bg-primary text-primary-foreground'
								: 'text-muted-foreground hover:text-foreground'}"
						>
							{journey.money.targetCurrency}
						</button>
						<button
							type="button"
							aria-pressed={entryMode === 'home'}
							onclick={() => (entryMode = 'home')}
							class="rounded-full px-3 py-1 font-semibold transition-colors {entryMode === 'home'
								? 'bg-primary text-primary-foreground'
								: 'text-muted-foreground hover:text-foreground'}"
						>
							{journey.money.homeCurrency}
						</button>
					</div>
				</div>

				{#if !fxValid}
					<div
						role="alert"
						class="flex items-center gap-2 rounded-xl border border-danger-border bg-danger-tint px-3.5 py-2.5 text-xs font-semibold text-danger-ink"
					>
						<AlertTriangle size={14} strokeWidth={2} class="shrink-0 text-danger" />
						<span>Enter an FX rate greater than 0 to convert between currencies.</span>
					</div>
				{/if}

				<div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
					<div>
						<label for="bal-input" class="block text-xs font-semibold text-foreground">
							Current balance ({activeCurrency})
						</label>
						<input
							id="bal-input"
							type="number"
							step="any"
							min="0"
							value={toDisplay(journey.money.currentBalance)}
							oninput={(e) => {
								journey.money.currentBalance = fromDisplay(
									Number((e.currentTarget as HTMLInputElement).value)
								);
							}}
							class="tabular mt-1.5 w-full rounded-xl border border-input bg-background px-3.5 py-2 text-sm text-foreground"
						/>
					</div>

					<div>
						<label for="fx-rate" class="block text-xs font-semibold text-foreground">
							Manual FX ({journey.money.homeCurrency} per 1 {journey.money.targetCurrency})
						</label>
						<input
							id="fx-rate"
							type="number"
							step="any"
							min="0.01"
							bind:value={journey.money.fxHomePerTarget}
							class="tabular mt-1.5 w-full rounded-xl border border-input bg-background px-3.5 py-2 text-sm text-foreground"
						/>
					</div>

					<div>
						<label for="daily-save" class="block text-xs font-semibold text-foreground">
							Daily savings ({activeCurrency}/day)
						</label>
						<input
							id="daily-save"
							type="number"
							step="any"
							min="0"
							value={toDisplay(journey.money.dailySavings)}
							oninput={(e) => {
								journey.money.dailySavings = fromDisplay(
									Number((e.currentTarget as HTMLInputElement).value)
								);
							}}
							class="tabular mt-1.5 w-full rounded-xl border border-input bg-background px-3.5 py-2 text-sm text-foreground"
						/>
					</div>

					<div>
						<label for="target-date" class="block text-xs font-semibold text-foreground">
							Target readiness date
						</label>
						<input
							id="target-date"
							type="date"
							bind:value={journey.money.targetDateIso}
							class="tabular mt-1.5 w-full rounded-xl border border-input bg-background px-3.5 py-2 text-sm text-foreground"
						/>
					</div>

					<div>
						<label for="min-target" class="block text-xs font-semibold text-foreground">
							Mandatory minimum ({activeCurrency})
						</label>
						<input
							id="min-target"
							type="number"
							step="any"
							min="0"
							value={toDisplay(journey.money.mandatoryMin)}
							oninput={(e) => {
								journey.money.mandatoryMin = fromDisplay(
									Number((e.currentTarget as HTMLInputElement).value)
								);
							}}
							class="tabular mt-1.5 w-full rounded-xl border border-input bg-background px-3.5 py-2 text-sm text-foreground"
						/>
					</div>

					<div>
						<label for="buf-target" class="block text-xs font-semibold text-foreground">
							Recommended buffer ({activeCurrency})
						</label>
						<input
							id="buf-target"
							type="number"
							step="any"
							min="0"
							value={toDisplay(journey.money.bufferTarget)}
							oninput={(e) => {
								journey.money.bufferTarget = fromDisplay(
									Number((e.currentTarget as HTMLInputElement).value)
								);
							}}
							class="tabular mt-1.5 w-full rounded-xl border border-input bg-background px-3.5 py-2 text-sm text-foreground"
						/>
					</div>
				</div>

				<!-- Target Progress Bars -->
				<div class="space-y-3.5 border-t border-border pt-4">
					<div>
						<div class="mb-1.5 flex justify-between text-xs">
							<span class="font-medium text-muted-foreground">Mandatory Minimum</span>
							<span class="tabular font-semibold text-foreground">{pctMin}%</span>
						</div>
						<Progress
							value={pctMin}
							label="Mandatory minimum savings progress"
							tone={pctMin >= 100 ? 'ok' : 'primary'}
						/>
					</div>
					<div>
						<div class="mb-1.5 flex justify-between text-xs">
							<span class="font-medium text-muted-foreground">Recommended Buffer</span>
							<span class="tabular font-semibold text-foreground">{pctBuffer}%</span>
						</div>
						<Progress
							value={pctBuffer}
							label="Recommended buffer savings progress"
							tone={pctBuffer >= 100 ? 'ok' : 'primary'}
						/>
					</div>
				</div>
			</Card>

			<!-- Reference Costs & Compliance Note -->
			<div class="space-y-4">
				<Card>
					<div class="flex items-center justify-between gap-2">
						<h2 class="text-sm font-bold text-foreground">
							Indicative Cost Breakdown ({journey.money.targetCurrency})
						</h2>
						<button
							type="button"
							aria-expanded={showAddCost}
							onclick={() => (showAddCost = !showAddCost)}
							class="inline-flex items-center gap-1 rounded-full bg-accent px-2.5 py-1 text-xs font-semibold text-accent-foreground hover:bg-accent/80"
						>
							<Plus size={12} strokeWidth={2.25} />
							Add cost
						</button>
					</div>

					{#if showAddCost}
						<form
							onsubmit={handleAddCost}
							class="mt-3 space-y-3 rounded-xl bg-background p-4 text-xs"
						>
							<div class="grid grid-cols-1 gap-3 sm:grid-cols-3">
								<div class="sm:col-span-2">
									<label for="cost-label" class="block font-semibold text-foreground">
										Cost item
									</label>
									<input
										id="cost-label"
										type="text"
										required
										placeholder="e.g. Visa biometrics or courier fee"
										bind:value={newCostLabel}
										class="mt-1 w-full rounded-xl border border-input bg-card px-3 py-1.5 text-xs text-foreground"
									/>
								</div>
								<div>
									<label for="cost-amt" class="block font-semibold text-foreground">
										Amount ({activeCurrency})
									</label>
									<input
										id="cost-amt"
										type="number"
										step="any"
										min="0"
										required
										bind:value={newCostAmount}
										class="tabular mt-1 w-full rounded-xl border border-input bg-card px-3 py-1.5 text-xs text-foreground"
									/>
								</div>
							</div>
							<div class="flex flex-wrap items-center justify-between gap-2">
								<label class="inline-flex items-center gap-2 text-xs text-muted-foreground">
									<input type="checkbox" bind:checked={newCostRequired} />
									Core / Mandatory cost
								</label>
								<div class="flex items-center gap-2">
									<Button type="submit" size="sm">Save</Button>
									<Button variant="ghost" size="sm" onclick={() => (showAddCost = false)}>
										Cancel
									</Button>
								</div>
							</div>
						</form>
					{/if}

					<div class="mt-3 divide-y divide-border">
						{#each journey.referenceCosts as cost, idx (`${cost.label}-${idx}`)}
							<div class="flex items-start justify-between gap-3 py-3 text-xs">
								<div class="min-w-0 flex-1">
									<p class="font-semibold text-foreground">{cost.label}</p>
									<span class="text-xs text-muted-foreground">
										{cost.required ? 'Core / Mandatory' : 'Buffer / Optional'}
									</span>
								</div>
								<div class="flex items-start gap-2">
									<div class="tabular text-right">
										<p class="font-semibold text-foreground">
											{formatCurrency(cost.amountTarget, journey.money.targetCurrency)}
										</p>
										<p class="text-xs text-muted-foreground">
											{formatCurrency(
												cost.amountTarget * Math.max(0, journey.money.fxHomePerTarget),
												journey.money.homeCurrency
											)}
										</p>
									</div>
									<button
										type="button"
										onclick={() => workspace.removeReferenceCost(idx)}
										aria-label="Remove {cost.label}"
										class="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-muted-foreground hover:bg-secondary hover:text-danger"
									>
										<Trash2 size={13} strokeWidth={2} />
									</button>
								</div>
							</div>
						{/each}
					</div>
				</Card>

				<div
					class="flex items-start gap-2.5 rounded-2xl border border-border bg-card p-4 text-xs text-muted-foreground"
				>
					<Info size={16} strokeWidth={2} class="mt-0.5 shrink-0 text-primary" />
					<p class="text-pretty leading-relaxed">{template.money.complianceNote}</p>
				</div>
			</div>
		</section>
	</div>
{/if}

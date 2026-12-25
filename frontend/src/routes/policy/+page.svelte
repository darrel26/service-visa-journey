<script lang="ts">
	import { workspace } from '#lib/state/workspace.svelte.ts';
	import { formatShortDate } from '#lib/templates/format.ts';
	import type { SourceMonitorStatus } from '#lib/templates/types.ts';
	import PageHeader from '#lib/components/PageHeader.svelte';
	import HowThisWorks from '#lib/components/HowThisWorks.svelte';
	import StatusBadge from '#lib/components/StatusBadge.svelte';
	import NoActiveJourney from '#lib/components/NoActiveJourney.svelte';
	import Button from '#lib/components/ui/button/Button.svelte';
	import Card from '#lib/components/ui/card/Card.svelte';
	import {
		AlertTriangle,
		Bell,
		CheckCircle2,
		ExternalLink,
		Plus,
		RefreshCw,
		Trash2
	} from '@lucide/svelte';

	let checking = $state(false);
	let statusNotice = $state('');
	let showAddSource = $state(false);
	let newTitle = $state('');
	let newUrl = $state('');
	let newSummary = $state('');

	const journey = $derived(workspace.activeJourney);
	const template = $derived(workspace.activeTemplate);
	const sprintDates = $derived(workspace.sprintDates);

	async function checkAllowlistedLive() {
		if (!journey || journey.monitorPages.length === 0) return;
		checking = true;
		statusNotice = 'Checking allowlisted official sources…';
		try {
			const res = await fetch('/api/policy-check', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({
					sources: journey.monitorPages.map((p) => ({
						id: p.id,
						url: p.url,
						previousHash: p.contentHash
					}))
				})
			});

			if (!res.ok) {
				statusNotice = 'Server check unavailable. Open each official URL and mark manually reviewed.';
				return;
			}

			const data = (await res.json()) as {
				results?: Array<{
					id: string;
					ok: boolean;
					hash?: string;
					changed?: boolean;
					error?: string;
				}>;
			};

			if (Array.isArray(data.results)) {
				workspace.applyLivePolicyCheckResults(data.results);
				const okCount = data.results.filter((r) => r.ok).length;
				const errCount = data.results.length - okCount;
				statusNotice =
					errCount === 0
						? `Verified ${okCount} official source${okCount === 1 ? '' : 's'} live.`
						: `Verified ${okCount} live; ${errCount} require manual review (non-allowlisted or unreachable).`;
			}
		} catch {
			statusNotice = 'Could not reach server check endpoint. Open official links to review manually.';
		} finally {
			checking = false;
		}
	}

	function handleAddSource(e: SubmitEvent) {
		e.preventDefault();
		if (!newTitle.trim() || !newUrl.trim()) return;
		workspace.addOfficialSource({
			title: newTitle,
			url: newUrl,
			summary: newSummary
		});
		newTitle = '';
		newUrl = '';
		newSummary = '';
		showAddSource = false;
	}

	function sourceBadgeMeta(status: SourceMonitorStatus) {
		switch (status) {
			case 'verified_live':
			case 'no_changes':
				return { label: 'Verified Live', cls: 'border-ok-border bg-ok-tint text-ok' };
			case 'reviewed_manually':
				return { label: 'Manually Reviewed', cls: 'border-ok-border bg-ok-tint text-ok' };
			case 'changed':
				return { label: 'Content Changed', cls: 'border-warn-border bg-warn-tint text-warn' };
			case 'error':
				return { label: 'Review Manually', cls: 'border-danger-border bg-danger-tint text-danger' };
			default:
				return { label: 'Needs Review', cls: 'border-warn-border bg-warn-tint text-warn' };
		}
	}

	const activeOffsetsLabel = $derived.by(() => {
		if (!journey) return '';
		const active: string[] = [];
		if (journey.notifications.remind7d) active.push('7d');
		if (journey.notifications.remind3d) active.push('3d');
		if (journey.notifications.remind1d) active.push('1d');
		return active.length > 0 ? active.join(' · ') : 'Alerts paused';
	});

	const scheduledAlerts = $derived.by(() => {
		if (!journey || !template) return [];
		const rows: { event: string; localLabel: string; agencyLabel: string; offsets: string }[] = [];

		for (const ms of journey.milestones.slice(0, 3)) {
			rows.push({
				event: ms.label,
				localLabel: `${formatShortDate(ms.dateIso)}${ms.timeNote ? ` · ${ms.timeNote}` : ''}`,
				agencyLabel: journey.clock.agencyTzLabel,
				offsets: activeOffsetsLabel
			});
		}

		rows.push({
			event: template.keyEventLabel,
			localLabel: journey.notifications.keyEventDateIso
				? `${formatShortDate(journey.notifications.keyEventDateIso)} · ${journey.clock.localTzLabel}`
				: 'Not scheduled',
			agencyLabel: journey.clock.localTzLabel,
			offsets: activeOffsetsLabel
		});

		if (workspace.isSprintActive && sprintDates) {
			rows.push({
				event: `Sprint Hard Cutoff (Day ${sprintDates.sprintDays})`,
				localLabel: sprintDates.localCutoffLabel,
				agencyLabel: sprintDates.agencyCutoffLabel,
				offsets: activeOffsetsLabel
			});
		}

		return rows;
	});
</script>

<svelte:head>
	<title>Official Sources — {journey ? journey.title : 'Mobility Prep'}</title>
</svelte:head>

{#if !journey || !template}
	<NoActiveJourney />
{:else}
	<div class="space-y-6">
		<PageHeader
			title="Official Sources & Deadline Alerts"
			subtitle="Keep official government and scholarship pages in one place ({journey.clock.tzNote}). Check for policy changes before every major step."
		>
			{#snippet actions()}
				<Button
					variant="outline"
					size="sm"
					aria-expanded={showAddSource}
					onclick={() => (showAddSource = !showAddSource)}
				>
					<Plus size={14} strokeWidth={2.25} />
					Add source URL
				</Button>
				<Button
					size="sm"
					disabled={checking || journey.monitorPages.length === 0}
					onclick={checkAllowlistedLive}
				>
					<RefreshCw size={14} strokeWidth={2} class={checking ? 'animate-spin' : ''} />
					{checking ? 'Checking live…' : 'Check official pages'}
				</Button>
			{/snippet}
		</PageHeader>

		<HowThisWorks
			pageKey="policy"
			tourId="policy"
			whenToUse="Check official portals before paying fees, booking exams, or submitting your final application."
			steps={[
				{
					title: 'Run a live check',
					detail: 'Click Check official pages to hash allowlisted government URLs and detect if requirements changed.'
				},
				{
					title: 'Acknowledge changes explicitly',
					detail: 'Pages marked Content Changed stay highlighted until you open them and click Mark reviewed.'
				},
				{
					title: 'Verify assumed rules',
					detail: 'The ledger below separates Verified Official rules from UNVERIFIED or ASSUMED notes.'
				}
			]}
		/>

		{#if statusNotice}
			<p
				role="status"
				aria-live="polite"
				class="rounded-2xl border border-border bg-card px-4 py-3 text-xs font-semibold text-foreground"
			>
				{statusNotice}
			</p>
		{/if}

		<!-- Add Official Source Form -->
		{#if showAddSource}
			<Card>
				<form onsubmit={handleAddSource} class="space-y-4">
					<h2 class="text-sm font-bold text-foreground">Add official source page</h2>
					<div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
						<div>
							<label for="src-title" class="block text-xs font-semibold text-foreground">
								Page title
							</label>
							<input
								id="src-title"
								type="text"
								required
								placeholder="e.g. DAAD Scholarship Portal"
								bind:value={newTitle}
								class="mt-1.5 w-full rounded-xl border border-input bg-background px-3.5 py-2 text-sm text-foreground"
							/>
						</div>
						<div>
							<label for="src-url" class="block text-xs font-semibold text-foreground">
								Official HTTPS URL
							</label>
							<input
								id="src-url"
								type="url"
								required
								placeholder="https://..."
								bind:value={newUrl}
								class="mt-1.5 w-full rounded-xl border border-input bg-background px-3.5 py-2 text-sm text-foreground"
							/>
						</div>
					</div>
					<div>
						<label for="src-summary" class="block text-xs font-semibold text-foreground">
							What to verify on this page
						</label>
						<input
							id="src-summary"
							type="text"
							placeholder="e.g. Deadlines, fees, required language test scores"
							bind:value={newSummary}
							class="mt-1.5 w-full rounded-xl border border-input bg-background px-3.5 py-2 text-sm text-foreground"
						/>
					</div>
					<div class="flex items-center gap-2">
						<Button type="submit" size="sm">Save source</Button>
						<Button variant="ghost" size="sm" onclick={() => (showAddSource = false)}>Cancel</Button>
					</div>
				</form>
			</Card>
		{/if}

		<!-- Monitored Official Pages -->
		<Card padded={false} data-tour="policy-sources" class="overflow-hidden">
			<div class="border-b border-border bg-background/70 px-5 py-3.5">
				<h2 class="text-sm font-bold text-foreground">
					Official Reference Pages ({journey.monitorPages.length})
				</h2>
			</div>
			{#if journey.monitorPages.length === 0}
				<div class="p-8 text-center text-xs text-muted-foreground">
					No official source URLs added yet. Click <strong>Add source URL</strong> above to bookmark
					your agency or institution pages.
				</div>
			{:else}
				<div class="divide-y divide-border">
					{#each journey.monitorPages as source (source.id)}
						<div
							class="flex flex-wrap items-start justify-between gap-4 px-5 py-4 {source.status ===
							'changed'
								? 'bg-warn-tint/50'
								: ''}"
						>
							<div class="min-w-0 flex-1">
								<div class="flex flex-wrap items-center gap-2">
									<a
										href={source.url}
										target="_blank"
										rel="noopener noreferrer"
										class="inline-flex items-center gap-1 text-sm font-bold text-primary hover:underline"
									>
										{source.title}
										<ExternalLink size={13} strokeWidth={2} />
									</a>
									<span
										class="inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold {sourceBadgeMeta(
											source.status
										).cls}"
									>
										{#if source.status === 'verified_live' || source.status === 'reviewed_manually' || source.status === 'no_changes'}
											<CheckCircle2 size={12} strokeWidth={2} />
										{:else}
											<AlertTriangle size={12} strokeWidth={2} />
										{/if}
										{sourceBadgeMeta(source.status).label}
									</span>
								</div>
								<p class="mt-1 text-pretty text-xs text-muted-foreground">{source.summary}</p>
								{#if source.contentHash.startsWith('sha256:')}
									<p class="mt-1 break-all font-mono text-[11px] text-muted-foreground">{source.contentHash}</p>
								{/if}
							</div>
							<div class="flex flex-col items-end gap-2">
								<span class="tabular shrink-0 font-mono text-xs text-muted-foreground">
									{source.lastCheckedLabel}
								</span>
								<div class="flex items-center gap-2">
									<Button
										variant="outline"
										size="sm"
										onclick={() => workspace.markSourceReviewed(source.id)}
									>
										Mark reviewed
									</Button>
									<button
										type="button"
										onclick={() => workspace.removeOfficialSource(source.id)}
										aria-label="Remove {source.title}"
										class="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-muted-foreground hover:bg-secondary hover:text-danger"
									>
										<Trash2 size={13} strokeWidth={2} />
									</button>
								</div>
							</div>
						</div>
					{/each}
				</div>
			{/if}
		</Card>

		<!-- Rule Verification Matrix -->
		<Card padded={false} data-tour="policy-ledger" class="overflow-hidden">
			<div class="border-b border-border bg-background/70 px-5 py-3.5">
				<h2 class="text-sm font-bold text-foreground">
					Rule Verification Ledger (Official vs. Unverified / Assumed)
				</h2>
			</div>
			<div class="divide-y divide-border">
				{#each template.ruleVerifications as rv (rv.id)}
					<div class="flex flex-wrap items-start justify-between gap-3 px-5 py-3.5">
						<div class="min-w-0 flex-1">
							<p class="text-xs font-bold text-foreground">{rv.rule}</p>
							<p class="mt-0.5 text-pretty text-xs text-muted-foreground">{rv.detail}</p>
						</div>
						<div class="flex items-center gap-2">
							<StatusBadge kind="verification" value={rv.status} />
							{#if rv.sourceUrl}
								<a
									href={rv.sourceUrl}
									target="_blank"
									rel="noopener noreferrer"
									class="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
								>
									Source
									<ExternalLink size={12} strokeWidth={2} />
								</a>
							{/if}
						</div>
					</div>
				{/each}
			</div>
		</Card>

		<!-- Alert Schedule & Preferences -->
		<section class="grid grid-cols-1 gap-5 lg:grid-cols-2">
			<Card>
				<div class="flex items-center gap-2">
					<Bell size={16} strokeWidth={2} class="text-primary" />
					<h2 class="text-sm font-bold text-foreground">
						Deadline Reminder Schedule ({journey.clock.localTzLabel})
					</h2>
				</div>
				<div class="mt-3 divide-y divide-border">
					{#each scheduledAlerts as row}
						<div class="flex items-start justify-between gap-3 py-3 text-xs">
							<div>
								<p class="font-semibold text-foreground">{row.event}</p>
								<p class="tabular text-muted-foreground">{row.localLabel}</p>
							</div>
							<div class="text-right">
								<span class="font-mono text-xs text-muted-foreground">{row.agencyLabel}</span>
								<p class="font-mono text-xs font-semibold text-primary">{row.offsets}</p>
							</div>
						</div>
					{/each}
				</div>
			</Card>

			<Card class="space-y-4">
				<div>
					<h2 class="text-sm font-bold text-foreground">Notification Preferences</h2>
					<p class="mt-0.5 text-xs text-muted-foreground">
						Saved locally in your browser. Automated outbound email delivery is not connected yet.
					</p>
				</div>
				<div>
					<label for="alert-email" class="block text-xs font-semibold text-foreground">
						Reminder email (saved for future sync)
					</label>
					<input
						id="alert-email"
						type="email"
						placeholder="you@example.com"
						bind:value={journey.notifications.email}
						class="mt-1.5 w-full rounded-xl border border-input bg-background px-3.5 py-2 text-sm text-foreground"
					/>
				</div>
				<div>
					<label for="key-event-date" class="block text-xs font-semibold text-foreground">
						{template.keyEventLabel}
					</label>
					<input
						id="key-event-date"
						type="date"
						bind:value={journey.notifications.keyEventDateIso}
						class="tabular mt-1.5 w-full rounded-xl border border-input bg-background px-3.5 py-2 text-sm text-foreground"
					/>
				</div>
				<div class="flex flex-wrap gap-4 pt-1 text-xs font-medium text-foreground">
					<label class="inline-flex items-center gap-2">
						<input type="checkbox" bind:checked={journey.notifications.remind7d} />
						7-day alert
					</label>
					<label class="inline-flex items-center gap-2">
						<input type="checkbox" bind:checked={journey.notifications.remind3d} />
						3-day alert
					</label>
					<label class="inline-flex items-center gap-2">
						<input type="checkbox" bind:checked={journey.notifications.remind1d} />
						1-day alert
					</label>
				</div>
			</Card>
		</section>
	</div>
{/if}

<script lang="ts">
	import { workspace } from '#lib/state/workspace.svelte.ts';
	import PageHeader from '#lib/components/PageHeader.svelte';
	import HowThisWorks from '#lib/components/HowThisWorks.svelte';
	import NoActiveJourney from '#lib/components/NoActiveJourney.svelte';
	import Button from '#lib/components/ui/button/Button.svelte';
	import Card from '#lib/components/ui/card/Card.svelte';
	import {
		AlertTriangle,
		CheckCircle2,
		Lock,
		Plus,
		RotateCcw,
		SlidersHorizontal,
		Trash2
	} from '@lucide/svelte';

	const journey = $derived(workspace.activeJourney);
	const template = $derived(workspace.activeTemplate);

	// Strictly ephemeral client-side state: NEVER written to localStorage or sent to any server.
	let records = $state<Record<string, Record<string, string>>>({});
	let lastJourneyId = $state<string | null>(null);
	let showCustomize = $state(false);
	let newDocLabel = $state('');
	let newFieldLabel = $state('');
	let newFieldPlaceholder = $state('');

	function buildEmptyMatrix(): Record<string, Record<string, string>> {
		if (!journey) return {};
		const matrix: Record<string, Record<string, string>> = {};
		for (const doc of journey.idCheck.documents) {
			matrix[doc.id] = {};
			for (const field of journey.idCheck.fields) {
				matrix[doc.id][field.key] = '';
			}
		}
		return matrix;
	}

	// Immediately wipe all ephemeral PII inputs whenever the active journey changes
	$effect(() => {
		const currentId = journey?.id ?? null;
		if (currentId !== lastJourneyId) {
			lastJourneyId = currentId;
			records = buildEmptyMatrix();
		}
	});

	function getVal(docId: string, fieldKey: string): string {
		return records[docId]?.[fieldKey] ?? '';
	}

	function setVal(docId: string, fieldKey: string, val: string) {
		if (!records[docId]) {
			records[docId] = {};
		}
		records[docId][fieldKey] = val;
	}

	function diagnoseField(fieldKey: string) {
		if (!journey) {
			return { state: 'idle' as const, message: '' };
		}
		const sources = journey.idCheck.documents.map((doc) => ({
			name: doc.label,
			val: getVal(doc.id, fieldKey)
		}));
		const filled = sources.filter((s) => s.val.length > 0);
		if (filled.length < 2) {
			return { state: 'idle' as const, message: 'Enter at least 2 documents to compare' };
		}
		const baseline = filled[0].val;
		const exactAllMatch = filled.every((s) => s.val === baseline);
		if (exactAllMatch) {
			return {
				state: 'match' as const,
				message: `Exact character match across ${filled.length} documents`
			};
		}
		const trimmedLower = filled.every(
			(s) => s.val.trim().toLowerCase() === baseline.trim().toLowerCase()
		);
		if (trimmedLower) {
			return {
				state: 'mismatch' as const,
				message: 'Case or leading/trailing whitespace discrepancy detected'
			};
		}
		return {
			state: 'mismatch' as const,
			message: `Mismatch detected across ${filled.map((f) => f.name).join(', ')}`
		};
	}

	const fieldResults = $derived(
		journey ? journey.idCheck.fields.map((f) => ({ ...f, result: diagnoseField(f.key) })) : []
	);

	const anyMismatch = $derived(fieldResults.some((f) => f.result.state === 'mismatch'));
	const allCoreMatched = $derived(
		fieldResults.length > 0 && fieldResults.every((f) => f.result.state === 'match')
	);

	function clearMemory() {
		records = buildEmptyMatrix();
	}

	function handleAddDoc(e: SubmitEvent) {
		e.preventDefault();
		if (!newDocLabel.trim()) return;
		workspace.addIdCheckDocument(newDocLabel);
		newDocLabel = '';
	}

	function handleAddField(e: SubmitEvent) {
		e.preventDefault();
		if (!newFieldLabel.trim()) return;
		workspace.addIdCheckField(newFieldLabel, newFieldPlaceholder);
		newFieldLabel = '';
		newFieldPlaceholder = '';
	}
</script>

<svelte:head>
	<title>Zero-PII ID Check — {journey ? journey.title : 'Mobility Prep'}</title>
</svelte:head>

{#if !journey || !template}
	<NoActiveJourney />
{:else}
	<div class="space-y-6">
		<PageHeader title="Identity Consistency Checker" subtitle={journey.idCheck.subtitle}>
			{#snippet actions()}
				<Button
					variant="outline"
					size="sm"
					aria-expanded={showCustomize}
					onclick={() => (showCustomize = !showCustomize)}
				>
					<SlidersHorizontal size={14} strokeWidth={2} />
					Customize fields
				</Button>
				<Button variant="outline" size="sm" onclick={clearMemory}>
					<RotateCcw size={14} strokeWidth={2} />
					Clear inputs
				</Button>
				<Button
					size="sm"
					disabled={!allCoreMatched}
					onclick={() => workspace.recordIdMatchVerified(true)}
				>
					<CheckCircle2 size={14} strokeWidth={2} />
					Save verified_match
				</Button>
			{/snippet}
		</PageHeader>

		<HowThisWorks
			pageKey="id-check"
			tourId="id-check"
			whenToUse="Run this once before you lodge your visa or scholarship form to catch spelling, spacing, or date mismatches."
			steps={[
				{
					title: 'Type details from each record',
					detail: 'Copy your exact name, birth date, and passport number as printed on Passport, KTP, Akta Kelahiran, and Ijazah.'
				},
				{
					title: 'Spot character mismatches',
					detail: 'Even a single extra space or middle-name difference is flagged immediately in red.'
				},
				{
					title: 'Save only the match stamp',
					detail: 'Your raw personal details stay in browser memory only and are wiped when you leave — only verified_match is saved.'
				}
			]}
		/>

		{#if !allCoreMatched && !anyMismatch}
			<p class="text-xs text-muted-foreground">
				Match at least 2 documents on every field row to unlock saving
				<code class="font-mono font-semibold text-foreground">verified_match</code>.
			</p>
		{/if}

		<!-- Customize Documents & Fields Drawer -->
		{#if showCustomize}
			<Card class="grid grid-cols-1 gap-5 md:grid-cols-2">
				<div class="space-y-3">
					<h2 class="text-sm font-bold text-foreground">
						Document Columns ({journey.idCheck.documents.length})
					</h2>
					<div class="flex flex-wrap gap-2">
						{#each journey.idCheck.documents as doc (doc.id)}
							<span
								class="inline-flex items-center gap-1.5 rounded-full border border-border bg-background px-3 py-1 text-xs font-medium text-foreground"
							>
								{doc.label}
								{#if journey.idCheck.documents.length > 2}
									<button
										type="button"
										onclick={() => workspace.removeIdCheckDocument(doc.id)}
										aria-label="Remove {doc.label} column"
										class="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-muted-foreground hover:bg-secondary hover:text-danger"
									>
										<Trash2 size={12} strokeWidth={2} />
									</button>
								{/if}
							</span>
						{/each}
					</div>
					<form onsubmit={handleAddDoc} class="flex gap-2">
						<input
							type="text"
							aria-label="New document column name"
							placeholder="e.g. LoA / Visa Form"
							bind:value={newDocLabel}
							class="min-w-0 flex-1 rounded-xl border border-input bg-background px-3 py-1.5 text-xs text-foreground"
						/>
						<Button type="submit" size="sm">
							<Plus size={13} strokeWidth={2.25} />
							Add
						</Button>
					</form>
				</div>

				<div class="space-y-3">
					<h2 class="text-sm font-bold text-foreground">
						Compared Fields ({journey.idCheck.fields.length})
					</h2>
					<div class="flex flex-wrap gap-2">
						{#each journey.idCheck.fields as f (f.key)}
							<span
								class="inline-flex items-center gap-1.5 rounded-full border border-border bg-background px-3 py-1 text-xs font-medium text-foreground"
							>
								{f.label}
								{#if journey.idCheck.fields.length > 1}
									<button
										type="button"
										onclick={() => workspace.removeIdCheckField(f.key)}
										aria-label="Remove {f.label} field"
										class="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-muted-foreground hover:bg-secondary hover:text-danger"
									>
										<Trash2 size={12} strokeWidth={2} />
									</button>
								{/if}
							</span>
						{/each}
					</div>
					<form onsubmit={handleAddField} class="flex flex-wrap gap-2">
						<input
							type="text"
							aria-label="New comparison field label"
							placeholder="Field name (e.g. Student ID)"
							bind:value={newFieldLabel}
							class="min-w-0 flex-1 rounded-xl border border-input bg-background px-3 py-1.5 text-xs text-foreground"
						/>
						<input
							type="text"
							aria-label="New comparison field placeholder"
							placeholder="Example format"
							bind:value={newFieldPlaceholder}
							class="min-w-0 flex-1 rounded-xl border border-input bg-background px-3 py-1.5 text-xs text-foreground"
						/>
						<Button type="submit" size="sm">
							<Plus size={13} strokeWidth={2.25} />
							Add
						</Button>
					</form>
				</div>
			</Card>
		{/if}

		<!-- Zero-PII Privacy Guarantee Banner -->
		<div
			data-tour="id-privacy"
			class="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-ok-border bg-ok-tint px-4 py-3.5 text-xs text-ok-ink"
		>
			<div class="flex items-center gap-2.5">
				<Lock size={15} strokeWidth={2} class="shrink-0 text-ok" />
				<span>
					<strong>Zero-PII Guarantee:</strong> Values typed below stay strictly in browser memory
					and are cleared when you close this tab or switch journeys. Only the boolean
					<code class="font-mono font-semibold">verified_match</code> timestamp is saved.
				</span>
			</div>
			{#if journey.idVerification.verifiedMatch && journey.idVerification.verifiedAtLabel}
				<span
					class="shrink-0 rounded-full bg-card px-2.5 py-0.5 font-mono text-xs font-semibold text-ok"
				>
					Matched · {journey.idVerification.verifiedAtLabel}
				</span>
			{/if}
		</div>

		{#if anyMismatch}
			<div
				role="alert"
				class="flex items-center gap-2.5 rounded-2xl border border-danger-border bg-danger-tint px-4 py-3 text-xs font-semibold text-danger-ink"
			>
				<AlertTriangle size={16} strokeWidth={2} class="shrink-0 text-danger" />
				<span>
					One or more fields do not match character-for-character. Resolve discrepancies before
					submitting.
				</span>
			</div>
		{:else if allCoreMatched}
			<div
				class="flex items-center gap-2.5 rounded-2xl border border-ok-border bg-ok-tint px-4 py-3 text-xs font-semibold text-ok-ink"
			>
				<CheckCircle2 size={16} strokeWidth={2} class="shrink-0 text-ok" />
				<span>All fields match identically across your entered documents.</span>
			</div>
		{/if}

		<!-- Mobile Stacked Per-Field Cards (< md) -->
		<section class="space-y-4 md:hidden" aria-label="Identity comparison fields">
			{#each fieldResults as row (row.key)}
				<Card class="space-y-3">
					<div class="flex items-start justify-between gap-2">
						<h2 class="text-sm font-bold text-foreground">{row.label}</h2>
						{#if row.result.state === 'match'}
							<span class="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-ok">
								<CheckCircle2 size={13} strokeWidth={2} />
								Match
							</span>
						{:else if row.result.state === 'mismatch'}
							<span
								class="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-danger"
							>
								<AlertTriangle size={13} strokeWidth={2} />
								Mismatch
							</span>
						{:else}
							<span class="shrink-0 text-xs text-muted-foreground">Idle</span>
						{/if}
					</div>

					<div class="space-y-2.5">
						{#each journey.idCheck.documents as doc (doc.id)}
							<div>
								<label
									for="mobile-{row.key}-{doc.id}"
									class="block text-xs font-semibold text-foreground"
								>
									{doc.label}
								</label>
								<input
									id="mobile-{row.key}-{doc.id}"
									type="text"
									autocomplete="off"
									spellcheck="false"
									placeholder={row.placeholder}
									value={getVal(doc.id, row.key)}
									oninput={(e) =>
										setVal(doc.id, row.key, (e.currentTarget as HTMLInputElement).value)}
									class="mt-1 w-full rounded-xl border border-input bg-background px-3 py-2 font-mono text-xs text-foreground focus:border-primary"
								/>
							</div>
						{/each}
					</div>

					<p class="text-xs text-muted-foreground">{row.result.message}</p>
				</Card>
			{/each}
		</section>

		<!-- Desktop Comparison Table (md+) -->
		<Card padded={false} data-tour="id-matrix" class="hidden overflow-x-auto md:block">
			<table class="w-full min-w-[680px] border-collapse text-left text-xs">
				<thead>
					<tr class="border-b border-border bg-background/70 text-xs font-semibold text-muted-foreground">
						<th scope="col" class="sticky left-0 z-10 bg-background/95 px-4 py-3.5">Field</th>
						{#each journey.idCheck.documents as doc (doc.id)}
							<th scope="col" class="px-3 py-3.5">{doc.label}</th>
						{/each}
						<th scope="col" class="px-4 py-3.5">Status</th>
					</tr>
				</thead>
				<tbody class="divide-y divide-border">
					{#each fieldResults as row (row.key)}
						<tr class="align-top">
							<th
								scope="row"
								class="sticky left-0 z-10 bg-card px-4 py-3.5 font-semibold text-foreground"
							>
								{row.label}
							</th>
							{#each journey.idCheck.documents as doc (doc.id)}
								<td class="px-3 py-2.5">
									<input
										type="text"
										autocomplete="off"
										spellcheck="false"
										aria-label="{row.label} — {doc.label}"
										placeholder={row.placeholder}
										value={getVal(doc.id, row.key)}
										oninput={(e) =>
											setVal(doc.id, row.key, (e.currentTarget as HTMLInputElement).value)}
										class="w-full rounded-xl border border-input bg-background px-3 py-2 font-mono text-xs text-foreground focus:border-primary"
									/>
								</td>
							{/each}
							<td class="px-4 py-3.5">
								{#if row.result.state === 'match'}
									<span class="inline-flex items-center gap-1 font-semibold text-ok">
										<CheckCircle2 size={13} strokeWidth={2} />
										Match
									</span>
								{:else if row.result.state === 'mismatch'}
									<span class="inline-flex items-center gap-1 font-semibold text-danger">
										<AlertTriangle size={13} strokeWidth={2} />
										Mismatch
									</span>
								{:else}
									<span class="text-muted-foreground">Idle</span>
								{/if}
								<p class="mt-0.5 text-xs text-muted-foreground">{row.result.message}</p>
							</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</Card>
	</div>
{/if}

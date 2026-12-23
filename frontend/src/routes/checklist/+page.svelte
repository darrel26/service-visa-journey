<script lang="ts">
	import { workspace } from '#lib/state/workspace.svelte.ts';
	import { computeGateDueLabel } from '#lib/templates/format.ts';
	import type { ItemStatus, TranslationStatus, VerificationStatus } from '#lib/templates/types.ts';
	import PageHeader from '#lib/components/PageHeader.svelte';
	import HowThisWorks from '#lib/components/HowThisWorks.svelte';
	import StatusBadge from '#lib/components/StatusBadge.svelte';
	import NoActiveJourney from '#lib/components/NoActiveJourney.svelte';
	import Button from '#lib/components/ui/button/Button.svelte';
	import Card from '#lib/components/ui/card/Card.svelte';
	import Progress from '#lib/components/ui/progress/Progress.svelte';
	import {
		BookOpen,
		Check,
		ChevronDown,
		ChevronRight,
		ExternalLink,
		Minus,
		Plus,
		Trash2
	} from '@lucide/svelte';

	let filterGate = $state<string>('all');
	let filterTranslation = $state<'all' | TranslationStatus>('all');
	let expandedId = $state<string | null>(null);
	let showGuide = $state(false);
	let showAddForm = $state(false);

	let newTitle = $state('');
	let newGate = $state<string>('gate_1');
	let newTranslation = $state<TranslationStatus>('not_needed');
	let newSourceUrl = $state('');
	let newNotes = $state('');

	const journey = $derived(workspace.activeJourney);
	const template = $derived(workspace.activeTemplate);

	$effect(() => {
		const id = journey?.id;
		if (id && template) {
			filterGate = 'all';
			filterTranslation = 'all';
			expandedId = null;
			newGate = template.gates[0]?.id ?? 'gate_1';
			newTranslation = template.translationGuide.showTranslationFilters ? 'required' : 'not_needed';
		}
	});

	const itemNumberMap = $derived.by(() => {
		const map = new Map<string, string>();
		if (!journey) return map;
		journey.checklist.forEach((item, idx) => {
			map.set(item.id, String(idx + 1).padStart(2, '0'));
		});
		return map;
	});

	const filteredGroups = $derived.by(() => {
		if (!journey || !template) return [];
		return template.gates
			.filter((g) => filterGate === 'all' || g.id === filterGate)
			.map((gate) => ({
				...gate,
				items: journey.checklist.filter(
					(item) =>
						item.gate === gate.id &&
						(filterTranslation === 'all' || item.translationStatus === filterTranslation)
				)
			}))
			.filter((g) => g.items.length > 0);
	});

	function handleAdd(e: SubmitEvent) {
		e.preventDefault();
		if (!newTitle.trim()) return;
		workspace.addCustomItem({
			title: newTitle,
			gate: newGate,
			translationStatus: newTranslation,
			sourceUrl: newSourceUrl.trim() || undefined,
			notes: newNotes
		});
		newTitle = '';
		newSourceUrl = '';
		newNotes = '';
		showAddForm = false;
	}

	function resetFilters() {
		filterGate = 'all';
		filterTranslation = 'all';
	}
</script>

<svelte:head>
	<title>Checklist — {journey ? journey.title : 'Mobility Prep'}</title>
</svelte:head>

{#if !journey || !template}
	<NoActiveJourney />
{:else}
	<div class="space-y-6">
		<PageHeader
			title={template.translationGuide.showTranslationFilters
				? 'Document & Translation Checklist'
				: 'Application & Document Checklist'}
			subtitle="{workspace.doneCount} of {journey.checklist.length} items ready ({workspace.readinessPercent}%). Track status, sworn translations, and official rules without uploading sensitive files."
		>
			{#snippet actions()}
				<Button
					variant="outline"
					size="sm"
					aria-expanded={showGuide}
					onclick={() => (showGuide = !showGuide)}
				>
					<BookOpen size={15} strokeWidth={2} class="text-primary" />
					{showGuide ? 'Hide rules' : 'Document & translation rules'}
				</Button>
				<Button
					size="sm"
					aria-expanded={showAddForm}
					onclick={() => (showAddForm = !showAddForm)}
				>
					<Plus size={15} strokeWidth={2.25} />
					Add task
				</Button>
			{/snippet}
		</PageHeader>

		<HowThisWorks
			pageKey="checklist"
			tourId="checklist"
			whenToUse="Use this page whenever you gather documents, book tests, or send files to a sworn translator."
			steps={[
				{
					title: 'Work gate by gate',
					detail: 'Tasks are grouped by urgency (Gate 1 first). Filter by gate or translation status to stay focused.'
				},
				{
					title: 'Click a row for details',
					detail: 'Expand any item to see sworn translation rules, official source links, and your personal notes.'
				},
				{
					title: 'Add custom requirements',
					detail: 'Use Add task to include university-specific forms, extra transcripts, or employer letters.'
				}
			]}
		/>

		<!-- Overall Readiness Strip -->
		<Card padded={false} class="px-5 py-4 sm:px-6">
			<div class="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold">
				<span class="text-foreground">Overall document readiness</span>
				<span class="tabular font-mono text-primary">
					{workspace.doneCount}/{journey.checklist.length} done ({workspace.readinessPercent}%)
				</span>
			</div>
			<Progress
				value={workspace.readinessPercent}
				label="Overall checklist readiness"
				tone={workspace.readinessPercent === 100 ? 'ok' : 'primary'}
				class="mt-2.5"
			/>
		</Card>

		<!-- Compliance Guide Drawer -->
		{#if showGuide}
			<section class="rounded-2xl border border-brand-border bg-accent/65 p-5">
				<div class="flex flex-wrap items-center justify-between gap-2">
					<h2 class="text-sm font-bold text-foreground">{template.translationGuide.title}</h2>
					{#if template.translationGuide.sourceUrl}
						<a
							href={template.translationGuide.sourceUrl}
							target="_blank"
							rel="noopener noreferrer"
							class="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
						>
							Official source
							<ExternalLink size={12} strokeWidth={2} />
						</a>
					{/if}
				</div>
				<ul class="mt-3 list-disc space-y-1.5 pl-5 text-xs leading-relaxed text-muted-foreground">
					{#each template.translationGuide.rules as rule}
						<li>{rule}</li>
					{/each}
				</ul>
			</section>
		{/if}

		<!-- Add Custom Item Form -->
		{#if showAddForm}
			<Card>
				<form onsubmit={handleAdd} class="space-y-4">
					<h2 class="text-sm font-bold text-foreground">Add custom checklist item</h2>
					<div class="grid grid-cols-1 gap-4 sm:grid-cols-3">
						<div class="sm:col-span-2">
							<label for="item-title" class="block text-xs font-semibold text-foreground">
								Item title
							</label>
							<input
								id="item-title"
								type="text"
								required
								placeholder="e.g. Employer reference letter or extra transcript"
								bind:value={newTitle}
								class="mt-1.5 w-full rounded-xl border border-input bg-background px-3.5 py-2 text-sm text-foreground"
							/>
						</div>
						<div>
							<label for="item-gate" class="block text-xs font-semibold text-foreground">
								Sprint gate
							</label>
							<select
								id="item-gate"
								bind:value={newGate}
								class="mt-1.5 w-full rounded-xl border border-input bg-background px-3 py-2 text-sm text-foreground"
							>
								{#each template.gates as g (g.id)}
									<option value={g.id}>{g.label}</option>
								{/each}
							</select>
						</div>
					</div>
					<div class="grid grid-cols-1 gap-4 sm:grid-cols-3">
						<div>
							<label for="item-trans" class="block text-xs font-semibold text-foreground">
								Translation requirement
							</label>
							<select
								id="item-trans"
								bind:value={newTranslation}
								class="mt-1.5 w-full rounded-xl border border-input bg-background px-3 py-2 text-sm text-foreground"
							>
								<option value="required">Needs translation</option>
								<option value="conditional">Conditional</option>
								<option value="not_needed">No translation</option>
							</select>
						</div>
						<div>
							<label for="item-url" class="block text-xs font-semibold text-foreground">
								Official source URL (optional)
							</label>
							<input
								id="item-url"
								type="url"
								placeholder="https://..."
								bind:value={newSourceUrl}
								class="mt-1.5 w-full rounded-xl border border-input bg-background px-3.5 py-2 text-sm text-foreground"
							/>
						</div>
						<div>
							<label for="item-notes" class="block text-xs font-semibold text-foreground">
								Notes
							</label>
							<input
								id="item-notes"
								type="text"
								placeholder="Processing time or reminders"
								bind:value={newNotes}
								class="mt-1.5 w-full rounded-xl border border-input bg-background px-3.5 py-2 text-sm text-foreground"
							/>
						</div>
					</div>
					<div class="flex items-center gap-2">
						<Button type="submit" size="sm">Add to checklist</Button>
						<Button variant="ghost" size="sm" onclick={() => (showAddForm = false)}>Cancel</Button>
					</div>
				</form>
			</Card>
		{/if}

		<!-- Filter Bar -->
		<div
			data-tour="checklist-filters"
			class="flex flex-wrap items-center justify-between gap-3"
		>
			<div role="group" aria-label="Filter by gate" class="flex flex-wrap items-center gap-1.5">
				<button
					type="button"
					aria-pressed={filterGate === 'all'}
					onclick={() => (filterGate = 'all')}
					class="spring-press rounded-full border px-3.5 py-1.5 text-xs font-semibold {filterGate ===
					'all'
						? 'border-primary bg-primary text-primary-foreground'
						: 'border-border bg-card text-muted-foreground hover:bg-secondary hover:text-foreground'}"
				>
					All Gates
				</button>
				{#each template.gates as g (g.id)}
					<button
						type="button"
						aria-pressed={filterGate === g.id}
						onclick={() => (filterGate = g.id)}
						class="spring-press rounded-full border px-3.5 py-1.5 text-xs font-semibold {filterGate ===
						g.id
							? 'border-primary bg-primary text-primary-foreground'
							: 'border-border bg-card text-muted-foreground hover:bg-secondary hover:text-foreground'}"
					>
						{g.dayRange}
					</button>
				{/each}
			</div>

			{#if template.translationGuide.showTranslationFilters}
				<div role="group" aria-label="Filter by translation need" class="flex flex-wrap items-center gap-1.5">
					{#each [
						{ id: 'all', label: 'All' },
						{ id: 'required', label: 'Needs Translation' },
						{ id: 'conditional', label: 'Conditional' },
						{ id: 'not_needed', label: 'No Translation' }
					] as opt}
						<button
							type="button"
							aria-pressed={filterTranslation === opt.id}
							onclick={() => (filterTranslation = opt.id as 'all' | TranslationStatus)}
							class="spring-press rounded-full border px-3 py-1.5 text-xs font-semibold {filterTranslation ===
							opt.id
								? 'border-foreground bg-foreground text-background'
								: 'border-border bg-card text-muted-foreground hover:bg-secondary hover:text-foreground'}"
						>
							{opt.label}
						</button>
					{/each}
				</div>
			{/if}
		</div>

		<p role="status" class="sr-only">
			Showing {filteredGroups.reduce((n, g) => n + g.items.length, 0)} of {journey.checklist.length} tasks
		</p>

		<!-- Grouped Checklist Sections -->
		{#if filteredGroups.length === 0}
			<Card padded={false} class="px-5 py-10 text-center sm:px-6">
				<p class="text-sm font-medium text-foreground">No tasks match these filters</p>
				<p class="mt-1 text-xs text-muted-foreground">
					Try clearing your gate or translation filter to see all {journey.checklist.length} items.
				</p>
				<div class="mt-4">
					<Button variant="outline" size="sm" onclick={resetFilters}>Reset filters</Button>
				</div>
			</Card>
		{:else}
			<div data-tour="checklist-groups" class="space-y-5">
				{#each filteredGroups as group (group.id)}
					<Card padded={false} class="overflow-hidden">
						<div
							class="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-background/70 px-5 py-3.5"
						>
							<div>
								<h2 class="text-sm font-bold text-foreground">{group.label}</h2>
								<p class="text-xs text-muted-foreground">{group.summary}</p>
							</div>
							{#if workspace.isSprintActive}
								<span
									class="tabular rounded-full border border-border bg-card px-3 py-0.5 font-mono text-xs font-semibold text-foreground"
								>
									Due {computeGateDueLabel(journey.triggerDateIso, group)}
								</span>
							{/if}
						</div>

						<div class="divide-y divide-border">
							{#each group.items as item (item.id)}
								<div class="px-4 py-3.5 sm:px-5">
									<div
										class="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between sm:gap-3"
									>
										<div class="flex min-w-0 flex-1 items-start gap-2.5 sm:items-center">
											<button
												type="button"
												onclick={() => workspace.toggleItemDone(item.id)}
												aria-label="{item.title} — status: {item.status.replace('_', ' ')}. Activate to toggle done"
												class="-m-2 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
											>
												<span
													class="flex h-5 w-5 items-center justify-center rounded-full border-2 transition-colors {item.status ===
													'done'
														? 'border-ok bg-ok text-white'
														: item.status === 'in_progress'
															? 'border-primary bg-accent text-primary'
															: 'border-border-strong bg-card text-transparent hover:border-primary'}"
												>
													{#if item.status === 'done'}
														<Check size={12} strokeWidth={2.5} />
													{:else if item.status === 'in_progress'}
														<Minus size={12} strokeWidth={2.5} />
													{/if}
												</span>
											</button>

											<span class="tabular shrink-0 font-mono text-xs text-muted-foreground">
												No. {itemNumberMap.get(item.id)}
											</span>

											<button
												type="button"
												aria-expanded={expandedId === item.id}
												onclick={() => (expandedId = expandedId === item.id ? null : item.id)}
												class="flex min-h-6 min-w-0 flex-1 items-start gap-2 text-left sm:items-center"
											>
												{#if expandedId === item.id}
													<ChevronDown
														size={15}
														strokeWidth={2}
														class="mt-0.5 shrink-0 text-muted-foreground sm:mt-0"
													/>
												{:else}
													<ChevronRight
														size={15}
														strokeWidth={2}
														class="mt-0.5 shrink-0 text-muted-foreground sm:mt-0"
													/>
												{/if}
												<div class="min-w-0">
													<span
														class="block text-sm font-medium leading-snug {item.status === 'done'
															? 'text-muted-foreground line-through'
															: 'text-foreground'}"
													>
														{item.title}
													</span>
													{#if item.localTerm}
														<span class="block text-xs text-muted-foreground">
															{item.localTerm}
														</span>
													{/if}
												</div>
											</button>
										</div>

										<div class="flex flex-wrap items-center gap-2 pl-8 sm:shrink-0 sm:pl-0">
											{#if template.translationGuide.showTranslationFilters || item.translationStatus !== 'not_needed'}
												<StatusBadge kind="translation" value={item.translationStatus} />
											{/if}
											<StatusBadge kind="verification" value={item.verification} />
											<select
												aria-label="Status for {item.title}"
												value={item.status}
												onchange={(e) =>
													workspace.setItemStatus(
														item.id,
														(e.currentTarget as HTMLSelectElement).value as ItemStatus
													)}
												class="rounded-xl border border-input bg-background px-2.5 py-1.5 text-xs font-semibold text-foreground"
											>
												<option value="not_started">Not started</option>
												<option value="in_progress">In progress</option>
												<option value="done">Done</option>
											</select>
										</div>
									</div>

									{#if expandedId === item.id}
										<div class="mt-3 ml-0 space-y-3 rounded-xl bg-background p-4 text-xs sm:ml-10">
											<p class="leading-relaxed text-muted-foreground">
												<strong class="text-foreground">Document / Translation Note:</strong>
												{item.translationSummary}
											</p>

											{#if item.custom}
												<div class="grid grid-cols-1 gap-3 sm:grid-cols-3">
													<div class="sm:col-span-2">
														<label
															for="edit-title-{item.id}"
															class="block text-xs font-semibold text-foreground"
														>
															Title
														</label>
														<input
															id="edit-title-{item.id}"
															type="text"
															value={item.title}
															oninput={(e) =>
																workspace.updateChecklistItem(item.id, {
																	title: (e.currentTarget as HTMLInputElement).value
																})}
															class="mt-1 w-full rounded-xl border border-input bg-card px-3 py-1.5 text-xs text-foreground"
														/>
													</div>
													<div>
														<label
															for="edit-verif-{item.id}"
															class="block text-xs font-semibold text-foreground"
														>
															Verification
														</label>
														<select
															id="edit-verif-{item.id}"
															value={item.verification}
															onchange={(e) =>
																workspace.updateChecklistItem(item.id, {
																	verification: (e.currentTarget as HTMLSelectElement)
																		.value as VerificationStatus
																})}
															class="mt-1 w-full rounded-xl border border-input bg-card px-3 py-1.5 text-xs text-foreground"
														>
															<option value="official">Verified Official</option>
															<option value="unverified">UNVERIFIED</option>
															<option value="assumed">ASSUMED</option>
														</select>
													</div>
												</div>
												<div>
													<label
														for="edit-url-{item.id}"
														class="block text-xs font-semibold text-foreground"
													>
														Official source URL
													</label>
													<input
														id="edit-url-{item.id}"
														type="url"
														placeholder="https://..."
														value={item.sourceUrl}
														oninput={(e) =>
															workspace.updateChecklistItem(item.id, {
																sourceUrl: (e.currentTarget as HTMLInputElement).value
															})}
														class="mt-1 w-full rounded-xl border border-input bg-card px-3 py-1.5 text-xs text-foreground"
													/>
												</div>
											{/if}

											<div>
												<label
													for="notes-{item.id}"
													class="block text-xs font-semibold text-foreground"
												>
													Personal Notes
												</label>
												<textarea
													id="notes-{item.id}"
													rows="2"
													value={item.notes}
													oninput={(e) =>
														workspace.updateItemNotes(
															item.id,
															(e.currentTarget as HTMLTextAreaElement).value
														)}
													class="mt-1 w-full rounded-xl border border-input bg-card px-3 py-2 text-xs text-foreground"
												></textarea>
											</div>
											<div class="flex flex-wrap items-center justify-between gap-2 pt-1">
												{#if item.sourceUrl}
													<a
														href={item.sourceUrl}
														target="_blank"
														rel="noopener noreferrer"
														class="inline-flex items-center gap-1 font-semibold text-primary hover:underline"
													>
														Source: {item.sourceLabel}
														<ExternalLink size={12} strokeWidth={2} />
													</a>
												{:else}
													<span class="text-muted-foreground">No official URL set yet</span>
												{/if}
												{#if item.custom}
													<button
														type="button"
														onclick={() => workspace.removeCustomItem(item.id)}
														class="inline-flex items-center gap-1 font-semibold text-danger hover:underline"
													>
														<Trash2 size={12} strokeWidth={2} />
														Remove custom item
													</button>
												{/if}
											</div>
										</div>
									{/if}
								</div>
							{/each}
						</div>
					</Card>
				{/each}
			</div>
		{/if}
	</div>
{/if}

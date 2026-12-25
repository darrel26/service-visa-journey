<script lang="ts">
	import { invalidateAll } from '$app/navigation';
	import { groupMistakes } from '#lib/ielts/trends.ts';
	import ResultSuggestions from '#lib/components/ielts/ResultSuggestions.svelte';
	import MistakeDiagnostics from '#lib/components/ielts/MistakeDiagnostics.svelte';
	import AnnotatedEssay from '#lib/components/ielts/AnnotatedEssay.svelte';
	import { ArrowLeft, ArrowRight, RefreshCw, CheckCircle2, Hourglass } from '@lucide/svelte';

	let { data } = $props();

	const submission = $derived(data.submission);
	const exam = $derived(data.exam);
	const review = $derived(data.review);
	const skillTrend = $derived(data.trends[submission.skill]);
	const mistakeGroups = $derived(review ? groupMistakes(review.item_feedback ?? []) : []);

	let activeTab = $state<'mistakes' | 'essay' | 'all'>('mistakes');
	let refreshing = $state(false);

	$effect(() => {
		if (submission.skill === 'writing') {
			activeTab = 'essay';
		} else {
			activeTab = 'mistakes';
		}
	});

	const waitMinutes = $derived.by(() => {
		if (!submission.submitted_at) return 0;
		return Math.max(0, Math.floor((Date.now() - new Date(submission.submitted_at).getTime()) / 60_000));
	});

	async function checkStatus() {
		refreshing = true;
		try {
			await invalidateAll();
		} finally {
			refreshing = false;
		}
	}
</script>

<svelte:head>
	<title>{exam?.title ?? 'IELTS Result'} — Mobility Prep</title>
</svelte:head>

<div class="space-y-6">
	<div class="flex flex-wrap items-center justify-between gap-3">
		<div>
			<a
				href="/ielts"
				class="inline-flex min-h-11 items-center gap-1.5 text-xs font-semibold text-primary hover:underline"
			>
				<ArrowLeft size={14} />
				Back to IELTS Hub
			</a>
			<h1 class="mt-1 text-2xl font-extrabold tracking-tight text-foreground">
				{exam?.title ?? 'IELTS Submission'}
			</h1>
			<p class="mt-0.5 text-xs text-muted-foreground capitalize">
				{submission.skill} · {submission.track} · Stage: {submission.stage}
			</p>
		</div>

		{#if submission.stage === 'draft'}
			<a
				href={`/ielts/exam/${submission.exam_id}?submission=${submission.id}`}
				class="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-primary px-4 text-xs font-semibold text-primary-foreground"
			>
				Resume draft
				<ArrowRight size={14} />
			</a>
		{/if}
	</div>

	{#if submission.stage === 'submitted' || submission.stage === 'reviewing'}
		<section class="rounded-2xl border border-border bg-card p-6">
			<div class="flex flex-wrap items-start justify-between gap-4">
				<div class="flex items-start gap-3">
					<Hourglass size={20} class="mt-0.5 shrink-0 text-primary" />
					<div>
						<h2 class="text-base font-bold text-foreground">
							{submission.stage === 'reviewing' ? 'Review in progress' : 'Queued for review'}
						</h2>
						<p class="mt-1 text-sm text-muted-foreground">
							Submitted {waitMinutes === 0 ? 'just now' : `${waitMinutes} min ago`}. Your answers are locked and awaiting structured band scoring.
						</p>
					</div>
				</div>

				<button
					type="button"
					disabled={refreshing}
					onclick={checkStatus}
					class="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-border-strong bg-background px-4 text-xs font-semibold text-foreground hover:bg-secondary disabled:opacity-60"
				>
					<RefreshCw size={14} class={refreshing ? 'animate-spin' : ''} />
					{refreshing ? 'Checking...' : 'Check status'}
				</button>
			</div>
		</section>
	{:else if review}
		<!-- 1. Band, Criteria & Trend at a glance -->
		<section class="rounded-2xl border border-border bg-card p-5">
			<div class="flex flex-wrap items-start justify-between gap-4">
				<div class="max-w-2xl">
					<p class="text-xs font-semibold text-muted-foreground">Overall band</p>
					<div class="mt-1 flex items-baseline gap-3">
						<span class="tabular font-mono text-4xl font-extrabold tracking-tight text-foreground">
							{Number(review.overall_band).toFixed(1)}
						</span>
						{#if review.raw_score !== null && review.max_score !== null}
							<span class="tabular font-mono text-sm text-muted-foreground">
								{review.raw_score}/{review.max_score} correct
							</span>
						{/if}
						{#if skillTrend && skillTrend.delta !== null}
							<span
								class="tabular rounded-full px-2.5 py-0.5 font-mono text-xs font-semibold {skillTrend.delta >= 0
									? 'bg-ok-tint text-ok-ink'
									: 'bg-danger-tint text-danger'}"
							>
								{skillTrend.delta >= 0 ? `+${skillTrend.delta.toFixed(1)}` : skillTrend.delta.toFixed(1)} vs previous
							</span>
						{/if}
					</div>
					<p class="mt-3 text-sm leading-relaxed text-foreground">{review.summary}</p>
				</div>

				{#if skillTrend && skillTrend.bands.length > 1}
					<div class="rounded-xl bg-secondary/40 px-4 py-3 text-xs">
						<p class="font-semibold text-muted-foreground capitalize">{submission.skill} trajectory</p>
						<p class="tabular mt-1 font-mono text-sm font-bold text-foreground">
							{skillTrend.bands.map((b) => b.toFixed(1)).join(' → ')}
						</p>
					</div>
				{/if}
			</div>

			{#if Object.keys(review.criteria_scores ?? {}).length > 0}
				<div class="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
					{#each Object.entries(review.criteria_scores) as [key, val] (key)}
						<div class="rounded-xl bg-secondary/40 p-3.5">
							<div class="flex items-center justify-between gap-2">
								<span class="text-xs font-semibold capitalize text-foreground">
									{key.replaceAll('_', ' ')}
								</span>
								<span class="tabular font-mono text-sm font-bold text-foreground">
									{Number(val.band).toFixed(1)}
								</span>
							</div>
							<p class="mt-1.5 text-xs leading-relaxed text-muted-foreground">{val.comment}</p>
						</div>
					{/each}
				</div>
			{/if}

			{#if review.strengths && review.strengths.length > 0}
				<div class="mt-5 border-t border-border pt-4">
					<h2 class="text-xs font-semibold text-muted-foreground">Strengths</h2>
					<ul class="mt-2 space-y-1.5">
						{#each review.strengths as s, idx (idx)}
							<li class="flex items-start gap-2 text-sm text-foreground">
								<CheckCircle2 size={15} class="mt-0.5 shrink-0 text-ok-ink" />
								<span>{s}</span>
							</li>
						{/each}
					</ul>
				</div>
			{/if}
		</section>

		<!-- 2. Action-first Top 3 Suggestions -->
		<ResultSuggestions
			suggestions={review.suggestions ?? []}
			fallbackImprovements={review.improvements ?? []}
		/>

		<!-- 3. Tabbed Diagnostics / Annotated Essay / All Items -->
		<section class="rounded-2xl border border-border bg-card">
			<div class="flex flex-wrap gap-1.5 border-b border-border px-4 py-3" role="tablist" aria-label="Review breakdown">
				{#if submission.skill === 'writing'}
					<button
						type="button"
						role="tab"
						aria-selected={activeTab === 'essay'}
						onclick={() => (activeTab = 'essay')}
						class="min-h-11 rounded-xl px-3.5 text-xs font-semibold transition {activeTab === 'essay'
							? 'bg-primary text-primary-foreground'
							: 'text-muted-foreground hover:bg-secondary hover:text-foreground'}"
					>
						Essay with inline comments
					</button>
				{:else}
					<button
						type="button"
						role="tab"
						aria-selected={activeTab === 'mistakes'}
						onclick={() => (activeTab = 'mistakes')}
						class="min-h-11 rounded-xl px-3.5 text-xs font-semibold transition {activeTab === 'mistakes'
							? 'bg-primary text-primary-foreground'
							: 'text-muted-foreground hover:bg-secondary hover:text-foreground'}"
					>
						Mistakes by type ({mistakeGroups.reduce((s, g) => s + g.missedCount, 0)})
					</button>
				{/if}

				<button
					type="button"
					role="tab"
					aria-selected={activeTab === 'all'}
					onclick={() => (activeTab = 'all')}
					class="min-h-11 rounded-xl px-3.5 text-xs font-semibold transition {activeTab === 'all'
						? 'bg-primary text-primary-foreground'
						: 'text-muted-foreground hover:bg-secondary hover:text-foreground'}"
				>
					All items ({review.item_feedback?.length ?? 0})
				</button>
			</div>

			{#if activeTab === 'essay'}
				<AnnotatedEssay answers={submission.answers} suggestions={review.suggestions ?? []} />
			{:else if activeTab === 'mistakes'}
				<MistakeDiagnostics groups={mistakeGroups} />
			{:else}
				<div class="divide-y divide-border">
					{#each review.item_feedback ?? [] as item (item.questionId)}
						<div class="flex flex-wrap items-start justify-between gap-2 px-5 py-3.5 text-xs">
							<div class="min-w-0 flex-1">
								<span class="tabular font-mono font-bold text-foreground">
									Q{item.questionNumber ?? item.questionId}
								</span>
								<span class="ml-2 text-foreground">Yours: {item.userAnswer || '(blank)'}</span>
								{#if item.expectedAnswer}
									<span class="ml-2 text-muted-foreground">Expected: {item.expectedAnswer}</span>
								{/if}
								{#if item.note}
									<p class="mt-1 text-muted-foreground">{item.note}</p>
								{/if}
							</div>
							{#if item.isCorrect !== undefined}
								<span
									class="rounded-full px-2.5 py-0.5 font-semibold {item.isCorrect
										? 'bg-ok-tint text-ok-ink'
										: 'bg-danger-tint text-danger'}"
								>
									{item.isCorrect ? 'Correct' : 'Missed'}
								</span>
							{/if}
						</div>
					{/each}
				</div>
			{/if}
		</section>

		<!-- 4. Recommended Next Exam -->
		{#if data.recommendedExam}
			<section class="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-border bg-card p-5">
				<div>
					<h2 class="text-sm font-bold text-foreground">
						Recommended next exam: {data.recommendedExam.exam.title}
					</h2>
					<p class="mt-1 text-xs text-muted-foreground">{data.recommendedExam.reason}</p>
				</div>
				<a
					href={`/ielts/exam/${data.recommendedExam.exam.id}`}
					class="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-primary px-4 text-xs font-semibold text-primary-foreground hover:bg-primary/90"
				>
					Start exam
					<ArrowRight size={14} />
				</a>
			</section>
		{/if}
	{/if}
</div>

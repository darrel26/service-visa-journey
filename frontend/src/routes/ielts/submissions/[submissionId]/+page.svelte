<script lang="ts">
	import type { SubmissionStage } from '#lib/ielts/types.ts';
	import {
		ArrowLeft,
		CheckCircle2,
		Hourglass,
		TrendingUp,
		Sparkles,
		XCircle,
		FileText
	} from '@lucide/svelte';

	let { data } = $props();

	const submission = $derived(data.submission);
	const exam = $derived(data.exam);
	const review = $derived(data.review);

	const stages: SubmissionStage[] = ['draft', 'submitted', 'reviewing', 'reviewed'];
	const currentStageIndex = $derived(stages.indexOf(submission.stage));

	function formatDate(iso: string | null): string {
		if (!iso) return '—';
		return new Date(iso).toLocaleString(undefined, {
			year: 'numeric',
			month: 'short',
			day: 'numeric',
			hour: '2-digit',
			minute: '2-digit'
		});
	}

	function formatDuration(seconds: number): string {
		const m = Math.floor(seconds / 60);
		const s = seconds % 60;
		return `${m}m ${s}s`;
	}
</script>

<svelte:head>
	<title>{exam?.title ?? 'IELTS Submission'} — Review</title>
</svelte:head>

<div class="space-y-6">
	<div>
		<a
			href="/ielts"
			class="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
		>
			<ArrowLeft size={13} />
			Back to IELTS Hub
		</a>
		<div class="mt-2 flex flex-wrap items-center gap-2">
			<h1 class="text-2xl font-extrabold tracking-tight text-foreground">
				{exam?.title ?? 'IELTS Exam Submission'}
			</h1>
			<span
				class="rounded-full bg-accent px-2.5 py-0.5 text-xs font-semibold capitalize text-accent-foreground"
			>
				{submission.skill} · {submission.track}
			</span>
		</div>
		<p class="mt-1 font-mono text-xs text-muted-foreground">
			Submission ID: {submission.id} · Submitted: {formatDate(submission.submitted_at)} · Time
			spent: {formatDuration(submission.elapsed_seconds)}
		</p>
	</div>

	<!-- Stage Progress Stepper -->
	<div class="rounded-2xl border border-border bg-card p-4">
		<p id="stage-label" class="mb-3 text-xs font-semibold text-muted-foreground">Review Pipeline Stage</p>
		<ol aria-labelledby="stage-label" class="grid grid-cols-4 gap-2">
			{#each stages as st, idx}
				{const reached = $derived(idx <= currentStageIndex)}
				<li
					aria-current={idx === currentStageIndex ? 'step' : undefined}
					class="rounded-xl border px-3 py-2 text-center text-xs font-semibold capitalize {reached
						? st === 'reviewed'
							? 'border-ok-border bg-ok-tint text-ok-ink'
							: 'border-brand-border bg-accent text-accent-foreground'
						: 'border-border bg-background text-muted-foreground'}"
				>
					{st}
					{#if idx < currentStageIndex}<span class="sr-only">(done)</span>{/if}
				</li>
			{/each}
		</ol>
	</div>

	<!-- Pending Review Banner -->
	{#if submission.stage === 'submitted' || submission.stage === 'reviewing'}
		<div class="rounded-2xl border border-warn-border bg-warn-tint p-5 text-warn-ink">
			<div class="flex items-start gap-3">
				<Hourglass size={20} class="mt-0.5 shrink-0 text-warn" />
				<div>
					<h2 class="text-sm font-bold">
						{submission.stage === 'reviewing'
							? 'Evaluation currently in progress'
							: 'Queued for local agent evaluation'}
					</h2>
					<p class="mt-1 text-xs leading-relaxed">
						Your answers are locked in Supabase with stage
						<code class="rounded bg-card px-1.5 py-0.5 font-mono font-semibold"
							>{submission.stage}</code
						>. Once the local reviewer skill scans <code class="font-mono">submitted</code> rows
						and publishes your evaluation, your Band score and detailed improvement plan will appear
						here automatically.
					</p>
				</div>
			</div>
		</div>
	{/if}

	<!-- Reviewed Score & Feedback -->
	{#if submission.stage === 'reviewed' && review}
		<div class="grid gap-4 md:grid-cols-3">
			<div class="rounded-2xl border border-ok-border bg-ok-tint p-6 text-center">
				<p class="text-xs font-semibold uppercase tracking-wide text-ok-ink">Estimated Band</p>
				<p class="mt-2 font-mono text-5xl font-extrabold text-ok-ink">
					{Number(review.overall_band).toFixed(1)}
				</p>
				{#if review.raw_score !== null && review.max_score !== null}
					<p class="mt-2 font-mono text-xs font-semibold text-ok-ink">
						Raw score: {review.raw_score} / {review.max_score}
					</p>
				{/if}
			</div>

			<div class="rounded-2xl border border-border bg-card p-6 md:col-span-2">
				<div class="flex items-center gap-2 text-primary">
					<Sparkles size={16} />
					<h2 class="text-sm font-bold text-foreground">Examiner Summary</h2>
				</div>
				<p class="mt-2 text-sm leading-relaxed text-foreground">{review.summary}</p>
				<p class="mt-3 font-mono text-[11px] text-muted-foreground">
					Reviewed: {formatDate(submission.reviewed_at ?? review.created_at)}
				</p>
			</div>
		</div>

		<!-- Criteria Breakdown (especially for Writing) -->
		{#if review.criteria_scores && Object.keys(review.criteria_scores).length > 0}
			<section class="rounded-2xl border border-border bg-card p-5">
				<h2 class="text-sm font-bold text-foreground">Official Criteria Breakdown</h2>
				<div class="mt-3 grid gap-3 sm:grid-cols-2">
					{#each Object.entries(review.criteria_scores) as [criterion, detail]}
						<div class="rounded-xl border border-border bg-background p-4">
							<div class="flex items-center justify-between gap-2">
								<span class="text-xs font-bold capitalize text-foreground">
									{criterion.replaceAll('_', ' ')}
								</span>
								<span
									class="rounded-full bg-accent px-2.5 py-0.5 font-mono text-xs font-bold text-accent-foreground"
								>
									Band {Number(detail.band).toFixed(1)}
								</span>
							</div>
							<p class="mt-2 text-xs leading-relaxed text-muted-foreground">{detail.comment}</p>
						</div>
					{/each}
				</div>
			</section>
		{/if}

		<!-- Strengths & Improvements -->
		<div class="grid gap-4 md:grid-cols-2">
			<section class="rounded-2xl border border-ok-border bg-card p-5">
				<div class="flex items-center gap-2 text-ok">
					<CheckCircle2 size={16} />
					<h2 class="text-sm font-bold text-foreground">What Worked Well</h2>
				</div>
				<ul class="mt-3 list-disc space-y-2 pl-5 text-xs leading-relaxed text-foreground">
					{#each review.strengths ?? [] as s}
						<li>{s}</li>
					{/each}
				</ul>
			</section>

			<section class="rounded-2xl border border-warn-border bg-card p-5">
				<div class="flex items-center gap-2 text-warn">
					<TrendingUp size={16} />
					<h2 class="text-sm font-bold text-foreground">Priority Improvements</h2>
				</div>
				<ul class="mt-3 list-disc space-y-2 pl-5 text-xs leading-relaxed text-foreground">
					{#each review.improvements ?? [] as imp}
						<li>{imp}</li>
					{/each}
				</ul>
			</section>
		</div>

		<!-- Item-by-Item Comparison (Reading / Listening / Granular Notes) -->
		{#if review.item_feedback && review.item_feedback.length > 0}
			<section class="rounded-2xl border border-border bg-card p-5">
				<h2 class="text-sm font-bold text-foreground">Question-by-Question Review</h2>
				<div class="mt-3 divide-y divide-border">
					{#each review.item_feedback as item}
						<div class="py-3 text-xs">
							<div class="flex flex-wrap items-center justify-between gap-2">
								<span class="font-mono font-bold text-foreground">
									{item.questionNumber ? `Q${item.questionNumber}` : item.questionId}
								</span>
								{#if typeof item.isCorrect === 'boolean'}
									<span
										class="inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-semibold {item.isCorrect
											? 'bg-ok-tint text-ok-ink'
											: 'bg-danger-tint text-danger-ink'}"
									>
										{#if item.isCorrect}
											<CheckCircle2 size={11} />
											Correct
										{:else}
											<XCircle size={11} />
											Incorrect
										{/if}
									</span>
								{/if}
							</div>
							<div class="mt-1.5 flex flex-wrap gap-4 text-muted-foreground">
								<span>
									Your answer:
									<strong class="text-foreground">{item.userAnswer || '(blank)'}</strong>
								</span>
								{#if item.expectedAnswer}
									<span>
										Expected:
										<strong class="text-ok-ink">{item.expectedAnswer}</strong>
									</span>
								{/if}
							</div>
							{#if item.note}
								<p class="mt-1 text-muted-foreground">{item.note}</p>
							{/if}
						</div>
					{/each}
				</div>
			</section>
		{/if}
	{/if}

	<!-- Read-Only Submitted Answers -->
	<section class="rounded-2xl border border-border bg-card p-5">
		<div class="flex items-center gap-2">
			<FileText size={16} class="text-primary" />
			<h2 class="text-sm font-bold text-foreground">Submitted Answers (Read-Only)</h2>
		</div>

		{#if Object.keys(submission.answers ?? {}).length === 0}
			<p class="mt-3 text-xs text-muted-foreground">No answers recorded.</p>
		{:else}
			<div class="mt-3 space-y-3">
				{#each Object.entries(submission.answers) as [key, value]}
					<div class="rounded-xl border border-border bg-background p-3.5">
						<div class="flex items-center justify-between gap-2">
							<span class="font-mono text-xs font-bold text-primary">{key}</span>
							{#if submission.word_counts?.[key] !== undefined}
								<span class="font-mono text-[11px] text-muted-foreground">
									{submission.word_counts[key]} words
								</span>
							{/if}
						</div>
						<p class="mt-1.5 whitespace-pre-line text-sm leading-6 text-foreground">
							{value || '(empty)'}
						</p>
					</div>
				{/each}
			</div>
		{/if}
	</section>
</div>

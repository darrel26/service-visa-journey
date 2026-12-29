<script lang="ts">
	import { formatDifficulty } from '#lib/ielts/validation.ts';
	import BandPredictionPanel from '#lib/components/BandPredictionPanel.svelte';
	import { computePrediction } from '#lib/ielts/prediction.ts';
	import { workspace } from '#lib/state/workspace.svelte.ts';
	import {
		IELTS_2026_2027_UPDATES,
		IELTS_OFFICIAL_RESOURCES,
		recommendTrackForTemplate
	} from '#lib/ielts/resources-2026.ts';
	import type { IeltsSkill, IeltsTrack, SubmissionStage } from '#lib/ielts/types.ts';
	import {
		BookOpen,
		PenTool,
		Headphones,
		Mic,
		Clock,
		ArrowRight,
		ExternalLink,
		CheckCircle2,
		Hourglass,
		FileEdit,
		Sparkles,
		Info
	} from '@lucide/svelte';

	let { data, form } = $props();

	const recommendedTrack = $derived(
		recommendTrackForTemplate(workspace.activeJourney?.templateId)
	);
	let trackOverride = $state<IeltsTrack | null>(null);
	const selectedTrack = $derived<IeltsTrack>(trackOverride ?? recommendedTrack);

	const prediction = $derived(
		computePrediction({
			attempts: data.attempts,
			pending: data.pending,
			track: selectedTrack,
			target: data.target
		})
	);

	let activeSkillFilter = $state<IeltsSkill | 'all'>('all');
	let examStatusFilter = $state<'available' | 'in_review' | 'completed' | 'all'>('available');

	function getExamStatus(examId: string) {
		return data.examStatusById?.[examId] ?? null;
	}

	const trackAndSkillExams = $derived(
		data.exams.filter((exam) => {
			const trackMatches = exam.track === 'shared' || exam.track === selectedTrack;
			const skillMatches = activeSkillFilter === 'all' || exam.skill === activeSkillFilter;
			return trackMatches && skillMatches;
		})
	);

	const examStatusCounts = $derived.by(() => {
		let available = 0;
		let in_review = 0;
		let completed = 0;
		for (const exam of trackAndSkillExams) {
			const st = getExamStatus(exam.id);
			if (!st || st.stage === 'draft') available += 1;
			else if (st.stage === 'submitted' || st.stage === 'reviewing') in_review += 1;
			else if (st.stage === 'reviewed') completed += 1;
		}
		return { available, in_review, completed, all: trackAndSkillExams.length };
	});

	const filteredExams = $derived(
		trackAndSkillExams.filter((exam) => {
			const st = getExamStatus(exam.id);
			if (examStatusFilter === 'all') return true;
			if (examStatusFilter === 'available') return !st || st.stage === 'draft';
			if (examStatusFilter === 'in_review') {
				return st?.stage === 'submitted' || st?.stage === 'reviewing';
			}
			return st?.stage === 'reviewed';
		})
	);

	const skillCounts = $derived({
		reading: data.exams.filter(
			(e) => e.skill === 'reading' && (e.track === selectedTrack || e.track === 'shared')
		).length,
		writing: data.exams.filter(
			(e) => e.skill === 'writing' && (e.track === selectedTrack || e.track === 'shared')
		).length,
		listening: data.exams.filter(
			(e) => e.skill === 'listening' && (e.track === selectedTrack || e.track === 'shared')
		).length
	});

	const filteredResources = $derived(
		IELTS_OFFICIAL_RESOURCES.filter((r) => {
			const trackMatches = r.track === 'shared' || r.track === selectedTrack;
			const skillMatches =
				activeSkillFilter === 'all' || r.skill === 'all' || r.skill === activeSkillFilter;
			return trackMatches && skillMatches;
		})
	);

	function stageBadgeClass(stage: SubmissionStage): string {
		switch (stage) {
			case 'reviewed':
				return 'border-ok-border bg-ok-tint text-ok-ink';
			case 'reviewing':
				return 'border-brand-border bg-accent text-accent-foreground';
			case 'submitted':
				return 'border-warn-border bg-warn-tint text-warn-ink';
			default:
				return 'border-border bg-secondary text-muted-foreground';
		}
	}

	function stageLabel(stage: SubmissionStage): string {
		switch (stage) {
			case 'reviewed':
				return 'Reviewed';
			case 'reviewing':
				return 'Reviewing';
			case 'submitted':
				return 'Submitted (Queued)';
			default:
				return 'Draft';
		}
	}

	function formatDate(iso: string | null): string {
		if (!iso) return '—';
		return new Date(iso).toLocaleString(undefined, {
			month: 'short',
			day: 'numeric',
			hour: '2-digit',
			minute: '2-digit'
		});
	}
</script>

<svelte:head>
	<title>IELTS Prep (2026–2027) — Mobility Prep</title>
</svelte:head>

<div class="space-y-8">
	<!-- Header + Track Switcher -->
	<div class="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
		<div>
			<h1 class="text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
				IELTS Practice Hub
			</h1>
			<p class="mt-1 max-w-2xl text-sm text-muted-foreground">
				Take timed 2026–2027 computer-delivered Reading, Writing, and Listening exams tailored for
				your track. Submitted attempts are queued in Supabase for band scoring and structured feedback.
			</p>
		</div>

		<!-- Academic / General Training Toggle -->
		<div class="flex flex-col items-start gap-1.5 sm:items-end">
			<a
				href={`/ielts/flashcards?track=${selectedTrack}`}
				class="text-xs font-semibold text-primary hover:underline"
			>
				Flashcards
			</a>
			<div
				role="group"
				aria-label="IELTS test track"
				class="inline-flex rounded-xl border border-border-strong bg-card p-1"
			>
				<button
					type="button"
					aria-pressed={selectedTrack === 'academic'}
					onclick={() => (trackOverride = 'academic')}
					class="rounded-lg px-3.5 py-1.5 text-xs font-semibold transition {selectedTrack ===
					'academic'
						? 'bg-primary text-primary-foreground shadow-xs'
						: 'text-muted-foreground hover:text-foreground'}"
				>
					Academic
				</button>
				<button
					type="button"
					aria-pressed={selectedTrack === 'general'}
					onclick={() => (trackOverride = 'general')}
					class="rounded-lg px-3.5 py-1.5 text-xs font-semibold transition {selectedTrack ===
					'general'
						? 'bg-primary text-primary-foreground shadow-xs'
						: 'text-muted-foreground hover:text-foreground'}"
				>
					General Training
				</button>
			</div>
			{#if workspace.activeJourney}
				<p class="text-[11px] text-muted-foreground">
					Suggested for <span class="font-semibold text-foreground"
						>{workspace.activeJourney.title}</span
					>:
					<span class="font-semibold capitalize">{recommendedTrack}</span>
				</p>
			{/if}
		</div>
	</div>

	{#if data.loadError}
		<div
			role="alert"
			class="rounded-2xl border border-warn-border bg-warn-tint p-4 text-sm text-warn-ink"
		>
			<p class="font-semibold">Database setup required</p>
			<p class="mt-1 text-xs">{data.loadError}</p>
		</div>
	{/if}

	<BandPredictionPanel
		{prediction}
		trackLabel={selectedTrack === 'academic' ? 'Academic' : 'General Training'}
		targetError={form?.targetError ?? null}
	/>

	<!-- 4 Skill Cards -->
	<section aria-labelledby="skills-heading">
		<div class="mb-3 flex items-center justify-between">
			<h2 id="skills-heading" class="text-base font-bold tracking-tight text-foreground">
				Choose a skill
			</h2>
			{#if activeSkillFilter !== 'all'}
				<button
					type="button"
					onclick={() => (activeSkillFilter = 'all')}
					class="text-xs font-semibold text-primary hover:underline"
				>
					Show all skills
				</button>
			{/if}
		</div>

		<div class="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
			<!-- Reading -->
			<button
				type="button"
				aria-pressed={activeSkillFilter === 'reading'}
				onclick={() => (activeSkillFilter = activeSkillFilter === 'reading' ? 'all' : 'reading')}
				class="spring-press flex flex-col justify-between rounded-2xl border p-5 text-left transition {activeSkillFilter ===
				'reading'
					? 'border-primary bg-accent/40 ring-2 ring-primary/20'
					: 'border-border bg-card hover:border-border-strong'}"
			>
				<div>
					<div class="flex items-center justify-between">
						<span
							class="flex h-10 w-10 items-center justify-center rounded-xl bg-accent text-primary"
						>
							<BookOpen size={19} strokeWidth={2} />
						</span>
						<span
							class="rounded-full border border-ok-border bg-ok-tint px-2.5 py-0.5 text-[11px] font-semibold text-ok-ink"
						>
							Ready
						</span>
					</div>
					<span class="mt-4 block text-base font-bold text-foreground">Reading</span>
					<p class="mt-1 text-xs leading-relaxed text-muted-foreground">
						{selectedTrack === 'academic'
							? '3 long analytical passages (60 min, 40 Qs) in split-screen computer format.'
							: 'Everyday notices, workplace handbooks & long passage (60 min, 40 Qs).'}
					</p>
				</div>
				<div class="mt-4 flex items-center justify-between border-t border-border pt-3 text-xs">
					<span class="font-mono font-semibold text-foreground">
						{skillCounts.reading} exam{skillCounts.reading === 1 ? '' : 's'}
					</span>
					<span class="font-semibold text-primary">Filter →</span>
				</div>
			</button>

			<!-- Writing -->
			<button
				type="button"
				aria-pressed={activeSkillFilter === 'writing'}
				onclick={() => (activeSkillFilter = activeSkillFilter === 'writing' ? 'all' : 'writing')}
				class="spring-press flex flex-col justify-between rounded-2xl border p-5 text-left transition {activeSkillFilter ===
				'writing'
					? 'border-primary bg-accent/40 ring-2 ring-primary/20'
					: 'border-border bg-card hover:border-border-strong'}"
			>
				<div>
					<div class="flex items-center justify-between">
						<span
							class="flex h-10 w-10 items-center justify-center rounded-xl bg-accent text-primary"
						>
							<PenTool size={19} strokeWidth={2} />
						</span>
						<span
							class="rounded-full border border-ok-border bg-ok-tint px-2.5 py-0.5 text-[11px] font-semibold text-ok-ink"
						>
							Ready
						</span>
					</div>
					<span class="mt-4 block text-base font-bold text-foreground">Writing</span>
					<p class="mt-1 text-xs leading-relaxed text-muted-foreground">
						{selectedTrack === 'academic'
							? 'Task 1 data/process report (150w+) & Task 2 essay (250w+, 60 min).'
							: 'Task 1 formal/informal letter (150w+) & Task 2 essay (250w+, 60 min).'}
					</p>
				</div>
				<div class="mt-4 flex items-center justify-between border-t border-border pt-3 text-xs">
					<span class="font-mono font-semibold text-foreground">
						{skillCounts.writing} exam{skillCounts.writing === 1 ? '' : 's'}
					</span>
					<span class="font-semibold text-primary">Filter →</span>
				</div>
			</button>

			<!-- Listening -->
			<button
				type="button"
				aria-pressed={activeSkillFilter === 'listening'}
				onclick={() =>
					(activeSkillFilter = activeSkillFilter === 'listening' ? 'all' : 'listening')}
				class="spring-press flex flex-col justify-between rounded-2xl border p-5 text-left transition {activeSkillFilter ===
				'listening'
					? 'border-primary bg-accent/40 ring-2 ring-primary/20'
					: 'border-border bg-card hover:border-border-strong'}"
			>
				<div>
					<div class="flex items-center justify-between">
						<span
							class="flex h-10 w-10 items-center justify-center rounded-xl bg-accent text-primary"
						>
							<Headphones size={19} strokeWidth={2} />
						</span>
						<span
							class="rounded-full border border-ok-border bg-ok-tint px-2.5 py-0.5 text-[11px] font-semibold text-ok-ink"
						>
							Shared
						</span>
					</div>
					<span class="mt-4 block text-base font-bold text-foreground">Listening</span>
					<p class="mt-1 text-xs leading-relaxed text-muted-foreground">
						4 recordings (30 min + 2 min digital review, 40 Qs). Identical for Academic &amp;
						General Training.
					</p>
				</div>
				<div class="mt-4 flex items-center justify-between border-t border-border pt-3 text-xs">
					<span class="font-mono font-semibold text-foreground">
						{skillCounts.listening} exam{skillCounts.listening === 1 ? '' : 's'}
					</span>
					<span class="font-semibold text-primary">Filter →</span>
				</div>
			</button>

			<!-- Speaking (Coming soon) -->
			<div
				class="flex flex-col justify-between rounded-2xl border border-dashed border-border-strong bg-secondary/50 p-5"
			>
				<div>
					<div class="flex items-center justify-between">
						<span
							class="flex h-10 w-10 items-center justify-center rounded-xl bg-muted text-muted-foreground"
						>
							<Mic size={19} strokeWidth={2} />
						</span>
						<span
							class="rounded-full border border-border-strong bg-card px-2.5 py-0.5 text-[11px] font-semibold text-muted-foreground"
						>
							Coming soon
						</span>
					</div>
					<span class="mt-4 block text-base font-bold text-foreground">Speaking</span>
					<p class="mt-1 text-xs leading-relaxed text-muted-foreground">
						Part 1–3 interview &amp; cue card simulator with structured examiner feedback is planned
						for the next release.
					</p>
				</div>
				<div class="mt-4 flex items-center justify-between border-t border-border pt-3 text-xs">
					<span class="font-mono text-muted-foreground">Not live yet</span>
					<span class="text-muted-foreground">Next release</span>
				</div>
			</div>
		</div>
	</section>

	<!-- Available Exams -->
	<section aria-labelledby="exams-heading">
		<div class="mb-3 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
			<div>
				<h2 id="exams-heading" class="text-base font-bold tracking-tight text-foreground">
					Available {selectedTrack === 'academic' ? 'Academic' : 'General Training'} Exams
				</h2>
				<p class="text-xs text-muted-foreground">
					Submitted and in-review exams are hidden from Available by default to prevent duplicate attempts.
				</p>
			</div>

			<div
				role="group"
				aria-label="Filter exams by attempt status"
				class="flex flex-wrap items-center gap-1.5"
			>
				{#each [
					{ id: 'available', label: 'Available', count: examStatusCounts.available },
					{ id: 'in_review', label: 'In review', count: examStatusCounts.in_review },
					{ id: 'completed', label: 'Completed', count: examStatusCounts.completed },
					{ id: 'all', label: 'All', count: examStatusCounts.all }
				] as const as pill (pill.id)}
					<button
						type="button"
						aria-pressed={examStatusFilter === pill.id}
						onclick={() => (examStatusFilter = pill.id)}
						class="inline-flex min-h-11 items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition sm:min-h-8 {examStatusFilter ===
						pill.id
							? 'border-primary bg-primary text-primary-foreground'
							: 'border-border bg-card text-muted-foreground hover:border-border-strong hover:text-foreground'}"
					>
						<span>{pill.label}</span>
						<span class="font-mono tabular text-[11px] opacity-85">{pill.count}</span>
					</button>
				{/each}
			</div>
		</div>

		{#if filteredExams.length === 0}
			<div class="rounded-2xl border border-dashed border-border-strong bg-card p-6 text-center">
				<p class="text-sm font-semibold text-foreground">
					{examStatusFilter === 'available' && examStatusCounts.all > 0
						? 'All published exams for this filter have already been submitted or completed'
						: 'No published exams match this filter yet'}
				</p>
				<p class="mx-auto mt-1 max-w-md text-xs text-muted-foreground">
					{#if examStatusFilter === 'available' && examStatusCounts.all > 0}
						Switch to <span class="font-semibold text-foreground">In review</span> or
						<span class="font-semibold text-foreground">Completed</span> above to view your submissions or retake a reviewed exam.
					{:else}
						Generate and publish a unique exam from your local workstation using the
						<code class="font-mono">ielts-exam-builder</code> skill and
						<code class="font-mono">bun run scripts/ielts/publish-exam.ts</code>.
					{/if}
				</p>
			</div>
		{:else}
			<div class="grid gap-4 md:grid-cols-2">
				{#each filteredExams as exam (exam.id)}
					{const examStatus = $derived(getExamStatus(exam.id))}
					<div
						class="flex flex-col justify-between rounded-2xl border border-border bg-card p-5 transition hover:border-border-strong"
					>
						<div>
							<h3 class="text-base font-bold tracking-tight text-foreground">
								{exam.title}
							</h3>
							<div class="mt-2 flex flex-wrap items-center gap-2">
								<span
									class="rounded-full bg-secondary px-2.5 py-0.5 text-[11px] font-semibold capitalize text-foreground"
								>
									{exam.skill}
								</span>
								<span
									class="rounded-full bg-secondary px-2.5 py-0.5 text-[11px] font-semibold capitalize text-muted-foreground"
								>
									{exam.track === 'shared' ? 'Academic & GT' : exam.track}
								</span>
								{#if formatDifficulty(exam.difficulty_min, exam.difficulty_max)}
									<span
										class="rounded-full border border-border px-2.5 py-0.5 font-mono tabular text-[11px] font-semibold text-foreground"
										title="Target band range for this exam"
									>
										{formatDifficulty(exam.difficulty_min, exam.difficulty_max)}
									</span>
								{/if}
								{#if examStatus}
									<span
										class="inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold {stageBadgeClass(
											examStatus.stage
										)}"
									>
										{stageLabel(examStatus.stage)}
									</span>
								{/if}
								<span class="font-mono tabular text-[11px] text-muted-foreground">
									{exam.exam_year_tag}
								</span>
							</div>
							{#if exam.summary}
								<p class="mt-2 text-xs leading-relaxed text-muted-foreground">
									{exam.summary}
								</p>
							{/if}
						</div>

						<div class="mt-4 flex items-center justify-between gap-2 border-t border-border pt-3.5">
							<div class="flex items-center gap-3 text-xs text-muted-foreground">
								<span class="inline-flex items-center gap-1 font-mono tabular">
									<Clock size={13} />
									{exam.duration_minutes}m
								</span>
								<span class="font-mono tabular">
									{exam.skill === 'writing'
										? '2 tasks'
										: `${exam.question_count} Qs`}
								</span>
							</div>

							{#if examStatus?.stage === 'submitted' || examStatus?.stage === 'reviewing'}
								<a
									href={`/ielts/submissions/${examStatus.submissionId}`}
									class="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-border-strong bg-background px-3.5 py-2 text-xs font-semibold text-foreground hover:bg-secondary sm:min-h-9"
								>
									View submission
									<ArrowRight size={13} />
								</a>
							{:else if examStatus?.stage === 'draft'}
								<a
									href={`/ielts/exam/${exam.id}?submission=${examStatus.submissionId}&track=${selectedTrack}`}
									class="spring-press inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-primary px-3.5 py-2 text-xs font-semibold text-primary-foreground hover:bg-primary-hover sm:min-h-9"
								>
									Resume draft
									<ArrowRight size={13} />
								</a>
							{:else if examStatus?.stage === 'reviewed'}
								<div class="flex items-center gap-2">
									<a
										href={`/ielts/submissions/${examStatus.submissionId}`}
										class="inline-flex min-h-11 items-center rounded-xl border border-border-strong bg-background px-3 py-2 text-xs font-semibold text-foreground hover:bg-secondary sm:min-h-9"
									>
										View review
									</a>
									<a
										href={`/ielts/exam/${exam.id}?track=${selectedTrack}`}
										class="spring-press inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-primary px-3.5 py-2 text-xs font-semibold text-primary-foreground hover:bg-primary-hover sm:min-h-9"
									>
										Retake exam
										<ArrowRight size={13} />
									</a>
								</div>
							{:else}
								<a
									href={`/ielts/exam/${exam.id}?track=${selectedTrack}`}
									class="spring-press inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-primary px-3.5 py-2 text-xs font-semibold text-primary-foreground hover:bg-primary-hover sm:min-h-9"
								>
									Start exam
									<ArrowRight size={13} />
								</a>
							{/if}
						</div>
					</div>
				{/each}
			</div>
		{/if}
	</section>

	<!-- Recent Submissions & Review Status -->
	<section aria-labelledby="submissions-heading">
		<div class="mb-3">
			<h2 id="submissions-heading" class="text-base font-bold tracking-tight text-foreground">
				Your Exam Attempts &amp; Reviews
			</h2>
			<p class="text-xs text-muted-foreground">
				Attempts move from <code class="font-mono">draft</code> →
				<code class="font-mono">submitted</code> → <code class="font-mono">reviewing</code> →
				<code class="font-mono">reviewed</code>.
			</p>
		</div>

		{#if data.submissions.length === 0}
			<div class="rounded-2xl border border-border bg-card p-6 text-center text-xs text-muted-foreground">
				You haven’t started an IELTS attempt yet. Launch any exam above to begin.
			</div>
		{:else}
			<div class="overflow-hidden rounded-2xl border border-border bg-card">
				<div class="divide-y divide-border">
					{#each data.submissions as item (item.submission.id)}
						<div class="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
							<div class="min-w-0">
								<div class="flex flex-wrap items-center gap-2">
									<span
										class="inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold {stageBadgeClass(
											item.submission.stage
										)}"
									>
										{#if item.submission.stage === 'reviewed'}
											<CheckCircle2 size={11} />
										{:else if item.submission.stage === 'draft'}
											<FileEdit size={11} />
										{:else}
											<Hourglass size={11} />
										{/if}
										{stageLabel(item.submission.stage)}
									</span>
									<span class="text-xs font-semibold capitalize text-muted-foreground">
										{item.submission.skill} · {item.submission.track}
									</span>
									<span class="font-mono text-[11px] text-muted-foreground">
										{formatDate(item.submission.submitted_at ?? item.submission.updated_at)}
									</span>
								</div>
								<p class="mt-1.5 truncate text-sm font-bold text-foreground">
									{item.examTitle}
								</p>
							</div>

							<div class="flex items-center gap-3">
								{#if item.reviewBand !== null}
									<div class="rounded-xl border border-ok-border bg-ok-tint px-3 py-1.5 text-center">
										<span class="block text-[10px] font-semibold uppercase text-ok-ink">
											Band
										</span>
										<span class="font-mono text-base font-extrabold text-ok-ink">
											{item.reviewBand.toFixed(1)}
										</span>
									</div>
								{/if}

								{#if item.submission.stage === 'draft'}
									<a
										href={`/ielts/exam/${item.submission.exam_id}?submission=${item.submission.id}&track=${item.submission.track}`}
										class="rounded-xl border border-border-strong bg-background px-3.5 py-2 text-xs font-semibold text-foreground hover:bg-secondary"
									>
										Resume draft
									</a>
								{:else}
									<a
										href={`/ielts/submissions/${item.submission.id}`}
										class="rounded-xl border border-border-strong bg-background px-3.5 py-2 text-xs font-semibold text-foreground hover:bg-secondary"
									>
										{item.submission.stage === 'reviewed' ? 'View review' : 'View submission'}
									</a>
								{/if}
							</div>
						</div>
					{/each}
				</div>
			</div>
		{/if}
	</section>

	<!-- 2026-2027 Exam Format Updates -->
	<section aria-labelledby="updates-heading">
		<div class="mb-3 flex items-center gap-2">
			<Info size={16} class="text-primary" />
			<h2 id="updates-heading" class="text-base font-bold tracking-tight text-foreground">
				2026–2027 Official IELTS Exam Updates
			</h2>
		</div>

		<div class="grid gap-3 md:grid-cols-2">
			{#each IELTS_2026_2027_UPDATES as note (note.id)}
				<div class="rounded-2xl border border-border bg-card p-4">
					<div class="flex items-center justify-between gap-2">
						<span
							class="rounded-full bg-secondary px-2.5 py-0.5 text-[11px] font-semibold text-foreground"
						>
							{note.badge}
						</span>
						<a
							href={note.sourceUrl}
							target="_blank"
							rel="noreferrer"
							class="inline-flex items-center gap-1 text-[11px] font-semibold text-primary hover:underline"
						>
							{note.sourceLabel}
							<ExternalLink size={11} />
						</a>
					</div>
					<h3 class="mt-2.5 text-sm font-bold text-foreground">{note.title}</h3>
					<p class="mt-1 text-xs leading-relaxed text-muted-foreground">{note.summary}</p>
				</div>
			{/each}
		</div>
	</section>

	<!-- Curated Official & Free Resource Directory -->
	<section aria-labelledby="resources-heading">
		<div class="mb-3">
			<h2 id="resources-heading" class="text-base font-bold tracking-tight text-foreground">
				Verified 2026–2027 Study &amp; Mock Test Resources
			</h2>
			<p class="text-xs text-muted-foreground">
				Filtered for <span class="font-semibold capitalize">{selectedTrack}</span>
				{activeSkillFilter === 'all' ? '(all skills)' : `(${activeSkillFilter})`}.
			</p>
		</div>

		<div class="grid gap-3 md:grid-cols-2">
			{#each filteredResources as res (res.id)}
				<a
					href={res.url}
					target="_blank"
					rel="noreferrer"
					class="group flex flex-col justify-between rounded-2xl border border-border bg-card p-4 transition hover:border-primary/50 hover:bg-accent/20"
				>
					<div>
						<div class="flex items-center justify-between gap-2">
							<span class="text-[11px] font-semibold text-primary">{res.provider}</span>
							<span
								class="rounded-full bg-secondary px-2 py-0.5 font-mono text-[10px] font-semibold text-muted-foreground"
							>
								{res.format}
							</span>
						</div>
						<h3 class="mt-1.5 text-sm font-bold text-foreground group-hover:text-primary">
							{res.title}
						</h3>
						<p class="mt-1 text-xs leading-relaxed text-muted-foreground">{res.description}</p>
					</div>
					<div class="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-primary">
						Open resource
						<ExternalLink size={12} />
					</div>
				</a>
			{/each}
		</div>
	</section>
</div>

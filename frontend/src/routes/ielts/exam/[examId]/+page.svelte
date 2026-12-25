<script lang="ts">
	import { browser } from '$app/env';
	import { onDestroy } from 'svelte';
	import { formatDifficulty } from '#lib/ielts/validation.ts';
	import { countWords } from '#lib/ielts/validation.ts';
	import type { IeltsQuestion, ListeningPart } from '#lib/ielts/types.ts';
	import {
		ArrowLeft,
		Clock,
		Save,
		Send,
		Volume2,
		Square,
		CheckCircle2,
		AlertTriangle,
		Pause,
		Play
	} from '@lucide/svelte';

	let { data, form } = $props();

	const exam = $derived(data.exam);
	const totalSeconds = $derived(exam.duration_minutes * 60);

	// Track active submission id (updates if saveDraft creates one)
	let submissionId = $state('');
	let answers = $state<Record<string, string>>({});
	let elapsedSeconds = $state(0);
	let timerRunning = $state(true);
	let activeReadingTab = $state(0);
	let activeListeningTab = $state(0);
	let confirmingSubmit = $state(false);
	let speakingPartId = $state<string | null>(null);
	let confirmHeading: HTMLHeadingElement | undefined = $state();
	let submitTrigger: HTMLButtonElement | undefined = $state();

	function openConfirm() {
		confirmingSubmit = true;
		// Wait for the panel to render, then move focus to it.
		queueMicrotask(() => requestAnimationFrame(() => confirmHeading?.focus()));
	}

	function closeConfirm() {
		confirmingSubmit = false;
		submitTrigger?.focus();
	}

	$effect(() => {
		const formSubId =
			form && 'submissionId' in form && typeof form.submissionId === 'string'
				? form.submissionId
				: '';
		if (formSubId) {
			submissionId = formSubId;
		} else if (!submissionId && data.draftSubmission?.id) {
			submissionId = data.draftSubmission.id;
		}
	});

	$effect(() => {
		if (data.draftSubmission && Object.keys(answers).length === 0) {
			answers = { ...(data.draftSubmission.answers ?? {}) };
			elapsedSeconds = data.draftSubmission.elapsed_seconds ?? 0;
		}
	});

	$effect(() => {
		if (!browser || !timerRunning) return;
		const interval = setInterval(() => {
			elapsedSeconds += 1;
		}, 1000);
		return () => clearInterval(interval);
	});

	const remainingSeconds = $derived(Math.max(0, totalSeconds - elapsedSeconds));
	const isOvertime = $derived(elapsedSeconds > totalSeconds);
	// Announced once per threshold, not every second.
	const timeAlert = $derived(
		isOvertime ? 'Time is up.' : remainingSeconds <= 300 ? 'Five minutes or less remaining.' : ''
	);

	function formatTimer(sec: number): string {
		const m = Math.floor(sec / 60);
		const s = sec % 60;
		return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
	}

	function setAnswer(key: string, value: string) {
		answers = { ...answers, [key]: value };
	}

	function stopSpeech() {
		if (browser && 'speechSynthesis' in window) {
			window.speechSynthesis.cancel();
		}
		speakingPartId = null;
	}

	function playListeningScript(part: ListeningPart) {
		if (!browser || !('speechSynthesis' in window)) return;
		stopSpeech();
		speakingPartId = part.id;

		const segments = part.scriptSegments ?? [];
		if (segments.length === 0) {
			speakingPartId = null;
			return;
		}

		segments.forEach((seg, idx) => {
			const utterance = new SpeechSynthesisUtterance(`${seg.text}`);
			utterance.lang = 'en-GB';
			utterance.rate = 0.95;
			if (idx === segments.length - 1) {
				utterance.onend = () => {
					speakingPartId = null;
				};
				utterance.onerror = () => {
					speakingPartId = null;
				};
			}
			window.speechSynthesis.speak(utterance);
		});
	}

	onDestroy(() => {
		stopSpeech();
	});

	const answeredCount = $derived(
		Object.values(answers).filter((v) => v.trim().length > 0).length
	);
	const answersJson = $derived(JSON.stringify(answers));
</script>

<svelte:head>
	<title>{exam.title} — IELTS Exam</title>
</svelte:head>

<div class="space-y-6">
	<!-- Sticky Exam Header Bar -->
	<div
		class="sticky top-0 z-20 rounded-2xl border border-border-strong bg-card/95 p-4 shadow-xs backdrop-blur-sm"
	>
		<div class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
			<div class="min-w-0">
				<a
					href="/ielts"
					class="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
				>
					<ArrowLeft size={13} />
					Back to IELTS Hub
				</a>
				<div class="mt-1 flex flex-wrap items-center gap-2">
					<h1 class="truncate text-lg font-extrabold tracking-tight text-foreground">
						{exam.title}
					</h1>
					<span
						class="rounded-full bg-accent px-2.5 py-0.5 text-[11px] font-semibold capitalize text-accent-foreground"
					>
						{exam.skill} · {data.track}
					</span>
					{#if formatDifficulty(exam.difficulty_min, exam.difficulty_max)}
						<span
							class="rounded-full border border-border px-2.5 py-0.5 font-mono text-[11px] font-semibold text-foreground"
							title="Target band range for this exam"
						>
							{formatDifficulty(exam.difficulty_min, exam.difficulty_max)}
						</span>
					{/if}
				</div>
			</div>

			<div class="flex flex-wrap items-center gap-2">
				<div
					class="inline-flex items-center gap-2 rounded-xl border px-3 py-1.5 font-mono text-sm font-bold {isOvertime
						? 'border-danger-border bg-danger-tint text-danger-ink'
						: remainingSeconds <= 300
							? 'border-warn-border bg-warn-tint text-warn-ink'
							: 'border-border bg-background text-foreground'}"
				>
					<Clock size={14} aria-hidden="true" />
					<span role="timer" aria-label="Time remaining">
						{isOvertime ? '00:00 (Over)' : formatTimer(remainingSeconds)}
					</span>
					<span role="status" class="sr-only">{timeAlert}</span>
					<button
						type="button"
						onclick={() => (timerRunning = !timerRunning)}
						aria-label={timerRunning ? 'Pause timer' : 'Resume timer'}
						class="inline-flex h-6 w-6 items-center justify-center rounded-md text-muted-foreground hover:bg-secondary hover:text-foreground"
					>
						{#if timerRunning}
							<Pause size={13} />
						{:else}
							<Play size={13} />
						{/if}
					</button>
				</div>

				<form method="POST" action="?/saveDraft">
					<input type="hidden" name="submissionId" value={submissionId} />
					<input type="hidden" name="track" value={data.track} />
					<input type="hidden" name="elapsedSeconds" value={elapsedSeconds} />
					<input type="hidden" name="answersJson" value={answersJson} />
					<button
						type="submit"
						class="spring-press inline-flex items-center gap-1.5 rounded-xl border border-border-strong bg-background px-3.5 py-2 text-xs font-semibold text-foreground hover:bg-secondary"
					>
						<Save size={13} />
						Save draft
					</button>
				</form>

				<button
					type="button"
					bind:this={submitTrigger}
					aria-expanded={confirmingSubmit}
					aria-controls="confirm-submit"
					onclick={openConfirm}
					class="spring-press inline-flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground hover:bg-primary-hover"
				>
					<Send size={13} />
					Submit solution
				</button>
			</div>
		</div>

		{#if form && 'saved' in form && form.saved}
			<div
				role="status"
				class="mt-3 flex items-center gap-2 rounded-xl border border-ok-border bg-ok-tint px-3 py-2 text-xs font-medium text-ok-ink"
			>
				<CheckCircle2 size={14} />
				Draft saved to Supabase. You can safely leave and resume later.
			</div>
		{/if}

		{#if form && 'error' in form && form.error}
			<div
				role="alert"
				class="mt-3 flex items-center gap-2 rounded-xl border border-danger-border bg-danger-tint px-3 py-2 text-xs font-medium text-danger-ink"
			>
				<AlertTriangle size={14} />
				{form.error}
			</div>
		{/if}
	</div>

	<!-- Submit Confirmation Modal/Bar -->
	{#if confirmingSubmit}
		<section
			id="confirm-submit"
			aria-labelledby="confirm-submit-title"
			class="rounded-2xl border-2 border-primary bg-card p-5 shadow-md"
		>
			<h2
				id="confirm-submit-title"
				bind:this={confirmHeading}
				tabindex="-1"
				class="text-base font-bold text-foreground focus:outline-none"
			>
				Confirm final submission?
			</h2>
			<p class="mt-1 text-xs leading-relaxed text-muted-foreground">
				Submitting transitions this attempt from <code class="font-mono">draft</code> to
				<code class="font-mono">submitted</code> and locks your answers so your local reviewer
				agent can scan and evaluate it. You have answered
				<span class="font-mono font-semibold text-foreground">{answeredCount}</span>
				{exam.skill === 'writing' ? 'task(s)' : `of ${exam.question_count} question(s)`}.
			</p>
			<div class="mt-4 flex flex-wrap items-center gap-2">
				<form method="POST" action="?/submitSolution">
					<input type="hidden" name="submissionId" value={submissionId} />
					<input type="hidden" name="track" value={data.track} />
					<input type="hidden" name="elapsedSeconds" value={elapsedSeconds} />
					<input type="hidden" name="answersJson" value={answersJson} />
					<button
						type="submit"
						class="spring-press inline-flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground hover:bg-primary-hover"
					>
						<Send size={13} />
						Yes, submit &amp; queue for review
					</button>
				</form>
				<button
					type="button"
					onclick={closeConfirm}
					class="rounded-xl border border-border px-4 py-2 text-xs font-semibold text-foreground hover:bg-secondary"
				>
					Keep editing
				</button>
			</div>
		</section>
	{/if}

	<!-- Question Renderer Helper Snippet -->
	{#snippet questionInput(q: IeltsQuestion)}
		<div class="rounded-xl border border-border bg-background p-4">
			<div class="flex items-start justify-between gap-2">
				<p id="q-{q.id}-prompt" class="text-sm font-semibold text-foreground">
					<span class="mr-1.5 font-mono text-xs text-primary">Q{q.number}.</span>
					{q.prompt}
				</p>
				{#if q.wordLimit}
					<span
						class="shrink-0 rounded-full bg-secondary px-2 py-0.5 font-mono text-[10px] font-semibold text-muted-foreground"
					>
						{q.wordLimit}
					</span>
				{/if}
			</div>

			{#if q.instruction}
				<p id="q-{q.id}-instruction" class="mt-1 text-xs text-muted-foreground">{q.instruction}</p>
			{/if}

			{#if q.options && q.options.length > 0}
				<div
					role="radiogroup"
					aria-labelledby="q-{q.id}-prompt"
					aria-describedby={q.instruction ? `q-${q.id}-instruction` : undefined}
					class="mt-3 space-y-1.5"
				>
					{#each q.options as opt}
						<label
							class="flex cursor-pointer items-start gap-2.5 rounded-lg border px-3 py-2 text-xs transition {answers[
								q.id
							] === opt
								? 'border-primary bg-accent/50 font-semibold text-foreground'
								: 'border-border bg-card text-foreground hover:bg-secondary/60'}"
						>
							<input
								type="radio"
								name={`q-${q.id}`}
								value={opt}
								checked={answers[q.id] === opt}
								onchange={() => setAnswer(q.id, opt)}
								class="mt-0.5 accent-primary"
							/>
							<span>{opt}</span>
						</label>
					{/each}
				</div>
			{:else if q.kind === 'true_false_ng'}
				<div role="group" aria-labelledby="q-{q.id}-prompt" class="mt-3 flex flex-wrap gap-2">
					{#each ['TRUE', 'FALSE', 'NOT GIVEN'] as choice}
						<button
							type="button"
							aria-pressed={answers[q.id] === choice}
							onclick={() => setAnswer(q.id, choice)}
							class="rounded-lg border px-3 py-1.5 text-xs font-semibold transition {answers[
								q.id
							] === choice
								? 'border-primary bg-primary text-primary-foreground'
								: 'border-border bg-card text-foreground hover:bg-secondary'}"
						>
							{choice}
						</button>
					{/each}
				</div>
			{:else if q.kind === 'yes_no_ng'}
				<div role="group" aria-labelledby="q-{q.id}-prompt" class="mt-3 flex flex-wrap gap-2">
					{#each ['YES', 'NO', 'NOT GIVEN'] as choice}
						<button
							type="button"
							aria-pressed={answers[q.id] === choice}
							onclick={() => setAnswer(q.id, choice)}
							class="rounded-lg border px-3 py-1.5 text-xs font-semibold transition {answers[
								q.id
							] === choice
								? 'border-primary bg-primary text-primary-foreground'
								: 'border-border bg-card text-foreground hover:bg-secondary'}"
						>
							{choice}
						</button>
					{/each}
				</div>
			{:else}
				<input
					type="text"
					value={answers[q.id] ?? ''}
					oninput={(e) => setAnswer(q.id, e.currentTarget.value)}
					aria-labelledby="q-{q.id}-prompt"
					aria-describedby={q.instruction ? `q-${q.id}-instruction` : undefined}
					placeholder="Type your answer…"
					class="mt-3 w-full rounded-xl border border-input bg-card px-3 py-2 text-sm text-foreground focus:border-primary"
				/>
			{/if}
		</div>
	{/snippet}

	<!-- READING WORKSPACE -->
	{#if exam.payload.kind === 'reading'}
		<div class="rounded-2xl border border-border bg-card p-4 text-xs text-muted-foreground">
			{exam.payload.instructions}
		</div>

		<div role="group" aria-label="Reading passages" class="flex flex-wrap gap-2">
			{#each exam.payload.passages as passage, idx (passage.id)}
				<button
					type="button"
					aria-pressed={activeReadingTab === idx}
					onclick={() => (activeReadingTab = idx)}
					class="rounded-xl border px-3.5 py-2 text-xs font-semibold transition {activeReadingTab ===
					idx
						? 'border-primary bg-primary text-primary-foreground'
						: 'border-border bg-card text-foreground hover:bg-secondary'}"
				>
					{passage.label}: {passage.title}
				</button>
			{/each}
		</div>

		{const currentPassage = $derived(exam.payload.passages[activeReadingTab] ?? exam.payload.passages[0])}
		{#if currentPassage}
			<div class="grid gap-6 lg:grid-cols-2">
				<!-- Passage Pane: it scrolls on its own, so keyboard users need to be able to focus it (WCAG 2.1.1). -->
				<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
				<article
					tabindex="0"
					aria-labelledby="passage-title"
					class="max-h-[72vh] overflow-y-auto rounded-2xl border border-border bg-card p-6"
				>
					<p class="text-xs font-semibold uppercase tracking-wide text-primary">
						{currentPassage.label}
					</p>
					<h2 id="passage-title" class="mt-1 text-xl font-extrabold tracking-tight text-foreground">
						{currentPassage.title}
					</h2>
					{#if currentPassage.subtitle}
						<p class="mt-1 text-sm italic text-muted-foreground">{currentPassage.subtitle}</p>
					{/if}
					<div class="mt-4 space-y-4 text-sm leading-7 text-foreground">
						{#each currentPassage.paragraphs as para}
							<p>{para}</p>
						{/each}
					</div>
				</article>

				<!-- Questions Pane -->
				<div
					class="max-h-[72vh] space-y-3 overflow-y-auto rounded-2xl border border-border bg-card p-5"
				>
					<h3 class="text-sm font-bold text-foreground">
						Questions ({currentPassage.questions.length})
					</h3>
					{#each currentPassage.questions as q (q.id)}
						{@render questionInput(q)}
					{/each}
				</div>
			</div>
		{/if}
	{/if}

	<!-- WRITING WORKSPACE -->
	{#if exam.payload.kind === 'writing'}
		<div class="rounded-2xl border border-border bg-card p-4 text-xs text-muted-foreground">
			{exam.payload.instructions}
		</div>

		<div class="space-y-6">
			{#each exam.payload.tasks as task (task.id)}
				{const text = $derived(answers[task.id] ?? '')}
				{const wc = $derived(countWords(text))}
				{const meetsMin = $derived(wc >= task.minWords)}
				<section class="rounded-2xl border border-border bg-card p-5 sm:p-6">
					<div class="flex flex-wrap items-start justify-between gap-3">
						<div>
							<h2
								id="task-{task.id}-title"
								class="inline-block rounded-full bg-accent px-2.5 py-0.5 text-[11px] font-semibold text-accent-foreground"
							>
								{task.title} · ~{task.recommendedMinutes} min
							</h2>
							<p class="mt-1 text-xs text-muted-foreground">{task.weightNote}</p>
						</div>
						<div
							id="task-{task.id}-count"
							class="rounded-xl border px-3 py-1.5 font-mono text-xs font-bold {meetsMin
								? 'border-ok-border bg-ok-tint text-ok-ink'
								: 'border-warn-border bg-warn-tint text-warn-ink'}"
						>
							{wc} / {task.minWords}+ words<span class="sr-only">
								{meetsMin ? ', minimum reached' : ', below minimum'}</span
							>
						</div>
					</div>

					<div class="mt-4 rounded-xl border border-border bg-background p-4 text-sm leading-6 text-foreground">
						<p id="task-{task.id}-prompt" class="whitespace-pre-line font-medium">{task.prompt}</p>
						{#if task.visualDataSummary}
							<div class="mt-3 rounded-lg border border-border bg-card p-3 font-mono text-xs whitespace-pre-line text-muted-foreground">
								{task.visualDataSummary}
							</div>
						{/if}
						{#if task.bulletPoints && task.bulletPoints.length > 0}
							<ul class="mt-3 list-disc space-y-1 pl-5 text-xs text-foreground">
								{#each task.bulletPoints as bp}
									<li>{bp}</li>
								{/each}
							</ul>
						{/if}
					</div>

					{#if task.antiTemplateReminder}
						<p class="mt-2.5 text-[11px] text-muted-foreground">
							<strong>2026–2027 Marking Tip:</strong> {task.antiTemplateReminder}
						</p>
					{/if}

					<textarea
						rows={task.id === 'task2' ? 14 : 10}
						value={text}
						oninput={(e) => setAnswer(task.id, e.currentTarget.value)}
						aria-labelledby="task-{task.id}-title"
						aria-describedby="task-{task.id}-prompt task-{task.id}-count"
						placeholder={`Write your ${task.title} response here (at least ${task.minWords} words)…`}
						class="mt-4 w-full rounded-xl border border-input bg-background p-4 text-sm leading-7 text-foreground focus:border-primary"
					></textarea>
				</section>
			{/each}
		</div>
	{/if}

	<!-- LISTENING WORKSPACE -->
	{#if exam.payload.kind === 'listening'}
		<div class="rounded-2xl border border-border bg-card p-4 text-xs text-muted-foreground">
			<p>{exam.payload.instructions}</p>
			{#if exam.payload.reviewMinutesNote}
				<p class="mt-1 font-semibold text-foreground">{exam.payload.reviewMinutesNote}</p>
			{/if}
		</div>

		<div role="group" aria-label="Listening parts" class="flex flex-wrap gap-2">
			{#each exam.payload.parts as part, idx (part.id)}
				<button
					type="button"
					aria-pressed={activeListeningTab === idx}
					onclick={() => {
						stopSpeech();
						activeListeningTab = idx;
					}}
					class="rounded-xl border px-3.5 py-2 text-xs font-semibold transition {activeListeningTab ===
					idx
						? 'border-primary bg-primary text-primary-foreground'
						: 'border-border bg-card text-foreground hover:bg-secondary'}"
				>
					Part {part.partNumber}: {part.title}
				</button>
			{/each}
		</div>

		{const currentPart = $derived(exam.payload.parts[activeListeningTab] ?? exam.payload.parts[0])}
		{#if currentPart}
			<div class="space-y-4">
				<div class="rounded-2xl border border-border bg-card p-5">
					<p class="text-xs font-semibold uppercase tracking-wide text-primary">
						Part {currentPart.partNumber}
					</p>
					<h2 class="mt-1 text-lg font-bold text-foreground">{currentPart.title}</h2>
					<p class="mt-1 text-xs text-muted-foreground">{currentPart.context}</p>

					<div class="mt-4">
						{#if currentPart.audioUrl}
							<audio controls src={currentPart.audioUrl} class="w-full"></audio>
						{:else}
							<div
								class="flex flex-wrap items-center gap-3 rounded-xl border border-border bg-background p-3.5"
							>
								{#if speakingPartId === currentPart.id}
									<button
										type="button"
										onclick={stopSpeech}
										class="inline-flex items-center gap-1.5 rounded-xl bg-danger px-3.5 py-2 text-xs font-semibold text-destructive-foreground"
									>
										<Square size={13} />
										Stop audio
									</button>
								{:else}
									<button
										type="button"
										onclick={() => playListeningScript(currentPart)}
										class="spring-press inline-flex items-center gap-1.5 rounded-xl bg-primary px-3.5 py-2 text-xs font-semibold text-primary-foreground hover:bg-primary-hover"
									>
										<Volume2 size={14} />
										Play Part {currentPart.partNumber} audio (Browser TTS)
									</button>
								{/if}
								<span class="text-xs text-muted-foreground">
									Synthesized from the structured recording script when no MP3 URL is attached.
								</span>
							</div>
						{/if}
					</div>
				</div>

				<div class="space-y-3 rounded-2xl border border-border bg-card p-5">
					<h3 class="text-sm font-bold text-foreground">
						Part {currentPart.partNumber} Questions ({currentPart.questions.length})
					</h3>
					{#each currentPart.questions as q (q.id)}
						{@render questionInput(q)}
					{/each}
				</div>
			</div>
		{/if}
	{/if}
</div>

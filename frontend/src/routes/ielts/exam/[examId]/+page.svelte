<script lang="ts">
	import { browser } from '$app/env';
	import { deserialize } from '$app/forms';
	import { onMount, untrack } from 'svelte';
	import { countWords, formatDifficulty } from '#lib/ielts/validation.ts';
	import { getDetectedStructureLabel } from '#lib/ielts/writing-structures.ts';
	import ExamHeader from '#lib/components/ielts/ExamHeader.svelte';
	import QuestionNavigator, { type NavQuestionItem } from '#lib/components/ielts/QuestionNavigator.svelte';
	import PassagePane, { type HighlightRange } from '#lib/components/ielts/PassagePane.svelte';
	import QuestionRenderer from '#lib/components/ielts/QuestionRenderer.svelte';
	import NotesDrawer from '#lib/components/ielts/NotesDrawer.svelte';
	import { Lightbulb } from '@lucide/svelte';
	import ListeningAudioPlayer from '#lib/components/ielts/ListeningAudioPlayer.svelte';
	import WritingStructureGuide from '#lib/components/ielts/WritingStructureGuide.svelte';
	import WritingVisual from '#lib/components/ielts/WritingVisual.svelte';

	let { data, form } = $props();

	const exam = $derived(data.exam);
	const payload = $derived(exam.payload);
	const difficultyLabel = $derived(formatDifficulty(exam.difficulty_min, exam.difficulty_max));

	let submissionId = $state(untrack(() => data.draftSubmission?.id ?? ''));
	let answers = $state<Record<string, string>>(untrack(() => ({ ...(data.draftSubmission?.answers ?? {}) })));
	let elapsedSeconds = $state(untrack(() => data.draftSubmission?.elapsed_seconds ?? 0));
	let timerPaused = $state(false);
	let allowOvertime = $state(false);
	let timerAnnouncement = $state('');
	let autoSubmittedAtZero = false;
	let flagged = $state<Record<string, boolean>>({});
	let highlightsByPassage = $state<Record<string, HighlightRange[]>>({});
	let notes = $state('');
	let notesOpen = $state(false);
	let structureOpen = $state<Record<string, boolean>>({ task1: true });

	let activeReadingTab = $state(0);
	let activeListeningPart = $state(0);
	let mobileReadingPane = $state<'passage' | 'questions'>('passage');
	let activeQuestionId = $state('');

	let saving = $state(false);
	let submitting = $state(false);
	let saveStatusText = $state('');
	let confirmSubmitOpen = $state(false);
	let submitFormEl: HTMLFormElement | undefined = $state();
	let submitAnswersJson = $state('{}');
	let autosaveTimer: ReturnType<typeof setTimeout> | undefined;
	let localBackupTimer: ReturnType<typeof setTimeout> | undefined;
	let inFlightSave: Promise<void> | null = null;

	const storageKey = $derived(`ielts:v1:${data.userId}:${exam.id}:draft`);

	const totalDurationSeconds = $derived(exam.duration_minutes * 60);
	const remainingSeconds = $derived(Math.max(0, totalDurationSeconds - elapsedSeconds));
	const overtimeSeconds = $derived(Math.max(0, elapsedSeconds - totalDurationSeconds));
	const isLowTime = $derived(remainingSeconds <= 300);
	const remainingLabel = $derived.by(() => {
		if (allowOvertime && overtimeSeconds > 0) {
			const m = Math.floor(overtimeSeconds / 60);
			const s = overtimeSeconds % 60;
			return `+${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
		}
		const m = Math.floor(remainingSeconds / 60);
		const s = remainingSeconds % 60;
		return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
	});

	const navItems = $derived.by((): NavQuestionItem[] => {
		if (payload.kind === 'reading') {
			return payload.passages.flatMap((p, idx) =>
				p.questions.map((q) => ({ id: q.id, number: q.number, sectionIndex: idx }))
			);
		}
		if (payload.kind === 'listening') {
			return payload.parts.flatMap((p, idx) =>
				p.questions.map((q) => ({ id: q.id, number: q.number, sectionIndex: idx }))
			);
		}
		return [];
	});

	function persistLocalBackupNow() {
		if (!browser) return;
		try {
			localStorage.setItem(
				storageKey,
				JSON.stringify({ answers, flagged, highlightsByPassage, notes, updatedAt: Date.now() })
			);
		} catch {
			// Ignore storage quota errors
		}
	}

	function persistLocalBackup() {
		if (!browser) return;
		clearTimeout(localBackupTimer);
		localBackupTimer = setTimeout(() => persistLocalBackupNow(), 300);
	}

	function saveDraftToServer(): Promise<void> {
		if (!browser || submitting) return Promise.resolve();
		if (inFlightSave) return inFlightSave;
		const run = (async () => {
			saving = true;
			saveStatusText = 'Saving...';
			try {
				const fd = new FormData();
				fd.set('submissionId', submissionId);
				fd.set('track', data.track);
				fd.set('elapsedSeconds', String(elapsedSeconds));
				fd.set('answersJson', JSON.stringify(answers));
				const res = await fetch('?/saveDraft', {
					method: 'POST',
					body: fd,
					headers: { accept: 'application/json' }
				});
				if (!res.ok) throw new Error('Network error');
				const actionResult = deserialize(await res.text());
				if (actionResult.type === 'success') {
					const returnedId = actionResult.data?.submissionId;
					if (typeof returnedId === 'string' && returnedId.length > 0) {
						submissionId = returnedId;
					}
				} else {
					throw new Error('Save failed');
				}
				const nowStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
				saveStatusText = `Saved ${nowStr}`;
			} catch {
				saveStatusText = 'Saved locally — offline';
			} finally {
				saving = false;
				inFlightSave = null;
			}
		})();
		inFlightSave = run;
		return run;
	}

	function scheduleAutosave() {
		persistLocalBackup();
		clearTimeout(autosaveTimer);
		autosaveTimer = setTimeout(() => {
			void saveDraftToServer();
		}, 15_000);
	}

	function handleAnswer(questionId: string, value: string) {
		answers = { ...answers, [questionId]: value };
		activeQuestionId = questionId;
		scheduleAutosave();
	}

	function toggleFlag(questionId: string) {
		flagged = { ...flagged, [questionId]: !flagged[questionId] };
		persistLocalBackup();
	}

	function jumpToQuestion(item: NavQuestionItem) {
		activeQuestionId = item.id;
		if (payload.kind === 'reading') {
			activeReadingTab = item.sectionIndex;
			mobileReadingPane = 'questions';
		} else if (payload.kind === 'listening') {
			activeListeningPart = item.sectionIndex;
		}
		requestAnimationFrame(() => {
			const el = document.getElementById(`q-item-${item.id}`);
			const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
			el?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'center' });
			const input = document.getElementById(`input-${item.id}`);
			input?.focus();
		});
	}

	function handleKeydown(e: KeyboardEvent) {
		if (e.key === 'Escape') {
			notesOpen = false;
			confirmSubmitOpen = false;
			return;
		}
		if (!e.altKey || navItems.length === 0) return;
		const key = e.key.toLowerCase();
		if (key === 'n' || key === 'p') {
			e.preventDefault();
			const idx = navItems.findIndex((i) => i.id === activeQuestionId);
			const nextIdx =
				key === 'n'
					? (idx + 1) % navItems.length
					: (idx - 1 + navItems.length) % navItems.length;
			jumpToQuestion(navItems[nextIdx]);
		} else if (key === 'f' && activeQuestionId) {
			e.preventDefault();
			toggleFlag(activeQuestionId);
		}
	}

	async function triggerFinalSubmit() {
		if (submitting) return;
		submitting = true;
		clearTimeout(autosaveTimer);
		clearTimeout(localBackupTimer);
		if (inFlightSave) {
			await inFlightSave;
		}
		submitAnswersJson = JSON.stringify(answers);
		confirmSubmitOpen = false;
		if (browser) {
			try {
				localStorage.removeItem(storageKey);
			} catch {
				// Ignore storage cleanup errors
			}
		}
		requestAnimationFrame(() => submitFormEl?.requestSubmit());
	}

	onMount(() => {
		try {
			const raw = localStorage.getItem(storageKey);
			if (raw) {
				const parsed = JSON.parse(raw);
				const serverUpdatedMs = data.draftSubmission?.updated_at
					? Date.parse(data.draftSubmission.updated_at)
					: 0;
				if (
					parsed.answers &&
					typeof parsed.answers === 'object' &&
					typeof parsed.updatedAt === 'number' &&
					parsed.updatedAt > serverUpdatedMs
				) {
					answers = { ...answers, ...parsed.answers };
				}
				if (parsed.flagged) flagged = parsed.flagged;
				if (parsed.highlightsByPassage) highlightsByPassage = parsed.highlightsByPassage;
				if (typeof parsed.notes === 'string') notes = parsed.notes;
			}
		} catch {
			// Ignore malformed local backup
		}

		const tick = setInterval(() => {
			if (timerPaused) return;
			elapsedSeconds += 1;
			const rem = totalDurationSeconds - elapsedSeconds;
			if (rem === 300) {
				timerAnnouncement = '5 minutes remaining.';
			} else if (rem === 60) {
				timerAnnouncement = '1 minute remaining.';
			} else if (rem === 0) {
				timerAnnouncement = allowOvertime
					? 'Time elapsed. Overtime counter started.'
					: 'Time is up. Submitting your exam.';
				if (!allowOvertime && !autoSubmittedAtZero) {
					autoSubmittedAtZero = true;
					void triggerFinalSubmit();
				}
			}
		}, 1000);

		const onVis = () => {
			if (document.visibilityState === 'hidden') {
				persistLocalBackupNow();
			}
		};
		document.addEventListener('visibilitychange', onVis);

		return () => {
			clearInterval(tick);
			clearTimeout(autosaveTimer);
			clearTimeout(localBackupTimer);
			document.removeEventListener('visibilitychange', onVis);
		};
	});
</script>

<svelte:window onkeydown={handleKeydown} />

<svelte:head>
	<title>{exam.title} — IELTS Exam</title>
</svelte:head>

<div class="flex min-h-dvh flex-col bg-background text-foreground">
	<ExamHeader
		title={exam.title}
		skillLabel={exam.skill}
		trackLabel={data.track}
		{difficultyLabel}
		{remainingLabel}
		{isLowTime}
		{timerPaused}
		{allowOvertime}
		{timerAnnouncement}
		{saveStatusText}
		{notesOpen}
		{saving}
		onTogglePause={() => (timerPaused = !timerPaused)}
		onToggleOvertime={() => (allowOvertime = !allowOvertime)}
		onToggleNotes={() => (notesOpen = !notesOpen)}
		onSaveDraft={() => void saveDraftToServer()}
		onSubmitClick={() => (confirmSubmitOpen = true)}
	/>

	{#if form?.error}
		<div class="mx-auto mt-3 w-full max-w-[1440px] px-4 sm:px-6">
			<p role="alert" class="rounded-xl border border-danger-border bg-danger-tint px-4 py-2.5 text-xs font-medium text-danger">
				{form.error}
			</p>
		</div>
	{/if}

	<main id="main-content" class="mx-auto w-full max-w-[1440px] flex-1 px-4 py-4 sm:px-6">
		{#if payload.kind === 'reading'}
			{const currentPassage = $derived(payload.passages[activeReadingTab])}
			<div class="mb-3 flex flex-wrap items-center justify-between gap-2">
				<div class="flex flex-wrap gap-1.5" role="tablist" aria-label="Reading passages">
					{#each payload.passages as p, idx (p.id)}
						<button
							type="button"
							role="tab"
							aria-selected={activeReadingTab === idx}
							onclick={() => (activeReadingTab = idx)}
							class="min-h-11 rounded-xl border px-3.5 text-xs font-semibold transition {activeReadingTab === idx
								? 'border-primary bg-primary text-primary-foreground'
								: 'border-border bg-card text-foreground hover:bg-secondary'}"
						>
							{p.label}
						</button>
					{/each}
				</div>

				<!-- Mobile single-scroll toggle -->
				<div class="inline-flex rounded-xl border border-border bg-card p-1 lg:hidden" role="group" aria-label="Mobile view toggle">
					<button
						type="button"
						aria-pressed={mobileReadingPane === 'passage'}
						onclick={() => (mobileReadingPane = 'passage')}
						class="min-h-11 rounded-lg px-3 text-xs font-semibold sm:min-h-9 {mobileReadingPane === 'passage'
							? 'bg-primary text-primary-foreground'
							: 'text-muted-foreground'}"
					>
						Passage
					</button>
					<button
						type="button"
						aria-pressed={mobileReadingPane === 'questions'}
						onclick={() => (mobileReadingPane = 'questions')}
						class="min-h-11 rounded-lg px-3 text-xs font-semibold sm:min-h-9 {mobileReadingPane === 'questions'
							? 'bg-primary text-primary-foreground'
							: 'text-muted-foreground'}"
					>
						Questions ({currentPassage.questions.length})
					</button>
				</div>
			</div>

			<div class="grid gap-4 lg:grid-cols-2">
				<div class={mobileReadingPane === 'passage' ? 'block' : 'hidden lg:block'}>
					<PassagePane
						passage={currentPassage}
						highlights={highlightsByPassage[currentPassage.id] ?? []}
						onAddHighlight={(range) => {
							highlightsByPassage = {
								...highlightsByPassage,
								[currentPassage.id]: [...(highlightsByPassage[currentPassage.id] ?? []), range]
							};
							persistLocalBackup();
						}}
						onClearHighlights={() => {
							highlightsByPassage = { ...highlightsByPassage, [currentPassage.id]: [] };
							persistLocalBackup();
						}}
					/>
				</div>

				<div class={mobileReadingPane === 'questions' ? 'block' : 'hidden lg:block'}>
					<QuestionRenderer
						questions={currentPassage.questions}
						questionGroups={currentPassage.questionGroups}
						{answers}
						{flagged}
						onAnswer={handleAnswer}
						onToggleFlag={toggleFlag}
						onFocusQuestion={(id) => (activeQuestionId = id)}
					/>
				</div>
			</div>
		{:else if payload.kind === 'listening'}
			{const currentPart = $derived(payload.parts[activeListeningPart])}
			<div class="space-y-4">
				<div class="flex flex-wrap gap-1.5" role="tablist" aria-label="Listening parts">
					{#each payload.parts as part, idx (part.id)}
						<button
							type="button"
							role="tab"
							aria-selected={activeListeningPart === idx}
							onclick={() => (activeListeningPart = idx)}
							class="min-h-11 rounded-xl border px-3.5 text-xs font-semibold transition {activeListeningPart === idx
								? 'border-primary bg-primary text-primary-foreground'
								: 'border-border bg-card text-foreground hover:bg-secondary'}"
						>
							Part {part.partNumber}
						</button>
					{/each}
				</div>

				{#key currentPart.id}
					<ListeningAudioPlayer part={currentPart} />
				{/key}

				<QuestionRenderer
					questions={currentPart.questions}
					questionGroups={currentPart.questionGroups}
					{answers}
					{flagged}
					onAnswer={handleAnswer}
					onToggleFlag={toggleFlag}
					onFocusQuestion={(id) => (activeQuestionId = id)}
				/>
			</div>
		{:else}
			<div class="space-y-6">
				{#each payload.tasks as task (task.id)}
					{const text = $derived(answers[task.id] ?? '')}
					{const words = $derived(countWords(text))}
					<section class="rounded-2xl border border-border bg-card p-5">
						<div class="flex flex-wrap items-start justify-between gap-2 border-b border-border pb-3">
							<div>
								<h2 class="text-base font-bold text-foreground">{task.title}</h2>
								<p class="mt-0.5 text-xs text-muted-foreground">
									Recommended {task.recommendedMinutes} min · Minimum {task.minWords} words · {task.weightNote}
								</p>
							</div>
							<div class="flex flex-wrap items-center gap-2">
								<button
									type="button"
									aria-expanded={Boolean(structureOpen[task.id])}
									aria-controls="writing-structure-{task.id}"
									onclick={() =>
										(structureOpen = {
											...structureOpen,
											[task.id]: !structureOpen[task.id]
										})}
									class="spring-press inline-flex min-h-11 items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition sm:min-h-9 sm:py-1 {structureOpen[task.id]
										? 'border-primary bg-primary text-primary-foreground'
										: 'border-border bg-background text-primary hover:bg-accent'}"
								>
									<Lightbulb size={14} strokeWidth={2} aria-hidden="true" />
									{structureOpen[task.id]
										? 'Hide structure'
										: `Structure: ${getDetectedStructureLabel(task, data.track)}`}
								</button>
								<span
									class="tabular rounded-full px-3 py-1 font-mono text-xs font-semibold {words >= task.minWords
										? 'bg-ok-tint text-ok-ink'
										: 'bg-warn-tint text-warn-ink'}"
								>
									{words} / {task.minWords} words
								</span>
							</div>
						</div>

						<p class="mt-4 max-w-[75ch] whitespace-pre-line text-sm leading-relaxed text-foreground">
							{task.prompt}
						</p>

						{#if task.visual}
							<WritingVisual visual={task.visual} fallbackSummary={task.visualDataSummary ?? ''} />
						{:else if task.visualDataSummary}
							<div class="mt-3 rounded-xl bg-secondary/40 p-3.5 text-xs leading-relaxed text-foreground">
								<p class="font-semibold text-muted-foreground">Visual data summary</p>
								<p class="mt-1 whitespace-pre-line">{task.visualDataSummary}</p>
							</div>
						{/if}

						{#if task.bulletPoints && task.bulletPoints.length > 0}
							<ul class="mt-3 list-disc space-y-1 pl-5 text-sm text-foreground">
								{#each task.bulletPoints as bp}
									<li>{bp}</li>
								{/each}
							</ul>
						{/if}

						<WritingStructureGuide {task} track={data.track} open={Boolean(structureOpen[task.id])} />

						<textarea
							aria-label={task.title}
							rows={task.id === 'task2' ? 14 : 10}
							value={text}
							oninput={(e) => handleAnswer(task.id, (e.currentTarget as HTMLTextAreaElement).value)}
							placeholder={`Write your ${task.title} response here...`}
							class="mt-4 w-full rounded-xl border border-input bg-background p-3.5 text-base leading-relaxed text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none sm:text-sm"
						></textarea>
					</section>
				{/each}
			</div>
		{/if}
	</main>

	<QuestionNavigator
		items={navItems}
		{answers}
		{flagged}
		{activeQuestionId}
		onSelect={jumpToQuestion}
	/>

	<NotesDrawer
		open={notesOpen}
		bind:notes
		onClose={() => {
			notesOpen = false;
			persistLocalBackup();
		}}
	/>

	<form bind:this={submitFormEl} method="POST" action="?/submitSolution" class="hidden">
		<input type="hidden" name="submissionId" value={submissionId} />
		<input type="hidden" name="track" value={data.track} />
		<input type="hidden" name="elapsedSeconds" value={elapsedSeconds} />
		<input type="hidden" name="answersJson" value={submitAnswersJson} />
	</form>

	{#if confirmSubmitOpen}
		<div
			role="dialog"
			aria-modal="true"
			aria-labelledby="confirm-submit-title"
			class="fixed inset-0 z-50 flex items-center justify-center bg-foreground/40 p-4"
		>
			<div class="w-full max-w-md rounded-2xl border border-border bg-card p-5 shadow-lg">
				<h2 id="confirm-submit-title" class="text-base font-bold text-foreground">
					Submit exam for review?
				</h2>
				<p class="mt-2 text-sm text-muted-foreground">
					Once submitted, your answers are locked and queued for band scoring and structured feedback.
				</p>
				<div class="mt-5 flex justify-end gap-2">
					<button
						type="button"
						onclick={() => (confirmSubmitOpen = false)}
						class="min-h-11 rounded-xl border border-border bg-background px-4 text-xs font-semibold text-foreground hover:bg-secondary"
					>
						Keep editing
					</button>
					<button
						type="button"
						disabled={submitting}
						onclick={triggerFinalSubmit}
						class="min-h-11 rounded-xl bg-primary px-4 text-xs font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-60"
					>
						{submitting ? 'Submitting...' : 'Confirm & submit'}
					</button>
				</div>
			</div>
		</div>
	{/if}
</div>

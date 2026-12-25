<script lang="ts">
	import { ArrowLeft, Clock, Pause, Play, StickyNote, Save, Send } from '@lucide/svelte';

	let {
		title,
		skillLabel,
		trackLabel,
		difficultyLabel = null,
		remainingLabel,
		isLowTime = false,
		timerPaused = false,
		allowOvertime = false,
		timerAnnouncement = '',
		saveStatusText = '',
		notesOpen = false,
		saving = false,
		onTogglePause,
		onToggleOvertime,
		onToggleNotes,
		onSaveDraft,
		onSubmitClick
	}: {
		title: string;
		skillLabel: string;
		trackLabel: string;
		difficultyLabel?: string | null;
		remainingLabel: string;
		isLowTime?: boolean;
		timerPaused?: boolean;
		allowOvertime?: boolean;
		timerAnnouncement?: string;
		saveStatusText?: string;
		notesOpen?: boolean;
		saving?: boolean;
		onTogglePause: () => void;
		onToggleOvertime?: () => void;
		onToggleNotes: () => void;
		onSaveDraft: () => void;
		onSubmitClick: () => void;
	} = $props();
</script>

<header class="sticky top-0 z-30 border-b border-border bg-card/95 pt-[env(safe-area-inset-top)] backdrop-blur-sm print:hidden">
	<div class="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-2 px-4 py-2.5 sm:px-6 [@media(max-height:520px)]:py-1">
		<div class="flex min-w-0 items-center gap-3">
			<a
				href="/ielts"
				class="inline-flex min-h-11 items-center gap-1.5 rounded-xl px-2.5 text-xs font-semibold text-muted-foreground hover:bg-secondary hover:text-foreground"
			>
				<ArrowLeft size={15} />
				<span class="hidden sm:inline">IELTS Hub</span>
			</a>
			<div class="min-w-0">
				<h1 class="truncate text-sm font-bold tracking-tight text-foreground sm:text-base">
					{title}
				</h1>
				<div class="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
					<span class="capitalize">{skillLabel}</span>
					<span>·</span>
					<span class="capitalize">{trackLabel}</span>
					{#if difficultyLabel}
						<span>·</span>
						<span class="tabular font-mono font-medium text-foreground">{difficultyLabel}</span>
					{/if}
				</div>
			</div>
		</div>

		<div class="flex flex-wrap items-center gap-2">
			{#if timerAnnouncement}
				<span role="status" aria-live="polite" class="sr-only">{timerAnnouncement}</span>
			{/if}

			{#if saveStatusText}
				<span
					role="status"
					aria-live="polite"
					class="sr-only text-xs text-muted-foreground md:not-sr-only md:inline"
				>
					{saveStatusText}
				</span>
			{/if}

			{#if onToggleOvertime}
				<button
					type="button"
					onclick={onToggleOvertime}
					aria-pressed={allowOvertime}
					title="Allow editing past 00:00 instead of auto-submitting"
					class="hidden min-h-11 items-center rounded-xl border px-2.5 text-xs font-semibold transition sm:inline-flex {allowOvertime
						? 'border-primary bg-accent text-accent-foreground'
						: 'border-border bg-background text-muted-foreground hover:bg-secondary hover:text-foreground'}"
				>
					{allowOvertime ? 'Untimed' : 'Timed'}
				</button>
			{/if}

			<div
				class="flex items-center gap-1 rounded-xl border px-2 py-0.5 {isLowTime
					? 'border-danger-border bg-danger-tint text-danger'
					: 'border-border bg-background text-foreground'}"
			>
				<Clock size={14} class="ml-1 shrink-0" />
				<span class="tabular font-mono text-sm font-bold">{remainingLabel}</span>
				<button
					type="button"
					onclick={onTogglePause}
					aria-label={timerPaused ? 'Resume timer' : 'Pause timer'}
					class="inline-flex h-11 w-11 items-center justify-center rounded-lg text-muted-foreground hover:bg-secondary hover:text-foreground"
				>
					{#if timerPaused}
						<Play size={14} />
					{:else}
						<Pause size={14} />
					{/if}
				</button>
			</div>

			<button
				type="button"
				onclick={onToggleNotes}
				aria-pressed={notesOpen}
				aria-label="Toggle notes scratchpad"
				class="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-border bg-background px-3 text-xs font-semibold transition {notesOpen
					? 'border-primary bg-accent text-accent-foreground'
					: 'text-foreground hover:bg-secondary'}"
			>
				<StickyNote size={14} />
				<span class="hidden sm:inline">Notes</span>
			</button>

			<button
				type="button"
				disabled={saving}
				onclick={onSaveDraft}
				aria-label={saving ? 'Saving draft' : 'Save draft'}
				class="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-border-strong bg-background px-3 text-xs font-semibold text-foreground hover:bg-secondary disabled:opacity-60"
			>
				<Save size={14} />
				<span class="hidden sm:inline">{saving ? 'Saving...' : 'Save draft'}</span>
			</button>

			<button
				type="button"
				onclick={onSubmitClick}
				class="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-primary px-3.5 text-xs font-semibold text-primary-foreground hover:bg-primary/90"
			>
				<Send size={14} />
				<span>Submit</span>
			</button>
		</div>
	</div>
</header>

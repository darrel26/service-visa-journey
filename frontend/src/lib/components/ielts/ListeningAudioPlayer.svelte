<script lang="ts">
	import type { ListeningPart } from '#lib/ielts/types.ts';
	import { Volume2, Square, Play, RotateCcw } from '@lucide/svelte';

	let {
		part,
		examMode = $bindable(true)
	}: {
		part: ListeningPart;
		examMode?: boolean;
	} = $props();

	let audioEl: HTMLAudioElement | undefined = $state();
	let playedOnce = $state(false);
	let speaking = $state(false);

	function playTtsFallback() {
		if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
		window.speechSynthesis.cancel();
		const text = part.scriptSegments.map((s) => `${s.speaker}: ${s.text}`).join('. ');
		const utter = new SpeechSynthesisUtterance(text);
		utter.lang = 'en-GB';
		utter.rate = 0.96;
		utter.onend = () => {
			speaking = false;
			playedOnce = true;
		};
		utter.onerror = () => {
			speaking = false;
		};
		speaking = true;
		window.speechSynthesis.speak(utter);
	}

	function stopTts() {
		if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
			window.speechSynthesis.cancel();
		}
		speaking = false;
	}

	function handleAudioEnded() {
		playedOnce = true;
	}

	function replayAudio() {
		if (!audioEl) return;
		audioEl.currentTime = 0;
		void audioEl.play();
	}
</script>

<div class="rounded-2xl border border-border bg-card p-4">
	<div class="flex flex-wrap items-center justify-between gap-2">
		<div>
			<p class="text-sm font-bold text-foreground">Part {part.partNumber}: {part.title}</p>
			<p class="text-xs text-muted-foreground">{part.context}</p>
		</div>

		<div class="inline-flex rounded-xl border border-border bg-background p-0.5 text-xs">
			<button
				type="button"
				aria-pressed={examMode}
				onclick={() => (examMode = true)}
				class="min-h-9 rounded-lg px-2.5 font-semibold {examMode
					? 'bg-primary text-primary-foreground'
					: 'text-muted-foreground hover:text-foreground'}"
			>
				Exam (1x)
			</button>
			<button
				type="button"
				aria-pressed={!examMode}
				onclick={() => (examMode = false)}
				class="min-h-9 rounded-lg px-2.5 font-semibold {!examMode
					? 'bg-primary text-primary-foreground'
					: 'text-muted-foreground hover:text-foreground'}"
			>
				Practice
			</button>
		</div>
	</div>

	<div class="mt-3">
		{#if part.audioUrl}
			{#if examMode && playedOnce}
				<p class="text-xs text-muted-foreground">
					Audio played once (exam mode). Switch to Practice mode to replay.
				</p>
			{:else}
				<div class="flex flex-wrap items-center gap-2">
					<audio
						bind:this={audioEl}
						src={part.audioUrl}
						controls={!examMode}
						onended={handleAudioEnded}
						class="w-full max-w-md"
					></audio>
					{#if examMode}
						<button
							type="button"
							onclick={() => audioEl?.play()}
							class="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-primary px-3.5 text-xs font-semibold text-primary-foreground"
						>
							<Play size={14} />
							Play Part {part.partNumber}
						</button>
					{:else}
						<button
							type="button"
							onclick={replayAudio}
							class="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-border bg-background px-3 text-xs font-semibold text-foreground hover:bg-secondary"
						>
							<RotateCcw size={14} />
							Replay
						</button>
					{/if}
				</div>
			{/if}
		{:else}
			<div class="flex flex-wrap items-center gap-2">
				{#if speaking}
					<button
						type="button"
						onclick={stopTts}
						class="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-danger px-3.5 text-xs font-semibold text-white"
					>
						<Square size={13} />
						Stop browser speech
					</button>
				{:else}
					<button
						type="button"
						disabled={examMode && playedOnce}
						onclick={playTtsFallback}
						class="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-primary px-3.5 text-xs font-semibold text-primary-foreground disabled:opacity-50"
					>
						<Volume2 size={14} />
						{examMode && playedOnce ? 'Played (Exam mode)' : 'Play audio (browser TTS fallback)'}
					</button>
				{/if}
				<span class="text-xs text-muted-foreground">
					No pre-rendered MP3 attached; using browser speech synthesis.
				</span>
			</div>
		{/if}
	</div>
</div>

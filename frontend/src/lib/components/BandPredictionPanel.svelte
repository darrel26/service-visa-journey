<script lang="ts">
	import { enhance } from '$app/forms';
	import type { Prediction, PredictionSkill } from '#lib/ielts/prediction.ts';
	import { BookOpen, PenTool, Headphones, Mic, Info, Target } from '@lucide/svelte';

	let {
		prediction,
		trackLabel,
		targetError = null
	}: { prediction: Prediction; trackLabel: string; targetError?: string | null } = $props();

	const skillMeta: Record<PredictionSkill, { label: string; icon: typeof BookOpen }> = {
		reading: { label: 'Reading', icon: BookOpen },
		writing: { label: 'Writing', icon: PenTool },
		listening: { label: 'Listening', icon: Headphones }
	};
	const skills: PredictionSkill[] = ['reading', 'writing', 'listening'];
	const cards = $derived(skills.map((skill) => ({ skill, est: prediction.skills[skill], meta: skillMeta[skill] })));

	const fmt = (n: number) => n.toFixed(1);
	const stateLabel = { none: 'Not placed', provisional: 'Provisional', established: 'Established' } as const;

	const placementText = $derived(
		prediction.reviewedSkills >= prediction.totalSkills
			? null
			: `${prediction.reviewedSkills} of ${prediction.totalSkills} skills have a reviewed exam. Take and submit one exam in each skill to get your predicted band.`
	);

	const gapText = $derived.by(() => {
		if (prediction.target === null || prediction.gap === null) return null;
		if (prediction.gap > 0) return `${fmt(prediction.gap)} band${prediction.gap === 1 ? '' : 's'} below your target`;
		if (prediction.gap === 0) return 'On target';
		return `${fmt(Math.abs(prediction.gap))} band${Math.abs(prediction.gap) === 1 ? '' : 's'} above your target`;
	});
</script>

<section aria-labelledby="prediction-heading" class="rounded-2xl border border-border bg-card p-5">
	<div class="flex flex-wrap items-start justify-between gap-3">
		<div>
			<h2 id="prediction-heading" class="text-base font-bold tracking-tight text-foreground">
				Your predicted band
			</h2>
			<p class="mt-0.5 text-xs text-muted-foreground">
				{trackLabel} track. Based on your reviewed practice exams only.
			</p>
		</div>
		{#if prediction.overall}
			<div class="text-right">
				<p class="font-mono text-3xl font-extrabold tracking-tight text-foreground">
					{fmt(prediction.overall.band)}
				</p>
				<p class="text-[11px] text-muted-foreground">
					Range {fmt(prediction.overall.low)}-{fmt(prediction.overall.high)}
					{#if prediction.overall.provisional}
						<span class="ml-1 rounded-full border border-warn-border bg-warn-tint px-2 py-0.5 font-semibold text-warn-ink">
							Provisional
						</span>
					{/if}
				</p>
			</div>
		{/if}
	</div>

	{#if placementText}
		<p class="mt-3 rounded-xl border border-border bg-secondary/50 px-3 py-2 text-xs text-foreground">
			{placementText}
		</p>
	{:else if prediction.overall?.provisional}
		<p class="mt-3 text-xs text-muted-foreground">
			This overall band covers Reading, Writing and Listening. It stays provisional until Speaking is available.
		</p>
	{/if}

	<ul class="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
		{#each cards as { skill, est, meta } (skill)}
			<li class="rounded-xl border border-border bg-background p-3.5">
				<div class="flex items-center justify-between gap-2">
					<span class="inline-flex items-center gap-1.5 text-sm font-semibold text-foreground">
						<meta.icon size={14} />
						{meta.label}
					</span>
					<span
						class="rounded-full border px-2 py-0.5 text-[10px] font-semibold {est.state === 'established'
							? 'border-ok-border bg-ok-tint text-ok-ink'
							: est.state === 'provisional'
								? 'border-warn-border bg-warn-tint text-warn-ink'
								: 'border-border bg-secondary text-muted-foreground'}"
					>
						{stateLabel[est.state]}
					</span>
				</div>
				{#if est.estimate !== null && est.low !== null && est.high !== null}
					<p class="mt-2 font-mono text-2xl font-extrabold text-foreground">{fmt(est.estimate)}</p>
					<p class="text-[11px] text-muted-foreground">
						Range {fmt(est.low)}-{fmt(est.high)} from {est.attempts}
						{est.attempts === 1 ? 'attempt' : 'attempts'}
					</p>
				{:else}
					<p class="mt-2 text-xs text-muted-foreground">
						{est.pendingReview ? 'Pending review' : 'No reviewed exam yet'}
					</p>
				{/if}
				{#if est.pendingReview && est.estimate !== null}
					<p class="mt-1 text-[11px] text-muted-foreground">A newer attempt is pending review.</p>
				{/if}
				{#if est.caveat}
					<p class="mt-1.5 text-[11px] leading-snug text-warn-ink">{est.caveat}</p>
				{/if}
			</li>
		{/each}

		<li class="rounded-xl border border-dashed border-border bg-background p-3.5">
			<span class="inline-flex items-center gap-1.5 text-sm font-semibold text-muted-foreground">
				<Mic size={14} />
				Speaking
			</span>
			<p class="mt-2 text-xs text-muted-foreground">Coming soon</p>
		</li>
	</ul>

	<div class="mt-4 flex flex-col gap-3 border-t border-border pt-4 sm:flex-row sm:items-end sm:justify-between">
		<form method="POST" action="?/setTarget" {@attach enhance()} class="flex flex-wrap items-end gap-2">
			<label class="text-xs font-semibold text-foreground" for="target-band">
				<span class="inline-flex items-center gap-1"><Target size={12} /> Target overall band</span>
			</label>
			<input
				id="target-band"
				name="target"
				type="number"
				inputmode="decimal"
				min="4"
				max="9"
				step="0.5"
				value={prediction.target ?? ''}
				placeholder="e.g. 6.5"
				class="w-24 rounded-lg border border-input bg-card px-2.5 py-1.5 text-sm text-foreground outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
			/>
			<button
				type="submit"
				class="rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground hover:opacity-90"
			>
				Save
			</button>
			{#if prediction.target !== null}
				<button
					type="submit"
					formaction="?/clearTarget"
					class="rounded-lg border border-border px-3 py-1.5 text-xs font-semibold text-foreground hover:bg-secondary"
				>
					Clear
				</button>
			{/if}
		</form>

		<div class="text-xs" aria-live="polite">
			{#if targetError}
				<p class="text-danger-ink">{targetError}</p>
			{:else if gapText}
				<p class="font-semibold text-foreground">{gapText}</p>
			{:else if prediction.target === null}
				<p class="text-muted-foreground">Set a target to see how far you are from it.</p>
			{:else}
				<p class="text-muted-foreground">The gap appears once all three skills have a reviewed exam.</p>
			{/if}
		</div>
	</div>

	<p class="mt-3 flex items-start gap-1.5 text-[11px] text-muted-foreground">
		<Info size={12} class="mt-0.5 shrink-0" />
		This is an estimate based on practice exams, not an official IELTS result. Ranges narrow as you complete more exams.
	</p>
</section>

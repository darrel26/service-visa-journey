<script lang="ts">
	import type { WritingVisualSpec } from '#lib/ielts/types.ts';

	let {
		visual,
		fallbackSummary = ''
	}: {
		visual: WritingVisualSpec;
		fallbackSummary?: string;
	} = $props();

	const maxVal = $derived.by(() => {
		const all = (visual.series ?? []).flatMap((s) => s.values);
		return Math.max(1, ...all);
	});

	const colors = ['#0f766e', '#2563eb', '#d97706', '#7c3aed'];
</script>

<figure class="mt-4 rounded-xl bg-secondary/40 p-4">
	<figcaption class="text-xs font-bold text-foreground">
		{visual.title}
		{#if visual.unit}
			<span class="ml-1 font-normal text-muted-foreground">({visual.unit})</span>
		{/if}
	</figcaption>

	{#if visual.kind === 'table' && visual.headers && visual.rows}
		<div class="mt-3 overflow-x-auto">
			<table class="w-full border-collapse text-left text-xs">
				<thead>
					<tr class="border-b border-border">
						{#each visual.headers as h}
							<th class="px-2.5 py-2 font-semibold text-foreground">{h}</th>
						{/each}
					</tr>
				</thead>
				<tbody class="divide-y divide-border">
					{#each visual.rows as row}
						<tr>
							{#each row as cell}
								<td class="tabular px-2.5 py-2 font-mono text-foreground">{cell}</td>
							{/each}
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
	{:else if visual.kind === 'process' && visual.steps}
		<ol class="mt-3 flex flex-wrap items-center gap-2">
			{#each visual.steps as step, idx (idx)}
				<li class="flex items-center gap-2">
					<span class="rounded-lg bg-card px-3 py-1.5 text-xs font-medium text-foreground">
						<span class="font-mono font-bold text-primary">{idx + 1}.</span> {step}
					</span>
					{#if idx < visual.steps.length - 1}
						<span aria-hidden="true" class="text-muted-foreground">→</span>
					{/if}
				</li>
			{/each}
		</ol>
	{:else if (visual.kind === 'bar_chart' || visual.kind === 'line_chart') && visual.categories && visual.series}
		<svg
			viewBox="0 0 420 180"
			role="img"
			aria-label={visual.title}
			class="mt-3 h-auto w-full max-w-xl"
		>
			<line x1="36" y1="150" x2="405" y2="150" stroke="currentColor" stroke-opacity="0.25" />
			<line x1="36" y1="16" x2="36" y2="150" stroke="currentColor" stroke-opacity="0.25" />

			{#if visual.kind === 'bar_chart'}
				{#each visual.categories as cat, ci}
					{@const groupX = 48 + ci * (340 / Math.max(1, visual.categories.length))}
					{@const barW = Math.max(8, Math.min(24, 240 / (visual.categories.length * Math.max(1, visual.series.length))))}
					{#each visual.series as s, si}
						{@const val = s.values[ci] ?? 0}
						{@const h = (val / maxVal) * 124}
						<rect
							x={groupX + si * (barW + 2)}
							y={150 - h}
							width={barW}
							height={h}
							rx="2"
							fill={colors[si % colors.length]}
						/>
					{/each}
					<text x={groupX + 8} y="166" font-size="10" fill="currentColor" opacity="0.75">{cat}</text>
				{/each}
			{:else}
				{#each visual.series as s, si}
					{@const pts = visual.categories
						.map((_, ci) => {
							const x = 48 + ci * (340 / Math.max(1, visual.categories!.length - 1 || 1));
							const y = 150 - ((s.values[ci] ?? 0) / maxVal) * 124;
							return `${x},${y}`;
						})
						.join(' ')}
					<polyline fill="none" stroke={colors[si % colors.length]} stroke-width="2.2" points={pts} />
				{/each}
				{#each visual.categories as cat, ci}
					{@const x = 48 + ci * (340 / Math.max(1, visual.categories.length - 1 || 1))}
					<text {x} y="166" text-anchor="middle" font-size="10" fill="currentColor" opacity="0.75">{cat}</text>
				{/each}
			{/if}
		</svg>

		<div class="mt-2 flex flex-wrap gap-3 text-xs text-muted-foreground">
			{#each visual.series as s, si}
				<span class="inline-flex items-center gap-1.5">
					<span class="h-2.5 w-2.5 rounded-full" style={`background:${colors[si % colors.length]}`}></span>
					{s.label}
				</span>
			{/each}
		</div>
	{/if}

	{#if fallbackSummary}
		<details class="mt-3 text-xs text-muted-foreground">
			<summary class="cursor-pointer font-semibold text-foreground">Accessible data summary</summary>
			<p class="mt-1.5 whitespace-pre-line leading-relaxed">{fallbackSummary}</p>
		</details>
	{/if}
</figure>

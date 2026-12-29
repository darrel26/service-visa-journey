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

	// Warm design-system data palette paired with stroke dash patterns (never color-only)
	const colors = ['#1c1917', '#b45309', '#15803d', '#78716c'];
	const dashPatterns = ['', '6 3', '2 2', '8 3 2 3'];

	const yTicks = $derived([0, Math.round(maxVal / 2), maxVal]);

	const pieSlices = $derived.by(() => {
		if (visual.kind !== 'pie_chart' || !visual.categories || !visual.series?.[0]) return [];
		const vals = visual.series[0].values;
		const total = Math.max(1, vals.reduce((a, b) => a + b, 0));
		let angle = -Math.PI / 2;
		return visual.categories.map((label, idx) => {
			const v = vals[idx] ?? 0;
			const frac = v / total;
			const start = angle;
			const end = angle + frac * Math.PI * 2;
			angle = end;
			const largeArc = frac > 0.5 ? 1 : 0;
			const r = 64;
			const cx = 90;
			const cy = 85;
			const x1 = cx + r * Math.cos(start);
			const y1 = cy + r * Math.sin(start);
			const x2 = cx + r * Math.cos(end);
			const y2 = cy + r * Math.sin(end);
			return {
				label,
				value: v,
				pct: Math.round(frac * 100),
				d: `M ${cx} ${cy} L ${x1} ${y1} A ${r} ${r} 0 ${largeArc} 1 ${x2} ${y2} Z`,
				color: colors[idx % colors.length]
			};
		});
	});
</script>

<figure class="mt-4 rounded-xl bg-secondary/40 p-4 print:break-inside-avoid">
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
	{:else if (visual.kind === 'process' || visual.kind === 'map') && visual.steps}
		<ol class="mt-3 flex flex-wrap items-center gap-2">
			{#each visual.steps as step, idx (idx)}
				<li class="flex items-center gap-2">
					<span class="rounded-lg bg-card px-3 py-1.5 text-xs font-medium text-foreground">
						<span class="tabular font-mono font-bold text-foreground">{idx + 1}.</span> {step}
					</span>
					{#if visual.kind === 'process' && idx < visual.steps.length - 1}
						<span aria-hidden="true" class="text-muted-foreground">→</span>
					{/if}
				</li>
			{/each}
		</ol>
	{:else if visual.kind === 'pie_chart' && pieSlices.length > 0}
		<div class="mt-3 flex flex-wrap items-center gap-4">
			<svg viewBox="0 0 180 170" role="img" aria-label={visual.title} class="h-40 w-44 shrink-0">
				{#each pieSlices as slice}
					<path d={slice.d} fill={slice.color} stroke="#ffffff" stroke-width="1.5" />
				{/each}
			</svg>
			<ul class="space-y-1.5 text-xs text-foreground">
				{#each pieSlices as slice}
					<li class="flex items-center gap-2">
						<span class="h-2.5 w-2.5 shrink-0 rounded-full" style={`background:${slice.color}`}></span>
						<span class="font-medium">{slice.label}:</span>
						<span class="tabular font-mono text-muted-foreground">{slice.value} ({slice.pct}%)</span>
					</li>
				{/each}
			</ul>
		</div>
	{:else if (visual.kind === 'bar_chart' || visual.kind === 'line_chart') && visual.categories && visual.series}
		<svg
			viewBox="0 0 420 185"
			role="img"
			aria-label={visual.title}
			class="mt-3 h-auto w-full max-w-xl"
		>
			<line x1="42" y1="150" x2="405" y2="150" stroke="currentColor" stroke-opacity="0.25" />
			<line x1="42" y1="16" x2="42" y2="150" stroke="currentColor" stroke-opacity="0.25" />

			{#each yTicks as tick}
				{const ty = $derived(150 - (tick / maxVal) * 124)}
				<line x1="42" y1={ty} x2="405" y2={ty} stroke="currentColor" stroke-opacity="0.08" />
				<text x="36" y={ty + 3} text-anchor="end" font-size="9" fill="currentColor" opacity="0.7">
					{tick}
				</text>
			{/each}

			{#if visual.kind === 'bar_chart'}
				{#each visual.categories as cat, ci}
					{const groupX = $derived(52 + ci * (340 / Math.max(1, visual.categories.length)))}
					{const barW = $derived(
						Math.max(8, Math.min(24, 240 / (visual.categories.length * Math.max(1, visual.series.length))))
					)}
					{#each visual.series as s, si}
						{const val = $derived(s.values[ci] ?? 0)}
						{const h = $derived((val / maxVal) * 124)}
						<rect
							x={groupX + si * (barW + 2)}
							y={150 - h}
							width={barW}
							height={h}
							rx="2"
							fill={colors[si % colors.length]}
						/>
					{/each}
					<text x={groupX + 8} y="168" font-size="9" fill="currentColor" opacity="0.75">{cat}</text>
				{/each}
			{:else}
				{#each visual.series as s, si}
					{const pts = $derived(
						visual.categories
							.map((_, ci) => {
								const x = 52 + ci * (340 / Math.max(1, visual.categories!.length - 1 || 1));
								const y = 150 - ((s.values[ci] ?? 0) / maxVal) * 124;
								return `${x},${y}`;
							})
							.join(' ')
					)}
					<polyline
						fill="none"
						stroke={colors[si % colors.length]}
						stroke-width="2.2"
						stroke-dasharray={dashPatterns[si % dashPatterns.length] || undefined}
						points={pts}
					/>
					{#each visual.categories as _, ci}
						{const x = $derived(52 + ci * (340 / Math.max(1, visual.categories.length - 1 || 1)))}
						{const y = $derived(150 - ((s.values[ci] ?? 0) / maxVal) * 124)}
						<circle cx={x} cy={y} r="3" fill={colors[si % colors.length]} />
					{/each}
				{/each}
				{#each visual.categories as cat, ci}
					{const x = $derived(52 + ci * (340 / Math.max(1, visual.categories.length - 1 || 1)))}
					<text {x} y="168" text-anchor="middle" font-size="9" fill="currentColor" opacity="0.75">{cat}</text>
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

		<!-- Screen-reader accessible data table -->
		<table class="sr-only">
			<caption>{visual.title}</caption>
			<thead>
				<tr>
					<th>Category</th>
					{#each visual.series as s}
						<th>{s.label}</th>
					{/each}
				</tr>
			</thead>
			<tbody>
				{#each visual.categories as cat, ci}
					<tr>
						<td>{cat}</td>
						{#each visual.series as s}
							<td>{s.values[ci] ?? 0}</td>
						{/each}
					</tr>
				{/each}
			</tbody>
		</table>
	{/if}

	{#if fallbackSummary}
		<details class="mt-3 text-xs text-muted-foreground">
			<summary class="inline-flex min-h-11 cursor-pointer items-center font-semibold text-foreground sm:min-h-8">
				Accessible data summary
			</summary>
			<p class="mt-1.5 whitespace-pre-line leading-relaxed">{fallbackSummary}</p>
		</details>
	{/if}
</figure>

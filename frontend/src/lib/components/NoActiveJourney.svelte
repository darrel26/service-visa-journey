<script lang="ts">
	import Button from '#lib/components/ui/button/Button.svelte';
	import Card from '#lib/components/ui/card/Card.svelte';
	import { Compass, Plus } from '@lucide/svelte';
</script>

<Card padded={false} class="px-5 py-12 text-center sm:px-6">
	<div class="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-accent text-primary">
		<Compass size={24} strokeWidth={1.75} />
	</div>
	<h2 class="mt-4 text-lg font-bold tracking-tight text-foreground">No active journey yet</h2>
	<p class="mx-auto mt-1.5 max-w-md text-pretty text-sm leading-relaxed text-muted-foreground">
		Pick a template — Australia WHV 462, LPDP Scholarship, Australia Student 500, Chevening UK, or a
		Custom Blank journey — to create your dedicated workspace.
	</p>
	<div class="mt-6 flex justify-center">
		<Button href="/templates">
			<Plus size={15} strokeWidth={2} />
			Choose a journey template
		</Button>
	</div>
</Card>

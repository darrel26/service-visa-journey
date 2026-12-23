<script lang="ts">
	import { Compass, Lock, AlertCircle, Loader2 } from 'lucide-svelte';

	let { data, form } = $props();
	let submitting = $state(false);
</script>

<svelte:head>
	<title>Sign in — Mobility Prep</title>
</svelte:head>

<div class="flex min-h-screen items-center justify-center bg-background px-4 py-12">
	<div class="w-full max-w-md">
		<div class="mb-6 flex items-center justify-center gap-2.5">
			<span
				class="flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm"
			>
				<Compass size={20} strokeWidth={2} />
			</span>
			<div>
				<p class="text-base font-extrabold tracking-tight text-foreground">Mobility Prep</p>
				<p class="text-xs text-muted-foreground">Visa Journey &amp; IELTS Practice Workspace</p>
			</div>
		</div>

		<div class="rounded-2xl border border-border bg-card p-6 shadow-sm sm:p-8">
			<div class="mb-6">
				<span
					class="inline-flex items-center gap-1.5 rounded-full bg-accent px-2.5 py-1 text-xs font-semibold text-accent-foreground"
				>
					<Lock size={12} strokeWidth={2.2} />
					Invite-only workspace
				</span>
				<h1 class="mt-3 text-xl font-extrabold tracking-tight text-foreground">
					Sign in to your workspace
				</h1>
				<p class="mt-1 text-sm text-muted-foreground">
					Access your visa checklists, financial runway, and IELTS practice exams.
				</p>
			</div>

			{#if !data.supabaseConfigured}
				<div
					role="alert"
					class="mb-5 flex items-start gap-2.5 rounded-xl border border-warn-border bg-warn-tint p-3.5 text-xs text-warn-ink"
				>
					<AlertCircle size={16} class="mt-0.5 shrink-0 text-warn" />
					<div>
						<p class="font-semibold">Supabase environment variables missing</p>
						<p class="mt-0.5">
							Configure <code class="font-mono">PUBLIC_SUPABASE_URL</code> and
							<code class="font-mono">PUBLIC_SUPABASE_PUBLISHABLE_KEY</code> (see
							<code class="font-mono">.env.example</code>) to enable sign-in.
						</p>
					</div>
				</div>
			{/if}

			{#if form?.error}
				<div
					role="alert"
					class="mb-5 flex items-start gap-2.5 rounded-xl border border-danger-border bg-danger-tint p-3.5 text-xs text-danger-ink"
				>
					<AlertCircle size={16} class="mt-0.5 shrink-0 text-danger" />
					<p>{form.error}</p>
				</div>
			{/if}

			<form
				method="POST"
				onsubmit={() => {
					submitting = true;
				}}
				class="space-y-4"
			>
				<input type="hidden" name="redirectTo" value={data.redirectTo} />

				<div>
					<label for="email" class="mb-1.5 block text-xs font-semibold text-foreground">
						Email address
					</label>
					<input
						id="email"
						name="email"
						type="email"
						autocomplete="email"
						required
						value={form?.email ?? ''}
						placeholder="you@example.com"
						class="w-full rounded-xl border border-input bg-background px-3.5 py-2.5 text-sm text-foreground outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20"
					/>
				</div>

				<div>
					<label for="password" class="mb-1.5 block text-xs font-semibold text-foreground">
						Password
					</label>
					<input
						id="password"
						name="password"
						type="password"
						autocomplete="current-password"
						required
						placeholder="Enter your password"
						class="w-full rounded-xl border border-input bg-background px-3.5 py-2.5 text-sm text-foreground outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20"
					/>
				</div>

				<button
					type="submit"
					disabled={submitting || !data.supabaseConfigured}
					class="spring-press flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-60"
				>
					{#if submitting}
						<Loader2 size={16} class="animate-spin" />
						<span>Signing in…</span>
					{:else}
						<span>Sign in</span>
					{/if}
				</button>
			</form>
		</div>

		<p class="mt-5 text-center text-xs text-muted-foreground">
			Private invite-only tool. Public sign-ups are disabled.
		</p>
	</div>
</div>

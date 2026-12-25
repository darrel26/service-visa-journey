<script lang="ts">
	import '../app.css';
	import { page } from '$app/state';
	import { goto } from '$app/navigation';
	import { workspace } from '#lib/state/workspace.svelte.ts';
	import { onboarding, type TourId } from '#lib/state/onboarding.svelte.ts';
	import WelcomeFlow from '#lib/components/WelcomeFlow.svelte';
	import ProductTour from '#lib/components/ProductTour.svelte';
	import {
		LayoutDashboard,
		ClipboardCheck,
		Wallet,
		ShieldCheck,
		BellRing,
		Settings,
		Compass,
		Menu,
		X,
		Plus,
		ChevronDown,
		Check,
		HelpCircle,
		PlayCircle,
		BookOpen,
		Sparkles,
		GraduationCap,
		LogOut
	} from '@lucide/svelte';

	let { children, data } = $props();
	const isLoginPage = $derived(page.url.pathname.startsWith('/login'));
	const isExamFocusMode = $derived(page.url.pathname.startsWith('/ielts/exam/'));
	let mobileMenuOpen = $state(false);
	let switcherOpen = $state(false);
	let helpMenuOpen = $state(false);
	let switcherContainer: HTMLDivElement | undefined = $state();
	let helpMenuContainer: HTMLDivElement | undefined = $state();
	let switcherButton: HTMLButtonElement | undefined = $state();
	let helpMenuButton: HTMLButtonElement | undefined = $state();
	let mobileMenuButton: HTMLButtonElement | undefined = $state();

	const activeJourney = $derived(workspace.activeJourney);
	const activeTemplate = $derived(workspace.activeTemplate);

	const navGroups = $derived([
		{
			label: 'Your journey',
			items: [
				{
					href: '/',
					label: 'Overview',
					shortLabel: 'Overview',
					icon: LayoutDashboard,
					meta: !activeJourney
						? ''
						: workspace.isSprintActive
							? `D${workspace.sprintDayNumber}`
							: (workspace.activePhaseMeta?.shortBadge ?? 'PREP'),
					alert: false
				},
				{
					href: '/checklist',
					label: 'Checklist',
					shortLabel: 'Checklist',
					icon: ClipboardCheck,
					meta: activeJourney ? `${workspace.doneCount}/${activeJourney.checklist.length}` : '',
					alert: false
				},
				{
					href: '/money',
					label: 'Money & FX',
					shortLabel: 'Money',
					icon: Wallet,
					meta: !activeJourney ? '' : workspace.mandatoryShortfall > 0 ? 'GAP' : 'OK',
					alert: Boolean(activeJourney && workspace.mandatoryShortfall > 0)
				}
			]
		},
		{
			label: 'Verify',
			items: [
				{
					href: '/id-check',
					label: 'ID Check',
					shortLabel: 'ID Check',
					icon: ShieldCheck,
					meta: !activeJourney
						? ''
						: activeJourney.idVerification.verifiedMatch
							? 'MATCH'
							: '0-PII',
					alert: false
				},
				{
					href: '/policy',
					label: 'Official sources',
					shortLabel: 'Sources',
					icon: BellRing,
					meta: activeJourney ? `${activeJourney.monitorPages.length}` : '',
					alert: Boolean(
						activeJourney?.monitorPages.some(
							(p) => p.status === 'changed' || p.status === 'error'
						)
					)
				}
			]
		},
		{
			label: 'English & Exam',
			items: [
				{
					href: '/ielts',
					label: 'IELTS Prep',
					shortLabel: 'IELTS',
					icon: GraduationCap,
					meta: '26-27',
					alert: false
				}
			]
		},
		{
			label: 'Workspace',
			items: [
				{
					href: '/templates',
					label: 'Journeys',
					shortLabel: 'Journeys',
					icon: Compass,
					meta: `${workspace.journeys.length}`,
					alert: false
				},
				{
					href: '/settings',
					label: 'Settings',
					shortLabel: 'Settings',
					icon: Settings,
					meta: '',
					alert: false
				}
			]
		}
	]);

	$effect(() => {
		workspace.setUserScope(data.user?.id ?? null);
	});

	const mobileTabItems = $derived([
		navGroups[0].items[0],
		navGroups[0].items[1],
		navGroups[0].items[2],
		navGroups[2].items[0]
	]);

	const isMoreTabActive = $derived(
		isActive('/id-check') || isActive('/policy') || isActive('/templates') || isActive('/settings')
	);

	const currentPageTourId = $derived.by((): TourId => {
		const path = page.url.pathname;
		if (path.startsWith('/checklist')) return 'checklist';
		if (path.startsWith('/money')) return 'money';
		if (path.startsWith('/id-check')) return 'id-check';
		if (path.startsWith('/policy')) return 'policy';
		if (path.startsWith('/templates')) return 'templates';
		if (path.startsWith('/settings')) return 'settings';
		return 'overview';
	});

	function isActive(href: string): boolean {
		if (href === '/') return page.url.pathname === '/';
		return page.url.pathname.startsWith(href);
	}

	function selectJourney(id: string) {
		workspace.setActiveJourney(id);
		switcherOpen = false;
		mobileMenuOpen = false;
		if (page.url.pathname === '/templates') {
			goto('/');
		}
	}

	function handleWindowKeydown(e: KeyboardEvent) {
		if (e.key !== 'Escape') return;
		if (switcherOpen) {
			switcherOpen = false;
			switcherButton?.focus();
		}
		if (helpMenuOpen) {
			helpMenuOpen = false;
			helpMenuButton?.focus();
		}
		if (mobileMenuOpen) {
			mobileMenuOpen = false;
			mobileMenuButton?.focus();
		}
	}

	function handleWindowClick(e: MouseEvent) {
		const target = e.target as Node;
		if (switcherOpen && switcherContainer && !switcherContainer.contains(target)) {
			switcherOpen = false;
		}
		if (helpMenuOpen && helpMenuContainer && !helpMenuContainer.contains(target)) {
			helpMenuOpen = false;
		}
	}
</script>

<svelte:window onkeydown={handleWindowKeydown} onclick={handleWindowClick} />

{#if isLoginPage}
	{@render children()}
{:else if isExamFocusMode}
	<a
		href="#main-content"
		class="fixed top-3 left-3 z-50 -translate-y-24 rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground transition-transform focus:translate-y-0"
	>
		Skip to main content
	</a>
	{@render children()}
{:else if onboarding.showWelcome && !page.url.pathname.startsWith('/ielts')}
	<WelcomeFlow />
{:else}
	<a
		href="#main-content"
		class="fixed top-3 left-3 z-50 -translate-y-24 rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground transition-transform focus:translate-y-0 print:hidden"
	>
		Skip to main content
	</a>

	<div class="min-h-dvh bg-background text-foreground lg:flex">
		<!-- Desktop Sidebar -->
		<aside
			class="hidden print:hidden lg:sticky lg:top-0 lg:flex lg:h-dvh lg:w-[268px] lg:shrink-0 lg:flex-col lg:border-r lg:border-sidebar-border lg:bg-sidebar"
		>
			<!-- Brand + Active Journey Switcher -->
			<div
				bind:this={switcherContainer}
				data-tour="journey-switcher"
				class="relative border-b border-sidebar-border px-4 py-4"
			>
				<div class="mb-3 flex items-center justify-between px-1">
					<a href="/" class="flex items-center gap-2">
						<span
							class="flex h-7 w-7 items-center justify-center rounded-lg bg-primary text-primary-foreground"
						>
							<Compass size={15} strokeWidth={2} />
						</span>
						<span class="text-sm font-extrabold tracking-tight text-foreground">
							Mobility Prep
						</span>
					</a>
					<a
						href="/templates"
						class="inline-flex items-center gap-0.5 rounded-full bg-accent px-2.5 py-1 text-xs font-semibold text-accent-foreground hover:bg-accent/80"
					>
						<Plus size={12} strokeWidth={2.25} />
						New
					</a>
				</div>

				<button
					type="button"
					onclick={() => (switcherOpen = !switcherOpen)}
					bind:this={switcherButton}
					aria-expanded={switcherOpen}
					aria-controls="desktop-journey-switcher"
					class="spring-press flex w-full items-center justify-between gap-2 rounded-xl border border-border bg-background px-3 py-2.5 text-left hover:border-border-strong"
				>
					<div class="min-w-0">
						<span class="block truncate text-sm font-bold tracking-tight text-foreground">
							{activeJourney ? activeJourney.title : 'No active journey'}
						</span>
						<span class="mt-0.5 block truncate text-xs text-muted-foreground">
							{activeJourney ? activeJourney.cycleLabel : 'Pick a template to start'}
						</span>
					</div>
					<ChevronDown
						size={15}
						strokeWidth={2}
						class="shrink-0 text-muted-foreground transition-transform {switcherOpen
							? 'rotate-180'
							: ''}"
					/>
				</button>

				{#if switcherOpen}
					<div
						id="desktop-journey-switcher"
						class="absolute inset-x-4 top-[calc(100%-6px)] z-40 rounded-2xl border border-border-strong bg-popover p-1.5 shadow-lg"
					>
						<div class="px-2.5 py-1.5 text-xs font-semibold text-muted-foreground">
							Your Journeys ({workspace.journeys.length})
						</div>
						{#if workspace.journeys.length === 0}
							<p class="px-2.5 py-2 text-xs text-muted-foreground">No journeys yet.</p>
						{:else}
							<div class="max-h-56 space-y-0.5 overflow-y-auto">
								{#each workspace.journeys as j (j.id)}
									<button
										type="button"
										aria-current={j.id === activeJourney?.id ? 'true' : undefined}
										onclick={() => selectJourney(j.id)}
										class="flex w-full items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-left text-xs transition-colors {j.id ===
										activeJourney?.id
											? 'bg-accent font-semibold text-accent-foreground'
											: 'text-foreground hover:bg-secondary'}"
									>
										<div class="min-w-0">
											<span class="block truncate">{j.title}</span>
											<span class="block truncate text-xs font-normal text-muted-foreground">
												{j.cycleLabel}
											</span>
										</div>
										{#if j.id === activeJourney?.id}
											<Check size={14} strokeWidth={2.5} class="shrink-0 text-primary" />
										{/if}
									</button>
								{/each}
							</div>
						{/if}
						<div class="mt-1 border-t border-border pt-1">
							<a
								href="/templates"
								onclick={() => (switcherOpen = false)}
								class="flex items-center gap-1.5 rounded-xl px-2.5 py-2 text-xs font-semibold text-primary hover:bg-accent"
							>
								<Plus size={14} strokeWidth={2.25} />
								Start another journey
							</a>
						</div>
					</div>
				{/if}
			</div>

			<!-- Grouped Navigation -->
			<nav
				aria-label="Workspace navigation"
				data-tour="sidebar-nav"
				class="flex-1 space-y-5 overflow-y-auto px-3 py-4"
			>
				{#each navGroups as group}
					<div>
						<p class="mb-1.5 px-3 text-xs font-semibold text-muted-foreground">
							{group.label}
						</p>
						<div class="space-y-0.5">
							{#each group.items as item}
								<a
									href={item.href}
									aria-current={isActive(item.href) ? 'page' : undefined}
									class="spring-press flex items-center justify-between rounded-xl px-3 py-2 text-sm font-medium transition-colors {isActive(
										item.href
									)
										? 'bg-accent font-semibold text-accent-foreground'
										: 'text-sidebar-foreground hover:bg-secondary hover:text-foreground'}"
								>
									<span class="flex items-center gap-2.5">
										<item.icon size={16} strokeWidth={1.85} />
										<span>{item.label}</span>
									</span>
									{#if item.meta}
										<span
											class="tabular rounded-full px-2 py-0.5 font-mono text-[11px] font-semibold {item.alert
												? 'bg-danger-tint text-danger'
												: isActive(item.href)
													? 'bg-card text-primary'
													: 'text-muted-foreground'}"
										>
											{item.meta}
										</span>
									{/if}
								</a>
							{/each}
						</div>
					</div>
				{/each}
			</nav>

			<!-- Persistent Unofficial Tool Disclaimer -->
			<div class="border-t border-sidebar-border px-5 py-4 text-xs leading-relaxed text-muted-foreground">
				<p class="font-semibold text-foreground">Unofficial prep tracker</p>
				<p class="mt-1">
					{activeTemplate?.disclaimer ??
						'Personal organizational tracker. Always verify rules directly on official agency websites.'}
				</p>
			</div>
		</aside>

		<!-- Main Column -->
		<div class="flex min-w-0 flex-1 flex-col">
			<!-- Desktop Top Utility Bar with ? Guide & Tour -->
			<div
				class="hidden lg:sticky lg:top-0 lg:z-20 lg:flex lg:items-center lg:justify-between lg:border-b lg:border-border lg:bg-background/90 lg:px-8 lg:py-3 lg:backdrop-blur-sm"
			>
				<div class="flex items-center gap-2 text-xs text-muted-foreground">
					{#if activeJourney}
						<span class="font-semibold text-foreground">{activeJourney.title}</span>
						<span>·</span>
						<span>{activeJourney.cycleLabel}</span>
						<span>·</span>
						<span class="font-mono">{activeJourney.clock.tzNote}</span>
					{:else}
						<span>Select a journey to begin</span>
					{/if}
				</div>

				<div class="flex items-center gap-2">
					{#if data.user}
						<span
							class="hidden max-w-[180px] truncate rounded-full border border-border bg-card px-3 py-1.5 text-xs text-muted-foreground xl:inline-block"
							title={data.user.email ?? undefined}
						>
							{data.user.email ?? 'Signed in'}
						</span>
						<form method="POST" action="/auth/logout">
							<button
								type="submit"
								class="spring-press inline-flex items-center gap-1.5 rounded-full border border-border-strong bg-card px-3 py-1.5 text-xs font-semibold text-foreground hover:bg-secondary"
							>
								<LogOut size={13} strokeWidth={2} />
								<span>Sign out</span>
							</button>
						</form>
					{/if}

					<div bind:this={helpMenuContainer} data-tour="help-menu" class="relative">
					<button
						type="button"
						bind:this={helpMenuButton}
						onclick={() => (helpMenuOpen = !helpMenuOpen)}
						aria-expanded={helpMenuOpen}
						aria-controls="help-menu-panel"
						class="spring-press inline-flex items-center gap-1.5 rounded-full border border-border-strong bg-card px-3.5 py-1.5 text-xs font-semibold text-foreground hover:bg-secondary"
					>
						<HelpCircle size={14} strokeWidth={2} class="text-primary" />
						<span>Guide &amp; tour</span>
						<ChevronDown
							size={13}
							strokeWidth={2}
							class="text-muted-foreground transition-transform {helpMenuOpen ? 'rotate-180' : ''}"
						/>
					</button>

					{#if helpMenuOpen}
						<div
							id="help-menu-panel"
							class="absolute right-0 mt-2 w-64 rounded-2xl border border-border-strong bg-popover p-1.5 shadow-lg"
						>
							<button
								type="button"
								onclick={() => {
									helpMenuOpen = false;
									helpMenuButton?.focus();
									onboarding.startTour('global');
								}}
								class="flex w-full items-start gap-2.5 rounded-xl px-3 py-2.5 text-left hover:bg-secondary"
							>
								<PlayCircle size={16} strokeWidth={2} class="mt-0.5 shrink-0 text-primary" />
								<div>
									<span class="block text-xs font-semibold text-foreground">
										Getting started tour (6 steps)
									</span>
									<span class="block text-[11px] text-muted-foreground">
										Walk through the core workspace flow
									</span>
								</div>
							</button>

							<button
								type="button"
								onclick={() => {
									helpMenuOpen = false;
									helpMenuButton?.focus();
									onboarding.startTour(currentPageTourId);
								}}
								class="flex w-full items-start gap-2.5 rounded-xl px-3 py-2.5 text-left hover:bg-secondary"
							>
								<Sparkles size={16} strokeWidth={2} class="mt-0.5 shrink-0 text-primary" />
								<div>
									<span class="block text-xs font-semibold text-foreground">
										Tour this page
									</span>
									<span class="block text-[11px] text-muted-foreground">
										Quick highlights for what’s on screen now
									</span>
								</div>
							</button>

							<button
								type="button"
								onclick={() => {
									helpMenuOpen = false;
									helpMenuButton?.focus();
									onboarding.expandAllGuides();
								}}
								class="flex w-full items-start gap-2.5 rounded-xl px-3 py-2.5 text-left hover:bg-secondary"
							>
								<BookOpen size={16} strokeWidth={2} class="mt-0.5 shrink-0 text-muted-foreground" />
								<div>
									<span class="block text-xs font-semibold text-foreground">
										Show all “How this works” guides
									</span>
									<span class="block text-[11px] text-muted-foreground">
										Re-open collapsed page explanations
									</span>
								</div>
							</button>

							<div class="my-1 border-t border-border"></div>

							<button
								type="button"
								onclick={() => {
									helpMenuOpen = false;
									helpMenuButton?.focus();
									onboarding.reopenWelcome();
								}}
								class="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-xs font-medium text-muted-foreground hover:bg-secondary hover:text-foreground"
							>
								<Compass size={14} strokeWidth={2} />
								Re-open welcome setup
							</button>
						</div>
					{/if}
					</div>
				</div>
			</div>

			<!-- Mobile Top Header -->
			<header
				class="sticky top-0 z-30 flex items-center justify-between gap-2 border-b border-border bg-card px-4 py-3 lg:hidden"
			>
				<button
					type="button"
					onclick={() => (mobileMenuOpen = !mobileMenuOpen)}
					aria-expanded={mobileMenuOpen}
					aria-controls="mobile-nav-drawer"
					class="flex min-w-0 flex-1 items-center gap-2 rounded-xl px-1 py-0.5 text-left hover:bg-secondary"
				>
					<span
						class="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground"
					>
						<Compass size={15} strokeWidth={2} />
					</span>
					<div class="min-w-0 flex-1">
						<span class="block truncate text-sm font-bold tracking-tight text-foreground">
							{activeJourney ? activeJourney.title : 'Mobility Prep'}
						</span>
						<span class="block truncate text-xs text-muted-foreground">
							{activeJourney ? activeJourney.cycleLabel : 'Select a template'}
						</span>
					</div>
					<ChevronDown
						size={15}
						strokeWidth={2}
						class="shrink-0 text-muted-foreground transition-transform {mobileMenuOpen
							? 'rotate-180'
							: ''}"
					/>
				</button>

				<button
					type="button"
					onclick={() => onboarding.startTour(currentPageTourId)}
					aria-label="Start page tour"
					class="inline-flex h-10 items-center gap-1 rounded-xl border border-border bg-background px-2.5 text-xs font-semibold text-primary"
				>
					<HelpCircle size={15} strokeWidth={2} />
					Tour
				</button>

				<button
					type="button"
					onclick={() => (mobileMenuOpen = !mobileMenuOpen)}
					aria-expanded={mobileMenuOpen}
					aria-controls="mobile-nav-drawer"
					bind:this={mobileMenuButton}
					aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
					class="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-border bg-card text-foreground hover:bg-secondary"
				>
					{#if mobileMenuOpen}
						<X size={18} strokeWidth={2} />
					{:else}
						<Menu size={18} strokeWidth={2} />
					{/if}
				</button>
			</header>

			{#if mobileMenuOpen}
				<div id="mobile-nav-drawer" class="border-b border-border bg-card px-4 py-4 lg:hidden">
					{#if workspace.journeys.length > 0}
						<div class="mb-4 border-b border-border pb-3">
							<p class="mb-2 text-xs font-semibold text-muted-foreground">Switch Journey</p>
							<div class="flex flex-wrap gap-2">
								{#each workspace.journeys as j (j.id)}
									<button
										type="button"
										aria-current={j.id === activeJourney?.id ? 'true' : undefined}
										onclick={() => selectJourney(j.id)}
										class="rounded-xl border px-3 py-1.5 text-xs font-medium {j.id ===
										activeJourney?.id
											? 'border-primary bg-accent font-semibold text-accent-foreground'
											: 'border-border bg-background text-foreground'}"
									>
										{j.title}
									</button>
								{/each}
							</div>
						</div>
					{/if}

					<nav aria-label="Mobile full navigation" class="space-y-4">
						{#each navGroups as group}
							<div>
								<p class="mb-1 px-2 text-xs font-semibold text-muted-foreground">{group.label}</p>
								<div class="space-y-0.5">
									{#each group.items as item}
										<a
											href={item.href}
											aria-current={isActive(item.href) ? 'page' : undefined}
											onclick={() => (mobileMenuOpen = false)}
											class="flex items-center justify-between rounded-xl px-3 py-2 text-sm font-medium {isActive(
												item.href
											)
												? 'bg-accent font-semibold text-accent-foreground'
												: 'text-foreground hover:bg-secondary'}"
										>
											<span class="flex items-center gap-2.5">
												<item.icon size={16} strokeWidth={1.85} />
												<span>{item.label}</span>
											</span>
											{#if item.meta}
												<span class="tabular font-mono text-xs text-muted-foreground">
													{item.meta}
												</span>
											{/if}
										</a>
									{/each}
								</div>
							</div>
						{/each}
					</nav>

					<div class="mt-4 flex flex-wrap gap-2 border-t border-border pt-3">
						<button
							type="button"
							onclick={() => {
								mobileMenuOpen = false;
								mobileMenuButton?.focus();
								onboarding.startTour('global');
							}}
							class="rounded-xl bg-accent px-3 py-2 text-xs font-semibold text-accent-foreground"
						>
							Start 6-step tour
						</button>
						<button
							type="button"
							onclick={() => {
								mobileMenuOpen = false;
								mobileMenuButton?.focus();
								onboarding.reopenWelcome();
							}}
							class="rounded-xl border border-border px-3 py-2 text-xs font-medium text-muted-foreground"
						>
							Re-open welcome setup
						</button>
						{#if data.user}
							<form method="POST" action="/auth/logout">
								<button
									type="submit"
									class="inline-flex items-center gap-1.5 rounded-xl border border-border-strong bg-background px-3 py-2 text-xs font-semibold text-foreground"
								>
									<LogOut size={13} strokeWidth={2} />
									Sign out
								</button>
							</form>
						{/if}
					</div>

					<p class="mt-3 border-t border-border pt-3 text-xs leading-relaxed text-muted-foreground">
						{activeTemplate?.disclaimer ??
							'Unofficial prep tracker. Always verify requirements on official portals.'}
					</p>
				</div>
			{/if}

			<!-- Main Content -->
			<main
				id="main-content"
				class="min-w-0 flex-1 px-4 py-6 pb-[calc(6rem+env(safe-area-inset-bottom))] sm:px-6 lg:px-8 lg:py-8 lg:pb-12 print:p-0"
			>
				<div class="mx-auto max-w-[1120px]">
					{@render children()}
				</div>
			</main>
		</div>

		<!-- Mobile Bottom Nav -->
		<nav
			aria-label="Mobile quick navigation"
			class="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-border bg-card pb-[env(safe-area-inset-bottom)] lg:hidden print:hidden"
		>
			{#each mobileTabItems as item}
				<a
					href={item.href}
					aria-current={isActive(item.href) ? 'page' : undefined}
					class="flex min-h-11 flex-col items-center justify-center gap-1 py-2 text-[11px] font-medium {isActive(
						item.href
					)
						? 'font-semibold text-primary'
						: 'text-muted-foreground'}"
				>
					<item.icon size={18} strokeWidth={1.85} />
					<span>{item.shortLabel}</span>
				</a>
			{/each}
			<button
				type="button"
				onclick={() => (mobileMenuOpen = !mobileMenuOpen)}
				aria-expanded={mobileMenuOpen}
				aria-controls="mobile-nav-drawer"
				class="flex min-h-11 flex-col items-center justify-center gap-1 py-2 text-[11px] font-medium {isMoreTabActive ||
				mobileMenuOpen
					? 'font-semibold text-primary'
					: 'text-muted-foreground'}"
			>
				<Menu size={18} strokeWidth={1.85} />
				<span>More</span>
			</button>
		</nav>
	</div>

	<ProductTour />
{/if}

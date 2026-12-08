<script lang="ts">
	import { page } from '$app/state';
	import { t } from '#lib/i18n/index.svelte.ts';
	import { auth } from '#lib/auth.svelte.ts';
	import Icon from './Icon.svelte';
	import { navItems } from './nav.ts';

	let { showNav = true }: { showNav?: boolean } = $props();

	const initials = $derived(
		(auth.user?.name ?? '')
			.split(/\s+/)
			.filter(Boolean)
			.slice(0, 2)
			.map((part) => part[0]?.toUpperCase())
			.join('') || '?'
	);
</script>

<header class="top">
	<a class="brand" href="/" aria-label="What Should We Watch?">What Should <span aria-hidden="true">We</span> Watch?</a>

	{#if showNav}
		<nav class="top-nav" aria-label={t('nav.main')}>
			{#each navItems as item (item.href)}
				<a href={item.href} aria-current={page.url.pathname === item.href ? 'page' : undefined}>{t(item.label)}</a>
			{/each}
		</nav>

		<div class="actions">
			<a class="icon-btn" href="/suche" aria-label={t('nav.searchAction')}><Icon name="search" /></a>
			<a
				class="avatar"
				href="/profil"
				aria-label={t('nav.profile')}
				aria-current={page.url.pathname === '/profil' ? 'page' : undefined}>{initials}</a
			>
		</div>
	{/if}
</header>

<style>
	.top {
		position: sticky;
		top: 0;
		z-index: 20;
		display: flex;
		align-items: center;
		gap: 12px;
		padding: 12px var(--gutter);
		padding-top: calc(12px + env(safe-area-inset-top));
		min-height: 60px;
		background: linear-gradient(var(--ground) 60%, rgba(20, 10, 14, 0));
	}
	.brand {
		font: 800 21px/1 var(--font-display);
		text-transform: uppercase;
		letter-spacing: 0.01em;
		white-space: nowrap;
	}
	.brand span {
		color: var(--amber);
	}
	.top-nav {
		display: none;
	}
	.actions {
		margin-left: auto;
		display: flex;
		align-items: center;
		gap: 6px;
	}
	.icon-btn {
		width: 44px;
		height: 44px;
		display: grid;
		place-items: center;
		border-radius: 50%;
		color: var(--mute);
		transition:
			color 0.2s,
			background 0.2s;
	}
	.icon-btn:hover {
		color: var(--screen);
		background: var(--velvet);
	}
	.avatar {
		width: 36px;
		height: 36px;
		border-radius: 50%;
		display: grid;
		place-items: center;
		font: 700 13px/1 var(--font-ui);
		color: var(--amber-ink);
		background: var(--amber);
	}
	.avatar[aria-current='page'] {
		box-shadow:
			0 0 0 2px var(--ground),
			0 0 0 4px var(--amber);
	}

	@media (min-width: 900px) {
		.top {
			padding-top: 18px;
			padding-bottom: 18px;
		}
		.brand {
			font-size: 24px;
		}
		.top-nav {
			display: flex;
			gap: 4px;
			margin-left: 28px;
		}
		.top-nav a {
			padding: 10px 14px;
			border-radius: 20px;
			font-weight: 600;
			font-size: 15px;
			color: var(--mute);
		}
		.top-nav a:hover {
			color: var(--screen);
		}
		.top-nav a[aria-current='page'] {
			color: var(--screen);
			background: var(--velvet);
		}
	}
</style>

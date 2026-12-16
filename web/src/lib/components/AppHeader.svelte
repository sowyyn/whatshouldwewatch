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
	<a class="brand" href="/" aria-label="What Should We Watch?">
		<!-- App-Symbol „Samt-W“ (wie static/icon.svg), hier in der gewählten Akzentfarbe -->
		<svg class="logo" viewBox="0 0 512 512" aria-hidden="true">
			<defs><clipPath id="logo-clip"><rect width="512" height="512" rx="112" /></clipPath></defs>
			<g clip-path="url(#logo-clip)">
				<rect width="512" height="512" class="logo-bg" />
				<path d="M60 552 L180 330 H332 L452 552 Z" class="logo-cone" />
			</g>
			<path transform="translate(116 120) scale(1.17)" d="M0 0H44L72 112L98 0H142L168 112L196 0H240L194 170H146L120 64L94 170H46Z" class="logo-w" />
			<circle cx="256" cy="400" r="16" class="logo-dot" />
		</svg>
		<span class="brand-text">What Should <span class="we" aria-hidden="true">We</span> Watch?</span>
	</a>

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
		background: linear-gradient(var(--ground) 60%, rgb(var(--ground-rgb) / 0));
	}
	.brand {
		font: 800 21px/1 var(--font-display);
		text-transform: uppercase;
		letter-spacing: 0.01em;
		white-space: nowrap;
	}
	.brand {
		display: inline-flex;
		align-items: center;
		gap: 10px;
	}
	.brand .we {
		color: var(--amber);
	}
	.logo {
		width: 30px;
		height: 30px;
		flex: none;
	}
	.logo-bg {
		fill: var(--velvet);
	}
	.logo-cone {
		fill: var(--amber);
		opacity: 0.22;
	}
	.logo-w {
		fill: var(--screen);
	}
	.logo-dot {
		fill: var(--amber);
	}
	/* schmale Handys (360 px): Platz für Suche und Profil lassen */
	@media (max-width: 389px) {
		.brand {
			font-size: 19px;
			gap: 8px;
		}
		.logo {
			width: 24px;
			height: 24px;
		}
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

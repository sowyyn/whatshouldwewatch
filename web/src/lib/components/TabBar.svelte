<script lang="ts">
	import { page } from '$app/state';
	import { t } from '#lib/i18n/index.svelte.ts';
	import Icon from './Icon.svelte';
	import { navItems } from './nav.ts';
</script>

<nav class="tabs" aria-label={t('nav.main')}>
	{#each navItems as item (item.href)}
		<a href={item.href} aria-current={page.url.pathname === item.href ? 'page' : undefined}>
			<Icon name={item.icon} />
			{t(item.label)}
		</a>
	{/each}
</nav>

<style>
	.tabs {
		position: fixed;
		left: 0;
		right: 0;
		bottom: 0;
		z-index: 30;
		display: flex;
		justify-content: space-around;
		padding: 6px 8px calc(6px + env(safe-area-inset-bottom));
		background: rgb(var(--ground-rgb) / 0.94);
		backdrop-filter: blur(14px);
		border-top: 1px solid var(--velvet);
	}
	.tabs a {
		flex: 1;
		max-width: 96px;
		display: grid;
		justify-items: center;
		gap: 3px;
		padding: 6px 0;
		font-size: 11px;
		font-weight: 600;
		color: var(--faint);
	}
	.tabs a[aria-current='page'] {
		color: var(--amber);
	}
	.tabs a:hover {
		color: var(--screen);
	}
	@media (min-width: 900px) {
		.tabs {
			display: none;
		}
	}
</style>

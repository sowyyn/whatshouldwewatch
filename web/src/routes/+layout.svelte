<script lang="ts">
	import '#lib/styles/global.css';
	import AppHeader from '#lib/components/AppHeader.svelte';
	import TabBar from '#lib/components/TabBar.svelte';
	import { t } from '#lib/i18n/index.svelte.ts';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();
</script>

<svelte:head>
	<title>{t('app.name')}</title>
</svelte:head>

<AppHeader />
<main>
	{@render children()}
</main>
<TabBar />

<style>
	main {
		padding-bottom: calc(84px + env(safe-area-inset-bottom));
	}
	@media (min-width: 900px) {
		main {
			padding-bottom: 40px;
		}
	}
</style>

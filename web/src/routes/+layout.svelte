<script lang="ts">
	import '#lib/styles/global.css';
	import { onMount } from 'svelte';
	import { page } from '$app/state';
	import AppHeader from '#lib/components/AppHeader.svelte';
	import TabBar from '#lib/components/TabBar.svelte';
	import Welcome from '#lib/components/Welcome.svelte';
	import { auth } from '#lib/auth.svelte.ts';
	import { library } from '#lib/library.svelte.ts';
	import { deck } from '#lib/deck.svelte.ts';
	import { t } from '#lib/i18n/index.svelte.ts';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();

	// Diese Seiten funktionieren ohne Anmeldung
	const publicRoutes = ['/einladung', '/login', '/ueber'];
	let ready = $state(false);

	const isPublic = $derived(publicRoutes.includes(page.url.pathname));
	const signedIn = $derived(auth.user !== null);

	onMount(async () => {
		await auth.restore();
		ready = true;
	});

	// Bibliothek laden, sobald jemand angemeldet ist; beim Abmelden vergessen
	$effect(() => {
		if (auth.user) library.load().catch(() => {});
		else {
			library.reset();
			deck.reset();
		}
	});
</script>

<svelte:head>
	<title>{t('app.name')}</title>
</svelte:head>

<AppHeader showNav={signedIn} />
<main class:with-tabs={signedIn}>
	{#if isPublic}
		{@render children()}
	{:else if ready}
		{#if signedIn}
			{@render children()}
		{:else}
			<Welcome />
		{/if}
	{/if}
</main>
{#if signedIn}
	<TabBar />
{/if}

<style>
	main {
		padding-bottom: 40px;
	}
	main.with-tabs {
		padding-bottom: calc(84px + env(safe-area-inset-bottom));
	}
	@media (min-width: 900px) {
		main.with-tabs {
			padding-bottom: 40px;
		}
	}
</style>

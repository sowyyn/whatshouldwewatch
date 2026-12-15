<script lang="ts">
	import '#lib/styles/global.css';
	import { onMount } from 'svelte';
	import { page } from '$app/state';
	import { afterNavigate, beforeNavigate } from '$app/navigation';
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
		try {
			await auth.restore();
		} finally {
			ready = true;
			// Startbild aus app.html ausblenden, sobald die erste Seite steht. Die Startseite meldet sich selbst,
			// wenn ihre Daten da sind (sonst flackern die Abschnitte nacheinander herein); Sicherheitsnetz nach 3 s.
			if (page.url.pathname !== '/' || !auth.user) window.wsswHideSplash?.();
			setTimeout(() => window.wsswHideSplash?.(), 3000);
		}
	});

	// Zurück-Taste: wieder an die Stelle scrollen, an der man die Seite verlassen hat.
	// SvelteKit versucht das selbst, aber die meisten Seiten laden ihre Inhalte erst nach dem Öffnen –
	// dann ist die Seite noch zu kurz. Deshalb so lange nachfassen, bis sie lang genug ist (höchstens 8 s).
	const scrollPositions = new Map<string, number>();
	let stopRestore: (() => void) | null = null;
	beforeNavigate(({ from }) => {
		if (from?.url) scrollPositions.set(from.url.pathname, window.scrollY);
	});
	afterNavigate(({ type, to }) => {
		stopRestore?.();
		stopRestore = null;
		if (type !== 'popstate' || !to?.url) return;
		const y = scrollPositions.get(to.url.pathname);
		if (!y) return;
		const until = Date.now() + 8000;
		let frame = 0;
		const stop = () => {
			cancelAnimationFrame(frame);
			removeEventListener('touchstart', stop);
			removeEventListener('wheel', stop);
			removeEventListener('keydown', stop);
			stopRestore = null;
		};
		// selbst gescrollt: nicht mehr dazwischenfunken
		addEventListener('touchstart', stop, { passive: true });
		addEventListener('wheel', stop, { passive: true });
		addEventListener('keydown', stop);
		const step = () => {
			const max = document.documentElement.scrollHeight - window.innerHeight;
			if (max >= y - 2) {
				window.scrollTo(0, y);
				// Bilder und späte Inhalte können noch kurz nachschieben: einmal nachjustieren
				setTimeout(() => {
					if (stopRestore === stop && Math.abs(window.scrollY - y) > 2) window.scrollTo(0, y);
					stop();
				}, 300);
				return;
			}
			if (Date.now() > until) return stop();
			frame = requestAnimationFrame(step);
		};
		stopRestore = stop;
		frame = requestAnimationFrame(step);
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

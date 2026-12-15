<script lang="ts">
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { auth, errorCode, hashParam } from '#lib/auth.svelte.ts';
	import { t, errorText } from '#lib/i18n/index.svelte.ts';

	let error = $state<string | null>(null);

	// Neuer Link im selben Tab (nur der Teil nach # ändert sich): Seite neu laden, sonst bliebe der alte Stand stehen
	$effect(() => {
		const reload = () => location.reload();
		window.addEventListener('hashchange', reload);
		return () => window.removeEventListener('hashchange', reload);
	});

	onMount(async () => {
		const key = hashParam('key');
		// Schlüssel sofort aus der Adresszeile entfernen
		history.replaceState(null, '', '/login');
		if (!key) {
			error = 'key_missing';
			return;
		}
		// Schon mit einem anderen Konto angemeldet: nicht stillschweigend wechseln
		// (sonst könnte jemand einem anderen seinen eigenen Link unterschieben)
		if (auth.user && auth.loginKey && auth.loginKey !== key && !confirm(t('login.switchConfirm', { name: auth.user.name }))) {
			await goto('/', { replaceState: true });
			return;
		}
		try {
			await auth.loginWithKey(key);
			await goto('/', { replaceState: true });
		} catch (err) {
			error = errorCode(err);
		}
	});

</script>

<section class="page">
	{#if error}
		<h1 class="display">{t('login.title')}</h1>
		<p class="lead error-text" role="alert">{errorText(error)}</p>
	{:else}
		<p class="lead" role="status">{t('login.working')}</p>
	{/if}
</section>

<style>
	.page {
		padding: 24px var(--gutter);
		display: grid;
		gap: 18px;
		max-width: 640px;
	}
	h1 {
		font-size: clamp(44px, 12vw, 80px);
		line-height: 0.9;
		text-wrap: balance;
	}
	.lead {
		max-width: 52ch;
	}
</style>

<script lang="ts">
	import { onMount } from 'svelte';
	import { replaceState } from '$app/navigation';
	import { searchTitles, type TitleSummary, type PersonSummary } from '#lib/tmdb.ts';
	import { errorCode } from '#lib/auth.svelte.ts';
	import { t, i18n, errorText } from '#lib/i18n/index.svelte.ts';
	import PosterCard from '#lib/components/PosterCard.svelte';
	import PersonCard from '#lib/components/PersonCard.svelte';
	import TmdbCredit from '#lib/components/TmdbCredit.svelte';
	import Icon from '#lib/components/Icon.svelte';

	let query = $state(new URLSearchParams(location.search).get('q') ?? '');
	let results = $state<(TitleSummary | PersonSummary)[]>([]);
	let page = $state(1);
	let totalPages = $state(0);
	let status = $state<'idle' | 'loading' | 'done' | 'more'>('idle');
	let error = $state<string | null>(null);
	let input: HTMLInputElement;

	let controller: AbortController | null = null;
	let timer: ReturnType<typeof setTimeout> | undefined;

	async function run(q: string, nextPage = 1) {
		controller?.abort();
		const trimmed = q.trim();
		replaceState(trimmed ? `/suche?q=${encodeURIComponent(trimmed)}` : '/suche', {});
		if (!trimmed) {
			results = [];
			status = 'idle';
			error = null;
			return;
		}
		controller = new AbortController();
		status = nextPage === 1 ? 'loading' : 'more';
		error = null;
		try {
			const res = await searchTitles(trimmed, nextPage, controller.signal);
			results = nextPage === 1 ? res.results : [...results, ...res.results];
			page = res.page;
			totalPages = res.totalPages;
			status = 'done';
		} catch (err) {
			if ((err as { isAbort?: boolean }).isAbort) return;
			error = errorCode(err);
			status = 'done';
		}
	}

	function onInput() {
		clearTimeout(timer);
		timer = setTimeout(() => run(query), 300);
	}


	// Sprache gewechselt: Ergebnisse in der neuen Sprache laden
	let lastLocale = i18n.locale;
	$effect(() => {
		if (i18n.locale !== lastLocale) {
			lastLocale = i18n.locale;
			run(query);
		}
	});

	onMount(() => {
		// mit Suchbegriff (z. B. zurück von einem Titel) nicht fokussieren: die Tastatur würde aufgehen
		if (query) run(query);
		else input.focus();
	});
</script>

<div class="page">
	<h1 class="visually-hidden">{t('nav.search')}</h1>
	<form class="search" role="search" onsubmit={(e) => (e.preventDefault(), run(query))}>
		<label class="field">
			<span class="visually-hidden">{t('search.label')}</span>
			<Icon name="search" />
			<input
				bind:this={input}
				bind:value={query}
				oninput={onInput}
				type="search"
				placeholder={t('search.placeholder')}
				autocomplete="off"
				enterkeyhint="search"
				maxlength="100"
			/>
		</label>
	</form>

	{#if error}
		<p class="message error-text" role="alert">{errorText(error)}</p>
	{:else if status === 'idle'}
		<p class="message">{t('search.hint')}</p>
		<a class="btn btn-ghost lists-link" href="/listen"><Icon name="library" size={20} />{t('lists.lead')}</a>
	{:else if status === 'loading'}
		<p class="message" role="status">{t('search.loading')}</p>
	{:else if results.length === 0}
		<p class="message" role="status">{t('search.empty', { q: query.trim() })}</p>
	{:else}
		<ul class="grid" aria-label={t('search.results')}>
			{#each results as item (item.type + item.id)}
				<li>{#if item.type === 'person'}<PersonCard person={item} />{:else}<PosterCard {item} score={item.rating} quickSeen />{/if}</li>
			{/each}
		</ul>
		{#if page < totalPages}
			<button class="btn btn-ghost more" onclick={() => run(query, page + 1)} disabled={status === 'more'}>
				{status === 'more' ? t('search.loading') : t('search.more')}
			</button>
		{/if}
	{/if}
</div>
{#if results.length}<TmdbCredit />{/if}

<style>
	.page {
		padding: 4px var(--gutter) 0;
		display: grid;
		gap: 20px;
	}
	.search {
		position: sticky;
		top: 64px;
		z-index: 10;
	}
	.field {
		display: flex;
		align-items: center;
		gap: 10px;
		height: 52px;
		padding: 0 16px;
		border-radius: var(--radius-pill);
		background: var(--velvet);
		border: 1px solid var(--velvet-line);
		color: var(--mute);
	}
	.field:focus-within {
		border-color: var(--amber);
	}
	input {
		flex: 1;
		min-width: 0;
		height: 100%;
		background: none;
		border: 0;
		outline: none;
		color: var(--screen);
		font: 17px/1 var(--font-ui);
	}
	input::placeholder {
		color: var(--faint);
	}
	.message {
		color: var(--mute);
		max-width: 52ch;
	}
	.grid {
		list-style: none;
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(96px, 1fr));
		gap: 18px 10px;
	}
	.more {
		justify-self: center;
	}
	.lists-link {
		justify-self: start;
		height: auto;
		min-height: 48px;
		padding-block: 10px;
		text-align: left;
		white-space: normal;
	}
	@media (min-width: 900px) {
		.search {
			top: 80px;
			max-width: 640px;
		}
		.grid {
			grid-template-columns: repeat(auto-fill, minmax(168px, 1fr));
			gap: 26px 18px;
		}
	}
</style>

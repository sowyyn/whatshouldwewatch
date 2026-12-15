<script lang="ts">
	import { onMount } from 'svelte';
	import { becauseText, getRecommendations, GENRES, type RecommendationList, type Recommendation } from '#lib/tmdb.ts';
	import type { MessageKey } from '#lib/i18n/de.ts';
	import { errorCode } from '#lib/auth.svelte.ts';
	import { t, i18n, errorText } from '#lib/i18n/index.svelte.ts';
	import PosterCard from '#lib/components/PosterCard.svelte';
	import TmdbCredit from '#lib/components/TmdbCredit.svelte';
	import Icon from '#lib/components/Icon.svelte';

	let recs = $state<RecommendationList | null>(null);
	let error = $state<string | null>(null);
	const ONLY_KEY = 'wsww.recsOnlyMine';
	let onlyMine = $state(localStorage.getItem(ONLY_KEY) === '1');
	// Filme/Serien und Genre (auf dem Gerät gemerkt)
	const FILTER_KEY = 'wsww.recsFilter';
	const savedFilter = (() => {
		try {
			return JSON.parse(localStorage.getItem(FILTER_KEY) || '{}');
		} catch {
			return {};
		}
	})();
	let type = $state<'all' | 'movie' | 'tv'>(savedFilter.type === 'movie' || savedFilter.type === 'tv' ? savedFilter.type : 'all');
	let genre = $state<string | null>(GENRES.some((g) => g.key === savedFilter.genre) ? savedFilter.genre : null);
	const genreChoices = $derived(GENRES.filter((g) => type !== 'tv' || g.tv));

	function saveFilter() {
		localStorage.setItem(FILTER_KEY, JSON.stringify({ type, genre }));
		load();
	}
	function setType(next: 'all' | 'movie' | 'tv') {
		if (next === type) return;
		type = next;
		if (genre && type === 'tv' && !GENRES.find((g) => g.key === genre)?.tv) genre = null;
		saveFilter();
	}
	function setGenre(next: string | null) {
		genre = genre === next ? null : next;
		saveFilter();
	}

	// Trash-Abend: bewusst schwache, aber bekannte Titel (gilt nur für diesen Besuch)
	let trash = $state(new URLSearchParams(location.search).has('trash'));
	// Für heute Abend: Empfehlungen und eigene Watchlist im Wechsel (?abend)
	let tonight = $state(!new URLSearchParams(location.search).has('trash') && new URLSearchParams(location.search).has('abend'));
	function setMode(next: 'normal' | 'trash' | 'tonight') {
		trash = next === 'trash';
		tonight = next === 'tonight';
		history.replaceState(history.state, '', trash ? '/empfehlungen?trash' : tonight ? '/empfehlungen?abend' : '/empfehlungen');
		load();
	}
	const subFor = (r: Recommendation) => (r.fromWatchlist ? t('rec.fromWatchlist') : becauseText(r.because, t) || undefined);

	function load() {
		error = null;
		recs = null;
		getRecommendations(onlyMine, trash, { type, genre, tonight })
			.then((r) => (recs = r))
			.catch((err) => (error = errorCode(err)));
	}

	// neu laden, wenn die Sprache wechselt
	let lastLocale = i18n.locale;
	$effect(() => {
		if (i18n.locale !== lastLocale) {
			lastLocale = i18n.locale;
			load();
		}
	});

	onMount(load);


	function toggleMine() {
		onlyMine = !onlyMine;
		localStorage.setItem(ONLY_KEY, onlyMine ? '1' : '0');
		load();
	}

</script>

<div class="page">
	<h1 class="display">{trash ? t('rec.trashTitle') : tonight ? t('rec.tonightTitle') : t('rec.title')}</h1>
	<div class="toggles">
		<button class="chip" aria-pressed={onlyMine} onclick={toggleMine}>
			{#if onlyMine}<Icon name="check" size={16} />{/if}{t('rec.onlyMine')}
		</button>
		<button class="chip" aria-pressed={tonight} onclick={() => setMode(tonight ? 'normal' : 'tonight')}>
			{#if tonight}<Icon name="check" size={16} />{/if}{t('rec.tonight')}
		</button>
		<button class="chip" aria-pressed={trash} onclick={() => setMode(trash ? 'normal' : 'trash')}>
			{#if trash}<Icon name="check" size={16} />{/if}{t('rec.trash')}
		</button>
	</div>
	<div class="toggles" role="group" aria-label={t('gsugg.typeLabel')}>
		<button class="chip" aria-pressed={type === 'all'} onclick={() => setType('all')}>{t('gsugg.typeAll')}</button>
		<button class="chip" aria-pressed={type === 'movie'} onclick={() => setType('movie')}>{t('lists.movies')}</button>
		<button class="chip" aria-pressed={type === 'tv'} onclick={() => setType('tv')}>{t('lists.series')}</button>
	</div>
	<div class="genres" role="group" aria-label={t('gsugg.genreLabel')}>
		<button class="chip" aria-pressed={genre === null} onclick={() => setGenre(null)}>{t('library.allGenres')}</button>
		{#each genreChoices as g (g.key)}
			<button class="chip" aria-pressed={genre === g.key} onclick={() => setGenre(g.key)}>{t(`genre.${g.key}` as MessageKey)}</button>
		{/each}
	</div>
	{#if trash}<p class="message">{t('rec.trashLead')}</p>{/if}
	{#if tonight}<p class="message">{t('rec.tonightLead')}</p>{/if}

	{#if error}
		<p class="error-text" role="alert">{errorText(error)}</p>
	{:else if !recs}
		<p class="message" role="status">{t('search.loading')}</p>
	{:else if recs.basedOn === 0}
		<div class="empty">
			<p class="message">{t('rec.needMore')}</p>
			<a class="btn btn-primary" href="/nachtragen"><Icon name="cards" size={20} />{t('swipe.more')}</a>
		</div>
	{:else}
		<p class="message">{t('rec.lead', { n: recs.basedOn })}</p>
		{#if recs.noServices}
			<div class="empty">
				<p class="message">{t('rec.noServices')}</p>
				<a class="btn btn-primary" href="/profil">{t('rec.chooseServices')}</a>
			</div>
		{:else if recs.results.length === 0}
			<p class="message">{type !== 'all' || genre ? t('rec.emptyFilter') : onlyMine ? t('rec.emptyMine') : t('rec.empty')}</p>
		{:else}
			<ul class="grid">
				{#each recs.results as r (r.type + r.id)}
					<li><PosterCard item={r} sub={subFor(r)} score={r.rating} quickSeen /></li>
				{/each}
			</ul>
		{/if}
		{#if recs.needMore}
			<a class="btn btn-ghost more" href="/nachtragen"><Icon name="cards" size={20} />{t('swipe.more')}</a>
		{/if}
	{/if}
</div>
{#if recs?.results.length}<TmdbCredit />{/if}

<style>
	.page {
		padding: 8px var(--gutter) 0;
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 18px;
	}
	h1 {
		font-size: clamp(40px, 11vw, 80px);
		line-height: 0.9;
		text-wrap: balance;
	}
	.message {
		color: var(--mute);
		max-width: 60ch;
	}
	.empty {
		display: grid;
		gap: 14px;
		justify-items: start;
	}
	.grid {
		list-style: none;
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(96px, 1fr));
		gap: 18px 10px;
	}
	.toggles {
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
	}
	.more {
		justify-self: start;
	}
	/* Genres: eine Zeile, waagrecht wischbar */
	.genres {
		display: flex;
		gap: 8px;
		overflow-x: auto;
		margin: 0 calc(var(--gutter) * -1);
		padding: 0 var(--gutter) 2px;
		scrollbar-width: none;
	}
	.genres::-webkit-scrollbar {
		display: none;
	}
	.genres .chip {
		flex: none;
	}
	.chip {
		justify-self: start;
		display: inline-flex;
		align-items: center;
		gap: 6px;
		height: 40px;
		padding: 0 16px;
		border-radius: var(--radius-pill);
		border: 1.5px solid var(--velvet-line);
		background: var(--velvet);
		color: var(--mute);
		font-weight: 600;
		font-size: 14px;
	}
	.chip[aria-pressed='true'] {
		border-color: var(--amber);
		background: var(--amber);
		color: var(--amber-ink);
	}
	@media (min-width: 900px) {
		.grid {
			grid-template-columns: repeat(auto-fill, minmax(168px, 1fr));
			gap: 26px 18px;
		}
	}
</style>

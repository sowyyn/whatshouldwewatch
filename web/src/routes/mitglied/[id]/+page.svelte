<script lang="ts">
	// Bibliothek einer Person aus einer gemeinsamen Gruppe (Spec 3.5: Gesehenes, Bewertungen, Watchlist)
	import { page } from '$app/state';
	import { getMember, memberLibrary } from '#lib/groups.ts';
	import type { LibraryEntry } from '#lib/library.svelte.ts';
	import { library } from '#lib/library.svelte.ts';
	import { errorCode } from '#lib/auth.svelte.ts';
	import { t } from '#lib/i18n/index.svelte.ts';
	import type { MessageKey } from '#lib/i18n/de.ts';
	import Avatar from '#lib/components/Avatar.svelte';
	import PosterCard from '#lib/components/PosterCard.svelte';
	import StarRating from '#lib/components/StarRating.svelte';
	import TopShelf from '#lib/components/TopShelf.svelte';
	import { readTop, type TopList } from '#lib/top10.ts';

	let topMovies = $state<TopList>([]);
	let topSeries = $state<TopList>([]);

	let name = $state('');
	let entries = $state<LibraryEntry[] | null>(null);
	let error = $state<string | null>(null);
	let tab = $state<'seen' | 'watchlist'>('seen');

	const id = $derived(page.params.id ?? '');

	$effect(() => {
		const userId = id;
		entries = null;
		error = null;
		Promise.all([getMember(userId), memberLibrary(userId)])
			.then(([u, list]) => {
				name = u.name;
				topMovies = readTop(u, 'movie');
				topSeries = readTop(u, 'tv');
				entries = list;
			})
			.catch((err) => (error = errorCode(err) === 'the requested resource wasn\'t found' ? 'member_hidden' : errorCode(err)));
	});

	const seen = $derived(
		(entries ?? [])
			.filter((e) => e.status === 'seen')
			.sort((a, b) => (b.rating || 0) - (a.rating || 0) || b.updated.localeCompare(a.updated))
	);
	const watchlist = $derived((entries ?? []).filter((e) => e.status === 'watchlist'));
	/** Titel, die wir beide auf der Watchlist haben */
	const sharedWatchlist = $derived(watchlist.filter((e) => library.get(e.media_type, e.tmdb_id)?.status === 'watchlist'));
	const list = $derived(tab === 'seen' ? seen : watchlist);

	const toItem = (e: LibraryEntry) => ({ id: e.tmdb_id, type: e.media_type, title: e.title, year: e.year || null, poster: e.poster || null });

	function errorText(code: string) {
		const key = `error.${code}` as MessageKey;
		return t(key) === key ? t('error.unknown') : t(key);
	}
</script>

<div class="page">
	{#if error}
		<p class="error-text" role="alert">{errorText(error)}</p>
	{:else if entries === null}
		<p class="message" role="status">{t('search.loading')}</p>
	{:else}
		<header class="head">
			<Avatar {name} {id} size={64} />
			<div>
				<h1 class="display">{name}</h1>
				<p class="message">{t('member.stats', { seen: seen.length, watchlist: watchlist.length })}</p>
			</div>
		</header>

		{#if topMovies.length}
			<section class="top" aria-labelledby="top-m">
				<h2 id="top-m">{t('top.ofPerson', { name })} · {t('top.movies')}</h2>
				<TopShelf list={topMovies} label={t('top.movies')} />
			</section>
		{/if}
		{#if topSeries.length}
			<section class="top" aria-labelledby="top-s">
				<h2 id="top-s">{t('top.ofPerson', { name })} · {t('top.series')}</h2>
				<TopShelf list={topSeries} label={t('top.series')} />
			</section>
		{/if}

		{#if sharedWatchlist.length}
			<p class="shared">{t('member.sharedWatchlist', { n: sharedWatchlist.length })}</p>
		{/if}

		<div class="tabs" role="tablist">
			<button role="tab" aria-selected={tab === 'seen'} onclick={() => (tab = 'seen')}>
				{t('library.tabSeen')}<span class="count">{seen.length}</span>
			</button>
			<button role="tab" aria-selected={tab === 'watchlist'} onclick={() => (tab = 'watchlist')}>
				{t('library.tabWatchlist')}<span class="count">{watchlist.length}</span>
			</button>
		</div>

		{#if list.length === 0}
			<p class="message">{tab === 'seen' ? t('member.emptySeen', { name }) : t('member.emptyWatchlist', { name })}</p>
		{:else}
			<ul class="grid">
				{#each list as e (e.id)}
					<li>
						<PosterCard item={toItem(e)} sub={tab === 'seen' && !e.rating ? t('library.ratingPending') : undefined} />
						{#if tab === 'seen' && e.rating}
							<span class="their"><StarRating value={e.rating} readonly size={14} /></span>
						{/if}
					</li>
				{/each}
			</ul>
		{/if}
	{/if}
</div>

<style>
	.page {
		padding: 8px var(--gutter) 0;
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 16px;
	}
	.head {
		display: flex;
		align-items: center;
		gap: 16px;
	}
	h1 {
		font-size: clamp(40px, 11vw, 72px);
		line-height: 0.9;
		overflow-wrap: anywhere;
	}
	.message {
		color: var(--mute);
	}
	.top {
		display: grid;
		gap: 8px;
		min-width: 0;
	}
	.top h2 {
		font: 800 22px/1 var(--font-display);
		text-transform: uppercase;
	}
	.shared {
		color: var(--amber);
		font-weight: 650;
	}
	.tabs {
		display: flex;
		gap: 4px;
		border-bottom: 1px solid var(--velvet);
	}
	.tabs button {
		display: inline-flex;
		align-items: center;
		gap: 8px;
		height: 46px;
		padding: 0 14px;
		font-weight: 650;
		color: var(--mute);
		border-bottom: 2px solid transparent;
		margin-bottom: -1px;
	}
	.tabs button[aria-selected='true'] {
		color: var(--screen);
		border-bottom-color: var(--amber);
	}
	.count {
		min-width: 22px;
		height: 22px;
		padding: 0 6px;
		border-radius: 11px;
		display: inline-grid;
		place-items: center;
		background: var(--velvet);
		font-size: 12px;
	}
	.grid {
		list-style: none;
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(96px, 1fr));
		gap: 18px 10px;
	}
	.their {
		display: block;
		line-height: 0;
		margin-top: 2px;
	}
	@media (min-width: 900px) {
		.grid {
			grid-template-columns: repeat(auto-fill, minmax(168px, 1fr));
			gap: 26px 18px;
		}
	}
</style>

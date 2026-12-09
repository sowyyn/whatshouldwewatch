<script lang="ts">
	// Bibliothek einer Person aus einer gemeinsamen Gruppe (Spec 3.5: Gesehenes, Bewertungen, Watchlist)
	import { page } from '$app/state';
	import { getMember, memberLibrary } from '#lib/groups.ts';
	import type { LibraryEntry } from '#lib/library.svelte.ts';
	import { library } from '#lib/library.svelte.ts';
	import { errorCode } from '#lib/auth.svelte.ts';
	import { t, errorText, i18n } from '#lib/i18n/index.svelte.ts';
	import type { MessageKey } from '#lib/i18n/de.ts';
	import Avatar from '#lib/components/Avatar.svelte';
	import PosterCard from '#lib/components/PosterCard.svelte';
	import StarRating from '#lib/components/StarRating.svelte';
	import TopShelf from '#lib/components/TopShelf.svelte';
	import { readTop, type TopList } from '#lib/top10.ts';
	import { imageUrl, titleHref } from '#lib/tmdb.ts';
	import { auth } from '#lib/auth.svelte.ts';

	let topMovies = $state<TopList>([]);
	let topSeries = $state<TopList>([]);

	let name = $state('');
	let entries = $state<LibraryEntry[] | null>(null);
	let error = $state<string | null>(null);
	let tab = $state<'seen' | 'watchlist' | 'common'>('seen');
	let type = $state<'all' | 'movie' | 'tv'>('all');
	let compareSort = $state<'diff' | 'agree' | 'best'>('diff');

	// Zurück-Taste: Reiter und Filter so wiederherstellen, wie man sie verlassen hat
	export const snapshot = {
		capture: () => ({ tab, type, compareSort }),
		restore: (v: { tab: typeof tab; type: typeof type; compareSort: typeof compareSort }) => {
			tab = v.tab;
			type = v.type;
			compareSort = v.compareSort;
		}
	};
	const ofType = (e: LibraryEntry) => type === 'all' || e.media_type === type;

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
			.filter((e) => e.status === 'seen' && ofType(e))
			.sort((a, b) => (b.rating || 0) - (a.rating || 0) || b.updated.localeCompare(a.updated))
	);
	const watchlist = $derived((entries ?? []).filter((e) => e.status === 'watchlist' && ofType(e)));
	/** Titel, die wir beide auf der Watchlist haben */
	const sharedWatchlist = $derived(watchlist.filter((e) => library.get(e.media_type, e.tmdb_id)?.status === 'watchlist'));
	const list = $derived(tab === 'seen' ? seen : watchlist);

	// Gemeinsam gesehen: beide Bewertungen nebeneinander
	type Pair = { e: LibraryEntry; mine: number; theirs: number; diff: number };
	const common = $derived(
		seen
			.map((e) => ({ e, mine: library.get(e.media_type, e.tmdb_id) }))
			.filter((x) => x.mine?.status === 'seen')
			.map((x) => ({ e: x.e, mine: x.mine!.rating || 0, theirs: x.e.rating || 0, diff: 0 }) as Pair)
			.map((p) => ({ ...p, diff: p.mine && p.theirs ? Math.abs(p.mine - p.theirs) : -1 }))
	);
	const rated = $derived(common.filter((p) => p.diff >= 0));
	const avgDiff = $derived(rated.length ? rated.reduce((s, p) => s + p.diff, 0) / rated.length : 0);
	const sortedCommon = $derived(
		[...common].sort((a, b) =>
			compareSort === 'diff'
				? b.diff - a.diff || b.mine + b.theirs - (a.mine + a.theirs)
				: compareSort === 'agree'
					? (a.diff < 0 ? 99 : a.diff) - (b.diff < 0 ? 99 : b.diff) || b.mine + b.theirs - (a.mine + a.theirs)
					: b.mine + b.theirs - (a.mine + a.theirs)
		)
	);
	const agreement = $derived(
		rated.length < 3 ? '' : avgDiff < 1 ? t('member.agreeHigh') : avgDiff < 1.8 ? t('member.agreeMid') : t('member.agreeLow')
	);

	const toItem = (e: LibraryEntry) => ({ id: e.tmdb_id, type: e.media_type, title: e.title, year: e.year || null, poster: e.poster || null });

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
			<button role="tab" aria-selected={tab === 'common'} onclick={() => (tab = 'common')}>
				{t('member.tabCommon')}<span class="count">{common.length}</span>
			</button>
		</div>

		<div class="controls">
			<div class="segmented" role="group" aria-label={t('member.filterType')}>
				{#each [['all', 'library.all'], ['movie', 'person.filterMovies'], ['tv', 'person.filterSeries']] as [value, label] (value)}
					<button aria-pressed={type === value} onclick={() => (type = value as typeof type)}>{t(label as MessageKey)}</button>
				{/each}
			</div>
			{#if tab === 'common' && common.length > 1}
				<label class="sort">
					<span class="visually-hidden">{t('library.sort')}</span>
					<select class="input" bind:value={compareSort}>
						<option value="diff">{t('member.sortDiff')}</option>
						<option value="agree">{t('member.sortAgree')}</option>
						<option value="best">{t('member.sortBest')}</option>
					</select>
				</label>
			{/if}
		</div>

		{#if tab === 'common'}
			{#if common.length === 0}
				<p class="message">{t('member.commonEmpty', { name })}</p>
			{:else}
				<p class="summary">
					{t('member.commonSummary', { n: common.length, name })}
					{#if rated.length}
						{t('member.commonDiff', { d: avgDiff.toLocaleString(i18n.locale, { maximumFractionDigits: 1 }) })}
						{#if agreement}<strong>{agreement}</strong>{/if}
					{/if}
				</p>
				<ul class="pairs">
					{#each sortedCommon as p (p.e.id)}
						<li>
							<a class="pair-poster" href={titleHref({ type: p.e.media_type, id: p.e.tmdb_id })}>
								{#if p.e.poster}<img src={imageUrl(p.e.poster, 'w185')} alt="" loading="lazy" />{/if}
							</a>
							<a class="pair-title" href={titleHref({ type: p.e.media_type, id: p.e.tmdb_id })}>
								{p.e.title}{#if p.e.year}<span class="year"> · {p.e.year}</span>{/if}
							</a>
							<span
								class="scores"
								aria-label={t('member.compareAria', {
									me: p.mine ? t('rating.aria', { n: p.mine }) : t('library.ratingPending'),
									name,
									them: p.theirs ? t('rating.aria', { n: p.theirs }) : t('library.ratingPending')
								})}
							>
								<span class="score"><span class="who">{t('groups.you')}</span><b>{p.mine || '–'}</b></span>
								<span class="score"><span class="who">{name}</span><b>{p.theirs || '–'}</b></span>
								{#if p.diff >= 0}<span class="diff" class:big={p.diff >= 3} class:same={p.diff === 0}>{p.diff === 0 ? '=' : `±${p.diff}`}</span>{/if}
							</span>
						</li>
					{/each}
				</ul>
			{/if}
			{#if sharedWatchlist.length}
				<section class="both-watch" aria-labelledby="both-h">
					<h2 id="both-h">{t('member.bothWatchlist')}</h2>
					<ul class="grid">
						{#each sharedWatchlist as e (e.id)}<li><PosterCard item={toItem(e)} score={e.vote} quickSeen /></li>{/each}
					</ul>
				</section>
			{/if}
		{:else if list.length === 0}
			<p class="message">{tab === 'seen' ? t('member.emptySeen', { name }) : t('member.emptyWatchlist', { name })}</p>
		{:else}
			<ul class="grid">
				{#each list as e (e.id)}
					<li>
						<PosterCard item={toItem(e)} sub={tab === 'seen' && !e.rating ? t('library.ratingPending') : undefined} quickSeen />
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
	.controls {
		display: flex;
		flex-wrap: wrap;
		gap: 10px;
		align-items: center;
		justify-content: space-between;
	}
	.segmented {
		display: inline-flex;
		padding: 4px;
		gap: 4px;
		border-radius: var(--radius-pill);
		background: var(--velvet);
		border: 1px solid var(--velvet-line);
	}
	.segmented button {
		height: 36px;
		padding: 0 14px;
		border-radius: 18px;
		font-weight: 600;
		font-size: 14px;
		color: var(--mute);
	}
	.segmented button[aria-pressed='true'] {
		background: var(--amber);
		color: var(--amber-ink);
	}
	.sort select {
		height: 44px;
		width: auto;
		min-width: 190px;
		font-size: 14px;
	}
	.summary {
		color: var(--mute);
	}
	.summary strong {
		color: var(--screen);
		margin-left: 4px;
	}
	.pairs {
		list-style: none;
		display: grid;
	}
	.pairs li {
		display: grid;
		grid-template-columns: 40px minmax(0, 1fr) auto;
		align-items: center;
		gap: 12px;
		padding: 8px 0;
		border-top: 1px solid var(--velvet-line);
	}
	.pairs li:first-child {
		border-top: 0;
	}
	.pair-poster {
		aspect-ratio: 2 / 3;
		border-radius: 4px;
		overflow: hidden;
		background: var(--velvet);
	}
	.pair-poster img {
		width: 100%;
		height: 100%;
		object-fit: cover;
	}
	.pair-title {
		font-weight: 650;
		overflow-wrap: anywhere;
	}
	.year {
		color: var(--mute);
		font-weight: 500;
	}
	.scores {
		display: inline-flex;
		align-items: center;
		gap: 10px;
	}
	.score {
		display: grid;
		justify-items: center;
		min-width: 40px;
	}
	.score .who {
		font-size: 11px;
		color: var(--mute);
		max-width: 64px;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.score b {
		font: 800 24px/1 var(--font-display);
		font-variant-numeric: tabular-nums;
	}
	.diff {
		min-width: 36px;
		padding: 3px 6px;
		border-radius: var(--radius-pill);
		background: var(--velvet);
		color: var(--mute);
		font-size: 13px;
		font-weight: 700;
		text-align: center;
	}
	.diff.same {
		color: var(--amber);
	}
	.diff.big {
		color: var(--screen);
		border: 1px solid var(--velvet-line);
	}
	.both-watch {
		display: grid;
		gap: 12px;
	}
	.both-watch h2 {
		font: 800 22px/1 var(--font-display);
		text-transform: uppercase;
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

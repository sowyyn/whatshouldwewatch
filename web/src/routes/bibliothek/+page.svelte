<script lang="ts">
	import { library, type LibraryEntry, type LibraryStatus } from '#lib/library.svelte.ts';
	import { t } from '#lib/i18n/index.svelte.ts';
	import type { MessageKey } from '#lib/i18n/de.ts';
	import PosterCard from '#lib/components/PosterCard.svelte';
	import Icon from '#lib/components/Icon.svelte';

	type Sort = 'recent' | 'rating' | 'title' | 'seenOn';

	const params = new URLSearchParams(location.search);
	let tab = $state<LibraryStatus>((params.get('tab') as LibraryStatus) || 'seen');
	let sort = $state<Sort>('recent');
	let type = $state<'all' | 'movie' | 'tv'>('all');

	const tabs: { status: LibraryStatus; label: MessageKey; empty: MessageKey }[] = [
		{ status: 'seen', label: 'library.tabSeen', empty: 'library.emptySeen' },
		{ status: 'watchlist', label: 'library.tabWatchlist', empty: 'library.emptyWatchlist' },
		{ status: 'not_interested', label: 'library.tabNotInterested', empty: 'library.emptyNotInterested' }
	];

	const sorters: Record<Sort, (a: LibraryEntry, b: LibraryEntry) => number> = {
		recent: (a, b) => b.updated.localeCompare(a.updated),
		rating: (a, b) => (b.rating || 0) - (a.rating || 0) || b.updated.localeCompare(a.updated),
		title: (a, b) => a.title.localeCompare(b.title),
		seenOn: (a, b) => (b.seen_on || '').localeCompare(a.seen_on || '') || b.updated.localeCompare(a.updated)
	};

	const items = $derived(
		library
			.byStatus(tab)
			.filter((e) => type === 'all' || e.media_type === type)
			.sort(sorters[tab === 'seen' ? sort : sort === 'rating' || sort === 'seenOn' ? 'recent' : sort])
	);
	const counts = $derived(Object.fromEntries(tabs.map((x) => [x.status, library.byStatus(x.status).length])));
	const current = $derived(tabs.find((x) => x.status === tab)!);

	function selectTab(status: LibraryStatus) {
		tab = status;
		history.replaceState(history.state, '', status === 'seen' ? '/bibliothek' : `/bibliothek?tab=${status}`);
	}
</script>

<div class="page">
	<div class="title-row">
		<h1 class="display">{t('library.title')}</h1>
		<a class="btn btn-ghost" href="/nachtragen"><Icon name="cards" size={20} />{t('swipe.more')}</a>
	</div>

	<div class="tabs" role="tablist" aria-label={t('library.title')}>
		{#each tabs as x (x.status)}
			<button
				role="tab"
				aria-selected={tab === x.status}
				aria-controls="library-panel"
				onclick={() => selectTab(x.status)}
			>
				{t(x.label)}<span class="count">{counts[x.status] ?? 0}</span>
			</button>
		{/each}
	</div>

	<div class="controls">
		<div class="segmented" role="radiogroup" aria-label={t('person.credits')}>
			{#each [['all', 'library.all'], ['movie', 'person.filterMovies'], ['tv', 'person.filterSeries']] as [value, label] (value)}
				<button role="radio" aria-checked={type === value} onclick={() => (type = value as typeof type)}>
					{t(label as MessageKey)}
				</button>
			{/each}
		</div>
		<label class="sort">
			<span class="visually-hidden">{t('library.sort')}</span>
			<select class="input" bind:value={sort}>
				<option value="recent">{t('library.sortRecent')}</option>
				{#if tab === 'seen'}
					<option value="rating">{t('library.sortRating')}</option>
					<option value="seenOn">{t('library.sortSeenOn')}</option>
				{/if}
				<option value="title">{t('library.sortTitle')}</option>
			</select>
		</label>
	</div>

	<section id="library-panel" role="tabpanel">
		{#if !library.loaded}
			<p class="message" role="status">…</p>
		{:else if items.length === 0}
			<div class="empty">
				<p class="message">{t(current.empty)}</p>
				{#if tab !== 'not_interested'}
					<div class="cta">
						<a class="btn btn-primary" href="/nachtragen"><Icon name="cards" size={20} />{t('swipe.fillLibrary')}</a>
						<a class="btn btn-ghost" href="/suche"><Icon name="search" size={20} />{t('library.toSearch')}</a>
					</div>
				{/if}
			</div>
		{:else}
			<ul class="grid">
				{#each items as e (e.id)}
					<li>
						<PosterCard
							item={{ id: e.tmdb_id, type: e.media_type, title: e.title, year: e.year || null, poster: e.poster || null }}
							showRating={tab === 'seen'}
						/>
					</li>
				{/each}
			</ul>
		{/if}
	</section>
</div>

<style>
	.page {
		padding: 8px var(--gutter) 0;
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 18px;
	}
	h1 {
		font-size: clamp(44px, 12vw, 80px);
		line-height: 0.9;
	}
	.title-row {
		display: flex;
		flex-wrap: wrap;
		align-items: flex-end;
		justify-content: space-between;
		gap: 12px;
	}
	.cta {
		display: flex;
		flex-wrap: wrap;
		gap: 10px;
	}
	.tabs {
		display: flex;
		gap: 4px;
		border-bottom: 1px solid var(--velvet);
		overflow-x: auto;
		scrollbar-width: none;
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
		white-space: nowrap;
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
		color: var(--mute);
		font-size: 12px;
		font-variant-numeric: tabular-nums;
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
	.segmented button[aria-checked='true'] {
		background: var(--amber);
		color: var(--amber-ink);
	}
	.sort select {
		height: 44px;
		width: auto;
		min-width: 190px;
		appearance: none;
		background-color: var(--velvet);
		background-image: linear-gradient(45deg, transparent 50%, var(--mute) 50%),
			linear-gradient(135deg, var(--mute) 50%, transparent 50%);
		background-position:
			calc(100% - 20px) 50%,
			calc(100% - 15px) 50%;
		background-size: 5px 5px;
		background-repeat: no-repeat;
		padding-right: 36px;
		font-size: 14px;
	}
	.grid {
		list-style: none;
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(96px, 1fr));
		gap: 18px 10px;
	}
	.empty {
		display: grid;
		gap: 14px;
		justify-items: start;
		padding: 12px 0;
	}
	.message {
		color: var(--mute);
		max-width: 52ch;
	}
	@media (min-width: 900px) {
		.grid {
			grid-template-columns: repeat(auto-fill, minmax(168px, 1fr));
			gap: 26px 18px;
		}
	}
</style>

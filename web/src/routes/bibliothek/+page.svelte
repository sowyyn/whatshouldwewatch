<script lang="ts">
	import { library, seasonsText, type LibraryEntry, type LibraryStatus } from '#lib/library.svelte.ts';
	import { t } from '#lib/i18n/index.svelte.ts';
	import type { MessageKey } from '#lib/i18n/de.ts';
	import PosterCard from '#lib/components/PosterCard.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import { GENRES } from '#lib/tmdb.ts';

	type Sort = 'recent' | 'rating' | 'title' | 'seenOn' | 'genre';

	const params = new URLSearchParams(location.search);
	let tab = $state<LibraryStatus>((params.get('tab') as LibraryStatus) || 'seen');
	let sort = $state<Sort>('recent');
	let type = $state<'all' | 'movie' | 'tv'>('all');
	/** gewähltes Genre (Schlüssel aus GENRES) oder null = alle */
	let genre = $state<string | null>(params.get('genre'));

	// Zurück-Taste: Reiter und Filter so wiederherstellen, wie man sie verlassen hat
	export const snapshot = {
		capture: () => ({ tab, sort, type, genre }),
		restore: (v: { tab: typeof tab; sort: typeof sort; type: typeof type; genre: typeof genre }) => {
			tab = v.tab;
			sort = v.sort;
			type = v.type;
			genre = v.genre;
		}
	};

	const tabs: { status: LibraryStatus; label: MessageKey; empty: MessageKey }[] = [
		{ status: 'seen', label: 'library.tabSeen', empty: 'library.emptySeen' },
		{ status: 'watchlist', label: 'library.tabWatchlist', empty: 'library.emptyWatchlist' },
		{ status: 'not_interested', label: 'library.tabNotInterested', empty: 'library.emptyNotInterested' }
	];

	const sorters: Record<Exclude<Sort, 'genre'>, (a: LibraryEntry, b: LibraryEntry) => number> = {
		recent: (a, b) => b.updated.localeCompare(a.updated),
		rating: (a, b) => (b.rating || 0) - (a.rating || 0) || b.updated.localeCompare(a.updated),
		title: (a, b) => a.title.localeCompare(b.title),
		seenOn: (a, b) => (b.seen_on || '').localeCompare(a.seen_on || '') || b.updated.localeCompare(a.updated)
	};

	const genreLabel = (key: string) => t(`genre.${key}` as MessageKey);

	// Liste im aktuellen Tab und Typ, noch ohne Genre-Filter (für die Zähler an den Genre-Knöpfen)
	const inTab = $derived(library.byStatus(tab).filter((e) => type === 'all' || e.media_type === type));
	const genreCounts = $derived.by(() => {
		const counts: Record<string, number> = {};
		for (const e of inTab) for (const g of e.genres ?? []) counts[g] = (counts[g] ?? 0) + 1;
		return GENRES.map((g) => ({ key: g.key, n: counts[g.key] ?? 0 }))
			.filter((g) => g.n > 0 || g.key === genre)
			.sort((a, b) => b.n - a.n);
	});
	const effectiveSort = $derived<Sort>(
		sort === 'genre' ? 'genre' : tab === 'seen' ? sort : sort === 'rating' || sort === 'seenOn' ? 'recent' : sort
	);
	const items = $derived(
		inTab
			.filter((e) => !genre || (e.genres ?? []).includes(genre))
			.sort(sorters[effectiveSort === 'genre' ? (tab === 'seen' ? 'rating' : 'title') : (effectiveSort as Exclude<Sort, 'genre'>)])
	);
	// „Nach Genre“: ein Abschnitt je Genre (ein Titel kann in mehreren stehen), größte zuerst
	const sections = $derived.by(() => {
		if (effectiveSort !== 'genre') return [];
		const keys = genre ? [genre] : genreCounts.map((g) => g.key);
		const out = keys
			.map((key) => ({ key, label: genreLabel(key), items: items.filter((e) => (e.genres ?? []).includes(key)) }))
			.filter((s) => s.items.length);
		const rest = genre ? [] : items.filter((e) => !(e.genres ?? []).length);
		if (rest.length) out.push({ key: 'none', label: t('library.genreNone'), items: rest });
		return out;
	});

	function selectGenre(key: string | null) {
		genre = genre === key ? null : key;
		updateUrl();
	}

	function updateUrl() {
		const q = new URLSearchParams();
		if (tab !== 'seen') q.set('tab', tab);
		if (genre) q.set('genre', genre);
		const qs = q.toString();
		history.replaceState(history.state, '', qs ? `/bibliothek?${qs}` : '/bibliothek');
	}
	const counts = $derived(Object.fromEntries(tabs.map((x) => [x.status, library.byStatus(x.status).length])));
	const current = $derived(tabs.find((x) => x.status === tab)!);

	function selectTab(status: LibraryStatus) {
		tab = status;
		updateUrl();
	}
</script>

{#snippet grid(list: LibraryEntry[])}
	<ul class="grid">
		{#each list as e (e.id)}
			<li>
				<PosterCard
					item={{ id: e.tmdb_id, type: e.media_type, title: e.title, year: e.year || null, poster: e.poster || null }}
					showRating={tab === 'seen'}
					score={tab === 'watchlist' ? e.vote : null}
					note={tab === 'seen' && e.media_type === 'tv' && e.seasons?.length ? seasonsText(e.seasons, t) : undefined}
				/>
			</li>
		{/each}
	</ul>
{/snippet}

<div class="page">
	<div class="title-row">
		<h1 class="display">{t('library.title')}</h1>
		<div class="title-actions">
			<a class="btn btn-ghost" href="/top10"><Icon name="trophy" size={20} />{t('top.title')}</a>
			<a class="btn btn-ghost" href="/nachtragen"><Icon name="cards" size={20} />{t('swipe.more')}</a>
		</div>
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
				<option value="genre">{t('library.sortGenre')}</option>
			</select>
		</label>
	</div>

	{#if genreCounts.length > 0}
		<div class="chips" role="group" aria-label={t('library.genreFilter')}>
			<button class="chip" aria-pressed={!genre} onclick={() => selectGenre(null)}>{t('library.allGenres')}</button>
			{#each genreCounts as g (g.key)}
				<button class="chip" aria-pressed={genre === g.key} onclick={() => selectGenre(g.key)}>
					{genreLabel(g.key)}<span class="chip-count">{g.n}</span>
				</button>
			{/each}
		</div>
	{/if}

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
		{:else if effectiveSort === 'genre'}
			{#each sections as section (section.key)}
				<section class="genre-section" aria-labelledby="genre-{section.key}">
					<h2 id="genre-{section.key}">{section.label}<span class="count">{section.items.length}</span></h2>
					{@render grid(section.items)}
				</section>
			{/each}
		{:else}
			{@render grid(items)}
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
	.title-actions {
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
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
	.chips {
		display: flex;
		gap: 8px;
		overflow-x: auto;
		scrollbar-width: none;
		margin: -4px calc(-1 * var(--gutter)) 0;
		padding: 0 var(--gutter);
	}
	.chip {
		flex: none;
		display: inline-flex;
		align-items: center;
		gap: 6px;
		height: 44px;
		padding: 0 14px;
		border-radius: var(--radius-pill);
		border: 1.5px solid var(--velvet-line);
		background: var(--velvet);
		color: var(--mute);
		font-weight: 600;
		font-size: 14px;
		white-space: nowrap;
	}
	.chip[aria-pressed='true'] {
		border-color: var(--amber);
		background: var(--amber);
		color: var(--amber-ink);
	}
	.chip-count {
		font-size: 12px;
		font-variant-numeric: tabular-nums;
		opacity: 0.75;
	}
	.genre-section {
		display: grid;
		gap: 12px;
		margin-bottom: 26px;
	}
	.genre-section h2 {
		display: flex;
		align-items: center;
		gap: 10px;
		font: 800 26px/1 var(--font-display);
		text-transform: uppercase;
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

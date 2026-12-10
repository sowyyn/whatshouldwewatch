<script lang="ts">
	// „Was schauen wir?“: Vorschläge der Gruppe mit „wer hat's gesehen“ (Issue #9)
	import { getSuggestions, removeSuggestion, suggestTitle, type GroupSuggestions } from '#lib/groups.ts';
	import { searchTitles, imageUrl, titleHref, GENRES, type TitleSummary, type PersonSummary } from '#lib/tmdb.ts';
	import type { MessageKey } from '#lib/i18n/de.ts';
	import { auth, errorCode } from '#lib/auth.svelte.ts';
	import { t, i18n, errorText } from '#lib/i18n/index.svelte.ts';
	import Avatar from './Avatar.svelte';
	import Icon from './Icon.svelte';

	let { groupId }: { groupId: string } = $props();

	const PREF = 'wsww.groupFilters';
	const saved = (() => {
		try {
			return JSON.parse(localStorage.getItem(PREF) || '{}');
		} catch {
			return {};
		}
	})();
	let unseen = $state<boolean>(!!saved.unseen);
	let services = $state<boolean>(!!saved.services);
	// Filme/Serien und Genre (gemerkt wie die anderen Filter)
	let type = $state<'all' | 'movie' | 'tv'>(saved.type === 'movie' || saved.type === 'tv' ? saved.type : 'all');
	let genre = $state<string | null>(GENRES.some((g) => g.key === saved.genre) ? saved.genre : null);
	// Genres, die es bei Serien nicht gibt, ausblenden, wenn nur Serien gewählt sind
	const genreChoices = $derived(GENRES.filter((g) => type !== 'tv' || g.tv));
	let data = $state<GroupSuggestions | null>(null);
	let error = $state<string | null>(null);
	let showAll = $state(false);

	// Titel vorschlagen
	let suggesting = $state(false);
	let query = $state('');
	let found = $state<TitleSummary[]>([]);
	let searching = $state(false);
	let timer: ReturnType<typeof setTimeout> | undefined;
	let searchInput = $state<HTMLInputElement | null>(null);
	$effect(() => {
		if (suggesting && searchInput) searchInput.focus();
	});

	async function load() {
		error = null;
		try {
			data = await getSuggestions(groupId, { unseen, services, type, genre }, i18n.locale);
		} catch (err) {
			error = errorCode(err);
		}
	}

	$effect(() => {
		void groupId;
		void i18n.locale;
		load();
	});

	function save() {
		localStorage.setItem(PREF, JSON.stringify({ unseen, services, type, genre }));
		data = null;
		showAll = false;
		load();
	}

	function setFilter(kind: 'unseen' | 'services') {
		if (kind === 'unseen') unseen = !unseen;
		else services = !services;
		save();
	}

	function setType(next: 'all' | 'movie' | 'tv') {
		if (next === type) return;
		type = next;
		if (genre && type === 'tv' && !GENRES.find((g) => g.key === genre)?.tv) genre = null;
		save();
	}

	function setGenre(next: string | null) {
		genre = genre === next ? null : next;
		save();
	}

	function onSearch() {
		clearTimeout(timer);
		const q = query.trim();
		if (!q) {
			found = [];
			return;
		}
		timer = setTimeout(async () => {
			searching = true;
			try {
				const res = await searchTitles(q);
				found = res.results.filter((r): r is TitleSummary => (r as PersonSummary).type !== 'person').slice(0, 8);
			} catch (err) {
				error = errorCode(err);
			} finally {
				searching = false;
			}
		}, 300);
	}

	async function add(item: TitleSummary) {
		if (!auth.user) return;
		try {
			await suggestTitle(groupId, auth.user.id, item);
		} catch (err) {
			// schon vorgeschlagen: einfach weiter
			if (!String(errorCode(err)).includes('failed to create')) error = errorCode(err);
		}
		suggesting = false;
		query = '';
		found = [];
		load();
	}

	async function unsuggest(id: string) {
		try {
			await removeSuggestion(id);
			load();
		} catch (err) {
			error = errorCode(err);
		}
	}

	const list = $derived(data ? (showAll ? data.results : data.results.slice(0, 10)) : []);

</script>

<section class="suggestions" aria-labelledby="sugg-h">
	<div class="head">
		<h2 id="sugg-h" class="display">{t('gsugg.title')}</h2>
		<button class="btn btn-ghost small" onclick={() => (suggesting = !suggesting)} aria-expanded={suggesting}>
			<Icon name={suggesting ? 'close' : 'plus'} size={18} />{t('gsugg.suggest')}
		</button>
	</div>

	{#if suggesting}
		<div class="suggest panel">
			<label class="search">
				<Icon name="search" size={18} />
				<span class="visually-hidden">{t('gsugg.searchLabel')}</span>
				<input type="search" bind:this={searchInput} bind:value={query} oninput={onSearch} placeholder={t('search.placeholder')} />
			</label>
			{#if searching}<p class="muted" role="status">{t('search.loading')}</p>{/if}
			{#if found.length}
				<ul class="found">
					{#each found as item (item.type + item.id)}
						<li>
							<button onclick={() => add(item)}>
								{#if item.poster}<img src={imageUrl(item.poster, 'w185')} alt="" />{:else}<span class="ph"></span>{/if}
								<span class="found-title">{item.title}</span>
								<span class="muted">{[item.year, item.type === 'tv' ? t('title.series') : t('title.movie')].filter(Boolean).join(' · ')}</span>
								<Icon name="plus" size={18} />
							</button>
						</li>
					{/each}
				</ul>
			{/if}
		</div>
	{/if}

	<div class="filters">
		<button class="chip" aria-pressed={unseen} onclick={() => setFilter('unseen')}>
			{#if unseen}<Icon name="check" size={16} />{/if}{t('gsugg.onlyUnseen')}
		</button>
		<button class="chip" aria-pressed={services} onclick={() => setFilter('services')}>
			{#if services}<Icon name="check" size={16} />{/if}{t('gsugg.onlyServices')}
		</button>
	</div>
	<div class="filters" role="group" aria-label={t('gsugg.typeLabel')}>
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

	{#if error}
		<p class="error-text" role="alert">{errorText(error)}</p>
	{:else if !data}
		<p class="muted" role="status">{t('search.loading')}</p>
	{:else if data.noServices}
		<p class="muted">{t('gsugg.noServices')}</p>
	{:else if data.results.length === 0}
		<p class="muted">{t('gsugg.empty')}</p>
	{:else}
		<ol class="list">
			{#each list as s (s.type + s.id)}
				<li class:warn={s.notInterested.length > 0}>
					<a class="poster" href={titleHref(s)} tabindex="-1" aria-hidden="true">
						{#if s.poster}<img src={imageUrl(s.poster, 'w185')} alt="" loading="lazy" />{/if}
					</a>
					<div class="body">
						<a class="title" href={titleHref(s)}>{s.title}</a>
						<span class="muted meta">{[s.year, s.type === 'tv' ? t('title.series') : t('title.movie')].filter(Boolean).join(' · ')}</span>

						{#if s.watchlist.length}
							<p class="why strong">
								<Icon name="bookmark" size={15} />
								{s.watchlist.length > 1
									? t('gsugg.onWatchlists', { n: s.watchlist.length, names: s.watchlist.map((p) => p.name).join(', ') })
									: t('gsugg.onWatchlist', { name: s.watchlist[0].name })}
							</p>
						{/if}
						{#each s.suggestedBy as p (p.id)}
							<p class="why">
								<Icon name="plus" size={15} />
								<span>
									{t('gsugg.suggestedBy', { name: p.name })}
									{#if p.id === auth.user?.id && p.suggestionId}
										· <button class="mini" onclick={() => unsuggest(p.suggestionId!)}>{t('gsugg.withdraw')}</button>
									{/if}
								</span>
							</p>
						{/each}
						{#if s.because.length && !s.watchlist.length && !s.suggestedBy.length}
							<p class="why"><Icon name="star" size={15} />{t('gsugg.because', { titles: s.because.slice(0, 2).join(', ') })}</p>
						{/if}

						<p class="seen">
							{#if s.seen.length}
								<span class="faces">
									{#each s.seen as p (p.id)}<Avatar name={p.name} id={p.id} size={22} />{/each}
								</span>
								<span>
									{t('gsugg.seenBy', { n: s.seen.length, total: data.memberCount })}
									{#if s.seen.some((p) => p.rating)}
										– {s.seen
											.filter((p) => p.rating)
											.map((p) => t('gsugg.personRating', { name: p.name, n: p.rating ?? 0 }))
											.join(', ')}
									{/if}
								</span>
							{:else}
								<span class="fresh">{t('gsugg.nobodySeen')}</span>
							{/if}
						</p>
						{#if s.notInterested.length}
							<p class="no"><Icon name="ban" size={15} />{t('gsugg.notInterested', { names: s.notInterested.map((p) => p.name).join(', ') })}</p>
						{/if}
					</div>
				</li>
			{/each}
		</ol>
		{#if data.results.length > list.length}
			<button class="btn btn-ghost" onclick={() => (showAll = true)}>{t('gsugg.showAll', { n: data.results.length })}</button>
		{/if}
	{/if}
</section>

<style>
	.suggestions {
		display: grid;
		gap: 14px;
	}
	.head {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 12px;
	}
	h2 {
		font-size: 30px;
		line-height: 1;
	}
	.small {
		height: 40px;
		padding: 0 14px;
		font-size: 14px;
	}
	.muted {
		color: var(--mute);
		font-size: 14px;
	}
	.suggest {
		width: 100%;
	}
	.search {
		display: flex;
		align-items: center;
		gap: 8px;
		width: 100%;
		height: 46px;
		padding: 0 14px;
		border-radius: var(--radius-pill);
		background: var(--ground);
		border: 1px solid var(--velvet-line);
		color: var(--mute);
	}
	.search:focus-within {
		border-color: var(--amber);
	}
	.search input {
		flex: 1;
		min-width: 0;
		background: none;
		border: 0;
		outline: none;
		color: var(--screen);
		font: 16px/1 var(--font-ui);
	}
	.found {
		list-style: none;
		display: grid;
		width: 100%;
	}
	.found button {
		width: 100%;
		display: grid;
		grid-template-columns: 36px 1fr auto;
		grid-template-rows: auto auto;
		column-gap: 12px;
		align-items: center;
		text-align: left;
		padding: 8px 0;
		border-top: 1px solid var(--velvet-line);
	}
	.found li:first-child button {
		border-top: 0;
	}
	.found img,
	.found .ph {
		grid-row: 1 / span 2;
		width: 36px;
		aspect-ratio: 2 / 3;
		border-radius: 4px;
		object-fit: cover;
		background: var(--ground);
	}
	.found button :global(svg) {
		grid-row: 1 / span 2;
		grid-column: 3;
		color: var(--amber);
	}
	.found-title {
		font-weight: 600;
	}
	.found button:hover .found-title {
		color: var(--amber);
	}
	.filters {
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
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
		display: inline-flex;
		align-items: center;
		gap: 6px;
		height: 38px;
		padding: 0 14px;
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
	.list {
		list-style: none;
		display: grid;
		gap: 10px;
	}
	.list li {
		display: grid;
		grid-template-columns: 72px 1fr;
		gap: 14px;
		padding: 12px;
		border-radius: var(--radius-surface);
		background: var(--velvet);
		border: 1px solid var(--velvet-line);
	}
	.list li.warn {
		opacity: 0.75;
	}
	.poster {
		display: block;
		aspect-ratio: 2 / 3;
		border-radius: var(--radius-poster);
		overflow: hidden;
		background: var(--ground);
		align-self: start;
	}
	.poster img {
		width: 100%;
		height: 100%;
		object-fit: cover;
	}
	.body {
		display: grid;
		gap: 4px;
		align-content: start;
		min-width: 0;
	}
	.title {
		font-weight: 700;
		font-size: 16px;
		line-height: 1.25;
	}
	.title:hover {
		color: var(--amber);
	}
	.meta {
		margin-bottom: 4px;
	}
	.why,
	.no {
		display: grid;
		grid-template-columns: auto 1fr;
		align-items: start;
		gap: 6px;
		font-size: 13px;
		line-height: 1.35;
		color: var(--mute);
	}
	.why :global(svg),
	.no :global(svg) {
		margin-top: 1px;
	}
	.seen {
		display: flex;
		align-items: center;
		flex-wrap: wrap;
		gap: 6px;
		font-size: 13px;
		color: var(--mute);
	}
	.why :global(svg),
	.no :global(svg) {
		flex: none;
	}
	.strong {
		color: var(--screen);
		font-weight: 600;
	}
	.strong :global(svg) {
		color: var(--amber);
	}
	.faces {
		display: inline-flex;
	}
	.faces :global(.avatar + .avatar) {
		margin-left: -6px;
	}
	.fresh {
		color: #9bc3b0;
		font-weight: 600;
	}
	.no {
		color: #e8a093;
	}
	.mini {
		font-size: 13px;
		color: var(--mute);
		text-decoration: underline;
		text-underline-offset: 2px;
		padding: 4px 0;
	}
	@media (min-width: 900px) {
		.list li {
			grid-template-columns: 92px 1fr;
		}
	}
</style>

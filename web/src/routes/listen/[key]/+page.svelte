<script module lang="ts">
	import type { TitleSummary as Item } from '#lib/tmdb.ts';

	// Geladene Seiten merken, damit die Liste beim Zurückkommen gleich lang ist (Scrollposition: +layout)
	interface Saved {
		title: string | null;
		sorts: boolean;
		years: boolean;
		ranked: boolean;
		items: Item[];
		current: number;
		totalPages: number;
		at: number;
	}
	const saved = new Map<string, Saved>();
	const MAX_AGE = 30 * 60 * 1000;
</script>

<script lang="ts">
	import { onMount, untrack } from 'svelte';
	import { page } from '$app/state';
	import { getListPage, type ListSort, type ListDecade, type TitleSummary } from '#lib/tmdb.ts';
	import { replaceState } from '$app/navigation';
	import { library } from '#lib/library.svelte.ts';
	import { errorCode } from '#lib/auth.svelte.ts';
	import { t, i18n, errorText } from '#lib/i18n/index.svelte.ts';
	import PosterCard from '#lib/components/PosterCard.svelte';
	import TmdbCredit from '#lib/components/TmdbCredit.svelte';
	import Icon from '#lib/components/Icon.svelte';

	const key = $derived(page.params.key ?? '');

	let title = $state<string | null>(null);
	let sorts = $state(false);
	let years = $state(false);
	// Jahrzehnte (mehrere möglich) stehen in der Adresse (?jahre=1990,2010), damit sie beim Zurückkommen bleiben
	const DECADES: ListDecade[] = ['2020', '2010', '2000', '1990', '1980', 'old'];
	const fromUrl = (new URLSearchParams(location.search).get('jahre') ?? '').split(',');
	let decades = $state<ListDecade[]>(DECADES.filter((d) => fromUrl.includes(d)));
	const decadeLabel = (d: ListDecade) => (d === 'old' ? t('lists.older') : t('lists.decade', { d: d >= '2000' ? d : d.slice(2) }));
	let ranked = $state(false);
	let items = $state<TitleSummary[]>([]);
	let current = $state(0);
	let totalPages = $state(1);
	let loading = $state(false);
	let error = $state<string | null>(null);

	const SORT_KEY = 'wsww.listSort';
	const UNSEEN_KEY = 'wsww.listUnseen';
	let sort = $state<ListSort>((localStorage.getItem(SORT_KEY) as ListSort) || 'known');
	let unseen = $state(localStorage.getItem(UNSEEN_KEY) === '1');

	// Platz in der Liste merken, auch wenn „Nur ungesehene“ welche ausblendet
	const rows = $derived(items.map((item, i) => ({ item, rank: i + 1 })));
	const isSeen = (x: TitleSummary) => library.get(x.type, x.id)?.status === 'seen';
	const shown = $derived(unseen ? rows.filter((r) => !isSeen(r.item)) : rows);
	const seenCount = $derived(items.filter(isSeen).length);
	const hasMore = $derived(current < totalPages);

	let run = 0; // verwirft Antworten von vorherigen Ladevorgängen
	function reset() {
		run++;
		items = [];
		current = 0;
		totalPages = 1;
		error = null;
		loading = false;
		more();
	}

	function more() {
		if (loading || current >= totalPages) return;
		loading = true;
		const mine = run;
		getListPage(key, current + 1, sort, decades)
			.then((r) => {
				if (mine !== run) return;
				title = r.title;
				sorts = r.sorts;
				years = r.years;
				ranked = r.ranked;
				totalPages = r.totalPages;
				current = r.page;
				// doppelte Titel über Seitengrenzen hinweg vermeiden
				const have = new Set(items.map((x) => x.type + x.id));
				items = [...items, ...r.results.filter((x) => !have.has(x.type + x.id))];
			})
			.catch((err) => {
				if (mine === run) error = errorCode(err);
			})
			.finally(() => {
				if (mine === run) loading = false;
			});
	}

	const cacheKey = () => `${key}|${sort}|${decades.join(',')}|${i18n.locale}`;

	// Stand nach jedem Nachladen festhalten
	$effect(() => {
		if (!items.length) return;
		const k = untrack(cacheKey);
		saved.set(k, {
			title,
			sorts,
			years,
			ranked,
			items,
			current,
			totalPages,
			at: Date.now()
		});
	});

	onMount(() => {
		const entry = saved.get(cacheKey());
		if (entry && Date.now() - entry.at < MAX_AGE) {
			title = entry.title;
			sorts = entry.sorts;
			years = entry.years;
			ranked = entry.ranked;
			items = entry.items;
			current = entry.current;
			totalPages = entry.totalPages;
		} else {
			reset();
		}
	});

	// neu laden bei anderer Liste oder Sprache
	let lastKey = untrack(() => key);
	let lastLocale = i18n.locale;
	$effect(() => {
		if (key !== lastKey || i18n.locale !== lastLocale) {
			lastKey = key;
			lastLocale = i18n.locale;
			reset();
		}
	});

	function setSort(s: ListSort) {
		if (s === sort) return;
		sort = s;
		localStorage.setItem(SORT_KEY, s);
		reset();
	}

	// Antippen wählt ein Jahrzehnt dazu oder ab; alle gewählt = wieder „Alle Jahre“
	function toggleDecade(d: ListDecade | null) {
		let next = d === null ? [] : decades.includes(d) ? decades.filter((x) => x !== d) : [...decades, d];
		if (next.length === DECADES.length) next = [];
		decades = DECADES.filter((x) => next.includes(x));
		replaceState(decades.length ? `${location.pathname}?jahre=${decades.join(',')}` : location.pathname, {});
		reset();
	}

	function toggleUnseen() {
		unseen = !unseen;
		localStorage.setItem(UNSEEN_KEY, unseen ? '1' : '0');
	}

	// Endlos scrollen: lädt nach, sobald das Ende in Sichtweite kommt
	let sentinel = $state<HTMLElement | null>(null);
	$effect(() => {
		if (!sentinel) return;
		const obs = new IntersectionObserver((entries) => entries[0]?.isIntersecting && more(), { rootMargin: '800px 0px' });
		obs.observe(sentinel);
		return () => obs.disconnect();
	});

	// Mit „Nur ungesehene“ kann eine geladene Seite leer bleiben: dann gleich weiterladen
	$effect(() => {
		if (unseen && !loading && hasMore && items.length && shown.length < 12) more();
	});

	const SORTS: { key: ListSort; label: 'lists.sortKnown' | 'lists.sortBest' | 'lists.sortNew' }[] = [
		{ key: 'known', label: 'lists.sortKnown' },
		{ key: 'best', label: 'lists.sortBest' },
		{ key: 'new', label: 'lists.sortNew' }
	];
</script>

<div class="page">
	<a class="back" href="/listen"><Icon name="chevron" size={18} />{t('lists.back')}</a>
	<h1 class="display">{title ?? ''}</h1>

	<div class="toggles">
		{#if years}
			<div class="decades" role="group" aria-label={t('lists.years')}>
				<button class="chip" aria-pressed={decades.length === 0} onclick={() => toggleDecade(null)}>{t('lists.allYears')}</button>
				{#each DECADES as d (d)}
					<button class="chip" aria-pressed={decades.includes(d)} onclick={() => toggleDecade(d)}>
						{#if decades.includes(d)}<Icon name="check" size={14} />{/if}{decadeLabel(d)}
					</button>
				{/each}
			</div>
		{/if}
		{#if sorts}
			<div class="segmented" role="group" aria-label={t('lists.title')}>
				{#each SORTS as s (s.key)}
					<button class="chip" aria-pressed={sort === s.key} onclick={() => setSort(s.key)}>{t(s.label)}</button>
				{/each}
			</div>
		{/if}
		<button class="chip" aria-pressed={unseen} onclick={toggleUnseen}>
			{#if unseen}<Icon name="check" size={16} />{/if}{t('lists.unseen')}
		</button>
		{#if seenCount}<span class="count">{t('lists.seenCount', { n: seenCount })}</span>{/if}
	</div>

	{#if error}
		<p class="error-text" role="alert">{errorText(error)}</p>
	{:else if !items.length && loading}
		<p class="message" role="status">{t('search.loading')}</p>
	{:else if !items.length}
		<p class="message">{t('lists.empty')}</p>
	{:else}
		{#if !shown.length && !hasMore}
			<p class="message">{t('lists.allSeen')}</p>
		{/if}
		<ul class="grid">
			{#each shown as r (r.item.type + r.item.id)}
				<li class:ranked>
					{#if ranked}<span class="rank" aria-hidden="true">{r.rank}</span>{/if}
					<PosterCard item={r.item} score={r.item.rating} quickSeen />
				</li>
			{/each}
		</ul>
		{#if hasMore}
			<div bind:this={sentinel} class="sentinel">
				<button class="btn btn-ghost" onclick={more} disabled={loading}>
					{loading ? t('search.loading') : t('search.more')}
				</button>
			</div>
		{/if}
	{/if}
</div>
{#if items.length}<TmdbCredit />{/if}

<style>
	.page {
		padding: 8px var(--gutter) 0;
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 16px;
	}
	.back {
		justify-self: start;
		display: inline-flex;
		align-items: center;
		gap: 4px;
		min-height: 44px;
		color: var(--mute);
		font-size: 14px;
	}
	.back :global(svg) {
		transform: scaleX(-1);
	}
	.back:hover {
		color: var(--amber);
	}
	h1 {
		font-size: clamp(34px, 9vw, 68px);
		line-height: 0.95;
		text-wrap: balance;
		min-height: 1em;
	}
	.message {
		color: var(--mute);
		max-width: 60ch;
	}
	.toggles {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 8px;
	}
	/* Jahrzehnte: eigene Zeile, auf dem Handy waagrecht wischbar */
	.decades {
		flex: 1 0 100%;
		display: flex;
		gap: 6px;
		overflow-x: auto;
		margin: 0 calc(var(--gutter) * -1);
		padding: 0 var(--gutter);
		scrollbar-width: none;
	}
	.decades::-webkit-scrollbar {
		display: none;
	}
	.decades .chip {
		flex: none;
	}
	.segmented {
		display: flex;
		gap: 6px;
	}
	.chip {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		height: 40px;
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
	.count {
		color: var(--faint);
		font-size: 13px;
		font-variant-numeric: tabular-nums;
	}
	.grid {
		list-style: none;
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(96px, 1fr));
		gap: 18px 10px;
	}
	li.ranked {
		position: relative;
	}
	.rank {
		position: absolute;
		z-index: 2;
		top: 4px;
		left: 4px;
		min-width: 26px;
		height: 22px;
		padding: 0 6px;
		display: grid;
		place-items: center;
		border-radius: 6px;
		background: rgb(0 0 0 / 0.72);
		color: var(--screen);
		font-size: 12px;
		font-weight: 700;
		font-variant-numeric: tabular-nums;
	}
	.sentinel {
		display: grid;
		justify-items: center;
		padding: 8px 0 16px;
	}
	@media (min-width: 900px) {
		.grid {
			grid-template-columns: repeat(auto-fill, minmax(168px, 1fr));
			gap: 26px 18px;
		}
	}
</style>

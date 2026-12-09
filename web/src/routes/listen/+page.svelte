<script lang="ts">
	import { onMount } from 'svelte';
	import { getLists, searchCollections, imageUrl, type ListGroup } from '#lib/tmdb.ts';
	import { errorCode } from '#lib/auth.svelte.ts';
	import { t, i18n, errorText } from '#lib/i18n/index.svelte.ts';
	import Icon from '#lib/components/Icon.svelte';
	import TmdbCredit from '#lib/components/TmdbCredit.svelte';

	let groups = $state<ListGroup[] | null>(null);
	let error = $state<string | null>(null);

	function load() {
		error = null;
		getLists()
			.then((r) => (groups = r.groups))
			.catch((err) => (error = errorCode(err)));
	}
	onMount(load);

	let lastLocale = i18n.locale;
	$effect(() => {
		if (i18n.locale !== lastLocale) {
			lastLocale = i18n.locale;
			load();
		}
	});

	// Filmreihe suchen (TMDB-Collections)
	let query = $state('');
	let found = $state<{ key: string; title: string; poster: string | null }[] | null>(null);
	let timer: ReturnType<typeof setTimeout> | undefined;
	let abort: AbortController | null = null;
	function onInput() {
		clearTimeout(timer);
		const q = query.trim();
		if (!q) {
			abort?.abort();
			found = null;
			return;
		}
		timer = setTimeout(() => {
			abort?.abort();
			abort = new AbortController();
			searchCollections(q, abort.signal)
				.then((r) => (found = r.results))
				.catch(() => {});
		}, 300);
	}
</script>

<div class="page">
	<header class="head">
		<h1 class="display">{t('lists.title')}</h1>
		<p class="message">{t('lists.lead')}</p>
	</header>

	<form class="search" role="search" onsubmit={(e) => e.preventDefault()}>
		<label class="field">
			<span class="visually-hidden">{t('lists.searchLabel')}</span>
			<Icon name="search" />
			<input
				bind:value={query}
				oninput={onInput}
				type="search"
				placeholder={t('lists.searchPlaceholder')}
				autocomplete="off"
				enterkeyhint="search"
				maxlength="100"
			/>
		</label>
	</form>

	{#if found}
		{#if found.length === 0}
			<p class="message" role="status">{t('lists.searchEmpty')}</p>
		{:else}
			<ul class="found">
				{#each found as c (c.key)}
					<li>
						<a class="found-item" href="/listen/{c.key}">
							{#if c.poster}<img src={imageUrl(c.poster, 'w185')} alt="" loading="lazy" />{:else}<span class="no-poster"></span>{/if}
							<span>{c.title}</span>
							<Icon name="chevron" size={18} />
						</a>
					</li>
				{/each}
			</ul>
		{/if}
	{/if}

	{#if error}
		<p class="error-text" role="alert">{errorText(error)}</p>
	{:else if !groups}
		<p class="message" role="status">{t('search.loading')}</p>
	{:else}
		{#each groups as g (g.key)}
			<section class="group" aria-labelledby="g-{g.key}">
				<h2 id="g-{g.key}">{g.title}</h2>
				<ul class="tiles">
					{#each g.lists as l (l.key)}
						<li>
							<a class="tile" href="/listen/{l.key}">
								<span class="name">{l.title}</span>
								<span class="kind">{l.type === 'tv' ? t('lists.series') : t('lists.movies')}</span>
							</a>
						</li>
					{/each}
				</ul>
			</section>
		{/each}
	{/if}
</div>
{#if groups}<TmdbCredit />{/if}

<style>
	.page {
		padding: 8px 0 0;
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 22px;
	}
	.head,
	.search,
	.found,
	.page > .message,
	.page > .error-text {
		padding: 0 var(--gutter);
	}
	.head {
		display: grid;
		gap: 10px;
	}
	h1 {
		font-size: clamp(40px, 11vw, 80px);
		line-height: 0.9;
	}
	.message {
		color: var(--mute);
		max-width: 60ch;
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
	.found {
		list-style: none;
		display: grid;
		gap: 8px;
	}
	.found-item {
		display: grid;
		grid-template-columns: 40px 1fr auto;
		align-items: center;
		gap: 12px;
		padding: 6px 12px 6px 6px;
		border-radius: var(--radius-surface);
		background: var(--velvet);
		color: var(--screen);
		font-weight: 600;
	}
	.found-item img,
	.no-poster {
		width: 40px;
		aspect-ratio: 2 / 3;
		border-radius: 4px;
		object-fit: cover;
		background: var(--velvet-line);
	}
	.group {
		display: grid;
		gap: 10px;
	}
	h2 {
		padding: 0 var(--gutter);
		font-size: 20px;
	}
	/* Auf dem Handy waagrecht wischen, auf großen Bildschirmen umbrechen */
	.tiles {
		list-style: none;
		display: grid;
		grid-auto-flow: column;
		grid-auto-columns: 150px;
		grid-template-rows: repeat(2, auto);
		gap: 8px;
		overflow-x: auto;
		padding: 0 var(--gutter) 4px;
		scroll-padding: 0 var(--gutter);
		scroll-snap-type: x proximity;
		scrollbar-width: none;
	}
	.tiles::-webkit-scrollbar {
		display: none;
	}
	.tiles li {
		scroll-snap-align: start;
	}
	.tile {
		display: grid;
		align-content: space-between;
		gap: 6px;
		height: 100%;
		min-height: 76px;
		padding: 12px 14px;
		border-radius: var(--radius-surface);
		background: var(--velvet);
		border: 1px solid var(--velvet-line);
		color: var(--screen);
	}
	.tile:hover,
	.tile:focus-visible {
		border-color: var(--amber);
	}
	.name {
		font-weight: 600;
		font-size: 15px;
		line-height: 1.2;
		text-wrap: balance;
	}
	.kind {
		color: var(--faint);
		font-size: 12px;
	}
	@media (min-width: 900px) {
		.search {
			max-width: 640px;
		}
		.tiles {
			grid-auto-flow: row;
			grid-template-rows: none;
			grid-template-columns: repeat(auto-fill, minmax(190px, 1fr));
			overflow: visible;
		}
	}
</style>

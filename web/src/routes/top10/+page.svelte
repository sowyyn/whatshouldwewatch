<script lang="ts">
	// Eigene Top 10 Filme und Serien bearbeiten. Zählen stark für die Empfehlungen
	// und stehen auf dem eigenen Profil für die Leute aus den Gruppen.
	import { auth, errorCode } from '#lib/auth.svelte.ts';
	import { library, type TitleRef } from '#lib/library.svelte.ts';
	import { imageUrl, type MediaType } from '#lib/tmdb.ts';
	import { readTop, TOP_MAX, type TopList } from '#lib/top10.ts';
	import { t } from '#lib/i18n/index.svelte.ts';
	import type { MessageKey } from '#lib/i18n/de.ts';
	import Icon from '#lib/components/Icon.svelte';
	import StarRating from '#lib/components/StarRating.svelte';

	let type = $state<MediaType>(new URLSearchParams(location.search).get('type') === 'tv' ? 'tv' : 'movie');
	let lists = $state<Record<MediaType, TopList>>({
		movie: readTop(auth.user, 'movie'),
		tv: readTop(auth.user, 'tv')
	});
	let adding = $state(false);
	let query = $state('');
	let error = $state<string | null>(null);
	let saved = $state(false);

	const list = $derived(lists[type]);
	const inList = $derived(new Set(list.map((x) => x.id)));
	// Auswahl: Gesehenes dieses Typs, bestbewertet zuerst
	const candidates = $derived(
		library
			.byStatus('seen')
			.filter((e) => e.media_type === type && !inList.has(e.tmdb_id))
			.filter((e) => !query.trim() || e.title.toLowerCase().includes(query.trim().toLowerCase()))
			.sort((a, b) => (b.rating || 0) - (a.rating || 0) || a.title.localeCompare(b.title))
	);

	let timer: ReturnType<typeof setTimeout>;
	function save(next: TopList) {
		lists = { ...lists, [type]: next };
		const field = type === 'movie' ? 'top_movie' : 'top_tv';
		const value = next;
		clearTimeout(timer);
		timer = setTimeout(async () => {
			try {
				error = null;
				await auth.updateProfile({ [field]: value });
				saved = true;
				setTimeout(() => (saved = false), 1500);
			} catch (err) {
				error = errorCode(err);
			}
		}, 400);
	}

	function add(ref: TitleRef) {
		if (list.length >= TOP_MAX) return;
		save([...list, ref]);
		if (list.length + 1 >= TOP_MAX) adding = false;
	}
	function remove(i: number) {
		save(list.filter((_, j) => j !== i));
	}
	function move(i: number, dir: -1 | 1) {
		const j = i + dir;
		if (j < 0 || j >= list.length) return;
		const next = [...list];
		[next[i], next[j]] = [next[j], next[i]];
		save(next);
	}

	function errorText(code: string) {
		const k = `error.${code}` as MessageKey;
		return t(k) === k ? t('error.unknown') : t(k);
	}
</script>

<div class="page">
	<h1 class="display">{t('top.title')}</h1>
	<p class="muted">{t('top.lead')}</p>

	<div class="segmented" role="radiogroup" aria-label={t('top.title')}>
		<button role="radio" aria-checked={type === 'movie'} onclick={() => ((type = 'movie'), (adding = false))}>
			{t('top.movies')}<span class="n">{lists.movie.length}/{TOP_MAX}</span>
		</button>
		<button role="radio" aria-checked={type === 'tv'} onclick={() => ((type = 'tv'), (adding = false))}>
			{t('top.series')}<span class="n">{lists.tv.length}/{TOP_MAX}</span>
		</button>
	</div>

	{#if error}<p class="error-text" role="alert">{errorText(error)}</p>{/if}
	<p class="status" aria-live="polite">{saved ? t('profile.saved') : ''}</p>

	{#if list.length === 0}
		<p class="muted">{type === 'movie' ? t('top.emptyMovies') : t('top.emptySeries')}</p>
	{:else}
		<ol class="ranked">
			{#each list as item, i (item.type + item.id)}
				<li>
					<span class="rank">{i + 1}</span>
					<span class="poster">{#if item.poster}<img src={imageUrl(item.poster, 'w185')} alt="" />{/if}</span>
					<span class="title">{item.title}{#if item.year}<span class="year"> · {item.year}</span>{/if}</span>
					<span class="tools">
						<button onclick={() => move(i, -1)} disabled={i === 0} aria-label={t('top.up', { title: item.title })}>
							<Icon name="chevronLeft" size={18} />
						</button>
						<button class="down" onclick={() => move(i, 1)} disabled={i === list.length - 1} aria-label={t('top.down', { title: item.title })}>
							<Icon name="chevronLeft" size={18} />
						</button>
						<button onclick={() => remove(i)} aria-label={t('top.remove', { title: item.title })}>
							<Icon name="close" size={18} />
						</button>
					</span>
				</li>
			{/each}
		</ol>
	{/if}

	{#if list.length < TOP_MAX}
		{#if !adding}
			<button class="btn btn-primary" onclick={() => (adding = true)}><Icon name="plus" size={20} />{t('top.add')}</button>
		{:else}
			<section class="panel pick" aria-labelledby="pick-h">
				<div class="pick-head">
					<h2 id="pick-h">{t('top.pickTitle')}</h2>
					<button class="btn btn-ghost" onclick={() => (adding = false)}>{t('groups.cancel')}</button>
				</div>
				<input class="input" type="search" placeholder={t('top.pickSearch')} bind:value={query} />
				{#if candidates.length === 0}
					<p class="muted">{t('top.pickEmpty')}</p>
				{:else}
					<ul class="cands">
						{#each candidates.slice(0, 60) as e (e.id)}
							<li>
								<button
									class="cand"
									onclick={() => add({ id: e.tmdb_id, type: e.media_type, title: e.title, poster: e.poster || null, year: e.year || null })}
								>
									<span class="poster">{#if e.poster}<img src={imageUrl(e.poster, 'w185')} alt="" loading="lazy" />{/if}</span>
									<span class="title">{e.title}</span>
									{#if e.rating}<StarRating value={e.rating} readonly size={12} />{/if}
									<Icon name="plus" size={18} />
								</button>
							</li>
						{/each}
					</ul>
				{/if}
			</section>
		{/if}
	{/if}
</div>

<style>
	.page {
		padding: 8px var(--gutter) 0;
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 14px;
		max-width: 640px;
	}
	h1 {
		font-size: clamp(40px, 11vw, 72px);
		line-height: 0.9;
	}
	h2 {
		font: 800 22px/1 var(--font-display);
		text-transform: uppercase;
	}
	.muted {
		color: var(--mute);
	}
	.status {
		min-height: 0;
		color: var(--amber);
		font-size: 13px;
	}
	.segmented {
		display: inline-flex;
		justify-self: start;
		padding: 4px;
		gap: 4px;
		border-radius: var(--radius-pill);
		background: var(--velvet);
		border: 1px solid var(--velvet-line);
	}
	.segmented button {
		height: 38px;
		padding: 0 16px;
		border-radius: 19px;
		font-weight: 600;
		color: var(--mute);
		display: inline-flex;
		align-items: center;
		gap: 8px;
	}
	.segmented button[aria-checked='true'] {
		background: var(--amber);
		color: var(--amber-ink);
	}
	.n {
		font-size: 12px;
		font-variant-numeric: tabular-nums;
		opacity: 0.75;
	}
	.ranked,
	.cands {
		list-style: none;
		display: grid;
	}
	.ranked li {
		display: grid;
		grid-template-columns: 34px 40px 1fr auto;
		align-items: center;
		gap: 10px;
		padding: 8px 0;
		border-top: 1px solid var(--velvet-line);
	}
	.ranked li:first-child {
		border-top: 0;
	}
	.rank {
		font: 800 34px/1 var(--font-display);
		color: var(--amber);
		text-align: center;
		font-variant-numeric: tabular-nums;
	}
	.poster {
		width: 40px;
		aspect-ratio: 2 / 3;
		border-radius: 4px;
		overflow: hidden;
		background: var(--velvet);
	}
	.poster img {
		width: 100%;
		height: 100%;
		object-fit: cover;
	}
	.title {
		font-weight: 650;
		min-width: 0;
		overflow-wrap: anywhere;
	}
	.year {
		color: var(--mute);
		font-weight: 500;
	}
	.tools {
		display: flex;
		gap: 2px;
	}
	.tools button {
		width: 40px;
		height: 40px;
		display: grid;
		place-items: center;
		border-radius: 50%;
		color: var(--mute);
	}
	.tools button:first-child :global(svg) {
		transform: rotate(90deg);
	}
	.tools .down :global(svg) {
		transform: rotate(-90deg);
	}
	.tools button:disabled {
		opacity: 0.3;
	}
	.pick {
		width: 100%;
	}
	.pick-head {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 10px;
	}
	.cand {
		width: 100%;
		display: grid;
		grid-template-columns: 40px 1fr auto auto;
		align-items: center;
		gap: 10px;
		padding: 6px 0;
		text-align: left;
		color: var(--screen);
	}
	.cand :global(svg) {
		color: var(--amber);
	}
</style>

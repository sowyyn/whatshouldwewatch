<script lang="ts">
	import { onMount } from 'svelte';
	import { pb } from '#lib/pocketbase.ts';
	import { auth } from '#lib/auth.svelte.ts';
	import { library, type LibraryEntry } from '#lib/library.svelte.ts';
	import { t } from '#lib/i18n/index.svelte.ts';
	import Icon from '#lib/components/Icon.svelte';
	import PosterCard from '#lib/components/PosterCard.svelte';
	import { becauseText, getRecommendations, getLists, type RecommendationList, type ListRef } from '#lib/tmdb.ts';
	import { listGroups } from '#lib/groups.ts';
	import { listPolls, type PollSummary } from '#lib/polls.ts';

	let serverDown = $state(false);

	async function checkServer() {
		try {
			await pb.health.check({ requestKey: null });
			serverDown = false;
		} catch {
			serverDown = true;
		}
	}
	let recs = $state<RecommendationList | null>(null);
	// ein paar Listen zum Stöbern als Einstieg
	const FEATURED = ['top-movies', 'top-series', 'studio-disney', 'studio-marvel', 'top-action-movie', 'top-anime-tv', 'collection-1241', 'theme-christmas', 'trash', 'network-netflix'];
	let featured = $state<ListRef[]>([]);
	// Die Startseite erscheint erst, wenn ihre Daten da sind (höchstens 2,5 s), und dann in einem Zug –
	// sonst springen Empfehlungen, Listen und Abstimmungen nacheinander ins Bild
	let listsDone = $state(false);
	let recsDone = $state(false);
	let pollsDone = $state(false);
	let timedOut = $state(false);
	const homeReady = $derived(timedOut || (listsDone && recsDone && pollsDone && library.loaded));
	$effect(() => {
		if (homeReady) window.wsswHideSplash?.();
	});
	onMount(() => {
		const timer = setTimeout(() => (timedOut = true), 2500);
		checkServer();
		getLists()
			.then((r) => {
				const all = r.groups.flatMap((g) => g.lists);
				featured = FEATURED.map((k) => all.find((l) => l.key === k)).filter((l): l is ListRef => !!l);
			})
			.catch(() => (featured = []))
			.finally(() => (listsDone = true));
		getRecommendations()
			.then((r) => (recs = r))
			.catch(() => (recs = null))
			.finally(() => (recsDone = true));
		// laufende Abstimmungen aus allen eigenen Gruppen
		listGroups()
			.then((groups) =>
				Promise.all(
					groups.map((g) =>
						listPolls(g.id).then((ps) => ps.filter((p) => p.status === 'open').map((p) => ({ ...p, groupName: g.name })))
					)
				)
			)
			.then((lists) => (openPolls = lists.flat()))
			.catch(() => (openPolls = []))
			.finally(() => (pollsDone = true));
		return () => clearTimeout(timer);
	});
	let openPolls = $state<(PollSummary & { groupName: string })[]>([]);

	const byRecent = (a: LibraryEntry, b: LibraryEntry) => b.updated.localeCompare(a.updated);
	const watchlist = $derived(library.byStatus('watchlist').sort(byRecent).slice(0, 20));
	const seen = $derived(library.byStatus('seen').sort(byRecent).slice(0, 20));
	const isEmpty = $derived(library.loaded && watchlist.length === 0 && seen.length === 0);

	const toItem = (e: LibraryEntry) => ({
		id: e.tmdb_id,
		type: e.media_type,
		title: e.title,
		year: e.year || null,
		poster: e.poster || null
	});
</script>

<div class="home" class:shown={homeReady}>
<section class="theatre">
	<div class="screen">
		<h1 class="display">{t('home.greeting', { name: auth.user?.name ?? '' })}</h1>
		{#if isEmpty}
			<p class="lead"><strong>{t('library.homeEmptyTitle')}.</strong> {t('library.homeEmptyText')}</p>
			<div class="cta">
				<a class="btn btn-primary" href="/nachtragen?start"><Icon name="cards" size={20} />{t('swipe.fillLibrary')}</a>
				<a class="btn btn-ghost" href="/suche"><Icon name="search" size={20} />{t('library.toSearch')}</a>
			</div>
		{:else}
			<p class="lead">{t('home.lead')}</p>
			<a class="btn btn-ghost" href="/nachtragen"><Icon name="cards" size={20} />{t('swipe.more')}</a>
		{/if}
	</div>
</section>

{#if serverDown}
	<section class="panel status-panel" role="alert">
		<p class="error-text">{t('home.serverDown')}</p>
		<button class="btn btn-ghost" onclick={checkServer}><Icon name="refresh" />{t('home.serverRetry')}</button>
	</section>
{/if}

{#if library.pending.length}
	<section class="notices">
		<a class="notice" href="/bewerten">
			<Icon name="star" size={22} />
			<span class="notice-text">
				<strong>{library.pending.length === 1 ? t('rate.notice1') : t('rate.notice', { n: library.pending.length })}</strong>
				<span>{library.pending.slice(0, 2).map((e) => e.title).join(', ')}{library.pending.length > 2 ? ' …' : ''}</span>
			</span>
			<Icon name="chevron" size={20} />
		</a>
	</section>
{/if}

{#if openPolls.length}
	<section class="notices">
		{#each openPolls as p (p.id)}
			<a class="notice" href="/abstimmung/{p.id}">
				<Icon name="vote" size={22} />
				<span class="notice-text">
					<strong>{t('poll.homeNotice', { group: p.groupName })}</strong>
					<span>{p.title || t('poll.untitled')} · {t('poll.progress', { n: p.voterCount, total: p.memberCount })}</span>
				</span>
				<span class="btn btn-primary small">{p.voted ? t('poll.view') : t('poll.voteNow')}</span>
			</a>
		{/each}
	</section>
{/if}

{#if recs && recs.results.length}
	<section class="row" aria-labelledby="h-recs">
		<div class="row-head">
			<h2 id="h-recs" class="display">{t('rec.title')}</h2>
			<a href="/empfehlungen">{t('library.all')}<Icon name="chevron" size={18} /></a>
		</div>
		<ul class="shelf">
			{#each recs.results.slice(0, 20) as r (r.type + r.id)}
				<li><PosterCard item={r} sub={becauseText(r.because, t)} score={r.rating} /></li>
			{/each}
		</ul>
	</section>
{:else if recs?.needMore && !isEmpty}
	<section class="row hint-row">
		<div class="panel">
			<h2>{t('rec.title')}</h2>
			<p>{t('rec.needMore')}</p>
			<a class="btn btn-primary" href="/nachtragen"><Icon name="cards" size={20} />{t('swipe.more')}</a>
		</div>
	</section>
{/if}

{#if featured.length}
	<section class="row" aria-labelledby="h-lists">
		<div class="row-head">
			<h2 id="h-lists" class="display">{t('lists.homeTitle')}</h2>
			<a href="/listen">{t('library.all')}<Icon name="chevron" size={18} /></a>
		</div>
		<ul class="list-chips">
			{#each featured as l (l.key)}
				<li><a class="list-chip" href="/listen/{l.key}">{l.title}</a></li>
			{/each}
		</ul>
	</section>
{/if}

{#if watchlist.length}
	<section class="row" aria-labelledby="h-watchlist">
		<div class="row-head">
			<h2 id="h-watchlist" class="display">{t('library.homeWatchlist')}</h2>
			<span class="count">{library.byStatus('watchlist').length}</span>
			<a href="/bibliothek?tab=watchlist">{t('library.all')}<Icon name="chevron" size={18} /></a>
		</div>
		<ul class="shelf">
			{#each watchlist as e (e.id)}<li><PosterCard item={toItem(e)} score={e.vote} /></li>{/each}
		</ul>
	</section>
{/if}

{#if seen.length}
	<section class="row" aria-labelledby="h-seen">
		<div class="row-head">
			<h2 id="h-seen" class="display">{t('library.homeSeen')}</h2>
			<span class="count">{library.byStatus('seen').length}</span>
			<a href="/bibliothek">{t('library.all')}<Icon name="chevron" size={18} /></a>
		</div>
		<ul class="shelf">
			{#each seen as e (e.id)}<li><PosterCard item={toItem(e)} showRating /></li>{/each}
		</ul>
	</section>
{/if}
</div>

<style>
	/* sanft einblenden, wenn alles da ist (statt Abschnitt für Abschnitt) */
	.home {
		opacity: 0;
	}
	.home.shown {
		opacity: 1;
		transition: opacity 0.8s var(--ease-out);
	}
	@media (prefers-reduced-motion: reduce) {
		.home.shown {
			transition-duration: 0.15s;
		}
	}
	.theatre {
		position: relative;
		padding: 4px var(--gutter) 0;
	}
	.theatre::after {
		content: '';
		position: absolute;
		left: 0;
		right: 0;
		top: 100%;
		height: 300px;
		pointer-events: none;
		background: radial-gradient(70% 70% at 50% 0%, rgb(var(--amber-rgb) / 0.2), rgb(var(--amber-rgb) / 0.06) 45%, transparent 75%);
	}
	.screen {
		position: relative;
		z-index: 1;
		border-radius: var(--radius-surface);
		min-height: 300px;
		display: flex;
		flex-direction: column;
		justify-content: flex-end;
		align-items: flex-start;
		gap: 14px;
		padding: 20px;
		background: linear-gradient(180deg, var(--stage-top) 0%, var(--stage-mid) 55%, var(--stage-low) 100%);
		box-shadow:
			0 46px 60px -44px rgb(var(--amber-rgb) / 0.55),
			0 12px 30px -12px rgba(0, 0, 0, 0.6);
	}
	h1 {
		font-size: clamp(46px, 13vw, 92px);
		line-height: 0.88;
		letter-spacing: 0.005em;
		text-wrap: balance;
		overflow-wrap: anywhere;
	}
	.lead {
		max-width: 60ch;
	}
	.cta {
		display: flex;
		flex-wrap: wrap;
		gap: 10px;
	}
	.status-panel {
		margin: var(--section) var(--gutter) 0;
	}
	.row {
		position: relative;
		z-index: 1;
		padding-top: var(--section);
	}
	.row-head {
		display: flex;
		align-items: baseline;
		gap: 10px;
		padding: 0 var(--gutter);
		margin-bottom: 12px;
	}
	.row-head h2 {
		font-size: 26px;
		line-height: 1;
	}
	.count {
		color: var(--faint);
		font-size: 14px;
		font-variant-numeric: tabular-nums;
	}
	.row-head a {
		margin-left: auto;
		color: var(--mute);
		font-size: 14px;
		display: inline-flex;
		align-items: center;
		gap: 2px;
		min-height: 44px;
	}
	.row-head a:hover {
		color: var(--amber);
	}
	.notices {
		position: relative;
		z-index: 1;
		display: grid;
		gap: 10px;
		padding: var(--section) var(--gutter) 0;
		max-width: 720px;
	}
	.notice {
		display: grid;
		grid-template-columns: auto 1fr auto;
		align-items: center;
		gap: 12px;
		padding: 14px 16px;
		border-radius: var(--radius-surface);
		background: var(--velvet);
		border: 1.5px solid var(--amber);
		color: var(--amber);
	}
	.notice-text {
		display: grid;
		gap: 2px;
		min-width: 0;
		color: var(--mute);
		font-size: 13px;
	}
	.notice-text strong {
		color: var(--screen);
		font-size: 15px;
	}
	.small {
		height: 38px;
		padding: 0 14px;
		font-size: 14px;
	}
	.hint-row .panel {
		margin: 0 var(--gutter);
		max-width: 560px;
	}
	.shelf {
		list-style: none;
		display: flex;
		gap: var(--shelf-gap);
		overflow-x: auto;
		scroll-snap-type: x mandatory;
		padding: 0 var(--gutter) 4px;
		scroll-padding: 0 var(--gutter);
		scrollbar-width: none;
	}
	.list-chips {
		list-style: none;
		display: flex;
		gap: 8px;
		overflow-x: auto;
		padding: 0 var(--gutter) 4px;
		scrollbar-width: none;
	}
	.list-chips::-webkit-scrollbar {
		display: none;
	}
	.list-chips li {
		flex: none;
	}
	.list-chip {
		display: inline-flex;
		align-items: center;
		height: 44px;
		padding: 0 16px;
		border-radius: var(--radius-pill);
		background: var(--velvet);
		border: 1px solid var(--velvet-line);
		color: var(--screen);
		font-weight: 600;
		font-size: 14px;
		white-space: nowrap;
	}
	.list-chip:hover,
	.list-chip:focus-visible {
		border-color: var(--amber);
	}
	.shelf::-webkit-scrollbar {
		display: none;
	}
	.shelf li {
		flex: none;
		width: 118px;
		scroll-snap-align: start;
	}
	@media (min-width: 900px) {
		.screen {
			min-height: 340px;
			padding: 36px 40px;
		}
		.status-panel {
			max-width: 560px;
		}
		.row-head h2 {
			font-size: 30px;
		}
		.shelf li {
			width: 168px;
		}
	}
	@media (min-width: 1600px) {
		.shelf li {
			width: 200px;
		}
	}
</style>

<script lang="ts">
	import { page } from '$app/state';
	import { getRatings, getTitle, imageUrl, personHref, type MediaType, type Ratings, type TitleDetail } from '#lib/tmdb.ts';
	import { errorCode } from '#lib/auth.svelte.ts';
	import { t, i18n, errorText } from '#lib/i18n/index.svelte.ts';
	import TmdbCredit from '#lib/components/TmdbCredit.svelte';
	import GroupTake from '#lib/components/GroupTake.svelte';
	import LibraryActions from '#lib/components/LibraryActions.svelte';
	import WhereToWatch from '#lib/components/WhereToWatch.svelte';

	let title = $state<TitleDetail | null>(null);
	let error = $state<string | null>(null);
	let ratings = $state<Ratings | null>(null);

	const type = $derived(page.params.type as MediaType);
	const id = $derived(Number(page.params.id));

	$effect(() => {
		// lädt neu bei anderem Titel oder anderer Sprache
		const currentType = type;
		const currentId = id;
		void i18n.locale;
		title = null;
		error = null;
		if (currentType !== 'movie' && currentType !== 'tv') {
			error = 'title_not_found';
			return;
		}
		ratings = null;
		getTitle(currentType, currentId)
			.then((res) => (title = res))
			.catch((err) => (error = errorCode(err)));
		// Bewertungen kommen getrennt und dürfen fehlen
		getRatings(currentType, currentId)
			.then((res) => (ratings = res))
			.catch(() => (ratings = null));
	});

	const number = $derived(new Intl.NumberFormat(i18n.locale, { maximumFractionDigits: 1 }));

	function duration(minutes: number | null) {
		if (!minutes) return null;
		const h = Math.floor(minutes / 60);
		const m = minutes % 60;
		return h ? t('title.hoursMinutes', { h, m }) : t('title.minutes', { m });
	}

	const meta = $derived.by(() => {
		if (!title) return [];
		const years =
			title.type === 'tv' && title.lastYear && title.lastYear !== title.year
				? `${title.year}–${title.status === 'Returning Series' ? '' : title.lastYear}`
				: title.year;
		return [
			title.type === 'tv' ? t('title.series') : t('title.movie'),
			years,
			title.type === 'movie' ? duration(title.runtime) : null,
			title.type === 'tv' && title.seasons ? t(title.seasons === 1 ? 'title.season' : 'title.seasons', { n: title.seasons }) : null
		].filter(Boolean);
	});

	const hasRatings = $derived(!!ratings && !!(ratings.imdb || ratings.rottenTomatoes !== null || ratings.metacritic !== null));

</script>

<svelte:head>
	{#if title}<title>{title.title} · What Should We Watch?</title>{/if}
</svelte:head>

{#if error}
	<section class="page">
		<p class="error-text" role="alert">{errorText(error)}</p>
	</section>
{:else if !title}
	<section class="theatre" aria-busy="true">
		<div class="screen skeleton"></div>
	</section>
{:else}
	<article>
		<section class="theatre">
			<div class="screen">
				{#if title.backdrop}
					<img class="backdrop" src={imageUrl(title.backdrop, 'w1280')} alt="" />
				{/if}
				<div class="screen-body">
					<h1 class="display">{title.title}</h1>
					{#if title.originalTitle && title.originalTitle !== title.title}
						<p class="original">{title.originalTitle}</p>
					{/if}
					<ul class="meta">
						{#each meta as item, i (i)}<li>{item}</li>{/each}
					</ul>
					{#if title.rating}
						<p class="rating">
							<span class="score">{number.format(title.rating)}/10</span>
							<span class="votes">{t('title.tmdbRating', { n: number.format(title.votes) })}</span>
						</p>
					{/if}
					{#if hasRatings && ratings}
						<ul class="ratings" aria-label={t('title.ratings')}>
							{#if ratings.imdb}
								<li>
									<a href="https://www.imdb.com/title/{ratings.imdb.id}/" target="_blank" rel="noopener">
										<span class="source">IMDb</span>
										<span class="value">{number.format(ratings.imdb.rating)}</span>
									</a>
								</li>
							{/if}
							{#if ratings.rottenTomatoes !== null}
								<li><span class="source">Rotten Tomatoes</span><span class="value">{ratings.rottenTomatoes} %</span></li>
							{/if}
							{#if ratings.metacritic !== null}
								<li><span class="source">Metacritic</span><span class="value">{ratings.metacritic}</span></li>
							{/if}
						</ul>
					{/if}
				</div>
			</div>
		</section>

		<div class="library">
			<LibraryActions
				ref={{ id: title.id, type: title.type, title: title.title, poster: title.poster, year: title.year }}
				seasons={title.seasons}
			/>
		</div>

		<GroupTake type={title.type} id={title.id} />

		<div class="body">
			{#if title.poster}
				<img class="poster" src={imageUrl(title.poster, 'w500')} alt={t('title.posterAlt', { title: title.title })} />
			{/if}
			<div class="side">
				{#if title.tagline}<p class="tagline">{title.tagline}</p>{/if}
				<dl class="facts">
					{#if title.genres.length}
						<div><dt>{t('title.genres')}</dt><dd>{title.genres.join(', ')}</dd></div>
					{/if}
					{#if title.directors.length}
						<div>
							<dt>{title.type === 'tv' ? t('title.createdBy') : t('title.directedBy')}</dt>
							<dd>
								{#each title.directors as person, i (person.id)}{#if i}, {/if}<a class="link" href={personHref(person.id)}>{person.name}</a>{/each}
							</dd>
						</div>
					{/if}
					{#if title.type === 'tv' && title.episodes}
						<div>
							<dt>{t('title.episodesLabel')}</dt>
							<dd>
								{title.episodes}{#if title.episodeRuntime}, {t('title.perEpisode', { m: title.episodeRuntime })}{/if}
							</dd>
						</div>
					{/if}
				</dl>
			</div>
			{#if title.overview}
				<p class="overview" lang={title.overviewLang ?? i18n.locale}>{title.overview}</p>
			{:else}
				<p class="overview muted">{t('title.noOverview')}</p>
			{/if}
		</div>

		<div class="where">
			<WhereToWatch providers={title.providersDE} />
		</div>

		{#if title.cast.length}
			<section class="cast" aria-labelledby="cast-h">
				<h2 id="cast-h" class="display">{t('title.cast')}</h2>
				<ul class="shelf">
					{#each title.cast as person (person.id + person.character)}
						<li>
							<a class="person-link" href={personHref(person.id)}>
							<div class="face">
								{#if person.profile}
									<img src={imageUrl(person.profile, 'w185')} alt="" loading="lazy" />
								{:else}
									<span>{person.name.split(' ').map((p) => p[0]).slice(0, 2).join('')}</span>
								{/if}
							</div>
							<span class="person">{person.name}</span>
							{#if person.character}<span class="role">{person.character}</span>{/if}
							</a>
						</li>
					{/each}
				</ul>
			</section>
		{/if}
	</article>
	<TmdbCredit />
	{#if hasRatings}<p class="omdb-credit">{t('title.ratingsCredit')}</p>{/if}
{/if}

<style>
	.page {
		padding: 24px var(--gutter);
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
		height: 320px;
		pointer-events: none;
		background: radial-gradient(70% 70% at 50% 0%, rgb(var(--amber-rgb) / 0.18), rgb(var(--amber-rgb) / 0.05) 45%, transparent 75%);
	}
	.screen {
		position: relative;
		z-index: 1;
		min-height: 360px;
		border-radius: var(--radius-surface);
		overflow: hidden;
		display: flex;
		align-items: flex-end;
		background: linear-gradient(180deg, color-mix(in oklab, var(--stage-top) 70%, var(--ground)) 0%, color-mix(in oklab, var(--stage-mid) 70%, var(--ground)) 60%, var(--stage-low) 100%);
		box-shadow:
			0 46px 60px -44px rgb(var(--amber-rgb) / 0.55),
			0 12px 30px -12px rgba(0, 0, 0, 0.6);
	}
	.skeleton {
		animation: pulse 1.6s ease-in-out infinite;
	}
	@keyframes pulse {
		50% {
			opacity: 0.6;
		}
	}
	.backdrop {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		object-fit: cover;
	}
	.screen::after {
		content: '';
		position: absolute;
		inset: 0;
		background: linear-gradient(180deg, rgb(var(--ground-rgb) / 0) 25%, rgb(var(--ground-rgb) / 0.6) 60%, rgb(var(--ground-rgb) / 0.95) 100%);
	}
	.screen-body {
		position: relative;
		z-index: 1;
		padding: 20px;
		display: grid;
		gap: 6px;
	}
	h1 {
		font-size: clamp(42px, 12vw, 92px);
		line-height: 0.88;
		letter-spacing: 0.005em;
		text-wrap: balance;
		overflow-wrap: anywhere;
	}
	.original {
		color: var(--mute);
		font-size: 14px;
	}
	.meta {
		margin-top: 4px;
		list-style: none;
		display: flex;
		flex-wrap: wrap;
		gap: 2px 0;
		color: var(--mute);
		font-size: 14px;
	}
	.meta li + li::before {
		content: '·';
		margin: 0 8px;
		color: var(--faint);
	}
	.rating {
		display: flex;
		align-items: baseline;
		gap: 8px;
		margin-top: 4px;
	}
	.score {
		color: var(--amber);
		font-weight: 700;
		font-variant-numeric: tabular-nums;
	}
	.votes {
		color: var(--mute);
		font-size: 13px;
	}
	.ratings {
		list-style: none;
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
		margin-top: 8px;
	}
	.ratings li,
	.ratings a {
		display: inline-flex;
		align-items: baseline;
		gap: 6px;
	}
	.ratings li {
		padding: 5px 11px;
		border-radius: var(--radius-pill);
		background: rgb(var(--ground-rgb) / 0.62);
		border: 1px solid rgba(244, 239, 232, 0.16);
		font-size: 13px;
	}
	.ratings .source {
		color: var(--mute);
	}
	.ratings .value {
		color: var(--screen);
		font-weight: 700;
		font-variant-numeric: tabular-nums;
	}
	.ratings a:hover .value {
		color: var(--amber);
	}
	.library {
		position: relative;
		z-index: 1;
		padding: 22px var(--gutter) 0;
		max-width: 820px;
	}
	.body {
		position: relative;
		z-index: 1;
		display: grid;
		grid-template-columns: 108px 1fr;
		gap: 16px;
		padding: 24px var(--gutter) 0;
		align-items: start;
	}
	.poster {
		width: 100%;
		aspect-ratio: 2 / 3;
		object-fit: cover;
		border-radius: var(--radius-poster);
		box-shadow: 0 10px 20px -12px rgba(0, 0, 0, 0.8);
	}
	.side {
		display: grid;
		gap: 14px;
		min-width: 0;
		align-content: start;
	}
	.overview {
		grid-column: 1 / -1;
	}
	.tagline {
		font-style: italic;
		color: var(--mute);
	}
	.overview {
		max-width: 65ch;
		font-size: 16px;
	}
	.muted {
		color: var(--mute);
	}
	.facts {
		display: grid;
		gap: 8px;
		font-size: 14px;
	}
	.facts div {
		display: grid;
		gap: 2px;
	}
	dt {
		color: var(--faint);
		font-weight: 600;
		font-size: 13px;
	}
	.where {
		padding: var(--section) var(--gutter) 0;
		max-width: 820px;
	}
	.cast {
		padding-top: var(--section);
	}
	.cast h2 {
		font-size: 26px;
		line-height: 1;
		padding: 0 var(--gutter);
		margin-bottom: 12px;
	}
	.shelf {
		list-style: none;
		display: flex;
		gap: var(--shelf-gap);
		overflow-x: auto;
		scroll-snap-type: x mandatory;
		padding: 0 var(--gutter) 6px;
		scroll-padding: 0 var(--gutter);
		scrollbar-width: none;
	}
	.shelf li {
		flex: none;
		width: 96px;
		scroll-snap-align: start;
	}
	.person-link {
		display: grid;
		gap: 2px;
	}
	.person-link:hover .person {
		color: var(--amber);
	}
	.face {
		transition: transform 0.3s var(--ease-out);
	}
	.person-link:hover .face {
		transform: translateY(-3px);
	}
	.link {
		text-decoration: underline;
		text-decoration-color: var(--velvet-line);
		text-underline-offset: 3px;
	}
	.link:hover {
		color: var(--amber);
		text-decoration-color: currentColor;
	}
	.face {
		width: 96px;
		height: 96px;
		border-radius: 50%;
		overflow: hidden;
		background: var(--velvet);
		display: grid;
		place-items: center;
		margin-bottom: 6px;
		color: var(--mute);
		font-weight: 700;
	}
	.face img {
		width: 100%;
		height: 100%;
		object-fit: cover;
	}
	.person {
		font-size: 13px;
		font-weight: 600;
		line-height: 1.25;
	}
	.role {
		font-size: 12px;
		color: var(--mute);
		line-height: 1.25;
	}
	@media (min-width: 900px) {
		.screen {
			min-height: min(56vh, 520px);
		}
		.screen-body {
			padding: 36px 40px;
			max-width: 820px;
		}
		.body {
			grid-template-columns: 220px minmax(0, 720px);
			grid-template-rows: auto 1fr;
			column-gap: 32px;
			row-gap: 18px;
		}
		.poster {
			grid-row: 1 / span 2;
		}
		.overview {
			grid-column: 2;
			align-self: start;
		}
		.shelf li,
		.face {
			width: 120px;
		}
		.face {
			height: 120px;
		}
	}
	.omdb-credit {
		padding: 6px var(--gutter) 0;
		color: var(--faint);
		font-size: 12px;
	}
	@media (prefers-reduced-motion: reduce) {
		.skeleton {
			animation: none;
		}
	}
</style>

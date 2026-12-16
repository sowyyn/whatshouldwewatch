<script lang="ts">
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { deck, type SwipeAction } from '#lib/deck.svelte.ts';
	import { GENRES, imageUrl, getTitle, type TitleSummary } from '#lib/tmdb.ts';
	import { auth, errorCode } from '#lib/auth.svelte.ts';
	import { t, errorText, i18n } from '#lib/i18n/index.svelte.ts';
	import type { MessageKey } from '#lib/i18n/de.ts';
	import Icon, { type IconName } from '#lib/components/Icon.svelte';
	import StarRating from '#lib/components/StarRating.svelte';
	import ReviewRow from '#lib/components/ReviewRow.svelte';

	const firstRun = new URLSearchParams(location.search).has('start');
	let intro = $state(firstRun);
	// Lieblingsgenres: beim ersten Mal in der Einführung, später über „Genres“
	let picking = $state(false);
	let genres = $state<string[]>([...(auth.user?.genres ?? [])]);
	let less = $state<string[]>([...(auth.user?.genres_less ?? [])]);

	// Antippen schaltet weiter: neutral → mag ich → weniger davon → neutral
	function toggleGenre(key: string) {
		if (genres.includes(key)) {
			genres = genres.filter((g) => g !== key);
			less = [...less, key];
		} else if (less.includes(key)) {
			less = less.filter((g) => g !== key);
		} else {
			genres = [...genres, key];
		}
	}
	const genreState = (key: string) => (genres.includes(key) ? 'like' : less.includes(key) ? 'less' : 'neutral');

	async function applyGenres() {
		picking = false;
		intro = false;
		try {
			await auth.updateProfile({ genres, genres_less: less });
		} catch {
			/* Auswahl gilt trotzdem für diese Sitzung */
		}
		deck.setFavourites(genres, less);
		deck.reset();
		deck.start(genres, less).catch((err) => (error = errorCode(err)));
	}
	let error = $state<string | null>(null);
	// Gewischte Karten durchgehen
	let reviewing = $state(false);
	const last = $derived(deck.reviewed[0]);

	// Bewertung nach „Gesehen“: Leiste oben, wischen geht währenddessen weiter
	let rateCard = $state<TitleSummary | null>(null);
	let rating = $state(0);

	// Ziehen
	let dx = $state(0);
	let dy = $state(0);
	let dragging = $state(false);
	let leaving = $state<SwipeAction | null>(null);
	let startX = 0;
	let startY = 0;
	let startTime = 0;

	// Antippen dreht die Karte um: hinten steht die Kurzbeschreibung.
	// Gilt nur für die Karte, die gerade oben liegt; jede neue Karte zeigt wieder die Vorderseite.
	let flippedKey = $state<string | null>(null);
	const currentKey = $derived(deck.current ? deck.current.type + deck.current.id : null);
	const flipped = $derived(flippedKey !== null && flippedKey === currentKey);
	// Ohne deutsche Beschreibung: beim Umdrehen die Details laden (dort gibt es die englische als Ersatz)
	let extra = $state<Record<string, { text: string; lang?: string; loading?: boolean }>>({});
	function overviewFor(c: TitleSummary) {
		if (c.overview) return c.overview;
		const more = extra[c.type + c.id];
		if (more?.loading) return '…';
		return more?.text || t('swipe.noOverview');
	}
	function flip() {
		flippedKey = flipped ? null : currentKey;
		const c = deck.current;
		if (flippedKey && c && !c.overview && !extra[flippedKey]) {
			const k = flippedKey;
			extra[k] = { text: '', loading: true };
			getTitle(c.type, c.id)
				.then((d) => (extra[k] = { text: d.overview, lang: d.overviewLang }))
				.catch(() => (extra[k] = { text: '' }));
		}
	}
	const scoreText = (r: number | null | undefined) =>
		r ? r.toLocaleString(i18n.locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 }) : '';
	const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

	const H = 100; // Schwelle waagerecht
	const V = 90; // Schwelle senkrecht

	const intent = $derived.by<SwipeAction | null>(() => {
		if (Math.abs(dx) > Math.abs(dy)) {
			if (dx > H * 0.4) return 'seen';
			if (dx < -H * 0.4) return 'skip';
		} else {
			if (dy < -V * 0.4) return 'watchlist';
			if (dy > V * 0.4) return 'not_interested';
		}
		return null;
	});

	const actions: { action: SwipeAction; icon: IconName; label: MessageKey; hint: string }[] = [
		{ action: 'skip', icon: 'skipForward', label: 'swipe.skip', hint: '←' },
		{ action: 'not_interested', icon: 'ban', label: 'swipe.notInterested', hint: '↓' },
		{ action: 'watchlist', icon: 'bookmark', label: 'swipe.watchlist', hint: '↑' },
		{ action: 'seen', icon: 'check', label: 'swipe.seen', hint: '→' }
	];
	const labels: Record<SwipeAction, MessageKey> = {
		seen: 'swipe.seen',
		skip: 'swipe.skip',
		watchlist: 'swipe.watchlist',
		not_interested: 'swipe.notInterested'
	};

	async function commit(action: SwipeAction) {
		if (!deck.current || leaving) return;
		error = null;
		if (!reduceMotion) {
			leaving = action;
			const far = 600;
			dx = action === 'seen' ? far : action === 'skip' ? -far : dx;
			dy = action === 'watchlist' ? -far : action === 'not_interested' ? far : dy;
			await new Promise((r) => setTimeout(r, 220));
		}
		try {
			// Der Stapel rückt sofort (synchron) nach; Position gleich zurücksetzen,
			// sonst taucht die nächste Karte kurz an der alten Stelle auf und gleitet zurück
			const pending = deck.swipe(action);
			leaving = null;
			dx = 0;
			dy = 0;
			const card = await pending;
			if (action === 'seen' && card) {
				rateCard = card;
				rating = 0;
			}
		} catch (err) {
			error = errorCode(err);
		} finally {
			leaving = null;
			dx = 0;
			dy = 0;
		}
	}

	async function finishRating(value: number) {
		const card = rateCard;
		rateCard = null;
		if (card && value) {
			try {
				await deck.rate(card, value);
			} catch (err) {
				error = errorCode(err);
			}
		}
	}

	// Sterne gewählt: kurz zeigen, dann weiter
	$effect(() => {
		if (rateCard && rating) {
			const value = rating;
			const timer = setTimeout(() => finishRating(value), 450);
			return () => clearTimeout(timer);
		}
	});

	function down(e: PointerEvent) {
		if (leaving) return;
		dragging = true;
		startTime = Date.now();
		startX = e.clientX;
		startY = e.clientY;
		(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
	}
	function move(e: PointerEvent) {
		if (!dragging) return;
		dx = e.clientX - startX;
		dy = e.clientY - startY;
	}
	function up() {
		if (!dragging) return;
		dragging = false;
		// kaum bewegt und kurz: Antippen statt Wischen
		if (Math.abs(dx) + Math.abs(dy) < 8 && Date.now() - startTime < 500) {
			dx = 0;
			dy = 0;
			flip();
			return;
		}
		const action =
			Math.abs(dx) > Math.abs(dy)
				? dx > H
					? 'seen'
					: dx < -H
						? 'skip'
						: null
				: dy < -V
					? 'watchlist'
					: dy > V
						? 'not_interested'
						: null;
		if (action) commit(action);
		else {
			dx = 0;
			dy = 0;
		}
	}

	function onKey(e: KeyboardEvent) {
		if (intro || picking || reviewing || (e.target as HTMLElement)?.closest('input, select, textarea, [role="slider"]')) return;
		if (rateCard && e.key === 'Escape') {
			finishRating(0);
			return;
		}
		const map: Record<string, SwipeAction> = {
			ArrowRight: 'seen',
			ArrowLeft: 'skip',
			ArrowUp: 'watchlist',
			ArrowDown: 'not_interested'
		};
		if (e.key in map) {
			e.preventDefault();
			commit(map[e.key]);
		} else if ((e.key === ' ' || e.key === 'Enter') && deck.current && !(e.target as HTMLElement)?.closest('button, a')) {
			e.preventDefault();
			flip();
		} else if (e.key === 'Backspace' && deck.canUndo) {
			e.preventDefault();
			deck.undo().catch((err) => (error = errorCode(err)));
		}
	}


	onMount(() => {
		deck.start(auth.user?.genres ?? [], auth.user?.genres_less ?? []).catch((err) => (error = errorCode(err)));
	});
</script>

<svelte:window onkeydown={onKey} />

{#snippet genrePicker()}
	<div class="genre-block">
		<p class="genre-q">{t('swipe.genresQuestion')}</p>
		<div class="chips">
			{#each GENRES as g (g.key)}
				{@const state = genreState(g.key)}
				<button
					class="chip chip-{state}"
					onclick={() => toggleGenre(g.key)}
					aria-label={`${t(`genre.${g.key}` as MessageKey)}: ${t(`swipe.genreState.${state}` as MessageKey)}`}
				>
					{#if state === 'like'}<Icon name="check" size={14} />{:else if state === 'less'}<Icon name="ban" size={14} />{/if}{t(`genre.${g.key}` as MessageKey)}
				</button>
			{/each}
		</div>
		<p class="genre-hint">{t('swipe.genresHint')}</p>
	</div>
{/snippet}

<div class="page">
	{#if intro}
		<section class="intro">
			<h1 class="display">{t('swipe.introTitle')}</h1>
			<p class="lead">{t('swipe.introText')}</p>
			<ul class="legend">
				<li><span class="key">→</span>{t('swipe.legendSeen')}</li>
				<li><span class="key">←</span>{t('swipe.legendSkip')}</li>
				<li><span class="key">↑</span>{t('swipe.legendWatchlist')}</li>
				<li><span class="key">↓</span>{t('swipe.legendNotInterested')}</li>
			</ul>
			{@render genrePicker()}
			<div class="intro-actions">
				<button class="btn btn-primary" onclick={applyGenres}>{t('swipe.introStart')}</button>
				<button class="btn btn-ghost" onclick={() => goto('/')}>{t('swipe.introLater')}</button>
			</div>
		</section>
	{:else if picking}
		<section class="intro">
			<h1 class="display">{t('swipe.genresTitle')}</h1>
			{@render genrePicker()}
			<div class="intro-actions">
				<button class="btn btn-primary" onclick={applyGenres}>{t('swipe.genresApply')}</button>
				<button class="btn btn-ghost" onclick={() => (picking = false)}>{t('groups.cancel')}</button>
			</div>
		</section>
	{:else if reviewing}
		<section class="review">
			<div class="review-head">
				<h1 class="display">{t('swipe.reviewTitle')}</h1>
				<button class="btn btn-primary" onclick={() => (reviewing = false)}>{t('swipe.reviewDone')}</button>
			</div>
			<p class="muted">{t('swipe.reviewLead')}</p>
			{#if error}<p class="error-text" role="alert">{errorText(error)}</p>{/if}
			<ul class="review-list">
				{#each deck.reviewed as item (item.card.type + item.card.id)}
					<ReviewRow card={item.card} action={item.action} onError={(err) => (error = errorCode(err))} />
				{/each}
			</ul>
		</section>
	{:else}
		<p class="visually-hidden" aria-live="polite">{rateCard ? t('swipe.rateTitle', { title: rateCard.title }) : ''}</p>
		{#if rateCard}
			<div class="rate-bar" role="group" aria-labelledby="rate-h">
				{#if rateCard.poster}<img class="rate-poster" src={imageUrl(rateCard.poster, 'w185')} alt="" />{/if}
				<div class="rate-body">
					<h2 id="rate-h">{t('swipe.rateTitle', { title: rateCard.title })}</h2>
					<StarRating bind:value={rating} size={36} label={t('library.yourRating')} />
				</div>
				<button class="rate-close" onclick={() => finishRating(0)} aria-label={t('swipe.rateLater')} title={t('swipe.rateLater')}>
					<Icon name="close" size={18} />
				</button>
			</div>
		{:else}
			<header class="head">
				<h1 class="display">{t('swipe.title')}</h1>
				<span class="added" aria-live="polite">{t('swipe.added', { n: deck.added })}</span>
				<button class="genres-btn" onclick={() => (picking = true)}>{t('swipe.genresButton')}</button>
			</header>
		{/if}

		<div class="stage">
			{#each deck.upcoming.toReversed() as card, i (card.type + card.id)}
				<div class="card behind" style:--depth={deck.upcoming.length - i} aria-hidden="true">
					{#if card.poster}<img src={imageUrl(card.poster, 'w500')} alt="" />{/if}
				</div>
			{/each}

			{#if deck.current}
				{@const card = deck.current}
				{#key card.type + card.id}
				<article
					class="card top"
					class:flipped
					class:dragging
					class:leaving={leaving !== null}
					style:transform="translate({dx}px, {dy}px) rotate({dx / 18}deg)"
					onpointerdown={down}
					onpointermove={move}
					onpointerup={up}
					onpointercancel={up}
					aria-label={`${card.title}${card.year ? ` (${card.year})` : ''}`}
				>
					<div class="flip">
						<div class="face front" aria-hidden={flipped}>
							{#if card.poster}
								<img src={imageUrl(card.poster, 'w500')} alt="" draggable="false" />
							{/if}
							<span class="info-hint" aria-hidden="true"><Icon name="info" size={18} /></span>
							<div class="caption">
								<h2 class="display">{card.title}</h2>
								<p>
									{[card.year, card.type === 'tv' ? t('title.series') : t('title.movie')].filter(Boolean).join(' · ')}
									{#if card.rating}
										<span class="card-score" title={t('card.scoreTitle', { n: scoreText(card.rating) })}>
											<Icon name="star" size={13} />{scoreText(card.rating)}
										</span>
									{/if}
								</p>
							</div>
						</div>
						<div class="face back" aria-hidden={!flipped}>
							{#if card.backdrop || card.poster}
								<img class="back-image" src={imageUrl(card.backdrop || card.poster, 'w780')} alt="" draggable="false" />
							{/if}
							<div class="back-body">
								<h2 class="display">{card.title}</h2>
								<p class="back-meta">
									{[card.year, card.type === 'tv' ? t('title.series') : t('title.movie')].filter(Boolean).join(' · ')}
									{#if card.rating}
										<span class="card-score"><Icon name="star" size={13} />{scoreText(card.rating)}</span>
										{#if card.votes}<span class="votes">{t('swipe.votes', { n: card.votes.toLocaleString(i18n.locale) })}</span>{/if}
									{/if}
								</p>
								{#if card.genres?.length}
									<p class="back-genres">{card.genres.map((g) => t(`genre.${g}` as MessageKey)).join(' · ')}</p>
								{/if}
								<p class="overview" lang={card.overview ? undefined : extra[card.type + card.id]?.lang}>{overviewFor(card)}</p>
								<p class="flip-hint">{t('swipe.flipBack')}</p>
							</div>
						</div>
					</div>
					{#if intent}
						<span class="stamp stamp-{intent}">{t(labels[intent])}</span>
					{/if}
				</article>
				{/key}
			{:else if deck.loading}
				<p class="message" role="status">{t('search.loading')}</p>
			{:else if deck.exhausted}
				<p class="message">{t('swipe.exhausted')}</p>
			{:else}
				<!-- nicht am Laden, aber auch keine Karte: nie leer stehen lassen -->
				<div class="message">
					<p>{t('swipe.emptyNow')}</p>
					<button class="btn btn-primary" onclick={() => deck.more()}>{t('swipe.loadMore')}</button>
				</div>
			{/if}

		</div>

		{#if error}<p class="error-text" role="alert">{errorText(error)}</p>{/if}

		<div class="controls" aria-label={t('swipe.title')}>
			{#each actions as a (a.action)}
				<button
					class="round round-{a.action}"
					onclick={() => commit(a.action)}
					disabled={!deck.current || leaving !== null}
					aria-keyshortcuts={a.hint === '→' ? 'ArrowRight' : a.hint === '←' ? 'ArrowLeft' : a.hint === '↑' ? 'ArrowUp' : 'ArrowDown'}
				>
					<Icon name={a.icon} size={26} />
					<span class="round-label">{t(a.label)}</span>
				</button>
			{/each}
		</div>

		<div class="footer-actions">
			<button class="link" onclick={() => deck.undo().catch((err) => (error = errorCode(err)))} disabled={!deck.canUndo}>
				<Icon name="undo" size={18} />{t('swipe.undo')}
			</button>
			{#if last}
				<button class="last" onclick={() => (reviewing = true)} aria-label={t('swipe.reviewButton', { n: deck.reviewed.length })}>
					{#if last.card.poster}<img src={imageUrl(last.card.poster, 'w185')} alt="" />{/if}
					<span>{t('swipe.reviewButton', { n: deck.reviewed.length })}</span>
				</button>
			{/if}
			<a class="link" href="/bibliothek">{t('swipe.toLibrary')}</a>
		</div>
	{/if}
</div>

<style>
	.page {
		padding: 4px var(--gutter) 0;
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 14px;
		max-width: 520px;
		margin: 0 auto;
	}
	.intro {
		display: grid;
		gap: 18px;
		padding-top: 12px;
	}
	.intro h1,
	.head h1 {
		font-size: clamp(40px, 11vw, 72px);
		line-height: 0.9;
		text-wrap: balance;
	}
	.lead {
		color: var(--screen);
	}
	.legend {
		list-style: none;
		display: grid;
		gap: 10px;
	}
	.legend li {
		display: flex;
		align-items: center;
		gap: 12px;
	}
	.key {
		width: 36px;
		height: 36px;
		border-radius: 50%;
		display: grid;
		place-items: center;
		background: var(--velvet);
		border: 1px solid var(--velvet-line);
		color: var(--amber);
		font-weight: 700;
	}
	.intro-actions {
		display: flex;
		flex-wrap: wrap;
		gap: 10px;
	}
	.head {
		display: flex;
		align-items: baseline;
		justify-content: space-between;
		gap: 12px;
	}
	.head h1 {
		font-size: clamp(32px, 8vw, 52px);
	}
	.genre-block {
		display: grid;
		gap: 10px;
	}
	.genre-q {
		font-weight: 650;
	}
	.genre-hint {
		color: var(--mute);
		font-size: 13px;
	}
	.chips {
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
	}
	.chip {
		display: inline-flex;
		align-items: center;
		gap: 5px;
		height: 44px;
		padding: 0 14px;
		border-radius: var(--radius-pill);
		border: 1.5px solid var(--velvet-line);
		background: var(--velvet);
		color: var(--mute);
		font-weight: 600;
		font-size: 14px;
	}
	.chip-less {
		border-style: dashed;
		color: var(--mute);
		text-decoration: line-through;
	}
	.chip-like {
		border-color: var(--amber);
		background: var(--amber);
		color: var(--amber-ink);
	}
	.genres-btn {
		color: var(--mute);
		font-size: 13px;
		text-decoration: underline;
		text-underline-offset: 3px;
		min-height: 44px;
	}
	.added {
		color: var(--mute);
		font-size: 14px;
		font-variant-numeric: tabular-nums;
		white-space: nowrap;
	}
	.stage {
		position: relative;
		aspect-ratio: 2 / 3;
		/* Karte, Knöpfe und Tab-Leiste müssen gemeinsam auf den Bildschirm passen */
		/* App-Kopf, Überschrift, Knöpfe, Rückgängig-Zeile und Tab-Leiste müssen ohne Scrollen daneben passen */
		width: min(100%, calc((100dvh - 450px - env(safe-area-inset-top) - env(safe-area-inset-bottom)) / 1.5));
		min-width: 180px;
		justify-self: center;
	}
	.card {
		position: absolute;
		inset: 0;
		border-radius: 14px;
		overflow: hidden;
		background: var(--velvet);
		box-shadow:
			0 40px 60px -40px rgb(var(--amber-rgb) / 0.5),
			0 14px 30px -14px rgba(0, 0, 0, 0.8);
	}
	.card img {
		width: 100%;
		height: 100%;
		object-fit: cover;
		display: block;
		user-select: none;
		-webkit-user-drag: none;
		pointer-events: none;
	}
	.behind {
		transform: translateY(calc(var(--depth) * 10px)) scale(calc(1 - var(--depth) * 0.04));
		filter: brightness(0.5);
	}
	.top {
		touch-action: none;
		cursor: grab;
		transition: transform 0.25s var(--ease-out);
		/* Vorder- und Rückseite liegen in .face; die Karte selbst darf nicht abschneiden, sonst kein 3D */
		overflow: visible;
		background: none;
		perspective: 1400px;
	}
	.flip {
		position: absolute;
		inset: 0;
		transform-style: preserve-3d;
		transition: transform 0.45s var(--ease-out);
	}
	.flipped .flip {
		transform: rotateY(180deg);
	}
	.face {
		position: absolute;
		inset: 0;
		border-radius: 14px;
		overflow: hidden;
		background: var(--velvet);
		backface-visibility: hidden;
		-webkit-backface-visibility: hidden;
	}
	.back {
		transform: rotateY(180deg);
	}
	@media (prefers-reduced-motion: reduce) {
		.flip {
			transition: none;
		}
	}
	.info-hint {
		position: absolute;
		top: 10px;
		right: 10px;
		width: 32px;
		height: 32px;
		display: grid;
		place-items: center;
		border-radius: 50%;
		background: rgb(var(--ground-rgb) / 0.6);
		color: var(--screen);
	}
	.card-score {
		display: inline-flex;
		align-items: center;
		gap: 3px;
		margin-left: 8px;
		color: var(--amber);
		font-weight: 700;
		font-variant-numeric: tabular-nums;
	}
	.back-image {
		position: absolute;
		inset: 0;
		opacity: 0.18;
		filter: blur(2px);
	}
	.back-body {
		position: absolute;
		inset: 0;
		display: flex;
		flex-direction: column;
		gap: 8px;
		padding: 22px 20px 18px;
		background: linear-gradient(180deg, rgb(var(--ground-rgb) / 0.55), rgb(var(--ground-rgb) / 0.9));
	}
	.back-body h2 {
		font-size: clamp(24px, 6vw, 34px);
		line-height: 0.95;
		text-wrap: balance;
	}
	.back-meta {
		color: var(--mute);
		font-size: 14px;
	}
	.back-meta .card-score {
		margin-left: 6px;
	}
	.votes {
		margin-left: 6px;
		color: var(--faint);
		font-size: 12px;
	}
	.back-genres {
		color: var(--faint);
		font-size: 13px;
	}
	/* lange Beschreibungen laufen unten weich aus statt hart abgeschnitten */
	.overview {
		flex: 1;
		min-height: 0;
		overflow: hidden;
		color: var(--screen);
		font-size: 15px;
		line-height: 1.45;
		mask-image: linear-gradient(180deg, #000 80%, transparent);
	}
	.flip-hint {
		color: var(--faint);
		font-size: 12px;
		text-align: center;
	}
	.top.dragging {
		transition: none;
		cursor: grabbing;
	}
	.top.leaving {
		transition: transform 0.22s ease-in;
	}
	.caption {
		position: absolute;
		inset: auto 0 0;
		padding: 60px 18px 18px;
		background: linear-gradient(180deg, rgb(var(--ground-rgb) / 0), rgb(var(--ground-rgb) / 0.92) 55%);
	}
	.caption h2 {
		font-size: clamp(28px, 7vw, 40px);
		line-height: 0.92;
		text-wrap: balance;
	}
	.caption p {
		margin-top: 4px;
		color: var(--mute);
		font-size: 14px;
	}
	.stamp {
		position: absolute;
		top: 22px;
		padding: 6px 14px;
		border-radius: 8px;
		border: 3px solid currentColor;
		font: 800 26px/1 var(--font-display);
		text-transform: uppercase;
		background: rgb(var(--ground-rgb) / 0.7);
	}
	.stamp-seen {
		left: 18px;
		color: var(--amber);
		transform: rotate(-10deg);
	}
	.stamp-skip {
		right: 18px;
		color: var(--screen);
		transform: rotate(10deg);
	}
	.stamp-watchlist {
		left: 50%;
		transform: translateX(-50%);
		color: #9bc3b0;
	}
	.stamp-not_interested {
		left: 50%;
		top: auto;
		bottom: 120px;
		transform: translateX(-50%);
		color: #e8a093;
	}
	.message {
		position: absolute;
		inset: 0;
		display: grid;
		place-items: center;
		align-content: center;
		gap: 14px;
		text-align: center;
		padding: 24px;
		color: var(--mute);
		border-radius: 14px;
		border: 1px dashed var(--velvet-line);
	}
	/* Bewertungsleiste: ersetzt die Kopfzeile, damit die Karte frei bleibt */
	.head,
	.rate-bar {
		min-height: 76px;
	}
	.rate-bar {
		display: grid;
		grid-template-columns: auto 1fr auto;
		align-items: center;
		gap: 12px;
		padding: 6px 8px 6px 6px;
		border-radius: var(--radius-surface);
		background: var(--velvet);
		border: 1px solid var(--amber);
	}
	.rate-poster {
		width: 36px;
		height: 54px;
		object-fit: cover;
		border-radius: 4px;
	}
	.rate-body {
		display: grid;
		gap: 2px;
		min-width: 0;
	}
	.rate-body h2 {
		font: 650 14px/1.25 var(--font-ui);
		text-transform: none;
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
	}
	.rate-close {
		width: 44px;
		height: 44px;
		display: grid;
		place-items: center;
		border-radius: 50%;
		color: var(--mute);
	}
	.last {
		display: inline-flex;
		align-items: center;
		gap: 8px;
		min-height: 44px;
		color: var(--mute);
		font-size: 14px;
	}
	.last img {
		width: 24px;
		height: 36px;
		object-fit: cover;
		border-radius: 3px;
	}
	.last:hover {
		color: var(--screen);
	}
	.review {
		display: grid;
		gap: 12px;
		padding-top: 8px;
	}
	.review-head {
		display: flex;
		align-items: flex-end;
		justify-content: space-between;
		gap: 12px;
	}
	.review-head h1 {
		font-size: clamp(36px, 9vw, 56px);
		line-height: 0.9;
	}
	.muted {
		color: var(--mute);
		font-size: 14px;
	}
	.review-list {
		list-style: none;
		display: grid;
	}
	.controls {
		display: flex;
		justify-content: center;
		gap: 14px;
	}
	.round {
		display: grid;
		justify-items: center;
		gap: 6px;
		color: var(--mute);
		font-size: 12px;
		font-weight: 600;
		width: 72px;
	}
	.round :global(svg) {
		width: 56px;
		height: 56px;
		padding: 15px;
		border-radius: 50%;
		background: var(--velvet);
		border: 1px solid var(--velvet-line);
		color: var(--screen);
		transition:
			transform 0.15s var(--ease-out),
			background 0.2s;
	}
	.round:active :global(svg) {
		transform: scale(0.92);
	}
	.round-seen :global(svg) {
		background: var(--amber);
		border-color: var(--amber);
		color: var(--amber-ink);
	}
	.round-label {
		text-align: center;
		line-height: 1.2;
	}
	.round:disabled {
		opacity: 0.5;
	}
	.footer-actions {
		display: flex;
		justify-content: space-between;
		align-items: center;
	}
	.link {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		min-height: 44px;
		color: var(--mute);
		font-size: 14px;
	}
	.link:hover:not(:disabled) {
		color: var(--screen);
	}
	.link:disabled {
		opacity: 0.4;
	}
	@media (prefers-reduced-motion: reduce) {
		.top,
		.top.leaving {
			transition: none;
		}
	}
</style>

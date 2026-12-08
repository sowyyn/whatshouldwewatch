<script lang="ts">
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { deck, type SwipeAction } from '#lib/deck.svelte.ts';
	import { GENRES, imageUrl, type TitleSummary } from '#lib/tmdb.ts';
	import { auth, errorCode } from '#lib/auth.svelte.ts';
	import { t } from '#lib/i18n/index.svelte.ts';
	import type { MessageKey } from '#lib/i18n/de.ts';
	import Icon, { type IconName } from '#lib/components/Icon.svelte';
	import StarRating from '#lib/components/StarRating.svelte';

	const firstRun = new URLSearchParams(location.search).has('start');
	let intro = $state(firstRun);
	// Lieblingsgenres: beim ersten Mal in der Einführung, später über „Genres“
	let picking = $state(false);
	let genres = $state<string[]>([...(auth.user?.genres ?? [])]);

	function toggleGenre(key: string) {
		genres = genres.includes(key) ? genres.filter((g) => g !== key) : [...genres, key];
	}

	async function applyGenres() {
		picking = false;
		intro = false;
		try {
			await auth.updateProfile({ genres });
		} catch {
			/* Auswahl gilt trotzdem für diese Sitzung */
		}
		deck.setFavourites(genres);
		deck.reset();
		deck.start(genres).catch((err) => (error = errorCode(err)));
	}
	let error = $state<string | null>(null);

	// Bewertung direkt nach „Gesehen“
	let rateCard = $state<TitleSummary | null>(null);
	let rating = $state(0);

	// Ziehen
	let dx = $state(0);
	let dy = $state(0);
	let dragging = $state(false);
	let leaving = $state<SwipeAction | null>(null);
	let startX = 0;
	let startY = 0;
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
		if (!deck.current || leaving || rateCard) return;
		error = null;
		if (!reduceMotion) {
			leaving = action;
			const far = 600;
			dx = action === 'seen' ? far : action === 'skip' ? -far : dx;
			dy = action === 'watchlist' ? -far : action === 'not_interested' ? far : dy;
			await new Promise((r) => setTimeout(r, 220));
		}
		try {
			const card = await deck.swipe(action);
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
		if (leaving || rateCard) return;
		dragging = true;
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
		if (intro || picking || (e.target as HTMLElement)?.closest('input, select, textarea, [role="slider"]')) return;
		if (rateCard) {
			if (e.key === 'Escape') finishRating(0);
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
		} else if (e.key === 'Backspace' && deck.canUndo) {
			e.preventDefault();
			deck.undo();
		}
	}

	function errorText(code: string) {
		const key = `error.${code}` as MessageKey;
		return t(key) === key ? t('error.unknown') : t(key);
	}

	onMount(() => {
		deck.start(auth.user?.genres ?? []).catch((err) => (error = errorCode(err)));
	});
</script>

<svelte:window onkeydown={onKey} />

{#snippet genrePicker()}
	<div class="genre-block">
		<p class="genre-q">{t('swipe.genresQuestion')}</p>
		<div class="chips">
			{#each GENRES as g (g.key)}
				<button class="chip" aria-pressed={genres.includes(g.key)} onclick={() => toggleGenre(g.key)}>
					{#if genres.includes(g.key)}<Icon name="check" size={14} />{/if}{t(`genre.${g.key}` as MessageKey)}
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
	{:else}
		<header class="head">
			<h1 class="display">{t('swipe.title')}</h1>
			<span class="added" aria-live="polite">{t('swipe.added', { n: deck.added })}</span>
			<button class="genres-btn" onclick={() => (picking = true)}>{t('swipe.genresButton')}</button>
		</header>

		<div class="stage">
			{#each deck.upcoming.toReversed() as card, i (card.type + card.id)}
				<div class="card behind" style:--depth={deck.upcoming.length - i} aria-hidden="true">
					{#if card.poster}<img src={imageUrl(card.poster, 'w500')} alt="" />{/if}
				</div>
			{/each}

			{#if deck.current}
				{@const card = deck.current}
				<article
					class="card top"
					class:dragging
					class:leaving={leaving !== null}
					style:transform="translate({dx}px, {dy}px) rotate({dx / 18}deg)"
					onpointerdown={down}
					onpointermove={move}
					onpointerup={up}
					onpointercancel={up}
					aria-label={`${card.title}${card.year ? ` (${card.year})` : ''}`}
				>
					{#if card.poster}
						<img src={imageUrl(card.poster, 'w500')} alt="" draggable="false" />
					{/if}
					<div class="caption">
						<h2 class="display">{card.title}</h2>
						<p>{[card.year, card.type === 'tv' ? t('title.series') : t('title.movie')].filter(Boolean).join(' · ')}</p>
					</div>
					{#if intent}
						<span class="stamp stamp-{intent}">{t(labels[intent])}</span>
					{/if}
				</article>
			{:else if deck.loading}
				<p class="message" role="status">{t('search.loading')}</p>
			{:else if deck.exhausted}
				<p class="message">{t('swipe.exhausted')}</p>
			{/if}

			{#if rateCard}
				<div class="rate panel" role="dialog" aria-modal="false" aria-labelledby="rate-h">
					<h2 id="rate-h">{t('swipe.rateTitle', { title: rateCard.title })}</h2>
					<StarRating bind:value={rating} size={40} label={t('library.yourRating')} />
					<button class="btn btn-ghost" onclick={() => finishRating(0)}>{t('swipe.rateLater')}</button>
				</div>
			{/if}
		</div>

		{#if error}<p class="error-text" role="alert">{errorText(error)}</p>{/if}

		<div class="controls" aria-label={t('swipe.title')}>
			{#each actions as a (a.action)}
				<button
					class="round round-{a.action}"
					onclick={() => commit(a.action)}
					disabled={!deck.current || !!rateCard || leaving !== null}
					aria-keyshortcuts={a.hint === '→' ? 'ArrowRight' : a.hint === '←' ? 'ArrowLeft' : a.hint === '↑' ? 'ArrowUp' : 'ArrowDown'}
				>
					<Icon name={a.icon} size={26} />
					<span class="round-label">{t(a.label)}</span>
				</button>
			{/each}
		</div>

		<div class="footer-actions">
			<button class="link" onclick={() => deck.undo()} disabled={!deck.canUndo}>
				<Icon name="undo" size={18} />{t('swipe.undo')}
			</button>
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
		width: min(100%, calc((100dvh - 350px) / 1.5));
		min-width: 200px;
		justify-self: center;
	}
	.card {
		position: absolute;
		inset: 0;
		border-radius: 14px;
		overflow: hidden;
		background: var(--velvet);
		box-shadow:
			0 40px 60px -40px rgba(240, 166, 74, 0.5),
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
		background: linear-gradient(180deg, rgba(20, 10, 14, 0), rgba(20, 10, 14, 0.92) 55%);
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
		background: rgba(20, 10, 14, 0.7);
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
		text-align: center;
		padding: 24px;
		color: var(--mute);
		border-radius: 14px;
		border: 1px dashed var(--velvet-line);
	}
	.rate {
		position: absolute;
		inset: auto 0 0;
		z-index: 5;
		justify-items: center;
		text-align: center;
		box-shadow: 0 -20px 40px -10px rgba(0, 0, 0, 0.7);
	}
	.rate h2 {
		font: 650 16px/1.3 var(--font-ui);
		text-transform: none;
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

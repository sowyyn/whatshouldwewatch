<script lang="ts">
	import { imageUrl, titleHref, type MediaType } from '#lib/tmdb.ts';
	import { t, i18n } from '#lib/i18n/index.svelte.ts';
	import { library } from '#lib/library.svelte.ts';
	import StarRating from './StarRating.svelte';
	import Icon from './Icon.svelte';

	let {
		item,
		showRating = false,
		markSeen = true,
		sub,
		score = null,
		note,
		quickSeen = false
	}: {
		item: { id: number; type: MediaType; title: string; year: number | null; poster: string | null };
		/** eigene Bewertung unter dem Titel zeigen (Bibliothek) */
		showRating?: boolean;
		/** kleines „Gesehen“-Zeichen auf dem Poster */
		markSeen?: boolean;
		/** eigene Zeile statt „Jahr · Film“ */
		sub?: string;
		/** TMDB-Bewertung (0–10) als kleines Zeichen auf dem Poster */
		score?: number | null;
		/** kleine Zusatzzeile, z. B. gesehene Staffeln */
		note?: string;
		/** Knopf oben rechts, der „Gesehen“ an- und ausschaltet */
		quickSeen?: boolean;
	} = $props();

	const poster = $derived(imageUrl(item.poster, 'w342'));
	const kind = $derived(item.type === 'tv' ? t('title.series') : t('title.movie'));
	const entry = $derived(library.get(item.type, item.id));
	const seen = $derived(entry?.status === 'seen');
	// Gesehen-Knopf oben rechts: antippen schaltet um, bei Bewertung erst nachfragen
	let busy = $state(false);
	async function toggleSeen() {
		if (busy) return;
		const wasSeen = seen;
		if (wasSeen && entry?.rating && !confirm(t('library.unseeConfirm'))) return;
		busy = true;
		try {
			if (wasSeen) await library.remove(item.type, item.id);
			else await library.set({ id: item.id, type: item.type, title: item.title, poster: item.poster, year: item.year }, 'seen');
		} catch {
			// bleibt wie es war; der Knopf zeigt den gespeicherten Stand
		} finally {
			busy = false;
		}
	}

	const scoreText = $derived(score ? score.toLocaleString(i18n.locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 }) : '');
</script>

<div class="wrap">
<a class="card" href={titleHref(item)}>
	<div class="poster">
		{#if poster}
			<img src={poster} alt="" loading="lazy" decoding="async" />
		{:else}
			<span class="fallback">{item.title}</span>
		{/if}
		{#if scoreText}
			<span class="score" title={t('card.scoreTitle', { n: scoreText })}>
				<Icon name="star" size={11} /><span aria-hidden="true">{scoreText}</span>
				<span class="visually-hidden">{t('card.scoreTitle', { n: scoreText })}</span>
			</span>
		{/if}
		{#if markSeen && seen && !showRating && !quickSeen}
			<span class="seen-mark" title={t('library.seenBadge')}>
				<Icon name="check" size={14} /><span class="visually-hidden">{t('library.seenBadge')}</span>
			</span>
		{/if}
	</div>
	<span class="name">{item.title}</span>
	{#if showRating && entry?.status === 'seen'}
		{#if entry.rating}
			<span class="stars"><StarRating value={entry.rating} readonly size={14} /></span>
		{:else}
			<span class="sub pending">{t('library.ratingPending')}</span>
		{/if}
	{:else}
		<span class="sub">{sub ?? [item.year, kind].filter(Boolean).join(' · ')}</span>
	{/if}
	{#if note}<span class="sub">{note}</span>{/if}
</a>
{#if quickSeen}
	<button
		class="seen-btn"
		class:on={seen}
		aria-pressed={seen}
		disabled={busy}
		onclick={toggleSeen}
		aria-label={t(seen ? 'card.unmarkSeen' : 'card.markSeen', { title: item.title })}
		title={t(seen ? 'card.unmarkSeen' : 'card.markSeen', { title: item.title })}
	>
		<span class="seen-dot"><Icon name="check" size={15} /></span>
	</button>
{/if}
</div>

<style>
	.card {
		display: grid;
		gap: 2px;
		min-width: 0;
		align-content: start;
	}
	.poster {
		position: relative;
		aspect-ratio: 2 / 3;
		border-radius: var(--radius-poster);
		overflow: hidden;
		background: var(--velvet);
		box-shadow: 0 10px 20px -12px rgba(0, 0, 0, 0.8);
		transition: transform 0.3s var(--ease-out);
		margin-bottom: 6px;
	}
	.card:hover .poster {
		transform: translateY(-3px);
	}
	img {
		width: 100%;
		height: 100%;
		object-fit: cover;
		display: block;
	}
	.fallback {
		position: absolute;
		inset: auto 10px 10px;
		font: 800 19px/0.92 var(--font-display);
		text-transform: uppercase;
		color: var(--screen);
		overflow-wrap: anywhere;
	}
	/* unten links: oben steht auf vielen Postern der Titel */
	.score {
		position: absolute;
		bottom: 6px;
		left: 6px;
		display: inline-flex;
		align-items: center;
		gap: 3px;
		padding: 3px 7px 3px 6px;
		border-radius: var(--radius-pill);
		background: rgb(var(--ground-rgb) / 0.82);
		color: var(--screen);
		font-size: 12px;
		font-weight: 700;
		font-variant-numeric: tabular-nums;
		backdrop-filter: blur(4px);
	}
	.score :global(svg) {
		color: var(--amber);
		fill: var(--amber);
	}
	.wrap {
		position: relative;
		min-width: 0;
	}
	/* große Trefferfläche, kleiner sichtbarer Kreis */
	.seen-btn {
		position: absolute;
		top: 0;
		right: 0;
		width: 44px;
		height: 44px;
		display: grid;
		place-items: center;
		padding: 0;
		border: 0;
		background: none;
		cursor: pointer;
	}
	.seen-dot {
		width: 26px;
		height: 26px;
		border-radius: 50%;
		display: grid;
		place-items: center;
		background: rgb(var(--ground-rgb) / 0.6);
		border: 1.5px solid rgba(255, 255, 255, 0.75);
		color: rgba(255, 255, 255, 0.55);
		box-shadow: 0 2px 8px rgba(0, 0, 0, 0.5);
		transition:
			background 0.15s,
			transform 0.15s var(--ease-out);
	}
	.seen-btn:hover .seen-dot,
	.seen-btn:focus-visible .seen-dot {
		color: var(--screen);
		border-color: var(--screen);
	}
	.seen-btn.on .seen-dot {
		background: var(--amber);
		border-color: var(--amber);
		color: var(--amber-ink);
	}
	.seen-btn:active .seen-dot {
		transform: scale(0.88);
	}
	.seen-mark {
		position: absolute;
		top: 6px;
		right: 6px;
		width: 24px;
		height: 24px;
		border-radius: 50%;
		display: grid;
		place-items: center;
		background: var(--amber);
		color: var(--amber-ink);
		box-shadow: 0 2px 8px rgba(0, 0, 0, 0.5);
	}
	.name {
		font-size: 14px;
		font-weight: 600;
		line-height: 1.25;
		display: -webkit-box;
		/* drei Zeilen: bei Filmreihen muss der Teil („… 2“, „: Die zwei Türme“) sichtbar bleiben */
		-webkit-line-clamp: 3;
		line-clamp: 3;
		-webkit-box-orient: vertical;
		overflow: hidden;
	}
	.sub {
		font-size: 13px;
		color: var(--mute);
	}
	.pending {
		color: var(--amber);
		font-weight: 600;
	}
	.stars {
		line-height: 0;
		margin-top: 2px;
	}
</style>

<script lang="ts">
	// Eine schon gewischte Karte beim Durchgehen: Entscheidung ändern und (bei „gesehen“) bewerten
	import { untrack } from 'svelte';
	import { deck, type SwipeAction } from '#lib/deck.svelte.ts';
	import { library } from '#lib/library.svelte.ts';
	import { imageUrl, titleHref, type TitleSummary } from '#lib/tmdb.ts';
	import { t } from '#lib/i18n/index.svelte.ts';
	import type { MessageKey } from '#lib/i18n/de.ts';
	import Icon, { type IconName } from './Icon.svelte';
	import StarRating from './StarRating.svelte';

	let {
		card,
		action,
		onError
	}: { card: TitleSummary; action: SwipeAction; onError: (err: unknown) => void } = $props();

	const options: { action: SwipeAction; icon: IconName; label: MessageKey }[] = [
		{ action: 'seen', icon: 'check', label: 'swipe.seen' },
		{ action: 'watchlist', icon: 'bookmark', label: 'swipe.watchlist' },
		{ action: 'not_interested', icon: 'ban', label: 'swipe.notInterested' },
		{ action: 'skip', icon: 'skipForward', label: 'swipe.skip' }
	];

	let busy = $state(false);
	// Startwert einmalig (die Liste ist nach Karte geschlüsselt, card ändert sich nicht)
	let rating = $state(untrack(() => library.get(card.type, card.id)?.rating ?? 0));

	async function choose(next: SwipeAction) {
		if (busy || next === action) return;
		busy = true;
		try {
			await deck.change(card, next);
			if (next !== 'seen') rating = 0;
		} catch (err) {
			onError(err);
		} finally {
			busy = false;
		}
	}

	// Sterne speichern sich selbst
	$effect(() => {
		const value = rating;
		if (action !== 'seen' || !value || value === (library.get(card.type, card.id)?.rating ?? 0)) return;
		const timer = setTimeout(() => {
			library
				.set({ id: card.id, type: card.type, title: card.title, poster: card.poster, year: card.year }, 'seen', { rating: value })
				.catch(onError);
		}, 500);
		return () => clearTimeout(timer);
	});
</script>

<li class="row">
	<a class="poster" href={titleHref(card)}>
		{#if card.poster}<img src={imageUrl(card.poster, 'w185')} alt="" loading="lazy" />{/if}
	</a>
	<div class="body">
		<a class="title" href={titleHref(card)}>{card.title}{#if card.year}<span class="year"> · {card.year}</span>{/if}</a>
		<div class="choices" role="radiogroup" aria-label={card.title}>
			{#each options as o (o.action)}
				<button
					role="radio"
					aria-checked={action === o.action}
					aria-label={t(o.label)}
					title={t(o.label)}
					class="choice choice-{o.action}"
					disabled={busy}
					onclick={() => choose(o.action)}
				>
					<Icon name={o.icon} size={18} />
				</button>
			{/each}
			<span class="current">{t(options.find((o) => o.action === action)!.label)}</span>
		</div>
		{#if action === 'seen'}
			<StarRating bind:value={rating} size={26} label={t('rate.ratingFor', { title: card.title })} />
		{/if}
	</div>
</li>

<style>
	.row {
		display: grid;
		grid-template-columns: 56px 1fr;
		gap: 12px;
		padding: 10px 0;
		border-top: 1px solid var(--velvet-line);
	}
	.row:first-child {
		border-top: 0;
	}
	.poster {
		aspect-ratio: 2 / 3;
		border-radius: var(--radius-poster);
		overflow: hidden;
		background: var(--velvet);
		align-self: start;
	}
	.poster img {
		width: 100%;
		height: 100%;
		object-fit: cover;
	}
	.body {
		display: grid;
		gap: 8px;
		min-width: 0;
	}
	.title {
		font-weight: 650;
	}
	.year {
		color: var(--mute);
		font-weight: 500;
	}
	.choices {
		display: flex;
		align-items: center;
		gap: 6px;
	}
	.choice {
		width: 40px;
		height: 40px;
		border-radius: 50%;
		display: grid;
		place-items: center;
		background: var(--velvet);
		border: 1px solid var(--velvet-line);
		color: var(--mute);
	}
	.choice[aria-checked='true'] {
		background: var(--amber);
		border-color: var(--amber);
		color: var(--amber-ink);
	}
	.current {
		margin-left: 4px;
		color: var(--mute);
		font-size: 13px;
	}
</style>

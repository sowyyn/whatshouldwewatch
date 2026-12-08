<script lang="ts">
	import { imageUrl, titleHref, type TitleSummary } from '#lib/tmdb.ts';
	import { t } from '#lib/i18n/index.svelte.ts';

	let { item }: { item: TitleSummary } = $props();

	const poster = $derived(imageUrl(item.poster, 'w342'));
	const kind = $derived(item.type === 'tv' ? t('title.series') : t('title.movie'));
</script>

<a class="card" href={titleHref(item)}>
	<div class="poster">
		{#if poster}
			<img src={poster} alt="" loading="lazy" decoding="async" />
		{:else}
			<span class="fallback">{item.title}</span>
		{/if}
	</div>
	<span class="name">{item.title}</span>
	<span class="sub">{[item.year, kind].filter(Boolean).join(' · ')}</span>
</a>

<style>
	.card {
		display: grid;
		gap: 2px;
		min-width: 0;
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
	.name {
		font-size: 14px;
		font-weight: 600;
		line-height: 1.25;
		display: -webkit-box;
		-webkit-line-clamp: 2;
		line-clamp: 2;
		-webkit-box-orient: vertical;
		overflow: hidden;
	}
	.sub {
		font-size: 13px;
		color: var(--mute);
	}
</style>

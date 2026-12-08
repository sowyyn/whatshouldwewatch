<script lang="ts">
	// Top 10 einer Person als Regal mit großen Platzziffern (nur Anzeige)
	import { imageUrl, titleHref } from '#lib/tmdb.ts';
	import type { TopList } from '#lib/top10.ts';

	let { list, label }: { list: TopList; label: string } = $props();
</script>

<ol class="shelf" aria-label={label}>
	{#each list as item, i (item.type + item.id)}
		<li>
			<a href={titleHref(item)} title={item.title}>
				<span class="rank" aria-hidden="true">{i + 1}</span>
				<span class="poster">
					{#if item.poster}<img src={imageUrl(item.poster, 'w185')} alt="" loading="lazy" />{/if}
				</span>
				<span class="visually-hidden">{i + 1}. {item.title}</span>
			</a>
		</li>
	{/each}
</ol>

<style>
	.shelf {
		list-style: none;
		display: flex;
		gap: 4px;
		overflow-x: auto;
		scrollbar-width: none;
		margin: 0 calc(-1 * var(--gutter));
		padding: 4px var(--gutter) 8px;
	}
	li {
		flex: none;
	}
	a {
		display: flex;
		align-items: flex-end;
	}
	.rank {
		font: 800 72px/0.8 var(--font-display);
		color: transparent;
		-webkit-text-stroke: 2px var(--amber);
		margin-right: -12px;
		z-index: 1;
		font-variant-numeric: tabular-nums;
	}
	.poster {
		width: 84px;
		aspect-ratio: 2 / 3;
		border-radius: var(--radius-poster);
		overflow: hidden;
		background: var(--velvet);
		box-shadow: 0 10px 20px -12px rgba(0, 0, 0, 0.8);
	}
	.poster img {
		width: 100%;
		height: 100%;
		object-fit: cover;
	}
</style>

<script lang="ts">
	import { imageUrl, personHref, type PersonSummary } from '#lib/tmdb.ts';
	import { t } from '#lib/i18n/index.svelte.ts';

	let { person }: { person: PersonSummary } = $props();

	const photo = $derived(imageUrl(person.profile, 'w342'));
	const initials = $derived(
		person.title
			.split(/\s+/)
			.map((p) => p[0])
			.slice(0, 2)
			.join('')
	);
</script>

<a class="card" href={personHref(person.id)}>
	<div class="face">
		{#if photo}
			<img src={photo} alt="" loading="lazy" decoding="async" />
		{:else}
			<span>{initials}</span>
		{/if}
	</div>
	<span class="name">{person.title}</span>
	<span class="sub">{t('person.badge')}{person.knownFor.length ? ` · ${person.knownFor[0]}` : ''}</span>
</a>

<style>
	.card {
		display: grid;
		gap: 2px;
		min-width: 0;
		align-content: start;
	}
	.face {
		position: relative;
		aspect-ratio: 2 / 3;
		border-radius: var(--radius-poster);
		overflow: hidden;
		background: var(--velvet);
		margin-bottom: 6px;
		display: grid;
		place-items: center;
		color: var(--mute);
		font-weight: 700;
		box-shadow:
			inset 0 0 0 1.5px var(--velvet-line),
			0 10px 20px -12px rgba(0, 0, 0, 0.8);
		transition: transform 0.3s var(--ease-out);
	}
	.card:hover .face {
		transform: translateY(-3px);
	}
	img {
		width: 100%;
		height: 100%;
		object-fit: cover;
		filter: grayscale(0.35);
	}
	.name {
		font-size: 14px;
		font-weight: 600;
		line-height: 1.25;
	}
	.sub {
		font-size: 13px;
		color: var(--mute);
		display: -webkit-box;
		-webkit-line-clamp: 2;
		line-clamp: 2;
		-webkit-box-orient: vertical;
		overflow: hidden;
	}
</style>

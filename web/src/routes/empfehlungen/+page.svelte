<script lang="ts">
	import { onMount } from 'svelte';
	import { becauseText, getRecommendations, type RecommendationList } from '#lib/tmdb.ts';
	import { errorCode } from '#lib/auth.svelte.ts';
	import { t, i18n } from '#lib/i18n/index.svelte.ts';
	import type { MessageKey } from '#lib/i18n/de.ts';
	import PosterCard from '#lib/components/PosterCard.svelte';
	import TmdbCredit from '#lib/components/TmdbCredit.svelte';
	import Icon from '#lib/components/Icon.svelte';

	let recs = $state<RecommendationList | null>(null);
	let error = $state<string | null>(null);

	function load() {
		error = null;
		getRecommendations()
			.then((r) => (recs = r))
			.catch((err) => (error = errorCode(err)));
	}

	// neu laden, wenn die Sprache wechselt
	let lastLocale = i18n.locale;
	$effect(() => {
		if (i18n.locale !== lastLocale) {
			lastLocale = i18n.locale;
			load();
		}
	});

	onMount(load);

	function errorText(code: string) {
		const key = `error.${code}` as MessageKey;
		return t(key) === key ? t('error.unknown') : t(key);
	}
</script>

<div class="page">
	<h1 class="display">{t('rec.title')}</h1>

	{#if error}
		<p class="error-text" role="alert">{errorText(error)}</p>
	{:else if !recs}
		<p class="message" role="status">{t('search.loading')}</p>
	{:else if recs.basedOn === 0}
		<div class="empty">
			<p class="message">{t('rec.needMore')}</p>
			<a class="btn btn-primary" href="/nachtragen"><Icon name="cards" size={20} />{t('swipe.more')}</a>
		</div>
	{:else}
		<p class="message">{t('rec.lead', { n: recs.basedOn })}</p>
		{#if recs.results.length === 0}
			<p class="message">{t('rec.empty')}</p>
		{:else}
			<ul class="grid">
				{#each recs.results as r (r.type + r.id)}
					<li><PosterCard item={r} sub={becauseText(r.because, t)} /></li>
				{/each}
			</ul>
		{/if}
		{#if recs.needMore}
			<a class="btn btn-ghost more" href="/nachtragen"><Icon name="cards" size={20} />{t('swipe.more')}</a>
		{/if}
	{/if}
</div>
{#if recs?.results.length}<TmdbCredit />{/if}

<style>
	.page {
		padding: 8px var(--gutter) 0;
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 18px;
	}
	h1 {
		font-size: clamp(40px, 11vw, 80px);
		line-height: 0.9;
		text-wrap: balance;
	}
	.message {
		color: var(--mute);
		max-width: 60ch;
	}
	.empty {
		display: grid;
		gap: 14px;
		justify-items: start;
	}
	.grid {
		list-style: none;
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(96px, 1fr));
		gap: 18px 10px;
	}
	.more {
		justify-self: start;
	}
	@media (min-width: 900px) {
		.grid {
			grid-template-columns: repeat(auto-fill, minmax(168px, 1fr));
			gap: 26px 18px;
		}
	}
</style>

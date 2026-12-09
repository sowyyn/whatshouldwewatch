<script lang="ts">
	import { onMount } from 'svelte';
	import { becauseText, getRecommendations, type RecommendationList } from '#lib/tmdb.ts';
	import { errorCode } from '#lib/auth.svelte.ts';
	import { t, i18n, errorText } from '#lib/i18n/index.svelte.ts';
	import PosterCard from '#lib/components/PosterCard.svelte';
	import TmdbCredit from '#lib/components/TmdbCredit.svelte';
	import Icon from '#lib/components/Icon.svelte';

	let recs = $state<RecommendationList | null>(null);
	let error = $state<string | null>(null);
	const ONLY_KEY = 'wsww.recsOnlyMine';
	let onlyMine = $state(localStorage.getItem(ONLY_KEY) === '1');
	// Trash-Abend: bewusst schwache, aber bekannte Titel (gilt nur für diesen Besuch)
	let trash = $state(new URLSearchParams(location.search).has('trash'));

	function load() {
		error = null;
		recs = null;
		getRecommendations(onlyMine, trash)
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

	function toggleTrash() {
		trash = !trash;
		history.replaceState(history.state, '', trash ? '/empfehlungen?trash' : '/empfehlungen');
		load();
	}

	function toggleMine() {
		onlyMine = !onlyMine;
		localStorage.setItem(ONLY_KEY, onlyMine ? '1' : '0');
		load();
	}

</script>

<div class="page">
	<h1 class="display">{trash ? t('rec.trashTitle') : t('rec.title')}</h1>
	<div class="toggles">
		<button class="chip" aria-pressed={onlyMine} onclick={toggleMine}>
			{#if onlyMine}<Icon name="check" size={16} />{/if}{t('rec.onlyMine')}
		</button>
		<button class="chip" aria-pressed={trash} onclick={toggleTrash}>
			{#if trash}<Icon name="check" size={16} />{/if}{t('rec.trash')}
		</button>
	</div>
	{#if trash}<p class="message">{t('rec.trashLead')}</p>{/if}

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
		{#if recs.noServices}
			<div class="empty">
				<p class="message">{t('rec.noServices')}</p>
				<a class="btn btn-primary" href="/profil">{t('rec.chooseServices')}</a>
			</div>
		{:else if recs.results.length === 0}
			<p class="message">{onlyMine ? t('rec.emptyMine') : t('rec.empty')}</p>
		{:else}
			<ul class="grid">
				{#each recs.results as r (r.type + r.id)}
					<li><PosterCard item={r} sub={becauseText(r.because, t) || undefined} score={r.rating} quickSeen /></li>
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
	.toggles {
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
	}
	.more {
		justify-self: start;
	}
	.chip {
		justify-self: start;
		display: inline-flex;
		align-items: center;
		gap: 6px;
		height: 40px;
		padding: 0 16px;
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
	@media (min-width: 900px) {
		.grid {
			grid-template-columns: repeat(auto-fill, minmax(168px, 1fr));
			gap: 26px 18px;
		}
	}
</style>

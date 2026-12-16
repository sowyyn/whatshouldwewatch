<script lang="ts">
	import { page } from '$app/state';
	import { getPerson, imageUrl, titleHref, type PersonDetail } from '#lib/tmdb.ts';
	import { errorCode } from '#lib/auth.svelte.ts';
	import { t, i18n, errorText } from '#lib/i18n/index.svelte.ts';
	import type { MessageKey } from '#lib/i18n/de.ts';
	import PosterCard from '#lib/components/PosterCard.svelte';
	import TmdbCredit from '#lib/components/TmdbCredit.svelte';
	import Icon from '#lib/components/Icon.svelte';
	import { library } from '#lib/library.svelte.ts';

	let person = $state<PersonDetail | null>(null);
	let error = $state<string | null>(null);
	let bioOpen = $state(false);
	let filter = $state<'all' | 'movie' | 'tv'>('all');
	let showAll = $state(false);

	// Zurück-Taste: Reiter und Filter so wiederherstellen, wie man sie verlassen hat
	export const snapshot = {
		capture: () => ({ filter, showAll, bioOpen }),
		restore: (v: { filter: typeof filter; showAll: typeof showAll; bioOpen: typeof bioOpen }) => {
			filter = v.filter;
			showAll = v.showAll;
			bioOpen = v.bioOpen;
		}
	};

	const id = $derived(Number(page.params.id));

	$effect(() => {
		const currentId = id;
		void i18n.locale;
		person = null;
		error = null;
		bioOpen = false;
		showAll = false;
		getPerson(currentId)
			.then((res) => (person = res))
			.catch((err) => (error = errorCode(err)));
	});

	const dateFormat = $derived(new Intl.DateTimeFormat(i18n.locale, { day: 'numeric', month: 'long', year: 'numeric' }));

	function formatDate(iso: string | null) {
		return iso ? dateFormat.format(new Date(iso)) : null;
	}

	const age = $derived.by(() => {
		if (!person?.birthday) return null;
		const end = person.deathday ? new Date(person.deathday) : new Date();
		const born = new Date(person.birthday);
		let years = end.getFullYear() - born.getFullYear();
		if (end < new Date(end.getFullYear(), born.getMonth(), born.getDate())) years--;
		return years;
	});

	const departmentKey = $derived(
		(
			{
				Acting: 'person.acting',
				Directing: 'person.directing',
				Writing: 'person.writing',
				Production: 'person.production'
			} as Record<string, MessageKey>
		)[person?.department ?? ''] ?? null
	);

	const filtered = $derived(person ? person.credits.filter((c) => filter === 'all' || c.type === filter) : []);
	const visible = $derived(showAll ? filtered : filtered.slice(0, 30));

</script>

<svelte:head>
	{#if person}<title>{person.name} · What Should We Watch?</title>{/if}
</svelte:head>

{#if error}
	<section class="page"><p class="error-text" role="alert">{errorText(error)}</p></section>
{:else if !person}
	<section class="page" aria-busy="true"><div class="hero-skeleton"></div></section>
{:else}
	<article class="page">
		<header class="hero">
			<div class="face">
				{#if person.profile}
					<img src={imageUrl(person.profile, 'w342')} alt={t('person.photoAlt', { name: person.name })} />
				{/if}
			</div>
			<div class="intro">
				<h1 class="display">{person.name}</h1>
				<ul class="facts">
					{#if departmentKey}<li>{t(departmentKey)}</li>{/if}
					{#if person.birthday}
						<li>
							{person.deathday
								? t('person.lived', { born: formatDate(person.birthday) ?? '', died: formatDate(person.deathday) ?? '', age: age ?? '' })
								: t('person.born', { date: formatDate(person.birthday) ?? '', age: age ?? '' })}
						</li>
					{/if}
					{#if person.placeOfBirth}<li>{person.placeOfBirth}</li>{/if}
				</ul>
			</div>
		</header>

		{#if person.biography}
			<section class="bio">
				<p class:clamped={!bioOpen} lang={person.biographyLang ?? i18n.locale}>{person.biography}</p>
				{#if person.biography.length > 320}
					<button class="more" onclick={() => (bioOpen = !bioOpen)} aria-expanded={bioOpen}>
						{bioOpen ? t('person.less') : t('person.more')}
					</button>
				{/if}
			</section>
		{/if}

		{#if person.knownFor.length}
			<section aria-labelledby="known-h">
				<h2 id="known-h" class="display">{t('person.knownFor')}</h2>
				<ul class="shelf">
					{#each person.knownFor as item (item.type + item.id)}
						<li><PosterCard {item} quickSeen /></li>
					{/each}
				</ul>
			</section>
		{/if}

		{#if person.credits.length}
			<section aria-labelledby="credits-h">
				<div class="credits-head">
					<h2 id="credits-h" class="display">{t('person.credits')}</h2>
					<div class="segmented" role="radiogroup" aria-labelledby="credits-h">
						{#each [['all', 'person.filterAll'], ['movie', 'person.filterMovies'], ['tv', 'person.filterSeries']] as [value, label] (value)}
							<button
								role="radio"
								aria-checked={filter === value}
								onclick={() => ((filter = value as typeof filter), (showAll = false))}>{t(label as MessageKey)}</button
							>
						{/each}
					</div>
				</div>
				<ol class="credits">
					{#each visible as credit (credit.type + credit.id)}
						<li>
							<span class="year">{credit.year ?? '–'}</span>
							<a href={titleHref(credit)}>
								<span class="credit-title">
									{credit.title}
									{#if library.get(credit.type, credit.id)?.status === 'seen'}
										{@const mine = library.get(credit.type, credit.id)}
										<span class="seen-tag">
											<Icon name="check" size={14} />{mine?.rating ? t('rating.aria', { n: mine.rating }) : t('library.seenBadge')}
										</span>
									{/if}
								</span>
								<span class="credit-sub">
									{[
										credit.type === 'tv' ? t('title.series') : t('title.movie'),
										credit.roles.filter(Boolean).join(', '),
										credit.type === 'tv' && credit.episodes ? t('person.episodes', { n: credit.episodes }) : ''
									]
										.filter(Boolean)
										.join(' · ')}
								</span>
							</a>
						</li>
					{/each}
				</ol>
				{#if filtered.length > visible.length}
					<button class="btn btn-ghost" onclick={() => (showAll = true)}>
						{t('person.showAll', { n: filtered.length })}
					</button>
				{/if}
			</section>
		{/if}
	</article>
	<TmdbCredit />
{/if}

<style>
	.page {
		padding: 8px var(--gutter) 0;
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: var(--section);
	}
	.intro {
		min-width: 0;
	}
	.hero-skeleton {
		height: 220px;
		border-radius: var(--radius-surface);
		background: var(--velvet);
	}
	.hero {
		display: grid;
		grid-template-columns: 112px 1fr;
		gap: 18px;
		align-items: end;
	}
	.face {
		aspect-ratio: 2 / 3;
		border-radius: var(--radius-poster);
		overflow: hidden;
		background: var(--velvet);
		box-shadow:
			0 30px 50px -30px rgb(var(--amber-rgb) / 0.45),
			0 10px 20px -12px rgba(0, 0, 0, 0.8);
	}
	.face img {
		width: 100%;
		height: 100%;
		object-fit: cover;
	}
	h1 {
		font-size: clamp(40px, 11vw, 88px);
		line-height: 0.9;
		text-wrap: balance;
		overflow-wrap: anywhere;
	}
	.facts {
		list-style: none;
		margin-top: 10px;
		display: grid;
		gap: 2px;
		color: var(--mute);
		font-size: 14px;
	}
	.bio p {
		max-width: 65ch;
		white-space: pre-line;
	}
	.bio .clamped {
		display: -webkit-box;
		-webkit-line-clamp: 5;
		line-clamp: 5;
		-webkit-box-orient: vertical;
		overflow: hidden;
	}
	.more {
		margin-top: 6px;
		color: var(--amber);
		font-weight: 600;
		min-height: 44px;
	}
	h2 {
		font-size: 26px;
		line-height: 1;
		margin-bottom: 12px;
	}
	.shelf {
		list-style: none;
		display: flex;
		gap: var(--shelf-gap);
		overflow-x: auto;
		scroll-snap-type: x mandatory;
		margin: 0 calc(var(--gutter) * -1);
		padding: 0 var(--gutter) 6px;
		scroll-padding: 0 var(--gutter);
		scrollbar-width: none;
	}
	.shelf li {
		flex: none;
		width: 118px;
		scroll-snap-align: start;
	}
	.credits-head {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 10px 16px;
		margin-bottom: 12px;
	}
	.credits-head h2 {
		margin: 0;
	}
	.segmented {
		display: inline-flex;
		padding: 4px;
		gap: 4px;
		border-radius: var(--radius-pill);
		background: var(--velvet);
		border: 1px solid var(--velvet-line);
	}
	.segmented button {
		height: 36px;
		padding: 0 14px;
		border-radius: 18px;
		font-weight: 600;
		font-size: 14px;
		color: var(--mute);
	}
	.segmented button[aria-checked='true'] {
		background: var(--amber);
		color: var(--amber-ink);
	}
	.credits {
		list-style: none;
		display: grid;
		margin-bottom: 14px;
	}
	.credits li {
		display: grid;
		grid-template-columns: 52px 1fr;
		gap: 12px;
		padding: 10px 0;
		border-top: 1px solid var(--velvet);
	}
	.year {
		color: var(--faint);
		font-variant-numeric: tabular-nums;
		font-size: 14px;
		padding-top: 1px;
	}
	.credits a {
		display: grid;
		gap: 2px;
		min-width: 0;
	}
	.credit-title {
		font-weight: 600;
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 4px 8px;
	}
	.seen-tag {
		display: inline-flex;
		align-items: center;
		gap: 3px;
		padding: 1px 8px 1px 6px;
		border-radius: 10px;
		background: var(--amber);
		color: var(--amber-ink);
		font-size: 12px;
		font-weight: 700;
	}
	.credits a:hover .credit-title {
		color: var(--amber);
	}
	.credit-sub {
		color: var(--mute);
		font-size: 13px;
	}
	@media (min-width: 900px) {
		.hero {
			grid-template-columns: 200px 1fr;
			gap: 32px;
		}
		.shelf li {
			width: 168px;
		}
		.credits {
			max-width: 820px;
		}
	}
</style>

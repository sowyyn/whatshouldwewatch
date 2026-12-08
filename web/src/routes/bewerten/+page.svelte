<script lang="ts">
	// Offene Bewertungen (Spec 3.8): gesehen, aber noch nicht bewertet. Sterne speichern sich selbst.
	import { library, type LibraryEntry } from '#lib/library.svelte.ts';
	import { imageUrl, titleHref } from '#lib/tmdb.ts';
	import { errorCode } from '#lib/auth.svelte.ts';
	import { t } from '#lib/i18n/index.svelte.ts';
	import type { MessageKey } from '#lib/i18n/de.ts';
	import StarRating from '#lib/components/StarRating.svelte';
	import Icon from '#lib/components/Icon.svelte';

	// Liste beim Öffnen festhalten, damit bewertete Titel nicht sofort verschwinden
	let list = $state<LibraryEntry[]>([]);
	let initialized = false;
	$effect(() => {
		if (!initialized && library.loaded) {
			initialized = true;
			list = library.pending;
			values = Object.fromEntries(list.map((e) => [e.id, 0]));
		}
	});
	let values = $state<Record<string, number>>({});
	let saved = $state<Record<string, boolean>>({});
	let error = $state<string | null>(null);
	const timers: Record<string, ReturnType<typeof setTimeout>> = {};

	function onRate(e: LibraryEntry, value: number) {
		clearTimeout(timers[e.id]);
		timers[e.id] = setTimeout(async () => {
			try {
				await library.set(
					{ id: e.tmdb_id, type: e.media_type, title: e.title, poster: e.poster || null, year: e.year || null },
					'seen',
					{ rating: value }
				);
				saved = { ...saved, [e.id]: true };
			} catch (err) {
				error = errorCode(err);
			}
		}, 500);
	}

	$effect(() => {
		for (const e of list) {
			const v = values[e.id];
			if (v && !saved[e.id]) onRate(e, v);
		}
	});

	const openCount = $derived(list.filter((e) => !saved[e.id]).length);

	function errorText(code: string) {
		const k = `error.${code}` as MessageKey;
		return t(k) === k ? t('error.unknown') : t(k);
	}
</script>

<div class="page">
	<h1 class="display">{t('rate.title')}</h1>
	{#if !library.loaded}
		<p class="muted" role="status">{t('search.loading')}</p>
	{:else if list.length === 0}
		<p class="muted">{t('rate.none')}</p>
		<a class="btn btn-ghost" href="/">{t('placeholder.back')}</a>
	{:else}
		<p class="muted" aria-live="polite">{openCount ? t('rate.open', { n: openCount }) : t('rate.allDone')}</p>
		<ul class="list">
			{#each list as e (e.id)}
				<li class:done={saved[e.id]}>
					<a class="poster" href={titleHref({ type: e.media_type, id: e.tmdb_id })}>
						{#if e.poster}<img src={imageUrl(e.poster, 'w185')} alt="" loading="lazy" />{/if}
					</a>
					<div class="body">
						<a class="title" href={titleHref({ type: e.media_type, id: e.tmdb_id })}>{e.title}</a>
						<StarRating bind:value={values[e.id]} size={30} label={t('rate.ratingFor', { title: e.title })} />
						{#if saved[e.id]}<span class="ok"><Icon name="check" size={14} />{t('profile.saved')}</span>{/if}
					</div>
				</li>
			{/each}
		</ul>
	{/if}
	{#if error}<p class="error-text" role="alert">{errorText(error)}</p>{/if}
</div>

<style>
	.page {
		padding: 8px var(--gutter) 0;
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 14px;
		max-width: 640px;
	}
	h1 {
		font-size: clamp(40px, 11vw, 72px);
		line-height: 0.9;
	}
	.muted {
		color: var(--mute);
	}
	.list {
		list-style: none;
		display: grid;
		gap: 10px;
	}
	.list li {
		display: grid;
		grid-template-columns: 60px 1fr;
		gap: 14px;
		padding: 10px;
		border-radius: var(--radius-surface);
		background: var(--velvet);
		border: 1px solid var(--velvet-line);
	}
	.list li.done {
		border-color: var(--amber);
	}
	.poster {
		aspect-ratio: 2 / 3;
		border-radius: var(--radius-poster);
		overflow: hidden;
		background: var(--ground);
	}
	.poster img {
		width: 100%;
		height: 100%;
		object-fit: cover;
	}
	.body {
		display: grid;
		gap: 6px;
		align-content: center;
		min-width: 0;
	}
	.title {
		font-weight: 650;
	}
	.ok {
		display: inline-flex;
		align-items: center;
		gap: 4px;
		color: var(--amber);
		font-size: 13px;
		font-weight: 600;
	}
</style>

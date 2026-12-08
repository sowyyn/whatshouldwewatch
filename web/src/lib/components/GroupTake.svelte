<script lang="ts">
	// Spec 3.2: Wer aus meinen Gruppen kennt den Titel? Gesehen mit Bewertung, sonst Watchlist.
	// Die Datenbankregeln liefern nur Einträge von Leuten, mit denen man eine Gruppe teilt.
	import { pb } from '#lib/pocketbase.ts';
	import { auth } from '#lib/auth.svelte.ts';
	import type { LibraryEntry } from '#lib/library.svelte.ts';
	import { seasonsText } from '#lib/library.svelte.ts';
	import type { MediaType } from '#lib/tmdb.ts';
	import { t } from '#lib/i18n/index.svelte.ts';
	import Avatar from './Avatar.svelte';
	import StarRating from './StarRating.svelte';

	let { type, id }: { type: MediaType; id: number } = $props();

	type Row = LibraryEntry & { expand?: { user?: { id: string; name: string } } };
	let rows = $state<Row[]>([]);

	$effect(() => {
		const me = auth.user?.id;
		if (!me) return;
		let active = true;
		pb.collection('library')
			.getFullList<Row>({
				filter: pb.filter("media_type = {:type} && tmdb_id = {:id} && user != {:me} && status != 'not_interested'", { type, id, me }),
				expand: 'user',
				requestKey: null
			})
			.then((list) => {
				if (active) rows = list.filter((r) => r.expand?.user);
			})
			.catch(() => (rows = []));
		return () => (active = false);
	});

	const seen = $derived(rows.filter((r) => r.status === 'seen').sort((a, b) => (b.rating || 0) - (a.rating || 0)));
	const watchlist = $derived(rows.filter((r) => r.status === 'watchlist'));
</script>

{#if rows.length}
	<section class="panel take" aria-labelledby="take-h">
		<h2 id="take-h">{t('take.title')}</h2>
		<ul>
			{#each seen as r (r.id)}
				<li>
					<a class="who" href="/mitglied/{r.user}">
						<Avatar name={r.expand!.user!.name} id={r.user} size={30} />
						<span>{r.expand!.user!.name}</span>
					</a>
					<span class="what">
						{#if r.rating}
							<StarRating value={r.rating} readonly size={14} label={t('rating.aria', { n: r.rating })} />
						{:else}
							<span class="muted">{t('take.seenUnrated')}</span>
						{/if}
						{#if type === 'tv' && r.seasons?.length}<span class="muted">{seasonsText(r.seasons, t)}</span>{/if}
					</span>
				</li>
			{/each}
			{#each watchlist as r (r.id)}
				<li>
					<a class="who" href="/mitglied/{r.user}">
						<Avatar name={r.expand!.user!.name} id={r.user} size={30} />
						<span>{r.expand!.user!.name}</span>
					</a>
					<span class="what muted">{t('take.onWatchlist')}</span>
				</li>
			{/each}
		</ul>
	</section>
{/if}

<style>
	.take {
		width: 100%;
	}
	h2 {
		font: 800 22px/1 var(--font-display);
		text-transform: uppercase;
	}
	ul {
		list-style: none;
		display: grid;
		gap: 8px;
		width: 100%;
	}
	li {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 10px;
	}
	.who {
		display: inline-flex;
		align-items: center;
		gap: 10px;
		font-weight: 650;
		min-width: 0;
	}
	.what {
		display: inline-flex;
		align-items: center;
		gap: 8px;
		font-size: 13px;
	}
	.muted {
		color: var(--mute);
	}
</style>

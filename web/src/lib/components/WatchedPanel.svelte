<script lang="ts">
	// „Haben wir geschaut“ beim Gewinner (Issue #11): Anwesende abhaken, danach direkt bewerten
	import { markWatched, type PollState } from '#lib/polls.ts';
	import { library } from '#lib/library.svelte.ts';
	import { auth, errorCode } from '#lib/auth.svelte.ts';
	import { t, i18n, errorText } from '#lib/i18n/index.svelte.ts';
	import Avatar from './Avatar.svelte';
	import Icon from './Icon.svelte';
	import StarRating from './StarRating.svelte';

	let { poll, onUpdate }: { poll: PollState; onUpdate: (p: PollState) => void } = $props();

	const winner = $derived(poll.options.find((o) => o.id === poll.winner));
	let present = $state<string[]>([]);
	let editing = $state(false);
	let busy = $state(false);
	let error = $state<string | null>(null);

	// Vorauswahl: alle (bzw. die schon eingetragenen). Nicht während des Abhakens überschreiben,
	// nur wenn sich die gespeicherte Anwesenheit ändert (Echtzeit-Updates laden die Abstimmung neu).
	const savedPresent = $derived(
		(poll.watched ? poll.watched.attendees.map((a) => a.id) : poll.members.map((m) => m.id)).join(',')
	);
	$effect(() => {
		present = savedPresent ? savedPresent.split(',') : [];
	});

	const iWasThere = $derived(!!poll.watched?.attendees.some((a) => a.id === auth.user?.id));
	const mine = $derived(winner ? library.get(winner.type, winner.tmdbId) : undefined);
	let rating = $state(0);
	$effect(() => {
		if (mine?.rating) rating = mine.rating;
	});
	// Sterne speichern sich selbst
	$effect(() => {
		const value = rating;
		if (!winner || !value || value === (mine?.rating || 0) || !iWasThere) return;
		const timer = setTimeout(() => {
			library
				.set({ id: winner.tmdbId, type: winner.type, title: winner.title, poster: winner.poster, year: winner.year }, 'seen', { rating: value })
				.catch((err) => (error = errorCode(err)));
		}, 500);
		return () => clearTimeout(timer);
	});

	function toggle(id: string) {
		present = present.includes(id) ? present.filter((x) => x !== id) : [...present, id];
	}

	async function save() {
		busy = true;
		error = null;
		try {
			const updated = await markWatched(poll.id, present);
			await library.refresh();
			editing = false;
			onUpdate(updated);
		} catch (err) {
			error = errorCode(err);
		} finally {
			busy = false;
		}
	}

	const dateText = $derived(
		poll.watched ? new Intl.DateTimeFormat(i18n.locale, { day: 'numeric', month: 'long' }).format(new Date(poll.watched.on.replace(' ', 'T'))) : ''
	);

</script>

{#if winner}
	<section class="panel watched" aria-labelledby="watched-h">
		{#if poll.watched && !editing}
			<h2 id="watched-h"><Icon name="check" size={20} />{t('watched.doneTitle', { date: dateText })}</h2>
			<p class="with">
				<span class="faces">{#each poll.watched.attendees as a (a.id)}<Avatar name={a.name} id={a.id} size={26} />{/each}</span>
				{poll.watched.attendees.map((a) => (a.id === auth.user?.id ? t('groups.you') : a.name)).join(', ')}
			</p>
			{#if iWasThere}
				<div class="rate">
					<span class="rate-label">{mine?.rating ? t('library.yourRating') : t('watched.howWasIt', { title: winner.title })}</span>
					<StarRating bind:value={rating} label={t('library.yourRating')} />
					<span class="muted" aria-live="polite">{rating ? t('rating.aria', { n: rating }) : t('library.ratingPending')}</span>
				</div>
			{/if}
			<button class="link" onclick={() => (editing = true)}>{t('watched.edit')}</button>
		{:else}
			<h2 id="watched-h">{t('watched.question')}</h2>
			<p class="muted">{t('watched.lead')}</p>
			<ul class="people">
				{#each poll.members as m (m.id)}
					<li>
						<button class="person" class:on={present.includes(m.id)} aria-pressed={present.includes(m.id)} onclick={() => toggle(m.id)}>
							<Avatar name={m.name} id={m.id} size={28} />
							<span>{m.id === auth.user?.id ? t('groups.you') : m.name}</span>
							<span class="box">{#if present.includes(m.id)}<Icon name="check" size={14} />{/if}</span>
						</button>
					</li>
				{/each}
			</ul>
			{#if error}<p class="error-text" role="alert">{errorText(error)}</p>{/if}
			<button class="btn btn-primary" onclick={save} disabled={busy || present.length === 0}>
				<Icon name="check" size={20} />{t('watched.button')}
			</button>
		{/if}
	</section>
{/if}

<style>
	.watched {
		width: 100%;
		position: relative;
		z-index: 1;
	}
	h2 {
		display: flex;
		align-items: center;
		gap: 8px;
		font: 800 24px/1 var(--font-display);
		text-transform: uppercase;
	}
	h2 :global(svg) {
		color: var(--amber);
	}
	.muted {
		color: var(--mute);
		font-size: 14px;
	}
	.with {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 8px;
		color: var(--mute);
		font-size: 14px;
	}
	.faces {
		display: inline-flex;
	}
	.faces :global(.avatar + .avatar) {
		margin-left: -6px;
	}
	.rate {
		display: grid;
		gap: 6px;
	}
	.rate-label {
		font-weight: 650;
	}
	.people {
		list-style: none;
		display: grid;
		gap: 6px;
		width: 100%;
	}
	.person {
		width: 100%;
		display: grid;
		grid-template-columns: auto 1fr auto;
		align-items: center;
		gap: 10px;
		padding: 8px 10px;
		border-radius: 12px;
		border: 1.5px solid var(--velvet-line);
		background: var(--ground);
		text-align: left;
		font-weight: 600;
	}
	.person.on {
		border-color: var(--amber);
	}
	.box {
		width: 24px;
		height: 24px;
		border-radius: 7px;
		border: 1.5px solid var(--faint);
		display: grid;
		place-items: center;
	}
	.on .box {
		background: var(--amber);
		border-color: var(--amber);
		color: var(--amber-ink);
	}
	.link {
		color: var(--mute);
		font-size: 14px;
		text-decoration: underline;
		text-underline-offset: 3px;
		min-height: 44px;
	}
</style>

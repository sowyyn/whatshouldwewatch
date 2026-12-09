<script lang="ts">
	// Gesehen / Watchlist / Kein Interesse für einen Titel (Issue #4)
	import { library, type LibraryStatus, type TitleRef } from '#lib/library.svelte.ts';
	import { errorCode } from '#lib/auth.svelte.ts';
	import { t, errorText } from '#lib/i18n/index.svelte.ts';
	import type { MessageKey } from '#lib/i18n/de.ts';
	import Icon, { type IconName } from './Icon.svelte';
	import StarRating from './StarRating.svelte';

	let { ref, seasons = null }: { ref: TitleRef; seasons?: number | null } = $props();

	const entry = $derived(library.get(ref.type, ref.id));
	let busy = $state(false);
	let error = $state<string | null>(null);
	let rating = $state(0);

	// Anzeige an gespeicherte Bewertung angleichen (nur wenn sich der gespeicherte Wert ändert)
	let synced = 0;
	$effect(() => {
		const stored = entry?.status === 'seen' ? entry.rating || 0 : 0;
		if (stored !== synced) {
			synced = stored;
			rating = stored;
		}
	});

	// Sterne speichern automatisch, kurz verzögert (Pfeiltasten springen sonst bei jedem Schritt)
	let saveTimer: ReturnType<typeof setTimeout> | undefined;
	$effect(() => {
		const value = rating;
		if (!entry || entry.status !== 'seen' || !value || value === (entry.rating || 0)) return;
		clearTimeout(saveTimer);
		saveTimer = setTimeout(() => saveRating(value), 500);
	});

	const buttons: { status: LibraryStatus; icon: IconName; label: MessageKey }[] = [
		{ status: 'seen', icon: 'eye', label: 'library.seen' },
		{ status: 'watchlist', icon: 'bookmark', label: 'library.watchlist' },
		{ status: 'not_interested', icon: 'ban', label: 'library.notInterested' }
	];

	async function run(task: () => Promise<unknown>) {
		busy = true;
		error = null;
		try {
			await task();
		} catch (err) {
			error = errorCode(err);
		} finally {
			busy = false;
		}
	}

	// Nochmal antippen nimmt die Markierung wieder weg; bei „Gesehen“ mit Bewertung erst nachfragen
	function toggle(status: LibraryStatus) {
		if (entry?.status === status) {
			if (status === 'seen' && entry.rating && !confirm(t('library.unseeConfirm'))) return;
			return run(() => library.remove(ref.type, ref.id));
		}
		return run(() => library.set(ref, status));
	}

	function saveRating(value: number) {
		if (!entry || value === entry.rating) return;
		synced = value;
		run(() => library.set(ref, 'seen', { rating: value }));
	}

	function saveDate(event: Event) {
		const value = (event.currentTarget as HTMLInputElement).value;
		run(() => library.set(ref, 'seen', { seen_on: value ? `${value} 12:00:00.000Z` : null }));
	}

	// Staffeln: leer = ganze Serie. Antippen wählt einzelne Staffeln; alle gewählt = wieder ganze Serie.
	let chosen = $state<number[]>([]);
	$effect(() => {
		chosen = [...(entry?.seasons ?? [])];
	});
	let seasonTimer: ReturnType<typeof setTimeout> | undefined;
	function setSeasons(next: number[]) {
		chosen = seasons && next.length >= seasons ? [] : [...next].sort((a, b) => a - b);
		const value = chosen;
		clearTimeout(seasonTimer);
		seasonTimer = setTimeout(() => run(() => library.set(ref, 'seen', { seasons: value })), 500);
	}
	function toggleSeason(n: number) {
		setSeasons(chosen.includes(n) ? chosen.filter((x) => x !== n) : [...chosen, n]);
	}

	const seenDate = $derived(entry?.seen_on ? entry.seen_on.slice(0, 10) : '');
	const today = new Date().toISOString().slice(0, 10);

</script>

<section class="actions" aria-label={t('library.title')}>
	<div class="buttons">
		{#each buttons as b (b.status)}
			<button
				class="btn"
				class:active={entry?.status === b.status}
				aria-pressed={entry?.status === b.status}
				disabled={busy}
				onclick={() => toggle(b.status)}
			>
				<Icon name={entry?.status === b.status && b.status !== 'not_interested' ? 'check' : b.icon} size={20} />
				{t(b.label)}
			</button>
		{/each}
	</div>

	{#if entry?.status === 'seen'}
		<div class="seen panel">
			<div class="rate">
				<span class="rate-label">{entry.rating ? t('library.yourRating') : t('library.howWasIt')}</span>
				<StarRating bind:value={rating} label={t('library.yourRating')} />
				<span class="rate-value" aria-live="polite">
					{rating ? t('rating.aria', { n: rating }) : t('library.ratingPending')}
				</span>
			</div>
			<div class="extras">
				<label class="input-label">
					{t('library.seenOn')}
					<input class="input" type="date" value={seenDate} max={today} onchange={saveDate} />
				</label>
			</div>
			{#if ref.type === 'tv' && seasons && seasons > 1}
				<div class="seasons" role="group" aria-labelledby="seasons-label">
					<span id="seasons-label" class="input-label">{t('library.whichSeasons')}</span>
					<div class="season-chips">
						<button class="chip" aria-pressed={chosen.length === 0} onclick={() => setSeasons([])}>
							{t('library.wholeSeries')}
						</button>
						{#each Array.from({ length: seasons }, (_, i) => i + 1) as n (n)}
							<button class="chip" aria-pressed={chosen.includes(n)} onclick={() => toggleSeason(n)} aria-label={t('library.seasonN', { n })}>
								{n}
							</button>
						{/each}
					</div>
				</div>
			{/if}
			<button class="remove" disabled={busy} onclick={() => run(() => library.remove(ref.type, ref.id))}>
				{t('library.remove')}
			</button>
		</div>
	{/if}

	{#if error}<p class="error-text" role="alert">{errorText(error)}</p>{/if}
</section>

<style>
	.seasons {
		display: grid;
		gap: 8px;
	}
	.season-chips {
		display: flex;
		flex-wrap: wrap;
		gap: 6px;
	}
	.chip {
		min-width: 44px;
		height: 44px;
		padding: 0 12px;
		border-radius: var(--radius-pill);
		border: 1.5px solid var(--velvet-line);
		background: var(--ground);
		color: var(--mute);
		font-weight: 650;
		font-size: 14px;
		font-variant-numeric: tabular-nums;
	}
	.chip[aria-pressed='true'] {
		border-color: var(--amber);
		background: var(--amber);
		color: var(--amber-ink);
	}
	.actions {
		display: grid;
		gap: 14px;
	}
	.buttons {
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
	}
	.buttons .btn {
		height: 44px;
		padding: 0 16px;
		font-size: 14px;
		background: rgba(244, 239, 232, 0.1);
		color: var(--screen);
	}
	.buttons .btn:hover {
		background: rgba(244, 239, 232, 0.18);
	}
	.buttons .btn.active {
		background: var(--amber);
		color: var(--amber-ink);
	}
	.seen {
		gap: 14px;
	}
	.rate {
		display: grid;
		gap: 8px;
	}
	.rate-label {
		font-weight: 650;
	}
	.rate-value {
		color: var(--mute);
		font-size: 14px;
		font-variant-numeric: tabular-nums;
	}
	.extras {
		display: flex;
		flex-wrap: wrap;
		gap: 12px;
		width: 100%;
	}
	.extras .input-label {
		flex: 1 1 160px;
		max-width: 240px;
	}
	input[type='date'] {
		color-scheme: dark;
	}
	.remove {
		color: var(--mute);
		font-size: 14px;
		text-decoration: underline;
		text-underline-offset: 3px;
		min-height: 44px;
	}
	.remove:hover {
		color: var(--screen);
	}
</style>

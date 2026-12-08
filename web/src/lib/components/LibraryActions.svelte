<script lang="ts">
	// Gesehen / Watchlist / Kein Interesse für einen Titel (Issue #4)
	import { library, type LibraryStatus, type TitleRef } from '#lib/library.svelte.ts';
	import { errorCode } from '#lib/auth.svelte.ts';
	import { t } from '#lib/i18n/index.svelte.ts';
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

	function toggle(status: LibraryStatus) {
		if (entry?.status === status && status !== 'seen') {
			return run(() => library.remove(ref.type, ref.id));
		}
		if (entry?.status === status) return;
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

	function saveSeason(event: Event) {
		const value = Number((event.currentTarget as HTMLSelectElement).value);
		run(() => library.set(ref, 'seen', { season: value || null }));
	}

	const seenDate = $derived(entry?.seen_on ? entry.seen_on.slice(0, 10) : '');
	const today = new Date().toISOString().slice(0, 10);

	function errorText(code: string) {
		const key = `error.${code}` as MessageKey;
		return t(key) === key ? t('error.unknown') : t(key);
	}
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
				{#if ref.type === 'tv' && seasons && seasons > 1}
					<label class="input-label">
						{t('library.upToSeason')}
						<select class="input" value={entry.season || 0} onchange={saveSeason}>
							<option value={0}>{t('library.allSeasons')}</option>
							{#each Array.from({ length: seasons }, (_, i) => i + 1) as n (n)}
								<option value={n}>{t('library.seasonN', { n })}</option>
							{/each}
						</select>
					</label>
				{/if}
			</div>
			<button class="remove" disabled={busy} onclick={() => run(() => library.remove(ref.type, ref.id))}>
				{t('library.remove')}
			</button>
		</div>
	{/if}

	{#if error}<p class="error-text" role="alert">{errorText(error)}</p>{/if}
</section>

<style>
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
	select.input {
		appearance: none;
		background-image: linear-gradient(45deg, transparent 50%, var(--mute) 50%),
			linear-gradient(135deg, var(--mute) 50%, transparent 50%);
		background-position:
			calc(100% - 20px) 50%,
			calc(100% - 15px) 50%;
		background-size: 5px 5px;
		background-repeat: no-repeat;
		padding-right: 36px;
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

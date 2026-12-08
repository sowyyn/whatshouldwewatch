<script lang="ts">
	// Abstimmung starten (Issue #10): Titel aus den Gruppen-Vorschlägen wählen, Frist und Veto festlegen
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { getSuggestions, type GroupSuggestion } from '#lib/groups.ts';
	import { createPoll, MAX_OPTIONS, MIN_OPTIONS, type NewPollOption } from '#lib/polls.ts';
	import { imageUrl, searchTitles, type PersonSummary, type TitleSummary } from '#lib/tmdb.ts';
	import { errorCode } from '#lib/auth.svelte.ts';
	import { t, i18n } from '#lib/i18n/index.svelte.ts';
	import type { MessageKey } from '#lib/i18n/de.ts';
	import Icon from '#lib/components/Icon.svelte';

	const groupId = $derived(page.params.id ?? '');

	let candidates = $state<NewPollOption[]>([]);
	let info = $state<Record<string, GroupSuggestion>>({});
	let selected = $state<string[]>([]);
	let loading = $state(true);
	let error = $state<string | null>(null);

	let title = $state('');
	let hours = $state(72);
	let veto = $state(false);
	let busy = $state(false);

	let query = $state('');
	let found = $state<TitleSummary[]>([]);
	let timer: ReturnType<typeof setTimeout> | undefined;

	const key = (o: { type: string; id: number }) => `${o.type}:${o.id}`;

	$effect(() => {
		const id = groupId;
		loading = true;
		getSuggestions(id, {}, i18n.locale)
			.then((res) => {
				candidates = res.results.slice(0, 20).map((s) => ({ id: s.id, type: s.type, title: s.title, poster: s.poster, year: s.year }));
				info = Object.fromEntries(res.results.map((s) => [key(s), s]));
				// die besten fünf vorauswählen
				selected = candidates.slice(0, 5).map(key);
			})
			.catch((err) => (error = errorCode(err)))
			.finally(() => (loading = false));
	});

	function toggle(o: NewPollOption) {
		const k = key(o);
		if (selected.includes(k)) selected = selected.filter((x) => x !== k);
		else if (selected.length < MAX_OPTIONS) selected = [...selected, k];
	}

	function onSearch() {
		clearTimeout(timer);
		const q = query.trim();
		if (!q) {
			found = [];
			return;
		}
		timer = setTimeout(async () => {
			try {
				const res = await searchTitles(q);
				found = res.results.filter((r): r is TitleSummary => (r as PersonSummary).type !== 'person').slice(0, 6);
			} catch (err) {
				error = errorCode(err);
			}
		}, 300);
	}

	function addFound(item: TitleSummary) {
		const o: NewPollOption = { id: item.id, type: item.type, title: item.title, poster: item.poster, year: item.year };
		if (!candidates.some((c) => key(c) === key(o))) candidates = [o, ...candidates];
		if (!selected.includes(key(o)) && selected.length < MAX_OPTIONS) selected = [key(o), ...selected];
		query = '';
		found = [];
	}

	async function start() {
		busy = true;
		error = null;
		try {
			const options = selected.map((k) => candidates.find((c) => key(c) === k)!).filter(Boolean);
			const poll = await createPoll(groupId, { title: title.trim(), hours, veto, options });
			await goto(`/abstimmung/${poll.id}`);
		} catch (err) {
			error = errorCode(err);
		} finally {
			busy = false;
		}
	}

	const deadlines: { hours: number; label: MessageKey }[] = [
		{ hours: 3, label: 'poll.in3h' },
		{ hours: 12, label: 'poll.today' },
		{ hours: 24, label: 'poll.in1d' },
		{ hours: 72, label: 'poll.in3d' },
		{ hours: 168, label: 'poll.in1w' }
	];

	function errorText(code: string) {
		const k = `error.${code}` as MessageKey;
		return t(k) === k ? t('error.unknown') : t(k);
	}
</script>

<div class="page">
	<a class="back" href="/gruppen/{groupId}"><Icon name="chevronLeft" size={18} />{t('poll.backToGroup')}</a>
	<h1 class="display">{t('poll.newTitle')}</h1>
	<p class="muted">{t('poll.newLead', { min: MIN_OPTIONS, max: MAX_OPTIONS })}</p>

	<section class="panel">
		<label class="search">
			<Icon name="search" size={18} />
			<span class="visually-hidden">{t('gsugg.searchLabel')}</span>
			<input type="search" bind:value={query} oninput={onSearch} placeholder={t('poll.addOther')} />
		</label>
		{#if found.length}
			<ul class="found">
				{#each found as item (item.type + item.id)}
					<li>
						<button onclick={() => addFound(item)}>
							<Icon name="plus" size={18} />{item.title}
							<span class="muted">{item.year ?? ''}</span>
						</button>
					</li>
				{/each}
			</ul>
		{/if}
	</section>

	{#if loading}
		<p class="muted" role="status">{t('search.loading')}</p>
	{:else if candidates.length === 0}
		<p class="muted">{t('poll.noCandidates')}</p>
	{:else}
		<p class="count" aria-live="polite">{t('poll.selected', { n: selected.length, max: MAX_OPTIONS })}</p>
		<ul class="candidates">
			{#each candidates as c (key(c))}
				{@const on = selected.includes(key(c))}
				{@const s = info[key(c)]}
				<li>
					<button class="candidate" class:on aria-pressed={on} onclick={() => toggle(c)} disabled={!on && selected.length >= MAX_OPTIONS}>
						<span class="poster">{#if c.poster}<img src={imageUrl(c.poster, 'w185')} alt="" loading="lazy" />{/if}</span>
						<span class="text">
							<span class="name">{c.title}</span>
							<span class="muted">
								{[c.year, c.type === 'tv' ? t('title.series') : t('title.movie')].filter(Boolean).join(' · ')}
								{#if s}
									{#if s.watchlist.length}· {t('poll.onWatchlists', { n: s.watchlist.length })}{/if}
									{#if s.seen.length}· {t('poll.seenCount', { n: s.seen.length })}{/if}
								{/if}
							</span>
						</span>
						<span class="box">{#if on}<Icon name="check" size={16} />{/if}</span>
					</button>
				</li>
			{/each}
		</ul>
	{/if}

	<section class="panel settings">
		<label class="input-label">
			{t('poll.titleLabel')}
			<input class="input" bind:value={title} maxlength="80" placeholder={t('poll.titlePlaceholder')} />
		</label>
		<fieldset>
			<legend>{t('poll.deadline')}</legend>
			<div class="segmented">
				{#each deadlines as d (d.hours)}
					<button type="button" role="radio" aria-checked={hours === d.hours} onclick={() => (hours = d.hours)}>{t(d.label)}</button>
				{/each}
			</div>
		</fieldset>
		<label class="switch">
			<input type="checkbox" bind:checked={veto} />
			<span>
				<strong>{t('poll.veto')}</strong>
				<span class="muted">{t('poll.vetoHint')}</span>
			</span>
		</label>
	</section>

	{#if error}<p class="error-text" role="alert">{errorText(error)}</p>{/if}

	<button class="btn btn-primary go" onclick={start} disabled={busy || selected.length < MIN_OPTIONS}>
		<Icon name="vote" size={20} />{t('poll.start')}
	</button>
</div>

<style>
	.page {
		padding: 8px var(--gutter) 0;
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 14px;
		max-width: 720px;
	}
	.back {
		display: inline-flex;
		align-items: center;
		gap: 4px;
		color: var(--mute);
		font-size: 14px;
		min-height: 44px;
		justify-self: start;
	}
	h1 {
		font-size: clamp(40px, 11vw, 72px);
		line-height: 0.9;
	}
	.muted {
		color: var(--mute);
		font-size: 14px;
	}
	.panel {
		width: 100%;
	}
	.search {
		display: flex;
		align-items: center;
		gap: 8px;
		width: 100%;
		height: 46px;
		padding: 0 14px;
		border-radius: var(--radius-pill);
		background: var(--ground);
		border: 1px solid var(--velvet-line);
		color: var(--mute);
	}
	.search:focus-within {
		border-color: var(--amber);
	}
	.search input {
		flex: 1;
		min-width: 0;
		background: none;
		border: 0;
		outline: none;
		color: var(--screen);
		font: 16px/1 var(--font-ui);
	}
	.found {
		list-style: none;
		display: grid;
		width: 100%;
	}
	.found button {
		display: flex;
		align-items: center;
		gap: 8px;
		width: 100%;
		min-height: 44px;
		text-align: left;
	}
	.found button :global(svg) {
		color: var(--amber);
	}
	.count {
		font-weight: 650;
	}
	.candidates {
		list-style: none;
		display: grid;
		gap: 8px;
	}
	.candidate {
		width: 100%;
		display: grid;
		grid-template-columns: 44px 1fr 28px;
		align-items: center;
		gap: 12px;
		padding: 8px 12px 8px 8px;
		border-radius: var(--radius-surface);
		border: 1.5px solid var(--velvet-line);
		background: var(--velvet);
		text-align: left;
	}
	.candidate.on {
		border-color: var(--amber);
	}
	.candidate:disabled {
		opacity: 0.5;
	}
	.poster {
		width: 44px;
		aspect-ratio: 2 / 3;
		border-radius: 4px;
		overflow: hidden;
		background: var(--ground);
	}
	.poster img {
		width: 100%;
		height: 100%;
		object-fit: cover;
	}
	.text {
		display: grid;
		gap: 2px;
		min-width: 0;
	}
	.name {
		font-weight: 650;
	}
	.box {
		width: 26px;
		height: 26px;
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
	.settings {
		gap: 16px;
	}
	fieldset {
		border: 0;
		display: grid;
		gap: 6px;
	}
	legend {
		font-weight: 600;
		font-size: 14px;
		margin-bottom: 6px;
	}
	.segmented {
		display: flex;
		flex-wrap: wrap;
		gap: 4px;
		padding: 4px;
		border-radius: 20px;
		background: var(--ground);
		border: 1px solid var(--velvet-line);
	}
	.segmented button {
		height: 36px;
		padding: 0 12px;
		border-radius: 16px;
		font-weight: 600;
		font-size: 14px;
		color: var(--mute);
	}
	.segmented button[aria-checked='true'] {
		background: var(--amber);
		color: var(--amber-ink);
	}
	.switch {
		display: grid;
		grid-template-columns: auto 1fr;
		gap: 12px;
		align-items: start;
		cursor: pointer;
	}
	.switch input {
		width: 22px;
		height: 22px;
		accent-color: var(--amber);
		margin-top: 2px;
	}
	.switch > span {
		display: grid;
		gap: 2px;
	}
	.go {
		justify-self: start;
	}
</style>

<script lang="ts">
	// Anonyme Nutzungsstatistik für den Admin-Bereich: nur Summen, keine Namen.
	import { onMount } from 'svelte';
	import { getStats, type AdminStats } from '#lib/admin.ts';
	import { errorCode } from '#lib/auth.svelte.ts';
	import { t, i18n, errorText } from '#lib/i18n/index.svelte.ts';
	import type { MessageKey } from '#lib/i18n/de.ts';

	let stats = $state<AdminStats | null>(null);
	let error = $state<string | null>(null);
	onMount(() => {
		getStats()
			.then((s) => (stats = s))
			.catch((err) => (error = errorCode(err)));
	});

	const weekFmt = $derived(new Intl.DateTimeFormat(i18n.locale, { day: 'numeric', month: 'short' }));
	const weekLabel = (w: string) => weekFmt.format(new Date(w + 'T12:00:00'));
	const maxAdded = $derived(Math.max(1, ...(stats?.weeks ?? []).map((w) => w.added)));
	const maxArea = $derived(Math.max(1, ...(stats?.areas ?? []).map((a) => a.n)));
	const maxGenre = $derived(Math.max(1, ...(stats?.genres ?? []).map((g) => g.n)));
	const since = $derived(
		stats?.logsSince ? new Intl.DateTimeFormat(i18n.locale, { day: 'numeric', month: 'long' }).format(new Date(stats.logsSince.replace(' ', 'T'))) : ''
	);
	const kind = (type: 'movie' | 'tv') => (type === 'tv' ? t('title.series') : t('title.movie'));
</script>

<section class="panel stats-panel" aria-labelledby="stats-h">
	<h2 id="stats-h">{t('stats.title')}</h2>
	<p class="muted">{t('stats.lead')}</p>

	{#if error}
		<p class="error-text" role="alert">{errorText(error)}</p>
	{:else if !stats}
		<p class="muted" role="status">{t('search.loading')}</p>
	{:else}
		<dl class="totals">
			<div><dt>{t('stats.seen')}</dt><dd>{stats.totals.seen}</dd></div>
			<div><dt>{t('stats.rated')}</dt><dd>{stats.totals.rated}</dd></div>
			<div><dt>{t('stats.watchlist')}</dt><dd>{stats.totals.watchlist}</dd></div>
			<div><dt>{t('stats.watched')}</dt><dd>{stats.totals.watched}</dd></div>
		</dl>

		<h3>{t('stats.weeks')}</h3>
		<ol class="weeks">
			{#each stats.weeks as w (w.week)}
				<li title={t('stats.weekTitle', { added: w.added, rated: w.rated, active: w.active })}>
					<span class="bar-wrap"><span class="bar" style:height="{(w.added / maxAdded) * 100}%"></span></span>
					<span class="num">{w.added}</span>
					<span class="active">{t('stats.activeShort', { n: w.active })}</span>
					<span class="label">{weekLabel(w.week)}</span>
				</li>
			{/each}
		</ol>
		<p class="note">{t('stats.weeksNote')}</p>

		{#if stats.areas.length}
			<h3>{t('stats.areas')}</h3>
			<ul class="hbars">
				{#each stats.areas as a (a.key)}
					<li title={`${t(`stats.area.${a.key}` as MessageKey)}: ${a.n}`}>
						<span class="hlabel">{t(`stats.area.${a.key}` as MessageKey)}</span>
						<span class="hbar"><span style:width="{(a.n / maxArea) * 100}%"></span></span>
						<span class="hnum">{a.n}</span>
					</li>
				{/each}
			</ul>
			<p class="note">{t('stats.areasNote', { since })}</p>
		{/if}

		{#if stats.lists.length}
			<h3>{t('stats.lists')}</h3>
			<ol class="ranked">
				{#each stats.lists as l (l.key)}<li><span>{l.title}</span><span class="hnum">{l.n}</span></li>{/each}
			</ol>
		{/if}

		{#if stats.topSeen.length}
			<h3>{t('stats.topSeen')}</h3>
			<ol class="ranked">
				{#each stats.topSeen as s (s.title + s.type)}
					<li>
						<span>{s.title} <span class="muted small">· {kind(s.type)}</span></span>
						<span class="hnum">{t('stats.people', { n: s.n })}{#if s.avg} · Ø {s.avg}{/if}</span>
					</li>
				{/each}
			</ol>
		{/if}

		{#if stats.topWatchlist.length}
			<h3>{t('stats.topWatchlist')}</h3>
			<ol class="ranked">
				{#each stats.topWatchlist as s (s.title + s.type)}
					<li><span>{s.title} <span class="muted small">· {kind(s.type)}</span></span><span class="hnum">{t('stats.people', { n: s.n })}</span></li>
				{/each}
			</ol>
		{/if}

		{#if stats.genres.length}
			<h3>{t('stats.genres')}</h3>
			<ul class="hbars">
				{#each stats.genres.slice(0, 10) as g (g.key)}
					<li title={`${t(`genre.${g.key}` as MessageKey)}: ${g.n}`}>
						<span class="hlabel">{t(`genre.${g.key}` as MessageKey)}</span>
						<span class="hbar"><span style:width="{(g.n / maxGenre) * 100}%"></span></span>
						<span class="hnum">{g.n}</span>
					</li>
				{/each}
			</ul>
		{/if}
		<p class="note">{t('stats.privacy')}</p>
	{/if}
</section>

<style>
	.stats-panel {
		display: grid;
		gap: 10px;
	}
	h3 {
		margin-top: 12px;
		font-size: 15px;
		font-weight: 700;
	}
	.muted {
		color: var(--mute);
		font-size: 14px;
	}
	.small {
		font-size: 12px;
	}
	.note {
		color: var(--faint);
		font-size: 12px;
	}
	.totals {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(120px, 1fr));
		gap: 8px;
	}
	.totals div {
		padding: 10px 12px;
		border-radius: var(--radius-surface);
		background: var(--ground);
	}
	.totals dt {
		color: var(--mute);
		font-size: 12px;
	}
	.totals dd {
		font: 800 26px/1.1 var(--font-display);
		font-variant-numeric: tabular-nums;
	}
	/* Wochen: senkrechte Balken (neu eingetragene Titel), darunter aktive Personen */
	.weeks {
		list-style: none;
		display: grid;
		grid-template-columns: repeat(8, minmax(0, 1fr));
		gap: 6px;
		align-items: end;
	}
	.weeks li {
		display: grid;
		justify-items: center;
		gap: 2px;
		font-variant-numeric: tabular-nums;
	}
	.bar-wrap {
		display: flex;
		align-items: flex-end;
		width: 100%;
		height: 90px;
	}
	.bar {
		width: 100%;
		min-height: 2px;
		border-radius: 4px 4px 0 0;
		background: var(--amber);
	}
	.num {
		font-size: 13px;
		font-weight: 700;
	}
	.active,
	.label {
		color: var(--faint);
		font-size: 11px;
		white-space: nowrap;
	}
	.hbars {
		list-style: none;
		display: grid;
		gap: 6px;
	}
	.hbars li {
		display: grid;
		grid-template-columns: minmax(90px, 30%) 1fr auto;
		align-items: center;
		gap: 10px;
		font-size: 14px;
	}
	.hbar {
		height: 10px;
		border-radius: 5px;
		background: var(--ground);
		overflow: hidden;
	}
	.hbar span {
		display: block;
		height: 100%;
		border-radius: 5px;
		background: var(--amber);
	}
	.hnum {
		color: var(--mute);
		font-size: 13px;
		font-variant-numeric: tabular-nums;
		white-space: nowrap;
	}
	.ranked {
		display: grid;
		gap: 4px;
		padding-left: 22px;
		font-size: 14px;
	}
	.ranked li::marker {
		color: var(--faint);
	}
	.ranked li > span:first-child {
		margin-right: 8px;
	}
	.ranked li {
		display: list-item;
	}
	.ranked .hnum {
		float: right;
	}
</style>
